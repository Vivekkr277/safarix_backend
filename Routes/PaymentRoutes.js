import { Router } from "express";
import express from "express";

import {
  createBookingDraft,
  initiateBookingPayment,
  cashfreeWebhook,
  verifyOrderStatus,
  getPaymentStatus,
} from "../Controllers/Payment_Controller.js";

const router = Router();

router.post("/booking/create-draft", createBookingDraft);
router.post("/payment/initiate", initiateBookingPayment);
router.post("/payment/verify", verifyOrderStatus);
router.get("/payment-status", getPaymentStatus);

// Webhook (Cashfree → your server)
// router.post("/webhook/cashfree", cashfreeWebhook);
router.post(
  "/webhook/cashfree",
  express.raw({ type: "application/json" }),
  cashfreeWebhook
);

export default router;
