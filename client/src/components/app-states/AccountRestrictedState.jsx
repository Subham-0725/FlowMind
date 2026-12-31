import { useState } from 'react'
import { useClerk } from '@clerk/react'
import { Loader2, LogOut, ShieldAlert, Workflow } from 'lucide-react'
import { getRestrictedAccountCopy } from './protectedRouteDecision.js'

export default function AccountRestrictedState({ error }) {
  const { signOut } = useClerk()
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState(null)

  const { heading, description } = getRestrictedAccountCopy(error)

  const handleSignOut = async () => {
    if (signingOut) {
      return
    }
    setSignOutError(null)
    setSigningOut(true)
    try {
      await signOut({ redirectUrl: '/' })
    } catch {
      setSignOutError('Unable to sign out right now. Please try again.')
      setSigningOut(false)
    }
  }

  return (
    <main className="landing-typography flex min-h-screen flex-col items-center justify-center bg-workspace px-4 py-12 text-primary">
      <div className="w-full max-w-md rounded-2xl border border-subtle bg-surface p-6 text-center shadow-[var(--fm-shadow)] sm:p-8">
        <div className="mx-auto flex items-center justify-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-accent-border bg-accent-subtle text-accent-text">
            <Workflow className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display text-base font-bold tracking-[-0.025em]">
            FlowMind
          </span>
        </div>

        <span className="mx-auto mt-6 flex h-11 w-11 items-center justify-center rounded-full border border-warning/30 bg-warning-surface text-warning">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
        </span>

        <h1 className="mt-4 font-display text-xl font-semibold tracking-[-0.02em] text-primary">
          {heading}
        </h1>
        <p className="mt-2 font-sans text-sm leading-relaxed text-secondary">
          {description}
        </p>

        {signOutError && (
          <p role="alert" className="mt-3 font-sans text-xs text-error">
            {signOutError}
          </p>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-strong bg-surface-secondary px-6 font-sans text-sm font-medium text-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? (
              <Loader2
                className="h-4 w-4 motion-safe:animate-spin"
                aria-hidden="true"
              />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </main>
  )
}
