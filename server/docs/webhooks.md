# FlowMind — Clerk Webhooks (Phases 3D.3 & 3D.4)

> **Status:** Signature verification and lifecycle event handlers are implemented and tested. Live Clerk Dashboard subscriptions are **not** active yet until `CLERK_WEBHOOK_SIGNING_SECRET` is configured and a public HTTPS endpoint/tunnel is exposed.

## Endpoint

```
POST /api/v1/webhooks/clerk
```

- Requires **no** Clerk user session or `Authorization: Bearer` token.
- Does **not** run `ensureAppUser` or `requireActiveUser`.
- Authenticated exclusively via cryptographic Svix/Standard Webhooks signature verification (`svix-id`, `svix-timestamp`, `svix-signature`).

## Environment Variable

Set this backend-only secret in `server/.env` (never expose it to `client/` or commit it):

```env
CLERK_WEBHOOK_SIGNING_SECRET=whsec_<your-clerk-webhook-signing-secret>
```

- Format: must start with `whsec_`.
- If missing, the endpoint **fails closed** with HTTP `503 WEBHOOK_NOT_CONFIGURED`. Signature verification is never bypassed in development.

## Verification Mechanism

Uses `@clerk/express/webhooks` `verifyWebhook()` (`@clerk/express@^2.1.112`), backed by `@clerk/backend/webhooks` and `standardwebhooks`:

- HMAC-SHA256 signature verification over raw UTF-8 bytes from `express.raw({ type: "application/json", limit: "256kb" })`.
- Validates `svix-id`, `svix-timestamp`, and `svix-signature` headers and enforces replay-window timestamp tolerance.
- No separate `svix` dependency required.

## Middleware Execution Order

1. `helmet()` (security headers, `x-powered-by` disabled)
2. `webhookRateLimiter` (`300` req / `1 min` / IP, independent of the user API limiter)
3. `express.raw({ type: "application/json", limit: "256kb" })` (preserves raw bytes)
4. `verifyClerkWebhook` (validates secret, content type, raw buffer, signature, and timestamp; attaches `req.clerkWebhookEvent`)
5. `handleClerkWebhook` (delegates to `processClerkWebhookEvent`)
6. Global `errorHandler`

Mounted **before** `cors()`, global `express.json({ limit: "1mb" })`, `apiRateLimiter`, and `clerkMiddleware()`.

## Supported Event Types & Service Mapping

Dispatched by `server/src/services/webhook.service.js`:

| Event Type | Payload Type | Service Call | Behavior |
|---|---|---|---|
| `user.created` | `UserJSON` | `syncClerkUser(event.data)` | Creates user if missing; preserves app fields if already provisioned; ignores duplicate/stale/deleted events |
| `user.updated` | `UserJSON` | `syncClerkUser(event.data)` | Updates Clerk-managed identity fields only; preserves `role`, `status` (including `suspended`), `preferences`, `createdAt`; provisions if missing |
| `user.deleted` | `UserDeletedJSON` | `softDeleteClerkUser({ clerkId, deletedAt })` | Soft-deletes user (`status: "deleted"`, sets `deletedAt`, preserves `_id`); creates tombstone if deletion arrives before creation; idempotent |
| Any other valid type | — | None | Intentionally ignored with zero DB writes and HTTP `200` acknowledgment |

### Validation Rules

- Event envelope must be a plain object with a non-empty string `type`.
- `user.created` / `user.updated`: `event.data` must be a plain object and pass `mapClerkUser()` validation (non-empty `id`, valid timestamp, valid `http`/`https` `image_url`, primary email matched by `primary_email_address_id`).
- `user.deleted`: `event.data.id` must be a non-empty string. `UserDeletedJSON` has no `deleted_at` field; the dispatcher uses the verified envelope `event.timestamp` and falls back explicitly to `new Date()` only when `event.timestamp` is null/undefined.

## Idempotency, Event Ordering & Deletion Safeguards

- Signature verification alone does not prevent valid duplicate deliveries — every handler delegates to atomic, idempotent MongoDB operations backed by the unique `{ clerkId: 1 }` index.
- Strict `<` comparison on `clerkUpdatedAt`: equal timestamps are deterministically treated as `ignored_duplicate` with zero unnecessary writes; older updates (`ignored_stale`) never overwrite newer identity data.
- `status: { $ne: "deleted" }` filter ensures delayed `user.created` / `user.updated` events never reactivate deleted accounts.
- `syncClerkUser` never modifies `status`, so `suspended` accounts stay `suspended`.

## Acknowledgment & Retry Behavior

| Condition | HTTP Status | Response / Clerk Behavior |
|---|---|---|
| Processed (`created`, `updated`, `deleted`, `tombstoned`) | `200` | `{ "success": true, "received": true }` — Clerk stops retrying |
| Safely ignored (`ignored_duplicate`, `ignored_stale`, `ignored_deleted`, `already_deleted`, `ignored_unsupported`) | `200` | `{ "success": true, "received": true }` — prevents pointless retries |
| Missing signing secret | `503` | `WEBHOOK_NOT_CONFIGURED` (fail closed) |
| Missing/invalid/expired/tampered signature | `400` | `INVALID_WEBHOOK_SIGNATURE` (zero DB writes) |
| Malformed verified event payload | `400` | `INVALID_WEBHOOK_PAYLOAD` / `INVALID_CLERK_IDENTITY` / `INVALID_CLERK_TIMESTAMP` |
| Oversized body (`> 256kb`) | `413` | `PAYLOAD_TOO_LARGE` |
| Non-JSON `Content-Type` | `415` | `UNSUPPORTED_MEDIA_TYPE` |
| Temporary DB or unexpected error | `500` | `DATABASE_ERROR` / `INTERNAL_ERROR` — Clerk retries automatically |

No user documents, emails, tokens, secrets, or raw payloads are ever logged or returned.

## Known Limitations

- Clerk exposes millisecond `updated_at` timestamps without a monotonic revision counter; two distinct profile updates within the exact same millisecond cannot be ordered by timestamp alone.
- No separate webhook event deduplication collection is used yet (not required while handlers remain atomic and idempotent).

## Live Readiness Checklist (Before Enabling Clerk Dashboard)

1. Confirm `npm test` passes in `server/`.
2. Expose port `5000` over HTTPS (e.g., `ngrok http 5000`) or deploy to your production host.
3. In Clerk Dashboard → **Webhooks** → **Add Endpoint**, set URL to `https://<your-domain>/api/v1/webhooks/clerk`.
4. Subscribe to `user.created`, `user.updated`, and `user.deleted`.
5. Set `CLERK_WEBHOOK_SIGNING_SECRET=whsec_...` in `server/.env` (or production env) and restart the server.
6. Trigger a test delivery in Clerk Dashboard and verify `200 OK` + MongoDB Compass state.
