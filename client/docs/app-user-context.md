# FlowMind — Application User Context (Phases 3F.3 & 3F.4)

## Responsibilities: Clerk vs. MongoDB

- **Clerk** is the source of truth for **authentication & identity** (`isLoaded`, `isSignedIn`, `userId`, `sessionId`, short-lived session tokens).
- **MongoDB** (`GET /api/v1/users/me`) is the source of truth for **application authorization & state** (`id`, `role`, `status`, `preferences`, timestamps).

## Modules

- `src/context/appUserState.js` — pure status constants, response validator, error classifier, and synchronous state derivation.
- `src/context/AppUserContext.js` — React context declaration (`createContext(null)`).
- `src/context/AppUserProvider.jsx` — automatic profile fetching, cancellation, and race-condition guards.
- `src/hooks/useAppUser.js` — consumer hook throwing a clear error if used outside `AppUserProvider`.

## Provider Placement

Mounted in `src/App.jsx` directly beneath `<ClerkProvider>` and wrapping `<Routes>`:
- Stable across all route navigations (no unnecessary refetches).
- Does **not** block public pages while loading.
- Zero duplicate `ClerkProvider` instances.

## Context Interface

```js
const {
  user,
  status,
  isLoading,
  error,
  refreshUser,
  updatePreferences,
  isUpdatingPreferences,
  preferencesError,
} = useAppUser()
```

- `user`: validated MongoDB profile or `null` (only non-null when `status === 'ready'`).
- `status`: `'idle' | 'unauthenticated' | 'loading' | 'ready' | 'restricted' | 'error'`.
- `isLoading`: derived boolean (`status === 'loading'`).
- `error`: safe `ApiError` or `null`.
- `refreshUser()`: re-fetches `GET /api/v1/users/me` for the currently signed-in user (never throws unhandled rejections; returns validated profile or `null`).
- `updatePreferences(partialPreferences)`: pessimistic partial update via `PATCH /api/v1/users/me/preferences`.
  - Validates `{ theme?: 'dark' | 'light' | 'system', emailNotifications?: boolean }` client-side before sending (rejects empty objects, unknown fields, nulls, wrong types, arrays, primitives).
  - Synchronous in-flight guard rejects overlapping calls with `409 PREFERENCES_UPDATE_IN_PROGRESS`.
  - Return contract:
    - Success: `{ ok: true, preferences }`
    - Cancelled (unmount / account switch / sign-out): `{ ok: false, cancelled: true, error: null }`
    - Failure: `{ ok: false, cancelled: false, error }`
  - If backend returns `ACCOUNT_SUSPENDED` / `ACCOUNT_DELETED`, transitions the whole app user state to `'restricted'`.
  - Coordinates with `refreshUser()` via `profileRevisionRef` so an in-flight `GET /users/me` cannot overwrite newer confirmed preferences.
- `isUpdatingPreferences`: derived boolean (cleared synchronously on sign-out / account switch).
- `preferencesError`: safe `ApiError` or `null` (separate from profile `error`).

No auth tokens or unrestricted `setUser` are exposed.

## State Transitions

| Status | Meaning |
|---|---|
| `idle` | Clerk authentication is still initializing |
| `unauthenticated` | No active Clerk session (`user: null`) |
| `loading` | Fetching `GET /api/v1/users/me` |
| `ready` | Profile validated (`clerkId` matches, `status === 'active'`) |
| `restricted` | `403 ACCOUNT_SUSPENDED` or `403 ACCOUNT_DELETED` (`user: null`) |
| `error` | Auth, network, timeout, rate-limit, server, or invalid-response failure (`user: null`) |

## Race-Condition & Account-Switching Safeguards

- Combines `AbortController` **and** a monotonic `generationRef` counter so stale or out-of-order responses/errors can never overwrite newer state or clear newer loading flags.
- Tracks `currentIdentityKey` (`${userId}:${sessionId ?? 'default'}`).
- `deriveAppUserContextValue()` synchronously masks previous-user data on the very render when `isSignedIn` or `currentIdentityKey` changes — even before `useEffect` cleanup executes.
- Effect cleanup aborts in-flight requests and increments `generationRef` on unmount, sign-out, or identity change.
- Intentional aborts (`REQUEST_ABORTED`) never produce a visible error.
- Never persists user profiles in `localStorage` or `sessionStorage`.

## Protected Route Decision Rules (Phase 3F.5)

`src/components/ProtectedRoute.jsx` evaluates both Clerk auth and `useAppUser()` via `resolveProtectedRouteDecision()` (`src/components/app-states/protectedRouteDecision.js`):

- Clerk initializing / app user `idle` or `loading` → `AppLoadingState`
- Clerk signed out → `<Navigate to="/sign-in" replace />`
- App user `ready` with `user.status === 'active'` → render protected `children`
- App user `restricted` → `AccountRestrictedState` (`ACCOUNT_SUSPENDED` / `ACCOUNT_DELETED`)
- App user `error` or any unexpected/inconsistent state → `AppErrorState` (**fails closed**)

Authenticated requests in `apiClient.js` always enforce `cache: 'no-store'` (non-overridable by callers) to pair with the backend's `Cache-Control: no-store` header.

## Dashboard Integration (Phase 3F.6)

- `src/pages/DashboardPage.jsx` consumes `useAppUser()` directly — it does **not** call `useUser()` from Clerk or trigger independent `GET /users/me` fetches.
- Clerk's `<UserButton />` remains responsible for account management and sign-out; MongoDB-backed `useAppUser().user` is the authoritative source for application profile data.
- Greeting fallback (`src/utils/userDisplay.js`): `firstName` → `lastName` → `"Welcome to FlowMind"` (never derived from email).
- Temporary verification badges and mock labels have been removed; workflow empty state remains until Phase 4.

## Integration Points (Upcoming Phases)

- **Phase 3F.7:** Preference mutations (`PATCH /api/v1/users/me/preferences`) synced into context.

## Known Limitations

- React component lifecycle tests (mount/unmount/Strict Mode effects) require a DOM test runner (e.g., Vitest + React Testing Library), which is intentionally not installed yet to avoid unnecessary dependencies. Pure state logic, validation, error classification, and synchronous identity derivation are covered by `node:test`.
