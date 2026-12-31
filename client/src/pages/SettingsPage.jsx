import { useRef, useState } from 'react'
import { UserButton } from '@clerk/react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Workflow,
} from 'lucide-react'
import { getWorkspaceClerkAppearance } from '../components/ClerkAppearance'
import { useAppUser } from '../hooks/useAppUser.js'
import { useTheme } from '../hooks/useTheme.js'
import ThemePreviewCard from '../components/settings/ThemePreviewCard.jsx'
import {
  THEME_OPTIONS,
  buildEmailNotificationsPayload,
  buildThemePreferencePayload,
  getPreferenceErrorCopy,
} from '../components/settings/settingsHelpers.js'

function SettingsContent() {
  const {
    user,
    updatePreferences,
    isUpdatingPreferences,
    preferencesError,
    refreshUser,
  } = useAppUser()
  const { resolvedTheme } = useTheme()

  const [pendingTheme, setPendingTheme] = useState(null)
  const [saveFeedback, setSaveFeedback] = useState(null) // null | 'saved' | 'error'
  const [lastError, setLastError] = useState(null)
  const [retryPayload, setRetryPayload] = useState(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const radioGroupRef = useRef(null)

  const confirmedTheme = user?.preferences?.theme ?? 'dark'
  const confirmedEmailNotifications =
    typeof user?.preferences?.emailNotifications === 'boolean'
      ? user.preferences.emailNotifications
      : true

  const activeError =
    saveFeedback === 'error' ? lastError || preferencesError : null
  const errorCopy = activeError ? getPreferenceErrorCopy(activeError) : null
  const isBusy = isUpdatingPreferences || isRefreshing

  const submitPreferenceChange = async (payload, requestedTheme = null) => {
    setSaveFeedback(null)
    setLastError(null)
    setRetryPayload(payload)
    setPendingTheme(requestedTheme)

    const result = await updatePreferences(payload)

    setPendingTheme(null)

    if (result.ok) {
      setSaveFeedback('saved')
      setLastError(null)
      setRetryPayload(null)
      return
    }

    if (result.cancelled) {
      setSaveFeedback(null)
      setLastError(null)
      setRetryPayload(null)
      return
    }

    setSaveFeedback('error')
    setLastError(result.error)
  }

  const handleSelectTheme = (nextTheme) => {
    if (isBusy) {
      return
    }
    const payload = buildThemePreferencePayload(confirmedTheme, nextTheme)
    if (!payload) {
      return
    }
    submitPreferenceChange(payload, nextTheme)
  }

  const handleToggleEmailNotifications = () => {
    if (isBusy) {
      return
    }
    const payload = buildEmailNotificationsPayload(
      confirmedEmailNotifications,
      !confirmedEmailNotifications
    )
    if (!payload) {
      return
    }
    submitPreferenceChange(payload, null)
  }

  const handleRetry = () => {
    if (isBusy || !retryPayload) {
      return
    }
    submitPreferenceChange(retryPayload, retryPayload.theme ?? null)
  }

  const handleReconcile = async () => {
    if (isBusy) {
      return
    }
    setIsRefreshing(true)
    try {
      const refreshed = await refreshUser()
      if (refreshed) {
        setSaveFeedback(null)
        setLastError(null)
        setRetryPayload(null)
      }
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleThemeKeyDown = (event, currentIndex) => {
    const { key } = event
    let nextIndex = null

    if (key === 'ArrowRight' || key === 'ArrowDown') {
      nextIndex = (currentIndex + 1) % THEME_OPTIONS.length
    } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
      nextIndex =
        (currentIndex - 1 + THEME_OPTIONS.length) % THEME_OPTIONS.length
    }

    if (nextIndex === null) {
      return
    }

    event.preventDefault()
    const nextOption = THEME_OPTIONS[nextIndex]
    const buttons = radioGroupRef.current?.querySelectorAll('[role="radio"]')
    buttons?.[nextIndex]?.focus()
    if (!isBusy) {
      handleSelectTheme(nextOption.value)
    }
  }

  return (
    <div className="landing-typography min-h-screen bg-workspace text-primary">
      <header className="sticky top-0 z-30 border-b border-subtle bg-header backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/dashboard"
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
            <UserButton appearance={getWorkspaceClerkAppearance(resolvedTheme)} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-md font-sans text-xs font-medium text-secondary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-workspace"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to dashboard</span>
        </Link>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-primary sm:text-4xl">
              Settings
            </h1>
            <p className="mt-2 font-sans text-[15px] text-secondary">
              Manage your account and personalize your workspace.
            </p>
          </div>

          <div
            role="status"
            aria-live="polite"
            className="min-h-[20px] shrink-0 font-mono text-[11px]"
          >
            {isUpdatingPreferences && (
              <span className="inline-flex items-center gap-1.5 text-accent-text">
                <Loader2
                  className="h-3.5 w-3.5 motion-safe:animate-spin"
                  aria-hidden="true"
                />
                <span>Saving...</span>
              </span>
            )}
            {!isUpdatingPreferences &&
              saveFeedback === 'saved' &&
              !activeError && (
                <span className="inline-flex items-center gap-1.5 text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>All changes saved</span>
                </span>
              )}
          </div>
        </div>

        {activeError && errorCopy && (
          <div
            role="alert"
            className="mt-6 flex flex-col gap-3 rounded-xl border border-error-border bg-error-surface p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-error"
                aria-hidden="true"
              />
              <p className="font-sans text-sm text-primary">
                {errorCopy.message}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {errorCopy.ambiguous && (
                <button
                  type="button"
                  onClick={handleReconcile}
                  disabled={isBusy}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-strong bg-surface px-3 font-sans text-xs font-medium text-primary transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isRefreshing ? 'motion-safe:animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Refresh status</span>
                </button>
              )}
              {retryPayload && (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={isBusy}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-accent px-3 font-sans text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="mt-8 space-y-6">
          {/* Appearance Section */}
          <section
            aria-labelledby="appearance-heading"
            className="rounded-2xl border border-subtle bg-surface p-5 shadow-[var(--fm-shadow)] sm:p-6"
          >
            <h2
              id="appearance-heading"
              className="font-display text-lg font-semibold tracking-[-0.015em] text-primary"
            >
              Appearance
            </h2>
            <p className="mt-1 font-sans text-sm text-secondary">
              Choose your preferred workspace theme.
            </p>

            <div
              ref={radioGroupRef}
              role="radiogroup"
              aria-labelledby="appearance-heading"
              className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
            >
              {THEME_OPTIONS.map((option, index) => (
                <ThemePreviewCard
                  key={option.value}
                  option={option}
                  isSelected={confirmedTheme === option.value}
                  isPending={isUpdatingPreferences && pendingTheme === option.value}
                  disabled={isBusy}
                  tabIndex={confirmedTheme === option.value ? 0 : -1}
                  onSelect={handleSelectTheme}
                  onKeyDown={(e) => handleThemeKeyDown(e, index)}
                />
              ))}
            </div>

            <p className="mt-4 font-sans text-xs text-muted">
              System follows your device&apos;s appearance.
            </p>
          </section>

          {/* Notifications Section */}
          <section
            aria-labelledby="notifications-heading"
            className="rounded-2xl border border-subtle bg-surface p-5 shadow-[var(--fm-shadow)] sm:p-6"
          >
            <h2
              id="notifications-heading"
              className="font-display text-lg font-semibold tracking-[-0.015em] text-primary"
            >
              Notifications
            </h2>

            <div className="mt-4 flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p
                  id="email-notifications-label"
                  className="font-sans text-sm font-semibold text-primary"
                >
                  Email notifications
                </p>
                <p
                  id="email-notifications-desc"
                  className="mt-1 font-sans text-sm text-secondary"
                >
                  Set your preference for future workflow and account updates.
                </p>
                <p className="mt-1.5 font-sans text-xs text-muted">
                  Email delivery is not available yet.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={confirmedEmailNotifications}
                aria-labelledby="email-notifications-label"
                aria-describedby="email-notifications-desc"
                disabled={isBusy}
                onClick={handleToggleEmailNotifications}
                className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-60 ${
                  confirmedEmailNotifications
                    ? 'border-accent bg-accent'
                    : 'border-strong bg-switch-off'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform motion-reduce:transition-none ${
                    confirmedEmailNotifications
                      ? 'translate-x-5'
                      : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}

export default function SettingsPage() {
  const { user } = useAppUser()
  return <SettingsContent key={user?.id ?? 'no-user'} />
}
