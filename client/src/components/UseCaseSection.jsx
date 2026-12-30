import { useCallback, useEffect, useRef, useState } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Check,
  Clock,
  Database,
  Filter,
  GitBranch,
  Globe,
  Loader2,
  Mail,
  Play,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react'

const WORKFLOW_STEPS = [
  {
    id: 'trigger',
    step: '01',
    title: 'Daily Trigger',
    consoleNode: 'Daily Schedule',
    description: 'Automatically start the workflow every day at 9:00 AM.',
    runningMessage: 'Triggering...',
    finalOutput: '09:00 AM IST',
    durationMs: 500,
    icon: Clock,
    iconBox: 'text-indigo-400 bg-indigo-500/12 border-indigo-500/30',
    runningRing: 'border-indigo-400/55 shadow-[0_0_16px_rgba(99,102,241,0.32)]',
    beamColor: 'from-indigo-400 to-sky-400',
    rowTint: 'bg-indigo-500/[0.06]',
  },
  {
    id: 'http',
    step: '02',
    title: 'Fetch Attendance Records',
    consoleNode: 'HTTP Request',
    description: 'Retrieve 100 student records through the attendance REST API.',
    runningMessage: 'Fetching records...',
    finalOutput: '200 OK · 100 records',
    durationMs: 900,
    icon: Globe,
    iconBox: 'text-sky-400 bg-sky-500/12 border-sky-500/30',
    runningRing: 'border-sky-400/55 shadow-[0_0_16px_rgba(56,189,248,0.32)]',
    beamColor: 'from-sky-400 to-amber-400',
    rowTint: 'bg-sky-500/[0.06]',
  },
  {
    id: 'transform',
    step: '03',
    title: 'Filter Low Attendance',
    consoleNode: 'Data Transform',
    description: 'Identify students whose attendance is below 75%.',
    runningMessage: 'Filtering records...',
    finalOutput: '15 matched',
    durationMs: 700,
    icon: Filter,
    iconBox: 'text-amber-400 bg-amber-500/12 border-amber-500/30',
    runningRing: 'border-amber-400/55 shadow-[0_0_16px_rgba(234,179,8,0.3)]',
    beamColor: 'from-amber-400 to-violet-400',
    rowTint: 'bg-amber-500/[0.06]',
  },
  {
    id: 'condition',
    step: '04',
    title: 'Evaluate Condition',
    consoleNode: 'Condition',
    description: 'Continue the workflow only when matching records exist.',
    runningMessage: 'Evaluating condition...',
    finalOutput: 'True · count > 0',
    durationMs: 500,
    icon: GitBranch,
    iconBox: 'text-violet-400 bg-violet-500/12 border-violet-500/30',
    runningRing: 'border-violet-400/55 shadow-[0_0_16px_rgba(167,139,250,0.32)]',
    beamColor: 'from-violet-400 to-cyan-400',
    rowTint: 'bg-violet-500/[0.06]',
  },
  {
    id: 'loop',
    step: '05',
    title: 'Process Each Student',
    consoleNode: 'For Each',
    description: 'Iterate through all matched student records.',
    runningMessage: 'Processing records...',
    finalOutput: '15/15 processed',
    durationMs: 1200,
    icon: Repeat,
    iconBox: 'text-cyan-400 bg-cyan-500/12 border-cyan-500/30',
    runningRing: 'border-cyan-400/55 shadow-[0_0_16px_rgba(34,211,238,0.3)]',
    beamColor: 'from-cyan-400 to-emerald-400',
    rowTint: 'bg-cyan-500/[0.06]',
  },
  {
    id: 'email',
    step: '06',
    title: 'Send Personalized Emails',
    consoleNode: 'Email Action',
    description:
      'Generate and send individual attendance notices using dynamic workflow variables.',
    runningMessage: 'Sending notices...',
    finalOutput: '15 sent · 0 failed',
    durationMs: 900,
    icon: Mail,
    iconBox: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/30',
    runningRing: 'border-emerald-400/55 shadow-[0_0_16px_rgba(52,211,153,0.3)]',
    beamColor: 'from-emerald-400 to-emerald-400',
    rowTint: 'bg-emerald-500/[0.06]',
  },
]

