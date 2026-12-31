# FlowMind — Settings Page (Phase 3F.7B)

## Route & Navigation

- Protected route: `/settings` wrapped in `<ProtectedRoute>` ([App.jsx](../src/App.jsx)).
- Dashboard header links to `/settings` via the Lucide `Settings` icon button beside Clerk's `<UserButton />`.
- Settings page includes a `"Back to dashboard"` link back to `/dashboard`.

## Components

- `src/pages/SettingsPage.jsx` — consumes `{ user, updatePreferences, isUpdatingPreferences, preferencesError, refreshUser }` from `useAppUser()`, keyed on `user?.id` so local feedback resets cleanly on account switches.
- `src/components/settings/ThemePreviewCard.jsx` — accessible `role="radio"` preview card with miniature CSS previews for `Light`, `Dark`, and `System`.
- `src/components/settings/settingsHelpers.js` — pure payload builders, ambiguous-error classifier, and safe error copy mapper.

## Automatic Saving Behavior

No Save Changes button — controls persist immediately via `updatePreferences()`:
- Selecting the already-saved theme sends no request.
- Controls are disabled while `isUpdatingPreferences` or `isRefreshing` is true.
- Pessimistic updates keep the confirmed value visible until the backend returns `200 OK`.
- Feedback strip (`role="status"`, `aria-live="polite"`) displays `"Saving..."` or `"All changes saved"` (never shown while an unresolved error exists).
- Intentional cancellations clear feedback silently.

## Error Recovery & Reconciliation

- Failed updates keep the previously confirmed preference visible and expose `"Retry"` using the **exact original payload** (never re-inverts the email toggle).
- Ambiguous errors (`NETWORK_ERROR`, `REQUEST_TIMEOUT`, `INVALID_PREFERENCES_RESPONSE`, `INVALID_RESPONSE`) additionally expose `"Refresh status"`, calling `refreshUser()` to reconcile server state before retrying.

## Accessibility

- Theme cards use `role="radiogroup"` / `role="radio"` with `aria-checked`, arrow-key navigation, visible selection border + check icon.
- Email notifications use `role="switch"` with `aria-checked`, `aria-labelledby`, `aria-describedby`.
- Live announcements via `role="status"` / `aria-live="polite"` and `role="alert"`.
- Reduced-motion support via `motion-safe:animate-spin` and `motion-reduce:transition-none`.

## Phase 3F.7C.2 Theme Integration

SettingsPage, ThemePreviewCard, and the Clerk `<UserButton />` popover now respond immediately to the resolved `Light`, `Dark`, or `System` theme via `useTheme()` and scoped semantic tokens (`data-workspace-theme`). Miniature theme previews keep their intentional representative colors. The temporary `"future update"` notice has been replaced with `"System follows your device's appearance."`
