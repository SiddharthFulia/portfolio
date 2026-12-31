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
// Layout:
//   1. Heading and the choice: on your own, or with other people (?with=others).
//      It swaps what is below it and nothing moves for it; Back undoes it.
//   On your own:
//   2. One sentence and the search. The search looks through all kinds, and says
//      so when one of the games for several fits.
//   3. The row of kinds (KindRail): "All" or one of the nine. A press shows that
//      kind right below, the row itself never moves, and /codex#arcade names it.
//   4. "All" opens with the cartridge that flips from game to game
//      (components/effects/product-flip), the daily featured game first; then the
//      games for several around one lit table (play/lobby/GameTable), Continue playing
//      (codex.recent, written by GameShell, else the games with a best score) and
//      every game, sorted by kind. On a laptop the first two share a screen.
//      A kind shows its own games and nothing else.
//   Each card is a gameplay poster (MediaPoster `codex-<slug>`) with difficulty
//   bars, est. time + personal best, and a heart over the picture. Once eight games have
//   been played or liked, the list can also go by that (components/arcade/likes).
//   With other people: all of those games, each with its two ways in to /play.
//
// Clicking a card navigates to /codex/:slug. Best scores are READ-ONLY
// here — GameShell owns the `codex.<slug>.best` keys (legacy
// `arcade.<slug>.best` still read as fallback).

import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GAMES, PLAYABLE_GAMES, CATEGORIES } from '../components/arcade/gameRegistry'
import Reveal from '../components/redesign/motion/Reveal'
import { Arrive } from '../components/redesign/motion'
import { useLenis } from '../components/redesign/motion/SmoothScroll'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CategoryRail from '../components/redesign/ui/CategoryRail'
import KindRail from '../components/redesign/ui/KindRail'
import CategoryHead from '../components/redesign/ui/CategoryHead'
import { CountLine } from '../components/redesign/ui/CountRoll'
import MediaPoster from '../components/redesign/media/MediaPoster'
import { cardFrame } from '../components/arcade/cardFrames'
import { ArrowRight } from 'lucide-react'
import { SHELF } from '../components/play/games'
import GameTable from '../components/play/lobby/GameTable'
import GameWall from '../components/play/lobby/GameWall'
import { GAMES as TOGETHER } from '../components/play/shared/games/list.js'
import { GameFlipHero } from '../components/effects/product-flip'
import { CardHeart } from '../components/arcade/likes/Heart'
import { OrderChoice, useOrder } from '../components/arcade/likes/order'
import { Button, ButtonLink } from '../components/ui'
import { useKindAndSearch } from '../hooks/useKind'
import PlayerChip from '../components/player/Chip'
import './codex.css'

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

