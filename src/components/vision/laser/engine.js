// The running light: hands go in, a picture and a sound come out. No React here.
//
//   const it = makeEngine({ box, video, painting, onSay })   its canvas goes into the box
//   it.show('painting' | 'puppets' | 'camera')   what the light plays on
//   it.camera(); it.flip(); it.stopCamera()      inside a press
//   it.look(key); it.sound(on); it.wake()
//   it.photo() → Promise<Blob>
//   it.close()
//
// onSay(what) tells the page about changes: { camera, reason, part, hint, mirrored }.
import { getTier } from '../../../lib/perfTier'
import { onto, openHands } from '../../../lib/hands'
import { PAINTED } from '../handReading'
import { makeHum } from './hum'
import { openPainter } from './light'
import { lookOf } from './looks'
import { openPlain } from './plain'
import { makeLight } from './rules'
import { makePuppets, veinsOf } from './sources'
import { makeDust } from './sparks'

const PAINT = { w: 1280, h: 800, eye: { x: 0.445, y: 0.52 } }      // the painting, and where the two hands meet in it
// How dark the room is, how much the beams light it up, and how much a fingertip glows from inside.
const ROOM = { painting: [0.085, 0.3, 1.6], puppets: [0.016, 0.6, 0], camera: [0.13, 0.3, 1.6] }
const WAIT = 70                                     // ms a camera picture may wait for its answer
const AWAY = 15000                                  // ms a hidden tab keeps the camera while the model loads
const SHARP = [1, 0.8, 0.62, 0.48]
const NONE = { beams: [], tips: [], charges: [], events: [], rings: [], trails: [], hum: { level: 0, near: 0, charge: 0 }, count: 0 }

const painted = Object.values(PAINTED).map((points, i) => ({
  id: i + 1, side: i ? 'right' : 'left', points, palm: points[9], pinching: false, gesture: null,
  size: Math.hypot((points[9].x - points[0].x) * (PAINT.w / PAINT.h), points[9].y - points[0].y) * 1.25,
}))

