export const ROUTE_DECISION = Object.freeze({
  LOADING: 'loading',
  REDIRECT_SIGN_IN: 'redirect_sign_in',
  RENDER: 'render',
  RESTRICTED: 'restricted',
  ERROR: 'error',
})

/**
 * Pure access-control decision matrix for protected routes.
 * Fails closed for any unexpected or inconsistent state.
 */
export function resolveProtectedRouteDecision({
  isLoaded,
  isSignedIn,
  appUserStatus,
  appUser,
}) {
  if (!isLoaded) {
    return ROUTE_DECISION.LOADING
  }

  if (!isSignedIn) {
    return ROUTE_DECISION.REDIRECT_SIGN_IN
  }

  if (appUserStatus === 'idle' || appUserStatus === 'loading') {
    return ROUTE_DECISION.LOADING
  }

  if (appUserStatus === 'ready') {
    if (appUser && appUser.status === 'active') {
      return ROUTE_DECISION.RENDER
    }
    return ROUTE_DECISION.ERROR
  }

  if (appUserStatus === 'restricted') {
    return ROUTE_DECISION.RESTRICTED
  }

  return ROUTE_DECISION.ERROR
}

export function getAppErrorCopy(error) {
  const code = error?.code
  const status = error?.status

  if (code === 'NETWORK_ERROR') {
    return {
      heading: 'Unable to load your workspace',
      description:
        "We couldn't reach the FlowMind server. Check your connection and try again.",
    }
  }

  if (code === 'REQUEST_TIMEOUT') {
    return {
      heading: 'Connection timed out',
      description:
        'Connecting to your workspace took too long. Please try again.',
    }
  }

  if (status === 429 || code === 'RATE_LIMIT_EXCEEDED') {
    return {
      heading: 'Too many requests',
      description:
        'You have made too many requests in a short time. Wait a moment and try again.',
    }
  }

  if (status === 401 || code === 'UNAUTHORIZED' || code === 'AUTH_TOKEN_UNAVAILABLE') {
    return {
      heading: 'Session verification failed',
      description:
        'We could not verify your current session. Try again or sign out and back in.',
    }
  }

  if (status === 503 || code === 'SERVICE_UNAVAILABLE') {
    return {
      heading: 'Service temporarily unavailable',
      description:
        'FlowMind is temporarily unavailable. Please try again in a moment.',
    }
  }

  if (status >= 500 || code === 'INTERNAL_ERROR' || code === 'DATABASE_ERROR') {
    return {
      heading: 'Unable to load your workspace',
      description:
        'A temporary server error occurred. Please try again in a moment.',
    }
  }

  if (code === 'INVALID_RESPONSE' || code === 'INVALID_USER_PROFILE') {
    return {
      heading: 'Unable to load your workspace',
      description:
        "We couldn't load your workspace profile right now. Please try again.",
    }
  }

  return {
    heading: 'Unable to load your workspace',
    description: "We couldn't connect to your workspace. Please try again.",
  }
}

export function getRestrictedAccountCopy(error) {
  if (error?.code === 'ACCOUNT_SUSPENDED') {
    return {
      heading: 'Account suspended',
      description:
        'Your FlowMind account is currently suspended. Access to your workspace has been restricted.',
    }
  }

  if (error?.code === 'ACCOUNT_DELETED') {
    return {
      heading: 'Account unavailable',
      description: 'This FlowMind account is no longer active.',
    }
  }

  return {
    heading: 'Access restricted',
    description: 'Access to this FlowMind workspace is currently restricted.',
  }
}
