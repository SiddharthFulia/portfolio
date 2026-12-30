// The hand core without a camera: same hand same id, steady points, the way from
// the picture to the screen, and what a hand is doing. Every hand is made up, so
// every true answer is known.
//
//   node scripts/test-hands.mjs
import { onto } from '../src/lib/hands/fit.js'
import { PINCH_ON, gestureOf, pinchOf, sizeOf, straightness } from '../src/lib/hands/reading.js'
import { makeTracker } from '../src/lib/hands/tracker.js'
import { makeStrokes } from '../src/components/vision/hand/strokes.js'
import { catGesture, hamGesture, lastFace, steady } from '../src/components/vision/gestures.js'

let bad = 0
const ok = (what, right, more = '') => { if (!right) bad++; console.log(`${right ? 'ok  ' : 'BAD '} ${what}${more !== '' ? `  (${more})` : ''}`) }
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

// ── A made-up hand ───────────────────────────────────────────────────────────
// x, y: the palm; size: wrist to middle knuckle in heights of the picture; fingers:
// thumb first, 1 out, 0 folded; pinch: 0 to 1; turn in degrees.
const WIDE = 16 / 9, OPEN = [1, 1, 1, 1, 1], FIST = [0, 0, 0, 0, 0], POINT = [0, 1, 0, 0, 0], PEACE = [0, 1, 1, 0, 0], ROCK = [1, 0, 0, 0, 1], THUMB = [1, 0, 0, 0, 0]
const ROOTS = [[0.34, -0.93], [0, -1], [-0.27, -0.92], [-0.5, -0.76]], LONG = [0.86, 0.95, 0.88, 0.68]
function hand({ x = 0.5, y = 0.5, size = 0.2, fingers = OPEN, pinch = 0, turn = 0, side = 'right', wide = WIDE, sure = 0.95, shake } = {}) {
  const p = [[0, 0]]
  p.push([0.28, -0.22], [0.5, -0.48], ...(fingers[0] ? [[0.68, -0.68], [0.85, -0.85]] : [[0.42, -0.62], [0.2, -0.66]]))
  ROOTS.forEach(([a, b], i) => {
    const l = LONG[i], lean = a * 0.18
    if (fingers[i + 1]) p.push([a, b], [a + lean * 0.4, b - l * 0.42], [a + lean * 0.75, b - l * 0.74], [a + lean, b - l])
    else p.push([a, b], [a, b - 0.3], [a * 0.95, b - 0.02], [a * 0.9, b + 0.2])
  })
  if (pinch) {
    const meet = [0.5, -1.32], to = (q, k) => [q[0] + (meet[0] - q[0]) * k, q[1] + (meet[1] - q[1]) * k]
    p[3] = to(p[3], pinch * 0.5); p[4] = to(p[4], pinch); p[7] = to(p[7], pinch * 0.6); p[8] = to(p[8], pinch)
  }
  const a = (turn * Math.PI) / 180, m = side === 'right' ? -1 : 1
  return {
    side, sure,
    points: p.map(([px, py]) => {
      const u = m * px, v = py + 0.75, j = shake ? [shake(), shake()] : [0, 0]
      return { x: x + ((u * Math.cos(a) - v * Math.sin(a) + j[0]) * size) / wide, y: y + (u * Math.sin(a) + v * Math.cos(a) + j[1]) * size, z: 0 }
    }),
  }
}
const palm = (h) => ({ x: [0, 5, 9, 13, 17].reduce((s, i) => s + h.points[i].x, 0) / 5, y: [0, 5, 9, 13, 17].reduce((s, i) => s + h.points[i].y, 0) / 5 })
const apart = (a, b, wide = WIDE) => Math.hypot((a.x - b.x) * wide, a.y - b.y)
/** Plays film(ms) → [hand]; each(out, ms, truth). 30 pictures a second. */
function play(film, { to = 2000, each, track = makeTracker(), from = 0, wide = WIDE } = {}) {
  let out
  for (let t = from; t <= to; t += 1000 / 30) { const truth = film(t); out = track(truth.filter(Boolean), t, wide); each?.(out, t, truth) }
  return out
}

