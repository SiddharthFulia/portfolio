// GestureHint: shows what your hand can do here instead of writing it down.
//
//   <GestureHint id="lab-cube" of={boxRef} steps={['drag']}
//     say="Drag the cube to turn it." act={(step, x, y) => turn(x, y)} />
//
// A cursor, a fingertip, a mouse wheel or key caps make the gesture, and `act`
// lets the thing itself follow: x and y run between -1 and 1 and end at 0
// ("tap" calls it once, at the click). It plays twice at most, while `of` is on
// screen and `ready`, then stands still. The first real use ends it for good;
// that is kept per id. Reduced motion gets the standing drawing.
// The sentence is always in the page for screen readers.
// caps={false}: the page has key caps of its own that `act` presses.
// over: laid on top of `of`, bottom centre (className moves it). brief: leaves
// after its rounds, for places where it hangs over something you read.
//
// Steps: drag-x, drag, draw, tap, sweep (move without pressing), scroll, zoom, keys
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { POSES } from './gesturePoses'
import './gestureHint.css'

const STORE = 'sid-hints'
const ROUNDS = 2
const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {} } catch { return {} } }
const remember = (id) => { try { localStorage.setItem(STORE, JSON.stringify({ ...read(), [id]: 1 })) } catch { /* private mode */ } }

/* ── Which hand is it: mouse, touch or keys? Follows the last thing used. ── */
let hand = null
const readers = new Set()
const setHand = (next) => { if (next !== hand) { hand = next; readers.forEach((fn) => fn()) } }
const onPointer = (e) => setHand(e.pointerType === 'mouse' ? 'mouse' : 'touch')
const onTab = (e) => { if (e.key === 'Tab') setHand('keys') }
const handStore = {
  subscribe(fn) {
    if (!readers.size) {
      window.addEventListener('pointerdown', onPointer, true)
      window.addEventListener('keydown', onTab, true)
    }
    readers.add(fn)
    return () => {
      readers.delete(fn)
      if (readers.size) return
      window.removeEventListener('pointerdown', onPointer, true)
      window.removeEventListener('keydown', onTab, true)
    }
  },
  get: () => (hand ??= window.matchMedia('(hover: none)').matches ? 'touch' : 'mouse'),
}

const REDUCE = '(prefers-reduced-motion: reduce)'
const calmStore = {
  subscribe(fn) { const mq = window.matchMedia(REDUCE); mq.addEventListener('change', fn); return () => mq.removeEventListener('change', fn) },
  get: () => window.matchMedia(REDUCE).matches,
}

/* ── Drawings ── */
// One small arrowhead per direction, outside the space the hand needs.
const Heads = ({ to }) => <>{[...to].map((c) => <svg key={c} className="gh-head" data-to={c} viewBox="0 0 12 12"><path d="M4 1.500 8.500 6 4 10.500" /></svg>)}</>
const Hand = ({ touch }) => (
  <span className="gh-hand">
    <i className="gh-ring" />
    {touch ? <i className="gh-finger" /> : <svg className="gh-arrow" viewBox="0 0 24 24"><path d="M5.5 3.2 19 11.4l-6 1.5-3.2 5.6z" /></svg>}
  </span>
)

function Figure({ step, touch, keys, caps }) {
  if (step === 'keys') {
    if (!caps) return <span />
    return <span className="gh-fig gh-keys">{keys.map((k) => <kbd key={k} className="gh-key">{k}</kbd>)}</span>
  }
  if (step === 'zoom' && touch) {
    return <span className="gh-fig gh-pinch"><Heads to="ac" /><i className="gh-finger" /><i className="gh-finger" /></span>
  }
  if ((step === 'zoom' || step === 'scroll') && !touch) {
    return (
      <span className="gh-fig gh-wheel" data-zoom={step === 'zoom' || undefined}>
        {step === 'zoom' && <svg className="gh-sign" viewBox="0 0 10 10"><path d="M1 5h8" /></svg>}
        <span className="gh-mouse"><i className="gh-notch" /></span>
        {step === 'zoom' && <svg className="gh-sign" viewBox="0 0 10 10"><path d="M1 5h8M5 1v8" /></svg>}
      </span>
    )
  }
  return (
    <span className={`gh-fig gh-${step}`}>
      {(step === 'drag' || step === 'drag-x') && <Heads to="lr" />}
      {(step === 'drag' || step === 'scroll') && <Heads to="ud" />}
      {step === 'draw' && <svg className="gh-path" viewBox="0 0 60 30"><path pathLength="1" d="M8 23C18 5 28 5 34 15s12 8 18-6" /></svg>}
      {step === 'sweep' && <svg className="gh-path" viewBox="0 0 60 30"><path d="M4 15c8-14 18-14 26 0s18 14 26 0" /></svg>}
      <Hand touch={touch} />
    </span>
  )
}

