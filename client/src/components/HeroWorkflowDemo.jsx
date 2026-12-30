import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Check,
  Clock,
  Filter,
  GitBranch,
  Globe,
  Loader2,
  Mail,
  Repeat,
  RotateCcw,
} from 'lucide-react'

const NODES = [
  {
    id: 'trigger',
    step: '01',
    type: 'Trigger',
    title: 'Daily Schedule',
    detail: 'Every day · 9:00 AM',
    icon: Clock,
    iconAccent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25',
    runningBorder: 'border-indigo-400/55 bg-indigo-500/[0.06]',
    dotColor: 'bg-indigo-400',
  },
  {
    id: 'http',
    step: '02',
    type: 'HTTP Request',
    title: 'Get Attendance',
    detail: 'GET /api/students',
    icon: Globe,
    iconAccent: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    runningBorder: 'border-sky-400/55 bg-sky-500/[0.06]',
    dotColor: 'bg-sky-400',
  },
  {
    id: 'transform',
    step: '03',
    type: 'Data Transform',
    title: 'Filter Records',
    detail: 'attendance < 75%',
    icon: Filter,
    iconAccent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    runningBorder: 'border-amber-400/55 bg-amber-500/[0.06]',
    dotColor: 'bg-amber-400',
  },
  {
    id: 'condition',
    step: '04',
    type: 'Condition',
    title: 'Matches Found?',
    detail: 'count > 0',
    branchHint: 'False → Skip',
    icon: GitBranch,
    iconAccent: 'text-violet-400 bg-violet-500/10 border-violet-500/25',
    runningBorder: 'border-violet-400/55 bg-violet-500/[0.06]',
    dotColor: 'bg-violet-400',
  },
  {
    id: 'loop',
    step: '05',
    type: 'For Each',
    title: 'Each Student',
    detail: 'Process each match',
    icon: Repeat,
    iconAccent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    runningBorder: 'border-cyan-400/55 bg-cyan-500/[0.06]',
    dotColor: 'bg-cyan-400',
  },
  {
    id: 'email',
    step: '06',
    type: 'Email Action',
    title: 'Send Notice',
    detail: '{{student.email}}',
    icon: Mail,
    iconAccent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    runningBorder: 'border-emerald-400/55 bg-emerald-500/[0.06]',
    dotColor: 'bg-emerald-400',
  },
]

const PENDING_NODES = {
  trigger: 'pending',
  http: 'pending',
  transform: 'pending',
  condition: 'pending',
  loop: 'pending',
  email: 'pending',
}

const COMPLETED_NODES = {
  trigger: 'completed',
  http: 'completed',
  transform: 'completed',
  condition: 'completed',
  loop: 'completed',
  email: 'completed',
}

function createInitialState(startCompleted) {
  if (startCompleted) {
    return {
      overallStatus: 'completed',
      nodes: { ...COMPLETED_NODES },
      activeEdge: null,
      completedEdges: [0, 1, 2, 3, 4],
      counters: {
        fetched: 100,
        filtered: 15,
        processed: 15,
        sent: 15,
      },
      conditionTrue: true,
    }
  }
  return {
    overallStatus: 'ready',
    nodes: { ...PENDING_NODES },
    activeEdge: null,
    completedEdges: [],
    counters: {
      fetched: 0,
      filtered: 100,
      processed: 0,
      sent: 0,
    },
    conditionTrue: false,
  }
}

/**
 * Deterministic timeline steps (~7.6s total execution):
 * Each step mutates demo state and specifies how long to wait before advancing.
 */
