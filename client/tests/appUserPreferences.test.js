import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/lib/apiError.js'
import {
  APP_USER_STATUS,
  INITIAL_PREFERENCES_STATE,
  validatePreferencesInput,
  validatePreferencesResponse,
  applyConfirmedPreferences,
  mergeRefreshedProfile,
  derivePreferencesContextValue,
} from '../src/context/appUserState.js'

const makeProfile = (overrides = {}) => ({
  id: 'u1',
  clerkId: 'user_a',
  email: 'a@flowmind.dev',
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

describe('validatePreferencesInput', () => {
  it('accepts valid partial and full preference updates including boolean false', () => {
    assert.deepEqual(validatePreferencesInput({ theme: 'light' }), {
      theme: 'light',
    })
    assert.deepEqual(validatePreferencesInput({ theme: 'system' }), {
      theme: 'system',
    })
    assert.deepEqual(validatePreferencesInput({ emailNotifications: false }), {
      emailNotifications: false,
    })
    assert.deepEqual(
      validatePreferencesInput({ theme: 'dark', emailNotifications: true }),
      { theme: 'dark', emailNotifications: true }
    )
  })

  it('rejects empty, unknown, invalid enum, wrong type, null, array, and primitive payloads', () => {
    const invalid = [
      {},
      { theme: 'blue' },
      { emailNotifications: 'false' },
      { emailNotifications: 0 },
      { theme: null },
      { emailNotifications: null },
      { role: 'admin' },
      { theme: 'dark', clerkId: 'user_b' },
      { $set: { role: 'admin' } },
      ['light'],
      'light',
      null,
      undefined,
    ]

    for (const payload of invalid) {
      assert.throws(
        () => validatePreferencesInput(payload),
        (err) => err instanceof ApiError && err.status === 400 && err.code === 'VALIDATION_ERROR',
        `Expected rejection for: ${JSON.stringify(payload)}`
      )
    }
  })
})

describe('validatePreferencesResponse', () => {
  it('accepts valid unwrapped backend preference response', () => {
    assert.deepEqual(
      validatePreferencesResponse({
        preferences: { theme: 'light', emailNotifications: false },
      }),
      { theme: 'light', emailNotifications: false }
    )
  })

  it('rejects missing, null, or invalid response shapes', () => {
    const bad = [
      null,
      {},
      { preferences: null },
      { preferences: { theme: 'purple', emailNotifications: true } },
      { preferences: { theme: 'dark', emailNotifications: 'true' } },
    ]
    for (const payload of bad) {
      assert.throws(
        () => validatePreferencesResponse(payload),
        (err) =>
          err instanceof ApiError &&
          err.status === 500 &&
          err.code === 'INVALID_PREFERENCES_RESPONSE'
      )
    }
  })
})

describe('applyConfirmedPreferences & mergeRefreshedProfile', () => {
  it('updates only preferences and preserves unrelated user fields and timestamps', () => {
    const profile = makeProfile()
    const state = {
      identityKey: 'user_a:s1',
      user: profile,
      status: APP_USER_STATUS.READY,
      error: null,
    }

    const next = applyConfirmedPreferences(state, 'user_a:s1', {
      theme: 'light',
      emailNotifications: false,
    })

    assert.deepEqual(next.user.preferences, {
      theme: 'light',
      emailNotifications: false,
    })
    assert.equal(next.user.id, profile.id)
    assert.equal(next.user.role, profile.role)
    assert.equal(next.user.email, profile.email)
    assert.equal(next.user.updatedAt, profile.updatedAt)
  })

  it('ignores stale mutation confirmation belonging to an old identity key', () => {
    const state = {
      identityKey: 'user_b:s2',
      user: makeProfile({ clerkId: 'user_b' }),
      status: APP_USER_STATUS.READY,
      error: null,
    }

    const next = applyConfirmedPreferences(state, 'user_a:s1', {
      theme: 'light',
      emailNotifications: false,
    })

    assert.equal(next, state)
    assert.equal(next.user.preferences.theme, 'dark')
  })

  it('preserves newer confirmed preferences when an older GET /users/me resolves late', () => {
    const prevState = {
      identityKey: 'user_a:s1',
      user: makeProfile({
        preferences: { theme: 'light', emailNotifications: false },
      }),
      status: APP_USER_STATUS.READY,
      error: null,
    }
    const staleFetched = makeProfile({
      firstName: 'AdaUpdated',
      preferences: { theme: 'dark', emailNotifications: true },
    })

    const merged = mergeRefreshedProfile(prevState, 'user_a:s1', staleFetched, true)
    assert.equal(merged.user.firstName, 'AdaUpdated')
    assert.deepEqual(merged.user.preferences, {
      theme: 'light',
      emailNotifications: false,
    })

    const normal = mergeRefreshedProfile(prevState, 'user_a:s1', staleFetched, false)
    assert.deepEqual(normal.user.preferences, {
      theme: 'dark',
      emailNotifications: true,
    })
  })
})

describe('derivePreferencesContextValue', () => {
  it('clears mutation loading and error state on sign-out, account switch, or non-ready status', () => {
    const activePref = {
      identityKey: 'user_a:s1',
      isUpdating: true,
      error: new ApiError(500, 'SERVER_ERROR', 'boom'),
    }

    assert.deepEqual(
      derivePreferencesContextValue({
        prefState: activePref,
        isLoaded: true,
        isSignedIn: false,
        currentIdentityKey: null,
        appUserStatus: APP_USER_STATUS.UNAUTHENTICATED,
      }),
      { isUpdatingPreferences: false, preferencesError: null }
    )

    assert.deepEqual(
      derivePreferencesContextValue({
        prefState: activePref,
        isLoaded: true,
        isSignedIn: true,
        currentIdentityKey: 'user_b:s2',
        appUserStatus: APP_USER_STATUS.READY,
      }),
      { isUpdatingPreferences: false, preferencesError: null }
    )

    assert.deepEqual(
      derivePreferencesContextValue({
        prefState: activePref,
        isLoaded: true,
        isSignedIn: true,
        currentIdentityKey: 'user_a:s1',
        appUserStatus: APP_USER_STATUS.RESTRICTED,
      }),
      { isUpdatingPreferences: false, preferencesError: null }
    )

    assert.deepEqual(
      derivePreferencesContextValue({
        prefState: activePref,
        isLoaded: true,
        isSignedIn: true,
        currentIdentityKey: 'user_a:s1',
        appUserStatus: APP_USER_STATUS.READY,
      }),
      { isUpdatingPreferences: true, preferencesError: activePref.error }
    )

    assert.equal(INITIAL_PREFERENCES_STATE.isUpdating, false)
    assert.equal(INITIAL_PREFERENCES_STATE.error, null)
  })
})
