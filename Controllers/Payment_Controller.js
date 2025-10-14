import { bookings, payments } from "../Models/index.js";
import {
  cashfree,
  generateOrderId,
  verifyCashfreeWebhook,
} from "../services/cashfree-service.js";
import { bookHotel } from "./Api_Controller.js";
import axios from "axios";
import { preBookHotelService } from "./Api_Controller.js";
import { callBookHotelAPI } from "./Api_Controller.js";
import Users from "../Models/ApiModel/UserModel.js";


// import { bookHotel } from "../services/bookHotel.js";
// import { bookFlight } from "../services/bookFlight.js";
// import { bookCab } from "../services/bookCab.js";
// import { bookGuide } from "../services/bookGuide.js";
// import { bookInsurance } from "../services/bookInsurance.js";

/**
 * 1) Create booking draft (from 3rd-party snapshot)
 * Body: { userId, serviceType, serviceProviderId, serviceName, serviceDetails, startDate, endDate, totalAmount, currency }
 */
// export const createBookingDraft = async (req, res) => {
//   try {
//     const {
//       userId,
//       serviceType, // "hotel" | "flight" | "cab" | "guide" | "insurance"
//       serviceProviderId,
//       serviceName,
//       serviceDetails, // flexible JSON
//       startDate,
//       endDate,
//       totalAmount,
//       currency = "INR",
//     } = req.body;
//     if (!userId || !serviceType || !totalAmount) {
//       return res.status(400).json({
//         success: false,
//         message: "userId, serviceType and totalAmount are required",
//       });
//     }
//     console.log("createBookingDraft req.body:", req.body);

//     const bookingId = `BK_${Date.now()}`;

//     const draft = await bookings.create({
//       bookingId,
//       userId,
//       serviceType,
//       serviceProviderId,
//       serviceName,
//       serviceDetails, // full JSON snapshot from the 3rd-party API
//       startDate,
//       endDate,
//       totalAmount,
//       currency,
//       status: "pending",
//     });

//     return res.json({ success: true, booking: draft });
//   } catch (err) {
//     console.error("createBookingDraft", err);
//     return res
//       .status(500)
//       .json({ success: false, message: "Unable to create booking draft" });
//   }
// };

export const createBookingDraft = async (req, res) => {
  try {
    const {
      userId,
      serviceType, // "hotel" | "flight" | "cab" | "guide" | "insurance"
      serviceProviderId,
      serviceDetails = {}, // flexible JSON
      HotelRoomsDetails,
      startDate,
      endDate,
      totalAmount,
      currency = "INR",
    } = req.body;

    console.log("createBookingDraft req.body:", req.body);

    if (!userId || !serviceType || !totalAmount) {
      return res.status(400).json({
        success: false,
        message: "userId, serviceType and totalAmount are required",
      });
    }

    const bookingId = `BK_${Date.now()}`;

    const draft = await bookings.create({
      bookingId,
      userId,
      serviceType,
      serviceProviderId: serviceProviderId || null,
      serviceDetails, // stores different structure for each service type
      HotelRoomsDetails,
      startDate: startDate || null,
      endDate: endDate || null,
      totalAmount,
      currency,
      status: "pending",
    });

    return res.json({ success: true, booking: draft });
  } catch (err) {
    console.error("createBookingDraft", err);
    return res
      .status(500)
      .json({ success: false, message: "Unable to create booking draft" });
  }
};

/**
 * 2) Initiate payment for a booking
 * Body: { bookingId }
 * Returns: { orderId, cashfree: <PGCreateOrder response> }
 */
// below is working perfectly
// export const initiateBookingPayment = async (req, res) => {
//   try {
//     const { bookingId } = req.body;
//     console.log("req body in initiateBookingPayment", req.body);
//     const booking = await bookings.findOne({ where: { bookingId } });
//     if (!booking)
//       return res
//         .status(404)
//         .json({ success: false, message: "Booking not found" });

//     // const orderId = generateOrderId();

//     // Create payment row (pending)

