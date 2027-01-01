// One WebGL context for all the small scenes of the rooms: tables, seats, lists,
// the dressing room, the podium. Each scene is drawn there and copied into a plain
// canvas of its own, so a page can show as many as it likes.
//
//   const v = show(canvas, set, { live, onDraw })     v.live(on)  v.dirty()  v.stop()
//   const stop = photo(canvas, key, w, h, makeSet, onDraw)    one picture, kept for the next time
//
// set = { scene, camera, ready, update(dt, now), fit(aspect), dispose() }
//
// Nothing is drawn while a canvas is off the screen or the tab is in the background.
// If the frames come late, each scene is drawn less often, the page stays smooth.
// When the browser loses its graphics process, everything is drawn again by itself. What
// is painted only once, finished pictures and textures, has to outlive that: with PLAIN it
// lies in the page's own memory. A WebGL picture drawn there would take it away again, so
// pictures are put in as bytes.
import { ACESFilmicToneMapping, CanvasTexture, EquirectangularReflectionMapping, PCFSoftShadowMap, SRGBColorSpace, WebGLRenderer } from 'three'
import { whenSmooth } from '../../effects/afterPaint.js'

const KEPT = 90          // finished pictures
const IDLE = 20_000      // ms after which the context is given back
const SLOW = 23, FAST = 18 // ms between frames: draw less often above, more often below
export const PLAIN = { willReadFrequently: true }
const AGAIN = 500, TRIES = 8 // ms until the next try without a context, and tries for one picture

let renderer = null, worked = false, broken = false, pause = 0, rest = 0, W = 0, H = 0
const views = new Set()
const pictures = new Map(), jobs = []

export const works = () => !broken

/** What polished things reflect: a warm room with a window and two lamps, painted here. */
let room = null
export function shine() {
  if (room) return room
  const c = document.createElement('canvas')
  c.width = 512; c.height = 256
  const g = c.getContext('2d', PLAIN), sky = g.createLinearGradient(0, 0, 0, 256)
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
  if (renderer || broken || pause) return renderer
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  } catch {
    // Where it worked before, the graphics process is only starting anew.
    if (worked) pause = setTimeout(() => { pause = 0; wake() }, AGAIN)
    else broken = true
    return null
  }
  worked = true
  renderer.debug.checkShaderErrors = false // a lost context has no log, and three stumbles over that
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFSoftShadowMap
  const mine = renderer
  mine.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (mine === renderer) lost() })
  return renderer
}
function lost() {
  close()
  for (const v of views) v.drawn = false
  wake()
}
function close() {
  renderer?.dispose()
  renderer?.forceContextLoss()
  renderer = null
  W = H = 0
}
const sleepSoon = () => { clearTimeout(rest); rest = setTimeout(() => { if (!views.size && !jobs.length) close() }, IDLE) }

/** False when there is no context at the moment. */
function paint(set, w, h, to) {
  if (!open()) return false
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
  return true
}

// ── the loop ────────────────────────────────────────────────────────
let frame = 0, last = 0, count = 0, late = 0, seen = 0, every = 1
// While the page opens, the graphics card is busy with it, and the first scene would wait for that.
let free = false, asked = false
const wake = () => {
  if (!asked) { asked = true; whenSmooth(() => { free = true; wake() }) }
  if (!free) return
  if (!frame && !document.hidden) { last = 0; frame = requestAnimationFrame(tick) }
}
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
    v.drawn = paint(v.set, v.w, v.h, v.canvas)
    if (v.drawn) v.onDraw?.()
  }
  const job = jobs.shift()
  if (job) job()
  if (!frame && (more || jobs.length)) frame = requestAnimationFrame(tick)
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
  const box = new ResizeObserver(size), eye = new IntersectionObserver((all) => { v.seen = all.at(-1).isIntersecting; if (v.seen) wake() }, { rootMargin: '120px' })
  const dirty = () => { v.drawn = false; wake() }
  box.observe(canvas)
  eye.observe(canvas)
  canvas.addEventListener('contextrestored', dirty)
  size()
  views.add(v)
  Promise.resolve(set.ready).then(() => { v.here = true; wake() }, () => {})
  return {
    live(on) { v.moving = on; if (on) wake() },
    dirty,
    stop() { views.delete(v); box.disconnect(); eye.disconnect(); canvas.removeEventListener('contextrestored', dirty); set.dispose?.(); sleepSoon() },
  }
}

/** What is in this canvas, in one to keep; null when there is nothing in it. */
function kept({ width, height }, g) {
  const image = g.getImageData(0, 0, width, height), { data } = image
  for (let i = 3; i < data.length; i += 4) {
    if (!data[i]) continue
    const c = document.createElement('canvas')
    c.width = width; c.height = height
    c.getContext('2d', PLAIN).putImageData(image, 0, 0)
    return c
  }
  return null
}

function picture(key, w, h, makeSet) {
  const name = `${key} ${w}x${h}`, known = pictures.get(name)
  if (known) { pictures.delete(name); pictures.set(name, known); return known }
  clearTimeout(rest)
  const set = makeSet()
  const done = Promise.resolve(set.ready).then(() => new Promise((ok, no) => {
    let left = TRIES
    const ask = () => { jobs.push(job); wake() }
    // The browser says some time later that a context is lost. Until then everything seems to
    // work and nothing is drawn, so what came out is looked at.
    const job = () => {
      const c = document.createElement('canvas'), good = paint(set, w, h, c) ? kept(c, c.getContext('2d')) : null
      if (!good && !broken && --left) { if (renderer) lost(); setTimeout(ask, AGAIN); return }
      set.dispose?.()
      sleepSoon()
      if (good) ok(good); else no(new Error('no picture'))
    }
    ask()
  }))
  done.catch(() => pictures.delete(name))
  pictures.set(name, done)
  if (pictures.size > KEPT) pictures.delete(pictures.keys().next().value)
  return done
}

/** Puts it into the canvas as soon as it is there. */
export function photo(canvas, key, w, h, makeSet, onDraw) {
  let on = true
  picture(key, w, h, makeSet).then((c) => {
    if (!on) return
    canvas.width = w; canvas.height = h
    canvas.getContext('2d', PLAIN).drawImage(c, 0, 0)
    onDraw?.()
  }, () => {})
  return () => { on = false }
}