function buildTimeline() {
  const steps = [
    // Stage 1 — Trigger
    {
      wait: 550,
      apply: (s) => ({
        ...s,
        overallStatus: 'running',
        nodes: { ...s.nodes, trigger: 'running' },
        activeEdge: null,
      }),
    },
    {
      wait: 480,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, trigger: 'completed' },
        activeEdge: 0,
        completedEdges: [0],
      }),
    },
    // Stage 2 — HTTP Request (0 → 100 records)
    {
      wait: 260,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, http: 'running' },
        counters: { ...s.counters, fetched: 32 },
      }),
    },
    {
      wait: 260,
      apply: (s) => ({
        ...s,
        counters: { ...s.counters, fetched: 71 },
      }),
    },
    {
      wait: 300,
      apply: (s) => ({
        ...s,
        counters: { ...s.counters, fetched: 100 },
      }),
    },
    {
      wait: 460,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, http: 'completed' },
        activeEdge: 1,
        completedEdges: [0, 1],
      }),
    },
    // Stage 3 — Data Transform (100 → 15 filtered records)
    {
      wait: 240,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, transform: 'running' },
        counters: { ...s.counters, filtered: 64 },
      }),
    },
    {
      wait: 240,
      apply: (s) => ({
        ...s,
        counters: { ...s.counters, filtered: 31 },
      }),
    },
    {
      wait: 280,
      apply: (s) => ({
        ...s,
        counters: { ...s.counters, filtered: 15 },
      }),
    },
    {
      wait: 460,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, transform: 'completed' },
        activeEdge: 2,
        completedEdges: [0, 1, 2],
      }),
    },
    // Stage 4 — Condition (True path illuminated, False → Skip stays dimmed)
    {
      wait: 480,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, condition: 'running' },
      }),
    },
    {
      wait: 460,
      apply: (s) => ({
        ...s,
        nodes: { ...s.nodes, condition: 'completed' },
        conditionTrue: true,
        activeEdge: 3,
        completedEdges: [0, 1, 2, 3],
      }),
    },
  ]

  // Stage 5 & 6 — Synchronized For Each + Email Action (iteration body 1..15)
  for (let i = 1; i <= 15; i += 1) {
    steps.push({
      wait: 165,
      apply: (s) => ({
        ...s,
        nodes: {
          ...s.nodes,
          loop: 'running',
          email: 'running',
        },
        activeEdge: 4,
        completedEdges: [0, 1, 2, 3, 4],
        counters: {
          ...s.counters,
          processed: i,
          sent: i,
        },
      }),
    })
  }

  // Final completed state
  steps.push({
    wait: 220,
    apply: (s) => ({
      ...s,
      overallStatus: 'completed',
      nodes: { ...COMPLETED_NODES },
      activeEdge: null,
      completedEdges: [0, 1, 2, 3, 4],
      conditionTrue: true,
      counters: {
        fetched: 100,
        filtered: 15,
        processed: 15,
        sent: 15,
      },
    }),
  })

  return steps
}

const TIMELINE = buildTimeline()

function getNodeStatusText(nodeId, state, nodeStatus) {
  if (nodeStatus === 'pending') return 'Pending'

  switch (nodeId) {
    case 'trigger':
      return nodeStatus === 'running' ? 'Triggering…' : '9:00 AM'
    case 'http':
      return nodeStatus === 'running'
        ? `Fetching… ${state.counters.fetched}`
        : `200 OK · ${state.counters.fetched} records`
    case 'transform':
      return nodeStatus === 'running'
        ? `Filtering: ${state.counters.filtered}`
        : `${state.counters.filtered} matched`
    case 'condition':
      return nodeStatus === 'running' ? 'Evaluating…' : 'True'
    case 'loop':
      return `${state.counters.processed}/15`
    case 'email':
      return `${state.counters.sent} sent`
    default:
      return ''
  }
}

