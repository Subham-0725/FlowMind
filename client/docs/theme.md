# FlowMind — Theme Architecture & Semantic Tokens (Phase 3F.7C.1)

## Provider Hierarchy

```jsx
<ClerkProvider>
  <AppUserProvider>
    <ThemeProvider>
      <Routes />
    </ThemeProvider>
  </AppUserProvider>
</ClerkProvider>
```

- `ThemeProvider` (`src/context/ThemeProvider.jsx`) consumes `useAppUser()` and native `window.matchMedia('(prefers-color-scheme: dark)')`.
- It **never** calls `fetch`, `PATCH`, `localStorage`, `sessionStorage`, or cookies.
- Theme changes continue solely through `useAppUser().updatePreferences({ theme })`.

## Context Interface

```js
const { preference, resolvedTheme, systemTheme, isThemeReady } = useTheme()
```

- `preference`: confirmed MongoDB preference (`'light' | 'dark' | 'system'`, fallback `'dark'`).
- `resolvedTheme`: effective appearance (`'light' | 'dark'`).
- `systemTheme`: OS appearance (`'light' | 'dark'`).
- `isThemeReady`: `true` only when `appUserStatus === 'ready'` and `user.preferences.theme` is available.

## Scoped Workspace Theme Boundary

`ProtectedRoute.jsx` wraps ready, active workspace content in:

```jsx
<div data-workspace-theme={resolvedTheme}>{children}</div>
```

- Public landing (`/`) and auth (`/sign-in`, `/sign-up`) pages remain in their original dark appearance.
- No transforms, `overflow`, or fixed dimensions are applied to the boundary wrapper (preserves sticky headers and scrolling).
- **Portal note (Phase 3F.7C.2):** Clerk `<UserButton />` popovers and modal portals render outside `[data-workspace-theme]` and will need explicit theme prop integration when migrating components.

## Cold-Load & Fallback Behavior

- While `AppUserProvider` is fetching `GET /api/v1/users/me`, `isThemeReady` is `false` and `resolvedTheme` safely defaults to `'dark'`.
- Cold-load theme flashing cannot be eliminated completely without a local cache because MongoDB is the authoritative source; FlowMind intentionally avoids duplicating preferences in `localStorage`.
- On sign-out, restriction, or account switching, theme state resets synchronously to `'dark'`.

## Semantic Design Tokens (`src/styles/theme.css`)

Tailwind CSS v4 `@theme inline` maps semantic utilities directly to scoped `--fm-*` variables:

| Utility | Token | Dark | Light |
|---|---|---|---|
| `bg-workspace` | `--fm-canvas` | `#09090B` | `#F8F9FC` |
| `bg-surface` | `--fm-surface` | `#111113` | `#FFFFFF` |
| `bg-surface-secondary` | `--fm-surface-secondary` | `#18181B` | `#F1F3F7` |
| `bg-surface-elevated` | `--fm-surface-elevated` | `#1C1C20` | `#FFFFFF` |
| `bg-surface-hover` | `--fm-surface-hover` | `#222227` | `#E9ECF2` |
| `border-subtle` | `--fm-border` | `#27272A` | `#E2E5EB` |
| `border-strong` | `--fm-border-strong` | `#3F3F46` | `#CBD2DC` |
| `text-primary` | `--fm-text-primary` | `#FAFAFA` | `#18181B` |
| `text-secondary` | `--fm-text-secondary` | `#A1A1AA` | `#52525B` |
| `text-muted` | `--fm-text-muted` | `#85858F` | `#64646F` |
| `bg-accent` / `text-accent` | `--fm-accent` | `#4F46E5` | `#4F46E5` |
| `text-success` | `--fm-success` | `#4ADE80` | `#15803D` |
| `text-warning` | `--fm-warning` | `#FBBF24` | `#B45309` |
| `text-error` | `--fm-error` | `#FDA4AF` | `#DC2626` |

## Workspace Integration Status (Phase 3F.7C.2)

- Migrated to semantic tokens: `DashboardPage.jsx`, `SettingsPage.jsx`, `ThemePreviewCard.jsx` (outer card; miniature previews retain intentional colors), `AppLoadingState.jsx`, `AppErrorState.jsx`, `AccountRestrictedState.jsx`.
- `ProtectedRoute.jsx` wraps **all** states (loading, error, restricted, active) in `<div data-workspace-theme={resolvedTheme}>`.
- Accent tokens split cleanly: `--fm-accent` (`#4F46E5`, `6.29:1` with white), `--fm-accent-hover` (`#4338CA`, `7.90:1` with white), `--fm-accent-text` (`#A5B4FC` dark `9.46:1` / `#4338CA` light `7.90:1`).
- Clerk `<UserButton />` portal uses `getWorkspaceClerkAppearance(resolvedTheme)` (`ClerkAppearance.js`); public sign-in/sign-up `flowMindAuthAppearance` is untouched.
- Future workflow builder components should use `bg-workspace`, `bg-surface`, `bg-surface-secondary`, `border-subtle`, `border-strong`, `text-primary`, `text-secondary`, `text-muted`, `text-accent-text`, `bg-accent`, and `ring-focus-ring`.
