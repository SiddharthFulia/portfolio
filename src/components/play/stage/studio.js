// One WebGL context for all the small scenes of the rooms: tables, seats, lists,
// the dressing room, the podium. Each scene is drawn there and copied into a plain
// canvas of its own, so a page can show as many as it likes.
//
//   const v = show(canvas, set, { live, onDraw })     v.live(on)  v.dirty()  v.stop()
//   const c = await picture(key, w, h, makeSet)       one picture, kept for the next time
//   const stop = lay(c, canvas)                      shows it on the page
//
// set = { scene, camera, ready, update(dt, now), fit(aspect), dispose() }
//
// Nothing is drawn while a canvas is off the screen or the tab is in the background.
// If the frames come late, each scene is drawn less often, the page stays smooth.
import { ACESFilmicToneMapping, CanvasTexture, EquirectangularReflectionMapping, PCFSoftShadowMap, SRGBColorSpace, WebGLRenderer } from 'three'

const KEPT = 90          // finished pictures
const IDLE = 20_000      // ms after which the context is given back
const SLOW = 23, FAST = 18 // ms between frames: draw less often above, more often below

let renderer = null, broken = false, rest = 0, W = 0, H = 0
const views = new Set()
const pictures = new Map(), jobs = []

export const works = () => !broken

/** What polished things reflect: a warm room with a window and two lamps, painted here. */
let room = null
export function shine() {
  if (room) return room
  const c = document.createElement('canvas')
  c.width = 512; c.height = 256
  const g = c.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, '#6b5a78'); sky.addColorStop(0.5, '#3a3048'); sky.addColorStop(1, '#241a22')
  g.fillStyle = sky
  g.fillRect(0, 0, 512, 256)
  g.filter = 'blur(5px)'
  for (const [x, y, w, h, color] of [[60, 40, 70, 62, '#ffffff'], [300, 52, 110, 34, '#ffe1b0'], [430, 60, 40, 70, '#ffc4d6'], [190, 18, 60, 26, '#fff3dc']]) { g.fillStyle = color; g.fillRect(x, y, w, h) }
  room = new CanvasTexture(c)
  room.mapping = EquirectangularReflectionMapping
  room.colorSpace = SRGBColorSpace
  return room
}

function open() {
  if (renderer || broken) return renderer
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch { broken = true; return null }
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); close(); for (const v of views) v.drawn = false; wake() })
  return renderer
}
function close() {
  renderer?.dispose()
  renderer?.forceContextLoss()
  renderer = null
  W = H = 0
}
const sleepSoon = () => { clearTimeout(rest); rest = setTimeout(() => { if (!views.size && !jobs.length) close() }, IDLE) }

function paint(set, w, h, to) {
  if (!open()) return
  if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); renderer.setPixelRatio(1); renderer.setSize(W, H, false) }
  set.fit?.(w / h)
  renderer.setViewport(0, 0, w, h)
  renderer.setScissor(0, 0, w, h)
  renderer.setScissorTest(true)
  renderer.render(set.scene, set.camera)
  if (to.width !== w || to.height !== h) { to.width = w; to.height = h }
  const g = to.getContext('2d')
  g.clearRect(0, 0, w, h)
  g.drawImage(renderer.domElement, 0, H - h, w, h, 0, 0, w, h)
}

// ── the loop ────────────────────────────────────────────────────────
let frame = 0, last = 0, count = 0, late = 0, seen = 0, every = 1
const wake = () => { if (!frame && !document.hidden) { last = 0; frame = requestAnimationFrame(tick) } }
function tick(t) {
  frame = 0
  const dt = last ? Math.min(0.1, (t - last) / 1000) : 0
  last = t
  count++
  if (dt) { late += dt * 1000; seen++ }
  if (seen === 45) {
    const mean = late / seen
    if (mean > SLOW && every < 4) every++
    else if (mean < FAST && every > 1) every--
    late = seen = 0
  }
  let more = false
  for (const v of views) {
    v.due += dt
    if (!v.seen || !v.here || (v.drawn && !v.moving)) continue
    more ||= v.moving
    if (v.drawn && (count + v.n) % every) continue
    v.set.update?.(v.moving ? v.due : 0, t / 1000)
    v.due = 0
    v.drawn = true
    paint(v.set, v.w, v.h, v.canvas)
    v.onDraw?.()
  }
  const job = jobs.shift()
  if (job) job()
  if (more || jobs.length) frame = requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange', wake)

const density = () => Math.min(2, window.devicePixelRatio || 1)
let made = 0
export function show(canvas, set, { live = false, onDraw } = {}) {
  clearTimeout(rest)
  const v = { canvas, set, onDraw, n: made++, moving: live, seen: true, here: false, drawn: false, due: 0, w: 2, h: 2 }
  const size = () => {
    const k = density(), w = Math.max(2, Math.round(canvas.clientWidth * k)), h = Math.max(2, Math.round(canvas.clientHeight * k))
    if (w === v.w && h === v.h) return
    v.w = w; v.h = h; v.drawn = false
    wake()
  }
  const box = new ResizeObserver(size), eye = new IntersectionObserver(([e]) => { v.seen = e.isIntersecting; if (v.seen) wake() }, { rootMargin: '120px' })
  const again = () => { v.drawn = false; wake() }
  box.observe(canvas)
  eye.observe(canvas)
  canvas.addEventListener('contextrestored', again)
  size()
  views.add(v)
  Promise.resolve(set.ready).then(() => { v.here = true; wake() }, () => {})
  return {
    live(on) { v.moving = on; if (on) wake() },
    dirty: again,
    stop() { views.delete(v); box.disconnect(); eye.disconnect(); canvas.removeEventListener('contextrestored', again); set.dispose?.(); sleepSoon() },
  }
}

/** Lays a kept picture on a canvas of the page, and again when the device has lost it. Returns how to stop that. */
export function lay(c, canvas) {
  const draw = () => { canvas.width = c.width; canvas.height = c.height; canvas.getContext('2d').drawImage(c, 0, 0) }
  draw()
  canvas.addEventListener('contextrestored', draw)
  return () => canvas.removeEventListener('contextrestored', draw)
}

export function picture(key, w, h, makeSet) {
  const name = `${key} ${w}x${h}`, known = pictures.get(name)
  if (known) { pictures.delete(name); pictures.set(name, known); return known }
  clearTimeout(rest)
  const set = makeSet()
  const done = Promise.resolve(set.ready).then(() => new Promise((ok) => {
    jobs.push(() => {
      const c = document.createElement('canvas')
      c.getContext('2d', { willReadFrequently: true }) // it stays in the page's own memory: the graphics card may forget it
      paint(set, w, h, c)
      set.dispose?.()
      sleepSoon()
      ok(c)
    })
    wake()
  }))
  done.catch(() => pictures.delete(name))
  pictures.set(name, done)
  if (pictures.size > KEPT) pictures.delete(pictures.keys().next().value)
  return done
}
