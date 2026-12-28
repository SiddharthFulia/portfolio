// Codex — hub page for the hand-built games.
//
// (Formerly "Arcade" — renamed 2026-09 because the name should reflect
// "games coded in an amazing way", NOT a generic gaming-site vibe.
// Codex = a curated collection of expert-crafted things. Matches the
// short one-word energy of sibling groups: Simulations · Engineered ·
// Toolbox · Workbench. Files on disk still live under src/pages/arcade/
// and src/components/arcade/ — user-visible strings only were renamed
// so we didn't churn 60+ filenames.)
//
// Pass-2 layout:
//   1. Header            — "~/codex" eyebrow, SplitHeading, intro, live counts
//   2. Featured game     — rotates daily, live MediaPoster loop, Play CTA
//   3. Continue playing  — wrapping flex row from localStorage recency
//                          (codex.recent, written by GameShell) with a
//                          best-score fallback. Never a horizontal scroller.
//   4. Search + jump chips — chips ANCHOR-SCROLL to category sections,
//                          they never hide content. Search is the only
//                          user-driven filter.
//   5. Category sections — ALL games stacked by category, each card
//                          a gameplay poster (MediaPoster `codex-<slug>`)
//                          with difficulty bars, est. time + personal best.
//
// Clicking a card navigates to /codex/:slug. Best scores are READ-ONLY
// here — GameShell owns the `codex.<slug>.best` keys (legacy
// `arcade.<slug>.best` still read as fallback).

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { GAMES, PLAYABLE_GAMES, CATEGORIES } from '../components/arcade/gameRegistry'
import Reveal from '../components/redesign/motion/Reveal'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import MediaPoster from '../components/redesign/media/MediaPoster'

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

/* One-line flavour per category section. */
const CAT_BLURBS = {
  Arcade:   'Fixed-timestep physics, particles and power-ups.',
  Puzzle:   'Pure deduction — generators, solvers and uniqueness checks.',
  Board:    'Minimax opponents with alpha-beta pruning.',
  Physics:  'Verlet integration, constraints and collision response.',
  Runner:   'Procedural generation at 60fps.',
  Retro:    'Faithful mechanics, hand-drawn sprites.',
  Strategy: 'Pathfinding, fog of war and economy loops.',
  Reflex:   'Millisecond timing against the clock.',
  Sim:      'Cellular automata and emergent systems.',
}

/* Estimated session length comes from each registry entry's `estMinutes`
 * field (src/components/arcade/gameRegistry.js) — read as game.estMinutes. */

/* ── localStorage reads (READ-ONLY — GameShell owns the keys) ── */
function readBestScores() {
  const m = {}
  for (const g of PLAYABLE_GAMES) {
    try {
      let raw = localStorage.getItem(`codex.${g.slug}.best`)
      if (raw === null || raw === '') raw = localStorage.getItem(`arcade.${g.slug}.best`)
      const n = Number(raw)
      if (raw !== null && raw !== '' && Number.isFinite(n) && n > 0) m[g.slug] = n
    } catch { /* private mode */ }
  }
  return m
}

function readRecentSlugs() {
  try {
    const list = JSON.parse(localStorage.getItem('codex.recent') || '[]')
    if (Array.isArray(list)) {
      return list.map((e) => (typeof e === 'string' ? e : e?.slug)).filter(Boolean)
    }
  } catch { /* private mode / bad JSON */ }
  return []
}