// ── From the picture to the screen ───────────────────────────────────────────
{
  const screens = [[1366, 768], [1920, 1080], [390, 844], [844, 390]], cameras = [[640, 480], [1280, 720], [720, 1280]]
  let worst = 0, gaps = 0
  for (const [W, H] of screens) for (const [w, h] of cameras) for (const fit of ['cover', 'contain']) {
    const at = onto({ clientWidth: W, clientHeight: H }, { videoWidth: w, videoHeight: h }, fit)
    const k = (fit === 'cover' ? Math.max : Math.min)(W / w, H / h)
    // A square of the camera stays a square, its middle stays the middle.
    const a = at({ x: 0.5, y: 0.5 }), b = at({ x: 0.5 + 100 / w, y: 0.5 }), c = at({ x: 0.5, y: 0.5 + 100 / h })
    worst = Math.max(worst, Math.abs(a.x - W / 2), Math.abs(a.y - H / 2), Math.abs(b.x - a.x - 100 * k), Math.abs(c.y - a.y - 100 * k))
    const o = at({ x: 0, y: 0 }), e = at({ x: 1, y: 1 })
    if (fit === 'cover' ? o.x > 0.01 || o.y > 0.01 || e.x < W - 0.01 || e.y < H - 0.01 : o.x < -0.01 || o.y < -0.01 || e.x > W + 0.01 || e.y > H + 0.01) gaps++
  }
  ok('four screens, three cameras, cover and contain: every point where the picture shows it', worst < 0.01 && !gaps, `${worst.toFixed(4)} px`)
}

// ── What a hand is doing ─────────────────────────────────────────────────────
{
  const poses = { open: OPEN, fist: FIST, point: POINT, peace: PEACE, thumb: THUMB }
  let wrong = [], all = 0
  for (const [name, fingers] of Object.entries(poses)) for (const size of [0.06, 0.2, 0.5]) for (const turn of [-60, 0, 35, 90]) for (const wide of [4 / 3, 16 / 9, 9 / 16]) for (const side of ['left', 'right']) {
    all++
    const got = gestureOf(straightness(hand({ fingers, size, turn, wide, side }).points, wide).map((s) => s > 0.55))
    if (got !== name) wrong.push(`${name} read as ${got} at ${size} ${turn} ${wide.toFixed(2)}`)
  }
  ok('five poses near and far, turned, both hands, in every shape of picture', !wrong.length, `${all - wrong.length} of ${all}${wrong[0] ? `, ${wrong[0]}` : ''}`)
}
{
  const read = [0.05, 0.2, 0.5].flatMap((size) => [4 / 3, 16 / 9, 9 / 16].map((wide) => pinchOf(hand({ pinch: 0.8, size, wide }).points, wide)))
  ok('a pinch reads the same near and far, in every shape of picture', Math.max(...read) - Math.min(...read) < 0.001, read[0].toFixed(2))
  ok('thumb and index tip together pinch, an open hand does not', pinchOf(hand({ pinch: 1 }).points, WIDE) > PINCH_ON && pinchOf(hand().points, WIDE) < 0.1)
  const h = hand({ size: 0.25 })
  ok('the size is wrist to middle knuckle', Math.abs(sizeOf(h.points, WIDE) - 0.25) < 1e-6)
}
{
  const shake = dice(5), noise = () => (shake() - 0.5) * 0.05
  let changes = 0, was = false, first = 0, last = 0
  play((t) => [hand({ pinch: t < 400 ? 0 : t < 800 ? (t - 400) / 400 : t < 1600 ? 1 : t < 2000 ? 1 - (t - 1600) / 400 : 0, shake: noise })], { to: 2600, each: ([h], t) => { if (h && h.pinching !== was) { changes++; was = h.pinching; if (was) first = t; else last = t } } })
  ok('a pinch begins once and ends once, also with a trembling hand', changes === 2 && first < 850 && last > 1650, `${first.toFixed(0)} to ${last.toFixed(0)} ms`)
}

