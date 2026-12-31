import { rateLimit } from "express-rate-limit";
import env from "../config/env.js";

export const createRateLimiter = ({
  windowMs = env.RATE_LIMIT_WINDOW_MS,
  limit = env.RATE_LIMIT_MAX_REQUESTS,
  message = "Too many requests from this IP. Please try again later.",
} = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        code: "RATE_LIMIT_EXCEEDED",
        message,
      });
    },
  });

export const apiRateLimiter = createRateLimiter();
