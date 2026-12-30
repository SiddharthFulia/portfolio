// TopicShell — page layout every /algorithms/:slug uses: the topic list beside
// the page (a drawer on phones), the heading with the topic's cost, and the
// way on to the next topic. The topic page itself comes in as children.
//
//   <TopicShell slug="arrays" title="Arrays">
//     <VisualiserSection>
//       <VizPanel>…</VizPanel>
//       <ControlsPanel>…</ControlsPanel>
//     </VisualiserSection>
//     <ExplanationBlock>…</ExplanationBlock>
//     <ComplexityTable … />
//     <RealWorldCard>…</RealWorldCard>
//   </TopicShell>

import { Link, NavLink } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MenuOutlined, CloseOutlined, ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { TOPICS, TOPICS_BY_SLUG, CATEGORIES } from './topics'
import { Button } from '../ui'
import { Arrive } from '../redesign/motion'
import GrowthCurve from './GrowthCurve'
import '../../styles/bench.css'
import '../../styles/topics.css'
import { followText } from '../effects/follow-text'
import ForTopic from '../../algorithms/ui/ForTopic'

function SidebarLinks({ slug, onNavigate }) {
  return (
    <nav className="space-y-7" aria-label="Algorithm topics">
      {CATEGORIES.map((cat) => (
        <div key={cat}>
          <p className="mb-2 px-3 text-base font-semibold text-ink-1">{cat}</p>
          <ul>
            {TOPICS.filter(t => t.category === cat).map((t) => (
              <li key={t.slug}>
                <NavLink
                  to={`/algorithms/${t.slug}`}
                  onClick={onNavigate}
                  className={`flex items-center rounded-xl px-3 py-2 text-sm leading-snug transition-colors max-lg:min-h-[44px] max-lg:text-base ${
                    t.slug === slug ? 'mo-vt-topic bg-accent/15 font-medium text-accent' : 'text-ink-2 hover:bg-ink-1/[0.05] hover:text-ink-1'
                  }`}
                >
                  {t.title}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

// The way on: the neighbour's name, large enough to want to follow.
function Neighbour({ topic, back = false }) {
  return (
    <Link
      to={`/algorithms/${topic.slug}`}
      data-mo-side={back ? 'left' : 'right'}
      className={`group flex items-center gap-5 rounded-3xl bg-surface-1 p-6 shadow-[inset_0_0_0_1px_var(--line)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--accent)] sm:p-8 ${back ? '' : 'flex-row-reverse text-right'}`}
    >
      <span aria-hidden className={`grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink-1/[0.07] transition-[transform,background-color,color] duration-300 group-hover:bg-accent group-hover:text-accent-ink ${back ? 'group-hover:-translate-x-1' : 'group-hover:translate-x-1'}`}>
        {back ? <ArrowLeftOutlined /> : <ArrowRightOutlined />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm text-ink-2">{back ? 'Before this' : 'Next'}</span>
        <span className="mt-1 block text-h3 font-semibold text-ink-1">{topic.title}</span>
      </span>
    </Link>
  )
}

export default function TopicShell({ slug, title, intro, complexityChip, children }) {
  const topic = slug ? TOPICS_BY_SLUG[slug] : null
  const displayTitle = title || topic?.title || 'Algorithm'
  const displayIntro = intro || topic?.summary
  const cost = complexityChip || topic?.complexity
  const cut = displayTitle.lastIndexOf(' ') + 1

  const [drawerOpen, setDrawerOpen] = useState(false)
  const opener = useRef(null) // gets the focus back when the list closes
  const reduce = useReducedMotion()

  useEffect(() => {
    if (!drawerOpen) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setDrawerOpen(false) }
    window.addEventListener('keydown', onKey)
    const button = opener.current
    return () => { window.removeEventListener('keydown', onKey); button?.focus({ preventScroll: true }) }
  }, [drawerOpen])

  const at = TOPICS.findIndex(t => t.slug === slug)
  const { prev, next } = useMemo(() => ({ prev: at > 0 ? TOPICS[at - 1] : null, next: at >= 0 ? TOPICS[at + 1] : null }), [at])

  return (
    <div className="bench page-top min-h-screen overflow-x-clip bg-bg pb-24 text-ink-1">
      <div className="mx-auto max-w-[88rem] px-4 sm:px-6">
        <div className="flex items-start gap-10">

          <aside data-lenis-prevent className="sticky top-24 hidden max-h-[calc(100vh-7rem)] w-60 shrink-0 self-start overflow-y-auto pb-8 pr-2 lg:block">
            <Link to="/algorithms" className="mb-5 inline-flex min-h-[44px] items-center gap-2 px-3 text-sm font-medium text-ink-2 transition-colors hover:text-accent">
              <ArrowLeftOutlined /> All topics
            </Link>
            <SidebarLinks slug={slug} />
          </aside>

          <div className="min-w-0 flex-1">
            <div className="mb-6 flex items-center justify-between lg:hidden">
              <Link to="/algorithms" className="inline-flex min-h-[44px] items-center gap-2 pr-3 text-base font-medium text-ink-2 hover:text-accent">
                <ArrowLeftOutlined /> All topics
              </Link>
              <Button className="!min-h-[44px]" icon={<MenuOutlined />} onClick={(e) => { opener.current = e.currentTarget; setDrawerOpen(true) }} aria-label="Open topic list" aria-expanded={drawerOpen}>
                {at >= 0 ? `Topic ${at + 1} of ${TOPICS.length}` : 'Topics'}
              </Button>
            </div>

            <header className="mb-10 grid grid-cols-1 items-end gap-x-12 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(240px,320px)]">
              <div>
                <h1 ref={followText} className="text-title xl:text-h1">
                  <span className="mo-vt-title">{displayTitle.slice(0, cut)}<span className="serif-accent text-grad">{displayTitle.slice(cut)}</span></span>
                </h1>
                {displayIntro && <p className="mt-5 max-w-[56ch] text-body text-ink-2">{displayIntro}</p>}
              </div>
              {cost && <GrowthCurve cost={cost} />}
            </header>

            {children && (
              <Arrive><div>{children}</div></Arrive>
            )}
            {topic && <ForTopic slug={slug} />}

            {(prev || next) && (
              <nav className="mt-20 grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Neighbouring topics">
                {prev ? <Neighbour topic={prev} back /> : <span className="hidden sm:block" />}
                {next && <Neighbour topic={next} />}
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* Drawn on <body>: inside the page it would sit under the fixed navbar,
          which covers its close button. */}
      {createPortal(
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              key="algo-drawer-bg"
              className="fixed inset-0 z-[60] bg-black/60 lg:hidden"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDrawerOpen(false)}
            />
          )}
          {drawerOpen && (
            <motion.aside
              key="algo-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="All topics"
              data-lenis-prevent
              className="fixed inset-y-0 left-0 z-[61] w-80 max-w-[88vw] overflow-y-auto bg-bg pb-10 text-ink-1 shadow-2xl lg:hidden"
              initial={reduce ? false : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%', transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            >
              <div className="sticky top-0 z-10 flex items-center justify-between bg-bg p-4 pl-7">
                <p className="text-h3 font-semibold">All topics</p>
                <Button variant="bare" autoFocus onClick={() => setDrawerOpen(false)} className="grid h-11 w-11 place-items-center rounded-full bg-ink-1/[0.07] hover:bg-ink-1/[0.12]" aria-label="Close topic list">
                  <CloseOutlined />
                </Button>
              </div>
              <div className="px-4">
                <SidebarLinks slug={slug} onNavigate={() => setDrawerOpen(false)} />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>,
        document.body)}
    </div>
  )
}
