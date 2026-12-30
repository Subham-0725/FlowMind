import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from 'framer-motion'
import { ArrowRight, Workflow } from 'lucide-react'

const navLinks = [
  { label: 'How it Works', href: '#how-it-works', id: 'how-it-works' },
  { label: 'Nodes', href: '#nodes', id: 'nodes' },
  { label: 'Use Case', href: '#use-case', id: 'use-case' },
  { label: 'Security', href: '#security', id: 'security' },
]

const SCROLL_THRESHOLD = 60

function PrimaryCta({ to, label, onClick, className = '', focusRing }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={`group relative inline-flex items-center justify-center gap-1.5 overflow-hidden rounded-full border border-violet-300/35 bg-gradient-to-b from-indigo-500 via-indigo-500 to-violet-600 px-4 py-1.5 font-sans text-[14px] font-bold tracking-[-0.01em] text-[#FAFAFA] shadow-[0_0_18px_rgba(99,102,241,0.32),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[filter,transform,box-shadow] duration-200 ease-out hover:brightness-110 hover:shadow-[0_0_24px_rgba(129,140,248,0.44),inset_0_1px_0_rgba(255,255,255,0.36)] active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 ${focusRing} ${className}`}
    >
      {/* Subtle 5.5s soft-lavender perimeter shimmer */}
      <span
        aria-hidden="true"
        className="nav-cta-shimmer-ring pointer-events-none absolute -inset-px overflow-hidden rounded-full motion-reduce:hidden"
      >
        <span className="nav-cta-shimmer-beam" />
      </span>

      {/* Top inner specular gloss */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/45 to-transparent"
      />

      <span className="relative z-10">{label}</span>
      <ArrowRight
        className="relative z-10 h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-[3.5px] motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
        aria-hidden="true"
      />
    </Link>
  )
}

function HamburgerIcon({ open }) {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-4 w-4 flex-col items-center justify-center"
    >
      <span
        className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-all duration-200 ease-out motion-reduce:transition-none ${
          open ? 'rotate-45 translate-y-0' : '-translate-y-[5px]'
        }`}
      />
      <span
        className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-all duration-200 ease-out motion-reduce:transition-none ${
          open ? 'scale-x-0 opacity-0' : 'scale-x-100 opacity-100'
        }`}
      />
      <span
        className={`absolute h-[1.5px] w-4 rounded-full bg-current transition-all duration-200 ease-out motion-reduce:transition-none ${
          open ? '-rotate-45 translate-y-0' : 'translate-y-[5px]'
        }`}
      />
    </span>
  )
}

