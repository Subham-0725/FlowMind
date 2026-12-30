import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Check,
  Clock,
  Globe,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Server,
} from 'lucide-react'

const RECORDS = [
  { id: 1, value: 65, match: true },
  { id: 2, value: 88, match: false },
  { id: 3, value: 71, match: true },
  { id: 4, value: 92, match: false },
  { id: 5, value: 60, match: true },
  { id: 6, value: 82, match: false },
]

function MiniActionButton({ onClick, label, icon: Icon, active = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex min-h-[26px] items-center gap-1 rounded-full border px-2.5 py-1 font-sans text-[11px] font-semibold leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 ${
        active
          ? 'border-white/25 bg-white/[0.14] text-white'
          : 'border-white/12 bg-white/[0.05] text-zinc-200 hover:border-white/25 hover:bg-white/[0.1] hover:text-white'
      }`}
    >
      {Icon && <Icon className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </button>
  )
}

function useRunOnToken(runToken, run) {
  useEffect(() => {
    if (runToken <= 0) return undefined
    const id = setTimeout(run, 0)
    return () => clearTimeout(id)
  }, [runToken, run])
}

export function TriggerDemo({ runToken, reduce }) {
  const [phase, setPhase] = useState(reduce ? 'done' : 'idle') // idle | ticking | done
  const timerRef = useRef(null)

  const run = useCallback(() => {
    if (reduce) {
      setPhase('done')
      return
    }
    if (timerRef.current) clearTimeout(timerRef.current)
    setPhase('ticking')
    timerRef.current = setTimeout(() => {
      setPhase('done')
    }, 680)
  }, [reduce])

  useRunOnToken(runToken, run)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const isTicking = phase === 'ticking'
  const isDone = phase === 'done'

  return (
    <div className="flex min-h-[156px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
          Scheduled execution
        </span>
        <MiniActionButton
          onClick={run}
          label={isDone ? 'Replay' : 'Preview'}
          icon={isDone ? RotateCcw : Play}
        />
      </div>

      <div className="my-2 flex items-center gap-3 rounded-lg border border-indigo-500/20 bg-indigo-500/[0.05] px-3 py-2.5">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
            isTicking
              ? 'border-indigo-300/60 bg-indigo-500/25 text-indigo-200 shadow-[0_0_16px_rgba(129,140,248,0.4)]'
              : isDone
                ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-300'
                : 'border-white/10 bg-zinc-900 text-zinc-400'
          }`}
        >
          <motion.span
            animate={
              isTicking && !reduce ? { rotate: [0, 270] } : { rotate: 0 }
            }
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center justify-center"
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
          </motion.span>
        </span>

        <div className="min-w-0">
          <p className="font-mono text-[14px] font-semibold tabular-nums text-[#FAFAFA]">
            09:00 AM
          </p>
          <p className="font-sans text-xs text-[#B4B4BC]">Every day</p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] pt-2">
        <span className="font-mono text-[10px] text-zinc-500">Status</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] transition-colors ${
            isDone
              ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200'
              : isTicking
                ? 'border-indigo-300/40 bg-indigo-500/20 text-indigo-100'
                : 'border-white/10 bg-white/[0.03] text-zinc-400'
          }`}
        >
          {isDone && <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />}
          {isDone ? 'Triggered' : isTicking ? 'Firing…' : 'Ready'}
        </span>
      </div>
    </div>
  )
}

export function HttpRequestDemo({ runToken, reduce }) {
  const [phase, setPhase] = useState(reduce ? 'done' : 'idle') // idle | req | proc | res | done
  const timersRef = useRef([])

  const clearTimers = () => {
    for (const t of timersRef.current) clearTimeout(t)
    timersRef.current = []
  }

  const run = useCallback(() => {
    clearTimers()
    if (reduce) {
      setPhase('done')
      return
    }
    setPhase('req')
    timersRef.current.push(
      setTimeout(() => setPhase('proc'), 480),
      setTimeout(() => setPhase('res'), 880),
      setTimeout(() => setPhase('done'), 1360),
    )
  }, [reduce])

  useRunOnToken(runToken, run)

  useEffect(() => clearTimers, [])

  const isDone = phase === 'done'
  const showCount = isDone ? 100 : phase === 'res' ? 64 : 0

  return (
    <div className="flex min-h-[156px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-sky-300">
          <span className="rounded border border-sky-500/30 bg-sky-500/10 px-1 py-px text-[9px] font-medium">
            GET
          </span>
          <span className="text-zinc-300">/api/students</span>
        </span>
        <MiniActionButton
          onClick={run}
          label={isDone ? 'Replay' : 'Preview'}
          icon={isDone ? RotateCcw : Play}
        />
      </div>

      {/* Bidirectional FlowMind <-> API Server */}
      <div className="my-2 flex items-center justify-between gap-2 px-1">
        <div className="flex flex-col items-center gap-1">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              phase === 'req' || isDone
                ? 'border-sky-400/45 bg-sky-500/15 text-sky-300'
                : 'border-white/10 bg-zinc-900 text-zinc-400'
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="font-mono text-[10px] text-zinc-400">FlowMind</span>
        </div>

        <div className="relative flex flex-1 flex-col gap-1.5">
          {/* Request line (left → right) */}
          <div className="relative h-px w-full bg-white/12">
            {phase === 'req' && !reduce && (
              <motion.span
                className="absolute -top-[2.5px] h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                initial={{ left: '0%', opacity: 0 }}
                animate={{ left: '100%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.45, ease: 'linear' }}
              />
            )}
          </div>
          {/* Response line (right → left) */}
          <div className="relative h-px w-full bg-white/12">
            {phase === 'res' && !reduce && (
              <motion.span
                className="absolute -top-[2.5px] h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.9)]"
                initial={{ left: '100%', opacity: 0 }}
                animate={{ left: '0%', opacity: [0, 1, 1, 0] }}
                transition={{ duration: 0.45, ease: 'linear' }}
              />
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-1">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              phase === 'proc'
                ? 'border-sky-300/60 bg-sky-500/20 text-sky-200'
                : 'border-white/10 bg-zinc-900 text-zinc-400'
            }`}
          >
            {phase === 'proc' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </span>
          <span className="font-mono text-[10px] text-zinc-400">API</span>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 font-mono text-[10px] tabular-nums">
        <span
          className={`rounded-full border px-2 py-0.5 ${
            isDone
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : phase === 'idle'
                ? 'border-white/10 bg-white/[0.03] text-zinc-400'
                : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
          }`}
        >
          {isDone ? '200 OK' : phase === 'idle' ? 'Ready' : 'Requesting…'}
        </span>
        <span className="text-zinc-400">
          {showCount > 0 ? `${showCount} records received` : '0 records'}
        </span>
      </div>
    </div>
  )
}