/* ── Difficulty meter — 5 bars, never a raw number ───── */
function DifficultyMeter({ level = 1, className = '' }) {
  const filled = Math.max(0, Math.min(5, level))
  return (
    <span className={`inline-flex items-end gap-[3px] ${className}`} role="img" aria-label={`Difficulty ${filled} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          aria-hidden
          className={`w-1 rounded-full ${i <= filled ? 'bg-accent' : 'bg-ink-3/25'}`}
          style={{ height: `${6 + i * 2}px` }}
        />
      ))}
    </span>
  )
}

const CategoryChip = ({ category, className = '' }) => (
  <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.14em] text-ink-2 border border-line bg-bg/85 rounded-full px-2 py-0.5 ${className}`}>
    <span aria-hidden className="w-1 h-1 rounded-full" style={{ background: CAT_HUES[category] || 'var(--accent)' }} />
    {category}
  </span>
)

/* ── Game card — poster + meta ───────────────────────── */
function GameCard({ game, best }) {
  const hue = CAT_HUES[game.category] || 'var(--accent)'
  return (
    <GlassCard
      as={Link}
      to={`/codex/${game.slug}`}
      hue={hue}
      className="flex h-full min-w-0 flex-col p-0"
    >
      {/* Gameplay poster — hover plays the captured loop */}
      <div className="relative border-b border-line">
        <MediaPoster
          slug={`codex-${game.slug}`}
          title={game.title}
          alt={game.comingSoon ? `${game.title} — coming soon` : `${game.title} gameplay`}
          className="aspect-[8/5]"
          play="hover"
        />
        <CategoryChip category={game.category} className="absolute top-2 left-2" />
      </div>

      {/* Body */}
      <div className="p-3 sm:p-4 flex flex-col flex-1 min-w-0">
        <h3 className="font-semibold text-sm sm:text-[15px] leading-snug text-ink-1 break-words mb-1">
          {game.title}
        </h3>
        <p className="text-caption sm:text-sm text-ink-2 leading-relaxed break-words mb-3">
          {game.desc}
        </p>
        {game.comingSoon ? (
          <p className="mt-auto pt-3 border-t border-line text-[11px] font-mono text-ink-3">
            Coming soon · rules preview only
          </p>
        ) : (
        <div className="mt-auto flex items-center gap-3 pt-3 border-t border-line">
          <DifficultyMeter level={game.difficulty} />
          <span className="text-[11px] font-mono text-ink-3 whitespace-nowrap">~{game.estMinutes} min</span>
          <span
            className="ml-auto text-[11px] font-mono tabular-nums text-ink-3 whitespace-nowrap"
            title={best ? 'Your best score' : 'No score yet'}
          >
            best{' '}
            {best ? (
              <span className="text-accent font-semibold">{best.toLocaleString()}</span>
            ) : (
              <span aria-label="no score yet">—</span>
            )}
          </span>
        </div>
        )}
      </div>
    </GlassCard>
  )
}

/* ── Featured hero — rotates daily ───────────────────── */
function FeaturedHero({ game, best }) {
  const hue = CAT_HUES[game.category] || 'var(--accent)'
  return (
    <GlassCard hue={hue} className="p-0 overflow-hidden">
      <div className="grid md:grid-cols-[3fr_2fr]">
        <MediaPoster
          slug={`codex-${game.slug}`}
          title={game.title}
          alt={`${game.title} gameplay`}
          className="aspect-[16/9] md:aspect-auto md:h-full md:min-h-[280px] border-b md:border-b-0 md:border-r border-line"
          play="inView"
        />
        <div className="p-5 sm:p-7 flex flex-col justify-center min-w-0">
          <p className="eyebrow mb-3">Featured today</p>
          <h2 className="text-h2 font-semibold tracking-tight text-ink-1 break-words">{game.title}</h2>
          <p className="mt-2 text-ink-2 text-body leading-relaxed break-words">{game.desc}</p>

          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
            <CategoryChip category={game.category} />
            <DifficultyMeter level={game.difficulty} />
            <span className="text-[11px] font-mono text-ink-3">~{game.estMinutes} min</span>
            <span className="text-[11px] font-mono tabular-nums text-ink-3">
              best {best ? <span className="text-accent font-semibold">{best.toLocaleString()}</span> : '—'}
            </span>
          </div>

          <div className="mt-6">
            <Link
              to={`/codex/${game.slug}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-accent px-6 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
            >
              Play {game.title}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </GlassCard>
  )
}

/* ── Continue-playing tile — compact poster + best ───── */
function ContinueTile({ game, best }) {
  return (
    <Link
      to={`/codex/${game.slug}`}
      className="group flex min-h-[44px] items-center gap-3 rounded-card border border-line bg-surface-1 pr-4 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <MediaPoster
        slug={`codex-${game.slug}`}
        title={game.title}
        alt={`${game.title} gameplay`}
        className="w-20 shrink-0 aspect-[8/5] rounded-l-card border-r border-line"
        play="hover"
      />
      <span className="min-w-0 py-2">
        <span className="block text-sm font-semibold text-ink-1 break-words leading-tight">{game.title}</span>
        <span className="block text-[11px] font-mono tabular-nums text-ink-3 mt-0.5">
          best {best ? best.toLocaleString() : '—'}
        </span>
      </span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 shrink-0 text-ink-3 transition-colors group-hover:text-accent">
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </Link>
  )
}

export default function Codex() {
  const [query, setQuery] = useState('')

  // One synchronous localStorage snapshot per mount — cheap, read-only.
  const [bestBySlug] = useState(readBestScores)
  const [recentSlugs] = useState(readRecentSlugs)

  // Featured game rotates daily — day-of-year walks the registry.
  const featured = useMemo(() => {
    const now = new Date()
    const day = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000)
    return PLAYABLE_GAMES[day % PLAYABLE_GAMES.length]
  }, [])

  // "Continue playing": recency list written by GameShell; fall back to
  // any games that have a persisted best score. Wrapping flex row.
  const continueGames = useMemo(() => {
    const seen = new Set()
    const out = []
    for (const slug of recentSlugs) {
      const g = PLAYABLE_GAMES.find((x) => x.slug === slug)
      if (g && !seen.has(slug)) { seen.add(slug); out.push(g) }
      if (out.length >= 6) return out
    }
    for (const g of PLAYABLE_GAMES) {
      if (out.length >= 6) break
      if (bestBySlug[g.slug] && !seen.has(g.slug)) { seen.add(g.slug); out.push(g) }
    }
    return out
  }, [recentSlugs, bestBySlug])

  const q = query.trim().toLowerCase()
  const matches = (g) => !q || [g.title, g.desc, g.category].some((t) => t.toLowerCase().includes(q))

  // Stacked category sections — every game always rendered when the
  // search box is empty. Search is the only thing that narrows the list.
  const sections = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        cat,
        games: PLAYABLE_GAMES.filter((g) => g.category === cat && matches(g)),
        soon: GAMES.filter((g) => g.comingSoon && g.category === cat && matches(g)),
        total: PLAYABLE_GAMES.filter((g) => g.category === cat).length,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q]
  )
  const shownCount = sections.reduce((n, s) => n + s.games.length, 0)
  const soonCount = sections.reduce((n, s) => n + s.soon.length, 0)

  return (
    <section className="relative min-h-screen bg-bg text-ink-1 pt-28 pb-20 px-4 sm:px-6 lg:px-10 overflow-x-clip">
      <AmbientBackdrop />
      <div className="relative mx-auto max-w-container">
        {/* ── Header ─────────────────────────── */}
        <header className="mb-10 max-w-3xl">
          <Reveal>
            <p className="eyebrow">~/codex</p>
          </Reveal>
          <SplitHeading
            as="h1"
            className="mt-4 text-h1 font-semibold tracking-tight text-ink-1"
            text={`${PLAYABLE_GAMES.length} games, *engineered from scratch*`}
            delay={0.1}
          />
          <Reveal delay={0.2}>
            <p className="mt-5 text-ink-2 text-body sm:text-lg leading-relaxed">
              Real AI, real physics, real graphics — no emulators, no iframes.
              Every entry is a first-class page with a rulebook, difficulty
              modes, keyboard + touch controls, and locally persisted high
              scores.
            </p>
            <p className="mt-3 text-caption font-mono text-ink-3">
              {PLAYABLE_GAMES.length} games · {CATEGORIES.length} categories · scores saved in your browser
            </p>
          </Reveal>
        </header>

        {/* ── Featured + continue (hidden while searching) ── */}
        {!q && (
          <>
            <Reveal className="mb-8">
              <FeaturedHero game={featured} best={bestBySlug[featured.slug]} />
            </Reveal>

            {continueGames.length > 0 && (
              <Reveal className="cv-auto mb-10">
                <p className="eyebrow mb-3">Continue playing</p>
                <div className="flex flex-wrap gap-3">
                  {continueGames.map((g) => (
                    <ContinueTile key={g.slug} game={g} best={bestBySlug[g.slug]} />
                  ))}
                </div>
              </Reveal>
            )}
          </>
        )}

        {/* ── Search + category jump chips (anchors, never filters) ── */}
        <Reveal>
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative flex-1 max-w-md min-w-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-ink-3">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${PLAYABLE_GAMES.length} games…`}
                className="w-full min-h-[44px] pl-10 pr-4 rounded-full bg-surface-1 border border-line focus:border-accent/60 focus:bg-surface-2 outline-none text-sm text-ink-1 placeholder:text-ink-3 transition-colors"
              />
            </div>
            <div className="text-xs text-ink-3 font-mono whitespace-nowrap tabular-nums">
              {shownCount} / {PLAYABLE_GAMES.length} showing{soonCount > 0 && ` · ${soonCount} coming soon`}
            </div>
          </div>

          <div className="mb-12 flex flex-wrap gap-2">
            {sections.filter((s) => s.games.length + s.soon.length > 0).map(({ cat, total }) => (
              <a
                key={cat}
                href={`#codex-${cat.toLowerCase()}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold border rounded-full px-4 bg-surface-1 text-ink-2 border-line hover:border-line-strong hover:text-ink-1 transition-colors"
              >
                <span aria-hidden className="w-1.5 h-1.5 rounded-full" style={{ background: CAT_HUES[cat] || 'var(--accent)' }} />
                {cat}
                <span className="tabular-nums text-[10px] font-mono text-ink-3">{total}</span>
              </a>
            ))}
          </div>
        </Reveal>

        {/* ── Category sections — ALL games, stacked ── */}
        {shownCount + soonCount === 0 ? (
          <div className="text-center py-16 rounded-card border border-line bg-surface-1 text-ink-2">
            No games match “{query.trim()}”.
          </div>
        ) : (
          <div className="space-y-14">
            {sections.filter((s) => s.games.length + s.soon.length > 0).map(({ cat, games, soon, total }) => (
              <section key={cat} id={`codex-${cat.toLowerCase()}`} className="cv-auto-lg scroll-mt-28" aria-label={`${cat} games`}>
                <Reveal className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="flex items-center gap-2.5 text-xl sm:text-2xl font-semibold tracking-tight text-ink-1">
                    <span aria-hidden className="w-2 h-2 rounded-full" style={{ background: CAT_HUES[cat] || 'var(--accent)' }} />
                    {cat}
                  </h2>
                  <span className="text-caption font-mono tabular-nums text-ink-3">
                    {q ? `${games.length} / ${total}` : `${total} ${total === 1 ? 'game' : 'games'}`}{soon.length > 0 && ` · ${soon.length} coming soon`}
                  </span>
                  <span className="text-caption text-ink-3 basis-full sm:basis-auto">{CAT_BLURBS[cat]}</span>
                </Reveal>
                <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                  {[...games, ...soon].map((g, i) => (
                    <Reveal key={g.slug} delay={Math.min(i % 4, 3) * 0.05} className="h-full">
                      <GameCard game={g} best={bestBySlug[g.slug]} />
                    </Reveal>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* ── Footer note ───────────────────── */}
        <div className="mt-16 text-center text-caption text-ink-3">
          <p>
            {PLAYABLE_GAMES.length} games · {CATEGORIES.length} categories · every score persisted locally.
          </p>
        </div>
      </div>
    </section>
  )
}
