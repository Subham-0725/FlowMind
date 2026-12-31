import ApiError from "../utils/ApiError.js";
import { processClerkWebhookEvent } from "../services/webhook.service.js";

const getSafeSvixId = (req) => {
  const raw = req.get?.("svix-id");
  if (typeof raw !== "string") {
    return "unknown";
  }
  const trimmed = raw.trim();
  return trimmed ? trimmed.slice(0, 128) : "unknown";
};

/**
 * Factory for the Clerk webhook controller.
 * Reads ONLY `req.clerkWebhookEvent` (attached after cryptographic verification)
 * and acknowledges with HTTP 200 only after processing completes cleanly.
 */
export const createHandleClerkWebhook = ({
  processEvent = processClerkWebhookEvent,
} = {}) => {
  return async (req, res, next) => {
    const event = req.clerkWebhookEvent;
    const svixId = getSafeSvixId(req);

    if (!event) {
      return next(
        ApiError.badRequest(
          "Missing verified webhook event",
          "INVALID_WEBHOOK_PAYLOAD"
        )
      );
    }

    const eventType =
      typeof event.type === "string" ? event.type.trim() : "unknown";

    try {
      const result = await processEvent(event);

      console.log(
        `[webhook] type=${result.eventType} svixId=${svixId} outcome=${result.outcome}`
      );

      return res.status(200).json({
        success: true,
        received: true,
      });
    } catch (error) {
      const failureCode = error instanceof ApiError ? error.code : "INTERNAL_ERROR";
      console.error(
        `[webhook] type=${eventType} svixId=${svixId} failed code=${failureCode}`
      );
      return next(error);
    }
  };
};

export const handleClerkWebhook = createHandleClerkWebhook();

export default { handleClerkWebhook, createHandleClerkWebhook };
