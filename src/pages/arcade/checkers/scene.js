// Checkers on its place: a painted garden table under a maple. It draws what the
// page tells it and moves the pieces there; it decides nothing.
//
//   const scene = makeScene(canvas, BOX)
//   scene.set({ game, board, kind, pick, moves, mine, must, move, over })    move.id grows with every move; a smaller one: moves were taken back
//   scene.think(i)    the computer looks at its piece on square i, null: it is done
//   scene.point({ x, y, spot, down, dragged, by })    where the player points
//
// A piece knows its square, or its place in the stacks beside the board.
//
// In a room (components/play) the board lies on the table of the room: `bare` leaves
// the garden out, `you` is the side at the bottom, `plate` how high its name stands, in px, or a function that measures it.
import makeBakery from '../../../components/arcade/tabletop/bakery'
import { TAU, calm, chance, drop, inOut, keyMark, lively, soft } from '../../../components/arcade/tabletop/kit'
import makeStage from '../../../components/arcade/tabletop/stage'
import { N, isAI, isKing } from './engine'
import * as paint from './paint'
import * as sounds from './sounds'

const { RIM } = paint
export const BOX = { x: -RIM, y: -RIM, w: N + RIM * 2, h: N + RIM * 2 }
const STEP_MS = 235, HOP_MS = 215 // one step, one jump of a chain
const OWN_MS = 280 // all jumps of your chain together: the answer must not wait for them
const FLY_MS = 380 // a taken piece to its stack
const HIGH = 0.095 // a piece on top of another lies so much higher on the picture
const RED = 1, DARK = 2

export const midOf = (i, turned) => { const x = (i % N) + 0.5, y = Math.floor(i / N) + 0.5; return turned ? [N - x, N - y] : [x, y] }
const sideOf = (v) => (isAI(v) ? DARK : RED)

