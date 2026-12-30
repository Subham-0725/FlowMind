import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, Workflow } from 'lucide-react'
import LightRays from './LightRays'

const footerLinks = [
  { label: 'How it Works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'Nodes', href: '#nodes', id: 'nodes' },
  { label: 'Use Case', href: '#use-case', id: 'use-case' },
  { label: 'Security', href: '#security', id: 'security' },
]

const STATIC_RAYS_FALLBACK = {
  background:
    'radial-gradient(ellipse 68% 58% at 50% 0%, rgba(139, 92, 246, 0.28) 0%, rgba(99, 102, 241, 0.14) 38%, transparent 72%)',
}

export default function Footer({ isAuthenticated = false }) {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  const ctaContainerRef = useRef(null)
  const [shouldMountRays, setShouldMountRays] = useState(false)

  // Lazy-mount LightRays only when CTA approaches the viewport
  useEffect(() => {
    if (reduce) return undefined
    const el = ctaContainerRef.current
    if (!el) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldMountRays(true)
          observer.disconnect()
        }
      },
      { rootMargin: '220px 0px' },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [reduce])

  const handleAnchorClick = useCallback(
    (event, link) => {
      const target = document.getElementById(link.id)
      if (!target) return
      event.preventDefault()
      target.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'start',
      })
      window.history.replaceState(null, '', link.href)
    },
    [reduce],
  )

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: reduce ? 'auto' : 'smooth',
    })
  }, [reduce])

  const currentYear = new Date().getFullYear()

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]'

  return (
    <MotionConfig reducedMotion="user">
      <footer className="bg-[#09090B] pt-8">
        {/* Closing CTA band */}
        <div className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 sm:pb-16 lg:px-8">
          <motion.div
            ref={ctaContainerRef}
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              duration: reduce ? 0 : 0.7,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="relative overflow-hidden rounded-[26px] border border-white/[0.12] bg-[#0C0C0F] px-6 py-14 text-center shadow-[0_28px_80px_-24px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(196,181,253,0.14)] sm:px-10 sm:py-16 lg:px-12 lg:py-20"
          >
            {/* Layer 2: Official React Bits Light Rays (with static fallback) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={reduce || !shouldMountRays ? STATIC_RAYS_FALLBACK : undefined}
            >
              {!reduce && shouldMountRays && (
                <LightRays
                  raysOrigin="top-center"
                  raysColor="#A78BFA"
                  raysSpeed={0.45}
                  lightSpread={1.15}
                  rayLength={1.45}
                  fadeDistance={1.1}
                  intensity={0.72}
                  glow={0.45}
                  haze={0.25}
                  distortion={0.04}
                  followMouse={false}
                  cursorShadow={false}
                  clickPulse={false}
                  pulsating={false}
                  maxDevicePixelRatio={1.5}
                  opacity={0.88}
                />
              )}
            </div>

            {/* Layer 3: Subtle static Dot Pattern texture */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.18]"
              style={{
                backgroundImage:
                  'radial-gradient(circle, rgba(196, 181, 253, 0.55) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
                maskImage:
                  'radial-gradient(ellipse 72% 72% at 50% 42%, black 20%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 72% 72% at 50% 42%, black 20%, transparent 100%)',
              }}
            />

            {/* Layer 4: Subtle contrast-preserving overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0C0C0F]/10 via-[#0C0C0F]/25 to-[#0C0C0F]/82"
            />

            {/* Subtle top-edge lavender hairline */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1/4 top-0 h-px bg-gradient-to-r from-transparent via-violet-300/45 to-transparent"
            />

            {/* Layer 5: CTA Content */}
            <div className="relative z-10 mx-auto max-w-3xl">
              <motion.h2
                initial={
                  reduce
                    ? { opacity: 1 }
                    : { opacity: 0, y: 12, filter: 'blur(4px)' }
                }
                whileInView={
                  reduce
                    ? { opacity: 1 }
                    : { opacity: 1, y: 0, filter: 'blur(0px)' }
                }
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduce ? 0 : 0.6,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="font-display text-[clamp(2rem,4.4vw,3.35rem)] font-extrabold leading-[1.12] tracking-[-0.04em] text-[#FAFAFA]"
              >
                Build once.{' '}
                <span className="bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent">
                  Let FlowMind run.
                </span>
              </motion.h2>

              <motion.p
                initial={reduce ? { opacity: 1 } : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduce ? 0 : 0.5,
                  delay: reduce ? 0 : 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mx-auto mt-4 max-w-xl text-balance font-sans text-[15.5px] font-normal leading-[1.65] text-[#B4B4BC] sm:text-[17px]"
              >
                Create visual workflows, automate repetitive tasks, and monitor
                every execution from one dashboard.
              </motion.p>

              <motion.div
                initial={reduce ? { opacity: 1 } : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: reduce ? 0 : 0.5,
                  delay: reduce ? 0 : 0.24,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="mt-8 flex justify-center"
              >
                {/* Reuses existing FlowMind Glossy Shimmer Button */}
                <Link
                  to={isAuthenticated ? '/dashboard' : '/sign-up'}
                  className={`group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full border border-violet-300/40 bg-gradient-to-b from-indigo-500 via-indigo-500 to-violet-600 px-7 py-3 font-sans text-[15px] font-bold tracking-[-0.01em] text-[#FAFAFA] shadow-[0_0_19px_rgba(99,102,241,0.3),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[filter,transform,box-shadow] duration-200 ease-out hover:brightness-110 hover:shadow-[0_0_26px_rgba(129,140,248,0.42),inset_0_1px_0_rgba(255,255,255,0.34)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 ${focusRing}`}
                >
                  <span
                    aria-hidden="true"
                    className="nav-cta-shimmer-ring pointer-events-none absolute -inset-px overflow-hidden rounded-full motion-reduce:hidden"
                  >
                    <span
                      className="nav-cta-shimmer-beam"
                      style={{ animationDuration: '6.5s', animationDelay: '-2s' }}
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
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Minimal 3-part Footer navigation */}
        <div className="border-t border-white/[0.08]">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
              {/* Left: Brand */}
              <Link
                to="/"
                onClick={scrollToTop}
                className={`group flex items-center gap-2.5 rounded-full pr-1 text-[#FAFAFA] ${focusRing}`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 shadow-[0_0_12px_rgba(99,102,241,0.2)] transition-shadow duration-200 group-hover:border-violet-300/50 group-hover:shadow-[0_0_18px_rgba(129,140,248,0.38)]">
                  <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="font-display text-sm font-bold tracking-[-0.02em]">
                  FlowMind
                </span>
              </Link>

              {/* Center: Section links */}
              <nav
                aria-label="Footer navigation"
                className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
              >
                {footerLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleAnchorClick(e, link)}
                    className={`group relative rounded-sm py-1 font-sans text-sm font-medium text-[#B4B4BC] transition-colors duration-200 hover:text-[#FAFAFA] ${focusRing}`}
                  >
                    <span>{link.label}</span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 left-0 right-0 h-px origin-left scale-x-0 bg-indigo-400 transition-transform duration-200 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
                    />
                  </a>
                ))}
              </nav>

              {/* Right: Auth links */}
              <div className="flex items-center gap-5 font-sans text-sm">
                <Link
                  to={isAuthenticated ? '/dashboard' : '/sign-in'}
                  className={`group relative rounded-sm py-1 font-medium text-[#B4B4BC] transition-colors duration-200 hover:text-[#FAFAFA] ${focusRing}`}
                >
                  <span>Login</span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 right-0 h-px origin-left scale-x-0 bg-indigo-400 transition-transform duration-200 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
                  />
                </Link>
                <Link
                  to={isAuthenticated ? '/dashboard' : '/sign-up'}
                  className={`group relative rounded-sm py-1 font-semibold text-[#E4E4E7] transition-colors duration-200 hover:text-[#FAFAFA] ${focusRing}`}
                >
                  <span>Register</span>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-0 right-0 h-px origin-left scale-x-0 bg-indigo-400 transition-transform duration-200 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
                  />
                </Link>
              </div>
            </div>

            {/* Bottom copyright bar */}
            <div className="mt-7 border-t border-white/[0.06] pt-5 text-center sm:flex sm:items-center sm:justify-between sm:text-left">
              <p className="font-sans text-xs text-[#91919C]">
                © {currentYear} FlowMind. All rights reserved.
              </p>
              <p className="mt-1 font-sans text-xs text-[#91919C] sm:mt-0">
                Visual workflow automation platform.
              </p>
            </div>
          </div>
        </div>
      </footer>
    </MotionConfig>
  )
}
