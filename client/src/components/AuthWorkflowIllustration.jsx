import { useEffect, useState } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { Check, Clock, GitBranch, Globe, Mail } from 'lucide-react'

const NODES = [
  {
    id: 'schedule',
    title: 'Schedule Trigger',
    detail: 'Daily · 09:00 AM',
    icon: Clock,
    iconBox: 'border-indigo-400/35 bg-indigo-500/15 text-indigo-300',
    activeBorder: 'border-indigo-400/50 bg-indigo-500/[0.08]',
    beamColor: 'from-indigo-400 to-sky-400',
  },
  {
    id: 'fetch',
    title: 'Fetch Data',
    detail: 'GET /api/students',
    icon: Globe,
    iconBox: 'border-sky-400/35 bg-sky-500/15 text-sky-300',
    activeBorder: 'border-sky-400/50 bg-sky-500/[0.08]',
    beamColor: 'from-sky-400 to-violet-400',
  },
  {
    id: 'rules',
    title: 'Evaluate Rules',
    detail: 'attendance < 75%',
    icon: GitBranch,
    iconBox: 'border-violet-400/35 bg-violet-500/15 text-violet-300',
    activeBorder: 'border-violet-400/50 bg-violet-500/[0.08]',
    beamColor: 'from-violet-400 to-emerald-400',
  },
  {
    id: 'notify',
    title: 'Send Notification',
    detail: 'Email action queued',
    icon: Mail,
    iconBox: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
    activeBorder: 'border-emerald-400/50 bg-emerald-500/[0.08]',
    beamColor: 'from-emerald-400 to-emerald-400',
  },
]

export default function AuthWorkflowIllustration() {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  // completedCount: 0..4, activeIndex: -1 | 0..3
  const [state, setState] = useState(() =>
    reduce
      ? { activeIndex: -1, completedCount: 4 }
      : { activeIndex: 0, completedCount: 0 },
  )

  useEffect(() => {
    if (reduce) return undefined

    const timers = []
    const stepDuration = 720

    NODES.forEach((_, idx) => {
      if (idx > 0) {
        timers.push(
          setTimeout(() => {
            setState({ activeIndex: idx, completedCount: idx })
          }, idx * stepDuration),
        )
      }
      timers.push(
        setTimeout(() => {
          setState({
            activeIndex: idx < NODES.length - 1 ? idx + 1 : -1,
            completedCount: idx + 1,
          })
        }, idx * stepDuration + 560),
      )
    })

    return () => timers.forEach(clearTimeout)
  }, [reduce])

  return (
    <MotionConfig reducedMotion="user">
      <div
        aria-hidden="true"
        className="relative mt-9 w-full max-w-[440px]"
      >
        {/* Localized ambient glow behind illustration */}
        <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-indigo-600/[0.12] blur-2xl" />

        <div className="relative rounded-2xl border border-white/[0.09] bg-[#0D0D11]/85 p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-sm">
          <ol className="flex flex-col">
            {NODES.map((node, idx) => {
              const Icon = node.icon
              const isLast = idx === NODES.length - 1
              const done = idx < state.completedCount
              const active = idx === state.activeIndex

              return (
                <li key={node.id} className="relative flex flex-col items-stretch">
                  <motion.div
                    initial={reduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduce ? 0 : 0.35,
                      delay: reduce ? 0 : idx * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className={`relative flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all duration-250 ${
                      active
                        ? node.activeBorder
                        : done
                          ? 'border-white/[0.11] bg-[#131318]'
                          : 'border-white/[0.07] bg-[#111115]/70'
                    }`}
                  >
                    <div className="relative h-8 w-8 shrink-0">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-opacity ${
                          node.iconBox
                        } ${!active && !done ? 'opacity-65' : 'opacity-100'}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {done && (
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#0D0D11] bg-emerald-950 text-emerald-400">
                          <Check className="h-2 w-2" strokeWidth={3.25} />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans text-[13px] font-semibold text-[#FAFAFA]">
                        {node.title}
                      </p>
                      <p className="truncate font-mono text-[11px] text-[#91919C]">
                        {node.detail}
                      </p>
                    </div>
                  </motion.div>

                  {/* Vertical connector beam */}
                  {!isLast && (
                    <div className="relative ml-[29px] flex h-4 w-px overflow-hidden bg-white/[0.1]">
                      <motion.span
                        initial={false}
                        animate={{ scaleY: done ? 1 : 0 }}
                        transition={{
                          duration: reduce ? 0 : 0.28,
                          ease: 'easeOut',
                        }}
                        className={`absolute inset-0 origin-top w-px bg-gradient-to-b ${node.beamColor}`}
                      />
                    </div>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      </div>
    </MotionConfig>
  )
}
