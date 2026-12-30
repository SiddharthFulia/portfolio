// Nine Men's Morris on its place: a flagstone in a cloister, late in the day. It
// draws what the page tells it and moves the stones there; it decides nothing.
//
//   const scene = makeScene(canvas, BOX)
//   scene.set({ game, step, board, does, mills, mine, free, pick, take, over, back })    back: a move was refused, the stones go back
//   scene.think(i)    the computer looks at point i, null: it is done
//   scene.point({ x, y, spot, down, dragged, by })    where the player points
//
// `does` is what has just happened: { type: 'place' | 'move' | 'remove', node,
// from, side, mill }. A stone lies on a point, or beside the board in the places
// of its side: from one end those still to be laid, from the other those taken.
//
// In a room (components/play) the stone lies on the table of the room: `bare` leaves
// the cloister out, `you` is the side at the bottom, `plate` how high its name stands, in px.
import makeBakery from '../../../components/arcade/tabletop/bakery'
import { TAU, calm, chance, drop, inOut, keyMark, lively } from '../../../components/arcade/tabletop/kit'
import makeStage from '../../../components/arcade/tabletop/stage'
import { ADJ, AI, HUMAN, MILLS, NODE_POS } from './engine'
import makeLizard from './lizard'
import * as paint from './paint'
import * as sounds from './sounds'

const { RIM } = paint
export const BOX = { x: -RIM, y: -RIM, w: 6 + RIM * 2, h: 6 + RIM * 2 }
const PLACE_MS = 200, SLIDE_MS = 210, FLY_MS = 280, TAKE_MS = 420
const GLOW = { [HUMAN]: '255 150 60', [AI]: '96 150 255' }

