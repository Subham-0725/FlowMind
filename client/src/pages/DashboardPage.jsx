import { UserButton } from '@clerk/react'
import { Link } from 'react-router-dom'
import { Settings, Workflow } from 'lucide-react'
import { getWorkspaceClerkAppearance } from '../components/ClerkAppearance'
import { useAppUser } from '../hooks/useAppUser.js'
import { useTheme } from '../hooks/useTheme.js'
import { getDashboardGreeting } from '../utils/userDisplay.js'

export default function DashboardPage() {
  const { user } = useAppUser()
  const { resolvedTheme } = useTheme()
  const greeting = getDashboardGreeting(user)

  return (
    <div className="landing-typography min-h-screen bg-workspace text-primary">
      {/* Dashboard header */}
      <header className="sticky top-0 z-30 border-b border-subtle bg-header backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-full pr-1 text-primary transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-workspace"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-accent-border bg-accent-subtle text-accent-text">
              <Workflow className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-[-0.025em]">
              FlowMind
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle bg-surface-secondary text-secondary transition-colors hover:border-strong hover:bg-surface-hover hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-workspace"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </Link>
            <UserButton appearance={getWorkspaceClerkAppearance(resolvedTheme)} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <h1 className="break-words font-display text-3xl font-bold tracking-[-0.03em] text-primary sm:text-4xl">
          {greeting}
        </h1>
        <p className="mt-2 font-sans text-[15px] text-secondary sm:text-base">
          Your FlowMind workspace is ready.
        </p>

        {/* Minimal empty-state panel */}
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-subtle bg-surface px-6 py-16 text-center shadow-[var(--fm-shadow)]">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-accent-border bg-accent-subtle text-accent-text">
            <Workflow className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-lg font-bold tracking-[-0.015em] text-primary">
            No workflows yet
          </h2>
          <p className="mt-1.5 max-w-sm font-sans text-sm text-secondary">
            Your automated workflows will appear here.
          </p>
        </div>
      </main>
    </div>
  )
}
