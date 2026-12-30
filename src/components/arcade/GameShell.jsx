// <GameShell> — shared wrapper for all Codex games.
//
// (Codex = the site-wide rename of "Arcade" — see the note at the top
// of src/pages/Codex.jsx. Component files still live under
// src/components/arcade/ so we didn't churn 60+ filenames, but every
// user-visible link and label reads "Codex" and routes at /codex/*.)
//
// INTENTIONAL DARK ISLAND: the root <section> carries data-theme="dark"
// so every token class inside resolves to dark values in BOTH site
// themes. Games own their pixels; the chrome stays cinematic-dark.
//
// Provides:
//   • Top bar     : back to /codex · title (gradient) · category chip ·
//                   difficulty pill (if `difficulty` prop passed) ·
//                   rules ? button (if `rules` prop passed) ·
//                   sound toggle · pause button
//   • Left rail   : glass stat tiles — score (big) / best / level /
//                   status indicator. Difficulty picker below when the
//                   caller passes `difficulty` + `onDifficultyChange`, then
//                   `footer`: the tools and settings of that game.
//     (desktop)     Collapses to a horizontal HUD strip below `lg`.
//   • Stage       : `children` — the actual <canvas> or DOM game viewport.
//                   It takes all the room that is left of the window, on every
//                   screen, and is a size container: a board made with
//                   fitBoard() is as large as it can be. A game with tools at
//                   its board uses .stage-col / .stage-row / .stage-board.
//   • Full screen : a button in the top bar; Esc leaves it.
//   • Bottom bar  : key-cap shortcuts legend + Restart. On touch screens the
//                   legend shows gestures instead of keys (touchHints.js).
//   • Overlays    : glass paused overlay ("Space to resume") and glass
//                   game-over overlay (score/best, "New high score!",
//                   Replay + three "Up next" picks with poster thumbs —
//                   same category first).
//   • Rulebook    : optional `rules={[{heading, body}]}` prop. When set,
//                   a `?` button appears in the top bar and opens a
//                   <GameRules> modal (desktop) / bottom-sheet (mobile).
//   • Persistence : best score auto-persists to localStorage under
//                   `codex.<slug>.best`. Difficulty + custom values
//                   under `codex.<slug>.difficulty` and
//                   `codex.<slug>.custom`. A recency list for the hub's
//                   "Continue playing" row is kept under `codex.recent`
//                   (12 most recent {slug, t} entries, newest first).
//                   On first read of a slug the shell transparently
//                   migrates any legacy `arcade.<slug>.*` entries into
//                   the new `codex.*` keys so users don't lose progress.
//   • a11y        : prefers-reduced-motion respected — no flashes / pulses
//                   / entry animations on overlays.
//   • Mobile      : optional `mobile` prop for touch controls (e.g. D-pad).
//                   Renders below the viewport on <lg screens, always
//                   visible (never behind hover).
//
// Games are expected to manage their own state; this shell only renders
// chrome + surfaces the current score/level/status coming from the parent.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CATEGORY_ACCENTS, PLAYABLE_GAMES } from './gameRegistry'
import { Button } from '../ui'
import GameRules from './GameRules'
import DifficultySelect from './DifficultySelect'
import { CUSTOM_KEY, DIFFICULTY_KEY, writeJSON } from './savedMode'
import MediaPoster from '../redesign/media/MediaPoster'
import { cardFrame } from './cardFrames'
import { touchHints } from './touchHints'
import GameOverlay from './GameOverlay'
import GameAmbient from './GameAmbient'
import useFullScreen from './useFullScreen'
import { NewBestContext } from './NewBest'
import './game-shell.css'

/* ── localStorage helpers ──────────────────────────────
 * All Codex high scores share a common `codex.*` namespace so we can
 * wipe them in one shot if we ever need to reset. Wrapped in try/catch
 * so private-mode Safari (throws on writes) doesn't crash the shell.
 *
 * MIGRATION: pre-2026-09 keys used `arcade.<slug>.best`. On first read
 * for a slug, if the new `codex.<slug>.best` is missing but the legacy
 * key exists, copy it forward transparently. Existing users keep their
 * high scores through the rename. Same trick applies to the difficulty
 * and custom-values keys further down. */
