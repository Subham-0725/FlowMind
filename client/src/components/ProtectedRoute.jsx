import { useAuth } from '@clerk/react'
import { Navigate } from 'react-router-dom'
import { useAppUser } from '../hooks/useAppUser.js'
import { useTheme } from '../hooks/useTheme.js'
import AppLoadingState from './app-states/AppLoadingState.jsx'
import AppErrorState from './app-states/AppErrorState.jsx'
import AccountRestrictedState from './app-states/AccountRestrictedState.jsx'
import {
  ROUTE_DECISION,
  resolveProtectedRouteDecision,
} from './app-states/protectedRouteDecision.js'

/**
 * Application-user-aware route guard.
 * Evaluates BOTH Clerk authentication and FlowMind's MongoDB-backed user state
 * (provided by AppUserProvider). Always fails closed for unexpected states.
 *
 * NOTE: Frontend route protection is a UX safeguard only — backend authorization
 * remains the authoritative enforcement layer.
 */
export default function ProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth()
  const { user, status, isLoading, error, refreshUser } = useAppUser()
  const { resolvedTheme } = useTheme()

  const decision = resolveProtectedRouteDecision({
    isLoaded,
    isSignedIn,
    appUserStatus: status,
    appUser: user,
  })

  if (decision === ROUTE_DECISION.LOADING) {
    return (
      <div data-workspace-theme={resolvedTheme}>
        <AppLoadingState />
      </div>
    )
  }

  if (decision === ROUTE_DECISION.REDIRECT_SIGN_IN) {
    return <Navigate to="/sign-in" replace />
  }

  if (decision === ROUTE_DECISION.RESTRICTED) {
    return (
      <div data-workspace-theme={resolvedTheme}>
        <AccountRestrictedState error={error} />
      </div>
    )
  }

  if (decision === ROUTE_DECISION.RENDER) {
    return <div data-workspace-theme={resolvedTheme}>{children}</div>
  }

  return (
    <div data-workspace-theme={resolvedTheme}>
      <AppErrorState
        error={error}
        onRetry={refreshUser}
        isRetrying={isLoading}
      />
    </div>
  )
}
