const normalizeBaseUrl = (url) => url.replace(/\/+$/, '')

/**
 * Validates and normalizes `VITE_API_BASE_URL`.
 * - Allows `http://` and `https://` in development.
 * - Requires `https://` in production builds.
 * - Rejects query strings, hashes, and trailing slashes (preserving `/api/v1`).
 */
export function validateApiBaseUrl(rawUrl, { isProd = false } = {}) {
  if (typeof rawUrl !== 'string' || rawUrl.trim() === '') {
    throw new Error(
      'Missing VITE_API_BASE_URL. Set it in client/.env (e.g. http://localhost:5000/api/v1).'
    )
  }

  let parsed
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    throw new Error('VITE_API_BASE_URL must be a valid HTTP or HTTPS URL.')
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('VITE_API_BASE_URL must use http:// or https://.')
  }

  if (isProd && parsed.protocol !== 'https:') {
    throw new Error('VITE_API_BASE_URL must use https:// in production.')
  }

  if (parsed.search || parsed.hash) {
    throw new Error(
      'VITE_API_BASE_URL must not contain query parameters or hash fragments.'
    )
  }

  return normalizeBaseUrl(parsed.toString())
}

/**
 * Creates a frozen frontend environment object from a Vite `import.meta.env` map.
 * Never reads or exposes backend-only secrets.
 */
export function createFrontendEnv(metaEnv = {}) {
  const isProd = Boolean(metaEnv.PROD)
  const isDev = Boolean(metaEnv.DEV)
  const apiBaseUrl = validateApiBaseUrl(metaEnv.VITE_API_BASE_URL, { isProd })
  const clerkPublishableKey =
    typeof metaEnv.VITE_CLERK_PUBLISHABLE_KEY === 'string'
      ? metaEnv.VITE_CLERK_PUBLISHABLE_KEY.trim()
      : ''

  return Object.freeze({
    apiBaseUrl,
    clerkPublishableKey,
    isProd,
    isDev,
  })
}

export const env =
  typeof import.meta !== 'undefined' && import.meta.env
    ? createFrontendEnv(import.meta.env)
    : null

export default env
