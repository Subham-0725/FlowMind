import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/lib/apiError.js'
import {
  APP_USER_STATUS,
  INITIAL_APP_USER_STATE,
  validateAppUserProfile,
  classifyAppUserError,
  deriveAppUserContextValue,
} from '../src/context/appUserState.js'

const makeProfile = (overrides = {}) => ({
  id: '675000000000000000000001',
  clerkId: 'user_abc',
  email: 'abc@flowmind.dev',
  firstName: 'Ada',
  lastName: 'Lovelace',
  imageUrl: '',
  role: 'user',
  status: 'active',
  preferences: { theme: 'dark', emailNotifications: true },
  createdAt: '2026-12-31T00:00:00.000Z',
  updatedAt: '2026-12-31T00:00:00.000Z',
  ...overrides,
})

describe('appUserState (validateAppUserProfile)', () => {
  it('accepts a valid active MongoDB-backed user profile matching Clerk ID', () => {
    const profile = makeProfile()
    assert.deepEqual(validateAppUserProfile(profile, 'user_abc'), profile)
  })

  it('rejects null, non-objects, missing id, missing preferences, and invalid status', () => {
    assert.throws(() => validateAppUserProfile(null, 'user_abc'), {
      code: 'INVALID_USER_PROFILE',
    })
    assert.throws(() => validateAppUserProfile('bad', 'user_abc'), {
      code: 'INVALID_USER_PROFILE',
    })
    assert.throws(() => validateAppUserProfile(makeProfile({ id: '' }), 'user_abc'), {
      code: 'INVALID_USER_PROFILE',
    })
    assert.throws(
      () => validateAppUserProfile(makeProfile({ preferences: null }), 'user_abc'),
      { code: 'INVALID_USER_PROFILE' }
    )
    assert.throws(
      () => validateAppUserProfile(makeProfile({ status: 'unknown' }), 'user_abc'),
      { code: 'INVALID_USER_STATUS' }
    )
  })

  it('rejects Clerk identity mismatches', () => {
    assert.throws(
      () => validateAppUserProfile(makeProfile({ clerkId: 'user_other' }), 'user_abc'),
      (err) => err instanceof ApiError && err.status === 403 && err.code === 'IDENTITY_MISMATCH'
    )
  })

  it('rejects suspended and deleted accounts returned in profile body', () => {
    assert.throws(
      () => validateAppUserProfile(makeProfile({ status: 'suspended' }), 'user_abc'),
      (err) => err instanceof ApiError && err.status === 403 && err.code === 'ACCOUNT_SUSPENDED'
    )
    assert.throws(
      () => validateAppUserProfile(makeProfile({ status: 'deleted' }), 'user_abc'),
      (err) => err instanceof ApiError && err.status === 403 && err.code === 'ACCOUNT_DELETED'
    )
  })
})

describe('appUserState (classifyAppUserError)', () => {
  it('ignores intentional REQUEST_ABORTED cancellations', () => {
    const out = classifyAppUserError(
      new ApiError(0, 'REQUEST_ABORTED', 'Request was cancelled.')
    )
    assert.deepEqual(out, { ignored: true, status: null, error: null })
  })

  it('maps 403 ACCOUNT_SUSPENDED and ACCOUNT_DELETED to restricted status', () => {
    const s = classifyAppUserError(
      new ApiError(403, 'ACCOUNT_SUSPENDED', 'Suspended')
    )
    assert.equal(s.ignored, false)
    assert.equal(s.status, APP_USER_STATUS.RESTRICTED)
    assert.equal(s.error.code, 'ACCOUNT_SUSPENDED')

    const d = classifyAppUserError(
      new ApiError(403, 'ACCOUNT_DELETED', 'Deleted')
    )
    assert.equal(d.ignored, false)
    assert.equal(d.status, APP_USER_STATUS.RESTRICTED)
    assert.equal(d.error.code, 'ACCOUNT_DELETED')
  })

  it('maps auth, network, timeout, rate limit, and server errors to recoverable error state', () => {
    const codes = [
      [401, 'UNAUTHORIZED'],
      [401, 'AUTH_TOKEN_UNAVAILABLE'],
      [0, 'NETWORK_ERROR'],
      [408, 'REQUEST_TIMEOUT'],
      [429, 'RATE_LIMIT_EXCEEDED'],
      [500, 'INTERNAL_ERROR'],
      [503, 'SERVICE_UNAVAILABLE'],
    ]

    for (const [status, code] of codes) {
      const out = classifyAppUserError(new ApiError(status, code, 'msg'))
      assert.equal(out.ignored, false)
      assert.equal(out.status, APP_USER_STATUS.ERROR)
      assert.equal(out.error.code, code)
    }

    const wrapped = classifyAppUserError(new Error('unexpected'))
    assert.equal(wrapped.ignored, false)
    assert.equal(wrapped.status, APP_USER_STATUS.ERROR)
    assert.equal(wrapped.error.code, 'USER_FETCH_FAILED')
  })
})