const bestKey = (slug) => `codex.${slug}.best`
const legacyBestKey = (slug) => `arcade.${slug}.best`
const RECENT_KEY = 'codex.recent'

function readBest(slug) {
  if (!slug) return 0
  try {
    let raw = localStorage.getItem(bestKey(slug))
    if (raw === null || raw === '') {
      const legacy = localStorage.getItem(legacyBestKey(slug))
      if (legacy !== null && legacy !== '') {
        try { localStorage.setItem(bestKey(slug), legacy) } catch { /* private mode */ }
        raw = legacy
      }
    }
    if (!raw) return 0
    const n = Number(raw)
    return Number.isFinite(n) ? n : 0
  } catch {
    return 0
  }
}

function writeBest(slug, value) {
  if (!slug) return
  try {
    localStorage.setItem(bestKey(slug), String(value))
  } catch {
    /* private-mode Safari — silently drop */
  }
}

/* Recency list consumed by the Codex hub's "Continue playing" row.
 * Newest first, de-duped by slug, capped at 12 entries. */
function touchRecent(slug) {
  if (!slug) return
  try {
    let list = []
    try { list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') } catch { list = [] }
    if (!Array.isArray(list)) list = []
    list = list.filter((e) => e && e.slug && e.slug !== slug)
    list.unshift({ slug, t: Date.now() })
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12)))
  } catch {
    /* private mode */
  }
}

/* ── prefers-reduced-motion hook ─────────────────────
 * Live-updates when the user flips the OS preference mid-session. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(!!mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])
  return reduced
}

/* True where a finger is the main pointer: hints then speak of taps, not keys. */
function useTouchScreen() {
  const [touch, setTouch] = useState(() => window.matchMedia?.('(pointer: coarse)').matches ?? false)
  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)')
    const sync = () => setTouch(mq.matches)
    mq?.addEventListener?.('change', sync)
    return () => mq?.removeEventListener?.('change', sync)
  }, [])
  return touch
}

/* ── Slug inference ──────────────────────────────────
 * The shell needs a slug to namespace localStorage. If the page doesn't
 * pass one, derive it from the URL (/codex/xyz or the legacy /arcade/xyz
 * → 'xyz') or fall back to a lowercased title so different games don't
 * clobber each other's best-score entry. We keep the /arcade regex so
 * anything still linked at the old path resolves its slug correctly. */
function useResolvedSlug(explicit, title) {
  const { pathname } = useLocation()
  return useMemo(() => {
    if (explicit) return explicit
    const codex = pathname && pathname.match(/\/codex\/([^/]+)/)
    if (codex) return codex[1]
    const legacy = pathname && pathname.match(/\/arcade\/([^/]+)/)
    if (legacy) return legacy[1]
    return (title || 'unknown').toLowerCase().replace(/[^a-z0-9]+/g, '-')
  }, [explicit, pathname, title])
}

/* ── Sub-parts ────────────────────────────────────── */
// Status hues are design tokens (tokens.css) — color-mix derives the
// soft chip background + border from the same hue, dark-island correct.
const STATUS_HUES = {
  playing: { label: 'Playing',   hue: 'var(--cat-game)', pulse: true },
  paused:  { label: 'Paused',    hue: 'var(--accent)',   pulse: false },
  over:    { label: 'Game Over', hue: 'var(--rose)',     pulse: false },
  won:     { label: 'Won',       hue: 'var(--fuchsia)',  pulse: false },
  ready:   { label: 'Ready',     hue: 'var(--cat-eng)',  pulse: false },
  idle:    { label: 'Ready',     hue: 'var(--cat-eng)',  pulse: false },
  soon:    { label: 'Coming soon', hue: 'var(--accent)', pulse: false }, // placeholder page, nothing to play yet
}

