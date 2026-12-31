import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/lib/apiError.js'
import {
  THEME_OPTIONS,
  buildThemePreferencePayload,
  buildEmailNotificationsPayload,
  isAmbiguousPreferenceError,
  getPreferenceErrorCopy,
} from '../src/components/settings/settingsHelpers.js'

describe('settingsHelpers', () => {
  it('exposes the three supported theme options in order', () => {
    assert.deepEqual(
      THEME_OPTIONS.map((o) => o.value),
      ['light', 'dark', 'system']
    )
  })

  it('returns null when selecting the already-confirmed theme and partial payload otherwise', () => {
    assert.equal(buildThemePreferencePayload('dark', 'dark'), null)
    assert.equal(buildThemePreferencePayload('dark', 'blue'), null)
    assert.deepEqual(buildThemePreferencePayload('dark', 'light'), {
      theme: 'light',
    })
    assert.deepEqual(buildThemePreferencePayload('light', 'system'), {
      theme: 'system',
    })
  })

  it('builds partial emailNotifications payloads and ignores no-op or non-boolean inputs', () => {
    assert.equal(buildEmailNotificationsPayload(true, true), null)
    assert.equal(buildEmailNotificationsPayload(false, 'true'), null)
    assert.deepEqual(buildEmailNotificationsPayload(true, false), {
      emailNotifications: false,
    })
    assert.deepEqual(buildEmailNotificationsPayload(false, true), {
      emailNotifications: true,
    })
  })

  it('classifies ambiguous errors requiring status reconciliation', () => {
    assert.equal(
      isAmbiguousPreferenceError(new ApiError(0, 'NETWORK_ERROR', 'x')),
      true
    )
    assert.equal(
      isAmbiguousPreferenceError(new ApiError(408, 'REQUEST_TIMEOUT', 'x')),
      true
    )
    assert.equal(
      isAmbiguousPreferenceError(
        new ApiError(500, 'INVALID_PREFERENCES_RESPONSE', 'x')
      ),
      true
    )
    assert.equal(
      isAmbiguousPreferenceError(new ApiError(400, 'VALIDATION_ERROR', 'x')),
      false
    )
  })

  it('returns safe user-facing messages for all preference error codes', () => {
    assert.equal(
      getPreferenceErrorCopy(new ApiError(0, 'NETWORK_ERROR', 'raw')).ambiguous,
      true
    )
    assert.equal(
      getPreferenceErrorCopy(new ApiError(408, 'REQUEST_TIMEOUT', 'raw'))
        .ambiguous,
      true
    )
    assert.match(
      getPreferenceErrorCopy(new ApiError(400, 'VALIDATION_ERROR', 'raw'))
        .message,
      /accepted/i
    )
    assert.match(
      getPreferenceErrorCopy(
        new ApiError(409, 'PREFERENCES_UPDATE_IN_PROGRESS', 'raw')
      ).message,
      /still saving/i
    )
    assert.match(
      getPreferenceErrorCopy(new ApiError(429, 'RATE_LIMIT_EXCEEDED', 'raw'))
        .message,
      /too many/i
    )
    assert.match(
      getPreferenceErrorCopy(new ApiError(503, 'SERVICE_UNAVAILABLE', 'raw'))
        .message,
      /unavailable/i
    )
    assert.match(
      getPreferenceErrorCopy(new ApiError(500, 'INTERNAL_ERROR', 'raw')).message,
      /server error/i
    )
    assert.equal(
      getPreferenceErrorCopy(null).message,
      'Unable to save your preference right now. Please try again.'
    )
  })
})