const TOTAL_SIMULATED_MS =
  WORKFLOW_STEPS.reduce((sum, s) => sum + s.durationMs, 0) + 300

const INITIAL_EXECUTION = {
  status: 'idle', // 'idle' | 'running' | 'completed'
  activeIndex: -1,
  completedCount: 0,
  fetched: 0,
  matched: 0,
  processed: 0,
  emailsSent: 0,
  elapsedMs: 0,
}

const COMPLETED_EXECUTION = {
  status: 'completed',
  activeIndex: -1,
  completedCount: WORKFLOW_STEPS.length,
  fetched: 100,
  matched: 15,
  processed: 15,
  emailsSent: 15,
  elapsedMs: TOTAL_SIMULATED_MS,
}

function getStepState(index, exec) {
  if (index < exec.completedCount) return 'completed'
  if (index === exec.activeIndex && exec.status === 'running') return 'running'
  return 'pending'
}

function getConsoleOutput(step, index, exec, state) {
  if (state === 'pending') return '—'
  if (state === 'running') {
    if (step.id === 'loop') return `${step.runningMessage} (${exec.processed}/15)`
    if (step.id === 'email') return `${step.runningMessage} (${exec.emailsSent}/15)`
    return step.runningMessage
  }
  return step.finalOutput
}

