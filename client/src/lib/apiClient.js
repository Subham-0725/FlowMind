import { ApiError, createApiErrorFromStatus } from './apiError.js'

export const DEFAULT_TIMEOUT_MS = 15_000

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PATCH', 'PUT', 'DELETE'])

/**
 * Safely resolves a relative API endpoint against a validated base URL.
 * - Preserves the base path (e.g. `/api/v1`).
 * - Rejects absolute URLs, protocol-relative URLs, schemes, backslashes, and `..`.
 * - Verifies the resolved origin and base-path prefix cannot escape.
 */
export function resolveApiUrl(baseUrl, endpoint) {
  if (typeof baseUrl !== 'string' || baseUrl.trim() === '') {
    throw new ApiError(0, 'INVALID_BASE_URL', 'API base URL is not configured.')
  }

  if (typeof endpoint !== 'string' || endpoint.trim() === '') {
    throw new ApiError(0, 'INVALID_ENDPOINT', 'API endpoint must be a non-empty string.')
  }

  const trimmed = endpoint.trim()

  if (
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    throw new ApiError(
      0,
      'INVALID_ENDPOINT',
      'External or absolute request URLs are not allowed.'
    )
  }

  const pathOnly = trimmed.split(/[?#]/, 1)[0]
  const segments = pathOnly.split('/')
  if (segments.some((seg) => seg === '..')) {
    throw new ApiError(
      0,
      'INVALID_ENDPOINT',
      'Path traversal segments are not allowed in API endpoints.'
    )
  }

  const base = new URL(`${baseUrl.replace(/\/+$/, '')}/`)
  const relative = trimmed.replace(/^\/+/, '')
  const resolved = new URL(relative, base)

  if (resolved.origin !== base.origin) {
    throw new ApiError(
      0,
      'INVALID_ENDPOINT',
      'Request URL escaped the configured API origin.'
    )
  }

  const basePathPrefix = base.pathname.endsWith('/')
    ? base.pathname
    : `${base.pathname}/`

  if (
    resolved.pathname !== basePathPrefix.slice(0, -1) &&
    !resolved.pathname.startsWith(basePathPrefix)
  ) {
    throw new ApiError(
      0,
      'INVALID_ENDPOINT',
      'Request URL escaped the configured API base path.'
    )
  }

  return resolved.toString()
}

const stripAuthorizationHeader = (headers) => {
  const sanitized = {}
  if (!headers || typeof headers !== 'object') {
    return sanitized
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() !== 'authorization') {
      sanitized[key] = value
    }
  }
  return sanitized
}

const hasHeader = (headers, targetName) =>
  Object.keys(headers).some((k) => k.toLowerCase() === targetName.toLowerCase())

const parseJsonSafely = async (response) => {
  const contentType = response.headers?.get?.('content-type') || ''
  if (!contentType.toLowerCase().includes('application/json')) {
    return { isJson: false, data: null }
  }

  const text = await response.text()
  if (!text || !text.trim()) {
    return { isJson: true, data: null }
  }

  try {
    return { isJson: true, data: JSON.parse(text) }
  } catch {
    return { isJson: false, data: null }
  }
}

/**
 * Framework-independent HTTP client built on native `fetch`.
 * Supports timeout cleanup, AbortSignal propagation, strict URL checks,
 * safe JSON/empty/non-JSON handling, and non-forwarding authenticated redirects.
 *
 * No automatic retries are performed on mutations.
 * No global mutable auth state is stored.
 */
export function createApiClient({
  baseUrl,
  fetchImpl = globalThis.fetch,
  defaultTimeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  const request = async (
    endpoint,
    {
      method = 'GET',
      body,
      headers = {},
      getToken,
      requireAuth = false,
      signal,
      timeoutMs = defaultTimeoutMs,
      cache,
    } = {}
  ) => {
    const normalizedMethod = String(method).toUpperCase()
    if (!ALLOWED_METHODS.has(normalizedMethod)) {
      throw new ApiError(
        0,
        'INVALID_METHOD',
        `Unsupported HTTP method: ${normalizedMethod}`
      )
    }

    const url = resolveApiUrl(baseUrl, endpoint)

    if (normalizedMethod === 'GET' && body !== undefined) {
      throw new ApiError(
        0,
        'INVALID_REQUEST',
        'GET requests cannot include a request body.'
      )
    }

    // Never allow caller headers to override or inject Authorization.
    const requestHeaders = stripAuthorizationHeader(headers)

    if (requireAuth) {
      if (typeof getToken !== 'function') {
        throw new ApiError(
          401,
          'AUTH_TOKEN_UNAVAILABLE',
          'Authentication token provider is missing.'
        )
      }

      let token
      try {
        token = await getToken()
      } catch {
        throw new ApiError(
          401,
          'AUTH_TOKEN_UNAVAILABLE',
          'Unable to retrieve authentication token.'
        )
      }

      if (typeof token !== 'string' || token.trim() === '') {
        throw new ApiError(
          401,
          'AUTH_TOKEN_UNAVAILABLE',
          'Authentication token is unavailable.'
        )
      }

      requestHeaders.Authorization = `Bearer ${token.trim()}`
    }

    let serializedBody
    if (body !== undefined) {
      if (typeof body === 'string') {
        serializedBody = body
      } else {
        serializedBody = JSON.stringify(body)
        if (!hasHeader(requestHeaders, 'content-type')) {
          requestHeaders['Content-Type'] = 'application/json'
        }
      }
    }

    if (!hasHeader(requestHeaders, 'accept')) {
      requestHeaders.Accept = 'application/json'
    }

    const controller = new AbortController()
    let didTimeout = false
    let callerAborted = false

    const onCallerAbort = () => {
      callerAborted = true
      controller.abort()
    }

    if (signal) {
      if (signal.aborted) {
        throw new ApiError(0, 'REQUEST_ABORTED', 'Request was cancelled.')
      }
      signal.addEventListener('abort', onCallerAbort, { once: true })
    }

    const timer =
      typeof timeoutMs === 'number' && timeoutMs > 0
        ? setTimeout(() => {
            didTimeout = true
            controller.abort()
          }, timeoutMs)
        : null

    let response
    try {
      const fetchOptions = {
        method: normalizedMethod,
        headers: requestHeaders,
        body: serializedBody,
        signal: controller.signal,
        // Never follow redirects automatically on authenticated requests so
        // Authorization headers cannot be forwarded to unintended origins.
        redirect: requireAuth ? 'manual' : 'follow',
      }

      // Enforce no-store centrally on authenticated requests; caller options
      // cannot override it. Public requests retain their existing behavior.
      if (requireAuth) {
        fetchOptions.cache = 'no-store'
      } else if (cache !== undefined) {
        fetchOptions.cache = cache
      }

      response = await fetchImpl(url, fetchOptions)
    } catch (error) {
      if (callerAborted) {
        throw new ApiError(0, 'REQUEST_ABORTED', 'Request was cancelled.')
      }
      if (didTimeout) {
        throw new ApiError(
          408,
          'REQUEST_TIMEOUT',
          'Request timed out. Please try again.'
        )
      }
      if (error?.name === 'AbortError') {
        throw new ApiError(0, 'REQUEST_ABORTED', 'Request was cancelled.')
      }
      throw new ApiError(
        0,
        'NETWORK_ERROR',
        'Unable to reach the server. Please check your connection.'
      )
    } finally {
      if (timer !== null) {
        clearTimeout(timer)
      }
      if (signal) {
        signal.removeEventListener('abort', onCallerAbort)
      }
    }

    // Reject redirected authenticated responses to prevent credential leaks
    if (
      requireAuth &&
      (response.type === 'opaqueredirect' ||
        (response.status >= 300 && response.status < 400))
    ) {
      throw new ApiError(
        response.status || 0,
        'REDIRECT_BLOCKED',
        'Authenticated request received an unexpected redirect.'
      )
    }

    if (response.status === 204 || response.status === 205) {
      return null
    }

    const parsed = await parseJsonSafely(response)

    if (!response.ok) {
      throw createApiErrorFromStatus(response.status, parsed.data)
    }

    if (!parsed.isJson) {
      throw new ApiError(
        response.status,
        'INVALID_RESPONSE',
        'Server returned an unexpected response format.'
      )
    }

    return parsed.data
  }

  return {
    request,
    get: (endpoint, options) => request(endpoint, { ...options, method: 'GET' }),
    post: (endpoint, body, options) =>
      request(endpoint, { ...options, method: 'POST', body }),
    patch: (endpoint, body, options) =>
      request(endpoint, { ...options, method: 'PATCH', body }),
    put: (endpoint, body, options) =>
      request(endpoint, { ...options, method: 'PUT', body }),
    delete: (endpoint, options) =>
      request(endpoint, { ...options, method: 'DELETE' }),
  }
}

export default createApiClient
