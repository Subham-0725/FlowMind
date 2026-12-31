# FlowMind — User Profile & Preferences API (Phase 3E)

## Endpoints

### `GET /api/v1/users/me`
Returns the authenticated active user's allowlisted profile (excludes `clerkUpdatedAt`, `deletedAt`, `__v`, `_id`, tokens, and secrets).

### `PATCH /api/v1/users/me/preferences`
Partially updates the authenticated active user's preferences using atomic MongoDB dot-notation `$set`.

> **Important scope notes:**
> - Storing `emailNotifications` does **not** implement email notification delivery.
> - Storing `theme` does **not** automatically change the frontend theme until frontend integration is implemented.

## Authentication & Authorization Chain

Both endpoints enforce:
```text
clerkMiddleware (mounted on /api/v1)
  → requireAuthentication (401 on missing/invalid Clerk session)
  → ensureAppUser (provisions missing user atomically from Clerk Backend SDK)
  → requireActiveUser (403 ACCOUNT_SUSPENDED / ACCOUNT_DELETED)
  → validateUpdatePreferences (PATCH only, strict Zod validation)
  → controller → user.service → MongoDB
```

`updateUserPreferences()` also enforces `status: "active"` inside the MongoDB query filter to protect against status changes between authorization and persistence.

## Supported Preference Fields

| Field | Type | Allowed Values | Default |
|---|---|---|---|
| `theme` | `string` | `"dark"`, `"light"`, `"system"` | `"dark"` |
| `emailNotifications` | `boolean` | `true`, `false` | `true` |

## Validation Rules

- Strict object (`z.strictObject`): unknown keys (e.g., `role`, `status`, `clerkId`, `$set`) are **rejected**, never silently stripped.
- Both fields are optional, but **at least one** must be supplied (`{}` is rejected).
- No implicit type coercion (`"false"` is rejected for `emailNotifications`).
- No `null`, arrays, or primitive bodies.

## Request & Response Examples

### Update both preferences
```http
PATCH /api/v1/users/me/preferences
Authorization: Bearer <clerk-session-token>
Content-Type: application/json

{ "theme": "light", "emailNotifications": false }
```
**200 OK**
```json
{
  "success": true,
  "data": {
    "preferences": {
      "theme": "light",
      "emailNotifications": false
    }
  }
}
```

### Partial update (theme only)
```json
{ "theme": "system" }
```
Preserves the existing `emailNotifications` value and returns the complete persisted `preferences` object.

## Error Responses

| Status | Code | Reason |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Empty object, invalid enum, wrong type, `null`, unknown field, nested object, array, or MongoDB operator |
| `400` | `INVALID_JSON` | Malformed JSON body |
| `401` | `UNAUTHORIZED` | Missing or invalid Clerk session token |
| `403` | `ACCOUNT_SUSPENDED` | User account is suspended |
| `403` | `ACCOUNT_DELETED` | User account is soft-deleted |
| `404` | `USER_NOT_FOUND` | User document missing during preference update |
| `500` | `DATABASE_ERROR` | Unexpected MongoDB failure |

## Authenticated Cache-Control Policy

All routes under `/api/v1/auth` and `/api/v1/users` apply `noStore` (`Cache-Control: no-store`) before authentication, authorization, and validation middleware so browsers never serve stale cached user data or trigger unexpected HTTP `304` revalidation on `200`, `400`, `401`, `403`, or `500` responses. Express ETags remain enabled globally; `/api/health`, static assets, and `/api/v1/webhooks` are unaffected.

## Manual Testing Instructions (Live Clerk Session)

1. Start `server` (`npm run dev`) and `client` (`npm run dev`).
2. Sign in through the browser and grab a live token in DevTools Console: `await window.Clerk.session.getToken()`.
3. Call `PATCH http://localhost:5000/api/v1/users/me/preferences` with `Authorization: Bearer <token>` and JSON body `{"theme": "light"}`.
4. Confirm `200 OK` returns `theme: "light"` with `emailNotifications` preserved.
5. Call `GET http://localhost:5000/api/v1/users/me` and confirm the updated preferences persist.
6. Test `{"theme": "blue"}` or `{"role": "admin"}` and confirm `400 VALIDATION_ERROR`.
