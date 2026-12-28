// TopicShell — page layout every /algorithms/:slug uses.
//
// Two authoring styles supported (mix freely):
//
//   1. CHILDREN mode (the common one) — the caller drops
//      <VisualiserSection>, <ExplanationBlock>, <PseudocodeBlock>,
//      <ComplexityTable>, <RealWorldCard>, etc. as children in the order
//      they want them to appear. TopicShell paints the hero, sidebar,
//      chip bar, and prev/next nav around them.
//
//      <TopicShell slug="arrays" title="Arrays">
//        <ExplanationBlock>…</ExplanationBlock>
//        <VisualiserSection>
//          <VizPanel>…</VizPanel>
//          <ControlsPanel>…</ControlsPanel>
//        </VisualiserSection>
//        <PseudocodeBlock … />
//        <ComplexityTable … />
//        <RealWorldCard>…</RealWorldCard>
//      </TopicShell>
//
//   2. SLOTTED mode — pass named props (`visual`, `controls`,
//      `explanation`, `pseudocode`, `complexity`, `realWorld`,
//      `furtherReading`). Kept for the placeholder shells and any
//      caller that prefers explicit slots. The children region still
//      renders after the slots.
//
// Design rules — bold gradient title, luxe-glass panels, dark + light
// mode inherit from `#0a0a0e` bg. Mobile: sidebar collapses to a
// horizontal chip bar + a hamburger drawer.

import { Link, NavLink } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { MenuOutlined, CloseOutlined, ArrowLeftOutlined } from '@ant-design/icons'
import { TOPICS, TOPICS_BY_SLUG, CATEGORIES } from './topics'

