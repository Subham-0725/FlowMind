import { Loader2, Workflow } from 'lucide-react'

export default function AppLoadingState() {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="landing-typography flex min-h-screen flex-col items-center justify-center bg-workspace px-4 py-12 text-primary"
    >
      <div className="flex flex-col items-center text-center">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-accent-border bg-accent-subtle text-accent-text">
            <Workflow className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-display text-lg font-bold tracking-[-0.025em]">
            FlowMind
          </span>
        </div>

        <h1 className="mt-8 font-display text-xl font-semibold tracking-[-0.02em] text-primary sm:text-2xl">
          Preparing your workspace
        </h1>
        <p className="mt-2 max-w-sm font-sans text-sm text-secondary">
          Connecting to your FlowMind workspace.
        </p>

        <div className="mt-6 flex items-center gap-2 font-mono text-[11px] text-muted">
          <Loader2
            className="h-4 w-4 text-accent-text motion-safe:animate-spin"
            aria-hidden="true"
          />
          <span>Verifying account status</span>
        </div>
      </div>
    </main>
  )
}