// `plain`: just the dot and the word, for the title bar of a phone.
const StatusPill = ({ status, reducedMotion, plain = false }) => {
  const s = STATUS_HUES[status] || STATUS_HUES.playing
  return (
    <span
      className={`inline-flex items-center gap-1.5 uppercase tracking-wide ${plain ? 'text-[10px] font-semibold leading-none' : 'px-2.5 py-1 rounded-full text-[11px] font-semibold border'}`}
      style={plain ? { color: s.hue } : {
        color: s.hue,
        borderColor: `color-mix(in srgb, ${s.hue} 30%, transparent)`,
        background: `color-mix(in srgb, ${s.hue} 12%, transparent)`,
      }}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${s.pulse && !reducedMotion ? 'animate-pulse' : ''}`}
        style={{ background: s.hue }}
      />
      {s.label}
    </span>
  )
}

// Legacy accent names (amber/rose/cyan/fuchsia/emerald) map onto design
// tokens so 50 call-sites keep working without palette classes.
const STAT_TINTS = {
  amber:   'var(--accent)',
  rose:    'var(--rose)',
  cyan:    'var(--cat-eng)',
  fuchsia: 'var(--fuchsia)',
  emerald: 'var(--cat-game)',
}

// Fast games: nothing but the board on the page. A phone has room for the goal under it.
const GOAL_BELOW = new Set(['Arcade', 'Physics', 'Runner', 'Retro', 'Reflex'])

const Stat = ({ label, value, big = false, accent = 'amber' }) => (
  <div className={`game-stat ${big ? 'game-stat-big' : ''}`}>
    <span>{label}</span>
    <span
      className={`font-poppins font-black tabular-nums leading-tight ${big ? 'text-xl sm:text-2xl lg:text-[2.75rem]' : 'text-[17px] sm:text-xl'}`}
      style={{ color: STAT_TINTS[accent] || STAT_TINTS.amber }}
    >
      {value}
    </span>
  </div>
)

// Styled keyboard key-cap — the bottom inset shadow sells the physical
// key look. Used in the controls legend + overlay hints.
const Key = ({ children }) => (
  <kbd className="inline-flex shrink-0 min-w-[1.75rem] items-center justify-center rounded-md border border-line-strong bg-surface-2 px-1.5 py-1 font-mono text-[10px] leading-none text-ink-1 shadow-[inset_0_-2px_0_0_var(--line-strong)]">
    {children}
  </kbd>
)

// h-11 w-11 (44×44) on mobile — meets WCAG 2.5.5 touch-target minimum
// so Pause / Sound / Help are all comfortably tap-able on a phone.
// Shrinks to 36×36 on `sm:` and up where pointer-precise cursors take over.
const IconBtn = ({ onClick, title, children, tone = 'default', ariaLabel, disabled }) => {
  const toneCls = tone === 'danger'
    ? 'border-line-strong hover:border-rose-brand text-rose-brand hover:bg-ink-1/10'
    : tone === 'primary'
    ? 'border-accent/50 hover:border-accent text-accent hover:bg-accent/15'
    : 'border-line-strong hover:border-ink-3 text-ink-2 hover:text-ink-1 hover:bg-ink-1/10'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel || title}
      className={`h-11 w-11 sm:h-9 sm:w-9 shrink-0 flex items-center justify-center rounded-lg border transition-colors disabled:pointer-events-none disabled:opacity-40 ${toneCls}`}
    >
      {children}
    </button>
  )
}

/* Inline SVGs — no icon-lib dependency, keeps chunk size small. */
const IconChevron = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
    <polyline points="15 18 9 12 15 6" />
  </svg>
)
const IconSoundOn  = () => (<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M3 10v4h4l5 4V6L7 10H3zm13.5 2a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.06A6.99 6.99 0 0 1 19 12a6.99 6.99 0 0 1-5 6.74v2.06A9 9 0 0 0 21 12 9 9 0 0 0 14 3.2z"/></svg>)
const IconSoundOff = () => (<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16.5 12A4.5 4.5 0 0 0 14 8v2.18l2.45 2.45c.03-.2.05-.42.05-.63zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.96 8.96 0 0 0 21 12a9 9 0 0 0-7-8.77v2.06A6.99 6.99 0 0 1 19 12zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.17v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>)
const IconPause    = () => (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>)
const IconPlay     = () => (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>)
const IconReload   = () => (<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M17.65 6.35A7.958 7.958 0 0 0 12 4a8 8 0 1 0 7.74 10h-2.09A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>)
const IconHelp     = () => (<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7"/><line x1="12" y1="17" x2="12" y2="17"/></svg>)

const IconFull     = () => (<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>)
const IconFullOff  = () => (<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>)

/* ── Main component ──────────────────────────────── */
function UpNext({ games }) {
  return (
    <>
      <div className="text-[10px] font-mono uppercase tracking-widest text-ink-3 mb-2">
        Up next
      </div>
      <div className="grid grid-cols-3 gap-2">
        {games.map((g) => (
          <Link
            key={g.slug}
            to={`/codex/${g.slug}`}
            className="group/next rounded-lg border border-line bg-surface-1 overflow-hidden hover:border-line-strong transition-colors"
          >
            <MediaPoster
              slug={`codex-${g.slug}`}
              title={g.title}
              alt={`${g.title} gameplay`}
              className="aspect-[8/5]"
              frame={cardFrame(g.slug)}
            />
            <span className="block px-1.5 lg:px-1 py-2 text-[11px] lg:text-[10.5px] lg:tracking-tight font-medium leading-tight text-ink-2 group-hover/next:text-ink-1">
              {g.title}
            </span>
          </Link>
        ))}
      </div>
    </>
  )
}

export default function GameShell({
  slug,                      // optional — auto-derived from /codex/:slug URL
  title = 'Game',
  category = 'Arcade',       // one of gameRegistry.CATEGORIES
  score = 0,
  best,                      // optional — shell tracks its own if unset
  scoreLabel = 'Score',      // what the two stat tiles really show, e.g.
  bestLabel = 'Best',        // 'Time' / 'Best time' or 'You' / 'AI'
  trackBest = true,          // false when a bigger `score` isn't better —
                             // nothing is then saved as a high score
  newBest,                   // such a game reports a record itself on its end
                             // screen: { label: 'New best time', was: '1:20' }
  level,                     // optional — hidden if not passed
  levelLabel = 'Level',      // what that number is: 'Wave', 'Hole', …
  status = 'playing',        // playing | paused | over | won | ready | idle | soon
  onRestart,
  onPause,
  ownEndScreen = false,      // the game draws its own result screen inside children
  pausedCover = true,        // false for sandboxes you keep editing while paused
  restartKey = true,         // false when R is a letter the game needs (Wordle)
  pauseKey = 'Space',        // 'P' for games where Space is an action key
  soundOn = true,
  onSoundToggle,
  controls = [],             // [{ key: 'Space', label: 'Fire' }, …]
  mobile,                    // touch controls — <TouchPad />
  extraStats = null,         // optional additional stat blocks
  panel = null,              // a game's own words in the place of the stat tiles:
                             // Line Rider says there what to do in this level
  overlay = null,            // optional custom overlay (renders above viewport)
  footer = null,             // tools and settings of the game: in the rail on a
                             // wide screen, under the board on a phone
  tall = false,              // a page of panels rather than one board: on a phone
                             // the stage then grows with them and the page scrolls
  subtitle,                  // optional line under the title
  rules = null,              // [{ heading, body }] — surfaces a "?" button
  difficulty,                // current mode string; if omitted, picker is hidden
  onDifficultyChange,        // (mode) => void
  onModeRestart,             // optional — run after a mode change instead of
                             // onRestart (e.g. when that starts play at once)
  difficultyModes = ['Easy', 'Medium', 'Hard', 'Custom'],
  customSchema = null,       // { key: { label, min, max, step, default } }
  customValues = {},         // { key: value }
  onCustomChange,            // (values) => void
  children,
}) {
  const resolvedSlug = useResolvedSlug(slug, title)
  const reducedMotion = usePrefersReducedMotion()
  const touch = useTouchScreen()
  const hints = touch ? touchHints(controls) : controls
  const wrapRef = useRef(null)
  const stageRef = useRef(null)
  const full = useFullScreen()

  // Auto-persist best. If the caller doesn't pass `best`, we track it
  // internally so the end screen can still report a new high score.
  const [internalBest, setInternalBest] = useState(() => readBest(resolvedSlug))
  // Never below the score on screen — many games save their best at game over only.
  const displayBest = trackBest && typeof best === 'number' ? Math.max(best, Number(score) || 0) : best ?? internalBest

  // Bump best when score exceeds it. Runs on every score change; cheap.
  // Saved even when the caller keeps its own `best`, because the hub reads
  // this key — comparing against the caller's value skipped the save
  // whenever the game had already bumped it in the same render.
  useEffect(() => {
    if (!trackBest) {
      // Older builds saved these too (e.g. the slowest Sudoku) — drop them.
      try { localStorage.removeItem(bestKey(resolvedSlug)); localStorage.removeItem(legacyBestKey(resolvedSlug)) } catch { /* private mode */ }
      return
    }
    const top = Math.max(Number(score) || 0, Number(best) || 0)
    if (top > internalBest) {
      setInternalBest(top)
      writeBest(resolvedSlug, top)
    }
  }, [score, best, internalBest, resolvedSlug, trackBest])

  // Record "last played" recency for the hub's Continue-playing row.
  // Pure chrome — never read back by the shell itself.
  const comingSoon = status === 'soon'
  useEffect(() => {
    if (!comingSoon) touchRecent(resolvedSlug)
  }, [resolvedSlug, comingSoon])

  // A new personal best is measured against the best from before this run: the
  // best itself rises with the score. The mark comes down while the score is 0.
  // Clearing a level can end the screen too, so a run reports it once there and
  // then again when it is really over.
  const showGameOverOverlay = status === 'over' || status === 'won'
  const bar = useRef({ from: null, told: false })
  const beaten = trackBest && showGameOverOverlay && Number(score) > (bar.current.from ?? 0) && !(status === 'won' && bar.current.told)
  const was = bar.current.from
  const ownBest = newBest !== undefined
  const newBestLabel = ownBest ? newBest?.label : beaten ? (bestLabel === 'Best' ? 'New high score' : `New ${bestLabel[0].toLowerCase()}${bestLabel.slice(1)}`) : null
  const newBestWas = ownBest ? newBest?.was : was ? was.toLocaleString() : null
  const record = useMemo(() => (newBestLabel ? { label: newBestLabel, was: newBestWas } : null), [newBestLabel, newBestWas])
  const over = status === 'over'
  useEffect(() => {
    if (!showGameOverOverlay && (bar.current.from === null || !(Number(score) > 0))) bar.current = { from: typeof best === 'number' ? best : internalBest, told: false }
  }, [showGameOverOverlay, score, best, internalBest])
  useEffect(() => {
    if (!beaten || over) return
    return () => { bar.current.told = true }
  }, [beaten, over])

  // More than four numbers get two low rows on a phone from the start, and four
  // do on a very narrow one. Before, the fifth slipped to a second row once the score had grown, and the board
  // jumped in the middle of a run.
  const statsRef = useRef(null)
  useLayoutEffect(() => {
    const el = statsRef.current
    if (!el) return
    const n = el.querySelectorAll('.game-stat, .game-stats-more .flex-col').length
    if (n > 3) el.dataset.rows = n === 4 ? 'four' : n % 2 ? 'odd' : 'even'
    else delete el.dataset.rows
  })

  // On a phone the stage gets what the bar, the numbers and the touch buttons
  // leave of the screen. Their height differs from game to game, so it is measured.
  useLayoutEffect(() => {
    const el = wrapRef.current, parts = [...el.querySelectorAll('[data-chrome]')]
    const sum = () => el.style.setProperty('--chrome', `${parts.reduce((n, p) => n + p.offsetHeight, 0)}px`)
    sum()
    const seen = new ResizeObserver(sum)
    parts.forEach((p) => seen.observe(p))
    return () => seen.disconnect()
  }, [])

  const [rulesOpen, setRulesOpen] = useState(false)
  // A game with its own end screen keeps it. The generic card used to sit on top
  // and block its buttons ("Next level", "Keep going", "Pick another track").
  const ownEnd = ownEndScreen || Boolean(overlay)

  // pauseKey toggles pause; R restarts. Skip when focus is in an input so
  // Wordle etc. don't lose their keystrokes to the shell. The handlers sit
  // in a ref so the listener never re-subscribes: a game handler that
  // re-rendered on the same keypress used to swallow the shell's shortcut.
  const keysRef = useRef({})
  const keyNames = status === 'playing' || status === 'ready' ? controls.map((c) => c.key).join(' ') : ''
  keysRef.current = { keyNames, onPause: showGameOverOverlay ? undefined : onPause, onRestart, pauseKey, restartKey, rulesOpen, onModeRestart: onModeRestart || onRestart }
  useEffect(() => {
    const onKey = (e) => {
      const { keyNames, onPause, onRestart, pauseKey, restartKey, rulesOpen } = keysRef.current
      if (e.ctrlKey || e.metaKey || e.altKey || rulesOpen) return
      const t = e.target
      const tag = t?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || t?.isContentEditable) return
      // Keys the game lists as controls play the game, they don't scroll the page.
      if ((/^Arrow/.test(e.code) && /[←→↑↓]|arrow/i.test(keyNames)) || (e.code === 'Space' && /space/i.test(keyNames))) e.preventDefault()
      if (e.repeat) return
      if (e.code === (pauseKey === 'P' ? 'KeyP' : 'Space') && onPause) {
        e.preventDefault()
        onPause()
      } else if ((e.key === 'r' || e.key === 'R') && restartKey && onRestart) {
        onRestart()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const accent = CATEGORY_ACCENTS[category] || CATEGORY_ACCENTS.Arcade
  const showPausedOverlay   = status === 'paused' && pausedCover

  const hasRules = Array.isArray(rules) && rules.length > 0
  const hasDifficulty = typeof difficulty === 'string' && typeof onDifficultyChange === 'function'

  // Three "Up next" picks for the game-over overlay — same category
  // first, then registry order. Presentation only.
  const nextPicks = useMemo(() => {
    const same   = PLAYABLE_GAMES.filter((g) => g.category === category && g.slug !== resolvedSlug)
    const others = PLAYABLE_GAMES.filter((g) => g.category !== category && g.slug !== resolvedSlug)
    return [...same, ...others].slice(0, 3)
  }, [category, resolvedSlug])

  // Restart after a difficulty change — but only once the game has
  // re-rendered AND run its own effects with the new mode. Calling
  // onRestart straight away used the previous render's closure, so every
  // pick started a game with the difficulty chosen before it.
  const [modeRestart, setModeRestart] = useState(0)
  const changeDifficulty = (m) => {
    onDifficultyChange(m)
    setModeRestart((n) => n + 1)
  }
  useEffect(() => {
    if (!modeRestart) return
    const id = setTimeout(() => keysRef.current.onModeRestart?.(), 0)
    return () => clearTimeout(id)
  }, [modeRestart])

  // Persist difficulty + custom values per slug. Games read them back
  // through savedMode.js when they mount.
  useEffect(() => {
    if (!resolvedSlug || !hasDifficulty) return
    writeJSON(DIFFICULTY_KEY(resolvedSlug), difficulty)
  }, [resolvedSlug, difficulty, hasDifficulty])

  useEffect(() => {
    if (!resolvedSlug || !customSchema) return
    writeJSON(CUSTOM_KEY(resolvedSlug), customValues)
  }, [resolvedSlug, customValues, customSchema])

  // Clicked with the mouse or a finger, a button outside the board gives the keys
  // back to the game. It kept them before, and Space after "Restart" restarted
  // once more instead of starting. Somebody who tabs to a button stays on it.
  const giveKeysBack = (e) => {
    const button = e.detail > 0 && !e.target.closest('.game-stage') && e.target.closest('button')
    if (button && button === document.activeElement) button.blur()
  }

  const scoreStr = typeof score === 'number' ? score.toLocaleString() : String(score ?? 0)
  const bestStr  = typeof displayBest === 'number' ? displayBest.toLocaleString() : String(displayBest ?? 0)

  return (
    <section
      ref={wrapRef}
      onClick={giveKeysBack}
      data-theme="dark"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-category={category}
      data-tall={tall || undefined}
      data-own={panel ? true : undefined}
      className="game-shell bg-bg text-ink-1"
    >
      {/* ── Top bar ───────────────────────────────── */}
      <header data-chrome className="game-bar sticky top-0 z-40 backdrop-blur-md bg-bg/70 border-b border-line">
        <div className="px-2 sm:px-4 py-1.5 sm:py-2 flex items-center gap-2 sm:gap-3">
          <Link
            to="/codex"
            aria-label="Back to all games"
            className="inline-flex h-11 w-11 sm:h-auto sm:w-auto shrink-0 items-center justify-center gap-1.5 text-ink-2 hover:text-ink-1 transition-colors text-sm"
          >
            <IconChevron />
            <span className="hidden sm:inline">Codex</span>
          </Link>

          <div className="hidden sm:block h-4 w-px bg-line-strong mx-1" />

          {/* The whole title at every width: a long one takes a second line. */}
          <div className="min-w-0">
            <h1 className="font-poppins font-black tracking-tight text-[17px] max-[359px]:text-[13px] leading-[1.15] sm:text-2xl sm:leading-tight text-grad" style={{ textWrap: 'balance' }}>
              {title}
            </h1>
            <div className="game-state mt-1 flex lg:hidden"><StatusPill status={status} reducedMotion={reducedMotion} plain /></div>
          </div>

          <span className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium border rounded-full px-2.5 py-0.5 ${accent.chip}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${accent.dot}`} />
            {category}
          </span>

          {hasDifficulty && (
            <span
              className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold border border-line-strong bg-surface-2 text-ink-1 rounded-full px-2.5 py-0.5"
              title={`Difficulty: ${difficulty}`}
            >
              <span className="w-1.5 h-1.5 rounded-full" style={{ background: 'var(--fuchsia)' }} />
              {difficulty}
            </span>
          )}

          <div className="ml-auto" />

          {hasRules && (
            <IconBtn onClick={() => setRulesOpen(true)} title="How to play" ariaLabel="Show rules">
              <IconHelp />
            </IconBtn>
          )}
          {full.toggle && (
            <IconBtn onClick={full.toggle} title={full.on ? 'Leave full screen' : 'Full screen'} tone={full.on ? 'primary' : 'default'}>
              {full.on ? <IconFullOff /> : <IconFull />}
            </IconBtn>
          )}
          {onSoundToggle && (
            <IconBtn onClick={onSoundToggle} title={soundOn ? 'Mute' : 'Unmute'}>
              {soundOn ? <IconSoundOn /> : <IconSoundOff />}
            </IconBtn>
          )}
          {/* Pause / resume control — only renders when the caller opts in
              with a real `onPause`. Turn-based games (chess, morris, etc.)
              have no meaningful pause state and should simply NOT pass
              onPause; that hides this button entirely so nothing on the
              top bar looks mid-freeze on a fresh game. When the game IS
              currently paused, the button flips to a Play glyph. Before
              the first move there is nothing to pause yet. */}
          {onPause && !showGameOverOverlay && (
            <IconBtn
              onClick={onPause}
              disabled={status === 'ready'}
              tone={status === 'paused' ? 'primary' : 'default'}
              title={status === 'paused' ? 'Resume' : 'Pause'}
              ariaLabel={status === 'paused' ? 'Resume game' : 'Pause game'}
            >
              {status === 'paused' ? <IconPlay /> : <IconPause />}
            </IconBtn>
          )}
        </div>
      </header>

      {hasRules && (
        <GameRules
          open={rulesOpen}
          onClose={() => setRulesOpen(false)}
          title={`${title} — How to play`}
          sections={rules}
        />
      )}

      {/* ── Body: rail + stage ────────────────────
          Phone: numbers, stage and touch buttons fill the screen, the rest
          follows below. From `lg`: the rail on the left, the stage beside it.
          On a phone held sideways the touch buttons stand left and right of
          the board. All of that is in game-shell.css. */}
      <div className="game-body">
        <aside className="game-rail" data-lenis-prevent>
          <div className="game-numbers" data-chrome>
            {panel ?? <div ref={statsRef} className="game-stats glass-surface rounded-2xl p-1.5 lg:p-2.5">
              {!comingSoon && <Stat label={scoreLabel} value={scoreStr} big accent="amber" />}
              {!comingSoon && <Stat label={bestLabel} value={bestStr}       accent="rose" />}
              {level != null && <Stat label={levelLabel} value={level} accent="fuchsia" />}
              <div className="game-stats-more">{extraStats}</div>
              <div className="hidden lg:block basis-full mt-1">
                <StatusPill status={status} reducedMotion={reducedMotion} />
              </div>
            </div>}
            {hasDifficulty && (
              <div className="game-modes">
                <DifficultySelect
                  modes={difficultyModes}
                  value={difficulty}
                  onChange={changeDifficulty}
                  customSchema={customSchema}
                  customValues={customValues}
                  onCustomChange={onCustomChange}
                />
              </div>
            )}
          </div>
          <div className="game-more">
            {showGameOverOverlay && nextPicks.length > 0 && <UpNext games={nextPicks} />}
            {footer}
            {/* What the game is about, where nothing else needs the place. */}
            {!footer && !showGameOverOverlay && rules?.[0]?.heading === 'Goal' && (
              <div className={`game-goal rounded-2xl border border-line bg-surface-1/50 p-4 ${GOAL_BELOW.has(category) ? '' : 'max-lg:hidden'}`}>
                <h2 className="text-sm font-semibold text-ink-1">Goal</h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-2">{rules[0].body}</p>
                <Button className="mt-3 !min-h-[44px] lg:!min-h-[36px]" onClick={() => setRulesOpen(true)}>All rules</Button>
              </div>
            )}
            {subtitle && <p className="hidden lg:block text-xs text-ink-2 leading-relaxed px-1">{subtitle}</p>}
          </div>
        </aside>

        <section ref={stageRef} aria-label="The game" className="game-stage">
          <GameAmbient stage={stageRef} still={reducedMotion} />
          <NewBestContext.Provider value={record}>
            <div className="game-play">{children}</div>
            {overlay}

            {/* Paused overlay — glass card over the frozen frame */}
            {showPausedOverlay && (
              <div className="absolute inset-0 z-10 bg-bg/50 backdrop-blur-[2px] flex items-center justify-center p-4">
                <div className="glass-surface rounded-2xl px-8 py-6 text-center">
                  <div className="font-poppins font-black text-3xl sm:text-4xl mb-2 text-grad">
                    Paused
                  </div>
                  <div className="text-ink-2 text-sm inline-flex items-center gap-1.5">
                    <Key>{pauseKey}</Key>
                    to resume
                  </div>
                </div>
              </div>
            )}

            {showGameOverOverlay && !ownEnd && (
              <GameOverlay
                title={status === 'won' ? 'You won' : 'Game over'}
                won={status === 'won'}
                stats={[[scoreLabel, scoreStr], [bestLabel, bestStr]]}
                action={onRestart && 'Play again'}
                onAction={onRestart}
              />
            )}
          </NewBestContext.Provider>
        </section>

        {/* Touch controls right below the board. They show themselves on
            touch screens only (TouchPad). */}
        {mobile && <div className="game-touch" data-chrome data-off={showGameOverOverlay || undefined}>{mobile}</div>}
      </div>

      {/* ── Bottom bar ──────────────────────────────
          Key-cap shortcuts legend on the left, Restart on the right —
          nothing else. What belongs to one game (`footer`) is in the rail. */}
      <footer className="game-foot border-t border-line">
        <div className="px-4 py-2 flex items-center gap-4">
          {hints.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
              {hints.map((c, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 text-xs text-ink-2 sm:whitespace-nowrap">
                  <Key>{c.key}</Key>
                  <span>{c.label}</span>
                </span>
              ))}
            </div>
          )}
          <div className="flex-1" />
          {onRestart && (
            <button
              type="button"
              onClick={onRestart}
              className="shrink-0 inline-flex min-h-[44px] sm:[@media(pointer:fine)]:min-h-0 items-center gap-1.5 px-3 py-1.5 rounded-lg border border-line-strong hover:border-ink-3 text-ink-2 hover:text-ink-1 hover:bg-ink-1/10 text-xs font-medium transition-colors"
            >
              <IconReload />
              Restart
            </button>
          )}
        </div>
      </footer>
    </section>
  )
}
