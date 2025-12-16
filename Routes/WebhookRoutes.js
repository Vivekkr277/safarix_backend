import express from "express";
import { cashfreeRefundWebhook } from "../Controllers/cashfreeRefundWebhook";
const router = express.Router();

router.post(
  "/cashfree/refund",
  express.raw({ type: "*/*" }),
  cashfreeRefundWebhook
);

export default router;
