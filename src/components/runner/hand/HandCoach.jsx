// Everything one sees of the steering hand, in one slot over the stage: the
// first seconds (camera, where is the middle, four movements), the camera window
// while running, and the words when the hand is gone. See useHandSteer.js.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, EyeOff, Hand, Maximize2, Minimize2, Move } from 'lucide-react'
import { Button } from '../../ui'
import { onto } from '../../../lib/hands'
import { STEPS } from './lessons'
import { DEMO_S, demo, drawnHand, paintHand, shown } from './paintHand'
import { keep, kept } from './handHost'
import './hand.css'

const TRY = [
  ['Move your hand to the left', 'The runner goes where your hand is.'],
  ['Now to the right', 'All the way over, past the middle.'],
  ['Quickly up', 'That is a jump.'],
  ['Quickly down', 'That is a slide. Closing your hand works too.'],
]
const ICONS = [ArrowLeft, ArrowRight, ArrowUp, ArrowDown]
const FURTHER = ['A little further to the left.', 'A little further to the right.', 'A little higher, and quicker.', 'A little lower, and quicker.']
const HINTS = {
  none: 'No hand to be seen yet. Show your palm, not in front of your face.',
  dark: 'It is too dark to see your hand. Turn on a light in front of you.',
  near: 'A little further away from the camera.',
  far: 'A little closer to the camera.',
  edge: 'More to the middle of the picture.',
  open: 'Open your hand, fingers up.',
  still: 'Hold it still for a moment.',
}
const WRONG = {
  denied: ['The camera is blocked', 'Allow it with the symbol beside the address of this page, then try again.'],
  none: ['No camera found', 'Connect one and try again, or play without it.'],
  busy: ['The camera is in use', 'Another program or tab has it. Close that one and try again.'],
  model: ['The hand model did not load', 'Check the connection and try again, or play without it.'],
  insecure: ['No camera on this address', 'Browsers share the camera only over a secure connection.'],
}
const CORNERS = ['br', 'bl', 'tl', 'tr']
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function HandCoach({ hand, status, run, onReady, onKeys, onAgain }) {
  const { view } = hand
  const { phase, step, reason, hint } = view
  const root = useRef(null), glass = useRef(null), film = useRef(null), sheet = useRef(null), was = useRef(null)
  const [own, setOwn] = useState(() => ({ corner: 'br', small: false, hidden: false, ...kept() }))
  const [tools, setTools] = useState(false)
  const [tall, setTall] = useState(false)
  const [touch] = useState(() => window.matchMedia('(hover: none)').matches)

  const running = status === 'playing' || status === 'paused' || status === 'over'
  const mode = phase === 'lost' || phase === 'count' || (phase === 'opening' && running) ? 'wait' : phase === 'steer' ? 'play' : 'teach'
  const there = phase !== 'off'
  const following = useRef(false)
  following.current = status === 'practice'
  const change = (more) => { keep(more); setOwn((o) => ({ ...o, ...more })) }

  useEffect(() => { hand.asks({ ready: onReady, keys: onKeys, again: onAgain }) })
  // `run` counts the runs: a restart in the middle of one has no other sign.
  useEffect(() => { hand.follow(status, run) }, [hand, status, run])
  useLayoutEffect(() => {
    if (!there) return undefined
    hand.video(film.current)
    return () => hand.video(null)
  }, [hand, there])

  // One picture for all states: it flies from the card to its corner.
  useLayoutEffect(() => {
    const el = glass.current
    if (!el) { was.current = null; return }
    const to = el.getBoundingClientRect(), from = was.current
    was.current = to
    if (!from || !to.width || !from.width || still()) return
    const dx = from.left - to.left, dy = from.top - to.top
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(from.width - to.width) < 2) return
    el.animate([
      { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: 520, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1)' })
  }, [mode, own.corner, own.small, own.hidden, there, tall])

  // The drawing over the picture: once for every new reading, 30 times a second at most.
  useEffect(() => {
    if (!there) return undefined
    const canvas = sheet.current, c = canvas.getContext('2d'), soft = {}
    let raf = 0, last = 0, drawn = -1, W = 0, H = 0, told = { lane: 1, act: null }
    const begun = performance.now(), quiet = still()
    const size = () => {
      const box = glass.current, k = Math.min(2, window.devicePixelRatio || 1)
      W = box.clientWidth; H = box.clientHeight
      canvas.width = Math.round(W * k); canvas.height = Math.round(H * k)
      c.setTransform(k, 0, 0, k, 0, 0)
      was.current = box.getBoundingClientRect()
      drawn = -1
    }
    const seen = new ResizeObserver(size)
    seen.observe(glass.current)
    size()

    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      if (!W || now - last < 30) return
      const { phase, step, done } = hand.view, { picture, live, steer } = hand, s = steer.state
      const t = (now - begun) / 1000, sinceAct = now - live.actAt
      const live30 = phase === 'find' || phase === 'try' || phase === 'steer' || phase === 'lost' || phase === 'count'

      if (!live30) {
        // No camera picture yet: a drawn hand shows how it goes, and the runner does it.
        last = now
        const aspect = W / H, rest = { x: aspect / 2, y: 0.55 }, k = Math.min(0.27, aspect * 0.17)
        const dim = phase !== 'opening'
        const d = quiet || dim ? { x: 0, y: 0, lane: 1, act: null } : demo(t % DEMO_S)
        if (!dim && !quiet && following.current) {
          if (d.lane !== told.lane) hand.say.lane(d.lane)
          if (d.act && d.act !== told.act) hand.say[d.act]()
          told = d
        }
        paintHand(c, {
          W, H, to: (p) => ({ x: p.x * W, y: p.y * H }), aspect, veil: 0, soft, lanes: !dim,
          s: { rest, size: k, lane: d.lane }, rules: { up: 0.5, down: 0.45 }, borders: { left: 0.55, right: 0.55 }, act: d.act, sinceAct: 0,
          ghost: { points: drawnHand(rest.x + d.x * k, rest.y - d.y * k * 0.75, k, aspect), alpha: dim ? 0.3 : 1, own: true },
        })
        return
      }

      const moving = phase === 'try' || (phase === 'find' && !s.seen) || sinceAct < 500
      if (picture.drawn === drawn && !moving) return
      drawn = picture.drawn
      last = now
      const aspect = picture.aspect
      const upright = film.current.videoHeight > film.current.videoWidth
      setTall(upright)
      let ghost = null
      if (phase === 'try' && !done && s.rest) {
        const g = shown(step, t, quiet)
        ghost = { points: drawnHand(s.rest.x + g.x * s.size, s.rest.y - g.y * s.size, s.size, aspect), alpha: 0.8 * g.seen }
      } else if (phase === 'find' && !s.seen) {
        // In an upright picture the face takes the middle, and a hand before a face is hard to find.
        ghost = { points: drawnHand(aspect / 2, aspect < 1 ? 0.72 : 0.58, Math.min(0.17, aspect * 0.2), aspect), alpha: quiet ? 0.6 : 0.45 + 0.2 * Math.sin(t * 2.6) }
      }
      paintHand(c, {
        W, H, to: onto(glass.current, film.current), aspect, s, rules: steer.rules, borders: steer.borders, soft, ghost,
        points: picture.hand?.points, ring: phase === 'find' || phase === 'steer' ? picture.fill : 0,
        lanes: phase !== 'find' && phase !== 'lost', goal: phase === 'try' && step < 2 && !done ? step * 2 : null,
        act: live.act, sinceAct, veil: phase === 'steer' ? 0.24 : 0.34,
      })
      const box = glass.current, lit = sinceAct < 260 ? live.act : ''
      if ((box.dataset.act || '') !== lit) box.dataset.act = lit
    }
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); seen.disconnect() }
  }, [hand, there])

  // The window goes to the corner next to where it is let go.
  const drag = useRef(null)
  const onPointerDown = (e) => {
    if (mode !== 'play' || e.button) return
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    d.moved = true
    glass.current.style.transform = `translate(${dx}px, ${dy}px)`
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) { setTools((t) => !t); return }
    const r = glass.current.getBoundingClientRect(), b = root.current.getBoundingClientRect()
    was.current = r
    glass.current.style.transform = ''
    const corner = `${(r.top + r.bottom) / 2 < (b.top + b.bottom) / 2 ? 't' : 'b'}${(r.left + r.right) / 2 < (b.left + b.right) / 2 ? 'l' : 'r'}`
    if (corner !== own.corner) change({ corner })
  }

  if (!there) return null
  const without = touch ? 'Play by swiping' : 'Play with keys'
  const keysButton = (variant = 'ghost', label = without) => <Button variant={variant} onClick={hand.keys}>{label}</Button>

  let title = '', text = '', actions = null
  if (phase === 'opening') {
    [title, text] = reason === 'asking'
      ? ['Allow the camera', 'Your browser is asking you now. The picture stays on this device and is never sent or stored.']
      : ['This is how you steer', 'The runner goes where your hand is. Quickly up jumps, quickly down slides.']
    actions = running ? null : keysButton()
  } else if (phase === 'find') {
    title = 'Hold up your open hand'
    text = HINTS[hint] || 'Half an arm away from the camera. This will be the middle.'
    actions = keysButton()
  } else if (phase === 'try') {
    title = TRY[step][0]
    text = hint ? HINTS.none : view.timid ? FURTHER[step] : TRY[step][1]
    actions = <Button variant="ghost" onClick={hand.skip}>Skip and run</Button>
  } else if (phase === 'error' || phase === 'asleep') {
    [title, text] = phase === 'asleep' ? ['The camera is off', 'No hand was there for a while.'] : WRONG[reason] || WRONG.busy
    actions = <><Button variant="primary" onClick={hand.open}>{phase === 'asleep' ? 'Turn on the camera' : 'Try again'}</Button>{keysButton()}</>
  } else if (phase === 'lost') {
    title = 'Hold your hand in the picture'
    text = touch ? 'The run waits for you.' : 'The run waits for you. An arrow key goes on without it.'
    actions = touch ? <Button variant="ghost" onClick={hand.goOn}>Go on by swiping</Button> : null
  }

  const shownWindow = mode !== 'play' || !own.hidden
  const mine = (e) => e.stopPropagation()      // no swipe and no tap for the stage below
  return (
    <div ref={root} className="hand-coach" data-theme="dark" onPointerDown={mine} onPointerUp={mine} onTouchStart={mine} onTouchEnd={mine} onClick={mine} data-mode={mode} data-phase={phase} data-corner={own.corner} data-small={own.small || undefined} data-tall={tall || undefined}>
      {mode === 'teach' && <div className="hand-shade" />}
      <div className="hand-box" hidden={!shownWindow}>
        <div ref={glass} className="hand-glass" data-sees={view.sees} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          <video ref={film} playsInline muted aria-hidden />
          <canvas ref={sheet} aria-hidden />
          {mode === 'play' && !view.sees && <span className="hand-none">{!view.camera ? 'Camera off' : view.dark ? 'Too dark' : 'No hand'}</span>}
          {phase === 'count' && <span key={view.count} className="hand-count" aria-hidden>{view.count}</span>}
        </div>
        {mode !== 'play' && (
          <div className="hand-say">
            <div role="status">
              <h2>{phase === 'count' ? 'There you are' : title}</h2>
              <p data-warn={(phase === 'find' && hint && hint !== 'still') || undefined}>{phase === 'count' ? 'On we go.' : text}</p>
            </div>
            {phase === 'try' && (
              <ol className="hand-steps" aria-label={`Movement ${step + 1} of 4`}>
                {STEPS.map((name, i) => {
                  const Icon = i < step || (i === step && view.done) ? Check : ICONS[i]
                  return <li key={name} data-state={Icon === Check ? 'done' : i === step ? 'now' : undefined}><Icon size={18} strokeWidth={2.5} aria-hidden /></li>
                })}
              </ol>
            )}
            {phase === 'opening' && reason !== 'asking' && (
              <div className="hand-load" role="progressbar" aria-label="Loading the hand model" aria-valuenow={Math.round(view.part * 100)}><i data-there={view.part >= 1 || undefined} style={{ transform: `scaleX(${0.04 + 0.86 * view.part})` }} /></div>
            )}
            {actions && <div className="hand-do">{actions}</div>}
          </div>
        )}
        {mode === 'play' && (
          <div className="hand-tools" data-open={tools || undefined}>
            <Button variant="bare" title="Move to the next corner" aria-label="Move the camera window to the next corner" onClick={() => change({ corner: CORNERS[(CORNERS.indexOf(own.corner) + 1) % 4] })}><Move size={18} aria-hidden /></Button>
            <Button variant="bare" title={own.small ? 'Larger' : 'Smaller'} aria-label={own.small ? 'Make the camera window larger' : 'Make the camera window smaller'} onClick={() => change({ small: !own.small })}>{own.small ? <Maximize2 size={18} aria-hidden /> : <Minimize2 size={18} aria-hidden />}</Button>
            <Button variant="bare" title="Hide" aria-label="Hide the camera window" onClick={() => { setTools(false); change({ hidden: true }) }}><EyeOff size={18} aria-hidden /></Button>
          </div>
        )}
      </div>
      {!shownWindow && (
        <Button variant="bare" className="hand-back" data-sees={view.sees} title="Show the camera window" aria-label={`Show the camera window. ${view.sees ? 'Your hand is seen.' : 'No hand is seen.'}`} onClick={() => { was.current = null; change({ hidden: false }) }}><Hand size={20} aria-hidden /></Button>
      )}
    </div>
  )
}
