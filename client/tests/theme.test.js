import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_THEME,
  normalizeThemePreference,
  resolveTheme,
  getSystemTheme,
  subscribeToSystemTheme,
  deriveThemeState,
} from '../src/lib/theme.js'
import {
  flowMindClerkAppearance,
  flowMindClerkLightAppearance,
  getWorkspaceClerkAppearance,
} from '../src/components/ClerkAppearance.js'

describe('theme utilities', () => {
  it('resolves explicit dark/light and system preferences deterministically', () => {
    assert.equal(resolveTheme('dark', 'light'), 'dark')
    assert.equal(resolveTheme('dark', 'dark'), 'dark')
    assert.equal(resolveTheme('light', 'light'), 'light')
    assert.equal(resolveTheme('light', 'dark'), 'light')
    assert.equal(resolveTheme('system', 'light'), 'light')
    assert.equal(resolveTheme('system', 'dark'), 'dark')
  })

  it('falls back safely to dark for missing, null, or invalid preferences and system values', () => {
    assert.equal(normalizeThemePreference(undefined), DEFAULT_THEME)
    assert.equal(normalizeThemePreference(null), DEFAULT_THEME)
    assert.equal(normalizeThemePreference('blue'), DEFAULT_THEME)
    assert.equal(resolveTheme(null, 'light'), 'dark')
    assert.equal(resolveTheme('invalid', 'light'), 'dark')
    assert.equal(resolveTheme('system', 'invalid'), 'dark')
  })

  it('handles missing or throwing matchMedia safely', () => {
    assert.equal(getSystemTheme(() => null), 'dark')
    assert.equal(
      getSystemTheme(() => {
        throw new Error('blocked')
      }),
      'dark'
    )
    assert.equal(getSystemTheme(() => ({ matches: true })), 'dark')
    assert.equal(getSystemTheme(() => ({ matches: false })), 'light')
  })

  it('subscribes and cleans up MediaQueryList listeners without leaks', () => {
    let listener = null
    let removed = false
    const mockMedia = {
      addEventListener(type, fn) {
        if (type === 'change') listener = fn
      },
      removeEventListener(type, fn) {
        if (type === 'change' && fn === listener) {
          removed = true
          listener = null
        }
      },
    }

    const received = []
    const unsubscribe = subscribeToSystemTheme(
      (next) => received.push(next),
      () => mockMedia
    )

    assert.equal(typeof listener, 'function')
    listener({ matches: false })
    listener({ matches: true })
    assert.deepEqual(received, ['light', 'dark'])

    unsubscribe()
    assert.equal(removed, true)
    assert.equal(listener, null)
  })

  it('derives safe theme state for unauthenticated, loading, restricted, and account switching', () => {
    assert.deepEqual(
      deriveThemeState({
        appUserStatus: 'unauthenticated',
        appUser: null,
        systemTheme: 'light',
      }),
      {
        preference: 'dark',
        resolvedTheme: 'dark',
        systemTheme: 'light',
        isThemeReady: false,
      }
    )

    assert.deepEqual(
      deriveThemeState({
        appUserStatus: 'restricted',
        appUser: { preferences: { theme: 'light' } },
        systemTheme: 'light',
      }),
      {
        preference: 'dark',
        resolvedTheme: 'dark',
        systemTheme: 'light',
        isThemeReady: false,
      }
    )

    assert.deepEqual(
      deriveThemeState({
        appUserStatus: 'loading',
        appUser: { preferences: { theme: 'light' } },
        systemTheme: 'light',
      }),
      {
        preference: 'dark',
        resolvedTheme: 'dark',
        systemTheme: 'light',
        isThemeReady: false,
      }
    )

    // Confirmed light preference applies immediately
    assert.deepEqual(
      deriveThemeState({
        appUserStatus: 'ready',
        appUser: { preferences: { theme: 'light' } },
        systemTheme: 'dark',
      }),
      {
        preference: 'light',
        resolvedTheme: 'light',
        systemTheme: 'dark',
        isThemeReady: true,
      }
    )

    // Confirmed system preference tracks OS theme
    assert.deepEqual(
      deriveThemeState({
        appUserStatus: 'ready',
        appUser: { preferences: { theme: 'system' } },
        systemTheme: 'light',
      }),
      {
        preference: 'system',
        resolvedTheme: 'light',
        systemTheme: 'light',
        isThemeReady: true,
      }
    )
  })

  it('selects matching workspace Clerk UserButton appearance without altering dark default', () => {
    assert.equal(getWorkspaceClerkAppearance('light'), flowMindClerkLightAppearance)
    assert.equal(getWorkspaceClerkAppearance('dark'), flowMindClerkAppearance)
    assert.equal(getWorkspaceClerkAppearance(undefined), flowMindClerkAppearance)
  })
})
