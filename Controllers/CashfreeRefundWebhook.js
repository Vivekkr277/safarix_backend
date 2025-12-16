import crypto from "crypto";
import bookings from "../models/Booking.js";
import payments from "../models/Payment.js";
import sendEmail from "../services/emailService.js";

const CASHFREE_SECRET = process.env.CLIENT_SECRET;


export const cashfreeRefundWebhook = async (req, res) => {
  try {
    const rawBody = req.body;
    const bodyString = rawBody.toString("utf8");

    const signature = req.headers["x-webhook-signature"];
    if (!signature) {
      return res.status(400).json({ message: "Missing signature header" });
    }

    const computedSignature = crypto
      .createHmac("sha256", CASHFREE_SECRET)
      .update(bodyString)
      .digest("base64");

    if (signature !== computedSignature) {
      return res.status(403).json({ message: "Invalid signature" });
    }

    // Respond immediately so Cashfree doesn't retry webhook
    res.status(200).json({ message: "Webhook Received" });

    // Continue async processing
    const event = JSON.parse(bodyString);
    console.log("⬅ Cashfree Refund Webhook Received:", event);

    const refundData = event.data?.refund || event.data || {};

    const {
      refund_id,
      order_id,
      refund_status,
      refund_amount,
      reference_id,
      refund_note,
      refund_arn,
      created_at,
    } = refundData;

    if (!order_id || !refund_id) {
      console.log("❌ Missing refund/order ID");
      return;
    }

    const payment = await payments.findOne({
      where: { cashfreeOrderId: order_id },
    });
    if (!payment) {
      console.log("❌ Payment not found!");
      return;
    }

    // 🛡 Idempotency Check — Ignore webhook if already completed
    if (payment.refundStatus === "completed") {
      console.log("⚠ Duplicate webhook ignored — refund already processed.");
      return;
    }

    const booking = await bookings.findOne({
      where: { bookingId: payment.bookingId },
    });

    await payment.update({
      refundStatus:
        refund_status === "SUCCESS"
          ? "completed"
          : refund_status === "FAILED"
          ? "failed"
          : "processing",
      refundDetails: event,
      refundReferenceId: reference_id || refund_arn || refund_id,
    });

    if (refund_status === "SUCCESS") {
      await booking.update({
        status: "cancelled",
        cancellationStatus: "confirmed",
      });

      if (booking?.userEmail) {
        await sendEmail(
          booking.userEmail,
          "Refund Completed - Safarix",
          `
          <h2>Your Refund Is Complete 🎉</h2>
          <p>Hello ${booking.userName || "User"},</p>
          <p>Your refund of <strong>₹${refund_amount}</strong> has been successfully processed.</p>
        `,
          `Refund of ₹${refund_amount} for booking ${booking.bookingId} is completed.`
        );
      }
    }
  } catch (error) {
    console.error("Webhook handling error:", error);
  }
};
