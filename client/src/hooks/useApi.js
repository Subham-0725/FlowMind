import { useCallback, useMemo } from 'react'
import { useAuth } from '@clerk/react'
import { env } from '../config/env.js'
import { createApiClient } from '../lib/apiClient.js'
import { ApiError } from '../lib/apiError.js'

/**
 * React hook wrapping the framework-independent API client with Clerk auth.
 * - Retrieves fresh session tokens per request via `useAuth().getToken`.
 * - Never persists tokens in localStorage/sessionStorage or uses `window.Clerk`.
 * - Blocks authenticated requests while Clerk is loading or signed out.
 * - Supports `{ requireAuth: false }` for public endpoints.
 * - Returns memoized request helpers to prevent unnecessary effect re-runs.
 */
export function useApi() {
  const { getToken, isLoaded, isSignedIn } = useAuth()

  const client = useMemo(
    () => createApiClient({ baseUrl: env.apiBaseUrl }),
    []
  )

  const request = useCallback(
    async (endpoint, options = {}) => {
      const { requireAuth = true, ...rest } = options

      if (requireAuth) {
        if (!isLoaded) {
          throw new ApiError(
            401,
            'AUTH_NOT_READY',
            'Authentication is still loading.'
          )
        }
        if (!isSignedIn) {
          throw new ApiError(
            401,
            'UNAUTHENTICATED',
            'Please sign in to continue.'
          )
        }
      }

      return client.request(endpoint, {
        ...rest,
        requireAuth,
        getToken: requireAuth ? () => getToken() : undefined,
      })
    },
    [client, getToken, isLoaded, isSignedIn]
  )

  const get = useCallback(
    (endpoint, options) => request(endpoint, { ...options, method: 'GET' }),
    [request]
  )

  const post = useCallback(
    (endpoint, body, options) =>
      request(endpoint, { ...options, method: 'POST', body }),
    [request]
  )

  const patch = useCallback(
    (endpoint, body, options) =>
      request(endpoint, { ...options, method: 'PATCH', body }),
    [request]
  )

  const put = useCallback(
    (endpoint, body, options) =>
      request(endpoint, { ...options, method: 'PUT', body }),
    [request]
  )

  const del = useCallback(
    (endpoint, options) => request(endpoint, { ...options, method: 'DELETE' }),
    [request]
  )

  return useMemo(
    () => ({
      request,
      get,
      post,
      patch,
      put,
      delete: del,
      isAuthLoaded: isLoaded,
      isSignedIn: Boolean(isSignedIn),
    }),
    [request, get, post, patch, put, del, isLoaded, isSignedIn]
  )
}

export default useApi
