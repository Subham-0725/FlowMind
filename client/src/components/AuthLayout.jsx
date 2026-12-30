import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Workflow } from 'lucide-react'
import AuthWorkflowIllustration from './AuthWorkflowIllustration'

function useIsDesktopLg() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 1024px)').matches
      : false,
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (event) => setIsDesktop(event.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return isDesktop
}

export default function AuthLayout({ children }) {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)
  const isDesktop = useIsDesktopLg()

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{ colorScheme: 'dark' }}
        className="landing-typography flowmind-auth flex min-h-[100dvh] w-full flex-col bg-[#09090B] text-[#FAFAFA] lg:flex-row"
      >
        {/* Left Branding Panel (Desktop lg+ only) */}
        <aside className="relative hidden overflow-hidden border-r border-white/[0.08] bg-[#0B0B0F] lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16">
          {/* Soft purple radial atmospheric gradient */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: [
                'radial-gradient(ellipse 75% 55% at 25% 15%, rgba(99, 102, 241, 0.2) 0%, transparent 65%)',
                'radial-gradient(ellipse 65% 50% at 75% 75%, rgba(139, 92, 246, 0.14) 0%, transparent 70%)',
              ].join(', '),
            }}
          />

          {/* Subtle masked Dot Pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-[0.22]"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(196, 181, 253, 0.45) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
              maskImage:
                'radial-gradient(ellipse 80% 75% at 45% 48%, black 25%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 80% 75% at 45% 48%, black 25%, transparent 100%)',
            }}
          />

          {/* Top-left FlowMind logo */}
          <div className="relative z-10">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-full pr-2 text-[#FAFAFA] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0F]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 shadow-[0_0_16px_rgba(99,102,241,0.25),inset_0_1px_0_rgba(255,255,255,0.14)]">
                <Workflow className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold tracking-[-0.025em]">
                FlowMind
              </span>
            </Link>
          </div>

          {/* Main branding content + compact animated workflow illustration */}
          <motion.div
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: reduce ? 0 : 0.55,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative z-10 my-auto py-10"
          >
            <h1 className="font-display text-[clamp(2.5rem,3.6vw,3.35rem)] font-extrabold leading-[1.1] tracking-[-0.04em] text-[#FAFAFA]">
              <span className="block">Build once.</span>
              <span className="block bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent">
                Let FlowMind run.
              </span>
            </h1>

            <p className="mt-4 max-w-md font-sans text-[15.5px] font-normal leading-[1.65] text-[#B4B4BC]">
              Automate repetitive tasks with visual workflows that work in the
              background.
            </p>

            {/* Only mount animated illustration on desktop lg+ */}
            {isDesktop && <AuthWorkflowIllustration />}
          </motion.div>
        </aside>

        {/* Right Authentication Panel */}
        <div className="flex min-h-[100dvh] flex-1 flex-col bg-[#09090B]">
          {/* Top utility bar: mobile logo + Back to Home */}
          <div className="flex items-center justify-between px-5 py-5 sm:px-8 lg:justify-end">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 rounded-full pr-1 text-[#FAFAFA] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] lg:hidden"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 shadow-[0_0_14px_rgba(99,102,241,0.22),inset_0_1px_0_rgba(255,255,255,0.14)]">
                <Workflow className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="font-display text-base font-bold tracking-[-0.025em]">
                FlowMind
              </span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-sm font-sans text-[13px] font-medium text-[#91919C] transition-colors hover:text-[#FAFAFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>

          {/* Centered Clerk form container */}
          <motion.main
            initial={reduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduce ? 0 : 0.4, ease: 'easeOut' }}
            className="flex flex-1 items-center justify-center px-4 pb-12 pt-4 sm:px-8"
          >
            <div className="w-full max-w-[440px]">{children}</div>
          </motion.main>
        </div>
      </div>
    </MotionConfig>
  )
}