export default function makeScene(canvas, box, { bare = false, you = HUMAN, plate: name = 104 } = {}) {
  const other = 3 - you
  const bakery = makeBakery(() => new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' }), paint, 'morris')
  const pics = {}
  let points = new Array(24).fill(null), pool = { [HUMAN]: [], [AI]: [] }, got = { [HUMAN]: [], [AI]: [] } // got: taken by that side
  let state = null, shown = {}, point = null, quiet = 0, looked = null, ghost = 0, shake = null
  let rest = null, lain = null, spots = { [HUMAN]: [], [AI]: [], candle: null }, flares = [], motes = []
  const lizard = makeLizard()

  /* ── where things lie ──────────────────────────────────────── */
  const arrange = (view) => {
    const edge = 6 + RIM
    if (view.wide) {
      const side = -RIM - view.left, plate = name * view.dot, cols = side > 2.7 ? 4 : 3, gap = Math.min(0.78, (side - 0.12) / cols), size = gap * 1.12, rows = Math.ceil(11 / cols)
      const grid = (cx, y, dir) => (side < 0.7 ? [] : Array.from({ length: rows * cols }, (_, i) => [cx + ((i % cols) - (cols - 1) / 2) * gap + (chance(i + cx) - 0.5) * 0.07 * gap, y + dir * Math.floor(i / cols) * gap + (chance(i * 3 + cx) - 0.5) * 0.07 * gap, size]))
      const lx = view.left + side / 2, rx = view.right - side / 2, room = view.h - plate - rows * gap
      const dish = Math.min(2.1, side * 0.85, room * 0.6)
      spots = { [other]: grid(lx, view.top + plate + gap * 0.6, 1), [you]: grid(rx, view.bottom - plate - gap * 0.6, -1), candle: !bare && side > 0.9 ? [rx, view.top + dish * 0.62 + 0.1, dish] : null }
    } else if (bare) spots = { [HUMAN]: [], [AI]: [], candle: null }
    else {
      const high = -RIM - view.top, left = view.left + 196 * view.dot + 0.12, gap = Math.min(0.62, high * 0.36, (view.right - 0.16 - left) / 5), size = gap * 1.12, right = view.right - 0.16 - gap / 2
      const cols = Math.min(6, Math.floor((right - left) / gap + 1.01))
      const grid = (y) => (high < 0.6 ? [] : Array.from({ length: cols * 2 }, (_, i) => [right - Math.floor(i / 2) * gap, y + (i % 2 ? 0.5 : -0.5) * gap, size]))
      const dish = Math.min(1.5, high * 0.8), free = right - gap * 5 - left
      spots = { [AI]: grid(view.top + high * 0.53), [HUMAN]: grid(edge + high * 0.47), candle: high > 1 && free > dish * 0.62 ? [left + free * 0.42, edge + high * 0.47, dish] : null }
    }
    lie()
    if (bare) return
    // The lizard lives on the left and the upper edge of the stone.
    const inset = -0.6, long = 6 - inset * 2
    lizard.settle((s) => (s < long - 0.5 ? [inset, 6 - inset - s] : s < long + 0.5 ? (() => { const a = (s - long + 0.5) * Math.PI / 2; return [inset + 0.5 - Math.cos(a) * 0.5, inset + 0.5 - Math.sin(a) * 0.5] })() : [inset + s - long, inset]), view.wide ? 2.6 : long + 5.4)
    motes = Array.from({ length: 30 }, (_, i) => ({ x: view.left + chance(i) * view.w, y: view.top + chance(i + 50) * view.h, r: 0.012 + chance(i + 90) * 0.022, p: chance(i + 20) * TAU, v: 0.4 + chance(i + 70) }))
  }
  const place = (side, taken, n) => { const l = spots[side]; return l.length ? l[Math.max(0, Math.min(l.length - 1, taken ? l.length - 1 - n : n))] : (bare ? [3, side === you ? stage.view.bottom + 1 : stage.view.top - 1, 0.9] : [side === AI ? 1 : 5, side === AI ? -RIM - 0.9 : 6 + RIM + 0.9, 0.7]) }
  const lie = () => { for (const side of [HUMAN, AI]) { pool[side].forEach((m, n) => { if (!m.way) [m.x, m.y, m.size] = place(side, false, n) }); got[side].forEach((m, n) => { if (!m.way) [m.x, m.y, m.size] = place(side, true, n) }) } }

  /* ── drawing ───────────────────────────────────────────────── */
  const gem = (g, m, x, y, s) => {
    const pic = pics[`gem${m.side}${m.kind}`]
    if (pic) { g.drawImage(pic, x - s / 2, y - s / 2, s, s); return }
    g.fillStyle = m.side === HUMAN ? '#e0602a' : '#2445a8'
    g.beginPath(); g.arc(x, y, 0.4 * s, 0, TAU); g.fill()
  }
  const along = (g, mi, color, wide, from = 0, to = 1) => {
    const [a, b] = [NODE_POS[MILLS[mi][0]], NODE_POS[MILLS[mi][2]]]
    g.strokeStyle = color; g.lineWidth = wide; g.lineCap = 'round'
    g.beginPath(); g.moveTo(a[0] + (b[0] - a[0]) * from, a[1] + (b[1] - a[1]) * from); g.lineTo(a[0] + (b[0] - a[0]) * to, a[1] + (b[1] - a[1]) * to); g.stroke()
    g.lineCap = 'butt'
  }
  // Everything that lies still is one picture.
  const paintRest = (view, still) => {
    if (!rest || rest.width !== view.px || rest.height !== view.py) { rest = document.createElement('canvas'); rest.width = view.px; rest.height = view.py }
    const g = rest.getContext('2d')
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)
    g.imageSmoothingQuality = 'high'
    if (bare) g.clearRect(view.left, view.top, view.w, view.h); else if (pics.floor) g.drawImage(pics.floor, view.left, view.top, view.w, view.h); else { g.fillStyle = '#b98f62'; g.fillRect(view.left, view.top, view.w, view.h) }
    g.save()
    g.shadowColor = 'rgb(38 20 24 / 0.75)'; g.shadowBlur = 0.36 * view.k; g.shadowOffsetX = 0.13 * view.k; g.shadowOffsetY = 0.18 * view.k
    g.fillStyle = '#c9a479'
    g.beginPath(); g.roundRect(-RIM + 0.1, -RIM + 0.1, 5.8 + RIM * 2, 5.8 + RIM * 2, 0.24); g.fill()
    g.restore()
    if (pics.board) g.drawImage(pics.board, -RIM, -RIM, 6 + RIM * 2, 6 + RIM * 2); else { g.strokeStyle = '#5a3d25'; g.lineWidth = 0.06; for (let mi = 0; mi < 16; mi++) along(g, mi, '#5a3d25', 0.06) }
    if (spots.candle && pics.candle) { const [x, y, s] = spots.candle; drop(g, x + 0.05, y + 0.05, 0, s * 1.06); g.drawImage(pics.candle, x - s / 2, y - s / 2, s, s) }
    // Closed mills keep a thread of light in their line: nobody may take from them.
    for (const [mi, side] of state.mills) { along(g, mi, `rgb(${GLOW[side]} / 0.3)`, 0.17); along(g, mi, `rgb(${GLOW[side]} / 0.95)`, 0.055) }
    const last = state.last
    if (last && shown.settled) {
      const [x, y] = NODE_POS[last.node]
      if (last.from != null) {
        const [a, b] = NODE_POS[last.from], l = Math.hypot(x - a, y - b)
        for (const [color, wide] of [['rgb(50 24 10 / 0.6)', 0.1], ['#ffe9b0', 0.052]]) {
          g.strokeStyle = color; g.lineWidth = wide
          g.beginPath(); g.arc(a, b, 0.2, 0, TAU); g.stroke()
          g.setLineDash([0.12, 0.1]); g.beginPath(); g.moveTo(a + (x - a) / l * 0.2, b + (y - b) / l * 0.2); g.lineTo(x, y); g.stroke(); g.setLineDash([])
        }
      }
      for (const [color, wide] of [['rgb(50 24 10 / 0.6)', 0.1], ['#ffe9b0', 0.055]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.arc(x, y, 0.462, 0, TAU); g.stroke() }
    }
    for (const m of still) drop(g, m.x, m.y, 0, m.size)
    for (const m of still) gem(g, m, m.x, m.y, m.size)
  }

  const order = (view) => {
    const px = Math.max(48, Math.min(184, Math.ceil(view.k / 16) * 16)), half = Math.min(62, view.k * 0.66), thin = half / 2.4, at = [Math.round(view.left * 100) / 100, Math.round(view.top * 100) / 100]
    const w = Math.ceil(view.w * half / 8) * 8, h = Math.ceil(view.h * half / 8) * 8, sw = Math.ceil(view.w * thin / 4) * 4, sh = Math.ceil(view.h * thin / 4) * 4
    const list = [
      ...[HUMAN, AI].flatMap((side) => [0, 1, 2].map((n) => [`gem${side}${n}`, ['pebble', px, side, n]])),
      ['board', ['board', Math.round(Math.min(98, view.k) / 8) * 8]],
      ...(bare ? [] : [
        ['floor', ['floor', w, h, Math.round(w / view.w * 100) / 100, ...at]],
        ['shadow', ['shadow', sw, sh, Math.round(sw / view.w * 100) / 100, ...at]],
        ['lizard', ['lizard', 340]],
        ['candle', ['candle', Math.round(Math.min(280, view.k * 2) / 20) * 20]],
      ]),
    ]
    const names = new Map(list.map(([as, how]) => [JSON.stringify(how), as]))
    bakery.bake(list.map(([, how]) => how), (_, c, key) => {
      const as = names.get(key)
      if (!as) return
      pics[as] = c
      if (as !== 'shadow' && as !== 'lizard') lain = null
      stage.wake()
    })
  }
  let waiting = 0
  const sized = (view) => {
    queueMicrotask(() => { // stage exists by then
      if (!state) return
      arrange(view)
      lain = null
      clearTimeout(waiting)
      if (!Object.keys(pics).length) order(view); else waiting = setTimeout(() => order(stage.view), 160)
      stage.wake()
    })
  }

  /* ── moves ─────────────────────────────────────────────────── */
  const go = (m, [x, y, size], at, ms, high) => {
    if (calm.matches || !ms) { m.x = x; m.y = y; m.size = size; m.way = null; return }
    m.way = { ax: m.x, ay: m.y, as: m.size, x, y, size, at, ms, high }
  }
  const stone = (side, n) => ({ side, kind: n % 3, x: 0, y: 0, size: 1, way: null, up: 0 })
  const deal = (first) => {
    const t = stage.clock, all = [...points.filter(Boolean), ...pool[HUMAN], ...pool[AI], ...got[HUMAN], ...got[AI]]
    points = new Array(24).fill(null); got = { [HUMAN]: [], [AI]: [] }
    let moved = 0
    for (const side of [HUMAN, AI]) {
      const own = all.filter((m) => m.side === side)
      while (own.length < 9) own.push(stone(side, own.length))
      pool[side] = own.slice(0, 9)
      if (first) continue
      pool[side].forEach((m, n) => { const to = place(side, false, n); if (Math.hypot(to[0] - m.x, to[1] - m.y) < 0.05) return; moved++; go(m, to, t + chance(n + side * 9) * 220, 400, 0.8) })
    }
    if (moved) sounds.sweep(moved)
    quiet = t + (first || calm.matches ? 0 : 480)
    flares = []
  }
  // Every stone to where it has to lie: after a broken line, or a move that was refused.
  const sort = (board, ms) => {
    const t = stage.clock, there = (m, to) => { if (Math.hypot(to[0] - m.x, to[1] - m.y) > 0.05) go(m, to, t, ms, 0.4); else m.way = null }
    for (const side of [HUMAN, AI]) {
      const on = points.map((m, i) => (m?.side === side ? i : -1)).filter((i) => i >= 0), want = [...board].map((v, i) => (v === side ? i : -1)).filter((i) => i >= 0)
      const free = on.filter((i) => !want.includes(i)).map((i) => { const m = points[i]; points[i] = null; return m })
      for (const i of want) if (points[i]?.side !== side) { const m = free.pop() ?? got[3 - side].pop() ?? pool[side].pop(); if (!m) continue; points[i] = m; there(m, [...NODE_POS[i], 1]) }
      const all = [...pool[side], ...free, ...got[3 - side]], lay = 9 - state.placed[side - 1]
      pool[side] = all.slice(0, lay); got[3 - side] = all.slice(lay)
      pool[side].forEach((m, n) => there(m, place(side, false, n)))
      got[3 - side].forEach((m, n) => there(m, place(3 - side, true, n)))
    }
    flares = []
    quiet = t + (calm.matches ? 0 : ms)
  }
  const play = ({ type, node, from, side, mill, pulled }) => {
    const t = stage.clock, spot = [...NODE_POS[node], 1], blue = side === AI
    let ms = 0
    if (type === 'remove') {
      const m = points[node]
      if (!m) return
      points[node] = null
      got[side].push(m)
      go(m, place(side, true, got[side].length - 1), t, TAKE_MS, 0.95)
      sounds.take(side === you, 0)
      ms = TAKE_MS * 0.6
    } else {
      const m = type === 'place' ? pool[side].pop() : points[from]
      if (!m) return
      if (type === 'move') points[from] = null
      points[node] = m
      m.up = 0
      const slide = type === 'move' && ADJ[from].includes(node) && !pulled
      ms = pulled ? 90 : type === 'place' ? PLACE_MS : slide ? SLIDE_MS : FLY_MS
      go(m, spot, t, ms, slide ? 0 : pulled ? 0.3 : 0.75)
      if (calm.matches) ms = 0
      if (slide) sounds.scrape(ms)
      sounds.put(blue, Math.max(0, ms - 10) / 1000, slide ? 0.6 : 1)
      if (mill?.length) { sounds.mill(side === you, (ms + 60) / 1000); mill.forEach((mi) => flares.push({ mi, side, node, at: t + ms })) }
    }
    quiet = t + (calm.matches ? 0 : ms)
  }

  const run = (i, t) => {
    const [x, y] = NODE_POS[i], long = 7.2, wide = stage.view.wide
    // On whichever of its two edges it is nearer to the point.
    lizard.run(wide && x <= y + 0.5 ? 6.6 - y : long + x + 0.6, Math.atan2(y - (x <= y + 0.5 ? y : -0.6), 1))
    if (Math.random() < 0.3) lizard.flick(t + 200)
  }

  const set = (next) => {
    const first = shown.game === undefined
    state = next
    if (first) { deal(true); queueMicrotask(() => sized(stage.view)) } else if (shown.game !== next.game) deal(false)
    else if (next.step !== shown.step && next.does && !next.back) play(next.does)
    if (next.placed && next.board.some((v, i) => v !== (points[i]?.side ?? 0))) sort(next.board, first ? 0 : 260)
    shown = { game: next.game, step: next.step, settled: false }
    stage.wake()
  }

  /* ── every frame ───────────────────────────────────────────── */
  const poseOf = (m, t) => {
    const w = m.way
    if (!w) return { x: m.x, y: m.y, z: 0, s: m.size }
    const p = (t - w.at) / w.ms
    if (p >= 1) { m.x = w.x; m.y = w.y; m.size = w.size; m.way = null; return { x: m.x, y: m.y, z: 0, s: m.size } }
    const q = Math.max(0, p), e = inOut(q)
    return { x: w.ax + (w.x - w.ax) * e, y: w.ay + (w.y - w.ay) * e, z: Math.sin(q * Math.PI) * w.high, s: w.as + (w.size - w.as) * e }
  }
  const goal = (g, x, y, hot, t, alive) => {
    const r = (hot ? 0.3 : 0.17) * (alive && !hot ? 1 + 0.08 * Math.sin(t * 0.004 + x * 2 + y) : 1) * ghost
    const f = g.createRadialGradient(x, y, 0, x, y, r * 2.1)
    f.addColorStop(0, 'rgb(255 232 150 / 0.95)'); f.addColorStop(0.45, 'rgb(255 190 80 / 0.42)'); f.addColorStop(1, 'rgb(255 170 60 / 0)')
    g.fillStyle = f; g.beginPath(); g.arc(x, y, r * 2.1, 0, TAU); g.fill()
    g.fillStyle = 'rgb(70 34 8 / 0.75)'; g.beginPath(); g.arc(x, y, r * 0.86, 0, TAU); g.fill()
    g.fillStyle = '#ffd97e'; g.beginPath(); g.arc(x, y, r * 0.64, 0, TAU); g.fill()
  }

  const draw = (g, view, t, dt) => {
    if (!state) return null
    const alive = lively(), open = state.mine && t >= quiet, on = open && point ? point.spot : -1
    let busy = false
    const free = new Set(open && !state.take ? state.free : []), take = new Set(open && state.take ? state.free : [])
    const laying = open && !state.take && state.pick < 0 && state.placing, won = state.over && t > quiet + 200 ? state.over.winner : 0

    const still = [], up = []
    let lies = `${state.game} `
    const all = [...pool[AI], ...got[AI], ...pool[HUMAN], ...got[HUMAN], ...points.filter(Boolean)]
    for (const m of all) {
      const i = points.indexOf(m), pose = poseOf(m, t), own = i >= 0 && m.side === you
      // The next stone to lay waits a little higher than the others.
      const next = laying && m === pool[you].at(-1)
      const want = i >= 0 && i === state.pick ? 0.4 : take.has(i) ? (i === on ? 0.4 : 0.14) : next ? 0.22 : own && open && !state.take && i === on && state.movable.includes(i) ? 0.16 : i >= 0 && i === looked ? 0.2 : 0
      if (m.up !== want) { m.up = calm.matches ? want : m.up + Math.sign(want - m.up) * Math.min(Math.abs(want - m.up), dt * 0.0042); if (m.up !== want) busy = true }
      if (m.way) busy = true
      pose.z = Math.max(pose.z, m.up)
      if (take.has(i) && alive) pose.z += 0.03 + 0.03 * Math.sin(t * 0.007 + i)
      if (won && m.side === won && i >= 0 && alive) pose.z = Math.max(pose.z, 0.16 * Math.max(0, Math.sin(t * 0.005 - pose.x * 0.5 - pose.y * 0.5)))
      if (shake?.spot === i && i >= 0 && t - shake.at < 260) { pose.x += Math.sin((t - shake.at) * 0.06) * 0.045 * (1 - (t - shake.at) / 260); pose.z = Math.max(pose.z, 0.01); busy = true }
      if (i >= 0 && i === state.pick && open && point?.down && point.dragged) { pose.x = point.x; pose.y = point.y - (point.by === 'touch' ? 0.42 : 0.1); pose.z = 0.5; m.held = [pose.x, pose.y]; m.x = pose.x; m.y = pose.y } else if (m.held) {
        if (!m.way) go(m, [...NODE_POS[Math.max(0, i)], 1], t, 170, 0.25)
        m.held = null; busy = true
      }
      if (pose.z === 0 && !m.way) { still.push(m); lies += `${m.side}${pose.x.toFixed(1)},${pose.y.toFixed(1)} ` } else up.push([m, pose, i])
    }
    shown.settled = t >= quiet
    lies += shown.settled + state.mills.join('|') + (state.last ? `${state.last.node}-${state.last.from}` : '')
    if (lies !== lain) { paintRest(view, still); lain = lies }
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (bare) g.clearRect(0, 0, view.px, view.py)
    g.drawImage(rest, 0, 0)
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)

    // Where a stone may go.
    ghost = open ? Math.min(1, ghost + dt / 150) : 0
    if (open && ghost < 1) busy = true
    for (const i of free) goal(g, ...NODE_POS[i], i === on, t, alive)
    if (state.pick >= 0 && free.has(on)) {
      const [a, b] = NODE_POS[state.pick], [x, y] = NODE_POS[on]
      g.strokeStyle = '#ffe08a'; g.lineWidth = 0.06; g.setLineDash([0.02, 0.15]); g.lineCap = 'round'; g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'
    }
    if (looked !== null && !state.mine) {
      const [x, y] = NODE_POS[looked], f = g.createRadialGradient(x, y, 0, x, y, 0.6)
      f.addColorStop(0, 'rgb(130 180 255 / 0.75)'); f.addColorStop(1, 'rgb(130 180 255 / 0)')
      g.fillStyle = f; g.beginPath(); g.arc(x, y, 0.6, 0, TAU); g.fill()
      g.strokeStyle = '#d9e8ff'; g.lineWidth = 0.04; g.beginPath(); g.arc(x, y, 0.3, 0, TAU); g.stroke()
    }

    // A mill closes: the light runs along its line, away from the last stone.
    flares = flares.filter((f) => t - f.at < 900 || (state.take && state.mills.some(([mi]) => mi === f.mi)))
    for (const f of flares) {
      const p = Math.min(1, Math.max(0, (t - f.at) / 340)), fade = t - f.at < 340 ? 1 : 0.6 + 0.4 * (alive ? Math.sin((t - f.at) * 0.008) : 0), at = MILLS[f.mi].indexOf(f.node) / 2
      if (p <= 0) { busy = true; continue }
      busy = busy || alive || p < 1
      // On stone this bright added light turns white: colour goes over it, softly.
      for (const wide of [0.62, 0.5, 0.39, 0.29, 0.2]) along(g, f.mi, `rgb(${GLOW[f.side]} / ${0.2 * fade})`, wide, at - at * p, at + (1 - at) * p)
      along(g, f.mi, `rgb(${GLOW[f.side]} / ${fade})`, 0.12, at - at * p, at + (1 - at) * p)
      along(g, f.mi, `rgb(255 250 232 / ${0.95 * fade})`, 0.055, at - at * p, at + (1 - at) * p)
      for (const i of MILLS[f.mi]) { const m = points[i]; if (m && !m.way && !m.up) gem(g, m, m.x, m.y, m.size) }
    }

    if (bare) { /* no lizard in the room */ } else if (!calm.matches) { lizard.move(dt, t); if (lizard.busy) busy = true }
    if (!bare) lizard.draw(g, pics.lizard, t, view)

    up.sort((a, b) => a[1].z - b[1].z)
    for (const [, p] of up) drop(g, p.x, p.y, p.z, p.s)
    for (const [m, p, i] of up) {
      if (take.has(i)) { g.strokeStyle = 'rgb(60 10 6 / 0.7)'; g.lineWidth = 0.11; g.beginPath(); g.arc(p.x, p.y - p.z * 0.25, 0.47, 0, TAU); g.stroke(); g.strokeStyle = i === on ? '#fff' : '#ffd27a'; g.lineWidth = 0.055; g.beginPath(); g.arc(p.x, p.y - p.z * 0.25, 0.47, 0, TAU); g.stroke() }
      gem(g, m, p.x, p.y - p.z * 0.25, p.s * (1 + p.z * 0.24))
    }
    // The stone you would lay.
    if (laying && free.has(on)) {
      const [x, y] = NODE_POS[on], z = (point.down ? 0.2 : 0.36) + (alive ? Math.sin(t * 0.005) * 0.02 : 0)
      drop(g, x, y, z); g.globalAlpha = 0.9; gem(g, pool[you].at(-1) ?? { side: you, kind: 0 }, x, y - z * 0.25, 1 + z * 0.24); g.globalAlpha = 1
      if (alive) busy = true
    }
    if (point?.by === 'keys') keyMark(g, ...NODE_POS[point.spot], 0.48, 0.2)

    if (pics.shadow) g.drawImage(pics.shadow, view.left, view.top, view.w, view.h)
    // The candle, and dust in the last sun.
    if (spots.candle) {
      const [x, y, s] = spots.candle, wind = alive ? Math.sin(t * 0.0061) * 0.05 + Math.sin(t * 0.0173) * 0.035 + Math.sin(t * 0.0029) * 0.04 : 0, r = s * (1.55 + wind)
      g.globalCompositeOperation = 'lighter'
      const f = g.createRadialGradient(x, y, 0, x, y, r)
      f.addColorStop(0, 'rgb(255 176 84 / 0.72)'); f.addColorStop(0.3, 'rgb(255 140 50 / 0.3)'); f.addColorStop(1, 'rgb(255 120 40 / 0)')
      g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
      const fx = x + wind * s * 0.5, fy = y - s * 0.05, h = s * (0.13 + wind * 0.2)
      const q = g.createRadialGradient(fx, fy, 0, fx, fy, h)
      q.addColorStop(0, 'rgb(255 255 236 / 1)'); q.addColorStop(0.45, 'rgb(255 214 110 / 0.95)'); q.addColorStop(1, 'rgb(255 130 30 / 0)')
      g.fillStyle = q; g.beginPath(); g.ellipse(fx, fy, h * 0.8, h * 1.1, -0.4 + wind * 3, 0, TAU); g.fill()
      g.globalCompositeOperation = 'source-over'
    }
    if (alive && !bare) for (const m of motes) {
      const x = m.x + Math.sin(t * 0.00012 * m.v + m.p) * 0.9, y = m.y + Math.cos(t * 0.00009 * m.v + m.p * 2) * 0.7, a = 0.35 + 0.35 * Math.sin(t * 0.0011 * m.v + m.p)
      g.fillStyle = `rgb(255 240 200 / ${a})`; g.beginPath(); g.arc(x, y, m.r, 0, TAU); g.fill()
    }
    return busy ? 'all' : alive && (!bare || open || won) ? 'some' : null
  }

  const stage = makeStage(canvas, box, { sized, draw })
  return {
    stage,
    set,
    get pointed() { return point?.by },
    get left() { return Math.max(0, quiet - stage.clock) }, // until the last move has come to rest
    point(p) { point = p; stage.wake() },
    think(i) { looked = i; if (i !== null && !bare && !calm.matches) run(i, stage.clock); stage.wake() },
    no(i) { shake = calm.matches ? null : { spot: i, at: stage.clock }; stage.wake() },
    close() { clearTimeout(waiting); stage.close(); bakery.close() },
  }
}
