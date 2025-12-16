// middlewares/ipMiddleware.js
import { getTboToken } from "../../services/tboAuthService.js";

export const ipMiddleware = async (req, res, next) => {
  try {
    const TokenId = await getTboToken();
    // Try all possible sources of client IP
    const rawIp =
      req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
      req.connection?.remoteAddress ||
      req.socket?.remoteAddress ||
      req.ip ||
      null;

    // Clean up IPv6 prefix if present (e.g. "::ffff:122.179.192.24")
    const cleanIp = rawIp ? rawIp.replace("::ffff:", "") : "0.0.0.0";

    // ✅ Always attach something, even if fallback
    req.body.EndUserIp = cleanIp;
    req.body.TokenId = TokenId;

    next();
  } catch (err) {
    console.error("❌ IP Middleware error:", err.message);
    // instead of sending an error response, just use a fallback IP
    req.body.EndUserIp = "0.0.0.0";
    next();
  }
};
