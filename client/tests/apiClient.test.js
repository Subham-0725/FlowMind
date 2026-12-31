import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { validateApiBaseUrl, createFrontendEnv } from '../src/config/env.js'
import { resolveApiUrl, createApiClient } from '../src/lib/apiClient.js'
import { ApiError } from '../src/lib/apiError.js'
import {
  getCurrentUser,
  updateUserPreferences,
  createUserService,
} from '../src/services/user.service.js'

const BASE_URL = 'http://localhost:5000/api/v1'

const makeJsonResponse = (status, body, extraHeaders = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...extraHeaders },
  })

describe('env.js (validateApiBaseUrl & createFrontendEnv)', () => {
  it('allows local HTTP in dev, requires HTTPS in prod, and strips trailing slashes', () => {
    assert.equal(
      validateApiBaseUrl('http://localhost:5000/api/v1///', { isProd: false }),
      'http://localhost:5000/api/v1'
    )
    assert.equal(
      validateApiBaseUrl('https://api.flowmind.dev/api/v1/', { isProd: true }),
      'https://api.flowmind.dev/api/v1'
    )
    assert.throws(
      () => validateApiBaseUrl('http://api.flowmind.dev/api/v1', { isProd: true }),
      /https:\/\//
    )
  })

  it('rejects missing, invalid, non-http, query, or hash URLs', () => {
    assert.throws(() => validateApiBaseUrl(''), /Missing/)
    assert.throws(() => validateApiBaseUrl('not-a-url'), /valid HTTP/)
    assert.throws(() => validateApiBaseUrl('ftp://example.com/api/v1'), /http/)
    assert.throws(
      () => validateApiBaseUrl('http://localhost:5000/api/v1?x=1'),
      /query/
    )
    assert.throws(
      () => validateApiBaseUrl('http://localhost:5000/api/v1#top'),
      /hash/
    )
  })

  it('creates a frozen env object with only public values', () => {
    const e = createFrontendEnv({
      VITE_API_BASE_URL: 'http://localhost:5000/api/v1/',
      VITE_CLERK_PUBLISHABLE_KEY: 'pk_test_example',
      DEV: true,
      PROD: false,
    })
    assert.equal(e.apiBaseUrl, 'http://localhost:5000/api/v1')
    assert.equal(Object.isFrozen(e), true)
  })
})

describe('apiClient (resolveApiUrl)', () => {
  it('preserves /api/v1 base path across leading and trailing slash combinations', () => {
    assert.equal(
      resolveApiUrl('http://localhost:5000/api/v1', '/users/me'),
      'http://localhost:5000/api/v1/users/me'
    )
    assert.equal(
      resolveApiUrl('http://localhost:5000/api/v1/', 'users/me/preferences'),
      'http://localhost:5000/api/v1/users/me/preferences'
    )
  })

  it('rejects external URLs, protocol-relative URLs, backslashes, and path traversal', () => {
    const badEndpoints = [
      '',
      '   ',
      'https://evil.example/api/v1/users/me',
      'http://localhost:5000/api/health',
      '//evil.example/steal',
      'javascript:alert(1)',
      '../health',
      '/users/../../health',
      'users\\..\\health',
    ]

    for (const ep of badEndpoints) {
      assert.throws(
        () => resolveApiUrl(BASE_URL, ep),
        (err) => err instanceof ApiError && err.code === 'INVALID_ENDPOINT',
        `Expected endpoint to be rejected: ${ep}`
      )
    }
  })
})

