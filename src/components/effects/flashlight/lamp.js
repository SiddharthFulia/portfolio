// The dark and the beam in it: one fixed layer that is only ever moved.
//
// The beam is painted once, into a small canvas with a hole in the middle; four
// black walls around it cover the rest of the screen. Following the pointer is a
// transform on that layer, so the page below is never painted again. The loop
// stops as soon as the beam has arrived.
import { still } from '../../redesign/motion'
import { startPoint } from './lights'
import './flashlight.css'

const SIZE = 512       // pixels of the painted beam
const ROOM = 1.15      // the canvas is this much wider than the beam
const LAG = 75         // ms: how far the hand is behind
const ABOVE_FINGER = 46

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
const bump = (r, at, wide) => Math.exp(-(((r - at) / wide) ** 2))

/** A cheap torch: a hot spot a little off the middle, a darker ring, a brighter one, an edge that is not quite round. */
function paintBeam(canvas) {
  canvas.style.color = 'var(--cat-ai)'
  const amber = getComputedStyle(canvas).color.match(/[\d.]+/g).map(Number)
  const warm = [0, 1, 2].map((i) => amber[i] + (255 - amber[i]) * 0.42)
  const night = document.documentElement.dataset.theme !== 'light' // a dark wall needs more light on it than paper
  const [glow, spot] = night ? [0.085, 0.17] : [0.1, 0.16]

  const wobble = Float32Array.from({ length: 721 }, (_, i) => { const a = (i / 720) * Math.PI * 2; return 1 + 0.012 * Math.sin(3 * a + 1) + 0.009 * Math.sin(5 * a + 0.4) + 0.005 * Math.sin(9 * a) })
  const g = canvas.getContext('2d')
  const image = g.createImageData(SIZE, SIZE), out = image.data
  for (let y = 0, i = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++, i += 4) {
      const dx = (x / SIZE - 0.5) * 2 * ROOM, dy = (y / SIZE - 0.5) * 2 * ROOM
      const r = Math.hypot(dx, dy) * wobble[Math.round((Math.atan2(dy, dx) / Math.PI + 1) * 360)]
      const hot = bump(Math.hypot(dx - 0.05, dy + 0.06), 0, 0.2)
      const light = (1 - smooth(0.5, 1, r)) ** 1.5 * (0.88 + 0.12 * hot - 0.07 * bump(r, 0.42, 0.1) + 0.05 * bump(r, 0.62, 0.05))
      const tint = glow + spot * hot + 0.03 * bump(r, 0.62, 0.06)
      const alpha = 1 - (1 - tint) * light // first the warm light on the page, then the dark over both
      const c = alpha ? (tint * light) / alpha : 0
      const grain = r < 1 ? (Math.random() - 0.5) * 3 : 0 // without it the soft edge shows steps
      out[i] = warm[0] * c + grain; out[i + 1] = warm[1] * c + grain; out[i + 2] = warm[2] * c + grain
      out[i + 3] = r < 1 ? alpha * 255 + grain : 255
    }
  }
  g.putImageData(image, 0, 0)
}

