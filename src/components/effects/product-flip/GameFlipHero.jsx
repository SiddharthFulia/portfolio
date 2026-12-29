// Top of /codex: pick a game by flipping a cartridge.
//
// The cartridge sits in a slot. Next / previous (buttons, arrow keys, swipe
// or a tap) pop it out, spin it one full turn and drop it back in as the next
// game; the wall behind follows. Scrolling rolls it end over end.
// All text and links are plain HTML and work without any of it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'framer-motion'
import { Button } from '../../ui'
import GestureHint from '../../ui/GestureHint'
import { useSiteTheme } from '../../redesign/theme'
import { createStage, loadCartScene } from './stage'
import { channels, paletteFor } from './palettes'
import FlatCart from './FlatCart'
import './productFlip.css'

const REMEMBER = 'codex.shelf'
const remembered = (games) => {
  try { return games.findIndex((g) => g.slug === sessionStorage.getItem(REMEMBER)) } catch { return -1 }
}
const isLow = () => document.documentElement.dataset.tier === 'low'

function useCalm() {
  const reduce = useReducedMotion()
  const [low, setLow] = useState(isLow)
  useEffect(() => {
    const mo = new MutationObserver(() => setLow(isLow()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] })
    return () => mo.disconnect()
  }, [])
  return !!reduce || low
}

const Arrow = ({ back }) => (
  <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
    {back ? <path d="M19 12H5m6-6-6 6 6 6" /> : <path d="M5 12h14m-6-6 6 6-6 6" />}
  </svg>
)

// heading / intro: the page's own header. details(game, { settled }): what to say about it.
export default function GameFlipHero({ games, first = 0, firstLabel, heading, intro, details }) {
  const theme = useSiteTheme()
  const [failed, setFailed] = useState(false)
  const calm = useCalm() || failed
  useState(() => { if (!calm) loadCartScene().catch(() => {}) }) // starts the download early
  const [start] = useState(() => { const i = remembered(games); return i < 0 ? first : i })
  const [shown, setShown] = useState(start)     // facing the front right now
  const [settled, setSettled] = useState(start) // landed
  const [live, setLive] = useState(false)       // 3D is up
  const [touched, setTouched] = useState(false)
  const stage = useRef(null)
  const latest = useRef(start)
  const el = { root: useRef(null), a: useRef(null), b: useRef(null), canvas: useRef(null), grab: useRef(null), deck: useRef(null), deckTop: useRef(null), shadow: useRef(null), glow: useRef(null) }

  useLayoutEffect(() => {
    const now = Object.fromEntries(Object.entries(el).map(([k, r]) => [k, r.current]))
    const st = createStage({
      el: { ...now, sheets: [now.a, now.b] },
      games, theme, calm,
      start: latest.current,
      onShow: (i) => { latest.current = i; setShown(i) },
      onSettle: (i) => { setSettled(i); setTouched(true); try { sessionStorage.setItem(REMEMBER, games[i].slug) } catch { /* private mode */ } },
      onReady: () => setLive(true),
      onFail: () => setFailed(true),
    })
    stage.current = st
    return () => { st.dispose(); stage.current = null; setLive(false) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm, games])
  useEffect(() => { stage.current?.setTheme(theme) }, [theme])

  const N = games.length
  const game = games[shown]
  const p = paletteFor(game.slug)
  const side = (d) => games[(shown + d + N) % N].title
  const dip = (on) => () => stage.current?.ready(on)
  // The hint pulls the cartridge; for the keys, the arrow buttons go down with it.
  const tug = (step, x) => {
    stage.current?.tug(x)
    const down = step === 'keys' && Math.abs(x) > 0.05 ? (x > 0 ? 0 : 1) : -1
    el.deck.current?.querySelectorAll('.pf-arrow').forEach((b, i) => b.toggleAttribute('data-pressed', i === down))
  }

  return (
    <div
      ref={el.root}
      role="group"
      aria-label="Pick a game"
      className="pf"
      style={{
        '--pf-pop': p.pop,
        '--pf-ink': p.ink,
        '--accent-c': channels(theme === 'light' ? p.ink : p.pop),
      }}
    >
      <canvas ref={el.a} aria-hidden className="pf-sheet" />
      <canvas ref={el.b} aria-hidden className="pf-sheet" />

      <div className="pf-grid">
        <div className="pf-head">{heading}</div>
        <div className="pf-intro">{intro}</div>

        <div className="pf-bay">
          <div className="pf-rest">
            <div ref={el.deckTop} aria-hidden className="pf-top">
              <span className="pf-slot"><span ref={el.glow} className="pf-glow" /><span ref={el.shadow} className="pf-shadow" /></span>
            </div>
            <FlatCart game={game} no={shown + 1} hidden={live && !calm} />
            <div ref={el.grab} aria-hidden className="pf-grab" />
            <GestureHint
              id="codex-cartridge" of={el.grab} steps={['drag-x', 'keys']} over bare caps={false} className="pf-hint"
              say="Drag the cartridge sideways, or use the left and right arrow keys, for another game."
              sayTouch="Swipe the cartridge sideways for another game."
              ready={live || calm}
              act={tug}
            />
          </div>
          <div ref={el.deck} className="pf-deck">
            <Button variant="secondary" className="pf-arrow" aria-label={`Previous game: ${side(-1)}`} onClick={() => stage.current?.go(-1)}><Arrow back /></Button>
            <Link
              to={`/codex/${game.slug}`}
              data-shatter
              className="pf-play"
              onPointerEnter={dip(true)} onPointerLeave={dip(false)} onFocus={dip(true)} onBlur={dip(false)}
            >
              <span key={game.slug} className="pf-swap">Play {game.title}</span>
            </Link>
            <Button variant="secondary" className="pf-arrow" aria-label={`Next game: ${side(1)}`} onClick={() => stage.current?.go(1)}><Arrow /></Button>
          </div>
        </div>

        <div className="pf-info">
          <p className="eyebrow">{shown === first && firstLabel ? firstLabel : `Game ${shown + 1} of ${N}`}</p>
          {details(game, games[settled])}
        </div>
      </div>

      {!calm && <canvas ref={el.canvas} aria-hidden className="pf-cart" data-live={live || undefined} />}
      <p aria-live="polite" className="sr-only">{touched ? `${games[settled].title}, game ${settled + 1} of ${N}` : ''}</p>
    </div>
  )
}