describe('apiClient (HTTP, errors, auth, timeout, cancellation)', () => {
  it('handles JSON GET/POST/PATCH/PUT/DELETE and serializes request bodies', async () => {
    const seen = []
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async (url, init) => {
        seen.push({ url, init })
        return makeJsonResponse(200, { success: true, data: { ok: true } })
      },
    })

    await client.get('/users/me')
    await client.post('/items', { name: 'a' })
    await client.patch('/users/me/preferences', { theme: 'light' })
    await client.put('/items/1', { name: 'b' })
    await client.delete('/items/1')

    assert.equal(seen[0].init.method, 'GET')
    assert.equal(seen[0].init.body, undefined)
    assert.equal(seen[1].init.method, 'POST')
    assert.equal(seen[1].init.body, '{"name":"a"}')
    assert.equal(seen[1].init.headers['Content-Type'], 'application/json')
    assert.equal(seen[2].init.method, 'PATCH')
    assert.equal(seen[3].init.method, 'PUT')
    assert.equal(seen[4].init.method, 'DELETE')
  })

  it('rejects body on GET requests', async () => {
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async () => makeJsonResponse(200, {}),
    })
    await assert.rejects(
      () => client.request('/users/me', { method: 'GET', body: { a: 1 } }),
      (err) => err instanceof ApiError && err.code === 'INVALID_REQUEST'
    )
  })

  it('handles HTTP 204 empty responses cleanly', async () => {
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async () => new Response(null, { status: 204 }),
    })
    const result = await client.delete('/items/1')
    assert.equal(result, null)
  })

  it('preserves structured backend error codes, messages, and details', async () => {
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async () =>
        makeJsonResponse(400, {
          success: false,
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: [{ field: 'theme', message: 'Invalid enum value' }],
        }),
    })

    await assert.rejects(
      () => client.patch('/users/me/preferences', { theme: 'blue' }),
      (err) =>
        err instanceof ApiError &&
        err.status === 400 &&
        err.code === 'VALIDATION_ERROR' &&
        err.details.length === 1
    )
  })

  it('maps non-JSON HTML error responses safely without exposing raw HTML', async () => {
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async () =>
        new Response('<html><body>Internal stack trace secret</body></html>', {
          status: 503,
          headers: { 'content-type': 'text/html' },
        }),
    })

    await assert.rejects(
      () => client.get('/users/me'),
      (err) =>
        err instanceof ApiError &&
        err.status === 503 &&
        err.code === 'SERVICE_UNAVAILABLE' &&
        !err.message.includes('<html>') &&
        !err.message.includes('secret')
    )
  })

  it('maps network failures cleanly and does not retry mutations', async () => {
    let calls = 0
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async () => {
        calls += 1
        throw new TypeError('fetch failed')
      },
    })

    await assert.rejects(
      () => client.patch('/users/me/preferences', { theme: 'dark' }),
      (err) => err instanceof ApiError && err.code === 'NETWORK_ERROR'
    )
    assert.equal(calls, 1)
  })

  it('handles timeouts with REQUEST_TIMEOUT (408)', async () => {
    const client = createApiClient({
      baseUrl: BASE_URL,
      defaultTimeoutMs: 20,
      fetchImpl: async (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            const err = new Error('aborted')
            err.name = 'AbortError'
            reject(err)
          })
        }),
    })

    await assert.rejects(
      () => client.get('/users/me'),
      (err) =>
        err instanceof ApiError &&
        err.status === 408 &&
        err.code === 'REQUEST_TIMEOUT'
    )
  })

  it('handles caller AbortSignal cancellation with REQUEST_ABORTED', async () => {
    const ac = new AbortController()
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            const err = new Error('aborted')
            err.name = 'AbortError'
            reject(err)
          })
        }),
    })

    const promise = client.get('/users/me', { signal: ac.signal })
    ac.abort()

    await assert.rejects(
      () => promise,
      (err) => err instanceof ApiError && err.code === 'REQUEST_ABORTED'
    )
  })

  it('attaches Clerk token, prevents header override, and omits auth on public calls', async () => {
    const seenHeaders = []
    let seenRedirect = null

    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async (_url, init) => {
        seenHeaders.push(init.headers)
        seenRedirect = init.redirect
        return makeJsonResponse(200, { success: true, data: {} })
      },
    })

    await client.get('/users/me', {
      requireAuth: true,
      getToken: async () => 'trusted_token_123',
      headers: { Authorization: 'Bearer EVIL_OVERRIDE' },
    })
    assert.equal(seenHeaders[0].Authorization, 'Bearer trusted_token_123')
    assert.equal(seenRedirect, 'manual')

    await client.get('/public', {
      requireAuth: false,
      headers: { authorization: 'Bearer SHOULD_BE_STRIPPED' },
    })
    assert.equal(seenHeaders[1].Authorization, undefined)
    assert.equal(seenHeaders[1].authorization, undefined)
  })

  it('rejects authenticated requests when token is missing and blocks auth redirects', async () => {
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'https://evil.example/steal' },
        }),
    })

    await assert.rejects(
      () => client.get('/users/me', { requireAuth: true, getToken: async () => null }),
      (err) => err instanceof ApiError && err.code === 'AUTH_TOKEN_UNAVAILABLE'
    )

    await assert.rejects(
      () =>
        client.get('/users/me', {
          requireAuth: true,
          getToken: async () => 'tok_123',
        }),
      (err) => err instanceof ApiError && err.code === 'REDIRECT_BLOCKED'
    )
  })

  it('enforces cache: no-store on authenticated requests and preserves public cache behavior', async () => {
    const seenCaches = []
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async (_url, init) => {
        seenCaches.push(init.cache)
        return makeJsonResponse(200, { success: true, data: {} })
      },
    })

    await client.get('/users/me', {
      requireAuth: true,
      getToken: async () => 'tok_123',
      cache: 'force-cache',
    })
    assert.equal(seenCaches[0], 'no-store')

    await client.get('/public', { requireAuth: false })
    assert.equal(seenCaches[1], undefined)

    await client.get('/public', { requireAuth: false, cache: 'default' })
    assert.equal(seenCaches[2], 'default')
  })
})

describe('user.service (DI frontend service)', () => {
  it('calls GET /users/me and PATCH /users/me/preferences preserving partial payloads', async () => {
    const calls = []
    const client = createApiClient({
      baseUrl: BASE_URL,
      fetchImpl: async (url, init) => {
        calls.push({ url, method: init.method, body: init.body })
        if (init.method === 'GET') {
          return makeJsonResponse(200, {
            success: true,
            data: { id: 'u1', clerkId: 'user_1' },
          })
        }
        return makeJsonResponse(200, {
          success: true,
          data: { preferences: { theme: 'light', emailNotifications: true } },
        })
      },
    })

    const svc = createUserService(client)
    const me = await getCurrentUser(client)
    assert.deepEqual(me, { id: 'u1', clerkId: 'user_1' })

    const updated = await updateUserPreferences(client, { theme: 'light' })
    assert.deepEqual(updated, {
      preferences: { theme: 'light', emailNotifications: true },
    })

    const me2 = await svc.getCurrentUser()
    assert.deepEqual(me2, { id: 'u1', clerkId: 'user_1' })

    assert.equal(calls[0].url, 'http://localhost:5000/api/v1/users/me')
    assert.equal(calls[0].method, 'GET')
    assert.equal(calls[1].url, 'http://localhost:5000/api/v1/users/me/preferences')
    assert.equal(calls[1].method, 'PATCH')
    assert.equal(calls[1].body, '{"theme":"light"}')
  })
})
