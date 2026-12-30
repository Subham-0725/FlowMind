import { useCallback, useEffect, useRef, useState } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Activity,
  Check,
  Clock,
  Globe,
  Mail,
  ShieldCheck,
  Workflow,
} from 'lucide-react'

const HEADING_LINE_1 = ['From', 'idea', 'to', 'automation']
const HEADING_LINE_2 = ['in', 'three', 'simple', 'steps.']

const VALIDATION_CHECKS = [
  'Trigger configured',
  'All nodes reachable',
  'No invalid cycles',
]

const EXECUTION_LOGS = [
  { time: '09:00:00', text: 'Execution queued', tone: 'neutral' },
  { time: '09:00:01', text: 'Worker started', tone: 'running' },
  { time: '09:00:03', text: 'Nodes executed', tone: 'neutral' },
  { time: '09:00:05', text: 'Run completed', tone: 'success' },
]

const INITIAL_DEMO_STATE = {
  buildStep: 0, // 0..5
  edge1: 'idle', // 'idle' | 'active' | 'done'
  validateStep: 0, // 0..5
  edge2: 'idle', // 'idle' | 'active' | 'done'
  monitorStep: 0, // 0..4
}

const COMPLETED_DEMO_STATE = {
  buildStep: 5,
  edge1: 'done',
  validateStep: 5,
  edge2: 'done',
  monitorStep: 4,
}

const TIMELINE = [
  // Stage 1 — Build Visually (600–2000ms)
  { wait: 550, apply: (s) => ({ ...s, buildStep: 1 }) },
  { wait: 260, apply: (s) => ({ ...s, buildStep: 2 }) },
  { wait: 260, apply: (s) => ({ ...s, buildStep: 3 }) },
  { wait: 280, apply: (s) => ({ ...s, buildStep: 4 }) },
  { wait: 300, apply: (s) => ({ ...s, buildStep: 5 }) },
  // Connector 01 → 02 (2000–2360ms)
  { wait: 260, apply: (s) => ({ ...s, edge1: 'active' }) },
  // Stage 2 — Validate & Schedule (2360–3800ms)
  { wait: 360, apply: (s) => ({ ...s, edge1: 'done', validateStep: 1 }) },
  { wait: 260, apply: (s) => ({ ...s, validateStep: 2 }) },
  { wait: 260, apply: (s) => ({ ...s, validateStep: 3 }) },
  { wait: 260, apply: (s) => ({ ...s, validateStep: 4 }) },
  { wait: 340, apply: (s) => ({ ...s, validateStep: 5 }) },
  // Connector 02 → 03 (3800–4160ms)
  { wait: 260, apply: (s) => ({ ...s, edge2: 'active' }) },
  // Stage 3 — Monitor Every Run (4160–5600ms)
  { wait: 360, apply: (s) => ({ ...s, edge2: 'done', monitorStep: 1 }) },
  { wait: 360, apply: (s) => ({ ...s, monitorStep: 2 }) },
  { wait: 380, apply: (s) => ({ ...s, monitorStep: 3 }) },
  { wait: 380, apply: (s) => ({ ...s, monitorStep: 4 }) },
]

