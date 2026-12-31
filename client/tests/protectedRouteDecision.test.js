import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/lib/apiError.js'
import {
  ROUTE_DECISION,
  resolveProtectedRouteDecision,
  getAppErrorCopy,
  getRestrictedAccountCopy,
} from '../src/components/app-states/protectedRouteDecision.js'

const activeUser = { id: 'u1', clerkId: 'user_1', status: 'active' }

describe('resolveProtectedRouteDecision', () => {
  it('shows loading while Clerk is initializing', () => {
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: false,
        isSignedIn: false,
        appUserStatus: 'idle',
        appUser: null,
      }),
      ROUTE_DECISION.LOADING
    )
  })

  it('redirects to sign-in when Clerk is loaded and signed out', () => {
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: false,
        appUserStatus: 'unauthenticated',
        appUser: null,
      }),
      ROUTE_DECISION.REDIRECT_SIGN_IN
    )
  })

  it('shows loading when app user is idle or loading', () => {
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'idle',
        appUser: null,
      }),
      ROUTE_DECISION.LOADING
    )
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'loading',
        appUser: null,
      }),
      ROUTE_DECISION.LOADING
    )
  })

  it('renders protected content only when ready and user status is active', () => {
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'ready',
        appUser: activeUser,
      }),
      ROUTE_DECISION.RENDER
    )
  })

  it('blocks restricted and error states', () => {
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'restricted',
        appUser: null,
      }),
      ROUTE_DECISION.RESTRICTED
    )
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'error',
        appUser: null,
      }),
      ROUTE_DECISION.ERROR
    )
  })

  it('fails closed for unexpected or inconsistent states', () => {
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'ready',
        appUser: null,
      }),
      ROUTE_DECISION.ERROR
    )
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'ready',
        appUser: { id: 'u1', status: 'suspended' },
      }),
      ROUTE_DECISION.ERROR
    )
    assert.equal(
      resolveProtectedRouteDecision({
        isLoaded: true,
        isSignedIn: true,
        appUserStatus: 'unknown_status',
        appUser: activeUser,
      }),
      ROUTE_DECISION.ERROR
    )
  })
})

describe('app state copy helpers', () => {
  it('returns safe distinct copy for known error codes and generic fallback', () => {
    assert.match(
      getAppErrorCopy(new ApiError(0, 'NETWORK_ERROR', 'x')).description,
      /connection/i
    )
    assert.match(
      getAppErrorCopy(new ApiError(408, 'REQUEST_TIMEOUT', 'x')).heading,
      /timed out/i
    )
    assert.match(
      getAppErrorCopy(new ApiError(429, 'RATE_LIMIT_EXCEEDED', 'x')).heading,
      /too many/i
    )
    assert.match(
      getAppErrorCopy(new ApiError(401, 'UNAUTHORIZED', 'x')).heading,
      /session/i
    )
    assert.match(
      getAppErrorCopy(new ApiError(503, 'SERVICE_UNAVAILABLE', 'x')).heading,
      /unavailable/i
    )
    assert.match(
      getAppErrorCopy(new ApiError(500, 'INTERNAL_ERROR', 'x')).description,
      /server error/i
    )
    assert.equal(
      getAppErrorCopy(null).heading,
      'Unable to load your workspace'
    )
  })

  it('returns distinct copy for suspended, deleted, and unexpected restriction codes', () => {
    assert.equal(
      getRestrictedAccountCopy(new ApiError(403, 'ACCOUNT_SUSPENDED', 'x'))
        .heading,
      'Account suspended'
    )
    assert.equal(
      getRestrictedAccountCopy(new ApiError(403, 'ACCOUNT_DELETED', 'x'))
        .heading,
      'Account unavailable'
    )
    assert.equal(
      getRestrictedAccountCopy(new ApiError(403, 'OTHER', 'x')).heading,
      'Access restricted'
    )
  })
})
