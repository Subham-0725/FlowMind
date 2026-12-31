import { verifyWebhook } from "@clerk/express/webhooks";
import env from "../config/env.js";
import ApiError from "../utils/ApiError.js";

/**
 * Factory for Clerk webhook signature verification middleware.
 *
 * Uses Clerk's official `@clerk/express/webhooks` `verifyWebhook()` utility
 * (backed by `standardwebhooks` HMAC-SHA256 verification and timestamp replay
 * tolerance). Requires raw request body bytes (`express.raw`) — never
 * reconstructs payloads from parsed JSON.
 *
 * IMPORTANT:
 * Signature verification alone does NOT prevent repeated delivery of valid
 * events. All future lifecycle event handlers (Phase 3D.4) MUST be idempotent.
 */
export const createVerifyClerkWebhook = ({
  signingSecret = env.CLERK_WEBHOOK_SIGNING_SECRET,
  verify = verifyWebhook,
} = {}) => {
  return async (req, res, next) => {
    // Fail closed when the webhook signing secret is not configured.
    // Never bypass signature verification in development mode.
    if (!signingSecret) {
      return next(
        ApiError.serviceUnavailable(
          "Webhook verification is not configured",
          "WEBHOOK_NOT_CONFIGURED"
        )
      );
    }

    if (!req.is("application/json")) {
      return next(
        new ApiError(
          415,
          "Content-Type must be application/json",
          "UNSUPPORTED_MEDIA_TYPE"
        )
      );
    }

    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      return next(
        ApiError.badRequest(
          "Webhook request body is required",
          "INVALID_WEBHOOK_PAYLOAD"
        )
      );
    }

    try {
      const verifiedEvent = await verify(req, { signingSecret });

      if (!verifiedEvent || typeof verifiedEvent.type !== "string") {
        return next(
          ApiError.badRequest(
            "Invalid verified webhook event payload",
            "INVALID_WEBHOOK_PAYLOAD"
          )
        );
      }

      // Attach only the cryptographically verified event.
      // Never trust req.body before verification completes.
      req.clerkWebhookEvent = verifiedEvent;
      return next();
    } catch {
      // Do not log raw webhook bodies, personal data, or secret values.
      return next(
        ApiError.badRequest(
          "Webhook signature verification failed",
          "INVALID_WEBHOOK_SIGNATURE"
        )
      );
    }
  };
};

export const verifyClerkWebhook = createVerifyClerkWebhook();

export default verifyClerkWebhook;
