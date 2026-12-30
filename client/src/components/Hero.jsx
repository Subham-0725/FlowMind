import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight } from 'lucide-react'
import SoftAurora from './SoftAurora'
import HeroWorkflowDemo from './HeroWorkflowDemo'

const HEADLINE_LINE_1 = ['Automate', 'repetitive', 'tasks']
const HEADLINE_LINE_2 = ['without', 'writing', 'complex', 'code.']

export default function Hero({ isAuthenticated = false }) {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  const handleSeeHowItWorks = useCallback(
    (event) => {
      const target = document.getElementById('how-it-works')
      if (!target) return
      event.preventDefault()
      target.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'start',
      })
      window.history.replaceState(null, '', '#how-it-works')
    },
    [reduce],
  )

  const wordInitial = reduce
    ? { opacity: 1 }
    : { opacity: 0, y: 14, filter: 'blur(7px)' }

  const wordAnimate = (index) =>
    reduce
      ? { opacity: 1 }
      : {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: {
            duration: 0.44,
            delay: 0.1 + index * 0.048,
            ease: [0.22, 1, 0.36, 1],
          },
        }

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative overflow-hidden bg-[#09090B] pt-8 pb-14 sm:pt-10 sm:pb-16">
        {/* Layer 2: Genuine React Bits Soft Aurora (WebGL2 3D Perlin noise waves) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <SoftAurora
            color1="#6366F1"
            color2="#8B5CF6"
            speed={0.65}
            scale={1.5}
            brightness={0.65}
            noiseFrequency={2.5}
            noiseAmplitude={1.1}
            bandHeight={0.48}
            bandSpread={1.15}
            octaveDecay={0.1}
            layerOffset={0.35}
            colorSpeed={0.8}
            spectrum={0.35}
            tilt={-6}
            enableMouseInteraction={false}
            clickPulse={false}
            intro={!reduce}
            opacity={0.92}
          />
        </div>

        {/* Layer 3: Subtle bottom seam fade into obsidian #09090B */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#09090B] to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Centered Hero copy */}
          <div className="mx-auto max-w-[1200px] text-center">
            {/* Top Badge — Animated Shiny Text (informational, non-interactive) */}
            <motion.div
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduce ? 0 : 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-white/12 bg-[#09090B]/55 px-3.5 py-1 font-sans text-xs font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-sm"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-indigo-400"
              />
              <span className="hero-shiny-text">Visual Workflow Automation</span>
            </motion.div>

            {/* Headline — Single semantic H1 with word-by-word Blur Text reveal */}
            <h1 className="font-display text-[clamp(2.1rem,4.6vw,4rem)] font-extrabold leading-[1.1] tracking-[-0.045em] text-[#FAFAFA]">
              <span className="block">
                {HEADLINE_LINE_1.map((word, index) => (
                  <motion.span
                    key={word}
                    initial={wordInitial}
                    animate={wordAnimate(index)}
                    className="mr-[0.26em] inline-block last:mr-0"
                  >
                    {word}
                  </motion.span>
                ))}
              </span>
              <span className="block">
                {HEADLINE_LINE_2.map((word, index) => (
                  <motion.span
                    key={word}
                    initial={wordInitial}
                    animate={wordAnimate(HEADLINE_LINE_1.length + index)}
                    className="mr-[0.26em] inline-block bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent last:mr-0"
                  >
                    {word}
                  </motion.span>
                ))}
              </span>
            </h1>

            {/* Description */}
            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 11 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduce ? 0 : 0.4,
                delay: reduce ? 0 : 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mx-auto mt-3.5 max-w-xl text-balance font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC] sm:text-base"
            >
              Build visual workflows with scheduled triggers, REST API calls,
              data filtering, branching, and email actions—monitored from one
              dashboard.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: reduce ? 0 : 0.42,
                delay: reduce ? 0 : 0.44,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              {/* Primary CTA — Glossy Shimmer Button */}
              <Link
                to={isAuthenticated ? '/dashboard' : '/sign-up'}
                className="group relative inline-flex w-full items-center justify-center gap-2 overflow-hidden rounded-full border border-violet-300/40 bg-gradient-to-b from-indigo-500 via-indigo-500 to-violet-600 px-6 py-2.5 font-sans text-[15px] font-bold tracking-[-0.01em] text-[#FAFAFA] shadow-[0_0_24px_rgba(99,102,241,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[filter,transform,box-shadow] duration-200 ease-out hover:brightness-110 hover:shadow-[0_0_30px_rgba(129,140,248,0.48),inset_0_1px_0_rgba(255,255,255,0.34)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] motion-reduce:transition-none motion-reduce:active:scale-100 sm:w-auto"
              >
                <span
                  aria-hidden="true"
                  className="nav-cta-shimmer-ring pointer-events-none absolute -inset-px overflow-hidden rounded-full opacity-75 motion-reduce:hidden"
                >
                  <span
                    className="nav-cta-shimmer-beam"
                    style={{ animationDuration: '7.5s', animationDelay: '-3.5s' }}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
                />
                <span className="relative z-10">Get Started</span>
                <ArrowRight
                  className="relative z-10 h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-[3.5px] motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
                  aria-hidden="true"
                />
              </Link>

              {/* Secondary CTA — Uiverse-inspired minimal hover */}
              <a
                href="#how-it-works"
                onClick={handleSeeHowItWorks}
                className="group inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-[#09090B]/55 px-6 py-2.5 font-sans text-[15px] font-bold tracking-[-0.01em] text-[#E4E4E7] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm transition-[border-color,background-color,color,transform] duration-200 ease-out hover:border-indigo-300/45 hover:bg-white/[0.1] hover:text-[#FAFAFA] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] motion-reduce:transition-none motion-reduce:active:scale-100 sm:w-auto"
              >
                <span>See How It Works</span>
                <ArrowDown
                  className="h-3.5 w-3.5 text-zinc-300 transition-[transform,color] duration-200 ease-out group-hover:translate-y-[3px] group-hover:text-indigo-300 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
                  aria-hidden="true"
                />
              </a>
            </motion.div>
          </div>

          {/* Interactive Frontend-Only Workflow Execution Demo */}
          <HeroWorkflowDemo prefersReducedMotion={reduce} />
        </div>
      </section>
    </MotionConfig>
  )
}