export default function Navbar({ isAuthenticated = false }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [hoveredHref, setHoveredHref] = useState(null)
  const [activeHref, setActiveHref] = useState(null)
  const [isScrolled, setIsScrolled] = useState(
    () => typeof window !== 'undefined' && window.scrollY >= SCROLL_THRESHOLD,
  )

  const headerRef = useRef(null)
  const toggleBtnRef = useRef(null)
  const scrollLockRef = useRef(null)
  const scrollRafRef = useRef(null)

  const prefersReducedMotion = useReducedMotion()
  const { scrollY } = useScroll()

  useMotionValueEvent(scrollY, 'change', (latest) => {
    const nextScrolled = latest >= SCROLL_THRESHOLD
    setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled))
  })

  // Deterministic scroll-spy using viewport reference line directly below the navbar
  useEffect(() => {
    const sections = navLinks
      .map((link) => document.getElementById(link.id))
      .filter(Boolean)

    if (sections.length === 0) return undefined

    const evaluateActiveSection = () => {
      scrollRafRef.current = null
      if (scrollLockRef.current) return

      const navHeight = headerRef.current?.getBoundingClientRect().height || 72
      const referenceLine = navHeight + 120
      const firstTop = sections[0].getBoundingClientRect().top

      // Clear active pill when user is above the first section (in the Hero)
      if (firstTop > referenceLine + 40) {
        setActiveHref((prev) => (prev === null ? prev : null))
        return
      }

      // Clear active pill when user scrolls past the last section into the closing CTA / footer
      const lastBottom = sections[sections.length - 1].getBoundingClientRect().bottom
      if (lastBottom < referenceLine) {
        setActiveHref((prev) => (prev === null ? prev : null))
        return
      }

      // Choose the section currently straddling the reference line,
      // or the last section whose top has passed it.
      let matchedId = sections[0].id
      for (const section of sections) {
        const rect = section.getBoundingClientRect()
        if (rect.top <= referenceLine && rect.bottom > referenceLine) {
          matchedId = section.id
          break
        }
        if (rect.top <= referenceLine) {
          matchedId = section.id
        }
      }

      const nextHref = `#${matchedId}`
      setActiveHref((prev) => (prev === nextHref ? prev : nextHref))
    }

    const scheduleEvaluate = () => {
      if (scrollRafRef.current !== null) return
      scrollRafRef.current = window.requestAnimationFrame(evaluateActiveSection)
    }

    window.addEventListener('scroll', scheduleEvaluate, { passive: true })
    window.addEventListener('resize', scheduleEvaluate, { passive: true })
    scheduleEvaluate()

    return () => {
      window.removeEventListener('scroll', scheduleEvaluate)
      window.removeEventListener('resize', scheduleEvaluate)
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current)
        scrollRafRef.current = null
      }
      if (scrollLockRef.current) {
        clearTimeout(scrollLockRef.current)
        scrollLockRef.current = null
      }
    }
  }, [])

  // Keyboard (Escape) & outside-click handling for mobile menu
  useEffect(() => {
    if (!mobileMenuOpen) return

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false)
        toggleBtnRef.current?.focus()
      }
    }

    const handlePointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMobileMenuOpen(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
    }
  }, [mobileMenuOpen])

  const closeMenu = useCallback(() => setMobileMenuOpen(false), [])

  const handleAnchorClick = useCallback(
    (event, link) => {
      const target = document.getElementById(link.id)
      if (!target) return

      event.preventDefault()
      closeMenu()
      setActiveHref(link.href)

      // Briefly pause scroll-spy while smooth-scrolling past intermediate sections
      if (scrollLockRef.current) clearTimeout(scrollLockRef.current)
      scrollLockRef.current = setTimeout(() => {
        scrollLockRef.current = null
      }, prefersReducedMotion ? 50 : 650)

      target.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      window.history.replaceState(null, '', link.href)
    },
    [closeMenu, prefersReducedMotion],
  )

  const scrollToTop = useCallback(() => {
    closeMenu()
    setActiveHref(null)
    if (scrollLockRef.current) {
      clearTimeout(scrollLockRef.current)
      scrollLockRef.current = null
    }
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    })
  }, [closeMenu, prefersReducedMotion])

  const capsuleTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }

  const pillTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }

  const drawerTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }

  const entranceInitial = prefersReducedMotion
    ? { opacity: 1 }
    : { opacity: 0, y: -8, filter: 'blur(4px)' }

  const entranceAnimate = (delay) =>
    prefersReducedMotion
      ? { opacity: 1 }
      : {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          transition: { duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] },
        }

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B]'

  return (
    <MotionConfig reducedMotion="user">
      <header
        ref={headerRef}
        className={`sticky top-0 z-50 w-full transition-[padding,background-color,border-color] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isScrolled
            ? 'border-b border-transparent bg-transparent px-3 pt-3 sm:px-6'
            : 'border-b border-white/[0.06] bg-[#09090B]/60 px-3 pt-0 backdrop-blur-md sm:px-6'
        }`}
      >
        <motion.div
          layout={false}
          initial={false}
          animate={{
            maxWidth: isScrolled ? 1024 : 1280,
            borderRadius: isScrolled ? 9999 : 0,
            backgroundColor: isScrolled
              ? 'rgba(9, 9, 11, 0.78)'
              : 'rgba(9, 9, 11, 0)',
            borderColor: isScrolled
              ? 'rgba(255, 255, 255, 0.12)'
              : 'rgba(255, 255, 255, 0)',
            boxShadow: isScrolled
              ? '0 16px 40px -14px rgba(0, 0, 0, 0.8), inset 0 1px 0 rgba(255, 255, 255, 0.12)'
              : '0 0 0 0 rgba(0, 0, 0, 0), inset 0 0 0 rgba(255, 255, 255, 0)',
          }}
          transition={capsuleTransition}
          className={`relative mx-auto w-full border ${
            isScrolled ? 'backdrop-blur-[14px]' : ''
          }`}
        >
          {/* Ambient top-edge hairline glow when scrolled */}
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ opacity: isScrolled ? 1 : 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.3 }}
            className="pointer-events-none absolute -top-px left-1/2 h-px w-2/3 -translate-x-1/2 bg-gradient-to-r from-transparent via-violet-300/45 to-transparent"
          />

          <nav
            aria-label="Primary navigation"
            className={`mx-auto flex items-center justify-between transition-[height,padding] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isScrolled ? 'h-14 px-3 sm:px-5' : 'h-16 px-1 sm:px-4'
            }`}
          >
            {/* Left: Brand with Glare Hover on logo icon */}
            <motion.div
              initial={entranceInitial}
              animate={entranceAnimate(0)}
              className="shrink-0"
            >
              <Link
                to="/"
                onClick={scrollToTop}
                className={`group flex items-center gap-2.5 rounded-full pr-1.5 text-[#FAFAFA] ${focusRing}`}
              >
                <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 shadow-[0_0_14px_rgba(99,102,241,0.25),inset_0_1px_0_rgba(255,255,255,0.14)] transition-[border-color,box-shadow,background-color] duration-200 group-hover:border-violet-300/55 group-hover:bg-indigo-500/20 group-hover:text-violet-200 group-hover:shadow-[0_0_20px_rgba(129,140,248,0.42),inset_0_1px_0_rgba(255,255,255,0.22)]">
                  {/* Diagonal glare-hover sweep */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-3/4 -translate-x-[150%] -skew-x-[25deg] bg-gradient-to-r from-transparent via-violet-200/45 to-transparent transition-transform duration-500 ease-out group-hover:translate-x-[220%] motion-reduce:hidden"
                  />
                  <Workflow className="relative z-10 h-4 w-4" aria-hidden="true" />
                </span>
                <span className="font-display text-[15px] font-bold tracking-[-0.025em] text-[#FAFAFA] sm:text-base">
                  FlowMind
                </span>
              </Link>
            </motion.div>

            {/* Center: Pill Nav Track with Scroll-Spy Active Pill + Hover Pill */}
            <motion.ul
              initial={entranceInitial}
              animate={entranceAnimate(0.07)}
              onMouseLeave={() => setHoveredHref(null)}
              className="relative hidden items-center gap-0.5 rounded-full border border-white/[0.08] bg-[#151518]/80 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] md:flex"
            >
              {navLinks.map((link) => {
                const isActive = activeHref === link.href
                const isHovered = hoveredHref === link.href
                const isHighlighted = isActive || isHovered

                return (
                  <li key={link.href} className="relative">
                    <a
                      href={link.href}
                      onClick={(e) => handleAnchorClick(e, link)}
                      onMouseEnter={() => setHoveredHref(link.href)}
                      onFocus={() => setHoveredHref(link.href)}
                      onBlur={() => setHoveredHref(null)}
                      aria-current={isActive ? 'location' : undefined}
                      className={`relative z-10 inline-flex items-center whitespace-nowrap rounded-full px-3.5 py-1.5 font-sans text-sm font-semibold transition-colors duration-200 ${
                        isHighlighted
                          ? 'text-[#FAFAFA]'
                          : 'text-[#B4B4BC] hover:text-[#FAFAFA]'
                      } ${focusRing}`}
                    >
                      {/* Persistent scroll-spy active pill */}
                      {isActive && (
                        <motion.span
                          layoutId="nav-active-pill"
                          transition={pillTransition}
                          aria-hidden="true"
                          className="absolute inset-0 -z-10 rounded-full border border-indigo-400/28 bg-indigo-500/[0.18] shadow-[inset_0_1px_0_rgba(196,181,253,0.18)]"
                        />
                      )}

                      {/* Smooth hover pill when hovering an inactive item */}
                      <AnimatePresence>
                        {isHovered && !isActive && (
                          <motion.span
                            layoutId="nav-hover-pill"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{
                              layout: pillTransition,
                              opacity: { duration: prefersReducedMotion ? 0 : 0.16 },
                            }}
                            aria-hidden="true"
                            className="absolute inset-0 -z-20 rounded-full bg-white/[0.08]"
                          />
                        )}
                      </AnimatePresence>

                      {link.label}
                    </a>
                  </li>
                )
              })}
            </motion.ul>

            {/* Right: Auth Actions (Desktop) */}
            <motion.div
              initial={entranceInitial}
              animate={entranceAnimate(0.14)}
              className="hidden shrink-0 items-center gap-3 md:flex"
            >
              {isAuthenticated ? (
                <PrimaryCta
                  to="/dashboard"
                  label="Dashboard"
                  focusRing={focusRing}
                />
              ) : (
                <>
                  <Link
                    to="/sign-in"
                    className={`group relative inline-flex items-center rounded-sm px-2.5 py-1.5 font-sans text-sm font-semibold text-[#B4B4BC] transition-colors duration-200 hover:text-[#FAFAFA] focus-visible:text-[#FAFAFA] ${focusRing}`}
                  >
                    <span>Login</span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-1 left-2.5 right-2.5 h-px origin-left scale-x-0 bg-indigo-400 transition-transform duration-200 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
                    />
                  </Link>
                  <PrimaryCta
                    to="/sign-up"
                    label="Get Started"
                    focusRing={focusRing}
                  />
                </>
              )}
            </motion.div>

            {/* Mobile Animated Hamburger Toggle */}
            <motion.button
              ref={toggleBtnRef}
              initial={entranceInitial}
              animate={entranceAnimate(0.14)}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#151518]/80 text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 hover:border-white/20 hover:bg-zinc-800/80 hover:text-[#FAFAFA] md:hidden ${focusRing}`}
            >
              <HamburgerIcon open={mobileMenuOpen} />
            </motion.button>
          </nav>
        </motion.div>

        {/* Mobile Glass Dropdown Panel */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav-menu"
              key="mobile-nav-drawer"
              initial={{
                opacity: 0,
                y: prefersReducedMotion ? 0 : -10,
                scale: prefersReducedMotion ? 1 : 0.98,
              }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{
                opacity: 0,
                y: prefersReducedMotion ? 0 : -6,
                scale: prefersReducedMotion ? 1 : 0.98,
              }}
              transition={drawerTransition}
              className="mx-auto mt-2.5 w-full max-w-5xl rounded-2xl border border-white/10 bg-[#09090B]/90 p-3 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-[14px] md:hidden"
            >
              <ul className="flex flex-col gap-1">
                {navLinks.map((link, index) => {
                  const isActive = activeHref === link.href
                  return (
                    <motion.li
                      key={link.href}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 1 }
                          : { opacity: 0, x: -6 }
                      }
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.18,
                        delay: prefersReducedMotion ? 0 : 0.04 * index,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <a
                        href={link.href}
                        onClick={(e) => handleAnchorClick(e, link)}
                        aria-current={isActive ? 'location' : undefined}
                        className={`flex min-h-[44px] items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
                          isActive
                            ? 'border border-indigo-400/25 bg-indigo-500/[0.14] text-[#FAFAFA]'
                            : 'border border-transparent text-[#A1A1AA] hover:bg-white/[0.06] hover:text-[#FAFAFA]'
                        } ${focusRing}`}
                      >
                        <span>{link.label}</span>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-indigo-400"
                          />
                        )}
                      </a>
                    </motion.li>
                  )
                })}
              </ul>

              <div className="mt-3 flex flex-col gap-2 border-t border-white/[0.08] pt-3">
                {isAuthenticated ? (
                  <PrimaryCta
                    to="/dashboard"
                    label="Dashboard"
                    onClick={closeMenu}
                    className="min-h-[44px] w-full py-2.5"
                    focusRing={focusRing}
                  />
                ) : (
                  <>
                    <Link
                      to="/sign-in"
                      onClick={closeMenu}
                      className={`inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-white/10 bg-[#151518]/80 px-4 py-2.5 text-center text-sm font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-[#FAFAFA] ${focusRing}`}
                    >
                      Login
                    </Link>
                    <PrimaryCta
                      to="/sign-up"
                      label="Get Started"
                      onClick={closeMenu}
                      className="min-h-[44px] w-full py-2.5"
                      focusRing={focusRing}
                    />
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </MotionConfig>
  )
}