const ALL = 'all'
const KINDS = [ALL, ...CATEGORIES.map((c) => c.toLowerCase())]
const OLD_LINKS = { old: (id) => id.replace(/^codex-/, '') } // /codex#codex-arcade, from when the row jumped to sections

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
function HeroDetails({ game, onScreen, best, note }) {
  return (
    <>
      <div key={`about-${game.slug}`} className="pf-swap">
        <h2 className="text-h2 text-ink-1 break-words">{game.title}</h2>
        <p className="mt-2 text-ink-2 text-body leading-relaxed break-words">{game.desc}</p>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <CategoryChip category={game.category} />
          <DifficultyMeter level={game.difficulty} />
          <span className="text-[11px] font-mono text-ink-3">~{game.estMinutes} min</span>
          <span className="text-[11px] font-mono tabular-nums text-ink-3">
            best {best ? <span className="text-ink-1 font-semibold">{best.toLocaleString()}</span> : '—'}
          </span>
          <span className="text-sm text-ink-2">{note}</span>
        </div>
      </div>
      <MediaPoster
        key={`clip-${onScreen.slug}`}
        slug={`codex-${onScreen.slug}`}
        title={onScreen.title}
        alt={`${onScreen.title} gameplay`}
        className="pf-clip aspect-[8/5] rounded-card border border-line-strong"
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

/* ── On your own, or with other people ───────────────── */
const WAYS = [
  { key: 'own', label: 'On your own', count: PLAYABLE_GAMES.length },
  { key: 'others', label: 'With other people', count: SHELF.length },
]
/** The choice in the address: ?with=others. A step in the history, so Back undoes it. */
function useWay(kind) {
  const { search } = useLocation(), go = useNavigate()
  const way = new URLSearchParams(search).get('with') === 'others' ? 'others' : 'own'
  const last = useRef(kind)
  if (way === 'own') last.current = kind
  const choose = (to) => { if (to !== way) go({ search: to === 'others' ? '?with=others' : '', hash: to === 'others' || last.current === ALL ? '' : last.current }, { preventScrollReset: true }) }
  return [way, choose]
}

export default function Codex() {
  const { kind, setKind, query, search } = useKindAndSearch(KINDS, OLD_LINKS), lenis = useLenis()
  const shown = useDeferredValue(kind) // the row answers at once, the cards when they are built
  const { inOrder, ...choice } = useOrder(PLAYABLE_GAMES)
  const [way, setWay] = useWay(kind), side = useDeferredValue(way), own = side === 'own'
  const ownStood = useRef(false) // what was once shown stays, only hidden
  ownStood.current ||= own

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

  // What the search leaves of each kind: the row counts these.
  const sections = useMemo(
    () =>
      CATEGORIES.map((cat) => ({
        cat,
        id: cat.toLowerCase(),
        games: PLAYABLE_GAMES.filter((g) => g.category === cat && matches(g)),
        soon: GAMES.filter((g) => g.comingSoon && g.category === cat && matches(g)),
        total: PLAYABLE_GAMES.filter((g) => g.category === cat).length,
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q]
  )
  const together = SHELF.filter((id) => q && [TOGETHER[id].name, TOGETHER[id].goal].some((t) => t.toLowerCase().includes(q)))
  const found = sections.reduce((n, s) => n + s.games.length + s.soon.length, together.length)
  const among = q ? SHELF.length : 0 // the search looks through the games for several as well
  const options = [
    { key: ALL, label: 'All', count: found, total: GAMES.length + among, whole: true },
    ...sections.map(({ cat, id, games, soon, total }) => ({
      key: id, label: cat, hue: CAT_HUES[cat],
      count: games.length + soon.length,
      total: Math.max(total, games.length + soon.length),
    })),
  ]
  const list = sections.filter((s) => (shown === ALL || s.id === shown) && s.games.length + s.soon.length > 0)
  const count = list.reduce((n, s) => n + s.games.length, together.length)
  const soonCount = list.reduce((n, s) => n + s.soon.length, 0)

  // The cartridge belongs to "All". Once it is there it stays, only hidden: it
  // would take a moment to come back.
  const opening = !q && shown === ALL
  // From further down the page: what it leads to begins at the top.
  const toOthers = () => {
    setWay('others')
    lenis?.reset()
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const stood = useRef(false)
  stood.current ||= opening

  return (
    <section className="relative min-h-screen overflow-x-clip bg-bg pb-20 text-ink-1">
      <AmbientBackdrop />
      <div className="kind-page codex-page mx-auto max-w-container px-4 sm:px-6 lg:px-8">
        <header className="kind-top codex-top">
          <SplitHeading
            key={side}
            as="h1"
            className="text-h1 text-ink-1"
            text={`${own ? PLAYABLE_GAMES.length : SHELF.length}\u00a0games, *engineered from scratch*`}
          />
          <CategoryRail kind="tabs" label="How to play" unit={GAMES_UNIT} options={WAYS} value={way} onChange={setWay} panelId="codex-way" cell={150} marks={false} className="codex-way" />
          <p className="kind-intro">
            {own
              ? 'Real AI, real physics and real graphics, free in your browser and without an account. Every game has a rulebook, difficulty levels and controls for keyboard and touch.'
              : 'Sit down at a table where somebody waits, or set your own and send a friend the link. You need no account, only a name.'}
          </p>
          <div className="kind-search">
            {own ? (
              <>
                <label className="relative block min-w-0 flex-1">
                  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3">
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                    placeholder={`Search ${PLAYABLE_GAMES.length} games…`}
                    aria-label="Search games"
                    className="min-h-[48px] w-full rounded-full border border-line-strong bg-surface-1 pl-10 pr-4 text-base text-ink-1 outline-none transition-colors placeholder:text-ink-2 focus:border-accent"
                  />
                </label>
                <CountLine count={count} total={PLAYABLE_GAMES.length + among} unit={GAMES_UNIT} more={soonCount > 0 && `${soonCount} coming soon`} className={query ? 'shrink-0' : 'sr-only'} />
              </>
            ) : <ButtonLink to="/play" variant="primary" size="large" className="!min-h-[48px] !px-6">See who is at the tables</ButtonLink>}
            <PlayerChip className="codex-who" />
          </div>
        </header>

        <div id="codex-way" role="tabpanel" tabIndex={-1} aria-label={own ? WAYS[0].label : WAYS[1].label} className="outline-none">
          {ownStood.current && <div hidden={!own}>
            <KindRail label="Kinds of games" unit={GAMES_UNIT} options={options} value={kind} shown={shown} onChange={setKind} panelId="codex-games" />
            <div id="codex-games" role="tabpanel" tabIndex={-1} aria-label={shown === ALL ? 'All games' : options.find((o) => o.key === shown).label} className="kind-panel">
              {stood.current && (
                <div hidden={!opening}>
                  <GameFlipHero
                    games={PLAYABLE_GAMES}
                    first={featured}
                    firstLabel="Featured today"
                    details={(game, onScreen, note) => <HeroDetails game={game} onScreen={onScreen} note={note} best={bestBySlug[game.slug]} />}
                  />
                </div>
              )}

              {opening && (
                <div className="codex-together">
                  <GameTable label="Games with other people">
                    <h2 className="codex-together-name">With other people</h2>
                    <Button variant="bare" onClick={toOthers} className="codex-all">All {SHELF.length} games <ArrowRight size={16} aria-hidden /></Button>
                  </GameTable>
                </div>
              )}

              {opening && continueGames.length > 0 && (
                <Reveal className="cv-auto mt-10">
                  <h2 className="mb-3 text-lg font-semibold">Continue playing</h2>
                  <div className="flex flex-wrap gap-3">
                    {continueGames.map((g) => (
                      <ContinueTile key={g.slug} game={g} best={bestBySlug[g.slug]} />
                    ))}
                  </div>
                </Reveal>
              )}

              {list.length === 0 && !(q && together.length) ? (
                <div className="mo-rise rounded-card border border-line bg-surface-1 py-16 text-center text-ink-2">
                  No {shown === ALL ? 'games match' : `${options.find((o) => o.key === shown).label} game matches`} “{query.trim()}”.
                </div>
              ) : (
                <div key={q ? 'found' : shown} className={`space-y-14 ${opening ? 'codex-kinds' : ''}`}>
                  <OrderChoice {...choice} />
                  {inOrder(list).map(({ cat, id, games, soon, total }) => (
                    <section key={cat} className={opening ? 'cv-auto-lg' : ''} aria-label={`${cat} games`}>
                      <Reveal className="mb-6">
                        <CategoryHead title={cat} count={games.length} total={total} unit={GAMES_UNIT} hue={CAT_HUES[cat]} about={CAT_BLURBS[cat]} />
                      </Reveal>
                      <Arrive watch={[...games, ...soon]}>
                        <div className="grid grid-cols-1 gap-3 min-[440px]:grid-cols-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                          {[...games, ...soon].map((g) => (
                            <div key={g.slug} data-stay={g.slug} className="relative h-full">
                              <GameCard game={g} best={bestBySlug[g.slug]} />
                              {!g.comingSoon && <CardHeart game={g.slug} title={g.title} />}
                            </div>
                          ))}
                        </div>
                      </Arrive>
                    </section>
                  ))}
                  {together.length > 0 && <GameTable games={together} label="Games with other people"><h2 className="codex-together-name">With other people</h2></GameTable>}
                </div>
              )}
            </div>
          </div>}
          {!own && <div className="codex-others"><GameWall /></div>}
        </div>
      </div>
    </section>
  )
}