describe('appUserState (deriveAppUserContextValue)', () => {
  const noop = () => Promise.resolve(null)

  it('returns idle while Clerk is initializing', () => {
    const val = deriveAppUserContextValue({
      state: { identityKey: 'user_a:sess_1', user: makeProfile(), status: 'ready', error: null },
      isLoaded: false,
      isSignedIn: false,
      currentIdentityKey: null,
      refreshUser: noop,
    })
    assert.equal(val.status, APP_USER_STATUS.IDLE)
    assert.equal(val.user, null)
    assert.equal(val.isLoading, false)
  })

  it('clears previous user immediately on sign-out even before effect cleanup runs', () => {
    const val = deriveAppUserContextValue({
      state: { identityKey: 'user_a:sess_1', user: makeProfile(), status: 'ready', error: null },
      isLoaded: true,
      isSignedIn: false,
      currentIdentityKey: null,
      refreshUser: noop,
    })
    assert.equal(val.status, APP_USER_STATUS.UNAUTHENTICATED)
    assert.equal(val.user, null)
    assert.equal(val.error, null)
    assert.equal(val.isLoading, false)
  })

  it('never exposes User A profile when identity switches to User B (even before effect cleanup)', () => {
    const val = deriveAppUserContextValue({
      state: {
        identityKey: 'user_a:sess_1',
        user: makeProfile({ clerkId: 'user_a' }),
        status: APP_USER_STATUS.READY,
        error: null,
      },
      isLoaded: true,
      isSignedIn: true,
      currentIdentityKey: 'user_b:sess_2',
      refreshUser: noop,
    })
    assert.equal(val.status, APP_USER_STATUS.LOADING)
    assert.equal(val.user, null)
    assert.equal(val.isLoading, true)
    assert.equal(val.error, null)
  })

  it('exposes user only when identity matches and status is ready', () => {
    const profile = makeProfile({ clerkId: 'user_a' })
    const ready = deriveAppUserContextValue({
      state: {
        identityKey: 'user_a:sess_1',
        user: profile,
        status: APP_USER_STATUS.READY,
        error: null,
      },
      isLoaded: true,
      isSignedIn: true,
      currentIdentityKey: 'user_a:sess_1',
      refreshUser: noop,
    })
    assert.equal(ready.status, APP_USER_STATUS.READY)
    assert.deepEqual(ready.user, profile)
    assert.equal(ready.isLoading, false)

    const restricted = deriveAppUserContextValue({
      state: {
        identityKey: 'user_a:sess_1',
        user: profile,
        status: APP_USER_STATUS.RESTRICTED,
        error: new ApiError(403, 'ACCOUNT_SUSPENDED', 'Suspended'),
      },
      isLoaded: true,
      isSignedIn: true,
      currentIdentityKey: 'user_a:sess_1',
      refreshUser: noop,
    })
    assert.equal(restricted.status, APP_USER_STATUS.RESTRICTED)
    assert.equal(restricted.user, null)
    assert.equal(restricted.error.code, 'ACCOUNT_SUSPENDED')
  })

  it('starts in safe INITIAL_APP_USER_STATE', () => {
    assert.equal(INITIAL_APP_USER_STATE.user, null)
    assert.equal(INITIAL_APP_USER_STATE.status, APP_USER_STATUS.IDLE)
    assert.equal(INITIAL_APP_USER_STATE.error, null)
  })
})
