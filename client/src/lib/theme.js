export const DEFAULT_THEME = 'dark'
export const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)'

const VALID_THEME_PREFERENCES = new Set(['light', 'dark', 'system'])
const VALID_RESOLVED_THEMES = new Set(['light', 'dark'])

/**
 * Normalizes a persisted user theme preference.
 * Missing, null, or invalid values safely fall back to `"dark"`.
 */
export function normalizeThemePreference(preference) {
  if (typeof preference === 'string' && VALID_THEME_PREFERENCES.has(preference)) {
    return preference
  }
  return DEFAULT_THEME
}

/**
 * Resolves the effective workspace theme (`"light" | "dark"`) from a user
 * preference and the current operating system theme. Pure and deterministic.
 */
export function resolveTheme(preference, systemTheme = DEFAULT_THEME) {
  const normalizedPreference = normalizeThemePreference(preference)
  const normalizedSystem = VALID_RESOLVED_THEMES.has(systemTheme)
    ? systemTheme
    : DEFAULT_THEME

  if (normalizedPreference === 'system') {
    return normalizedSystem
  }

  return normalizedPreference
}

/**
 * Detects the current OS color scheme via `window.matchMedia`.
 * Falls back safely to `"dark"` when browser APIs are unavailable.
 */
export function getSystemTheme(matchMediaFn) {
  const matcher =
    typeof matchMediaFn === 'function'
      ? matchMediaFn
      : typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? (q) => window.matchMedia(q)
        : null

  if (!matcher) {
    return DEFAULT_THEME
  }

  try {
    const mediaQuery = matcher(SYSTEM_DARK_QUERY)
    if (!mediaQuery || typeof mediaQuery.matches !== 'boolean') {
      return DEFAULT_THEME
    }
    return mediaQuery.matches ? 'dark' : 'light'
  } catch {
    return DEFAULT_THEME
  }
}

/**
 * Subscribes to OS color-scheme changes without polling.
 * Returns a cleanup function suitable for `useEffect`.
 */
export function subscribeToSystemTheme(onChange, matchMediaFn) {
  if (typeof onChange !== 'function') {
    return () => {}
  }

  const matcher =
    typeof matchMediaFn === 'function'
      ? matchMediaFn
      : typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? (q) => window.matchMedia(q)
        : null

  if (!matcher) {
    return () => {}
  }

  let mediaQuery
  try {
    mediaQuery = matcher(SYSTEM_DARK_QUERY)
  } catch {
    return () => {}
  }

  if (!mediaQuery) {
    return () => {}
  }

  const handleChange = (event) => {
    onChange(event?.matches ? 'dark' : 'light')
  }

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }

  if (typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(handleChange)
    return () => mediaQuery.removeListener(handleChange)
  }

  return () => {}
}

/**
 * Derives the public ThemeContext value from AppUserContext + OS theme.
 * Falls back safely to `"dark"` whenever the authenticated user is not ready
 * (idle, unauthenticated, loading, restricted, or error) to guarantee zero
 * cross-account theme leakage.
 */
export function deriveThemeState({ appUserStatus, appUser, systemTheme }) {
  const normalizedSystem = VALID_RESOLVED_THEMES.has(systemTheme)
    ? systemTheme
    : DEFAULT_THEME

  const isThemeReady =
    appUserStatus === 'ready' && Boolean(appUser?.preferences?.theme)

  const preference = isThemeReady
    ? normalizeThemePreference(appUser.preferences.theme)
    : DEFAULT_THEME

  const resolvedTheme = resolveTheme(preference, normalizedSystem)

  return {
    preference,
    resolvedTheme,
    systemTheme: normalizedSystem,
    isThemeReady,
  }
}
