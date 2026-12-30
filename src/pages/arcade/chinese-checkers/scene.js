// Chinese Checkers on its place: a star of brass and blue enamel in the middle
// of a great clock of the planets, at night. It draws what the page tells it and
// moves the marbles there; it decides nothing.
//
//   const scene = makeScene(canvas, BOX)
//   scene.set({ game, step, board, move, mine, turn, pick, goals, home, tints, begun, over })
//   scene.think({ from, to })    the computer looks at this move, null: it is done
//   scene.point({ x, y, spot, down, dragged, by })    where the player points
//
// Beside the star stand two pictures of ten stars, one for each side. A marble
// that comes home lights one of them.
//
// In a room (components/play) the star lies on the table of the room: `bare` leaves the
// night out, and `goals` gives every side its goal, { 1: [holes], 2: … } for up to six,
// as somebody sees it whose own goal is the upper point.
import makeBakery from '../../../components/arcade/tabletop/bakery'
import { TAU, calm, chance, inOut, keyMark, lively, soft } from '../../../components/arcade/tabletop/kit'
import makeStage from '../../../components/arcade/tabletop/stage'
import { AI, BOARD, HUMAN, goalOf } from './engine'
import * as paint from './paint'
import * as sounds from './sounds'

const { CUP, FRAMES, POINT } = paint
export const SPOTS = BOARD.nodes.map((n) => [n.x + n.z / 2, n.z * Math.sqrt(3) / 2])
export const BOX = { x: -7.11, y: -8.19, w: 14.22, h: 16.38 }
const HOP_MS = 205, STEP_MS = 215
const SIZE = 0.94 // a marble with its margin
const GLOW = { [HUMAN]: '96 214 255', [AI]: '255 104 120', 3: '112 236 146', 4: '255 208 92', 5: '202 146 255', 6: '230 240 255' }
// Jumps go two holes far, so a marble only ever jumps between holes of one tone.
const TONES = ['#fbbf24', '#34d399', '#c4b1ff', '#e2e8f0']
// The swan and the scorpion: ten stars each, and which of them are joined.
const FIGURES = {
  [HUMAN]: { at: [[0.5, 0.02], [0.49, 0.2], [0.5, 0.4], [0.47, 0.6], [0.49, 0.78], [0.45, 0.97], [0.29, 0.33], [0.06, 0.16], [0.71, 0.36], [0.95, 0.24]], line: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7], [2, 8], [8, 9]] },
  [AI]: { at: [[0.04, 0.05], [0.02, 0.26], [0.1, 0.44], [0.28, 0.27], [0.42, 0.4], [0.5, 0.58], [0.56, 0.78], [0.72, 0.95], [0.92, 0.87], [0.9, 0.67]], line: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]] },
}
const RINGS = [{ r: 6.35, turn: 0.000021 }, { r: 8.75, turn: -0.000014 }, { r: 15.6, turn: 0.000009 }]
// Which ring a planet rides on, where it starts and how large it is.
const PLANETS = [[0, 0.55, 0.95], [1, 2.2, 1.5], [1, 5.6, 1.15]]