//     // Create Cashfree PG order
//     const request = {
//       order_amount: Number(booking.totalAmount),
//       order_currency: booking.currency,
//       customer_details: {
//         customer_id: String(booking.userId),
//         customer_phone: "9878765456",
//         customer_name: "vivek",
//         customer_email: "vivek@gmail.com",
//       },
//       // Optionally:
//       order_meta: {
//         return_url: `${process.env.FRONTEND_URL}/payment-status?order_id={order_id}`,
//         notify_url: `${process.env.BACKEND_URL}/api/webhook/cashfree`,
//       },
//     };

//     const cfRes = await cashfree.PGCreateOrder(request);
//     const cfOrderId = cfRes.data.order_id;
//     // Save in DB
//     await payments.create({
//       bookingId,
//       userId: booking.userId,
//       cashfreeOrderId: cfOrderId,
//       amount: booking.totalAmount,
//       currency: booking.currency,
//       paymentStatus: "pending",
//     });

//     // return res.json({ success: true, orderId, cashfree: cfRes.data });
//     return res.json({
//       success: true,
//       cashfreeOrderId: cfOrderId,
//       paymentSessionId: cfRes.data.payment_session_id,
//     });
//   } catch (err) {
//     console.error("initiateBookingPayment", err?.response?.data || err);
//     return res
//       .status(500)
//       .json({ success: false, message: "Unable to initiate payment" });
//   }
// };

export const initiateBookingPayment = async (req, res) => {
  try {
    const { bookingId } = req.body;
    console.log("req body in initiateBookingPayment", req.body);

    // 1️⃣ Fetch booking draft
    const booking = await bookings.findOne({ where: { bookingId } });
    if (!booking)
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });

    console.log("boolkinh data in initiatebookingpaymenbt", JSON.stringify(booking, null, 2))

    // 2️⃣ PreBook hotel if serviceType is hotel
    if (booking.serviceType === "hotel") {
      try {
        const prebookData = await preBookHotelService(
          booking.serviceDetails.BookingCode
        );
        console.log("PreBook successful:", prebookData);

        // Optionally, store prebook response in booking
        await bookings.update(
          { prebookResponse: prebookData },
          { where: { bookingId } }
        );
      } catch (err) {
        console.error("PreBook failed:", err.message || err);
        return res.status(500).json({
          success: false,
          message: "PreBook failed, cannot initiate payment",
          error: err.response?.data || err.message,
        });
      }
    }

    const userData = await Users.findOne({ where: { id: booking.userId } });
    console.log("userData in initaitebooking payment", userData);

    // 3️⃣ Create Cashfree PG order
    const request = {
      order_amount: Number(booking.totalAmount),
      order_currency: booking.currency,
      customer_details: {
        customer_id: String(booking.userId),
        customer_phone: userData.phonenumber,
        customer_name: userData.fullname,
        customer_email: userData.emailid,
      },
      order_meta: {
        return_url: `${process.env.FRONTEND_URL}/payment-status?order_id={order_id}`,
        notify_url: `${process.env.BACKEND_URL}/api/webhook/cashfree`,
      },
    };

    const cfRes = await cashfree.PGCreateOrder(request);
    const cfOrderId = cfRes.data.order_id;

    // 4️⃣ Save payment row
    await payments.create({
      bookingId,
      userId: booking.userId,
      cashfreeOrderId: cfOrderId,
      amount: booking.totalAmount,
      currency: booking.currency,
      paymentStatus: "pending",
    });

    return res.json({
      success: true,
      cashfreeOrderId: cfOrderId,
      paymentSessionId: cfRes.data.payment_session_id,
    });
  } catch (err) {
    console.error("initiateBookingPayment", err?.response?.data || err);
    return res
      .status(500)
      .json({ success: false, message: "Unable to initiate payment" });
  }
};

/**
 * 3) Webhook: verify signature → update payment → confirm booking
 * Cashfree will post here. Make sure server keeps rawBody for verification (see server.ts)
 */

// helper used by getPaymentStatus and/or direct /verify call