export default function HeroWorkflowDemo({ prefersReducedMotion = false }) {
  const [demoState, setDemoState] = useState(() =>
    createInitialState(prefersReducedMotion),
  )

  const containerRef = useRef(null)
  const cardRefs = useRef([])
  const timerRef = useRef(null)
  const stepIndexRef = useRef(0)
  const hasAutoStartedRef = useRef(prefersReducedMotion)
  const isInViewRef = useRef(false)
  const isRunningRef = useRef(false)

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const scheduleNextTick = useCallback(function tick() {
    clearScheduledTimer()
    if (!isInViewRef.current || !isRunningRef.current) return

    const step = TIMELINE[stepIndexRef.current]
    if (!step) {
      isRunningRef.current = false
      return
    }

    timerRef.current = setTimeout(() => {
      if (!isInViewRef.current || !isRunningRef.current) return

      setDemoState((prev) => step.apply(prev))
      stepIndexRef.current += 1

      if (stepIndexRef.current < TIMELINE.length) {
        tick()
      } else {
        isRunningRef.current = false
      }
    }, step.wait)
  }, [clearScheduledTimer])

  const startDemo = useCallback(() => {
    clearScheduledTimer()
    stepIndexRef.current = 0
    isRunningRef.current = true
    setDemoState(createInitialState(false))
    scheduleNextTick()
  }, [clearScheduledTimer, scheduleNextTick])

  const handleReplay = useCallback(() => {
    if (isRunningRef.current) return
    hasAutoStartedRef.current = true
    isInViewRef.current = true
    startDemo()
  }, [startDemo])

  // Observe viewport visibility to auto-start once, pause when out of view, resume when back
  useEffect(() => {
    if (prefersReducedMotion) {
      return undefined
    }

    const node = containerRef.current
    if (!node) return undefined

    let startDelayTimer = null

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        const nowVisible = entry.isIntersecting
        isInViewRef.current = nowVisible

        if (nowVisible) {
          if (!hasAutoStartedRef.current) {
            hasAutoStartedRef.current = true
            // Wait for the preview entrance animation (~700ms) before starting execution
            startDelayTimer = setTimeout(() => {
              if (isInViewRef.current) {
                startDemo()
              } else {
                hasAutoStartedRef.current = false
              }
            }, 820)
          } else if (isRunningRef.current) {
            scheduleNextTick()
          }
        } else {
          if (startDelayTimer) {
            clearTimeout(startDelayTimer)
            startDelayTimer = null
          }
          clearScheduledTimer()
        }
      },
      { threshold: 0.15 },
    )

    observer.observe(node)

    return () => {
      observer.disconnect()
      if (startDelayTimer) clearTimeout(startDelayTimer)
      clearScheduledTimer()
      isRunningRef.current = false
    }
  }, [prefersReducedMotion, startDemo, scheduleNextTick, clearScheduledTimer])

  // Shared cursor spotlight across the 6 node cards (zero React re-renders)
  const handlePipelineMouseMove = useCallback((event) => {
    const { clientX, clientY } = event
    for (const cardEl of cardRefs.current) {
      if (!cardEl) continue
      const rect = cardEl.getBoundingClientRect()
      cardEl.style.setProperty('--mx', `${clientX - rect.left}px`)
      cardEl.style.setProperty('--my', `${clientY - rect.top}px`)
      cardEl.style.setProperty('--spotlight-opacity', '1')
    }
  }, [])

  const handlePipelineMouseLeave = useCallback(() => {
    for (const cardEl of cardRefs.current) {
      if (!cardEl) continue
      cardEl.style.setProperty('--spotlight-opacity', '0')
    }
  }, [])

  const { overallStatus, nodes, activeEdge, completedEdges, counters, conditionTrue } =
    demoState

  const statusBadgeClasses =
    overallStatus === 'running'
      ? 'border-indigo-400/30 bg-indigo-500/12 text-indigo-300'
      : overallStatus === 'completed'
        ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-400'
        : 'border-white/10 bg-white/[0.04] text-zinc-400'

  const statusLabel =
    overallStatus === 'running'
      ? 'Running'
      : overallStatus === 'completed'
        ? 'Completed'
        : 'Ready'

  return (
    <motion.div
      ref={containerRef}
      initial={
        prefersReducedMotion
          ? { opacity: 1 }
          : { opacity: 0, y: 24, scale: 0.97 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.7,
        delay: prefersReducedMotion ? 0 : 0.52,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative mt-9 overflow-hidden rounded-[18px] border border-white/[0.13] bg-[#101013]/95 shadow-[0_28px_90px_-16px_rgba(0,0,0,0.78),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl sm:mt-10"
    >
      {/* Subtle static top-edge highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />

      <div className="relative">
        {/* Preview header bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] bg-[#09090B]/90 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            </div>
            <span className="hidden h-4 w-px bg-white/12 sm:block" aria-hidden="true" />
            <span className="truncate font-sans text-xs font-semibold text-[#E4E4E7] sm:text-[13px]">
              Student Attendance Monitoring
            </span>
            <span className="hidden shrink-0 rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 py-0.5 font-sans text-[11px] font-medium text-[#91919C] md:inline-flex">
              Example Workflow
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <span className="hidden font-mono text-[11px] tabular-nums text-zinc-300 sm:inline">
              {counters.sent} {counters.sent === 1 ? 'email' : 'emails'} sent
            </span>

            <span
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-xs font-semibold transition-colors duration-200 ${statusBadgeClasses}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  overallStatus === 'running'
                    ? 'animate-pulse bg-indigo-400 motion-reduce:animate-none'
                    : overallStatus === 'completed'
                      ? 'bg-emerald-400'
                      : 'bg-zinc-500'
                }`}
              />
              {statusLabel}
            </span>

            {overallStatus === 'completed' && (
              <button
                type="button"
                onClick={handleReplay}
                disabled={overallStatus === 'running'}
                aria-label="Replay workflow demo"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 font-sans text-[12px] font-semibold text-[#E4E4E7] transition-colors hover:border-indigo-400/45 hover:bg-indigo-500/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Replay</span>
              </button>
            )}
          </div>
        </div>

        {/* Node pipeline area */}
        <div
          onMouseMove={handlePipelineMouseMove}
          onMouseLeave={handlePipelineMouseLeave}
          className="relative bg-[#0E0E11] p-4 sm:p-6 lg:pb-12"
        >
          {/* Crisp subtle canvas dots preserved inside the workflow preview */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(255,255,255,0.28) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          />

          <div className="relative flex flex-col items-stretch lg:flex-row lg:items-stretch">
            {NODES.map((node, index) => {
              const Icon = node.icon
              const isFirst = index === 0
              const isLast = index === NODES.length - 1
              const nodeStatus = nodes[node.id]
              const isRunning = nodeStatus === 'running'
              const isCompleted = nodeStatus === 'completed'
              const statusText = getNodeStatusText(node.id, demoState, nodeStatus)

              const isEdgeActive = activeEdge === index
              const isEdgeDone = completedEdges.includes(index)
              const isLoopBodyEdge = index === 4

              return (
                <div
                  key={node.id}
                  className="flex flex-col items-center lg:min-w-0 lg:flex-1 lg:flex-row lg:items-stretch"
                >
                  {/* Node Card */}
                  <div
                    ref={(el) => {
                      cardRefs.current[index] = el
                    }}
                    className={`relative flex h-full w-full min-w-0 flex-col justify-between rounded-xl border p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[border-color,background-color] duration-250 ${
                      isRunning
                        ? node.runningBorder
                        : isCompleted
                          ? 'border-white/[0.14] bg-[#09090B]/95'
                          : 'border-white/[0.09] bg-[#09090B]/90'
                    }`}
                  >
                    {/* Magic Card cursor spotlight fill + border sheen */}
                    <span
                      aria-hidden="true"
                      className="hero-spotlight-fill pointer-events-none absolute inset-0 hidden rounded-xl sm:block"
                    />
                    <span
                      aria-hidden="true"
                      className="hero-spotlight-border pointer-events-none absolute inset-0 hidden rounded-xl sm:block"
                    />

                    {/* Subtle iteration body label on For Each (Node 05) */}
                    {node.id === 'loop' && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none mb-2 inline-flex self-start rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-cyan-300/90 lg:absolute lg:-top-5 lg:left-0 lg:mb-0"
                      >
                        Loop body →
                      </span>
                    )}

                    {/* Left port dot (desktop) */}
                    {!isFirst && (
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[5px] top-1/2 hidden h-2 w-2 -translate-y-1/2 rounded-full border transition-colors duration-200 lg:block ${
                          isRunning
                            ? 'border-indigo-300 bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.85)]'
                            : isCompleted
                              ? 'border-indigo-400/55 bg-zinc-800'
                              : 'border-zinc-700 bg-zinc-900'
                        }`}
                      />
                    )}

                    {/* Right port dot (desktop) */}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute -right-[5px] top-1/2 hidden h-2 w-2 -translate-y-1/2 rounded-full border transition-colors duration-200 lg:block ${
                          isEdgeActive
                            ? 'border-indigo-300 bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.85)]'
                            : isEdgeDone
                              ? 'border-indigo-400/55 bg-zinc-800'
                              : 'border-zinc-700 bg-zinc-900'
                        }`}
                      />
                    )}

                    <div className="relative z-10">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 ${
                            node.iconAccent
                          } ${
                            isRunning
                              ? 'ring-2 ring-indigo-400/20'
                              : nodeStatus === 'pending'
                                ? 'opacity-70'
                                : 'opacity-100'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>

                        {isCompleted ? (
                          <span
                            aria-label="Completed"
                            className="flex h-4 w-4 items-center justify-center rounded-full border border-emerald-500/35 bg-emerald-500/15 text-emerald-400"
                          >
                            <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
                          </span>
                        ) : isRunning ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin text-indigo-300 motion-reduce:animate-none"
                            aria-hidden="true"
                          />
                        ) : (
                          <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                            {node.step}
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                        {node.type}
                      </p>
                      <p className="mt-0.5 whitespace-nowrap font-display text-[13px] font-bold tracking-[-0.01em] text-[#FAFAFA]">
                        {node.title}
                      </p>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-zinc-300/85">
                        {node.detail}
                      </p>
                    </div>

                    {/* Execution status badge */}
                    <div className="relative z-10 mt-3 border-t border-white/[0.07] pt-2">
                      <span
                        className={`inline-flex items-center whitespace-nowrap rounded-md border px-1.5 py-0.5 font-mono text-[10px] tabular-nums leading-none transition-colors duration-200 ${
                          isRunning
                            ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
                            : isCompleted
                              ? 'border-emerald-500/25 bg-emerald-500/[0.09] text-emerald-300'
                              : 'border-white/[0.08] bg-white/[0.03] text-zinc-400'
                        }`}
                      >
                        {node.id === 'http' && isCompleted ? (
                          <>
                            <span className="xl:hidden">200 OK · {counters.fetched}</span>
                            <span className="hidden xl:inline">{statusText}</span>
                          </>
                        ) : (
                          statusText
                        )}
                      </span>
                    </div>

                    {/* Connected False → Skip dimmed branch under Condition (Node 04) */}
                    {node.branchHint && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none relative z-10 mt-2.5 flex items-center justify-center transition-opacity duration-300 lg:absolute lg:-bottom-[34px] lg:left-1/2 lg:mt-0 lg:-translate-x-1/2 lg:flex-col ${
                          conditionTrue ? 'opacity-65' : 'opacity-80'
                        }`}
                      >
                        <span className="hidden h-3.5 w-px border-l border-dashed border-zinc-500/80 lg:block" />
                        <span className="inline-flex items-center whitespace-nowrap rounded-full border border-zinc-700/80 bg-[#09090B]/95 px-2.5 py-0.5 font-mono text-[10px] text-zinc-400">
                          {node.branchHint}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Animated Beam Connectors */}
                  {!isLast && (
                    <>
                      {/* Mobile vertical connector */}
                      <div
                        aria-hidden="true"
                        className="relative flex h-7 w-px flex-col items-center lg:hidden"
                      >
                        <span
                          className={`h-full w-px transition-colors duration-300 ${
                            isEdgeActive
                              ? 'bg-indigo-400/80'
                              : isEdgeDone
                                ? 'bg-indigo-400/45'
                                : 'bg-white/15'
                          }`}
                        />
                        {isLoopBodyEdge && (
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 whitespace-nowrap font-mono text-[9px] text-cyan-300/80">
                            each item
                          </span>
                        )}
                        {isEdgeActive && !prefersReducedMotion && (
                          <motion.span
                            key={`v-pulse-${index}-${overallStatus}`}
                            className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-indigo-300 shadow-[0_0_8px_rgba(129,140,248,0.9)]"
                            initial={{ top: '0%', opacity: 0 }}
                            animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
                            transition={{ duration: 0.45, ease: 'linear' }}
                          />
                        )}
                      </div>

                      {/* Desktop horizontal connector */}
                      <div
                        aria-hidden="true"
                        className="relative hidden w-5 shrink-0 items-center lg:flex xl:w-7"
                      >
                        <span
                          className={`h-px w-full transition-colors duration-300 ${
                            isEdgeActive
                              ? 'bg-gradient-to-r from-indigo-400/85 via-violet-300/95 to-indigo-400/85'
                              : isEdgeDone
                                ? 'bg-gradient-to-r from-white/25 via-indigo-400/50 to-white/25'
                                : 'bg-white/15'
                          }`}
                        />
                        {isLoopBodyEdge && (
                          <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[9px] text-cyan-300/80">
                            ×15
                          </span>
                        )}
                        {isEdgeActive && !prefersReducedMotion && (
                          <motion.span
                            key={`h-pulse-${index}-${counters.processed}`}
                            className="absolute left-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-violet-200 shadow-[0_0_10px_rgba(167,139,250,0.95)]"
                            initial={{ left: '0%', opacity: 0 }}
                            animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                            transition={{
                              duration: index === 4 ? 0.16 : 0.42,
                              ease: 'linear',
                            }}
                          />
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