export function startLamp() {
  const calm = still()
  const layer = document.createElement('div')
  layer.className = 'lamp'
  layer.dataset.lamp = ''
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = '<div class="lamp-beam"><canvas></canvas><i></i><i></i><i></i><i></i></div><div class="lamp-off"></div>'
  const [beam, cover] = layer.children
  const canvas = beam.firstChild
  canvas.width = canvas.height = SIZE
  document.body.append(layer)
  paintBeam(canvas)

  let w = 0, h = 0, reach = 0, raf = 0, last = 0
  let held = false
  let led = null // the element the keyboard is on, while it leads the light
  const at = { x: 0, y: 0, k: 1 }, to = { x: 0, y: 0, k: 1 }

  const place = () => {
    // Held from below the screen: the further away, the longer the spot of light.
    const dx = at.x - w / 2, dy = at.y - h * 1.25
    const long = 1 + 0.3 * clamp(Math.hypot(dx, dy) / (h * 1.4), 0, 1)
    beam.style.transform = `translate3d(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px,0) rotate(${Math.atan2(dy, dx).toFixed(3)}rad) scale(${(at.k * long).toFixed(3)},${at.k.toFixed(3)})`
  }
  const frame = (now) => {
    const step = calm ? 1 : 1 - Math.exp(-Math.min(now - last, 50) / LAG)
    last = now
    const want = to.k * (held ? 1.35 : 1)
    at.x += (to.x - at.x) * step; at.y += (to.y - at.y) * step; at.k += (want - at.k) * step * 0.8
    const there = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) < 0.3 && Math.abs(want - at.k) < 0.004
    if (there || calm) { at.x = to.x; at.y = to.y; at.k = want }
    place()
    raf = there || calm ? 0 : requestAnimationFrame(frame)
  }
  const go = (x, y, k = 1) => {
    to.x = clamp(x, 0, w); to.y = clamp(y, 0, h); to.k = k
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) }
  }
  const nudge = () => go(to.x, to.y, to.k)

  /* ── who leads the light: pointer, finger or keyboard ── */
  const move = (e) => { if (e.pointerType !== 'touch') { led = null; go(e.clientX, e.clientY) } }
  const finger = (e) => { const t = e.touches[0]; led = null; held = false; go(t.clientX, t.clientY - ABOVE_FINGER, 1.1) }
  const lead = () => {
    if (!led?.isConnected) return
    const r = led.getBoundingClientRect()
    // Wide enough for the whole of it; a large one gets the light on its beginning.
    const half = Math.max(Math.min(r.width, w * 0.6), Math.min(r.height, h * 0.6)) / 2
    go(r.left + Math.min(r.width / 2, w * 0.3), r.top + Math.min(r.height / 2, h * 0.3), clamp((half * 1.5) / reach, 1, 2))
  }
  const focus = (e) => { if (e.target.matches?.(':focus-visible')) { led = e.target; requestAnimationFrame(lead) } }
  const press = (e) => { if (e.pointerType !== 'touch') { held = true; nudge() } }
  const release = () => { if (held) { held = false; nudge() } }
  const leave = (e) => { if (e.target === window) release() } // not when a field loses the focus

  const measure = () => {
    w = document.documentElement.clientWidth; h = window.innerHeight
    reach = clamp(Math.min(w, h) * 0.44, 165, 400)
    beam.style.setProperty('--reach', `${reach * ROOM}px`)
    go(to.x, to.y, to.k); lead()
  }
  const repaint = () => paintBeam(canvas)

  const on = [
    [window, 'pointermove', move], [window, 'pointerdown', press], [window, 'pointerup', release], [window, 'pointercancel', release],
    [window, 'touchstart', finger], [window, 'touchmove', finger],
    [window, 'keydown', press], [window, 'keyup', release], [window, 'blur', leave],
    [document, 'focusin', focus], [window, 'scroll', lead], [window, 'resize', measure], [window, 'themechange', repaint],
  ]
  on.forEach(([t, name, fn]) => t.addEventListener(name, fn, { capture: true, passive: true }))

  measure()
  const [x, y] = startPoint() ?? [w / 2, h * 0.42]
  at.x = to.x = x; at.y = to.y = y
  place()
  if (document.activeElement?.matches(':focus-visible')) focus({ target: document.activeElement })

  // The light goes, a moment of nothing, then the torch comes on, not quite at once.
  if (!calm) {
    layer.animate([{ opacity: 0 }, { opacity: 1 }], 90)
    cover.animate([{ opacity: 1 }, { opacity: 1, offset: 0.58 }, { opacity: 0.35, offset: 0.62 }, { opacity: 0.95, offset: 0.74 }, { opacity: 0 }], 620)
  }

  return () => {
    cancelAnimationFrame(raf)
    on.forEach(([t, name, fn]) => t.removeEventListener(name, fn, { capture: true }))
    const gone = () => layer.remove()
    if (calm) gone()
    else layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out', fill: 'forwards' }).finished.then(gone, gone)
  }
}
