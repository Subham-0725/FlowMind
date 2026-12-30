import { useCallback, useEffect, useRef, useState } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Archive,
  Check,
  Cpu,
  Database,
  EyeOff,
  FileCode2,
  History,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react'

const CREDENTIAL_ROWS = [
  { label: 'API Key', mask: '••••••••••••' },
  { label: 'Bearer Token', mask: '••••••••••••' },
  { label: 'SMTP Credential', mask: '••••••••••••' },
]

const VALIDATION_ITEMS = [
  'Required trigger exists',
  'Required nodes are reachable',
  'No cyclic dependencies',
  'Workflow graph is valid',
]

const HISTORY_RECORDS = [
  { id: '#exec_0194', status: 'Completed' },
  { id: '#exec_0193', status: 'Failed' },
  { id: '#exec_0192', status: 'Completed' },
]

const WORKER_STAGES = ['Created', 'Queued', 'Processing', 'Completed']

function usePlayOnceInView(ref, reduce) {
  const [started, setStarted] = useState(reduce)

  useEffect(() => {
    if (reduce || started) return undefined
    const el = ref.current
    if (!el) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setStarted(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, reduce, started])

  return reduce ? true : started
}

function CredentialsVaultVisual({ active, reduce }) {
  const [stage, setStage] = useState(reduce ? 3 : 0) // 0=init, 1=rows, 2=scan, 3=done

  useEffect(() => {
    if (!active || reduce) return undefined
    const t1 = setTimeout(() => setStage(1), 80)
    const t2 = setTimeout(() => setStage(2), 420)
    const t3 = setTimeout(() => setStage(3), 920)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [active, reduce])

  const showRows = stage >= 1
  const scanning = stage === 2
  const secured = stage >= 3

  return (
    <div
      aria-hidden="true"
      className="relative flex min-h-[212px] flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#09090B] p-4"
    >
      {/* One-time subtle lavender scanning highlight */}
      {scanning && !reduce && (
        <motion.span
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-violet-400/18 to-transparent"
          initial={{ x: '-120%' }}
          animate={{ x: '340%' }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
        />
      )}

      <ul className="relative z-10 space-y-2.5">
        {CREDENTIAL_ROWS.map((row, idx) => (
          <motion.li
            key={row.label}
            initial={false}
            animate={{
              opacity: showRows ? 1 : 0.25,
              y: showRows ? 0 : reduce ? 0 : 4,
            }}
            transition={{
              duration: reduce ? 0 : 0.25,
              delay: reduce ? 0 : idx * 0.08,
            }}
            className="flex h-[40px] items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#111113] px-3.5"
          >
            <span className="font-mono text-[12px] font-medium text-[#D4D4D8]">
              {row.label}
            </span>
            <span className="font-mono text-[13px] tracking-[0.14em] text-[#91919C]">
              {row.mask}
            </span>
          </motion.li>
        ))}
      </ul>

      {/* Two distinct security mechanisms clearly separated */}
      <div className="relative z-10 mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-3">
        <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-medium text-[#D4D4D8]">
          <Lock
            className={`h-3.5 w-3.5 transition-colors duration-250 ${
              secured || scanning ? 'text-indigo-300' : 'text-zinc-500'
            }`}
          />
          Encrypted at rest
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-medium transition-colors duration-250 ${
            secured
              ? 'border-indigo-400/35 bg-indigo-500/12 text-indigo-200'
              : 'border-white/10 bg-white/[0.03] text-zinc-500'
          }`}
        >
          <EyeOff className="h-3 w-3" />
          Masked in responses
        </span>
      </div>
    </div>
  )
}

function BackgroundWorkersVisual({ active, reduce }) {
  // 0=idle, 1=job active, 2=beam1, 3=queued, 4=beam2, 5=processing, 6=completed
  const [phase, setPhase] = useState(reduce ? 6 : 0)

  useEffect(() => {
    if (!active || reduce) return undefined
    const timers = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 420),
      setTimeout(() => setPhase(3), 780),
      setTimeout(() => setPhase(4), 1120),
      setTimeout(() => setPhase(5), 1480),
      setTimeout(() => setPhase(6), 2000),
    ]
    return () => timers.forEach(clearTimeout)
  }, [active, reduce])

  const activeStageIndex =
    phase >= 6 ? 3 : phase >= 5 ? 2 : phase >= 3 ? 1 : phase >= 1 ? 0 : -1

  return (
    <div
      aria-hidden="true"
      className="flex min-h-[212px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-4"
    >
      {/* Centered architecture diagram: horizontal sm+, vertical < sm */}
      <div className="flex flex-1 flex-col items-center justify-center gap-0 sm:flex-row sm:items-center sm:justify-between">
        {/* Node 1: Workflow Job */}
        <div
          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 transition-colors duration-250 sm:flex-1 sm:flex-col sm:gap-2 sm:py-4 sm:text-center ${
            phase >= 1
              ? 'border-violet-400/40 bg-violet-500/[0.09]'
              : 'border-white/[0.08] bg-[#111113]'
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-400/30 bg-violet-500/15 text-violet-300">
            <FileCode2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-sans text-[12px] font-semibold leading-tight text-[#FAFAFA]">
              Workflow Job
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#91919C]">
              Job created
            </p>
          </div>
        </div>

        {/* Connector 1 */}
        <div className="relative flex h-5 w-px items-center justify-center sm:h-px sm:w-7 sm:shrink-0">
          <span
            className={`h-full w-px sm:h-px sm:w-full transition-colors duration-300 ${
              phase >= 3 ? 'bg-violet-400/55' : 'bg-white/15'
            }`}
          />
          {phase === 2 && !reduce && (
            <>
              <motion.span
                className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-violet-300 shadow-[0_0_8px_rgba(167,139,250,0.9)] sm:hidden"
                initial={{ top: '0%', opacity: 0 }}
                animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.34, ease: 'linear' }}
              />
              <motion.span
                className="absolute hidden h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-violet-300 shadow-[0_0_8px_rgba(167,139,250,0.9)] sm:block"
                initial={{ left: '0%', opacity: 0 }}
                animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.34, ease: 'linear' }}
              />
            </>
          )}
        </div>

        {/* Node 2: Redis Queue */}
        <div
          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 transition-colors duration-250 sm:flex-1 sm:flex-col sm:gap-2 sm:py-4 sm:text-center ${
            phase >= 3
              ? 'border-rose-400/40 bg-rose-500/[0.08]'
              : 'border-white/[0.08] bg-[#111113]'
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-rose-400/30 bg-rose-500/12 text-rose-300">
            <Database className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="font-sans text-[12px] font-semibold leading-tight text-[#FAFAFA]">
              Redis Queue
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#91919C]">
              BullMQ
            </p>
          </div>
        </div>

        {/* Connector 2 */}
        <div className="relative flex h-5 w-px items-center justify-center sm:h-px sm:w-7 sm:shrink-0">
          <span
            className={`h-full w-px sm:h-px sm:w-full transition-colors duration-300 ${
              phase >= 5 ? 'bg-emerald-400/55' : 'bg-white/15'
            }`}
          />
          {phase === 4 && !reduce && (
            <>
              <motion.span
                className="absolute left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.9)] sm:hidden"
                initial={{ top: '0%', opacity: 0 }}
                animate={{ top: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.34, ease: 'linear' }}
              />
              <motion.span
                className="absolute hidden h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.9)] sm:block"
                initial={{ left: '0%', opacity: 0 }}
                animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.34, ease: 'linear' }}
              />
            </>
          )}
        </div>

        {/* Node 3: Worker */}
        <div
          className={`flex w-full items-center gap-3 rounded-xl border px-3 py-3 transition-colors duration-250 sm:flex-1 sm:flex-col sm:gap-2 sm:py-4 sm:text-center ${
            phase >= 5
              ? 'border-emerald-400/40 bg-emerald-500/[0.08]'
              : 'border-white/[0.08] bg-[#111113]'
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/12 text-emerald-300">
            {phase === 5 ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            ) : (
              <Cpu className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <p className="font-sans text-[12px] font-semibold leading-tight text-[#FAFAFA]">
              Worker
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[#91919C]">
              Execution
            </p>
          </div>
        </div>
      </div>

      {/* Single-active-stage lifecycle strip */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-white/[0.07] pt-3">
        {WORKER_STAGES.map((label, idx) => {
          const isCurrent = idx === activeStageIndex && activeStageIndex < 3
          const isFinalCompleted = idx === 3 && activeStageIndex === 3
          const isPast = idx < activeStageIndex

          return (
            <span
              key={label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-colors duration-200 ${
                isFinalCompleted
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
                  : isCurrent
                    ? 'border-indigo-400/45 bg-indigo-500/15 text-indigo-200'
                    : isPast
                      ? 'border-white/[0.12] bg-white/[0.05] text-[#D4D4D8]'
                      : 'border-white/[0.07] bg-white/[0.02] text-[#71717A]'
              }`}
            >
              {isCurrent && (
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-300 motion-reduce:animate-none" />
              )}
              {isFinalCompleted && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
              {label}
            </span>
          )
        })}
      </div>
    </div>
  )
}

function ValidationChecklistVisual({ active, reduce }) {
  // 0..4 items resolved, 5 = validation passed banner
  const [step, setStep] = useState(reduce ? 5 : 0)

  useEffect(() => {
    if (!active || reduce) return undefined
    const timers = VALIDATION_ITEMS.map((_, idx) =>
      setTimeout(() => setStep(idx + 1), 220 * (idx + 1)),
    )
    timers.push(setTimeout(() => setStep(5), 220 * 5 + 140))
    return () => timers.forEach(clearTimeout)
  }, [active, reduce])

  const allPassed = step >= 5

  return (
    <div
      aria-hidden="true"
      className="flex min-h-[212px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-4"
    >
      <ul className="space-y-2">
        {VALIDATION_ITEMS.map((item, idx) => {
          const done = step >= idx + 1
          const checking = !done && step === idx && active && !reduce
          return (
            <li
              key={item}
              className="flex h-[35px] items-center justify-between gap-2.5 rounded-lg border border-white/[0.07] bg-[#111113] px-3.5"
            >
              <span
                className={`truncate font-sans text-[12.5px] font-medium transition-colors ${
                  done ? 'text-[#E4E4E7]' : 'text-[#91919C]'
                }`}
              >
                {item}
              </span>
              {done ? (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              ) : checking ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-300 motion-reduce:animate-none" />
              ) : (
                <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-700" />
              )}
            </li>
          )
        })}
      </ul>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-3">
        <span className="font-mono text-[12px] text-[#91919C]">Graph check</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-sans text-[11px] font-medium transition-colors duration-200 ${
            allPassed
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-white/10 bg-white/[0.03] text-zinc-500'
          }`}
        >
          {allPassed && <Check className="h-2.5 w-2.5" strokeWidth={2.75} />}
          {allPassed ? 'Validation passed' : 'Checking'}
        </span>
      </div>
    </div>
  )
}

function PreservedHistoryVisual({ active, reduce }) {
  const [visibleCount, setVisibleCount] = useState(
    reduce ? HISTORY_RECORDS.length + 1 : 0,
  )

  useEffect(() => {
    if (!active || reduce) return undefined
    const timers = HISTORY_RECORDS.map((_, idx) =>
      setTimeout(() => setVisibleCount(idx + 1), 170 * (idx + 1)),
    )
    timers.push(setTimeout(() => setVisibleCount(HISTORY_RECORDS.length + 1), 760))
    return () => timers.forEach(clearTimeout)
  }, [active, reduce])

  const showArchive = visibleCount > HISTORY_RECORDS.length

  return (
    <div
      aria-hidden="true"
      className="flex min-h-[212px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-4"
    >
      <ul className="space-y-2.5">
        {HISTORY_RECORDS.map((record, idx) => {
          const shown = visibleCount > idx
          const isFailed = record.status === 'Failed'
          return (
            <motion.li
              key={record.id}
              initial={false}
              animate={{
                opacity: shown ? 1 : 0.2,
                y: shown ? 0 : reduce ? 0 : 4,
              }}
              transition={{ duration: reduce ? 0 : 0.24, ease: 'easeOut' }}
              className="flex h-[40px] items-center justify-between gap-3 rounded-lg border border-white/[0.07] bg-[#111113] px-3.5"
            >
              <span className="font-mono text-[12.5px] font-medium tabular-nums text-[#E4E4E7]">
                {record.id}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-sans text-[12px] font-medium ${
                  isFailed ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isFailed ? 'bg-rose-400' : 'bg-emerald-400'
                  }`}
                />
                {record.status}
              </span>
            </motion.li>
          )
        })}
      </ul>

      <motion.div
        initial={false}
        animate={{ opacity: showArchive ? 1 : 0.35 }}
        transition={{ duration: reduce ? 0 : 0.25 }}
        className="mt-3 flex items-center justify-between border-t border-white/[0.07] pt-3"
      >
        <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-medium text-[#D4D4D8]">
          <Archive className="h-3.5 w-3.5 text-indigo-300" />
          Snapshot archived
        </span>
        <span className="font-mono text-[11px] text-[#91919C]">
          Illustrative log
        </span>
      </motion.div>
    </div>
  )
}

function ArchitectureCard({ feature, index, reduce }) {
  const cardRef = useRef(null)
  const active = usePlayOnceInView(cardRef, reduce)
  const Icon = feature.icon

  const handleMouseMove = useCallback((event) => {
    const el = cardRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    el.style.setProperty('--my', `${event.clientY - rect.top}px`)
    el.style.setProperty('--spotlight-opacity', '1')
  }, [])

  const handleMouseLeave = useCallback(() => {
    const el = cardRef.current
    if (!el) return
    el.style.setProperty('--spotlight-opacity', '0')
  }, [])

  return (
    <motion.article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={reduce ? { opacity: 1 } : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: reduce ? 0 : 0.48,
        delay: reduce ? 0 : index * 0.1,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{
        '--spotlight-fill-color': 'rgba(167, 139, 250, 0.1)',
        '--spotlight-border-color': 'rgba(167, 139, 250, 0.44)',
      }}
      className="group relative flex h-full flex-col overflow-hidden rounded-[20px] border border-white/10 bg-[#111113]/90 p-6 shadow-[0_18px_48px_-22px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 hover:border-violet-400/35 sm:p-7"
    >
      {/* Subtle Border Glow & interior spotlight */}
      <span
        aria-hidden="true"
        className="hero-spotlight-fill pointer-events-none absolute inset-0 hidden rounded-[20px] sm:block"
      />
      <span
        aria-hidden="true"
        className="hero-spotlight-border pointer-events-none absolute inset-0 hidden rounded-[20px] sm:block"
      />

      <div className="relative z-10 flex flex-1 flex-col">
        {/* 1. Feature icon + 2. Heading */}
        <div className="flex items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/25 bg-indigo-500/10 text-indigo-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] transition-colors duration-200 group-hover:border-violet-400/40 group-hover:bg-indigo-500/15 group-hover:text-violet-200">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="font-display text-[20px] font-bold leading-[1.3] tracking-[-0.02em] text-[#FAFAFA] sm:text-[21px]">
            {feature.title}
          </h3>
        </div>

        {/* 3. Consistent-height technical visualization */}
        <div className="mt-5">{feature.renderVisual(active, reduce)}</div>

        {/* 4. Aligned concise feature description */}
        <p className="mt-4 font-sans text-[15px] font-normal leading-[1.62] text-[#B4B4BC]">
          {feature.description}
        </p>
      </div>
    </motion.article>
  )
}

const FEATURES = [
  {
    title: 'Encrypted Credentials',
    description:
      'Designed to encrypt API keys, bearer tokens, and email credentials at rest while masking sensitive values from workflow responses and logs.',
    icon: Lock,
    renderVisual: (active, reduce) => (
      <CredentialsVaultVisual active={active} reduce={reduce} />
    ),
  },
  {
    title: 'Background Workers',
    description:
      'Workflows run asynchronously through Redis-backed BullMQ workers, allowing scheduled jobs to execute independently of an open browser.',
    icon: Cpu,
    renderVisual: (active, reduce) => (
      <BackgroundWorkersVisual active={active} reduce={reduce} />
    ),
  },
  {
    title: 'Server-Side Validation',
    description:
      'Validate workflow graphs before execution to detect missing triggers, unreachable nodes, and invalid cyclic dependencies.',
    icon: ShieldCheck,
    renderVisual: (active, reduce) => (
      <ValidationChecklistVisual active={active} reduce={reduce} />
    ),
  },
  {
    title: 'Preserved History',
    description:
      'Execution records preserve workflow snapshots and historical outputs independently of subsequent workflow modifications.',
    icon: History,
    renderVisual: (active, reduce) => (
      <PreservedHistoryVisual active={active} reduce={reduce} />
    ),
  },
]

export default function SecuritySection() {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="security"
        className="relative scroll-mt-24 overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-24"
      >
        {/* Subtle static purple ambient depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[56%] h-[360px] w-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/[0.06] blur-[120px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Section header */}
          <motion.div
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: reduce ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto max-w-4xl text-center"
          >
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-indigo-400 sm:text-xs">
              ARCHITECTURE &amp; SECURITY
            </p>
            <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.2] tracking-[-0.035em] text-[#FAFAFA]">
              Built to run{' '}
              <span className="bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent">
                reliably in the background.
              </span>
            </h2>
            <p className="mt-3 font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC] sm:text-base">
              Deterministic execution, isolated credentials, and durable logs by
              design.
            </p>
          </motion.div>

          {/* 2x2 Bento architecture grid */}
          <div className="mt-12 grid grid-cols-1 gap-5 md:mt-14 md:grid-cols-2 lg:gap-6">
            {FEATURES.map((feature, index) => (
              <ArchitectureCard
                key={feature.title}
                feature={feature}
                index={index}
                reduce={reduce}
              />
            ))}
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
