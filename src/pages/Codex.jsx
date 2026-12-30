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
//   1. Cartridge hero    — SplitHeading, intro, live counts,
//   2.                     and a 3D cartridge that flips from game to game
//                          (components/effects/product-flip). Opens on the
//                          daily featured game; live MediaPoster loop, Play CTA
//   3. Continue playing  — wrapping flex row from localStorage recency
//                          (codex.recent, written by GameShell) with a
//                          best-score fallback. Never a horizontal scroller.
//   4. Search + category row — SectionRail: links that jump to the category
//                          sections, never hide content, and stay in reach
//                          while scrolling. Search is the only filter.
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
import { Arrive } from '../components/redesign/motion'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import SectionRail from '../components/redesign/ui/SectionRail'
import CategoryHead from '../components/redesign/ui/CategoryHead'
import { CountLine } from '../components/redesign/ui/CountRoll'
import MediaPoster from '../components/redesign/media/MediaPoster'
import { cardFrame } from '../components/arcade/cardFrames'
import { ArrowRight } from 'lucide-react'
import { SHELF } from '../components/play/games'
import { GAMES as TOGETHER } from '../components/play/shared/games/list.js'
import { GameFlipHero } from '../components/effects/product-flip'

/* ── Category hue — for marks and dots. Nine categories, nine colours: the
 *    five --cat-* hues and four between them. ── */