export default function GestureHint({ id, steps, say, sayTouch, of, act, ready = true, keys = ['←', '→'], caps = true, bare = false, over = false, brief = false, className = '' }) {
  const by = useSyncExternalStore(handStore.subscribe, handStore.get)
  const calm = useSyncExternalStore(calmStore.subscribe, calmStore.get)
  const [phase, setPhase] = useState(() => (read()[id] ? 'gone' : 'on')) // on, leaving, gone
  const box = useRef(null)
  const actRef = useRef(act)
  actRef.current = act
  const touch = by === 'touch'
  // No keys on a phone; somebody on the keyboard needs only the keys.
  const shown = by === 'keys' && steps.includes('keys') ? ['keys'] : steps.filter((s) => s !== 'keys' || !touch)
  const key = shown.join()
  const on = phase === 'on'

  /* ── Has it been used? Using it before the hint is there counts as well. ── */
  useEffect(() => {
    if (!on) return undefined
    const el = of.current
    if (!el) return undefined
    const has = (...names) => names.some((n) => steps.includes(n))
    const used = () => { remember(id); setPhase('leaving') }
    let from = null
    let roam = 0, rolled = 0, finger = null
    const handlers = [
      [el, 'pointerdown', (e) => { from = [e.clientX, e.clientY] }],
      [window, 'pointermove', (e) => {
        if (from && has('drag', 'drag-x', 'draw') && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 6) used()
        else if (has('sweep') && el.contains(e.target) && (roam += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0)) > 400) used()
      }],
      // On release, not on click: some of these places swallow the click.
      [window, 'pointerup', (e) => {
        if (from && e.isTrusted && has('tap') && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) used()
        from = null
      }],
      [window, 'pointercancel', () => { from = null }],
      [el, 'click', (e) => { if (e.isTrusted && !e.detail && has('tap')) used() }], // Enter on a button inside
      [el, 'wheel', () => { if (has('zoom')) used() }],
      [el, 'touchstart', (e) => { if (has('zoom') && e.touches.length > 1) used() }],
      [window, 'keydown', (e) => { if (seen && ((/^Arrow/.test(e.key) && has('keys')) || (/^(PageDown|End|ArrowDown| )$/.test(e.key) && has('scroll')))) used() }],
      // The hand on the wheel counts, not the page moving: the hint moves it too.
      [window, 'wheel', (e) => { if (has('scroll') && (rolled += Math.abs(e.deltaY)) > 160) used() }],
      [window, 'touchstart', (e) => { finger = e.touches[0].clientY }],
      [window, 'touchmove', (e) => { if (has('scroll') && finger !== null && Math.abs(e.touches[0].clientY - finger) > 60) used() }],
    ]
    let seen = false
    const io = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting })
    io.observe(el)
    handlers.forEach(([t, n, fn]) => t.addEventListener(n, fn, { capture: true, passive: true }))
    return () => { io.disconnect(); handlers.forEach(([t, n, fn]) => t.removeEventListener(n, fn, { capture: true })) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ready, id, of])

  useEffect(() => {
    if (phase !== 'leaving') return undefined
    const t = setTimeout(() => setPhase('gone'), 400)
    return () => clearTimeout(t)
  }, [phase])

  /* ── The performance ── */
  useEffect(() => {
    const el = of.current
    if (!on || !ready || calm || !el || !box.current) return undefined
    const list = key.split(',')
    const figs = [...box.current.children]
    let raf = 0, timer = 0, t0 = 0, i = 0, round = 0, fired = false, seen = false, playing = false
    let last = null // [step, x, y] the thing is at
    const part = Math.min(0.5, (window.innerHeight * 0.4) / (el.offsetHeight || 1)) // how much of it must show

    const move = (x, y) => { last = [list[i], x, y]; actRef.current?.(list[i], x, y) }
    const frame = (now) => {
      const t = (now - t0) / 1000
      const step = list[i]
      const { secs, at } = POSES[step]
      const p = at(Math.min(t, secs), keys)
      const fig = figs[i]
      fig.style.setProperty('--hx', p.hx.toFixed(3))
      fig.style.setProperty('--hy', p.hy.toFixed(3))
      fig.toggleAttribute('data-down', !!p.down)
      if (step === 'keys') [...fig.children].forEach((cap, k) => cap.toggleAttribute('data-down', p.key === k))
      if (step === 'tap') { if (p.fire && !fired) { fired = true; actRef.current?.('tap', 1, 0) } } else move(p.x, p.y)
      if (t < secs) { raf = requestAnimationFrame(frame); return }
      if (step !== 'tap') move(0, 0)
      fig.removeAttribute('data-now')
      fired = false
      i += 1
      if (i < list.length) { begin(); return }
      i = 0
      round += 1
      playing = false
      if (round < ROUNDS) timer = setTimeout(start, 1300)
      else if (brief) timer = setTimeout(() => setPhase('leaving'), 700)
    }
    const begin = () => { figs[i].setAttribute('data-now', ''); t0 = performance.now(); raf = requestAnimationFrame(frame) }
    const start = () => { if (!playing && seen && !document.hidden && round < ROUNDS) { playing = true; begin() } }
    // A real hand has arrived, or it went off screen: let go of the thing softly.
    const letGo = () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      playing = false
      figs.forEach((f) => { f.removeAttribute('data-now'); f.removeAttribute('data-down'); f.style.removeProperty('--hx'); f.style.removeProperty('--hy'); f.querySelectorAll('[data-down]').forEach((c) => c.removeAttribute('data-down')) })
      if (!last || (!last[1] && !last[2])) return
      const [step, x, y] = last
      last = null
      const from = performance.now()
      const ease = (now) => {
        const k = Math.max(0, 1 - (now - from) / 180) ** 2
        actRef.current?.(step, x * k, y * k)
        if (k) requestAnimationFrame(ease)
      }
      requestAnimationFrame(ease)
    }
    const onDown = () => { round = ROUNDS; letGo() }
    const hands = list.includes('scroll') ? [[el, 'pointerdown'], [window, 'wheel'], [window, 'touchmove']] : [[el, 'pointerdown']]
    // Both the thing and the hint must be in view: they can stand apart.
    const inView = new Map()
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => inView.set(en.target, en.isIntersecting && (en.target !== el || en.intersectionRatio >= part)))
      const now = !!(inView.get(el) && inView.get(box.current))
      if (now === seen) return
      seen = now
      clearTimeout(timer)
      if (seen) timer = setTimeout(start, 800)
      else { i = 0; letGo() }
    }, { threshold: [0, part] })
    io.observe(el)
    io.observe(box.current)
    hands.forEach(([t, n]) => t.addEventListener(n, onDown, { capture: true, passive: true }))
    return () => { io.disconnect(); hands.forEach(([t, n]) => t.removeEventListener(n, onDown, { capture: true })); letGo() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, ready, calm, key, of, brief])

  const sentence = touch && sayTouch ? sayTouch : say
  const figures = phase !== 'gone' && ready && (
    <span ref={box} aria-hidden="true" className={`gh ${bare ? 'gh-bare' : 'glass-surface'} ${over ? '' : className}`} data-out={phase === 'leaving' || undefined}>
      {shown.map((s) => <Figure key={s} step={s} touch={touch} keys={keys} caps={caps} />)}
    </span>
  )
  return (
    <>
      {sentence && <span className="sr-only">{sentence}</span>}
      {over ? figures && <span className={`gh-over ${className}`}>{figures}</span> : figures}
    </>
  )
}