function BuildVisuallyDemo({ step, reduce }) {
  const showTrigger = step >= 1
  const showHttp = step >= 2
  const showEdge1 = step >= 3
  const showEmail = step >= 4
  const showEdge2 = step >= 5

  return (
    <div
      aria-hidden="true"
      className="relative flex min-h-[196px] flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5"
    >
      {/* Subtle dotted mini canvas */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.28) 1px, transparent 1px)',
          backgroundSize: '16px 16px',
        }}
      />

      {/* Mini nodes stack (always crisp and readable at any width) */}
      <div className="relative z-10 flex flex-col items-center justify-center gap-0">
        {/* Trigger */}
        <motion.div
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.97 }}
          animate={
            showTrigger
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0.15, y: 4, scale: 0.97 }
          }
          transition={{ duration: reduce ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex w-full items-center gap-2.5 rounded-lg border border-indigo-500/30 bg-[#111113] px-2.5 py-2"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-indigo-500/30 bg-indigo-500/12 text-indigo-400">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-medium text-[#FAFAFA]">Trigger</span>
          <span className="absolute -bottom-[4px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full border border-indigo-400/60 bg-zinc-900" />
        </motion.div>

        {/* Connector 1 */}
        <div className="relative flex h-4 w-px items-stretch justify-center overflow-hidden">
          <span className="w-px bg-white/10" />
          <motion.span
            initial={false}
            animate={{ scaleY: showEdge1 ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: 'easeOut' }}
            className="absolute inset-0 origin-top w-px bg-gradient-to-b from-indigo-400 to-sky-400"
          />
        </div>

        {/* HTTP Request */}
        <motion.div
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.97 }}
          animate={
            showHttp
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0.15, y: 4, scale: 0.97 }
          }
          transition={{ duration: reduce ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex w-full items-center gap-2.5 rounded-lg border border-sky-500/30 bg-[#111113] px-2.5 py-2"
        >
          <span className="absolute -top-[4px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full border border-sky-400/60 bg-zinc-900" />
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-sky-500/30 bg-sky-500/12 text-sky-400">
            <Globe className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-medium text-[#FAFAFA]">HTTP Request</span>
          <span className="absolute -bottom-[4px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full border border-sky-400/60 bg-zinc-900" />
        </motion.div>

        {/* Connector 2 */}
        <div className="relative flex h-4 w-px items-stretch justify-center overflow-hidden">
          <span className="w-px bg-white/10" />
          <motion.span
            initial={false}
            animate={{ scaleY: showEdge2 ? 1 : 0 }}
            transition={{ duration: reduce ? 0 : 0.28, ease: 'easeOut' }}
            className="absolute inset-0 origin-top w-px bg-gradient-to-b from-sky-400 to-emerald-400"
          />
        </div>

        {/* Email Action */}
        <motion.div
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.97 }}
          animate={
            showEmail
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0.15, y: 4, scale: 0.97 }
          }
          transition={{ duration: reduce ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative flex w-full items-center gap-2.5 rounded-lg border border-emerald-500/30 bg-[#111113] px-2.5 py-2"
        >
          <span className="absolute -top-[4px] left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full border border-emerald-400/60 bg-zinc-900" />
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/12 text-emerald-400">
            <Mail className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-medium text-[#FAFAFA]">Email Action</span>
        </motion.div>
      </div>

      {/* Confirmation pill */}
      <div className="relative z-10 mt-2.5 flex justify-end">
        <motion.span
          initial={false}
          animate={{ opacity: showEdge2 ? 1 : 0, y: showEdge2 ? 0 : 4 }}
          transition={{ duration: reduce ? 0 : 0.22 }}
          className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] tabular-nums text-emerald-300"
        >
          <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
          3 nodes connected
        </motion.span>
      </div>
    </div>
  )
}

function ValidateScheduleDemo({ step, reduce }) {
  const passed = step >= 4
  const scheduled = step >= 5

  return (
    <div
      aria-hidden="true"
      className="flex min-h-[196px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5"
    >
      {/* Validation panel */}
      <div>
        <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            Graph Checks
          </span>
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors duration-200 ${
              passed
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-white/[0.03] text-zinc-500'
            }`}
          >
            {passed ? 'Passed' : 'Checking'}
          </span>
        </div>

        <ul className="mt-2.5 space-y-2">
          {VALIDATION_CHECKS.map((label, idx) => {
            const checked = step >= idx + 1
            return (
              <motion.li
                key={label}
                initial={false}
                animate={{
                  opacity: checked ? 1 : 0.35,
                  x: checked ? 0 : reduce ? 0 : -4,
                }}
                transition={{ duration: reduce ? 0 : 0.22 }}
                className="flex items-center gap-2.5 text-xs"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                      : 'border-zinc-700 bg-zinc-900 text-transparent'
                  }`}
                >
                  <motion.span
                    initial={false}
                    animate={{ scale: checked ? 1 : 0.5, opacity: checked ? 1 : 0 }}
                    transition={{
                      duration: reduce ? 0 : 0.2,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={3} />
                  </motion.span>
                </span>
                <span className={checked ? 'text-zinc-200' : 'text-zinc-500'}>
                  {label}
                </span>
              </motion.li>
            )
          })}
        </ul>
      </div>

      {/* Scheduling row */}
      <motion.div
        initial={false}
        animate={{ opacity: scheduled ? 1 : 0.35, y: scheduled ? 0 : reduce ? 0 : 4 }}
        transition={{ duration: reduce ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-indigo-500/25 bg-indigo-500/[0.08] px-2.5 py-2"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-indigo-400/35 bg-indigo-500/15 text-indigo-300">
            <motion.span
              animate={
                scheduled && !reduce ? { rotate: [0, 360] } : { rotate: 0 }
              }
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center justify-center"
            >
              <Clock className="h-3 w-3" />
            </motion.span>
          </span>
          <span className="truncate font-mono text-[11px] tabular-nums text-zinc-200">
            Daily at 9:00 AM
          </span>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors duration-200 ${
            scheduled
              ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
              : 'border-white/10 bg-white/[0.03] text-zinc-500'
          }`}
        >
          {scheduled ? 'Scheduled' : 'Pending'}
        </span>
      </motion.div>
    </div>
  )
}

function MonitorRunDemo({ step, reduce }) {
  const status =
    step >= 4 ? 'Completed' : step >= 2 ? 'Running' : step >= 1 ? 'Queued' : 'Idle'

  const badgeTone =
    status === 'Completed'
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : status === 'Running'
        ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
        : 'border-white/10 bg-white/[0.03] text-zinc-400'

  return (
    <div
      aria-hidden="true"
      className="flex min-h-[196px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3.5"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
          Execution Log
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors duration-200 ${badgeTone}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              status === 'Completed'
                ? 'bg-emerald-400'
                : status === 'Running'
                  ? 'animate-pulse bg-indigo-400 motion-reduce:animate-none'
                  : 'bg-zinc-500'
            }`}
          />
          {status}
        </span>
      </div>

      {/* Sequential log entries */}
      <ul className="mt-2.5 flex-1 space-y-2">
        {EXECUTION_LOGS.map((entry, idx) => {
          const visible = step >= idx + 1
          return (
            <motion.li
              key={entry.time}
              initial={false}
              animate={{
                opacity: visible ? 1 : 0.12,
                y: visible ? 0 : reduce ? 0 : 4,
              }}
              transition={{ duration: reduce ? 0 : 0.22, ease: 'easeOut' }}
              className="flex items-center gap-2 text-[11px]"
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  entry.tone === 'success' && visible
                    ? 'bg-emerald-400'
                    : entry.tone === 'running' && visible
                      ? 'bg-indigo-400'
                      : 'bg-zinc-600'
                }`}
              />
              <span className="shrink-0 font-mono tabular-nums text-zinc-500">
                {entry.time}
              </span>
              <span className="text-zinc-600">—</span>
              <span
                className={`truncate ${
                  entry.tone === 'success' && visible
                    ? 'font-medium text-emerald-300'
                    : 'text-zinc-300'
                }`}
              >
                {entry.text}
              </span>
            </motion.li>
          )
        })}
      </ul>

      <div className="mt-2.5 border-t border-white/[0.06] pt-2 font-mono text-[10px] text-zinc-500">
        Demo log · Example run
      </div>
    </div>
  )
}

export default function HowItWorks() {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  const sectionRef = useRef(null)
  const cardRefs = useRef([])
  const timerRef = useRef(null)
  const hasStartedRef = useRef(reduce)

  const [demoState, setDemoState] = useState(() =>
    reduce ? COMPLETED_DEMO_STATE : INITIAL_DEMO_STATE,
  )

  useEffect(() => {
    if (reduce) return undefined

    const node = sectionRef.current
    if (!node) return undefined

    let stepIndex = 0

    const runNext = () => {
      const entry = TIMELINE[stepIndex]
      if (!entry) return
      timerRef.current = setTimeout(() => {
        setDemoState((prev) => entry.apply(prev))
        stepIndex += 1
        if (stepIndex < TIMELINE.length) runNext()
      }, entry.wait)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasStartedRef.current) {
          hasStartedRef.current = true
          runNext()
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )

    observer.observe(node)

    return () => {
      observer.disconnect()
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [reduce])

  // Single shared cursor spotlight handler (zero React re-renders)
  const handleGridMouseMove = useCallback((event) => {
    const { clientX, clientY } = event
    for (const cardEl of cardRefs.current) {
      if (!cardEl) continue
      const rect = cardEl.getBoundingClientRect()
      cardEl.style.setProperty('--mx', `${clientX - rect.left}px`)
      cardEl.style.setProperty('--my', `${clientY - rect.top}px`)
      cardEl.style.setProperty('--spotlight-opacity', '1')
    }
  }, [])

  const handleGridMouseLeave = useCallback(() => {
    for (const cardEl of cardRefs.current) {
      if (!cardEl) continue
      cardEl.style.setProperty('--spotlight-opacity', '0')
    }
  }, [])

  const steps = [
    {
      step: '01',
      title: 'Build Visually',
      description:
        'Connect triggers, API requests, conditions, and actions through a visual workflow canvas.',
      icon: Workflow,
      demo: <BuildVisuallyDemo step={demoState.buildStep} reduce={reduce} />,
    },
    {
      step: '02',
      title: 'Validate & Schedule',
      description:
        'Validate your workflow structure and activate background schedules with confidence.',
      icon: ShieldCheck,
      demo: <ValidateScheduleDemo step={demoState.validateStep} reduce={reduce} />,
    },
    {
      step: '03',
      title: 'Monitor Every Run',
      description:
        'Track background executions, node results, timing, and errors through persistent execution history.',
      icon: Activity,
      demo: <MonitorRunDemo step={demoState.monitorStep} reduce={reduce} />,
    },
  ]

  const edgeStates = [demoState.edge1, demoState.edge2]

  const wordInitial = reduce
    ? { opacity: 1 }
    : { opacity: 0, y: 12, filter: 'blur(6px)' }

  const wordVisible = (index) =>
    reduce
      ? { opacity: 1 }
      : {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: {
            duration: 0.4,
            delay: index * 0.042,
            ease: [0.22, 1, 0.36, 1],
          },
        }

  return (
    <MotionConfig reducedMotion="user">
      <section
        ref={sectionRef}
        id="how-it-works"
        className="relative scroll-mt-24 overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-24"
      >
        {/* Very subtle static indigo backlighting behind the cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[58%] h-[320px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/[0.08] blur-[110px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <div className="mx-auto max-w-3xl text-center">
            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: reduce ? 0 : 0.3 }}
              className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-indigo-400 sm:text-xs"
            >
              HOW IT WORKS
            </motion.p>

            <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.2] tracking-[-0.035em] text-[#FAFAFA]">
              <span className="block">
                {HEADING_LINE_1.map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={wordInitial}
                    whileInView={wordVisible(idx)}
                    viewport={{ once: true, amount: 0.25 }}
                    className="mr-[0.26em] inline-block last:mr-0"
                  >
                    {word}
                  </motion.span>
                ))}
              </span>
              <span className="block">
                {HEADING_LINE_2.map((word, idx) => (
                  <motion.span
                    key={word}
                    initial={wordInitial}
                    whileInView={wordVisible(HEADING_LINE_1.length + idx)}
                    viewport={{ once: true, amount: 0.25 }}
                    className="mr-[0.26em] inline-block bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent last:mr-0"
                  >
                    {word}
                  </motion.span>
                ))}
              </span>
            </h2>

            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: reduce ? 0 : 0.4,
                delay: reduce ? 0 : 0.2,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-3 font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC] sm:text-base"
            >
              Design visually, validate safely, and monitor every execution.
            </motion.p>
          </div>

          {/* Connected 3-card process row (horizontal lg+, vertical < lg) */}
          <div
            onMouseMove={handleGridMouseMove}
            onMouseLeave={handleGridMouseLeave}
            className="mt-12 flex flex-col lg:mt-14 lg:flex-row lg:items-stretch"
          >
            {steps.map((item, index) => {
              const Icon = item.icon
              const isFirst = index === 0
              const isLast = index === steps.length - 1
              const edgeState = edgeStates[index]
              const prevEdgeState = index > 0 ? edgeStates[index - 1] : null

              return (
                <div
                  key={item.step}
                  className="flex flex-col items-center lg:min-w-0 lg:flex-1 lg:flex-row lg:items-stretch"
                >
                  <motion.div
                    ref={(el) => {
                      cardRefs.current[index] = el
                    }}
                    initial={reduce ? { opacity: 1 } : { opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: reduce ? 0 : 0.5,
                      delay: reduce ? 0 : index * 0.12,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="relative flex h-full w-full flex-col justify-between rounded-[18px] border border-white/10 bg-[#111113]/90 p-5 shadow-[0_18px_50px_-20px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 hover:border-indigo-400/35 sm:p-6"
                  >
                    {/* Shared cursor spotlight fill + proximity border sheen */}
                    <span
                      aria-hidden="true"
                      className="hero-spotlight-fill pointer-events-none absolute inset-0 hidden rounded-[18px] sm:block"
                    />
                    <span
                      aria-hidden="true"
                      className="hero-spotlight-border pointer-events-none absolute inset-0 hidden rounded-[18px] sm:block"
                    />

                    {/* Desktop horizontal port dots */}
                    {!isFirst && (
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[4px] top-1/2 hidden h-2 w-2 -translate-y-1/2 rounded-full border transition-colors duration-200 lg:block ${
                          prevEdgeState === 'active'
                            ? 'border-indigo-300 bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.85)]'
                            : prevEdgeState === 'done'
                              ? 'border-indigo-400/60 bg-zinc-800'
                              : 'border-zinc-700 bg-zinc-900'
                        }`}
                      />
                    )}
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`absolute -right-[4px] top-1/2 hidden h-2 w-2 -translate-y-1/2 rounded-full border transition-colors duration-200 lg:block ${
                          edgeState === 'active'
                            ? 'border-indigo-300 bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.85)]'
                            : edgeState === 'done'
                              ? 'border-indigo-400/60 bg-zinc-800'
                              : 'border-zinc-700 bg-zinc-900'
                        }`}
                      />
                    )}

                    <div className="relative z-10 flex flex-1 flex-col">
                      {/* Card header: icon + step number */}
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/25 bg-indigo-500/10 text-indigo-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="font-mono text-xs tabular-nums text-zinc-500">
                          {item.step}
                        </span>
                      </div>

                      {/* Miniature animated product demo */}
                      <div className="mt-4">{item.demo}</div>

                      {/* Title & description */}
                      <h3 className="mt-5 font-display text-[19px] font-bold leading-[1.35] tracking-[-0.015em] text-[#FAFAFA]">
                        {item.title}
                      </h3>
                      <p className="mt-2 font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC]">
                        {item.description}
                      </p>
                    </div>
                  </motion.div>

                  {/* Animated connectors between cards */}
                  {!isLast && (
                    <>
                      {/* Mobile/Tablet vertical connector */}
                      <div
                        aria-hidden="true"
                        className="relative flex h-8 w-px flex-col items-center lg:hidden"
                      >
                        <span
                          className={`h-full w-px transition-colors duration-300 ${
                            edgeState === 'active'
                              ? 'bg-indigo-400/85'
                              : edgeState === 'done'
                                ? 'bg-indigo-400/45'
                                : 'bg-white/15'
                          }`}
                        />
                        {edgeState === 'active' && !reduce && (
                          <motion.span
                            className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-violet-200 shadow-[0_0_8px_rgba(167,139,250,0.9)]"
                            initial={{ top: '0%', opacity: 0 }}
                            animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
                            transition={{ duration: 0.36, ease: 'linear' }}
                          />
                        )}
                      </div>

                      {/* Desktop horizontal connector */}
                      <div
                        aria-hidden="true"
                        className="relative hidden w-6 shrink-0 items-center lg:flex xl:w-8"
                      >
                        <span
                          className={`h-px w-full transition-colors duration-300 ${
                            edgeState === 'active'
                              ? 'bg-gradient-to-r from-indigo-400/85 via-violet-300/95 to-indigo-400/85'
                              : edgeState === 'done'
                                ? 'bg-gradient-to-r from-white/20 via-indigo-400/45 to-white/20'
                                : 'bg-white/15'
                          }`}
                        />
                        {edgeState === 'active' && !reduce && (
                          <motion.span
                            className="absolute left-0 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-violet-200 shadow-[0_0_10px_rgba(167,139,250,0.95)]"
                            initial={{ left: '0%', opacity: 0 }}
                            animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                            transition={{ duration: 0.36, ease: 'linear' }}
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
      </section>
    </MotionConfig>
  )
}