export default function UseCaseSection() {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  const [exec, setExec] = useState(() =>
    reduce ? COMPLETED_EXECUTION : INITIAL_EXECUTION,
  )

  const triggerRef = useRef(null)
  const hasAutoStartedRef = useRef(reduce)
  const runIdRef = useRef(0)
  const timersRef = useRef([])
  const elapsedIntervalRef = useRef(null)

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id)
    timersRef.current = []
    if (elapsedIntervalRef.current) {
      clearInterval(elapsedIntervalRef.current)
      elapsedIntervalRef.current = null
    }
  }, [])

  const startExecution = useCallback(() => {
    clearAllTimers()
    const currentRunId = runIdRef.current + 1
    runIdRef.current = currentRunId
    hasAutoStartedRef.current = true

    if (reduce) {
      setExec(COMPLETED_EXECUTION)
      return
    }

    const runStartedAt = performance.now()
    setExec({
      ...INITIAL_EXECUTION,
      status: 'running',
      activeIndex: 0,
    })

    // Elapsed simulated clock synchronized to the active run
    elapsedIntervalRef.current = setInterval(() => {
      if (runIdRef.current !== currentRunId) return
      const elapsed = Math.min(TOTAL_SIMULATED_MS, performance.now() - runStartedAt)
      setExec((prev) =>
        prev.status === 'running' ? { ...prev, elapsedMs: elapsed } : prev,
      )
    }, 100)

    let cursor = 0

    WORKFLOW_STEPS.forEach((step, index) => {
      // Activate step
      const startTimer = setTimeout(() => {
        if (runIdRef.current !== currentRunId) return
        setExec((prev) => ({
          ...prev,
          status: 'running',
          activeIndex: index,
          completedCount: index,
        }))
      }, cursor)
      timersRef.current.push(startTimer)

      // Progressive counters inside For Each & Email Action
      if (step.id === 'loop') {
        const tickMs = step.durationMs / 15
        for (let i = 1; i <= 15; i += 1) {
          const t = setTimeout(() => {
            if (runIdRef.current !== currentRunId) return
            setExec((prev) => ({ ...prev, processed: i }))
          }, cursor + Math.round(tickMs * i * 0.92))
          timersRef.current.push(t)
        }
      }

      if (step.id === 'email') {
        const tickMs = step.durationMs / 15
        for (let i = 1; i <= 15; i += 1) {
          const t = setTimeout(() => {
            if (runIdRef.current !== currentRunId) return
            setExec((prev) => ({ ...prev, emailsSent: i }))
          }, cursor + Math.round(tickMs * i * 0.92))
          timersRef.current.push(t)
        }
      }

      cursor += step.durationMs

      // Complete step and update milestone summary counters
      const completeTimer = setTimeout(() => {
        if (runIdRef.current !== currentRunId) return
        setExec((prev) => ({
          ...prev,
          completedCount: index + 1,
          activeIndex: index < WORKFLOW_STEPS.length - 1 ? index + 1 : -1,
          fetched: step.id === 'http' ? 100 : prev.fetched,
          matched: step.id === 'transform' ? 15 : prev.matched,
          processed: step.id === 'loop' ? 15 : prev.processed,
          emailsSent: step.id === 'email' ? 15 : prev.emailsSent,
        }))
      }, cursor)
      timersRef.current.push(completeTimer)
    })

    // Final completion transition (300ms)
    const finishTimer = setTimeout(() => {
      if (runIdRef.current !== currentRunId) return
      if (elapsedIntervalRef.current) {
        clearInterval(elapsedIntervalRef.current)
        elapsedIntervalRef.current = null
      }
      setExec(COMPLETED_EXECUTION)
    }, cursor + 300)
    timersRef.current.push(finishTimer)
  }, [clearAllTimers, reduce])

  const handleControlClick = useCallback(() => {
    if (exec.status === 'running') return
    startExecution()
  }, [exec.status, startExecution])

  // Auto-start once when the timeline/intro enters view
  useEffect(() => {
    if (reduce) return undefined

    const target = triggerRef.current
    if (!target) return undefined

    let startDelay = null

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAutoStartedRef.current) {
          hasAutoStartedRef.current = true
          observer.disconnect()
          startDelay = setTimeout(() => {
            startExecution()
          }, 260)
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(target)

    return () => {
      observer.disconnect()
      if (startDelay) clearTimeout(startDelay)
      runIdRef.current += 1
      clearAllTimers()
    }
  }, [reduce, startExecution, clearAllTimers])

  const isRunning = exec.status === 'running'
  const isCompleted = exec.status === 'completed'
  const progressPct = Math.round(
    (exec.completedCount / WORKFLOW_STEPS.length) * 100,
  )
  const formattedElapsed = `${(exec.elapsedMs / 1000).toFixed(1)}s`

  const overallBadgeTone = isRunning
    ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
    : isCompleted
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : 'border-white/10 bg-white/[0.04] text-zinc-400'

  const overallLabel = isRunning
    ? 'Running'
    : isCompleted
      ? 'Completed'
      : 'Ready'

  const summaryMetrics = [
    {
      label: 'Records fetched',
      value: exec.fetched,
      icon: Database,
      accent: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    },
    {
      label: 'Matched records',
      value: exec.matched,
      icon: Filter,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    },
    {
      label: 'Emails sent',
      value: exec.emailsSent,
      icon: Mail,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    },
  ]

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="use-case"
        className="scroll-mt-24 border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <motion.div
            ref={triggerRef}
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reduce ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-indigo-400 sm:text-xs">
              REAL USE CASE
            </p>
            <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.2] tracking-[-0.035em] text-[#FAFAFA]">
              Student{' '}
              <span className="bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent">
                Attendance Monitoring.
              </span>
            </h2>
            <p className="mt-3 font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC] sm:text-base">
              Follow one real-world workflow from scheduled trigger to logged
              email delivery.
            </p>
          </motion.div>

          {/* Row 1: Balanced 2-column layout (timeline left, console right) */}
          <div className="mt-12 grid grid-cols-1 items-start gap-8 lg:mt-14 lg:grid-cols-12 lg:gap-10">
            {/* Left column: 6-step connected workflow timeline */}
            <ol className="relative flex flex-col gap-4 lg:col-span-5">
              {WORKFLOW_STEPS.map((step, index) => {
                const Icon = step.icon
                const isLast = index === WORKFLOW_STEPS.length - 1
                const state = getStepState(index, exec)
                const done = state === 'completed'
                const running = state === 'running'

                return (
                  <li key={step.id} className="relative flex items-start gap-4">
                    {/* Vertical Animated Beam connector centered on the icon */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-[-16px] left-[17px] top-10 w-px overflow-hidden bg-white/[0.1]"
                      >
                        <motion.span
                          initial={false}
                          animate={{ scaleY: done ? 1 : 0 }}
                          transition={{
                            duration: reduce ? 0 : 0.35,
                            ease: 'easeOut',
                          }}
                          className={`absolute inset-0 origin-top w-px bg-gradient-to-b ${step.beamColor}`}
                        />
                      </span>
                    )}

                    {/* Icon container with integrated bottom-right completion badge */}
                    <div className="relative h-9 w-9 shrink-0">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-250 ${
                          running
                            ? `${step.iconBox} ${step.runningRing}`
                            : done
                              ? step.iconBox
                              : 'border-white/10 bg-[#111113] text-zinc-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>

                      {done && (
                        <span
                          aria-label="Step completed"
                          className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#09090B] bg-emerald-950 text-emerald-400"
                        >
                          <Check
                            className="h-2 w-2"
                            strokeWidth={3.25}
                            aria-hidden="true"
                          />
                        </span>
                      )}
                    </div>

                    {/* Step copy (redundant 01-06 labels removed) */}
                    <div className="min-w-0 flex-1 pt-0.5">
                      <h3
                        className={`font-display text-[15px] font-bold leading-snug tracking-[-0.015em] transition-colors ${
                          state === 'pending' ? 'text-zinc-300' : 'text-[#FAFAFA]'
                        }`}
                      >
                        {step.title}
                      </h3>

                      <p className="mt-1 font-sans text-[13.5px] leading-[1.55] text-[#B4B4BC]">
                        {step.description}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>

            {/* Right column: Interactive Execution Console */}
            <div className="lg:col-span-7">
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#09090B] p-px shadow-[0_24px_70px_-20px_rgba(0,0,0,0.72)]">
                {/* Active Border Beam shown strictly during execution */}
                <span
                  aria-hidden="true"
                  className={`hero-border-beam pointer-events-none transition-opacity duration-500 motion-reduce:hidden ${
                    isRunning ? 'opacity-90' : 'opacity-0'
                  }`}
                />

                <div className="relative overflow-hidden rounded-[15px] bg-[#111113]/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm">
                  {/* Console header */}
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b border-white/[0.08] bg-[#09090B]/85 px-4 py-3 sm:px-5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <Terminal
                        className="h-4 w-4 shrink-0 text-indigo-400"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#FAFAFA]">
                        #exec_0194
                      </span>
                      <span
                        aria-live="polite"
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-semibold transition-colors ${overallBadgeTone}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isRunning
                              ? 'animate-pulse bg-indigo-400 motion-reduce:animate-none'
                              : isCompleted
                                ? 'bg-emerald-400'
                                : 'bg-zinc-500'
                          }`}
                        />
                        {overallLabel}
                      </span>
                      <span className="font-sans text-[11px] text-[#91919C]">
                        · Simulated demo
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-medium tabular-nums text-[#B4B4BC]">
                        {formattedElapsed}
                      </span>
                      <button
                        type="button"
                        onClick={handleControlClick}
                        disabled={isRunning}
                        className="group inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-sans text-xs font-semibold text-[#FAFAFA] transition-all duration-150 hover:border-indigo-400/50 hover:bg-indigo-500/15 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:active:scale-100"
                      >
                        {isRunning ? (
                          <>
                            <Loader2
                              className="h-3 w-3 animate-spin text-indigo-300 motion-reduce:animate-none"
                              aria-hidden="true"
                            />
                            <span>Running...</span>
                          </>
                        ) : isCompleted ? (
                          <>
                            <RotateCcw
                              className="h-3 w-3 transition-transform duration-300 group-hover:-rotate-90 motion-reduce:transition-none"
                              aria-hidden="true"
                            />
                            <span>Replay</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3 text-indigo-300" aria-hidden="true" />
                            <span>Run Demo</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Execution progress bar */}
                  <div className="border-b border-white/[0.07] bg-[#09090B]/50 px-4 py-2.5 sm:px-5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-sans font-medium text-[#B4B4BC]">
                        {exec.completedCount} of {WORKFLOW_STEPS.length} nodes
                        completed
                      </span>
                      <span className="font-mono font-medium tabular-nums text-[#E4E4E7]">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <motion.div
                        className={`h-full rounded-full ${
                          isCompleted
                            ? 'bg-emerald-400'
                            : 'bg-gradient-to-r from-indigo-500 to-violet-400'
                        }`}
                        initial={false}
                        animate={{ width: `${progressPct}%` }}
                        transition={{
                          duration: reduce ? 0 : 0.3,
                          ease: 'easeOut',
                        }}
                      />
                    </div>
                  </div>

                  {/* Desktop/Tablet semantic table (sm+) */}
                  <div className="hidden sm:block">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-white/[0.06] font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#91919C]">
                          <th scope="col" className="w-[126px] px-5 py-2.5 font-medium">
                            Status
                          </th>
                          <th scope="col" className="px-5 py-2.5 font-medium">
                            Node
                          </th>
                          <th scope="col" className="px-5 py-2.5 text-right font-medium">
                            Output
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {WORKFLOW_STEPS.map((step, index) => {
                          const state = getStepState(index, exec)
                          const done = state === 'completed'
                          const running = state === 'running'
                          const outputText = getConsoleOutput(
                            step,
                            index,
                            exec,
                            state,
                          )

                          return (
                            <tr
                              key={step.id}
                              className={`h-[52px] transition-colors duration-200 ${
                                running ? step.rowTint : 'hover:bg-white/[0.02]'
                              }`}
                            >
                              <td className="px-5 py-3">
                                {done ? (
                                  <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-emerald-400">
                                    <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                                    Completed
                                  </span>
                                ) : running ? (
                                  <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-indigo-300">
                                    <Loader2
                                      className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none"
                                      aria-hidden="true"
                                    />
                                    Running
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 font-sans text-xs font-medium text-zinc-500">
                                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
                                    Pending
                                  </span>
                                )}
                              </td>
                              <td className="px-5 py-3 font-sans text-sm font-semibold text-[#FAFAFA]">
                                {step.consoleNode}
                              </td>
                              <td
                                className={`px-5 py-3 text-right font-mono text-[12px] font-normal tabular-nums ${
                                  done
                                    ? 'text-[#D4D4D8]'
                                    : running
                                      ? 'text-indigo-200'
                                      : 'text-zinc-600'
                                }`}
                              >
                                {outputText}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile stacked execution entries (< sm) */}
                  <ul className="divide-y divide-white/[0.06] sm:hidden">
                    {WORKFLOW_STEPS.map((step, index) => {
                      const state = getStepState(index, exec)
                      const done = state === 'completed'
                      const running = state === 'running'
                      const outputText = getConsoleOutput(
                        step,
                        index,
                        exec,
                        state,
                      )

                      return (
                        <li
                          key={step.id}
                          className={`px-4 py-3 transition-colors ${
                            running ? step.rowTint : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-sans text-sm font-semibold text-[#FAFAFA]">
                              {step.consoleNode}
                            </span>
                            {done ? (
                              <span className="inline-flex items-center gap-1 font-sans text-xs font-medium text-emerald-400">
                                <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                                Completed
                              </span>
                            ) : running ? (
                              <span className="inline-flex items-center gap-1 font-sans text-xs font-medium text-indigo-300">
                                <Loader2
                                  className="h-3 w-3 animate-spin motion-reduce:animate-none"
                                  aria-hidden="true"
                                />
                                Running
                              </span>
                            ) : (
                              <span className="font-sans text-xs font-medium text-zinc-500">
                                Pending
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-1 font-mono text-xs font-normal tabular-nums ${
                              done
                                ? 'text-[#D4D4D8]'
                                : running
                                  ? 'text-indigo-200'
                                  : 'text-zinc-600'
                            }`}
                          >
                            {outputText}
                          </p>
                        </li>
                      )
                    })}
                  </ul>

                  {/* Security note */}
                  <div className="flex items-start gap-2 border-t border-white/[0.08] bg-[#09090B]/60 px-4 py-2.5 font-sans text-xs leading-relaxed text-[#91919C] sm:items-center sm:px-5">
                    <ShieldCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400 sm:mt-0"
                      aria-hidden="true"
                    />
                    <span>
                      Simulated demonstration using fictional data. Sensitive
                      credentials and tokens are redacted from execution logs.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Full-width unified horizontal execution summary strip */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111113]/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
            <div className="grid grid-cols-1 divide-y divide-white/[0.08] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {summaryMetrics.map((metric) => {
                const MetricIcon = metric.icon
                return (
                  <div
                    key={metric.label}
                    className="flex items-center justify-center gap-3.5 px-6 py-4 sm:py-5"
                  >
                    <span
                      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${metric.accent}`}
                    >
                      <MetricIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-2xl font-bold leading-none tabular-nums text-[#FAFAFA]">
                        {metric.value}
                      </span>
                      <span className="font-sans text-sm font-medium text-[#B4B4BC]">
                        {metric.label}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
