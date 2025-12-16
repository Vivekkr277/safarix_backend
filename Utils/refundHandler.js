import axios from "axios";
const CASHFREE_APP_ID = process.env.CLIENT_ID;
const CASHFREE_SECRET = process.env.CLIENT_SECRET;
const CASHFREE_API_VERSION = process.env.CASHFREE_API_VERSION;

const CASHFREE_API_URL =
  process.env.CASHFREE_ENV === "production"
    ? "https://api.cashfree.com/pg/refund"
    : "https://sandbox.cashfree.com/pg/refund";

export const initiateRefund = async (
  orderId,
  transactionId,
  amount,
  serviceType
) => {
  try {
    const reason = `Refund initiated for cancelled ${serviceType} booking`;

    const body = {
      refund_amount: Number(amount),
      refund_id: `refund_${orderId}_${Date.now()}`,
      refund_note: reason,
      payment_id: transactionId,
    };

    console.log("body before cashfree refund api", body);

    const response = await axios.post(CASHFREE_API_URL, body, {
      headers: {
        "x-client-id": CASHFREE_APP_ID,
        "x-client-secret": CASHFREE_SECRET,
        "x-api-version": CASHFREE_API_VERSION, // 🔥 USING ENV
        "Content-Type": "application/json",
      },
    });

    console.log("resp after cashfree refund api", response.data);

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.log("Refund API Error:", error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};
