// Codex — hub page for the 50-game expansion.
//
// (Formerly "Arcade" — renamed 2026-09 because the name should reflect
// "games coded in an amazing way", NOT a generic gaming-site vibe.
// Codex = a curated collection of expert-crafted things. Matches the
// short one-word energy of sibling groups: Simulations · Engineered ·
// Toolbox · Workbench. Files on disk still live under src/pages/arcade/
// and src/components/arcade/ — user-visible strings only were renamed
// so we didn't churn 60+ filenames.)
//
// Layout (mirrors Lab / Science / Explore playbook):
//   1. Header         — eyebrow, SplitHeading, intro, live count
//   2. Category chips — All + categories (Arcade, Puzzle, Board, …, Sim)
//   3. Search box     — filters by title (case-insensitive substring)
//   4. Grid           — 2 / 3 / 4 / 5 columns, SpotlightCard per entry
//
// Clicking a card navigates to /codex/:slug.

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GAMES, CATEGORIES } from '../components/arcade/gameRegistry'
import Reveal from '../components/redesign/motion/Reveal'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import SpotlightCard from '../components/redesign/ui/SpotlightCard'

/* ── Category hue — small dot / label only, per the --cat-* convention ── */
const CAT_HUES = {
  Arcade:   'var(--cat-ai)',
  Puzzle:   'var(--cat-eng)',
  Board:    'var(--cat-game)',
  Physics:  'var(--cat-sim)',
  Runner:   'var(--cat-tool)',
  Retro:    'var(--cat-ai)',
  Strategy: 'var(--cat-eng)',
  Reflex:   'var(--cat-tool)',
  Sim:      'var(--cat-game)',
}

/* ── Difficulty stars ───────────────────────────── */
function DifficultyStars({ level = 1 }) {
  const filled = Math.max(0, Math.min(5, level))
  return (
    <div className="flex items-center gap-0.5" aria-label={`Difficulty ${filled} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className={`w-3 h-3 ${i <= filled ? 'text-accent' : 'text-ink-3/40'}`}
          fill="currentColor"
        >
          <path d="M12 2l2.9 6.1 6.6.6-5 4.6 1.5 6.5L12 16.9 5.9 19.8l1.5-6.5-5-4.6 6.6-.6L12 2z" />
        </svg>
      ))}
    </div>
  )
}

/* ── Game card ─────────────────────────────────── */
function GameCard({ game }) {
  const hue = CAT_HUES[game.category] || 'var(--accent)'
  return (
    <SpotlightCard
      as={Link}
      to={`/codex/${game.slug}`}
      hue={hue}
      className="flex h-full min-w-0 flex-col"
    >
      {/* Thumbnail */}
      <div className="relative aspect-square flex items-center justify-center bg-surface-2 border-b border-line">
        <span className="relative text-5xl sm:text-6xl select-none transition-transform duration-300 group-hover:scale-105" role="img" aria-label={game.title}>
          {game.icon}
        </span>
        <span className="absolute top-2 left-2 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-ink-2 border border-line bg-bg/70 rounded-full px-2 py-0.5 backdrop-blur">
          <span aria-hidden className="w-1 h-1 rounded-full" style={{ background: hue }} />
          {game.category}
        </span>
      </div>

      {/* Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 min-w-0">
        <h3 className="font-semibold text-sm sm:text-[15px] leading-snug text-ink-1 break-words mb-1">
          {game.title}
        </h3>
        <p className="text-caption sm:text-sm text-ink-2 leading-relaxed break-words mb-3">
          {game.desc}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2">
          <DifficultyStars level={game.difficulty} />
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-3 group-hover:text-accent transition-colors">
            Play
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 transition-transform group-hover:translate-x-0.5">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </span>
        </div>
      </div>
    </SpotlightCard>
  )
}

export default function Codex() {
  const [activeCat, setActiveCat] = useState('All')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GAMES.filter((g) => {
      if (activeCat !== 'All' && g.category !== activeCat) return false
      if (!q) return true
      return g.title.toLowerCase().includes(q) || g.desc.toLowerCase().includes(q)
    })
  }, [activeCat, query])

  const countByCat = useMemo(() => {
    const m = { All: GAMES.length }
    for (const c of CATEGORIES) m[c] = 0
    for (const g of GAMES) m[g.category] = (m[g.category] || 0) + 1
    return m
  }, [])

  return (
    <section className="relative min-h-screen bg-bg text-ink-1 pt-28 pb-20 px-4 sm:px-6 lg:px-10">
      <div className="relative mx-auto max-w-container">
        {/* ── Header ─────────────────────────── */}
        <header className="mb-12 max-w-3xl">
          <Reveal>
            <p className="eyebrow">Codex — {GAMES.length} games, engineered from scratch</p>
          </Reveal>
          <SplitHeading
            as="h1"
            className="mt-4 text-h1 font-semibold tracking-tight text-ink-1"
            text="The games *codex*"
            delay={0.1}
          />
          <Reveal delay={0.2}>
            <p className="mt-5 text-ink-2 text-body sm:text-lg leading-relaxed">
              {GAMES.length} games — engineered from scratch. Real AI, real physics,
              real graphics. No emulators, no iframes. Every entry is a
              first-class page with rulebook, difficulty modes, keyboard
              + touch controls, and localStorage high scores.
            </p>
          </Reveal>
        </header>

        {/* ── Search + category chips ────────────── */}
        <Reveal>
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative flex-1 max-w-md min-w-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-ink-3">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${GAMES.length} games…`}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-full bg-surface-1 border border-line focus:border-accent/60 focus:bg-surface-2 outline-none text-sm text-ink-1 placeholder:text-ink-3 transition-colors"
              />
            </div>
            <div className="text-xs text-ink-3 font-mono whitespace-nowrap tabular-nums">
              {filtered.length} / {GAMES.length} showing
            </div>
          </div>

          <div className="mb-10 flex flex-wrap gap-2">
            {['All', ...CATEGORIES].map((cat) => {
              const isActive = cat === activeCat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold border rounded-full px-4 transition-colors ${
                    isActive
                      ? 'bg-accent text-accent-ink border-transparent'
                      : 'bg-surface-1 text-ink-2 border-line hover:border-line-strong hover:text-ink-1'
                  }`}
                >
                  {cat !== 'All' && (
                    <span aria-hidden className="w-1.5 h-1.5 rounded-full" style={{ background: isActive ? 'var(--accent-ink)' : CAT_HUES[cat] || 'var(--accent)' }} />
                  )}
                  {cat}
                  <span className={`tabular-nums text-[10px] font-mono ${isActive ? 'text-accent-ink/70' : 'text-ink-3'}`}>{countByCat[cat] ?? 0}</span>
                </button>
              )
            })}
          </div>
        </Reveal>

        {/* ── Grid ────────────────────────────── */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 rounded-card border border-line bg-surface-1 text-ink-2">
            No games match that filter.
          </div>
        ) : (
          <Reveal delay={0.05}>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-4">
              {filtered.map((g) => <GameCard key={g.slug} game={g} />)}
            </div>
          </Reveal>
        )}

        {/* ── Footer note ───────────────────── */}
        <div className="mt-14 text-center text-caption text-ink-3">
          <p>
            {GAMES.length} games · {CATEGORIES.length} categories · every score persisted locally.
          </p>
        </div>
      </div>
    </section>
  )
}