function SidebarLinks({ slug, onNavigate }) {
  return (
    <nav className="space-y-6" aria-label="Algorithm topics">
      {CATEGORIES.map((cat) => {
        const items = TOPICS.filter(t => t.category === cat)
        return (
          <div key={cat}>
            <div className="flex items-center justify-between mb-2 px-2">
              <p className="text-[10px] uppercase tracking-[0.22em] font-bold text-accent">
                {cat}
              </p>
              <span className="text-[9.5px] font-mono font-bold text-accent bg-accent/10 border border-accent/25 rounded-full px-1.5 py-[1px]">
                {items.length}
              </span>
            </div>
            <ul className="space-y-0.5">
              {items.map((t) => {
                const isActive = t.slug === slug
                return (
                  <li key={t.slug}>
                    <NavLink
                      to={`/algorithms/${t.slug}`}
                      onClick={onNavigate}
                      className={({ isActive: navActive }) =>
                        `flex max-lg:min-h-[44px] items-center gap-2 pl-3 pr-2 py-1.5 rounded-md text-[12.5px] transition-colors border-l-2 ${
                          navActive || isActive
                            ? 'bg-accent/15 text-accent border-accent'
                            : 'text-ink-2 hover:text-ink-1 hover:bg-ink-1/[0.03] border-transparent'
                        }`
                      }
                    >
                      <span aria-hidden className={`w-1 h-1 rounded-full shrink-0 ${
                        isActive ? 'bg-accent' : 'bg-line-strong'
                      }`} />
                      <span className="truncate">{t.title}</span>
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

function TopicChipBar({ slug }) {
  return (
    <nav className="lg:hidden -mx-4 px-4 pb-3 overflow-x-auto" aria-label="Topics">
      <div className="flex gap-1.5 min-w-max">
        {TOPICS.map((t) => (
          <Link
            key={t.slug}
            to={`/algorithms/${t.slug}`}
            className={`inline-flex min-h-[44px] items-center text-[11px] font-semibold px-3 rounded-full whitespace-nowrap border transition-colors ${
              t.slug === slug
                ? 'bg-accent text-accent-ink border-transparent'
                : 'bg-surface-1 border-line text-ink-2 hover:text-ink-1 hover:border-line-strong'
            }`}
          >
            {t.title}
          </Link>
        ))}
      </div>
    </nav>
  )
}

export default function TopicShell({
  slug,
  title,
  category,
  eyebrow,
  intro,
  complexityChip,
  // Slotted mode
  visual,
  controls,
  explanation,
  pseudocode,
  complexity,
  realWorld,
  furtherReading = [],
  // Children mode (preferred)
  children,
}) {
  const topic = slug ? TOPICS_BY_SLUG[slug] : null
  const displayTitle = title || topic?.title || 'Algorithm'
  const displayCategory = category || topic?.category
  const displayEyebrow = eyebrow || (topic?.tags?.includes('DP') ? 'Dynamic Programming' : displayCategory)
  const displayIntro = intro || topic?.summary
  const displayChip = complexityChip || topic?.complexity

  const [drawerOpen, setDrawerOpen] = useState(false)
  const reduce = useReducedMotion()

  // Scroll to top on slug change.
  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'auto' })
    if (typeof document !== 'undefined' && displayTitle) {
      document.title = `${displayTitle} · Sid`
    }
  }, [slug, displayTitle])

  const nextPrev = useMemo(() => {
    if (!slug) return { prev: null, next: null }
    const i = TOPICS.findIndex(t => t.slug === slug)
    return {
      prev: i > 0 ? TOPICS[i - 1] : null,
      next: i >= 0 && i < TOPICS.length - 1 ? TOPICS[i + 1] : null,
    }
  }, [slug])

  const hasSlottedViz = !!(visual || controls)
  const hasSlottedBelowFold = !!(explanation || pseudocode || complexity || realWorld || furtherReading?.length)

  return (
    <div className="min-h-screen bg-bg text-ink-1 pt-24 pb-16">
      <div className="max-w-[88rem] mx-auto px-4 sm:px-6">
        <div className="flex items-start gap-6 lg:gap-8">

          {/* ── Sidebar (desktop only) ── */}
          <aside className="hidden lg:block w-60 shrink-0 sticky top-20 self-start max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-2 pb-8">
            <Link
              to="/algorithms"
              className="inline-flex items-center gap-1.5 mb-5 text-[11px] font-mono uppercase tracking-[0.2em] text-ink-3 hover:text-accent transition-colors"
            >
              <ArrowLeftOutlined className="text-[10px]" /> All algorithms
            </Link>
            <SidebarLinks slug={slug} />
          </aside>

          {/* ── Main column ── */}
          <div className="flex-1 min-w-0">

            {/* Mobile top row: hamburger + back link */}
            <div className="lg:hidden flex items-center justify-between mb-3">
              <Link
                to="/algorithms"
                className="inline-flex min-h-[44px] items-center gap-1.5 pr-3 text-[11px] font-mono uppercase tracking-[0.2em] text-ink-3 hover:text-accent"
              >
                <ArrowLeftOutlined className="text-[10px]" /> All
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[11px] font-semibold text-ink-2 hover:text-ink-1 bg-ink-1/[0.04] border border-line rounded-md px-3"
                aria-label="Open topic list"
              >
                <MenuOutlined /> Topics
              </button>
            </div>

            <TopicChipBar slug={slug} />

            {/* Hero */}
            <header className="mb-6">
              <p className="eyebrow mb-2">
                {slug ? `~/algorithms/${slug}` : '~/algorithms'}
                {displayEyebrow ? ` · ${displayEyebrow}` : ''}
              </p>
              <h1 className="font-semibold tracking-tight leading-[1.05] text-3xl sm:text-4xl md:text-5xl text-ink-1">
                <span className="serif-accent text-grad">{displayTitle}</span>
              </h1>
              {displayIntro && (
                <p className="mt-3 max-w-3xl text-[15px] sm:text-base text-ink-2 leading-relaxed">
                  {displayIntro}
                </p>
              )}
              {displayChip && (
                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink-1/[0.03] border border-line text-[11px] font-mono">
                  <span className="text-ink-3 uppercase tracking-wider">Complexity</span>
                  <span className="text-accent font-semibold">{displayChip}</span>
                </div>
              )}
            </header>

            {/* Slotted visualiser (if callers use `visual`/`controls`) — split
                only kicks in at `xl:` so mid-range laptop widths (1024–1279px)
                keep a full-width single column instead of a clipped rail. */}
            {hasSlottedViz && (
              <section
                aria-label="Interactive visualiser"
                className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] gap-4 xl:gap-6 mb-8"
              >
                <div className="min-w-0">{visual}</div>
                {controls && (
                  <aside className="min-w-0">
                    <div className="xl:sticky xl:top-20">{controls}</div>
                  </aside>
                )}
              </section>
            )}

            {/* Children — the page's freeform body. Sections stack with
                consistent vertical rhythm. */}
            {children && (
              <div className="space-y-6">{children}</div>
            )}

            {/* Slotted below-fold blocks (kept after children so a caller
                can mix if they really want). */}
            {hasSlottedBelowFold && (
              <div className={`space-y-6 ${children ? 'mt-6' : ''}`}>
                {explanation}
                {pseudocode}
                {complexity}
                {realWorld}
                {furtherReading?.length > 0 && (
                  <section className="luxe-card rounded-2xl border border-line bg-ink-1/[0.02] p-5 sm:p-6">
                    <h2 className="text-lg font-bold text-ink-1 mb-3">Further reading</h2>
                    <ul className="space-y-2">
                      {furtherReading.map((r, i) => (
                        <li key={i}>
                          <a href={r.href} target="_blank" rel="noreferrer noopener"
                            className="text-[13px] text-accent hover:opacity-80 underline underline-offset-2 decoration-accent/40 hover:decoration-accent transition-opacity">
                            {r.label}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            {/* Prev/Next */}
            {(nextPrev.prev || nextPrev.next) && (
              <nav className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-3" aria-label="Adjacent topics">
                {nextPrev.prev ? (
                  <Link
                    to={`/algorithms/${nextPrev.prev.slug}`}
                    className="rounded-xl glass-surface p-4 hover:border-accent/40 transition-colors"
                  >
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-3">← Previous</p>
                    <p className="mt-1 text-sm font-semibold text-ink-1">{nextPrev.prev.title}</p>
                  </Link>
                ) : <div />}
                {nextPrev.next ? (
                  <Link
                    to={`/algorithms/${nextPrev.next.slug}`}
                    className="rounded-xl glass-surface p-4 hover:border-accent/40 transition-colors text-right"
                  >
                    <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-ink-3">Next →</p>
                    <p className="mt-1 text-sm font-semibold text-ink-1">{nextPrev.next.title}</p>
                  </Link>
                ) : <div />}
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* Mobile drawer. Drawn on <body>: inside the page it would sit under
          the fixed navbar, which covers its close button. */}
      {createPortal(
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="algo-drawer-bg"
              className="fixed inset-0 z-[60] bg-black/60 lg:hidden"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              key="algo-drawer"
              className="fixed z-[61] top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-bg border-r border-line lg:hidden overflow-y-auto"
              initial={reduce ? false : { x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
              <div className="p-4 border-b border-line flex items-center justify-between">
                <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-accent">All topics</p>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="tap-44 inline-flex items-center justify-center text-ink-2 hover:text-ink-1"
                  aria-label="Close topic list"
                >
                  <CloseOutlined />
                </button>
              </div>
              <div className="p-4">
                <SidebarLinks slug={slug} onNavigate={() => setDrawerOpen(false)} />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>,
      document.body)}
    </div>
  )
}
