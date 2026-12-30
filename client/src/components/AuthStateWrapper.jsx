import {
  ClerkDegraded,
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
} from '@clerk/react'
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react'

export function AuthLoadingState({ label = 'Loading authentication...' }) {
  return (
    <div className="flex w-full max-w-[420px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#111113] px-6 py-12 text-center shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]">
      <Loader2
        className="h-5 w-5 animate-spin text-indigo-400"
        aria-hidden="true"
      />
      <p className="mt-3 font-sans text-sm text-[#B4B4BC]">{label}</p>
    </div>
  )
}

function AuthErrorState() {
  return (
    <div
      role="alert"
      className="flex w-full max-w-[420px] flex-col items-center rounded-2xl border border-rose-500/30 bg-[#111113] px-6 py-10 text-center shadow-[0_24px_70px_-20px_rgba(0,0,0,0.85)]"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400">
        <AlertCircle className="h-5 w-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-display text-base font-bold text-[#FAFAFA]">
        Unable to load authentication
      </h2>
      <p className="mt-2 font-sans text-xs leading-relaxed text-[#B4B4BC]">
        Clerk could not initialize. Check your internet connection, disable any
        blocker for Clerk domains, and verify your publishable key and allowed
        origins in the Clerk Dashboard.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 font-sans text-xs font-semibold text-[#FAFAFA] transition-colors hover:border-indigo-400/50 hover:bg-indigo-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Retry</span>
      </button>
    </div>
  )
}

export default function AuthStateWrapper({ children }) {
  return (
    <>
      <ClerkLoading>
        <div className="flex w-full justify-center">
          <AuthLoadingState />
        </div>
      </ClerkLoading>

      <ClerkFailed>
        <div className="flex w-full justify-center">
          <AuthErrorState />
        </div>
      </ClerkFailed>

      <ClerkDegraded>
        <div className="mb-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-center font-sans text-xs text-amber-200">
          Authentication service is temporarily degraded. Please try again
          shortly.
        </div>
      </ClerkDegraded>

      <ClerkLoaded>{children}</ClerkLoaded>
    </>
  )
}