export const cashfreeWebhook = async (req, res) => {
  try {
    const raw = req.rawBody;
    const headers = req.headers;

    // verify signature
    const ok = verifyCashfreeWebhook(headers, raw);
    if (!ok) {
      console.warn("Webhook verification failed", { headers });
      return res.status(401).send("Invalid signature");
    }

    const body = JSON.parse(raw.toString());
    const data = body?.data || body;

    const orderId =
      data?.order?.order_id ||
      data?.order_id ||
      data?.orderId ||
      data?.order?.orderId;

    const payment = data?.payment || {};
    const paymentStatus =
      data?.payment?.payment_status || data?.order_status || data?.status;

    // 1. update payments table
    await payments.update(
      {
        paymentStatus: normalizeStatus(paymentStatus),
        transactionId: payment?.cf_payment_id || payment?.payment_id || null,
        paymentMethod:
          payment?.payment_group || payment?.payment_method || null,
        rawPayload: body,
      },
      { where: { cashfreeOrderId: orderId } }
    );

    // 2. if success → process booking
    if (normalizeStatus(paymentStatus) === "success") {
      const pay = await payments.findOne({
        where: { cashfreeOrderId: orderId },
      });
      if (pay) {
        const booking = await bookings.findOne({
          where: { bookingId: pay.bookingId },
        });
        console.log("booking before call book hotel api", booking);
        if (booking) {

          try {
            let vendorResp;

            switch (booking.serviceType) {
              case "hotel":
                if (!booking.prebookResponse) {
                  throw new Error("No prebook info found, cannot book hotel");
                }

                const prebookData = booking.prebookResponse;
                const serviceDetails = booking.serviceDetails;

                // pick first hotel result + room
                const hotelResult = prebookData.HotelResult?.[0];
                const room = hotelResult?.Rooms?.[0];

                const bookRequest = {
                  EndUserIp: serviceDetails.enduserip || "127.0.0.1", // use from serviceDetails
                  BookingCode: room?.BookingCode,
                  GuestNationality: serviceDetails.GuestNationality || "IN", // fallback
                  IsVoucherBooking: false,
                  NetAmount: room?.NetAmount,
                  HotelRoomsDetails: booking.HotelRoomsDetails,
                  // HotelRoomsDetails: [
                  //   {
                  //     RoomIndex: 1,
                  //     RoomTypeName: room?.Name?.[0],
                  //     Price: room?.TotalFare,
                  //     Amount: room?.NetAmount,
                  //   },
                  // ],
                  // HotelPassenger: [
                  //   {
                  //     Title: "Mr",
                  //     FirstName: "Test",
                  //     LastName: "User",
                  //     Age:
                  //       serviceDetails?.PaxRooms?.[0]?.ChildrenAges?.[0] || 30,
                  //   },
                  // ],
                  IsPackageFare:
                    prebookData.ValidationInfo?.PackageFare || false,
                  IsPackageDetailsMandatory:
                    prebookData.ValidationInfo?.PackageDetailsMandatory ||
                    false,
                  ArrivalTransport: {},
                };

                vendorResp = await callBookHotelAPI(bookRequest);
                break;
              // case "flight":
              //   vendorResp = await bookFlight(booking.serviceDetails);
              //   break;
              // case "cab":
              //   vendorResp = await bookCab(booking.serviceDetails);
              //   break;
              // case "guide":
              //   vendorResp = await bookGuide(booking.serviceDetails);
              //   break;
              // case "insurance":
              //   vendorResp = await bookInsurance(booking.serviceDetails);
              //   break;
              default:
                throw new Error(`Unknown service type: ${booking.serviceType}`);
            }
            console.log("vendorResp", vendorResp);

            // success: mark booking confirmed
            await bookings.update(
              {
                status: "confirmed",
                vendorResponse: vendorResp?.data || vendorResp,
              },
              { where: { bookingId: booking.bookingId } }
            );
          } catch (err) {
            // console.error("Vendor API booking failed:", err);
            let vendorErrorMessage = err?.response?.data;

            // If vendor sends back HTML, extract only text content
            if (
              typeof vendorErrorMessage === "string" &&
              vendorErrorMessage.includes("<")
            ) {
              const match = vendorErrorMessage.match(
                /The exception message is '([^']+)'/
              );
              vendorErrorMessage = match
                ? match[1]
                : "Vendor returned HTML error page";
            }

            await bookings.update(
              {
                status: "failed",
                vendorResponse: vendorErrorMessage || err.message,
              },
              { where: { bookingId: booking.bookingId } }
            );
          }
        }
      }
    }

    return res.status(200).send("OK");
  } catch (err) {
    console.error("webhook handler error", err);
    return res.status(500).send("Server error");
  }
};

