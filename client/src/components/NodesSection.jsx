import { useCallback, useRef, useState } from 'react'
import { MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  Clock,
  Filter,
  GitBranch,
  Globe,
  Mail,
  Repeat,
} from 'lucide-react'
import {
  ConditionDemo,
  DataTransformDemo,
  EmailActionDemo,
  ForEachDemo,
  HttpRequestDemo,
  TriggerDemo,
} from './NodeDemos'

const HEADING_WHITE = ['Six', 'focused']
const HEADING_GRADIENT = ['building', 'blocks.']

const NODES = [
  {
    id: 'trigger',
    title: 'Trigger',
    description:
      'Start workflows manually or automatically using schedules and intervals.',
    tag: 'schedule',
    icon: Clock,
    accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/25',
    hoverBorder: 'hover:border-indigo-400/40',
    spotlightFill: 'rgba(129, 140, 248, 0.13)',
    spotlightBorder: 'rgba(129, 140, 248, 0.5)',
    hoverAutoPlay: true,
    renderDemo: (token, reduce) => <TriggerDemo runToken={token} reduce={reduce} />,
  },
  {
    id: 'http',
    title: 'HTTP Request',
    description:
      'Fetch and send data through REST APIs using configured credentials and headers.',
    tag: 'GET · POST',
    icon: Globe,
    accent: 'text-sky-400 bg-sky-500/10 border-sky-500/25',
    hoverBorder: 'hover:border-sky-400/40',
    spotlightFill: 'rgba(56, 189, 248, 0.12)',
    spotlightBorder: 'rgba(56, 189, 248, 0.5)',
    hoverAutoPlay: true,
    renderDemo: (token, reduce) => <HttpRequestDemo runToken={token} reduce={reduce} />,
  },
  {
    id: 'condition',
    title: 'Condition',
    description:
      'Branch workflow execution according to explicit comparison rules.',
    tag: 'if / else',
    icon: GitBranch,
    accent: 'text-violet-400 bg-violet-500/10 border-violet-500/25',
    hoverBorder: 'hover:border-violet-400/40',
    spotlightFill: 'rgba(167, 139, 250, 0.13)',
    spotlightBorder: 'rgba(167, 139, 250, 0.5)',
    hoverAutoPlay: false,
    renderDemo: (_token, reduce) => <ConditionDemo reduce={reduce} />,
  },
  {
    id: 'transform',
    title: 'Data Transform',
    description:
      'Filter, extract, map, and restructure data before passing it to the next node.',
    tag: 'filter · map',
    icon: Filter,
    accent: 'text-amber-400 bg-amber-500/10 border-amber-500/25',
    hoverBorder: 'hover:border-amber-400/40',
    spotlightFill: 'rgba(234, 179, 8, 0.11)',
    spotlightBorder: 'rgba(234, 179, 8, 0.48)',
    hoverAutoPlay: false,
    renderDemo: (_token, reduce) => <DataTransformDemo reduce={reduce} />,
  },
  {
    id: 'loop',
    title: 'For Each',
    description:
      'Process each array item and execute the configured actions for every record.',
    tag: 'array loop',
    icon: Repeat,
    accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
    hoverBorder: 'hover:border-cyan-400/40',
    spotlightFill: 'rgba(34, 211, 238, 0.12)',
    spotlightBorder: 'rgba(34, 211, 238, 0.5)',
    hoverAutoPlay: true,
    renderDemo: (token, reduce) => <ForEachDemo runToken={token} reduce={reduce} />,
  },
  {
    id: 'email',
    title: 'Email Action',
    description:
      'Send personalized emails using dynamic variables from previous workflow outputs.',
    tag: '{{variables}}',
    icon: Mail,
    accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
    hoverBorder: 'hover:border-emerald-400/40',
    spotlightFill: 'rgba(52, 211, 153, 0.12)',
    spotlightBorder: 'rgba(52, 211, 153, 0.5)',
    hoverAutoPlay: true,
    renderDemo: (token, reduce) => <EmailActionDemo runToken={token} reduce={reduce} />,
  },
]

