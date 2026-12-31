import express, { Router } from "express";
import { createRateLimiter } from "../middleware/rateLimiter.js";
import { verifyClerkWebhook } from "../middleware/webhook.middleware.js";
import { handleClerkWebhook } from "../controllers/webhook.controller.js";

export const WEBHOOK_BODY_LIMIT = "256kb";

// Dedicated webhook rate limiter kept separate from the general user API limiter
// so legitimate Clerk webhook bursts are not blocked by browser API quotas.
export const webhookRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  limit: 300,
  message: "Too many webhook requests. Please try again later.",
});

export const createWebhookRouter = ({
  verifyMiddleware = verifyClerkWebhook,
  handler = handleClerkWebhook,
  rateLimiter = webhookRateLimiter,
} = {}) => {
  const router = Router();

  router.post(
    "/clerk",
    rateLimiter,
    express.raw({ type: "application/json", limit: WEBHOOK_BODY_LIMIT }),
    verifyMiddleware,
    handler
  );

  return router;
};

export default createWebhookRouter();