export function makeEngine({ box, video, painting, onSay }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const light = makeLight(), dust = makeDust(), hum = makeHum(), puppets = makePuppets()
  let canvas, painter
  const sheet = (open) => { canvas?.remove(); canvas = Object.assign(document.createElement('canvas'), { className: 'laser-light' }); canvas.setAttribute('aria-hidden', 'true'); painter = open(canvas); box.prepend(canvas) }
  sheet(openPainter)
  if (!painter) sheet(openPlain)

  let mode = 'painting', look = lookOf('prism'), W = 1, H = 1, seen = true, frame = 0, before = 0, closed = false
  let room = [0, 0, 0], grown = 0, lift = 1, answered = -1, heardAt = -1e9, shown = -1, turned = 0, bright = 0.5, watch = 0, hands = null, mirrored = true
  let level = getTier() === 'low' ? 2 : getTier() === 'mid' ? 1 : 0, times = [], calm = 0, lure = { x: 0, y: 0, pull: 0, want: 0 }
  let said = {}, hint = null, hintAt = 0, away = 0, clock = 0, keepPainting = true, rest = 0, pinched = false, settled = 0
  const stats = { late: 0, pictures: 0 }

  const say = (more) => { if (Object.entries(more).some(([k, v]) => said[k] !== v)) onSay?.(said = { ...said, ...more }) }

  function measure() {
    W = box.clientWidth || 1; H = box.clientHeight || 1
    const sharp = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))) * SHARP[level]
    painter.size(W, H, sharp)
    dust.limit([1, 0.7, 0.45, 0.25][level])
  }

  // The painting covers the stage, moved so that the light has the upper half and
  // the words the lower one. Upright it ends above the words, in the dark; on a low
  // and wide stage it starts further right, so that no light runs through the words.
  // Once they are gone it takes the whole stage.
  function paintingAt() {
    const place = (tall, low) => {
      const k = tall ? Math.max(W / PAINT.w, (0.72 * H) / PAINT.h) : Math.max(W / PAINT.w, H / PAINT.h) * 1.16
      const w = PAINT.w * k, h = PAINT.h * k, put = (at, eye, size, room) => Math.min(0, Math.max(room - size, at * room - eye * size))
      return { x: low ? 0.1 * W : put(H > W * 1.05 ? 0.5 : 0.56, PAINT.eye.x, w, W), y: tall ? Math.min(0, 0.27 * H - PAINT.eye.y * h) : put(0.35, PAINT.eye.y, h, H), w, h }
    }
    const a = place(H > W * 1.05, H < W * 0.6), b = place(false, false), rect = Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * grown]))
    return { rect, at: (p) => ({ x: rect.x + p.x * rect.w, y: rect.y + p.y * rect.h }) }
  }
  function cameraAt() {
    const at = onto(box, video), a = at({ x: 0, y: 0 }), b = at({ x: 1, y: 1 })
    return { rect: { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }, at }
  }

  // Which camera picture to show: the newest one whose hands are known, so that
  // light and hand belong to the same moment. A slow tracker is not waited for;
  // then the newest is shown and the light looks ahead.
  function choose(now) {
    const kept = painter.kept(), newest = kept[kept.length - 1]
    if (newest === undefined) return -1
    if (painter.kind === 'plain' || now - heardAt > 600) return (shown = newest)
    const known = kept.filter((t) => t <= answered + 0.5), next = known.filter((t) => t > shown)
    if (next.length > 2) { shown = next[next.length - 2]; turned = now }
    else if (next.length && (shown < 0 || now - turned >= 0.75 * Math.min(40, next[0] - shown))) { shown = next[0]; turned = now }
    if (newest - shown > WAIT) shown = kept.find((t) => newest - t <= WAIT) ?? newest
    return shown
  }

  function tell(now, scene) {
    if (mode !== 'camera' || said.camera !== 'running') return
    if (scene.events.some((e) => e.kind === 'release')) pinched = true
    const want = bright < (scene.count ? 0.05 : 0.17) ? 'dark' : scene.count > 1 ? (pinched ? null : 'pinch') : scene.count === 1 ? 'one' : 'none'
    if (want !== hint) { hint = want; hintAt = now }
    const since = now - hintAt
    if (want === 'pinch') { say({ hint: since > 6000 && since < 14000 ? want : null }); return }
    if (!want || since > (want === 'one' ? 2600 : 1300)) say({ hint: want })
  }

  function step(now, dt, real = true) {
    grown += ((mode === 'puppets' ? 1 : 0) - grown) * (still.matches ? 1 : 1 - Math.exp(-dt / 0.3))
    const wide = mode === 'camera' ? cameraAt() : mode === 'puppets' ? { ...paintingAt(), at: (p) => ({ x: p.x * W, y: p.y * H }) } : paintingAt()
    let T = now, veins
    if (mode === 'painting') light.feed({ t: now, hands: painted }, now)
    else if (mode === 'puppets') { const two = puppets.look(now, W / H, !still.matches); light.feed({ t: now, hands: two }, now); veins = two.flatMap((h) => veinsOf(h, wide.at)) }
    else T = choose(now)
    const scene = mode === 'camera' && said.camera !== 'running' ? NONE : light.step(now, T, wide.at, H)
    if (!still.matches) dust.step(scene, look, dt)
    else scene.rings.forEach((r) => { r.r = r.size * 1.6 })          // a glow that fades instead of a wave
    room = room.map((v, i) => v + (ROOM[mode][i] - v) * (1 - Math.exp(-dt / 0.35)))
    // In a dim room the picture is made brighter, or the visitor would not see their own hands.
    lift += ((mode === 'camera' ? Math.min(5, Math.max(1, 0.3 / Math.max(0.03, bright))) : 1) - lift) * (1 - Math.exp(-dt / 0.6))
    lure.pull += (lure.want - lure.pull) * (1 - Math.exp(-dt / 0.12))
    if (!still.matches) clock += dt
    painter.draw(scene, { look, dust: still.matches ? null : dust, veins, rect: wide.rect, mirrored: mode === 'camera' && mirrored, dark: room[0], lit: room[1], lamp: room[2], lift, time: still.matches ? 2.2 : clock, T: mode === 'camera' ? T : 0, lure: mode === 'painting' ? lure : null })
    if (real) { if (mode === 'painting') hum.hush(); else hum.follow(scene.hum, scene.events); tell(now, scene) }
    engine.scene = scene; engine.T = T; engine.at = wide.at
    stats.pictures++
  }

  // A machine that can't keep up gets a coarser picture and less dust.
  function judge(gap, now) {
    if (said.camera === 'asking' || said.camera === 'loading' || now < settled) { times = []; return }      // the model is being built
    times.push(gap)
    if (times.length < 50) return
    const mean = times.reduce((a, b) => a + b, 0) / times.length, late = times.filter((t) => t > 24).length
    times = []
    if ((mean > 19.5 || late > 9) && level < 3) { level++; calm = 0; measure() }
    else if (late === 0 && ++calm > 24 && level > 0 && calm < 1000) { level--; calm = 1000; measure() }       // one try back up, after 20 s
  }

  const moving = () => !closed && seen && !document.hidden
  function loop(now) {
    frame = 0
    if (!moving()) { before = 0; return }
    // Without motion the painting is drawn again only when something was changed.
    if (still.matches && mode === 'painting' && rest-- < 0) { before = 0; return }
    frame = requestAnimationFrame(loop)
    if (before && now - before < 5) return                       // screens above 200 pictures a second
    const gap = before ? now - before : 16
    before = now
    if (gap < 250) judge(gap, now)
    step(now, Math.min(gap, 100) / 1000)
  }
  const go = () => { rest = 70; if (!frame && moving()) { before = 0; times = []; frame = requestAnimationFrame(loop) } }

  function show(next) {
    if (mode === next) return go()
    mode = next
    light.clear(); hint = null; shown = answered = -1
    if (next === 'camera') { painter.forget(); keepPainting = true } else if (keepPainting) bring()
    say({ hint: null })
    go()
  }
  function bring() {
    if (!painting.complete || !painting.naturalWidth) { painting.addEventListener('load', bring, { once: true }); return }
    if (closed || mode === 'camera') return
    painter.forget(); painter.keep(painting, 0); keepPainting = false
    go()
  }

  // ── the camera ──
  const film = (now) => { if (!hands) return; painter.keep(video, now); watch = video.requestVideoFrameCallback(film) }
  function endCamera(state, reason) {
    hands?.stop(); hands = null
    video.cancelVideoFrameCallback?.(watch)
    hum.hush()
    say({ camera: state, reason, part: undefined, hint: null })
  }
  function camera() {
    if (hands) return
    say({ camera: 'asking', reason: undefined, part: undefined })
    let mine = null
    mine = hands = openHands({
      video, hands: 2,
      onState(state, reason, part) {
        if (mine && mine !== hands) return
        settled = performance.now() + 2500
        if (state === 'error') { endCamera('error', reason); show('painting'); return }
        if (state === 'loading' || state === 'running') { mirrored = hands?.mirrored ?? true; show('camera') }
        say({ camera: state, reason, part, mirrored })
      },
      onFrame(f) {
        heardAt = performance.now(); answered = f.t; bright = f.light; mirrored = f.mirrored
        if (!video.requestVideoFrameCallback) painter.keep(video, f.t)
        light.feed(f, heardAt)
        engine.frame = f
      },
    })
    if (video.requestVideoFrameCallback) watch = video.requestVideoFrameCallback(film)
  }

  // Once it runs, lib/hands switches the camera off in a hidden tab and on again; here it is the time before.
  const hide = () => {
    clearTimeout(away)
    if (document.hidden) { hum.hush(); if (hands && said.camera !== 'running') away = setTimeout(() => { if (hands) { endCamera('away'); show('painting') } }, AWAY) } else go()
  }
  const sizes = new ResizeObserver(() => { measure(); if (still.matches) go() })
  const eye = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; if (seen) go(); else hum.hush() })
  sizes.observe(box); eye.observe(box)
  document.addEventListener('visibilitychange', hide)
  settled = performance.now() + 1500
  measure(); bring()

  const inPicture = (e) => { const r = box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const share = (p) => ({ x: p.x / W, y: p.y / H })                // hands without a camera live on the stage itself

  const engine = {
    show, camera,
    stopCamera(next = 'painting') { endCamera('off'); show(next) },
    async flip() { if (!hands) return; painter.forget(); shown = answered = -1; light.clear(); await hands.flip(); mirrored = hands?.mirrored ?? true; say({ mirrored }) },
    look(key) { look = lookOf(key); hum.look(key); go() },
    sound: (on) => hum.set(on),
    wake: () => hum.wake(),
    pointer: {
      move(e) { go(); const p = inPicture(e); if (mode === 'painting') Object.assign(lure, p, { want: e.pointerType === 'touch' ? 0 : 1 }); else if (mode === 'puppets') { const s = share(p); puppets.move(e.pointerId, s.x, s.y) } },
      down(e) { go(); const p = inPicture(e); if (mode === 'painting') light.ring(p.x, p.y, Math.min(W, H) * 0.14, 0.5); else if (mode === 'puppets') { const s = share(p); puppets.press(e.pointerId, s.x, s.y) } },
      up(e) { if (mode === 'puppets') puppets.lift(e.pointerId) },
      leave() { lure.want = 0; go() },
      nudge: puppets.nudge, pinch: puppets.pinch,
    },
    /** What is on the stage right now, camera and light, as a file for the visitor. */
    photo() {
      const now = performance.now()
      step(now, 0, false)
      return new Promise((done) => canvas.toBlob(done, 'image/png'))
    },
    close() {
      closed = true
      cancelAnimationFrame(frame); clearTimeout(away)
      hands?.stop(); hands = null
      video.cancelVideoFrameCallback?.(watch)
      sizes.disconnect(); eye.disconnect()
      document.removeEventListener('visibilitychange', hide)
      hum.close(); painter.close(); canvas.remove()
    },
    stats: () => ({ ...stats, level, kind: painter.kind, W, H, dpr: canvas.width / W, on: hands?.on, hum: hum.level() }),
    mode: () => mode,
  }
  return engine
}
