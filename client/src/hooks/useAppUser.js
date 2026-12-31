import { useContext } from 'react'
import { AppUserContext } from '../context/AppUserContext.js'

/**
 * Consumes the shared FlowMind application user context.
 * Must be used inside <AppUserProvider>.
 */
export function useAppUser() {
  const context = useContext(AppUserContext)
  if (context === null) {
    throw new Error('useAppUser must be used within an AppUserProvider.')
  }
  return context
}

export default useAppUser
