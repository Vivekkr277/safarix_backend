import crypto from "crypto";
import { Cashfree } from "cashfree-pg";
import dotenv from "dotenv";
dotenv.config();

const env = (process.env.CASHFREE_ENV || "SANDBOX").toUpperCase(); // SANDBOX or PRODUCTION
export const cashfree = new Cashfree(
  Cashfree[env],
  process.env.CLIENT_ID,
  process.env.CLIENT_SECRET
);

export function generateOrderId() {
  return crypto
    .createHash("sha256")
    .update(crypto.randomBytes(16))
    .digest("hex")
    .substring(0, 16);
}

/**
 * Verify Cashfree webhook signature
 * Cashfree recommends base64(HMAC_SHA256(timestamp + payload), CLIENT_SECRET)
 * Headers typically: x-webhook-timestamp, x-webhook-signature
 */
// export function verifyCashfreeWebhook(headers, rawBody) {
//   const timestamp = headers["x-webhook-timestamp"] || "";
//   const signature = headers["x-webhook-signature"] || "";

//   // Always use string for payload signing
//   const toSign = timestamp + rawBody.toString();

//   // Pick signing secret (prefer Webhook Secret, fallback to Client Secret)
//   const secret =
//     process.env.CASHFREE_WEBHOOK_SECRET || process.env.CLIENT_SECRET || "";

//   if (!secret) {
//     console.error("⚠️ No webhook secret or client secret set in environment");
//     return false;
//   }

//   const hmac = crypto.createHmac("sha256", secret);
//   hmac.update(Buffer.from(toSign, "utf8"));
//   const expected = hmac.digest("base64");

//   if (signature && signature === expected) {
//     return true;
//   } else {
//     console.warn("Webhook signature mismatch", {
//       received: signature,
//       expected,
//       usingSecret: process.env.CASHFREE_WEBHOOK_SECRET
//         ? "CASHFREE_WEBHOOK_SECRET"
//         : "CLIENT_SECRET",
//     });
//     return false;
//   }
// }

export function verifyCashfreeWebhook(headers, rawBody) {
  const timestamp = headers["x-webhook-timestamp"] || "";
  const signature = headers["x-webhook-signature"] || "";

  const toSign = timestamp + rawBody.toString();
  const hmac = crypto.createHmac("sha256", process.env.CLIENT_SECRET || "");
  hmac.update(toSign, "utf8");
  const expected = hmac.digest("base64");

  if (signature === expected) {
    console.log("✅ Webhook verified successfully");
    return true;
  } else {
    console.error("❌ Webhook signature mismatch", {
      received: signature,
      expected,
      usingSecret: "CLIENT_SECRET",
    });
    return false;
  }
}
