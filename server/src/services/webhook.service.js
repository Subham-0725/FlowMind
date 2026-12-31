import ApiError from "../utils/ApiError.js";
import { syncClerkUser, softDeleteClerkUser } from "./user.service.js";

const isPlainObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/**
 * Processes a cryptographically verified Clerk webhook event.
 *
 * Express-independent: callers MUST verify the webhook signature before
 * invoking this dispatcher. Reuses existing `syncClerkUser` and
 * `softDeleteClerkUser` services to preserve atomic ordering, idempotency,
 * field ownership, and tombstone safeguards.
 *
 * Supported events:
 * - `user.created` → syncClerkUser(event.data)
 * - `user.updated` → syncClerkUser(event.data)
 * - `user.deleted` → softDeleteClerkUser({ clerkId, deletedAt })
 *
 * Any other validly signed event type is safely ignored with zero DB writes.
 */
export const processClerkWebhookEvent = async (
  event,
  { syncUser = syncClerkUser, softDeleteUser = softDeleteClerkUser } = {}
) => {
  if (!isPlainObject(event)) {
    throw ApiError.badRequest(
      "Webhook event must be an object",
      "INVALID_WEBHOOK_PAYLOAD"
    );
  }

  if (typeof event.type !== "string" || event.type.trim() === "") {
    throw ApiError.badRequest(
      "Webhook event is missing a valid type",
      "INVALID_WEBHOOK_PAYLOAD"
    );
  }

  const eventType = event.type.trim();

  if (eventType === "user.created" || eventType === "user.updated") {
    if (!isPlainObject(event.data)) {
      throw ApiError.badRequest(
        `Webhook event ${eventType} is missing a valid user payload`,
        "INVALID_WEBHOOK_PAYLOAD"
      );
    }

    const result = await syncUser(event.data);
    return {
      handled: true,
      eventType,
      outcome: result.outcome,
    };
  }

  if (eventType === "user.deleted") {
    if (
      !isPlainObject(event.data) ||
      typeof event.data.id !== "string" ||
      event.data.id.trim() === ""
    ) {
      throw ApiError.badRequest(
        "Webhook event user.deleted is missing a valid user id",
        "INVALID_WEBHOOK_PAYLOAD"
      );
    }

    // Clerk's UserDeletedJSON carries no deleted_at field. Use the verified
    // envelope timestamp (`event.timestamp`), falling back explicitly to now
    // only when absent. Invalid non-null timestamps are rejected downstream.
    const deletedAt =
      event.timestamp !== undefined && event.timestamp !== null
        ? event.timestamp
        : new Date();

    const result = await softDeleteUser({
      clerkId: event.data.id.trim(),
      deletedAt,
    });

    return {
      handled: true,
      eventType,
      outcome: result.outcome,
    };
  }

  return {
    handled: false,
    eventType,
    outcome: "ignored_unsupported",
  };
};

export default processClerkWebhookEvent;