export const verifyOrderStatus_internal = async ({ orderId }) => {
  if (!orderId) throw new Error("orderId required");

  // 1) Fetch order info
  const cfOrderRes = await axios.get(
    `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}`,
    {
      headers: {
        "x-client-id": process.env.CLIENT_ID,
        "x-client-secret": process.env.CLIENT_SECRET,
        "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
      },
    }
  );
  const cfOrder = cfOrderRes.data || {};

  // 2) Fetch payment attempts
  const paymentsRes = await axios.get(
    `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}/payments`,
    {
      headers: {
        "x-client-id": process.env.CLIENT_ID,
        "x-client-secret": process.env.CLIENT_SECRET,
        "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
      },
    }
  );

  // Normalize payments data — Cashfree sometimes uses different wrappers
  let paymentsData = paymentsRes.data;
  if (!paymentsData) paymentsData = [];
  // if wrapper like { data: [...] } or { payments: [...] }
  if (Array.isArray(paymentsData) === false) {
    if (Array.isArray(paymentsData?.data)) paymentsData = paymentsData.data;
    else if (Array.isArray(paymentsData?.payments))
      paymentsData = paymentsData.payments;
    else if (paymentsData?.payment) paymentsData = [paymentsData.payment];
    else paymentsData = [];
  }

  // If no attempts — update DB to pending with raw payload
  if (paymentsData.length === 0) {
    await payments.update(
      { paymentStatus: "pending", rawPayload: { order: cfOrder } },
      { where: { cashfreeOrderId: orderId } }
    );
    return { status: "pending", order: cfOrder, payment: null };
  }

  // pick latest
  const latest = paymentsData.sort(
    (a, b) =>
      new Date(b.payment_time || b.created_at || 0) -
      new Date(a.payment_time || a.created_at || 0)
  )[0];

  const status = normalizeStatus(
    latest.payment_status ||
    latest.status ||
    latest.paymentStatus ||
    cfOrder.order_status
  );

  await payments.update(
    {
      paymentStatus: status,
      transactionId: latest.cf_payment_id || latest.payment_id || null,
      referenceId: latest.bank_reference || null,
      paymentMethod: latest.payment_group || latest.payment_method || null,
      rawPayload: { order: cfOrder, payment: latest },
    },
    { where: { cashfreeOrderId: orderId } }
  );

  // If success, confirm booking
  if (status === "success") {
    const pay = await payments.findOne({ where: { cashfreeOrderId: orderId } });
    if (pay) {
      await bookings.update(
        { status: "confirmed" },
        { where: { bookingId: pay.bookingId } }
      );
    }
  }

  return { status, order: cfOrder, payment: latest };
};