export default function makeScene(canvas, box, { bare: room = false, goals: homes = { [HUMAN]: goalOf(HUMAN), [AI]: goalOf(AI) } } = {}) {
  const SIDES = Object.keys(homes).map(Number)
  const bakery = makeBakery(() => new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' }), paint, 'chinese-checkers')
  const pics = {}
  let at = new Array(SPOTS.length).fill(null) // the marbles
  let state = null, shown = {}, point = null, quiet = 0, thought = null, ghost = 0, shake = null
  let back = null, far = null, farAt = -1e9, rings = [], bare = null, rest = null, lain = null, spots = { [HUMAN]: null, [AI]: null }, flying = [], lit = { [HUMAN]: 0, [AI]: 0 }, moving = false, meteors = [], nextMeteor = 5000, twinkles = []
  const comet = { x: 0, y: 0, a: 2.4, tail: [] }

  const glowOf = (rgb) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, `rgb(${rgb} / 1)`); f.addColorStop(0.25, `rgb(${rgb} / 0.5)`); f.addColorStop(0.6, `rgb(${rgb} / 0.12)`); f.addColorStop(1, `rgb(${rgb} / 0)`); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return c }
  const glows = { ...Object.fromEntries(SIDES.map((side) => [side, glowOf(GLOW[side])])), white: glowOf('225 240 255'), gold: glowOf('255 214 130') }
  const glow = (g, kind, x, y, r, a = 1) => { g.globalAlpha = a; g.drawImage(glows[kind], x - r, y - r, r * 2, r * 2); g.globalAlpha = 1 }

  /* ── what stands still ─────────────────────────────────────── */
  const arrange = (view) => {
    if (view.wide) { // between the second ring and the third
      const side = Math.min(view.right, 15.2) - 9.1, plate = 84 * view.dot, w = Math.min(4.6, side * 0.88), h = Math.min(w * 2.1, 8.6, view.h - plate * 2 - 1)
      spots = side > 1.6 ? { [AI]: [-9.1 - (side + w) / 2, -h / 2, w, h], [HUMAN]: [9.1 + (side - w) / 2, -h / 2, w, h] } : { [HUMAN]: null, [AI]: null }
    } else {
      // Between the points of the star above and below there is room at both sides.
      const w = 3.1, h = 3.3
      spots = { [AI]: [view.right - w - 0.5, Math.max(view.top + 0.7, -8.1), w, h], [HUMAN]: [view.right - w - 0.5, Math.min(view.bottom - h - 0.7, 4.9), w, h] }
    }
    twinkles = Array.from({ length: 46 }, (_, i) => ({ x: view.left + chance(i) * view.w, y: view.top + chance(i + 60) * view.h, r: 0.1 + chance(i + 9) ** 3 * 0.34, p: chance(i + 30) * TAU, v: 0.6 + chance(i + 80) }))
    comet.x = view.left + 1; comet.y = view.top + 3
  }
  const paintBack = (view) => {
    const [c, g] = stage.layer(view.w, view.h)
    g.translate(-view.left, -view.top)
    g.imageSmoothingQuality = 'high'
    if (pics.sky) g.drawImage(pics.sky, view.left, view.top, view.w, view.h); else { const f = g.createLinearGradient(0, view.top, 0, view.bottom); f.addColorStop(0, '#0a1238'); f.addColorStop(1, '#152a6c'); g.fillStyle = f; g.fillRect(view.left, view.top, view.w, view.h) }
    back = c
  }
  // The rings of the clock: brass bands with a scale on them. They only turn.
  const paintRings = (view) => {
    rings = RINGS.map(({ r }, n) => {
      if (r - 0.4 > Math.hypot(view.w, view.h) / 2) return null
      const half = r + 0.4, k = Math.min(view.k, 1100 / (half * 2)), c = document.createElement('canvas')
      c.width = c.height = Math.ceil(half * 2 * k)
      const g = c.getContext('2d')
      g.scale(k, k); g.translate(half, half)
      for (const [color, wide, off] of [['rgb(0 0 10 / 0.5)', 0.56, 0.05], ['#6d4416', 0.5, 0], ['#c98f3c', 0.44, -0.012], ['#8c5c22', 0.3, 0]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.arc(off, off, r, 0, TAU); g.stroke() }
      g.strokeStyle = 'rgb(255 236 180 / 0.75)'; g.lineWidth = 0.025
      for (const d of [-0.235, 0.17]) { g.beginPath(); g.arc(0, 0, r + d, 0, TAU); g.stroke() }
      const many = Math.round(r * 12) * 2
      g.strokeStyle = '#ffe6a8'
      g.beginPath()
      for (let i = 0; i < many; i++) { const a = (i / many) * TAU, l = i % 10 === 0 ? 0.26 : i % 5 === 0 ? 0.19 : 0.11; g.moveTo(Math.cos(a) * (r + 0.15), Math.sin(a) * (r + 0.15)); g.lineTo(Math.cos(a) * (r + 0.15 - l), Math.sin(a) * (r + 0.15 - l)) }
      g.stroke()
      for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * TAU; g.fillStyle = i % 3 === n ? '#fff2c8' : '#4f8fe0'; g.strokeStyle = '#5a3610'; g.lineWidth = 0.03; g.beginPath(); g.arc(Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03), i % 3 === n ? 0.1 : 0.075, 0, TAU); g.fill(); g.stroke() }
      return { c, half }
    })
  }
  const starPath = (g) => { g.beginPath(); for (let i = 0; i < 12; i++) { const r = i % 2 ? POINT / Math.sqrt(3) : POINT, a = (i * 30 - 90) * Math.PI / 180; g.lineTo(Math.cos(a) * r, Math.sin(a) * r) } g.closePath() }

  /* ── marbles ───────────────────────────────────────────────── */
  const ball = (g, m, x, y, s) => {
    const pic = pics[`marble${m.side}`], d = SIZE * s
    if (!pic) { g.fillStyle = m.side === HUMAN ? '#3f9cf0' : '#d8344c'; g.beginPath(); g.arc(x, y, 0.44 * s, 0, TAU); g.fill(); return }
    const px = pic.height, f = ((Math.round(m.roll) % FRAMES) + FRAMES) % FRAMES, c = Math.cos(m.dir) * d, q = Math.sin(m.dir) * d
    g.save(); g.transform(c, q, -q, c, x, y); g.drawImage(pic, f * px, 0, px, px, -0.5, -0.5, 1, 1); g.restore()
    if (pics.gloss) g.drawImage(pics.gloss, x - d / 2, y - d / 2, d, d)
  }
  // Glass throws a shadow with its own light in it.
  const cast = (g, m, x, y, z) => {
    const far = SIZE * (1 + z * 0.35), sx = x + 0.09 + z * 0.32, sy = y + 0.12 + z * 0.4
    g.globalAlpha = 0.95 - Math.min(0.5, z * 0.5); g.drawImage(soft, sx - far * 0.56, sy - far * 0.56, far * 1.12, far * 1.12); g.globalAlpha = 1
    g.globalCompositeOperation = 'lighter'; glow(g, m.side, sx + 0.16, sy + 0.18, 0.42 + z * 0.15, 0.75 - Math.min(0.4, z * 0.35)); g.globalCompositeOperation = 'source-over'
  }
  const marble = (side, i) => ({ side, x: SPOTS[i][0], y: SPOTS[i][1], roll: Math.floor(chance(i) * FRAMES), dir: chance(i + 5) * TAU, way: null, up: 0, jig: -9999 })

  // The empty star with its shadow, once for every size. It starts on a whole
  // pixel of the canvas (`corner`), so it is copied and never scaled.
  const EDGE = { x: -7.6, y: -8.5, w: 15.6, h: 17.2 }
  const paintBare = () => {
    const [c, g] = stage.layer(EDGE.w, EDGE.h), view = stage.view, corner = [Math.floor((EDGE.x - view.left) * view.k), Math.floor((EDGE.y - view.top) * view.k)]
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k - corner[0], -view.top * view.k - corner[1])
    g.imageSmoothingQuality = 'high'
    g.save(); g.shadowColor = 'rgb(0 0 12 / 0.8)'; g.shadowBlur = 0.7 * view.k; g.shadowOffsetX = 0.2 * view.k; g.shadowOffsetY = 0.3 * view.k; g.fillStyle = '#14307c'; starPath(g); g.fill(); g.restore()
    if (pics.star) { const w = pics.star.width / pics.star.unit, h = pics.star.height / pics.star.unit; g.drawImage(pics.star, -w / 2, -h / 2, w, h) } else for (const [x, y] of SPOTS) { g.fillStyle = '#7a5520'; g.beginPath(); g.arc(x, y, CUP, 0, TAU); g.fill() }
    if (state.tints) { g.lineWidth = 0.075; SPOTS.forEach(([x, y], i) => { const n = BOARD.nodes[i]; g.strokeStyle = TONES[((n.x & 1) << 1) | (n.y & 1)]; g.beginPath(); g.arc(x, y, CUP + 0.045, 0, TAU); g.stroke() }) }
    bare = c
    Object.assign(bare, { tints: state.tints, corner })
  }

  // The star with everything that lies still on it.
  const paintRest = (still) => {
    if (!bare || bare.tints !== state.tints) paintBare()
    if (!rest || rest.width !== bare.width || rest.height !== bare.height) { rest = document.createElement('canvas'); rest.width = bare.width; rest.height = bare.height }
    const g = rest.getContext('2d'), { k, left, top } = stage.view, [x0, y0] = bare.corner
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.globalCompositeOperation = 'copy'
    g.drawImage(bare, 0, 0)
    g.globalCompositeOperation = 'source-over'
    g.setTransform(k, 0, 0, k, -left * k - x0, -top * k - y0)
    // Cups with a marble that is home shine in its colour.
    for (const side of SIDES) for (const i of homes[side]) if (state.board[i] === side && at[i] && !at[i].way) { const [x, y] = SPOTS[i]; g.globalCompositeOperation = 'lighter'; glow(g, side, x, y, 0.95, 0.8); g.globalCompositeOperation = 'source-over'; g.strokeStyle = `rgb(${GLOW[side]})`; g.lineWidth = 0.05; g.beginPath(); g.arc(x, y, 0.49, 0, TAU); g.stroke() }
    if (state.move && shown.settled) {
      const way = state.move.path.map((i) => SPOTS[i])
      for (const [color, wide] of [['rgb(2 6 30 / 0.75)', 0.15], ['#ffe39a', 0.07]]) {
        g.strokeStyle = color; g.lineWidth = wide; g.lineCap = 'round'
        g.beginPath(); g.arc(...way[0], CUP + 0.03, 0, TAU); g.stroke()
        g.setLineDash([0.02, 0.2]); g.beginPath()
        way.slice(1).forEach(([x, y], i) => { const [a, b] = way[i], l = Math.hypot(x - a, y - b), c = i ? 0 : 0.32; g.moveTo(a + (x - a) / l * c, b + (y - b) / l * c); g.lineTo(x, y) })
        g.stroke(); g.setLineDash([]); g.lineCap = 'butt'
        g.beginPath(); g.arc(...way.at(-1), 0.49, 0, TAU); g.stroke()
      }
    }
    for (const m of still) cast(g, m, m.x, m.y, 0)
    for (const m of still) ball(g, m, m.x, m.y, 1)
  }

  const order = (view) => {
    const half = Math.min(30, view.k * 0.5), w = Math.ceil(view.w * half / 8) * 8, h = Math.ceil(view.h * half / 8) * 8, big = Math.max(40, Math.min(112, Math.ceil(view.k * 1.15 / 8) * 8)), unit = Math.round(Math.min(70, view.k * (view.k < 40 ? 1.25 : 1)) / 4) * 4
    const list = [
      ['star', ['star', unit]],
      ...SIDES.map((side) => [`marble${side}`, ['marble', big, side]]),
      ['gloss', ['gloss', big]],
      ...(room ? [] : [['sky', ['sky', w, h, Math.round(w / view.w * 100) / 100, Math.round(view.left * 100) / 100, Math.round(view.top * 100) / 100]],
        ...[0, 1, 2, 3].map((n) => [`planet${n}`, ['planet', 110, n]])]),
    ]
    const names = new Map(list.map(([as, how]) => [JSON.stringify(how), as]))
    bakery.bake(list.map(([, how]) => how), (_, c, key) => {
      const as = names.get(key)
      if (!as) return
      if (as === 'star') c.unit = unit
      pics[as] = c
      if (as === 'sky') paintBack(stage.view); else if (as === 'star') bare = null
      lain = null; farAt = -1e9
      stage.wake()
    })
  }
  let waiting = 0
  const sized = (view) => {
    queueMicrotask(() => { // stage exists by then
      if (!state) return
      if (!room) { arrange(view); paintBack(view); paintRings(view) }
      bare = null; lain = null; farAt = -1e9
      clearTimeout(waiting)
      if (!Object.keys(pics).length) order(view); else waiting = setTimeout(() => order(stage.view), 160)
      stage.wake()
    })
  }

  /* ── moves ─────────────────────────────────────────────────── */
  const deal = (board, softly) => {
    const t = stage.clock, free = at.filter(Boolean), old = at
    at = new Array(SPOTS.length).fill(null)
    let moved = 0
    board.forEach((v, i) => { if (v && old[i]?.side === v) { at[i] = old[i]; free.splice(free.indexOf(old[i]), 1) } })
    board.forEach((v, i) => {
      if (!v || at[i]) return
      const [x, y] = SPOTS[i], k = free.findIndex((m) => m.side === v), m = k >= 0 ? free.splice(k, 1)[0] : marble(v, i)
      at[i] = m
      if (calm.matches) { m.x = x; m.y = y } else { m.way = { pts: [[m.x, m.y], [x, y]], at: t + (softly ? 0 : Math.random() * 260), ms: softly ? 260 : 430, high: softly ? 0.3 : 1.1, fx: m.roll }; moved++ }
    })
    if (moved && !softly) sounds.sweep(moved)
    quiet = t + (calm.matches ? 0 : softly ? 260 : 700)
    lit = { [HUMAN]: 0, [AI]: 0 }; flying = []; meteors = []; farAt = -1e9
  }
  const play = ({ side, path, pulled }, before) => {
    const t = stage.clock, from = path[0], to = path.at(-1), m = at[from], red = side % 2 === 0
    if (!m) return
    at[from] = null
    at[to] = m
    m.up = 0
    const [ax, ay] = SPOTS[from], [bx, by] = SPOTS[path[1]], jump = Math.hypot(bx - ax, by - ay) > 1.5
    const hops = pulled ? [to] : path.slice(1), ms = pulled ? 90 : jump ? HOP_MS : STEP_MS
    let last = 0
    if (calm.matches) { [m.x, m.y] = SPOTS[to]; sounds.land(red) } else {
      m.way = { pts: [[m.x, m.y], ...hops.map((i) => SPOTS[i])], at: t, ms, high: jump && !pulled ? 0.85 : 0.04, fx: m.roll }
      last = ms * hops.length
      if (!jump && !pulled) sounds.roll(ms)
      hops.forEach((_, i) => sounds.land(red, (ms * (i + 1) - 14) / 1000, pulled ? 0 : i, jump ? 1 : 0.7))
      // The marbles it leaps over feel it.
      if (jump) path.slice(1).forEach((i, n) => { const [x, y] = SPOTS[path[n]], [u, v] = SPOTS[i], over = at.find((o) => o && o !== m && Math.hypot(o.x - (x + u) / 2, o.y - (y + v) / 2) < 0.2); if (over) over.jig = t + (pulled ? 0 : ms * (n + 0.35)) })
    }
    const goal = homes[side]
    if (goal.includes(to) && !goal.includes(from)) {
      const n = before[side] + 1
      sounds.home(n, (last + 60) / 1000)
      flying.push({ side, n, at: t + last, x: SPOTS[to][0], y: SPOTS[to][1] })
    }
    quiet = t + last
  }

  const set = (next) => {
    const first = shown.game === undefined, was = state
    state = next
    if (first) { next.board.forEach((v, i) => { if (v) at[i] = marble(v, i) }); queueMicrotask(() => sized(stage.view)) } else if (shown.game !== next.game) deal(next.board)
    else if (next.step !== shown.step && next.move && !next.back) play(next.move, was.home)
    // After a broken line, a move that was refused, or somebody who has left with their marbles.
    if (room && next.board.some((v, i) => v !== (at[i]?.side ?? 0))) deal(next.board, true)
    if (next.over && !shown.over && !room && lively()) for (let i = 0; i < 16; i++) meteors.push({ at: Math.max(stage.clock, quiet) + 300 + i * 170, x: chance(i + next.step), y: chance(i * 3 + next.step) * 0.7 })
    shown = { game: next.game, step: next.step, over: next.over, settled: false }
    lain = null
    stage.wake()
  }

  /* ── every frame ───────────────────────────────────────────── */
  const poseOf = (m, t) => {
    const w = m.way, pose = { x: m.x, y: m.y, z: 0 }
    if (w) {
      const p = (t - w.at) / w.ms, legs = w.pts.length - 1
      if (p >= legs) { [m.x, m.y] = w.pts[legs]; m.way = null; pose.x = m.x; pose.y = m.y; return pose }
      if (p > 0) {
        const n = Math.floor(p), q = p - n, e = w.high > 0.1 ? q : inOut(q), [ax, ay] = w.pts[n], [bx, by] = w.pts[n + 1]
        pose.x = ax + (bx - ax) * e; pose.y = ay + (by - ay) * e; pose.z = Math.sin(q * Math.PI) * w.high
        m.dir = Math.atan2(by - ay, bx - ax)
        m.roll = w.fx + (n + e) * Math.hypot(bx - ax, by - ay) / (0.44 * TAU) * FRAMES
      }
    }
    return pose
  }
  const starOf = (side, n) => { const s = spots[side]; if (!s) return null; const [u, v] = FIGURES[side].at[n]; return [s[0] + u * s[2], s[1] + v * s[3]] }
  const figures = (g, t, alive) => {
    for (const side of [HUMAN, AI]) {
      if (!spots[side]) continue
      const f = FIGURES[side], n = lit[side], full = n >= 10
      for (const [a, b] of f.line) { const p = starOf(side, a), q = starOf(side, b), on = a < n && b < n; g.strokeStyle = on ? `rgb(${GLOW[side]} / ${full ? 1 : 0.85})` : 'rgb(200 218 255 / 0.42)'; g.lineWidth = on ? 0.075 : 0.035; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke() }
      f.at.forEach((_, i) => {
        const [x, y] = starOf(side, i), on = i < n, beat = alive ? 0.88 + 0.12 * Math.sin(t * 0.003 + i * 1.7) : 1
        if (!on) { g.fillStyle = '#0c1a4c'; g.strokeStyle = 'rgb(214 228 255 / 0.85)'; g.lineWidth = 0.05; g.beginPath(); g.arc(x, y, 0.12, 0, TAU); g.fill(); g.stroke(); return }
        g.globalCompositeOperation = 'lighter'; glow(g, side, x, y, 0.8 * beat); glow(g, side, x, y, 0.5 * beat); g.globalCompositeOperation = 'source-over'
        g.fillStyle = '#fff'; g.beginPath()
        for (let k = 0; k < 8; k++) { const far = k % 2 ? 0.075 : 0.27 * beat, a = k * Math.PI / 4; g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far) }
        g.closePath(); g.fill()
      })
    }
  }

  // Everything behind the star turns so slowly that a few pictures a second do.
  const paintFar = (view, t, alive) => {
    if (!far || far.width !== view.px || far.height !== view.py) { far = document.createElement('canvas'); far.width = view.px; far.height = view.py }
    const g = far.getContext('2d')
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(back, 0, 0)
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)
    if (alive) { g.globalCompositeOperation = 'lighter'; for (const s of twinkles) glow(g, 'white', s.x, s.y, s.r, 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.0014 * s.v + s.p)) ** 2); g.globalCompositeOperation = 'source-over' }
    RINGS.forEach(({ turn }, n) => {
      if (!rings[n]) return
      const { c, half } = rings[n]
      g.save(); g.rotate(t * turn + n); g.globalAlpha = 0.92; g.drawImage(c, -half, -half, half * 2, half * 2); g.restore(); g.globalAlpha = 1
    })
    figures(g, t, alive)
    farAt = t
  }

  const draw = (g, view, t, dt) => {
    if (!state || (!back && !room)) return null
    if (state.over && t > quiet + 700 && lit[state.over.winner] < 10) { lit[state.over.winner] = 10; farAt = -1e9 } // the winner's picture is complete
    const alive = lively(), open = Boolean(state.mine) && t >= quiet
    let busy = false
    if (!room && (t - farAt > (moving ? 240 : 60) || t < farAt)) paintFar(view, t, alive)
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (room) g.clearRect(0, 0, view.px, view.py); else g.drawImage(far, 0, 0)
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)
    PLANETS.forEach(([n, a, s], i) => {
      const pic = pics[`planet${i}`], { r, turn } = RINGS[n], b = t * turn * 5 + a, x = Math.cos(b) * r, y = Math.sin(b) * r
      if (!pic || !rings[n]) return
      const band = (from, color) => { g.save(); g.translate(x, y); g.rotate(-0.45); g.strokeStyle = color; g.lineWidth = 0.13; g.beginPath(); g.ellipse(0, 0, s * 0.86, s * 0.26, 0, from, from + Math.PI); g.stroke(); g.restore() }
      g.globalAlpha = 0.8; g.drawImage(soft, x - s * 0.5 + 0.1, y - s * 0.5 + 0.13, s, s); g.globalAlpha = 1
      if (i === 1) band(Math.PI, 'rgb(236 206 150 / 0.75)')
      g.drawImage(pic, x - s / 2, y - s / 2, s, s)
      if (i === 1) band(0, 'rgb(250 226 176 / 0.9)')
      if (i === 0 && pics.planet3) { const q = t * 0.0007, mx = x + Math.cos(q) * 0.95, my = y + Math.sin(q) * 0.95; g.drawImage(pics.planet3, mx - 0.17, my - 0.17, 0.34, 0.34) }
    })
    if (alive && !room && t > nextMeteor) { meteors.push({ at: t, x: Math.random(), y: Math.random() * 0.6 }); nextMeteor = t + 6000 + Math.random() * 9000 }
    meteors = meteors.filter((m) => t - m.at < 900)
    for (const m of meteors) {
      const p = (t - m.at) / 900
      if (p < 0) continue
      const x = view.left + m.x * view.w + p * 5, y = view.top + m.y * view.h + p * 2.6, l = 2.6 * Math.sin(p * Math.PI), f = g.createLinearGradient(x, y, x - l, y - l * 0.52)
      f.addColorStop(0, `rgb(255 255 255 / ${Math.sin(p * Math.PI)})`); f.addColorStop(1, 'rgb(150 200 255 / 0)')
      g.strokeStyle = f; g.lineWidth = 0.06; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l, y - l * 0.52); g.stroke()
    }

    // Marbles that lie still are part of the picture of the star.
    const goals = open ? state.goals : new Map(), aim = open && point ? goals.get(point.spot) : null, still = [], up = []
    let lies = `${state.tints}${state.step} `
    at.forEach((m, i) => {
      if (!m) return
      const pose = poseOf(m, t), hot = open && point?.spot === i && state.movable.has(i)
      const want = i === state.pick ? 0.4 : i === thought?.from ? 0.26 : hot ? 0.18 : 0
      if (m.up !== want) { m.up = calm.matches ? want : m.up + Math.sign(want - m.up) * Math.min(Math.abs(want - m.up), dt * 0.0045); if (m.up !== want) busy = true }
      if (m.way) busy = true
      pose.z = Math.max(pose.z, m.up)
      const j = (t - m.jig) / 320
      if (j < 1 && j > -1.5) { busy = true; if (j > 0) { pose.y += Math.sin(j * Math.PI * 3) * 0.05 * (1 - j); pose.z += 0.001 } }
      if (shake?.spot === i && t - shake.at < 260) { pose.x += Math.sin((t - shake.at) * 0.06) * 0.06 * (1 - (t - shake.at) / 260); pose.z += 0.001; busy = true }
      if (state.over && m.side === state.over.winner && alive && t > quiet + 300) pose.z = Math.max(pose.z, 0.24 * Math.max(0, Math.sin(t * 0.005 + pose.y * 0.8)))
      if (i === state.pick && open && point?.down && point.dragged) { pose.x = point.x; pose.y = point.y - (point.by === 'touch' ? 1.1 : 0.1); pose.z = 0.55; m.x = pose.x; m.y = pose.y; m.held = true } else if (m.held) {
        if (!m.way) m.way = { pts: [[m.x, m.y], SPOTS[i]], at: t, ms: 170, high: 0.2, fx: m.roll }
        m.held = false; busy = true
      }
      if (pose.z === 0 && !m.way) { still.push(m); lies += `${i}.` } else up.push([m, pose, i])
    })
    shown.settled = t >= quiet
    lies += shown.settled
    if (lies !== lain) { paintRest(still); lain = lies }
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.drawImage(rest, ...bare.corner)
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)

    // Where the marbles have to go: the point across shines while you hold one.
    if (open && (state.pick >= 0 || !state.begun)) {
      const up = room || state.turn === HUMAN ? -1 : 1, beat = alive ? 0.55 + 0.45 * Math.sin(t * 0.004) : 0.8
      const w = POINT / Math.sqrt(3)
      g.strokeStyle = `rgb(${GLOW[state.turn]} / ${0.35 + beat * 0.55})`; g.lineWidth = 0.13; g.lineJoin = 'round'
      g.beginPath(); g.moveTo(-w / 2, up * POINT / 2); g.lineTo(0, up * POINT); g.lineTo(w / 2, up * POINT / 2); g.stroke()
      g.globalCompositeOperation = 'lighter'; glow(g, state.turn, 0, up * POINT * 0.7, 3, beat * 0.3); g.globalCompositeOperation = 'source-over'
    }
    ghost = goals.size ? Math.min(1, ghost + dt / 130) : 0
    if (goals.size && ghost < 1) busy = true
    for (const [i, m] of goals) {
      const [x, y] = SPOTS[i], hot = m === aim, beat = alive && !hot ? 1 + 0.07 * Math.sin(t * 0.005 + x + y) : 1, kind = m.isJump ? 'gold' : 'white'
      g.globalCompositeOperation = 'lighter'; glow(g, kind, x, y, (hot ? 0.95 : 0.72) * beat * ghost); g.globalCompositeOperation = 'source-over'
      g.fillStyle = m.isJump ? '#ffe08c' : '#e8f4ff'; g.beginPath(); g.arc(x, y, (hot ? 0.25 : 0.19) * beat * ghost, 0, TAU); g.fill()
      g.strokeStyle = m.isJump ? '#ffd36a' : '#bfe2ff'; g.lineWidth = 0.055; g.beginPath(); g.arc(x, y, (CUP + 0.06) * ghost, 0, TAU); g.stroke()
    }
    // The way of the jumps to the place you point at.
    if (aim) {
      const way = aim.path.map((i) => SPOTS[i])
      g.beginPath(); g.moveTo(...way[0])
      way.slice(1).forEach(([x, y], n) => { const [a, b] = way[n]; if (aim.isJump) g.quadraticCurveTo((a + x) / 2, (b + y) / 2 - 0.75, x, y); else g.lineTo(x, y) })
      g.lineCap = 'round'
      g.strokeStyle = 'rgb(3 8 36 / 0.7)'; g.lineWidth = 0.24; g.stroke()
      g.strokeStyle = '#fff3c4'; g.lineWidth = 0.13; g.setLineDash([0.02, 0.24]); g.lineDashOffset = alive ? -t * 0.0022 : 0; g.stroke()
      g.setLineDash([]); g.lineDashOffset = 0; g.lineCap = 'butt'
      if (alive) busy = true
    }

    up.sort((a, b) => a[1].z - b[1].z)
    for (const [m, p] of up) cast(g, m, p.x, p.y, p.z)
    for (const [m, p, i] of up) {
      if (i === state.pick || i === thought?.from) { g.globalCompositeOperation = 'lighter'; glow(g, m.side, p.x, p.y - p.z * 0.25, 1.05, 0.9); g.globalCompositeOperation = 'source-over' }
      ball(g, m, p.x, p.y - p.z * 0.25, 1 + p.z * 0.26)
    }
    if (point?.by === 'keys') keyMark(g, ...SPOTS[point.spot], 0.53, 0.53)

    // A marble has come home: a light flies to its star.
    flying = flying.filter((f) => {
      const p = (t - f.at) / 620, to = starOf(f.side, f.n - 1)
      if (p >= 1 || !to || calm.matches) { lit[f.side] = Math.max(lit[f.side], f.n); farAt = -1e9; return false }
      busy = true
      if (p <= 0) return true
      g.globalCompositeOperation = 'lighter'
      for (let k = 0; k < 6; k++) { const e = inOut(Math.max(0, p - k * 0.035)), x = f.x + (to[0] - f.x) * e, y = f.y + (to[1] - f.y) * e - Math.sin(e * Math.PI) * 1.4; glow(g, k ? f.side : 'white', x, y, 0.62 - k * 0.07, 1 - k * 0.14) }
      g.globalCompositeOperation = 'source-over'
      return true
    })

    // The comet looks where the computer looks.
    if (state.computer && !calm.matches) {
      const goal = thought ? SPOTS[thought.to] : null, rx = Math.min(8.4, view.w / 2 - 0.7), ry = Math.min(8, view.h / 2 - 0.7)
      comet.a += dt * 0.00022
      const [gx, gy] = goal ? [goal[0], goal[1] - 0.15] : [Math.cos(comet.a) * rx, Math.sin(comet.a) * ry]
      const k = 1 - (goal ? 0.984 : 0.9965) ** dt
      comet.x += (gx - comet.x) * k; comet.y += (gy - comet.y) * k
      comet.tail.unshift([comet.x, comet.y])
      if (comet.tail.length > 22) comet.tail.length = 22
      if (goal || Math.hypot(gx - comet.x, gy - comet.y) > 0.6) busy = true
      g.globalCompositeOperation = 'lighter'
      const dx = comet.x - comet.tail.at(-1)[0], dy = comet.y - comet.tail.at(-1)[1], go = Math.hypot(dx, dy)
      comet.tail.forEach(([x, y], i) => { if (i && (go > 0.4 || i < 3)) glow(g, AI, x, y, 0.5 * (1 - i / 24), 0.55 * (1 - i / 22)) })
      // At rest its tail points away from the star.
      if (go < 1.2) { const a = Math.atan2(comet.y, comet.x); for (let i = 1; i < 12; i++) glow(g, AI, comet.x + Math.cos(a - 0.4) * i * 0.13, comet.y + Math.sin(a - 0.4) * i * 0.13, 0.4 * (1 - i / 14), 0.45 * (1 - i / 12)) }
      glow(g, AI, comet.x, comet.y, 0.85); glow(g, 'white', comet.x, comet.y, 0.42)
      g.globalCompositeOperation = 'source-over'
    }
    moving = busy
    if (room) return busy ? 'all' : alive && (goals.size || state.over || (open && !state.begun)) ? 'some' : null
    return busy || farAt < 0 ? 'all' : alive ? 'some' : null
  }

  const stage = makeStage(canvas, box, { sized, draw })
  return {
    stage,
    set,
    get pointed() { return point?.by },
    get left() { return Math.max(0, quiet - stage.clock) }, // until the last move has come to rest
    point(p) { point = p; stage.wake() },
    think(move) { thought = move; stage.wake() },
    no(i) { shake = calm.matches ? null : { spot: i, at: stage.clock }; stage.wake() },
    close() { clearTimeout(waiting); stage.close(); bakery.close() },
  }
}