const CAT_HUES = {
  Arcade:   'var(--cat-ai)',
  Puzzle:   'var(--cat-eng)',
  Board:    'var(--cat-game)',
  Physics:  'var(--cat-sim)',
  Runner:   'var(--cat-tool)',
  Retro:    '#fb8a5c',
  Strategy: '#6ea8fe',
  Reflex:   '#d97bf0',
  Sim:      '#a9d64b',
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

const GAMES_UNIT = ['game', 'games']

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
      data-shatter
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
          frame={cardFrame(game.slug)}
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

/* ── What the hero says about the game on show ───────── */
// `onScreen` trails `game` until the cartridge lands, so quick flips
// don't start a gameplay clip for every game they pass.
function HeroDetails({ game, onScreen, best }) {
  return (
    <>
      <div key={`about-${game.slug}`} className="pf-swap">
        <h2 className="mt-2 text-h2 text-ink-1 break-words">{game.title}</h2>
        <p className="mt-2 text-ink-2 text-body leading-relaxed break-words">{game.desc}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <CategoryChip category={game.category} />
          <DifficultyMeter level={game.difficulty} />
          <span className="text-[11px] font-mono text-ink-3">~{game.estMinutes} min</span>
          <span className="text-[11px] font-mono tabular-nums text-ink-3">
            best {best ? <span className="text-ink-1 font-semibold">{best.toLocaleString()}</span> : '—'}
          </span>
        </div>
      </div>
      <MediaPoster
        key={`clip-${onScreen.slug}`}
        slug={`codex-${onScreen.slug}`}
        title={onScreen.title}
        alt={`${onScreen.title} gameplay`}
        className="mt-6 aspect-[8/5] max-w-[420px] rounded-card border border-line-strong"
        play="inView"
      />
    </>
  )
}

/* ── Continue-playing tile — compact poster + best ───── */
function ContinueTile({ game, best }) {
  return (
    <Link
      to={`/codex/${game.slug}`}
      data-shatter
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

/* ── The way to the rooms: the same games, with other people ── */
function TogetherCard() {
  const games = SHELF.map((id) => TOGETHER[id])
  return (
    <GlassCard as={Link} to="/play" hue="var(--accent)" className="mb-10 grid items-stretch p-0 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <MediaPoster slug="play" title="Play together" alt="People at a table with a game, under a lamp" className="aspect-[8/5] md:aspect-auto md:min-h-[240px]" play="inView" />
      <span className="flex min-w-0 flex-col justify-center p-5 sm:p-8">
        <span className="text-h2 text-ink-1">Play with other people</span>
        <span className="mt-2 max-w-[48ch] text-body text-ink-2">Sit down at a table where somebody waits, or set your own and send the link. {games.length} games for up to {Math.max(...games.flatMap((g) => g.seats))} players.</span>
        <span className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-accent">Take a seat <ArrowRight size={16} aria-hidden /></span>
      </span>
    </GlassCard>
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
    return day % PLAYABLE_GAMES.length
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
    <section className="relative min-h-screen bg-bg text-ink-1 pb-20 overflow-x-clip">
      <AmbientBackdrop />
      {/* ── Header + today's game, as a cartridge you can flip ── */}
      <GameFlipHero
        games={PLAYABLE_GAMES}
        first={featured}
        firstLabel="Featured today"
        heading={
          <>
            <SplitHeading
              as="h1"
              className="text-h1 text-ink-1"
              text={`${PLAYABLE_GAMES.length}\u00a0games, *engineered from scratch*`}
            />
          </>
        }
        intro={
          <Reveal>
            <p className="text-ink-2 text-body leading-relaxed">
              Real AI, real physics, real graphics — no emulators, no iframes.
              Every entry is a first-class page with a rulebook, difficulty
              modes, keyboard + touch controls, and locally persisted high
              scores.
            </p>
            <p className="mt-3 text-caption font-mono text-ink-3">
              {PLAYABLE_GAMES.length} games · {CATEGORIES.length} categories · scores saved in your browser
            </p>
            <a
              href="#codex-all"
              className="mt-4 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ink-1 underline decoration-2 underline-offset-4 hover:no-underline"
            >
              See all {PLAYABLE_GAMES.length} games
            </a>
          </Reveal>
        }
        details={(game, onScreen) => <HeroDetails game={game} onScreen={onScreen} best={bestBySlug[game.slug]} />}
      />

      <div className="px-4 pt-12 sm:px-6 lg:px-10">
      <div className="relative mx-auto max-w-container">
        {/* ── Rooms, continue playing (hidden while searching) ── */}
        {!q && (
          <>
            <Reveal><TogetherCard /></Reveal>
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
        <div id="codex-all" className="scroll-mt-28" />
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
            <CountLine count={shownCount} total={PLAYABLE_GAMES.length} unit={GAMES_UNIT} more={soonCount > 0 && `${soonCount} coming soon`} />
          </div>
        </Reveal>
        <SectionRail
          label="Jump to a category"
          unit={GAMES_UNIT}
          className="mb-14"
          sections={sections.map(({ cat, games, soon, total }) => ({
            id: `codex-${cat.toLowerCase()}`,
            label: cat,
            hue: CAT_HUES[cat],
            count: games.length + soon.length,
            total: Math.max(total, games.length + soon.length),
          }))}
        />

        {/* ── Category sections — ALL games, stacked ── */}
        {shownCount + soonCount === 0 ? (
          <div className="mo-rise text-center py-16 rounded-card border border-line bg-surface-1 text-ink-2">
            No games match “{query.trim()}”.
          </div>
        ) : (
          <div className="space-y-14">
            {sections.filter((s) => s.games.length + s.soon.length > 0).map(({ cat, games, soon, total }) => (
              <section key={cat} id={`codex-${cat.toLowerCase()}`} className="cv-auto-lg scroll-mt-28" aria-label={`${cat} games`}>
                <Reveal className="mb-6">
                  <CategoryHead title={cat} count={games.length} total={total} unit={GAMES_UNIT} hue={CAT_HUES[cat]} about={CAT_BLURBS[cat]} />
                </Reveal>
                <Arrive watch={[...games, ...soon]}>
                <div className="grid grid-cols-1 min-[440px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                  {[...games, ...soon].map((g) => (
                    <div key={g.slug} data-stay={g.slug} className="h-full">
                      <GameCard game={g} best={bestBySlug[g.slug]} />
                    </div>
                  ))}
                </div>
                </Arrive>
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
      </div>
    </section>
  )
}
