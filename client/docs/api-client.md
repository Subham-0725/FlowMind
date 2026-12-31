# FlowMind Frontend API Layer (Phases 3F.1 & 3F.2)

## Environment Variables (`client/.env`)

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_<your-clerk-publishable-key>
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

- Accessed centrally through [env.js](../src/config/env.js).
- Must be valid `http://` or `https://` URLs; `https://` is required in production builds (`import.meta.env.PROD`).
- Never put backend secrets (`MONGODB_URI`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`) in `client/.env`.

## Architecture

```text
React Component / Future UserContext
        ↓
src/services/user.service.js   (framework-independent, DI `api`)
        ↓
src/hooks/useApi.js            (Clerk `useAuth()` token attachment)
        ↓
src/lib/apiClient.js           (native Fetch, URL guard, timeout, AbortSignal)
        ↓
src/lib/apiError.js            (normalized ApiError)
        ↓
src/config/env.js              (validated VITE_API_BASE_URL)
```

## Authenticated Request Lifecycle

1. `useApi()` checks `isLoaded` and `isSignedIn` before issuing authenticated requests.
2. Calls Clerk's `getToken()` fresh on each request (never caches tokens in `localStorage`/`sessionStorage`, never uses `window.Clerk`, never logs tokens).
3. Strips any caller-provided `Authorization` header and sets `Authorization: Bearer <token>`.
4. Uses `redirect: 'manual'` on authenticated requests and blocks 3xx/opaque redirects so credentials cannot leak to another origin.
5. For public endpoints, pass `{ requireAuth: false }`.

## Error Handling Conventions

All failures throw `ApiError` with `{ status, code, message, details }`:
- Backend JSON errors (`{ success: false, code, message, details }`) preserve their exact `code`, `message`, and `details`.
- Non-JSON error responses (e.g., HTML error pages) map safely to status-based messages without leaking raw HTML.
- Network errors (`NETWORK_ERROR`), timeouts (`REQUEST_TIMEOUT`, status `408`), and intentional aborts (`REQUEST_ABORTED`) are distinguished cleanly.
- Components/contexts decide whether to redirect or sign out — the client never forces global sign-out.

## Timeout & Cancellation

- Default timeout: `15000` ms (`DEFAULT_TIMEOUT_MS`), configurable per call via `{ timeoutMs }`.
- Caller cancellation supported via `{ signal: controller.signal }`.
- Timers and abort listeners are cleaned up in `finally`.
- No automatic retries are performed for mutations.

## Usage Example

```js
import { useApi } from '../hooks/useApi'
import { createUserService } from '../services/user.service'

const api = useApi()
const userService = createUserService(api)

const controller = new AbortController()
const user = await userService.getCurrentUser({ signal: controller.signal })
const updated = await userService.updateUserPreferences(
  { theme: 'light' },
  { signal: controller.signal }
)
```

## Adding Future Feature Services

1. Create `src/services/<feature>.service.js` accepting `api` as the first argument (no React hooks inside services).
2. Always use relative endpoints (e.g., `/workflows`, `/workflows/${id}`).
3. Pass `{ signal }` through to `api.get/post/patch/put/delete`.

## Integration Status

`AppUserProvider` (`src/context/AppUserProvider.jsx`) consumes `useApi()` and `src/services/user.service.js` to load `GET /users/me`, persist preference updates via `PATCH /users/me/preferences`, and handle `ACCOUNT_SUSPENDED` / `ACCOUNT_DELETED` (`403`) states cleanly. `DashboardPage` and `SettingsPage` are both integrated.

## Known Limitations

- No client-side query caching layer (intentionally avoided; MongoDB is authoritative and authenticated requests use `cache: 'no-store'`).
- Cold-load theme fallback defaults to `dark` until `GET /users/me` resolves.