export const verifyOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: "orderId is required" });
    }

    console.log("🔍 Verifying order:", orderId);

    // 1) Fetch order info
    const cfOrder = await axios.get(
      `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}`,
      {
        headers: {
          "x-client-id": process.env.CLIENT_ID,
          "x-client-secret": process.env.CLIENT_SECRET,
          "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
        },
      }
    );

    // 2) Fetch payment attempts
    const paymentsRes = await axios.get(
      `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}/payments`,
      {
        headers: {
          "x-client-id": process.env.CLIENT_ID,
          "x-client-secret": process.env.CLIENT_SECRET,
          "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
        },
      }
    );

    const paymentsData = paymentsRes.data || [];
    console.log("✅ Payments array:", paymentsData);

    // 3) If no attempts yet
    if (paymentsData.length === 0) {
      await payments.update(
        { paymentStatus: "pending", rawPayload: { order: cfOrder.data } },
        { where: { cashfreeOrderId: orderId } }
      );
      return res.json({
        success: true,
        status: "pending",
        message: "No payments yet",
      });
    }

    // 4) Latest attempt
    const latest = paymentsData.sort(
      (a, b) => new Date(b.payment_time) - new Date(a.payment_time)
    )[0];

    const status = normalizeStatus(latest.payment_status);

    // 5) Update DB
    await payments.update(
      {
        paymentStatus: status,
        transactionId: latest.cf_payment_id || null,
        referenceId: latest.bank_reference || null,
        paymentMethod: latest.payment_group || null,
        rawPayload: { order: cfOrder.data, payment: latest },
      },
      { where: { cashfreeOrderId: orderId } }
    );

    // 6) Confirm booking if paid
    if (status === "success") {
      const pay = await payments.findOne({
        where: { cashfreeOrderId: orderId },
      });
      if (pay) {
        await bookings.update(
          { status: "confirmed" },
          { where: { bookingId: pay.bookingId } }
        );
      }
    }

    return res.json({
      success: true,
      status,
      order: cfOrder.data,
      payment: latest,
    });
  } catch (err) {
    console.error(
      "❌ verifyOrderStatus error",
      err.response?.data || err.message
    );
    return res.status(500).json({
      success: false,
      message: "Verify API failed",
      error: err.response?.data || err.message,
    });
  }
};

// in your controller file (replace existing getPaymentStatus)

export const getPaymentStatus = async (req, res) => {
  try {
    const { order_id } = req.query; // this is cashfreeOrderId

    if (!order_id) {
      return res.status(400).json({
        success: false,
        message: "order_id is required",
      });
    }

    // Find payment by cashfreeOrderId
    let payment = await payments.findOne({
      where: { cashfreeOrderId: order_id },
      include: [
        {
          model: bookings,
          attributes: ["bookingId", "serviceType", "status"],
        },
      ],
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    // If still pending in DB, try to fetch latest from Cashfree (fallback)
    if (payment.paymentStatus === "pending") {
      // call your verifyOrderStatus helper which will update DB if it finds payments
      // note: ensure verifyOrderStatus is exported or inline the logic here
      try {
        await verifyOrderStatus_internal({ orderId: order_id });
        // re-fetch payment after update
        payment = await payments.findOne({
          where: { cashfreeOrderId: order_id },
          include: [
            {
              model: bookings,
              attributes: ["bookingId", "serviceType", "status"],
            },
          ],
        });
      } catch (err) {
        console.warn("verifyOrderStatus_internal fallback failed", err);
      }
    }

    let statusMessage = "";
    switch (payment.paymentStatus) {
      case "success":
        statusMessage = "Payment processed successfully";
        break;
      case "failed":
        statusMessage = payment.failureReason || "Payment failed";
        break;
      case "pending":
        statusMessage = "Payment is still pending, please wait";
        break;
      case "cancelled":
        statusMessage = "Payment was cancelled";
        break;
      case "refunded":
        statusMessage = "Payment was refunded";
        break;
      default:
        statusMessage = "Unknown status";
    }

    return res.json({
      success: true,
      status: payment.paymentStatus,
      message: statusMessage,
      bookingId: payment.bookingId,
      orderId: payment.cashfreeOrderId, // <--- IMPORTANT: return cashfreeOrderId
      amount: payment.amount,
      currency: payment.currency,
      transactionId: payment.transactionId,
      referenceId: payment.referenceId,
      paymentMethod: payment.paymentMethod,
      booking: payment.booking || null,
    });
  } catch (err) {
    console.error("Error fetching payment status:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching payment status",
    });
  }
};

function normalizeStatus(status) {
  console.log("status in nornmalizestatus", status);
  if (!status) return "pending";
  switch (status.toLowerCase()) {
    case "success":
      return "success";
    case "failed":
    case "cancelled":
      return "failed";
    case "pending":
    case "initiated":
    default:
      return "pending";
  }
}

//  Replace the two commented calls to thirdPartyConfirmBooking with your actual vendor confirmation call (e.g., reserve room/seat). If your vendor requires payment proof (transaction id), pass paymentId along.