export default function makeScene(canvas, box, { bare = false, you = RED, plate: name = 104 } = {}) {
  const mid = (i) => midOf(i, you === DARK)
  const bakery = makeBakery(() => new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' }), paint, 'checkers')
  const pics = {}
  let men = [], piles = { [RED]: [], [DARK]: [] } // the pieces, and the taken ones in their stacks
  let state = null, shown = {}, point = null, quiet = 0, landed = 0, looked = -1, ghost = 0
  let rest = null, lain = null, shadeLayer = null, spots = { piles: {}, leaves: [] }, sparks = [], gust = 0, shake = null
  const tit = { x: -1.6, y: 2, a: 0, hop: null, peck: -9999, next: 0 }
  let falling = [], nextLeaf = 2500

  /* ── what stands still ─────────────────────────────────────── */
  const slot = (side, n) => {
    const at = spots.piles[side]
    if (!at) return [side === you ? -2 : N + 2, N / 2, 0.7]
    const [x, y, size, dx, dy, high] = at, pile = Math.floor(n / high), up = n % high
    return [x + dx * pile + (chance(n + side * 20) - 0.5) * 0.05 * size, y + dy * pile - up * HIGH * 1.25 * size, size]
  }
  const arrange = (view) => {
    if (view.wide) {
      const side = -RIM - view.left, plate = (name.call ? name() : name) * view.dot, size = Math.min(0.86, side * 0.36), gap = size * 1.04, room = view.h - plate * 2
      const cup = Math.min(2.5, side * 0.86, room * 0.42)
      const lx = view.left + side / 2, rx = view.right - side / 2
      const two = side > 0.95 ? gap / 2 : 0
      spots = {
        piles: side > 0.7 ? { [you]: [lx - two, view.top + plate + size * 1.25, size, two * 2, two ? 0 : gap, two ? 6 : 12], [3 - you]: [rx - two, view.bottom - plate - size * 0.75, size, two * 2, two ? 0 : -gap, two ? 6 : 12] } : {},
        cup: !bare && side > 1.2 ? [rx + side * 0.02, view.top + cup * 0.62 + 0.15, cup] : null,
        perch: !bare && side > 1.2 ? { x: lx + side * 0.05, from: view.top + plate + size * 1.9, to: view.bottom - 1.1, size: Math.min(1.7, side * 0.74) } : null,
        leaves: !bare && side > 0.9 ? [[view.left + side * 0.3, view.bottom - 0.75, 1.25, 0, 0.6], [view.left + side * 0.8, view.bottom - 1.75, 0.95, 1, 2.6], [view.right - side * 0.82, view.top + cup + 0.95, 1.05, 2, 4.4], [view.right - side * 0.24, view.top + cup + 1.6, 1.15, 3, 1.2], [view.left + side * 0.75, view.top + 0.35, 1, 0, 3.6]] : [],
      }
    } else if (bare) spots = { piles: {}, leaves: [] }
    else {
      const high = -RIM - view.top, size = Math.min(0.72, high * 0.42), right = view.right - 0.3, y1 = view.top + high * 0.62, y2 = N + RIM + high * 0.62, gap = size * 1.04
      const left = view.left + 190 * view.dot + 0.35, free = right - left - gap * 3
      spots = {
        piles: high > 0.6 ? { [RED]: [right - size / 2, y1 + size * 0.12, size, -gap, 0, 4], [DARK]: [right - size / 2, y2 + size * 0.12, size, -gap, 0, 4] } : {},
        cup: high > 1.4 && free > 1.1 ? [left + free * 0.48, y2 - 0.05, Math.min(1.7, high * 0.86, free * 1.05)] : null,
        perch: high > 1 && free > 0.9 ? { y: y1 - 0.1, from: left + 0.4, to: left + Math.max(0.5, free - 0.2), size: Math.min(1.35, high * 0.72) } : null,
        leaves: high > 0.9 ? [[view.left + 0.5, view.top + 0.2, 1, 0, 0.6], [left + free * 0.95, view.bottom - 0.3, 0.9, 1, 2.6], [view.right - 0.4, view.bottom - 0.15, 0.9, 2, 4]] : [],
      }
    }
    for (const side of [RED, DARK]) piles[side].forEach((m, n) => { [m.x, m.y, m.size] = slot(side, n) })
    const p = spots.perch
    if (p) { tit.x = p.x ?? (p.from + p.to) / 2; tit.y = p.y ?? p.from + (p.to - p.from) * 0.35; tit.a = p.y === undefined ? 0 : 0.5 }
  }

  const paintShade = (view) => {
    if (!pics.shade) return
    const TILE = 8.6, k = Math.min(view.k, 44), px = Math.round(TILE * k), c = document.createElement('canvas'), many = [Math.ceil(view.w / TILE) + 1, Math.ceil(view.h / TILE) + 1]
    c.width = px * many[0]
    c.height = px * many[1]
    const g = c.getContext('2d')
    for (let i = 0; i < many[0]; i++) for (let j = 0; j < many[1]; j++) g.drawImage(pics.shade, i * px, j * px, px, px)
    shadeLayer = { c, w: many[0] * TILE, h: many[1] * TILE }
  }

  /* ── pieces ────────────────────────────────────────────────── */
  const disc = (g, side, kind, x, y, s, crowned) => {
    const pic = pics[crowned ? `king${side}` : `man${side}${kind}`]
    if (pic) { g.drawImage(pic, x - s / 2, y - s / 2, s, s); return }
    g.fillStyle = side === RED ? '#b3201b' : '#2b211c'
    g.beginPath(); g.arc(x, y, 0.42 * s, 0, TAU); g.fill()
  }
  const body = (g, m, x, y, s, lid = 0) => {
    disc(g, m.side, m.kind, x, y, s)
    if (m.king) disc(g, m.side, m.kind, x - HIGH * 0.3 * s, y - (HIGH + lid) * s, s * (1 + lid * 0.22), true)
  }
  const newMan = (v, i) => ({ side: sideOf(v), king: isKing(v), kind: Math.floor(chance(i) * 3), spot: i, x: mid(i)[0], y: mid(i)[1], size: 1, way: null, lid: null, up: 0 })

  // Everything that lies still is one picture: table, board, stacks, pieces.
  const paintRest = (view, still) => {
    const [c, g] = rest && rest.width === view.px && rest.height === view.py ? [rest, rest.getContext('2d')] : (() => { const n = document.createElement('canvas'); n.width = view.px; n.height = view.py; return [n, n.getContext('2d')] })()
    rest = c
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)
    g.imageSmoothingQuality = 'high'
    if (bare) g.clearRect(view.left, view.top, view.w, view.h); else if (pics.table) g.drawImage(pics.table, view.left, view.top, view.w, view.h); else { g.fillStyle = '#eedcae'; g.fillRect(view.left, view.top, view.w, view.h) }
    for (const [x, y, size, kind, a] of spots.leaves) leafAt(g, x, y, size, kind, a, 0)
    if (spots.cup && pics.cup) {
      const [x, y, s] = spots.cup
      g.globalAlpha = 0.85; g.drawImage(soft, x - s * 0.5 + s * 0.09, y - s * 0.5 + s * 0.12, s * 1.06, s * 1.06); g.globalAlpha = 1
      g.save(); g.translate(x, y); g.rotate(-0.5); g.drawImage(pics.cup, -s / 2, -s / 2, s, s); g.restore()
    }
    g.save()
    g.shadowColor = 'rgb(56 34 16 / 0.62)'
    g.shadowBlur = 0.42 * view.k
    g.shadowOffsetX = 0.17 * view.k
    g.shadowOffsetY = 0.24 * view.k
    g.fillStyle = '#3a2010'
    g.beginPath(); g.roundRect(-RIM + 0.02, -RIM + 0.02, N + RIM * 2 - 0.04, N + RIM * 2 - 0.04, 0.16); g.fill()
    g.restore()
    const plate = pics[`board-${state.kind}`] ?? pics.board
    if (plate) g.drawImage(plate, -RIM, -RIM, N + RIM * 2, N + RIM * 2); else for (let i = 0; i < N * N; i++) { g.fillStyle = (i + Math.floor(i / N)) % 2 ? '#5a3219' : '#dfbd85'; g.fillRect(i % N, Math.floor(i / N), 1, 1) }
    marks(g, view)
    for (const m of still) drop(g, m.x, m.y, 0, m.size)
    for (const m of still) body(g, m, m.x, m.y, m.size)
  }
  // The last move stays: a line of light where the piece went, a ring where it stood.
  const marks = (g) => {
    if (!state.move || !shown.settled) return
    const way = [state.move.from, ...state.move.path].map(mid)
    for (const [color, wide] of [['rgb(30 12 2 / 0.6)', 0.1], ['#ffe4a0', 0.05]]) {
      g.strokeStyle = color
      g.lineWidth = wide
      g.beginPath(); g.arc(...way[0], 0.27, 0, TAU); g.stroke()
      g.beginPath()
      way.slice(1).forEach(([x, y], i) => { const [a, b] = way[i], l = Math.hypot(x - a, y - b), c = i ? 0.1 : 0.27; g.moveTo(a + (x - a) / l * c, b + (y - b) / l * c); g.lineTo(x, y) })
      g.setLineDash([0.13, 0.11]); g.stroke(); g.setLineDash([])
    }
    const [x, y] = way.at(-1)
    g.strokeStyle = '#ffd670'; g.lineWidth = 0.045; g.beginPath(); g.arc(x + 0.01, y + 0.02, 0.472, 0, TAU); g.stroke()
  }
  const leafAt = (g, x, y, size, kind, a, z, flat = 1) => {
    const pic = pics[`leaf${kind}`]
    if (!pic) return
    g.globalAlpha = 0.6 - Math.min(0.35, z * 0.1)
    g.save(); g.translate(x + 0.07 + z * 0.3, y + 0.09 + z * 0.4); g.rotate(a); g.scale(flat, 1); g.drawImage(soft, -size * 0.42, -size * 0.42, size * 0.84, size * 0.84); g.restore()
    g.globalAlpha = 1
    g.save(); g.translate(x, y); g.rotate(a); g.scale(flat, 1); g.drawImage(pic, -size / 2, -size / 2, size, size); g.restore()
  }

  const order = (view) => {
    const px = Math.max(48, Math.min(176, Math.ceil(view.k / 16) * 16)), half = Math.min(60, view.k * 0.62), w = Math.ceil(view.w * half / 8) * 8, h = Math.ceil(view.h * half / 8) * 8
    const list = [
      ...[RED, DARK].flatMap((side) => [...[0, 2.3, 5.1].map((off, n) => [`man${side}${n}`, ['piece', px, side, 0, off]]), [`king${side}`, ['piece', px, side, 1, 1]]]),
      [`board-${state.kind}`, ['board', Math.round(Math.min(104, view.k) / 8) * 8, state.kind]],
      ...(bare ? [] : [
        ['table', ['table', w, h, Math.round(w / view.w * 100) / 100, Math.round(view.left * 100) / 100, Math.round(view.top * 100) / 100]],
        ['shade', ['shadeOf', 400]],
        ['bird', ['bird', 230]],
        ...[0, 1, 2, 3].map((n) => [`leaf${n}`, ['leaf', 130, n]]),
        ['cup', ['cup', Math.round(Math.min(300, view.k * 2.4) / 20) * 20]],
      ]),
    ]
    const names = new Map(list.map(([as, how]) => [JSON.stringify(how), as]))
    bakery.bake(list.map(([, how]) => how), (_, c, key) => {
      const as = names.get(key)
      if (!as) return
      pics[as] = c
      if (as.startsWith('board')) pics.board = c
      if (as === 'shade') paintShade(stage.view); else if (as !== 'bird') lain = null
      stage.wake()
    })
  }
  let waiting = 0
  const sized = (view) => {
    queueMicrotask(() => { // stage exists by then
      if (!state) return
      arrange(view); paintShade(view)
      lain = null
      clearTimeout(waiting)
      if (!Object.keys(pics).length) order(view); else waiting = setTimeout(() => order(stage.view), 160)
      stage.wake()
    })
  }

  /* ── moves ─────────────────────────────────────────────────── */
  const go = (m, pts, at, ms, jump, land) => { m.way = { pts: [[m.x, m.y], ...pts], at, ms, jump, land, size: m.size, to: m.size } }
  // Every piece finds the nearest square that needs one of its side; the rest
  // goes to the stacks. For a new game and for a move taken back.
  const sort = (board, ms, spread) => {
    const t = stage.clock, free = [...men, ...piles[RED], ...piles[DARK]], next = [], late = () => (spread ? Math.random() * spread : 0)
    piles = { [RED]: [], [DARK]: [] }
    const need = []
    board.forEach((v, i) => { if (!v) return; const k = free.findIndex((m) => m.spot === i && m.side === sideOf(v)); if (k >= 0) { const [m] = free.splice(k, 1); m.king = isKing(v); next.push(m) } else need.push([v, i]) })
    for (const [v, i] of need) {
      const [x, y] = mid(i)
      let best = -1, least = Infinity
      free.forEach((m, k) => { if (m.side !== sideOf(v)) return; const far = Math.hypot(m.x - x, m.y - y); if (far < least) { least = far; best = k } })
      const m = best >= 0 ? free.splice(best, 1)[0] : newMan(v, i)
      m.king = isKing(v); m.spot = i; m.lid = null
      if (calm.matches) { m.x = x; m.y = y; m.size = 1 } else { go(m, [[x, y]], t + late(), ms, true); m.way.to = 1 }
      next.push(m)
    }
    men = next
    for (const m of free) stack(m, t, !calm.matches && ms)
    quiet = t + (calm.matches ? 0 : ms + (spread ?? 0))
    return need.length
  }
  const stack = (m, at, ms) => {
    const n = piles[m.side].push(m) - 1, [x, y, size] = slot(m.side, n)
    m.spot = -1
    if (!ms) { m.x = x; m.y = y; m.size = size; m.way = null; m.king = false; return }
    go(m, [[x, y]], at, ms, true)
    m.way.to = size
    m.way.land = () => { m.king = false }
  }
  const play = (move, pulled) => {
    const t = stage.clock, m = men.find((x) => x.spot === move.from), still = calm.matches
    if (!m) return
    const dark = m.side === DARK, jump = move.taken.length > 0, end = move.path.at(-1), pts = move.path.map(mid)
    const ms = pulled ? 95 : !jump ? STEP_MS : m.side !== you ? HOP_MS : Math.min(HOP_MS, OWN_MS / pts.length)
    m.spot = end
    m.up = 0
    let last = 0
    if (still) { [m.x, m.y] = mid(end); m.king ||= move.crowned; sounds.put(dark) } else {
      const list = pulled ? [pts.at(-1)] : pts
      go(m, list, t, ms, jump || pulled)
      list.forEach((_, i) => sounds.put(dark, (ms * (i + 1) - 12) / 1000, jump ? 1 : 0.85))
      if (!jump && !pulled) sounds.slide()
      last = ms * list.length
      landed = t + last
      if (move.crowned) { m.lid = t + last + 70; sounds.crown((last + 70 + 190) / 1000); m.way.land = () => { m.king = true } }
    }
    move.taken.forEach((i, n) => {
      const gone = men.find((x) => x.spot === i && x !== m)
      if (!gone) return
      men = men.filter((x) => x !== gone)
      const at = pulled ? n * 70 : ms * (n + 0.55)
      sounds.take(n, still ? 0 : at / 1000)
      stack(gone, t + at, !still && FLY_MS)
      last = Math.max(last, at + FLY_MS * 0.6)
    })
    if (jump && !still) { gust = Math.min(1, 0.35 + move.taken.length * 0.25); if (bare) { /* no tree, no bird */ } else if (dark) { tit.peck = t + ms; sounds.chirp(0.3) } else if (move.taken.length > 1) hopTo(null) }
    quiet = t + (still ? 0 : move.crowned ? last + 200 : last)
  }

  /* ── the great tit: it watches for the computer ────────────── */
  const hopTo = (i) => {
    const p = spots.perch, t = stage.clock
    if (!p) return
    let x, y
    const [sx, sy] = i === null ? [N / 2, N / 2] : mid(i)
    if (p.y === undefined) { x = p.x + (Math.random() - 0.5) * 0.4; y = i === null ? p.from + Math.random() * (p.to - p.from) : Math.min(p.to, Math.max(p.from, sy)) } else { x = i === null ? p.from + Math.random() * (p.to - p.from) : Math.min(p.to, Math.max(p.from, sx)); y = p.y }
    const [fx, fy] = tit.hop ? [tit.hop.x, tit.hop.y] : [tit.x, tit.y]
    if (Math.hypot(x - fx, y - fy) > 0.2) tit.hop = { fx: tit.x, fy: tit.y, x, y, at: t }
    tit.look = Math.atan2(sy - y, sx - x)
    tit.next = t + 2600 + Math.random() * 4200
  }
  const birdNow = (g, t, dt, alive) => {
    const p = spots.perch
    if (!p || !pics.bird) return false
    let z = 0, busy = false
    if (alive && !tit.hop && t > tit.next && !state.thinking) { hopTo(Math.floor(Math.random() * 64)); if (Math.random() < 0.5) tit.peck = t + 500 }
    if (tit.hop) {
      const h = tit.hop, far = Math.hypot(h.x - h.fx, h.y - h.fy), hops = Math.max(1, Math.round(far / 0.7)), q = Math.min(1, (t - h.at) / (hops * 105)), k = q * hops
      tit.x = h.fx + (h.x - h.fx) * q; tit.y = h.fy + (h.y - h.fy) * q
      z = Math.abs(Math.sin(k * Math.PI)) * 0.3
      if (q >= 1) tit.hop = null
      busy = true
    }
    const want = tit.hop ? Math.atan2(tit.hop.y - tit.hop.fy, tit.hop.x - tit.hop.fx) : tit.look ?? 0
    let d = Math.atan2(Math.sin(want - tit.a), Math.cos(want - tit.a))
    if (Math.abs(d) > 0.02) { tit.a += d * (1 - 0.985 ** dt); busy = true }
    const pk = (t - tit.peck) / 420, nod = pk > 0 && pk < 1 ? Math.abs(Math.sin(pk * TAU)) : 0
    if (pk < 1) busy = true
    const s = p.size * (1 + z * 0.2), x = tit.x + Math.cos(tit.a) * nod * 0.11, y = tit.y + Math.sin(tit.a) * nod * 0.11
    const h = s / 1.8
    g.save(); g.globalAlpha = 0.72 - z * 0.6; g.translate(x + 0.08 + z * 0.4, y + 0.12 + z * 0.5); g.rotate(tit.a); g.drawImage(soft, -s * 0.46, -h * 0.46, s * 0.92, h * 0.92); g.restore()
    g.save(); g.translate(x, y - z * 0.4); g.rotate(tit.a); g.drawImage(pics.bird, -s / 2, -h / 2, s * (1 - nod * 0.06), h); g.restore()
    return busy
  }

  const set = (next) => {
    const first = shown.game === undefined, was = state
    state = next
    if (first) {
      next.board.forEach((v, i) => { if (v) men.push(newMan(v, i)) })
      queueMicrotask(() => sized(stage.view))
    } else if (shown.game !== next.game) {
      const n = sort(next.board, 420, 260)
      if (n) sounds.sweep(n)
      gust = 0.8
    } else {
      if (next.move && !(next.move.id <= shown.move)) play(next.move, next.move.pulled)
      // Taken back or refused, or more than one move happened while the line was broken.
      const right = men.length === next.board.filter(Boolean).length && next.board.every((v, i) => !v || men.some((m) => m.spot === i && m.side === sideOf(v)))
      if (!right && sort(next.board, 260)) sounds.put(false, calm.matches ? 0 : 0.24, 0.8)
    }
    if (was && was.kind !== next.kind) { lain = null; order(stage.view) }
    if (bare && next.over && !shown.over && !calm.matches) for (const m of men) if (m.side === next.over.winner) m.hop = Math.max(stage.clock, quiet) + 250 + Math.hypot(m.x - N / 2, m.y - N / 2) * 70
    if (!bare && next.over && !shown.over && next.over.winner === 'human' && lively()) for (let i = 0; i < 26; i++) falling.push({ at: Math.max(stage.clock, quiet) + 200 + i * 110, x: stage.view.left + Math.random() * stage.view.w, kind: i % 4, size: 0.8 + Math.random() * 0.6, a: Math.random() * TAU, way: 2 + Math.random() * 3, to: null })
    shown = { game: next.game, move: next.move?.id, over: next.over, settled: false }
    stage.wake()
  }

  /* ── every frame ───────────────────────────────────────────── */
  const poseOf = (m, t) => {
    const w = m.way, pose = { x: m.x, y: m.y, z: 0, s: m.size, lid: 0 }
    if (w) {
      const p = (t - w.at) / w.ms, legs = w.pts.length - 1
      if (p >= legs) { [m.x, m.y] = w.pts[legs]; m.size = w.to; m.way = null; w.land?.(); pose.x = m.x; pose.y = m.y; pose.s = m.size } else if (p > 0) {
        const n = Math.floor(p), q = p - n, e = w.jump ? q : inOut(q), [ax, ay] = w.pts[n], [bx, by] = w.pts[n + 1]
        pose.x = ax + (bx - ax) * e; pose.y = ay + (by - ay) * e
        pose.z = w.jump ? Math.sin(q * Math.PI) * 0.72 : Math.sin(q * Math.PI) * 0.1
        pose.s = w.size + (w.to - w.size) * inOut(p / legs)
      }
    }
    if (m.hop) {
      const p = (t - m.hop) / 340
      if (p > 1) m.hop = 0; else if (p > 0) pose.z = Math.max(pose.z, 0.34 * Math.sin(p * Math.PI))
    }
    if (m.lid !== null) {
      const p = (t - m.lid) / 190
      if (p >= 1) { if (m.king) { if (p < 1.2 && !m.shone) { sparks.push({ x: m.x, y: m.y, at: t }); m.shone = true } m.lid = null; m.shone = false } } else if (m.king) pose.lid = 0.9 * (1 - Math.max(0, p) ** 2)
    }
    return pose
  }

  const draw = (g, view, t, dt) => {
    if (!state) return null
    const alive = lively()
    let busy = false
    const open = state.mine && t >= quiet, on = open && point ? point.spot : -1
    const jumpers = new Set(open && state.must && state.pick < 0 ? state.moves.map((m) => m.from) : []), mineNow = new Set(open ? state.moves.map((m) => m.from) : [])
    const goals = open && state.pick >= 0 ? state.moves.filter((m) => m.from === state.pick) : []
    const aim = goals.find((m) => m.path.at(-1) === on), doomed = new Set(aim?.captures)

    const still = [], up = []
    let lies = `${state.kind} ${shown.move} `
    for (const m of [...piles[RED], ...piles[DARK], ...men]) {
      const pose = poseOf(m, t)
      const want = m.spot < 0 ? 0 : m.spot === state.pick ? 0.42 : m.spot === looked ? 0.24 : doomed.has(m.spot) ? 0.14 : jumpers.has(m.spot) ? 0.08 : m.spot === on && mineNow.has(on) ? 0.16 : 0
      if (m.up !== want) { m.up = calm.matches ? want : m.up + Math.sign(want - m.up) * Math.min(Math.abs(want - m.up), dt * 0.0042); if (m.up !== want) busy = true }
      if (m.way || m.lid !== null || m.hop) busy = true
      pose.z = Math.max(pose.z, m.up)
      if (shake?.spot === m.spot && t - shake.at < 260) { pose.x += Math.sin((t - shake.at) * 0.06) * 0.05 * (1 - (t - shake.at) / 260); pose.z = Math.max(pose.z, 0.01); busy = true }
      if (jumpers.has(m.spot) && alive) pose.z += 0.05 + 0.05 * Math.sin(t * 0.006)
      if (m.spot === state.pick && open && point?.down && point.dragged) { pose.x = point.x; pose.y = point.y - (point.by === 'touch' ? 0.45 : 0.1); pose.z = 0.55; m.held = [pose.x, pose.y] } else if (m.held && m.spot === state.pick) {
        // Let go beside the board: it glides back to its square.
        const [hx, hy] = m.held, k = 1 - 0.988 ** dt, x = hx + (pose.x - hx) * k, y = hy + (pose.y - hy) * k
        if (Math.hypot(x - pose.x, y - pose.y) < 0.02) m.held = null; else { m.held = [x, y]; pose.x = x; pose.y = y; busy = true }
      } else m.held = null
      if (pose.z === 0 && !m.way && !m.hop && !pose.lid) { still.push(m); lies += `${m.spot},${m.side}${m.king ? 'k' : ''} ` } else up.push([m, pose])
    }
    const settled = t >= quiet && !up.some(([m]) => m.way)
    if (settled !== shown.settled) shown.settled = settled
    lies += settled
    if (lies !== lain) { paintRest(view, still); lain = lies }
    g.setTransform(1, 0, 0, 1, 0, 0)
    if (bare) g.clearRect(0, 0, view.px, view.py)
    g.drawImage(rest, 0, 0)
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)

    // Where the piece in the hand may go: rings of light on the wood.
    ghost = goals.length ? Math.min(1, ghost + dt / 130) : 0
    if (goals.length && ghost < 1) busy = true
    for (const m of goals) {
      const [x, y] = mid(m.path.at(-1)), hot = m === aim, r = (hot ? 0.36 : 0.27) * (alive && !hot ? 1 + 0.05 * Math.sin(t * 0.005) : 1) * ghost
      const f = g.createRadialGradient(x, y, 0, x, y, r * 1.7)
      f.addColorStop(0, 'rgb(255 226 140 / 0.85)'); f.addColorStop(0.55, 'rgb(255 206 100 / 0.35)'); f.addColorStop(1, 'rgb(255 206 100 / 0)')
      g.fillStyle = f; g.beginPath(); g.arc(x, y, r * 1.7, 0, TAU); g.fill()
      g.strokeStyle = 'rgb(40 16 2 / 0.7)'; g.lineWidth = 0.1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke()
      g.strokeStyle = '#fff0b8'; g.lineWidth = 0.055; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke()
    }
    // The way of the jump the player points at.
    if (aim && aim.captures.length) {
      const way = [aim.from, ...aim.path].map(mid)
      g.strokeStyle = '#fff0b8'; g.lineWidth = 0.06; g.lineCap = 'round'; g.setLineDash([0.02, 0.17])
      g.beginPath(); way.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
      g.setLineDash([]); g.lineCap = 'butt'
    }

    if (alive && !bare && view.wide && t > nextLeaf) { falling.push({ at: t, x: null, kind: Math.floor(Math.random() * 4), size: 0.9 + Math.random() * 0.4, a: Math.random() * TAU, way: 2.4 + Math.random() * 2, to: null }); nextLeaf = t + 7000 + Math.random() * 6000 }
    if (birdNow(g, t, dt, alive)) busy = true

    // Pieces in the air or in the hand.
    up.sort((a, b) => a[1].z - b[1].z)
    for (const [m, p] of up) drop(g, p.x, p.y, p.z, p.s * (m.king ? 1.05 : 1))
    for (const [m, p] of up) {
      if (jumpers.has(m.spot) || m.spot === looked) { g.strokeStyle = m.spot === looked ? '#dff0ff' : '#ffe08a'; g.lineWidth = 0.055; g.beginPath(); g.arc(p.x + 0.01, p.y + 0.02 - p.z * 0.25, 0.475 * (1 + p.z * 0.2), 0, TAU); g.stroke() }
      body(g, m, p.x, p.y - p.z * 0.25, p.s * (1 + p.z * 0.24), p.lid)
    }
    sparks = sparks.filter((s) => t - s.at < 650)
    for (const s of sparks) {
      const p = (t - s.at) / 650
      busy = true
      g.globalCompositeOperation = 'lighter'
      g.strokeStyle = `rgb(255 226 150 / ${(1 - p) * 0.9})`; g.lineWidth = 0.05 * (1 - p) + 0.01
      g.beginPath(); g.arc(s.x, s.y - HIGH, 0.45 + p * 0.55, 0, TAU); g.stroke()
      for (let i = 0; i < 10; i++) { const a = i * 0.628 + 0.3, r = 0.5 + inOut(p) * (0.5 + chance(i) * 0.5); g.fillStyle = `rgb(255 232 170 / ${1 - p})`; g.beginPath(); g.arc(s.x + Math.cos(a) * r, s.y - HIGH + Math.sin(a) * r, 0.05 * (1 - p), 0, TAU); g.fill() }
      g.globalCompositeOperation = 'source-over'
    }
    if (point?.by === 'keys') keyMark(g, ...mid(point.spot))

    if (spots.cup && alive) {
      const [x, y, s] = spots.cup
      for (let i = 0; i < 5; i++) {
        const p = (t / 4200 + i / 5) % 1, r = s * (0.13 + p * 0.3)
        const f = g.createRadialGradient(0, 0, 0, 0, 0, r)
        f.addColorStop(0, `rgb(255 255 255 / ${0.3 * Math.sin(p * Math.PI)})`); f.addColorStop(1, 'rgb(255 255 255 / 0)')
        const cx = x + Math.sin(p * 5 + i * 2.1) * s * 0.1 + p * s * 0.22, cy = y - p * s * 0.75
        g.translate(cx, cy); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); g.translate(-cx, -cy)
      }
    }
    falling = falling.filter((l) => t < l.at + 5200)
    for (const l of falling) {
      const p = (t - l.at) / 5200
      if (p < 0) continue
      const lx = l.x ?? (chance(l.at) < 0.5 ? view.left + chance(l.at + 1) * Math.max(0.6, -RIM - view.left) : view.right - chance(l.at + 1) * Math.max(0.6, -RIM - view.left))
      const x = lx + Math.sin(p * TAU * 1.5 + l.a) * 0.6, y = view.top - 1 + p * (view.h + 2.6), z = 1.3
      leafAt(g, x, y, l.size, l.kind, l.a + Math.sin(p * TAU * 1.5) * 1.1 + p * l.way, z, 0.55 + 0.45 * Math.abs(Math.cos(p * 9 + l.a)))
    }

    // The shade of the tree lies over everything and sways.
    if (shadeLayer) {
      const { c, w, h } = shadeLayer, wind = alive ? 1 : 0
      gust *= 0.9988 ** dt
      const sx = -1.6 + wind * (Math.sin(t * 0.00042) * 0.42 + Math.sin(t * 0.0013) * 0.09 + gust * Math.sin(t * 0.009) * 0.22), sy = -1.2 + wind * (Math.cos(t * 0.00035) * 0.3 + gust * Math.cos(t * 0.0075) * 0.16)
      g.drawImage(c, view.left + sx, view.top + sy, w * 1.04, h * 1.04)
    }
    return busy ? 'all' : alive && (!bare || goals.length || jumpers.size) ? 'some' : null
  }

  const stage = makeStage(canvas, box, { sized, draw })
  return {
    stage,
    set,
    get pointed() { return point?.by },
    get left() { return Math.max(0, landed - stage.clock) }, // until the piece of the last move stands
    point(p) { point = p; stage.wake() },
    think(i) { looked = i ?? -1; if (i !== null && !calm.matches) hopTo(i); stage.wake() },
    no(i) { shake = calm.matches ? null : { spot: i, at: stage.clock }; stage.wake() },
    close() { clearTimeout(waiting); stage.close(); bakery.close() },
  }
}