export default function NodesSection() {
  const prefersReducedMotion = useReducedMotion()
  const reduce = Boolean(prefersReducedMotion)

  const cardRefs = useRef({})
  const hoverPlayedRef = useRef({})
  const [runTokens, setRunTokens] = useState({})

  const handleCardMouseMove = useCallback((id, event) => {
    const el = cardRefs.current[id]
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    el.style.setProperty('--my', `${event.clientY - rect.top}px`)
    el.style.setProperty('--spotlight-opacity', '1')
  }, [])

  const handleCardMouseLeave = useCallback((id) => {
    const el = cardRefs.current[id]
    if (!el) return
    el.style.setProperty('--spotlight-opacity', '0')
  }, [])

  const handleCardMouseEnter = useCallback(
    (node) => {
      if (!node.hoverAutoPlay || reduce) return
      // Trigger once on deliberate hover; subsequent replays use the card button
      if (hoverPlayedRef.current[node.id]) return
      hoverPlayedRef.current[node.id] = true
      setRunTokens((prev) => ({ ...prev, [node.id]: (prev[node.id] || 0) + 1 }))
    },
    [reduce],
  )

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
            delay: index * 0.048,
            ease: [0.22, 1, 0.36, 1],
          },
        }

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="nodes"
        className="relative scroll-mt-24 overflow-hidden border-t border-white/[0.06] bg-[#09090B] py-20 sm:py-24"
      >
        {/* Subtle static indigo radial depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/[0.06] blur-[120px]"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mx-auto max-w-2xl text-center">
            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: reduce ? 0 : 0.3 }}
              className="font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-indigo-400 sm:text-xs"
            >
              CORE NODES
            </motion.p>

            <h2 className="mt-3 font-display text-[clamp(2rem,3.6vw,2.75rem)] font-bold leading-[1.2] tracking-[-0.035em] text-[#FAFAFA]">
              {HEADING_WHITE.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={wordInitial}
                  whileInView={wordVisible(idx)}
                  viewport={{ once: true, amount: 0.25 }}
                  className="mr-[0.26em] inline-block"
                >
                  {word}
                </motion.span>
              ))}
              {HEADING_GRADIENT.map((word, idx) => (
                <motion.span
                  key={word}
                  initial={wordInitial}
                  whileInView={wordVisible(HEADING_WHITE.length + idx)}
                  viewport={{ once: true, amount: 0.25 }}
                  className="mr-[0.26em] inline-block bg-gradient-to-r from-[#E0D7FF] via-[#A78BFA] to-[#818CF8] bg-clip-text text-transparent last:mr-0"
                >
                  {word}
                </motion.span>
              ))}
            </h2>

            <motion.p
              initial={reduce ? { opacity: 1 } : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: reduce ? 0 : 0.4,
                delay: reduce ? 0 : 0.18,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="mt-3 font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC] sm:text-base"
            >
              Everything needed to fetch data, transform it, branch on rules,
              and notify people.
            </motion.p>
          </div>

          {/* 3x2 Interactive Node Library Grid */}
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3">
            {NODES.map((node, index) => {
              const Icon = node.icon
              return (
                <motion.article
                  key={node.id}
                  ref={(el) => {
                    cardRefs.current[node.id] = el
                  }}
                  onMouseEnter={() => handleCardMouseEnter(node)}
                  onMouseMove={(e) => handleCardMouseMove(node.id, e)}
                  onMouseLeave={() => handleCardMouseLeave(node.id)}
                  initial={reduce ? { opacity: 1 } : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{
                    duration: reduce ? 0 : 0.46,
                    delay: reduce ? 0 : (index % 3) * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{
                    '--spotlight-fill-color': node.spotlightFill,
                    '--spotlight-border-color': node.spotlightBorder,
                  }}
                  className={`relative flex h-full flex-col justify-between overflow-hidden rounded-[18px] border border-white/10 bg-[#111113]/90 p-5 shadow-[0_16px_44px_-20px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors duration-200 sm:p-6 ${node.hoverBorder}`}
                >
                  {/* Node-specific Border Glow & interior spotlight */}
                  <span
                    aria-hidden="true"
                    className="hero-spotlight-fill pointer-events-none absolute inset-0 hidden rounded-[18px] sm:block"
                  />
                  <span
                    aria-hidden="true"
                    className="hero-spotlight-border pointer-events-none absolute inset-0 hidden rounded-[18px] sm:block"
                  />

                  <div className="relative z-10 flex flex-1 flex-col">
                    {/* 1. Node icon and technical label */}
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border ${node.accent}`}
                      >
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </span>
                      <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] tabular-nums text-zinc-300">
                        {node.tag}
                      </span>
                    </div>

                    {/* 2. Node title */}
                    <h3 className="mt-4 font-display text-[19px] font-bold leading-[1.35] tracking-[-0.015em] text-[#FAFAFA]">
                      {node.title}
                    </h3>

                    {/* 3. Compact interactive demonstration */}
                    <div className="mt-3">
                      {node.renderDemo(runTokens[node.id] || 0, reduce)}
                    </div>

                    {/* 4. Supporting description */}
                    <p className="mt-3.5 font-sans text-[15px] font-normal leading-[1.65] text-[#B4B4BC]">
                      {node.description}
                    </p>
                  </div>
                </motion.article>
              )
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
