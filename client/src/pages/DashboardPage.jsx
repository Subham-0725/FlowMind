import { UserButton, useUser } from '@clerk/react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Workflow } from 'lucide-react'
import { flowMindClerkAppearance } from '../components/ClerkAppearance'

export default function DashboardPage() {
  const { user } = useUser()
  const displayName = user?.firstName || user?.username || 'there'

  return (
    <div className="landing-typography min-h-screen bg-[#09090B] text-[#FAFAFA]">
      {/* Dashboard header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090B]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full pr-1 text-[#FAFAFA] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 shadow-[0_0_14px_rgba(99,102,241,0.22),inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Workflow className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-[-0.025em]">
              FlowMind
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <UserButton appearance={flowMindClerkAppearance} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-sans text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Authentication successful</span>
        </div>

        <h1 className="mt-4 font-display text-3xl font-bold tracking-[-0.03em] text-[#FAFAFA] sm:text-4xl">
          Welcome, {displayName}
        </h1>
        <p className="mt-2 font-sans text-[15px] text-[#B4B4BC] sm:text-base">
          Your FlowMind workspace is ready.
        </p>

        {/* Minimal empty-state panel */}
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#111113]/85 px-6 py-16 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/25 bg-indigo-500/10 text-indigo-300">
            <Workflow className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold tracking-[-0.015em] text-[#FAFAFA]">
            No workflows yet
          </h2>
          <p className="mt-1.5 max-w-sm font-sans text-sm text-[#B4B4BC]">
            Your automated workflows will appear here.
          </p>
          <p className="mt-5 font-mono text-[11px] text-[#91919C]">
            Mock dashboard · Clerk auth verification view
          </p>
        </div>
      </main>
    </div>
  )
}