// ── The same hand keeps its id ───────────────────────────────────────────────
/** Who is who: the id of each true hand, and how often it changed. */
function follow(film, opts = {}) {
  const ids = [], seen = [0, 0]; let changes = 0, wrong = 0, sides = 0, all = 0
  play(film, { ...opts, each: (out, t, truth) => {
    const there = truth.map((h, i) => [h, i]).filter(([h]) => h)
    if (t > 60 && out.length !== there.length && !opts.loose) wrong++
    for (const h of out) {
      const [, k] = there.reduce((m, [q, i]) => { const d = apart(palm(q), h.palm, opts.wide); return d < m[0] ? [d, i] : m }, [0.15, -1])      // a held hand belongs to nobody
      if (k < 0) continue
      all++; if (h.side === truth[k].side) sides++
      if (ids[k] && ids[k] !== h.id) changes++
      ids[k] = h.id; seen[k]++
    }
  } })
  return { changes, wrong, ids, sides: sides / all }
}
{
  const ease = (s) => { s = Math.min(1, Math.max(0, s)); return s * s * (3 - 2 * s) }
  const cross = (ms, gap, order, more = {}) => (t) => {
    const k = ease((t - 300) / ms), two = [hand({ x: 0.2 + 0.6 * k, y: 0.5 - gap / 2, side: 'left', ...more }), hand({ x: 0.8 - 0.6 * k, y: 0.5 + gap / 2, side: 'right', ...more })]
    return order(t) ? two : [two[1], two[0]]
  }
  // The model gives the hands in any order, so the list is turned round again and again.
  const order = (t) => Math.floor(t / 33.4) % 2 === 0
  let changes = 0, all = 0
  for (const ms of [250, 500, 1000, 2500]) for (const gap of [0.1, 0.2, 0.4]) {
    let last = []
    const film = cross(ms, gap, order)
    play(film, { to: ms + 900, each: (out, t, truth) => {
      if (out.length < 2) return
      const left = truth.find((h) => h.side === 'left'), mine = out.reduce((m, h) => (apart(h.palm, palm(left)) < apart(m.palm, palm(left)) ? h : m))
      // At the very crossing both are near; it counts who is who before and after.
      if (apart(palm(truth[0]), palm(truth[1])) > 0.3) { if (last[0] && last[0] !== mine.id) changes++; last = [mine.id] }
    } })
    all++
  }
  ok('two hands that cross, slow and fast, close and wide: nobody swaps', changes === 0, `${all} ways, ${changes} swaps`)

  // The model names the wrong side now and then, most of all when hands are close.
  const rnd = dice(11), lie = (h) => (rnd() < 0.12 ? { ...h, side: h.side === 'left' ? 'right' : 'left', sure: 0.6 } : h)
  let start = null, end = null
  play((t) => cross(1000, 0.3, order)(t).map(lie), { to: 1900, each: (out, t) => { if (out.length === 2) { const l = out.reduce((a, b) => (a.palm.x < b.palm.x ? a : b)).id; if (t < 250) start = l; end = l } } })
  ok('also when the model says the wrong side now and then', start && end && start !== end, 'the left one ends right')
}
{
  const { changes, wrong } = follow((t) => [hand({ x: 0.3, side: 'left' }), t > 700 && t < 900 ? null : hand({ x: 0.7 })], { to: 1500, loose: true })
  ok('a hand that is not found for 200 ms comes back as itself', changes === 0 && wrong === 0)

  let held = null, same = true, gone = 0, stays = 0
  play((t) => (t < 700 ? [hand({ x: 0.4 + t / 9000 })] : []), { to: 1500, each: ([h], t) => { if (t >= 700) { if (h) { stays++; if (held && JSON.stringify(h.points) !== held) same = false; held = JSON.stringify(h.points) } else gone ||= t } } })
  ok('a hand that left is gone within 200 ms and nothing stays behind', gone > 700 && gone <= 900, `${(gone - 700).toFixed(0)} ms`)
  ok('until then its points do not move', same && stays > 0)

  const ids = new Set(); play((t) => (t < 500 || t > 1600 ? [hand()] : []), { to: 2200, each: (out) => out.forEach((h) => ids.add(h.id)) })
  ok('after more than a second away it is a new hand', ids.size === 2)

  // The left one leaves; the right one, which stays, must not become the left one.
  const left = follow((t) => [t < 800 ? hand({ x: 0.35, side: 'left' }) : null, hand({ x: 0.6 })], { to: 1800, loose: true })
  ok('the one that stays keeps its id when the other leaves', left.changes === 0 && left.ids[0] !== left.ids[1])
}
{
  let most = 0; play((t) => [hand(), Math.abs(t - 600) < 10 ? hand({ x: 0.85, y: 0.3, size: 0.1 }) : null], { each: (out) => { most = Math.max(most, out.length) } })
  ok('something that looks like a hand in one picture is not shown', most === 1)
  most = 0; play(() => [hand({ sure: 0.9 }), hand({ x: 0.505, sure: 0.7 }), hand({ y: 0.42, size: 0.06, sure: 0.8 })], { each: (out) => { most = Math.max(most, out.length) } })
  ok('one hand found twice, or a small one inside it, is one hand', most === 1)
  most = 0; let took = 0, n = 0
  play(() => [n++ % 3 ? null : hand({ size: 0.2, side: 'left' }), hand({ y: 0.47, size: 0.12, side: 'right' })], { each: (out) => { most = Math.max(most, out.length); if (n > 6 && out[0]?.size < 0.17) took++ } })
  ok('a small wrong hand that takes turns with the real one is not shown', most === 1 && !took, `${took} pictures`)
  let large = 0
  play(() => [hand({ size: 0.13, sure: 0.98 }), hand({ y: 0.55, size: 0.2, sure: 0.7 })], { each: (out) => { most = Math.max(most, out.length); if (out[0]?.size > 0.16) large++ } })
  ok('a doubtful large copy that reaches down the arm does not cover the real hand', most === 1 && !large, `${large} pictures`)
  most = 9; play(() => [0.14, 0.38, 0.62, 0.86].map((x, i) => hand({ x, size: 0.16, side: i % 2 ? 'right' : 'left' })), { each: (out, t) => { if (t > 60) most = Math.min(most, out.length) } })
  ok('four hands are four hands', most === 4)
  const sides = follow(() => [hand({ x: 0.3, side: 'left' }), hand({ x: 0.7 })])
  ok('left and right are told apart', sides.sides === 1 && !sides.wrong)
}