export function ConditionDemo({ reduce }) {
  const [selected, setSelected] = useState(65)
  const isTrue = selected < 75

  return (
    <div className="flex min-h-[156px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-zinc-400">
          Attendance &lt; 75%?
        </span>
        <div
          role="group"
          aria-label="Example attendance value"
          className="inline-flex items-center gap-1"
        >
          <MiniActionButton
            onClick={() => setSelected(65)}
            label="65%"
            active={selected === 65}
          />
          <MiniActionButton
            onClick={() => setSelected(85)}
            label="85%"
            active={selected === 85}
          />
        </div>
      </div>

      {/* Two mutually exclusive branches */}
      <div className="my-2 grid grid-cols-2 gap-2">
        <div
          className={`relative rounded-lg border px-2.5 py-2 transition-all duration-250 ${
            isTrue
              ? 'border-emerald-500/45 bg-emerald-500/[0.1] opacity-100'
              : 'border-white/[0.08] bg-zinc-900/50 opacity-65'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
              True
            </span>
            {isTrue && (
              <motion.span
                key={`true-${selected}`}
                initial={reduce ? { scale: 1 } : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22 }}
                className="h-1.5 w-1.5 rounded-full bg-emerald-400"
              />
            )}
          </div>
          <p className="mt-1 font-sans text-xs font-medium text-[#E4E4E7]">Send notice</p>
        </div>

        <div
          className={`relative rounded-lg border px-2.5 py-2 transition-all duration-250 ${
            !isTrue
              ? 'border-violet-400/45 bg-violet-500/[0.12] opacity-100'
              : 'border-white/[0.08] bg-zinc-900/50 opacity-65'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
              False
            </span>
            {!isTrue && (
              <motion.span
                key={`false-${selected}`}
                initial={reduce ? { scale: 1 } : { scale: 0.4, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.22 }}
                className="h-1.5 w-1.5 rounded-full bg-violet-400"
              />
            )}
          </div>
          <p className="mt-1 font-sans text-xs font-medium text-[#E4E4E7]">Skip notice</p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 font-mono text-[10px] tabular-nums">
        <span className="text-zinc-500">Input: {selected}%</span>
        <span className={isTrue ? 'text-emerald-300' : 'text-violet-300'}>
          {isTrue ? 'True branch active' : 'False branch active'}
        </span>
      </div>
    </div>
  )
}

export function DataTransformDemo({ reduce }) {
  const [filtered, setFiltered] = useState(false)
  const count = filtered ? 3 : 6

  return (
    <div className="flex min-h-[156px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-amber-300/90">
          attendance &lt; 75%
        </span>
        <div className="inline-flex items-center gap-1">
          <MiniActionButton
            onClick={() => setFiltered(true)}
            label="Filter"
            active={filtered}
          />
          <MiniActionButton
            onClick={() => setFiltered(false)}
            label="Reset"
          />
        </div>
      </div>

      {/* 6 records in fixed 3x2 grid — zero layout shift */}
      <div className="my-2 grid grid-cols-3 gap-1.5">
        {RECORDS.map((rec) => {
          const dimmed = filtered && !rec.match
          const highlighted = filtered && rec.match
          return (
            <motion.span
              key={rec.id}
              animate={{
                opacity: dimmed ? 0.22 : 1,
                scale: highlighted && !reduce ? 1.02 : 1,
              }}
              transition={{ duration: reduce ? 0 : 0.22 }}
              className={`inline-flex items-center justify-center rounded-md border py-1.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                highlighted
                  ? 'border-amber-400/45 bg-amber-500/15 text-amber-200'
                  : 'border-white/[0.08] bg-zinc-900/70 text-zinc-300'
              }`}
            >
              {rec.value}%
            </motion.span>
          )
        })}
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 font-mono text-[10px] tabular-nums">
        <span className="text-zinc-500">
          {filtered ? 'Filtered output' : 'Incoming records'}
        </span>
        <span className={filtered ? 'text-amber-300' : 'text-zinc-300'}>
          {count} records
        </span>
      </div>
    </div>
  )
}

export function ForEachDemo({ runToken, reduce }) {
  const [completedCount, setCompletedCount] = useState(reduce ? 5 : 0)
  const [runningIdx, setRunningIdx] = useState(-1)
  const timersRef = useRef([])

  const clearTimers = () => {
    for (const t of timersRef.current) clearTimeout(t)
    timersRef.current = []
  }

  const run = useCallback(() => {
    clearTimers()
    if (reduce) {
      setRunningIdx(-1)
      setCompletedCount(5)
      return
    }
    setCompletedCount(0)
    setRunningIdx(0)
    for (let i = 0; i < 5; i += 1) {
      timersRef.current.push(
        setTimeout(() => {
          setRunningIdx(i)
        }, i * 320),
        setTimeout(() => {
          setCompletedCount(i + 1)
          if (i === 4) setRunningIdx(-1)
        }, i * 320 + 250),
      )
    }
  }, [reduce])

  useRunOnToken(runToken, run)

  useEffect(() => clearTimers, [])

  const isDone = completedCount === 5

  return (
    <div className="flex min-h-[156px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
          Array batch
        </span>
        <MiniActionButton
          onClick={run}
          label={isDone ? 'Replay' : 'Preview'}
          icon={isDone ? RotateCcw : Play}
        />
      </div>

      {/* 5 sequential items */}
      <div className="my-2 grid grid-cols-5 gap-1.5">
        {[0, 1, 2, 3, 4].map((idx) => {
          const done = idx < completedCount
          const active = idx === runningIdx && !done
          return (
            <div
              key={idx}
              className={`flex flex-col items-center justify-center gap-1 rounded-md border py-2 font-mono text-[10px] tabular-nums transition-colors ${
                done
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : active
                    ? 'border-cyan-400/55 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/[0.08] bg-zinc-900/60 text-zinc-500'
              }`}
            >
              {done ? (
                <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
              ) : active ? (
                <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <span>#{idx + 1}</span>
              )}
            </div>
          )
        })}
      </div>

      {/* Progress bar synced to completedCount */}
      <div className="border-t border-white/[0.06] pt-2">
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            className={`h-full rounded-full ${isDone ? 'bg-emerald-400' : 'bg-cyan-400'}`}
            initial={false}
            animate={{ width: `${(completedCount / 5) * 100}%` }}
            transition={{ duration: reduce ? 0 : 0.22, ease: 'easeOut' }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] tabular-nums">
          <span className="text-zinc-500">
            {runningIdx >= 0 ? `Running #${runningIdx + 1}` : isDone ? 'Completed' : 'Pending'}
          </span>
          <span className={isDone ? 'text-emerald-300' : 'text-cyan-300'}>
            {completedCount}/5 processed
          </span>
        </div>
      </div>
    </div>
  )
}

export function EmailActionDemo({ runToken, reduce }) {
  const [phase, setPhase] = useState(reduce ? 'sent' : 'template') // template | resolve | sent
  const timersRef = useRef([])

  const clearTimers = () => {
    for (const t of timersRef.current) clearTimeout(t)
    timersRef.current = []
  }

  const run = useCallback(() => {
    clearTimers()
    if (reduce) {
      setPhase('sent')
      return
    }
    setPhase('template')
    timersRef.current.push(
      setTimeout(() => setPhase('resolve'), 420),
      setTimeout(() => setPhase('sent'), 1050),
    )
  }, [reduce])

  useRunOnToken(runToken, run)

  useEffect(() => clearTimers, [])

  const resolved = phase === 'resolve' || phase === 'sent'
  const isSent = phase === 'sent'

  return (
    <div className="flex min-h-[156px] flex-col justify-between rounded-xl border border-white/[0.08] bg-[#09090B] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-[10px] text-zinc-400">
          Subject: Attendance Notice
        </span>
        <MiniActionButton
          onClick={run}
          label={isSent ? 'Replay' : 'Preview'}
          icon={isSent ? RotateCcw : Play}
        />
      </div>

      <div className="my-2 rounded-lg border border-white/[0.07] bg-[#111113] px-2.5 py-2 font-sans text-[12px] leading-relaxed text-[#E4E4E7]">
        <p>
          Hello{' '}
          <span
            className={`rounded px-1 py-px font-mono text-[10px] transition-colors ${
              resolved
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-white/[0.06] text-zinc-300'
            }`}
          >
            {resolved ? 'Alex' : '{{student.name}}'}
          </span>
          ,
        </p>
        <p className="mt-1">
          Your attendance is currently{' '}
          <span
            className={`rounded px-1 py-px font-mono text-[10px] tabular-nums transition-colors ${
              resolved
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-white/[0.06] text-zinc-300'
            }`}
          >
            {resolved ? '65%' : '{{student.attendance}}%'}
          </span>
          .
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] pt-2 font-mono text-[10px]">
        <span className="text-zinc-400">
          {resolved ? 'Resolved template' : 'Dynamic placeholders'}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 transition-colors ${
            isSent
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-white/10 bg-white/[0.03] text-zinc-400'
          }`}
        >
          {isSent ? (
            <>
              <Check className="h-2.5 w-2.5" strokeWidth={2.5} aria-hidden="true" />
              Sent
            </>
          ) : (
            <>
              <motion.span
                animate={
                  phase === 'resolve' && !reduce
                    ? { x: [0, 3, 0], y: [0, -2, 0] }
                    : { x: 0, y: 0 }
                }
                transition={{ duration: 0.45 }}
                className="inline-flex"
              >
                <Send className="h-2.5 w-2.5" aria-hidden="true" />
              </motion.span>
              Draft
            </>
          )}
        </span>
      </div>
    </div>
  )
}