// ── Steady and quick ─────────────────────────────────────────────────────────
{
  const rnd = dice(3), noise = () => (rnd() - 0.5) * 0.06, raw = [], calm = []
  play((t) => { const h = hand({ shake: noise }); raw.push(h.points[8]); return [h] }, { to: 3000, each: ([h], t) => { if (h && t > 500) calm.push(h.points[8]) } })
  const wobble = (list) => { let s = 0; for (let i = 1; i < list.length; i++) s += apart(list[i], list[i - 1]); return s / (list.length - 1) }
  ok('a still hand trembles less than half as much', wobble(calm) < wobble(raw) * 0.5, `${(100 * wobble(calm) / wobble(raw)).toFixed(0)} %`)

  let worst = 0
  play((t) => [hand({ x: 0.5 + 0.3 * Math.sin(t / 400) })], { to: 3000, each: ([h], t, [q]) => { if (h && t > 300) worst = Math.max(worst, apart(h.points[8], q.points[8]) / 0.2) } })
  ok('a hand that waves is followed closely', worst < 0.06, `at most ${(100 * worst).toFixed(1)} % of its size behind`)
}

// ── The gestures of the two pages ────────────────────────────────────────────
// A face in the middle of the picture. ready: a hand as the tracker gives it.
{
  const face = { center: { x: 0.5, y: 0.42 }, mouth: { x: 0.5, y: 0.5 }, width: 0.26, yaw: 0, pitch: 0 }
  const ready = (o) => { const track = makeTracker(); let out; for (let i = 0; i < 4; i++) out = track([hand({ size: 0.15, ...o })], i * 33, WIDE); return out[0] }
  // Where the palm has to be so that the index tip is there.
  const tipAt = (x, y, o) => { const h = ready({ ...o, x: 0.5, y: 0.5 }), t = h.points[8]; return ready({ ...o, x: 0.5 + x - t.x, y: 0.5 + y - t.y }) }
  const show = (read, cases) => { const wrong = Object.entries(cases).filter(([, c]) => c.length).flatMap(([want, list]) => list.map((frame) => [want, read({ face, faceAt: 0, pose: null, ...frame }, WIDE)])).filter(([a, b]) => a !== b); return wrong }

  const away = { x: 0.8, y: 0.55 }
  let wrong = show(catGesture, {
    default: [{ hands: [] }, { hands: [], face: null }],
    sideEyeCat: [{ hands: [], face: { ...face, yaw: 24 } }, { hands: [], face: { ...face, yaw: -24 } }],
    fist: [{ hands: [ready({ ...away, fingers: FIST })] }], rockstar: [{ hands: [ready({ ...away, fingers: ROCK })] }],
    oneFingerUp: [{ hands: [ready({ ...away, fingers: POINT })] }, { hands: [ready({ ...away, fingers: POINT })], face: null }],
    shhh: [{ hands: [tipAt(0.51, 0.5, { fingers: POINT })] }],
    handStretchedOut: [{ hands: [ready(away)] }],
    handCoverFace: [{ hands: [ready({ x: 0.5, y: 0.52 })] }, { hands: [ready({ x: 0.55, y: 0.55 })], faceAt: 400 }],
    twoFingersTogether: [{ hands: [tipAt(0.47, 0.75, { fingers: POINT, side: 'left', turn: 70 }), tipAt(0.53, 0.75, { fingers: POINT, turn: -70 })] }],
    twoHandsOnHead: [{ hands: [ready({ x: 0.4, y: 0.16, side: 'left' }), ready({ x: 0.6, y: 0.16 })] }],
    crashOutCat: [{ hands: [ready({ x: 0.33, y: 0.42, side: 'left' }), ready({ x: 0.67, y: 0.42 })] }],
  })
  ok('ten cats, each for its gesture', !wrong.length, wrong.map(([a, b]) => `${a} read as ${b}`).join(', '))

  const pinched = (o) => ready({ pinch: 1, ...o }), body = (over) => {
    const p = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, seen: 0.95 })), put = { 11: [0.62, 0.72], 12: [0.38, 0.72], 13: [0.68, 0.95], 14: [0.32, 0.95], 15: [0.7, 1.1], 16: [0.3, 1.1], 23: [0.58, 1.2], 24: [0.42, 1.2], ...over }
    for (const [i, [x, y, seen = 0.95]] of Object.entries(put)) p[i] = { x, y, seen }
    return p
  }
  const down = ready({ ...away, fingers: THUMB, turn: -135 }), up = ready({ ...away, fingers: THUMB, turn: 45 })
  wrong = show(hamGesture, {
    default: [{ hands: [] }, { hands: [], pose: body() }], side_eye: [{ hands: [], face: { ...face, yaw: 25 } }], sad: [{ hands: [], face: { ...face, pitch: 22 } }],
    thumbs_up: [{ hands: [up] }], thumbs_down: [{ hands: [down] }], nerd: [{ hands: [ready({ ...away, fingers: POINT })] }], finger_mouth: [{ hands: [tipAt(0.51, 0.52, { fingers: POINT })] }],
    fist_by_head: [{ hands: [ready({ x: 0.64, y: 0.42, fingers: FIST })] }], glasses: [{ hands: [pinched({ x: 0.58, y: 0.42 })] }],
    shy: [{ hands: [ready({ x: 0.4, y: 0.46, side: 'left' }), ready({ x: 0.6, y: 0.46 })] }], thinking: [{ hands: [ready({ x: 0.46, y: 0.62, side: 'left' }), ready({ x: 0.54, y: 0.62 })] }, { hands: [ready({ x: 0.46, y: 0.62, side: 'left', fingers: THUMB }), ready({ x: 0.54, y: 0.62, fingers: THUMB })] }],
    hug: [{ hands: [ready({ x: 0.46, y: 0.85, side: 'left' }), ready({ x: 0.54, y: 0.85 })] }], two_hands: [{ hands: [ready({ x: 0.12, y: 0.6, side: 'left' }), ready({ x: 0.88, y: 0.6 })], pose: null }, { hands: [ready({ x: 0.12, y: 0.4, side: 'left' }), ready({ x: 0.88, y: 0.4 })], pose: body({ 13: [0.8, 0.75], 15: [0.85, 0.5], 14: [0.2, 0.75], 16: [0.15, 0.5] }) }],
    cross_arms: [{ hands: [], pose: body({ 15: [0.47, 0.9], 16: [0.53, 0.9] }) }], bicep: [{ hands: [], pose: body({ 13: [0.75, 0.75], 15: [0.72, 0.5] }) }],
  })
  ok('fifteen hamsters, each for its gesture', !wrong.length, wrong.map(([a, b]) => `${a} read as ${b}`).join(', '))

  const settle = steady(160, 500), seen = []
  for (let t = 0; t < 2000; t += 33) seen.push(settle(t < 400 ? 'default' : t < 1000 ? (Math.floor(t / 33) % 6 ? 'fist' : 'nerd') : 'default', t))
  ok('a gesture has to last before the picture changes, one wrong reading changes nothing', !seen.includes('nerd') && seen.includes('fist') && seen.at(-1) === 'default')
  const restless = steady(160, 500), mixed = ['shy', 'nerd', 'default', 'two_hands']
  let last
  for (let t = 0; t < 2000; t += 33) last = restless(t < 500 ? 'fist' : mixed[Math.floor(t / 33) % 4], t)
  ok('a gesture that is gone does not stay when nothing clear follows', last === 'default')
  const remember = lastFace(1200)
  remember(face, 0)
  ok('a face behind a hand is remembered for a moment, not longer', remember(null, 1000).face === face && remember(null, 1300).face === null)
  const covered = lastFace(1200), over = [ready({ x: 0.5, y: 0.52 })]
  covered(face, 0)
  let there = true
  for (let t = 33; t < 5000; t += 33) there &&= catGesture({ hands: over, ...covered(null, t, over, WIDE) }, WIDE) === 'handCoverFace'
  ok('a hidden face stays hidden as long as the hand is there', there && covered(null, 6400).face === null)
}
// ── The pens of the drawing ──────────────────────────────────────────────────
{
  // A canvas that only remembers how far each line runs in one go.
  globalThis.window = { devicePixelRatio: 1 }; globalThis.ResizeObserver = class { observe() {} disconnect() {} }
  let now = 0; performance.now = () => now
  let jump = 0, x = 0, y = 0
  const go = (a, b) => { jump = Math.max(jump, Math.hypot(a - x, b - y)); x = a; y = b }
  const ctx = { setTransform() {}, clearRect() {}, beginPath() {}, stroke() {}, arc() {}, fill() {}, moveTo(a, b) { x = a; y = b }, quadraticCurveTo(_, __, a, b) { go(a, b) } }
  const canvas = { clientWidth: 800, clientHeight: 500, width: 800, height: 500, getContext: () => ctx }
  let count = 0
  const pen = { color: '#fff', width: 6 }, paper = makeStrokes((n) => { count = n }); paper.attach(canvas)
  for (let i = 0; i <= 60; i++) {
    now = i * 33
    for (const [id, p] of [[1, { x: 100 + i * 10, y: 150 }], [2, { x: 700 - i * 10, y: 160 }]]) if (i) paper.move(id, p); else paper.down(id, p, pen)
  }
  ok('two hands draw across each other: two lines, no jump from one to the other', count === 2 && jump < 25, `longest piece ${jump.toFixed(0)} px`)
  paper.up(1, 'lost'); now += 200; paper.down(1, { x: 715, y: 150 }, pen); now += 33; paper.move(1, { x: 725, y: 150 })
  ok('a hand that was not found for a moment goes on with its line', count === 2)
  paper.up(1, 'lost'); now += 900; paper.down(1, { x: 500, y: 300 }, pen)
  ok('after a longer while it begins a new one', count === 3)
  paper.up(1, 'open'); paper.up(2, 'open'); paper.undo(); paper.undo()
  ok('back takes one line at a time, clear takes all', count === 1 && (paper.clear(), count === 0) && !paper.held.length)
}
console.log(bad ? `${bad} BAD` : 'all right')
process.exit(bad ? 1 : 0)
