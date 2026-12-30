// The ride: a sled on lines, in fixed steps. The same lines give the same ride
// every time, on every computer: nothing in here but + - * / and square roots,
// and no browser, so scripts/test-line-rider.mjs rides every level with it.
//
// On a line the sled is a bead with a speed along it, in the air a stone that
// has been thrown. That keeps the ride smooth, never lets him sink into a line
// or fall through one, and what a player expects of a hill comes out right: he
// gets nearly as high as he came from.
//
// A line carries on its upper side only, seen from its left end to its right,
// so he can jump up through it, and a loop does not stand in its own way.

import { curve, inkOf, inside, lay, through } from './strokes.js'

export const W = 640
export const H = 400
export const TICK = 1 / 70 // seconds of his world in one step of the game: a little calmer than real time
export const GRAVITY = 300
const PARTS = 4 // steps within one tick
const DT = TICK / PARTS
const DRAG = 0.05, RUB = 0.012
const TIP = 11 // from the middle of the sled to the end of a runner
const HARD = 330 // a landing harder than this ends the ride
const BUMP = 130 // so does a wall at this speed
const LONGEST = 45 * 60 // steps

const dot = (a, b, c, d) => a * c + b * d
const size = (x, y) => Math.sqrt(x * x + y * y)

/* ── Lines ─────────────────────────────────────────── */

function makePath(points, more) {
  const pts = points.filter((p, i) => !i || size(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) > 0.02)
  const n = pts.length - 1
  const path = { pts, n, tx: [], ty: [], len: [], at: [0], bend: [], boxes: [], alive: true, ...more }
  for (let i = 0; i < n; i++) {
    const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = size(dx, dy)
    path.tx.push(dx / l); path.ty.push(dy / l); path.len.push(l); path.at.push(path.at[i] + l)
  }
  // How strongly the line turns towards the rider at each point, over 20 units,
  // so that a small unevenness does not throw him off. A real corner ends the view.
  const corner = (i) => dot(path.tx[i - 1], path.ty[i - 1], path.tx[i], path.ty[i]) < 0.82
  for (let i = 0; i <= n; i++) {
    let a = Math.max(0, i - 1), b = Math.min(n - 1, i)
    if (i === 0 || i === n || corner(i)) { path.bend.push(0); continue }
    while (a > 0 && path.at[i] - path.at[a] < 10 && !corner(a)) a--
    while (b < n - 1 && path.at[b + 1] - path.at[i] < 10 && !corner(b + 1)) b++
    const turn = path.tx[b] * path.ty[a] - path.ty[b] * path.tx[a]
    path.bend.push(turn / Math.max(8, (path.at[b + 1] + path.at[b] - path.at[a + 1] - path.at[a]) / 2))
  }
  for (let i = 0; i < n; i += 12) {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
    for (let k = i; k <= Math.min(n, i + 12); k++) { const [x, y] = pts[k]; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
    path.boxes.push([l - 14, t - 14, r + 14, b + 14])
  }
  return path
}

// A stroke as a line to ride on. It carries on the side that is up when it is
// followed from left to right. A steep one carries on both sides, a closed one inside.
export function strokePaths(stroke, id) {
  const line = curve(stroke.pts)
  let turn = 0
  for (let i = 2; i < line.length; i++) {
    const ax = line[i - 1][0] - line[i - 2][0], ay = line[i - 1][1] - line[i - 2][1], bx = line[i][0] - line[i - 1][0], by = line[i][1] - line[i - 1][1]
    turn += (ax * by - ay * bx) / ((size(ax, ay) * size(bx, by)) || 1)
  }
  const [a, z] = [line[0], line[line.length - 1]], dx = z[0] - a[0], chord = size(dx, z[1] - a[1])
  const more = { stroke: id, kind: stroke.kind || 'snow' }
  const loops = Math.abs(turn) > 4.4
  if (loops && Math.abs(dx) < 30) return [makePath(turn > 0 ? [...line].reverse() : line, more)]
  if (!loops && Math.abs(dx) < chord * 0.3) return [makePath(line, more), makePath([...line].reverse(), more)]
  return [makePath(dx < 0 ? [...line].reverse() : line, more)]
}

// The ground of a level: its upper edge, then down its sides.
export function groundShape(g) {
  if (g.rock) return g.rock
  const top = g.smooth ? curve(g.top, 4) : g.top, a = top[0], z = top[top.length - 1]
  if (g.deep) {
    const low = Math.max(a[1], z[1]) + g.deep, w = z[0] - a[0]
    return [...top, [z[0] - w * 0.06, low - g.deep * 0.35], [z[0] - w * 0.3, low], [a[0] + w * 0.34, low - g.deep * 0.12], [a[0] + w * 0.07, low - g.deep * 0.45]]
  }
  return [...top, [z[0], H + 200], [a[0], H + 200]]
}

const ramp = ({ start: [x, y], left }) => [[x - (left ? -46 : 46), y - 15], [x, y]]

// Where a drawn line catches: the end of the ramp, the edges of the ground, the ends of other lines.
export const endsOf = (level, strokes = []) => [
  level.start,
  ...(level.ground || []).filter((g) => g.top).flatMap((g) => [g.top[0], g.top[g.top.length - 1]]),
  ...strokes.flatMap((s) => [s.pts[0], s.pts[s.pts.length - 1]]),
]

// What a drawn line meets in this level: for lay() in strokes.js.
export const placeOf = (level, strokes, kind = 'snow', reach) => ({
  kind, reach, ends: endsOf(level, strokes), warm: level.warm, solids: (level.ground || []).map(groundShape),
  left: (kind === 'snow' ? level.ink ?? Infinity : level.lines?.[kind] ?? 0) - inkOf(strokes, kind),
})

// The noted solution of a level, laid down like a drawing of a player. `hand` may shake it.
export function solve(level, hand = (raw) => raw) {
  let strokes = []
  for (const [kind, pts] of level.show) strokes = strokes.concat(lay(hand(through(pts)), placeOf(level, strokes, kind)).strokes)
  return strokes
}

/* ── Things that move ──────────────────────────────── */

// To and fro between two places, softly at both ends. `every`: seconds for both ways.
export function moverAt({ box: [x, y, w, h], to: [dx, dy], every, from = 0 }, time) {
  const p = (time / every + from) % 1, k = p < 0.5 ? p * 2 : 2 - p * 2, soft = k * k * (3 - 2 * k)
  return [x + dx * soft, y + dy * soft, w, h]
}

const touches = (px, py, r, [x, y, w, h]) => {
  const dx = px - Math.max(x, Math.min(x + w, px)), dy = py - Math.max(y, Math.min(y + h, py))
  return dx * dx + dy * dy < r * r
}

/* ── The ride ──────────────────────────────────────── */

export function createRide(level, strokes, { gravity = GRAVITY, drag = DRAG, hard = HARD, endless = false, longest = LONGEST } = {}) {
  const left = !!level.left, dir = left ? -1 : 1
  const slope = ramp(level)
  const solids = (level.ground || []).map(groundShape)
  const paths = [
    makePath(left ? [...slope].reverse() : slope, { kind: 'wood', stroke: 'start' }),
    ...(level.ground || []).map((g, i) => {
      // Once around, beginning at its foot, so that no end lies where he rides.
      const s = solids[i], k = s.reduce((low, q, n) => (q[1] >= s[low][1] ? n : low), 0)
      return makePath([...s.slice(k), ...s.slice(0, k), s[k]], { kind: g.kind || 'ice', stroke: `ground${i}`, solid: true, thin: g.thin, ground: i })
    }),
    ...strokes.flatMap((s, i) => strokePaths(s, i)),
  ]
  const ride = {
    x: (slope[0][0] * 0.62 + slope[1][0] * 0.38), y: slope[0][1] * 0.62 + slope[1][1] * 0.38,
    vx: 0, vy: 0, ux: 0, uy: -1, face: dir, on: null, seg: 0, d: 0, v: 0, spin: 0,
    ticks: 0, time: 0, state: 'ride', why: null, stars: (level.stars || []).map(() => false), bells: (level.bells || []).map(() => false),
    solids, paths, events: [], air: 0, from: null, dropped: false, best: 0, kind: 'wood', lines: 0, top: 0, body: null, thin: {},
  }
  let still = 0, backwards = 0, turns = 0, went = dir, skip = null, skipUntil = 0, lately = [ride.x, ride.y]

  const sit = (path, seg, d, v) => {
    if (ride.on?.thin && ride.on !== path) leaveIce(ride.on)
    ride.on = path; ride.seg = seg; ride.d = d; ride.v = v; ride.kind = path.kind; ride.air = 0
    if (typeof path.stroke === 'number') ride.lines++
    if (path.solid) ride.touched = true
    if (path.thin && ride.thin[path.ground] === undefined) { ride.thin[path.ground] = Infinity; ride.events.push({ type: 'crack' }) }
    place()
  }
  const leaveIce = ({ ground }) => { ride.thin[ground] = Math.min(ride.thin[ground], ride.time + 0.25) }
  const place = () => {
    const { on, seg, d } = ride
    ride.x = on.pts[seg][0] + on.tx[seg] * d; ride.y = on.pts[seg][1] + on.ty[seg] * d
    ride.vx = on.tx[seg] * ride.v; ride.vy = on.ty[seg] * ride.v
  }
  const end = (state, why) => {
    if (ride.state !== 'ride') return
    ride.state = state; ride.why = why; ride.ended = ride.ticks
    ride.events.push({ type: state === 'done' ? 'finish' : 'crash', why, x: ride.x, y: ride.y })
    if (state === 'crash') {
      const v = why === 'fell' || why === 'slow' ? 1 : 0.45
      ride.body = [[-6, 0.7], [6, 1]].map(([dx, k]) => ({ x: ride.x + dx, y: ride.y - 8, vx: ride.vx * v * k, vy: ride.vy * v * k - (why === 'fell' || why === 'slow' ? 0 : 70 * k), a: 0, w: ride.face * (5 - 9 * k) }))
    }
  }

  // The first front of a line that a step from (x0, y0) to (x1, y1) runs into.
  const meet = (x0, y0, x1, y1, grace, not) => {
    let first = null, soon = 1.0001
    const lx = Math.min(x0, x1), hx = Math.max(x0, x1), ly = Math.min(y0, y1), hy = Math.max(y0, y1)
    for (const p of paths) {
      if (!p.alive || p.stroke === not || (skip === p.stroke && ride.ticks < skipUntil)) continue
      for (let c = 0; c < p.boxes.length; c++) {
        const box = p.boxes[c]
        if (hx < box[0] || lx > box[2] || hy < box[1] || ly > box[3]) continue
        for (let i = c * 12; i < Math.min(p.n, c * 12 + 12); i++) {
          const ax = p.pts[i][0], ay = p.pts[i][1], tx = p.tx[i], ty = p.ty[i]
          const d0 = (x0 - ax) * ty - (y0 - ay) * tx, d1 = (x1 - ax) * ty - (y1 - ay) * tx
          if (d0 < -0.001 || d1 >= 0 || d1 >= d0) continue
          const u = d0 / (d0 - d1)
          if (u >= soon) continue
          const s = (x0 + (x1 - x0) * u - ax) * tx + (y0 + (y1 - y0) * u - ay) * ty
          const before = i === 0 && !p.solid ? grace : 0.02, after = i === p.n - 1 && !p.solid ? grace : 0.02
          if (s < -before || s > p.len[i] + after) continue
          // Beyond its end a line still catches him, but not when he is just leaving it there.
          if ((s < 0 || s > p.len[i]) && grace > 1 && ((x1 - x0) * tx + (y1 - y0) * ty) * (s < 0 ? -1 : 1) > 0) continue
          soon = u; first = { path: p, seg: i, d: Math.max(0, Math.min(p.len[i], s)) }
        }
      }
    }
    return first
  }

  // Where a line ends another one may go on from the same place.
  const goOn = () => {
    const { x, y, vx, vy } = ride, speed = size(vx, vy) || 1
    let best = null, least = Infinity
    for (const p of paths) {
      if (!p.alive || p === ride.on || p.stroke === ride.on?.stroke) continue
      for (let c = 0; c < p.boxes.length; c++) {
        const box = p.boxes[c]
        if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue
        for (let i = c * 12; i < Math.min(p.n, c * 12 + 12); i++) {
          const s = Math.max(0, Math.min(p.len[i], (x - p.pts[i][0]) * p.tx[i] + (y - p.pts[i][1]) * p.ty[i]))
          const px = p.pts[i][0] + p.tx[i] * s, py = p.pts[i][1] + p.ty[i] * s, away = size(px - x, py - y)
          const along = dot(vx, vy, p.tx[i], p.ty[i]) / speed
          if (away > 4 || Math.abs(along) < 0.45) continue
          if (along > 0 ? p.at[p.n] - p.at[i] - s < 6 : p.at[i] + s < 6) continue
          // a line that falls away steeply under a quick rider does not hold him
          const nx = p.ty[i], ny = -p.tx[i]
          if (dot(vx, vy, nx, ny) > 85) continue
          // at the edge of a block its top is meant, not its side
          const cost = away + (1 + ny) * 3
          if (cost >= least) continue
          least = cost; best = { path: p, seg: i, d: s, v: speed * along }
        }
      }
    }
    if (!best) return false
    sit(best.path, best.seg, best.d, best.v)
    return true
  }

  const takeOff = () => {
    const { on, seg } = ride
    ride.spin = 0
    ride.x += on.ty[seg] * 0.6; ride.y -= on.tx[seg] * 0.6
    if (on.thin) leaveIce(on)
    if (size(ride.vx, ride.vy) > 60) ride.events.push({ type: 'jump', x: ride.x, y: ride.y })
    ride.on = null; ride.air = 0; ride.from = [ride.x, ride.y]
    if (ride.uy > 0.3) ride.dropped = true // out of the top of a loop
  }

  // Runs into the front of a line, out of the air or from another line.
  const land = (hit) => {
    const { path, seg, d } = hit, tx = path.tx[seg], ty = path.ty[seg], nx = ty, ny = -tx
    const { vx, vy } = ride, down = -dot(vx, vy, nx, ny), along = dot(vx, vy, tx, ty), speed = size(vx, vy)
    if (down > 45 && paintAt(path, path.pts[seg][0] + tx * d, path.pts[seg][1] + ty * d) === 'bounce') {
      ride.x = path.pts[seg][0] + tx * d + nx * 0.6; ride.y = path.pts[seg][1] + ty * d + ny * 0.6
      const up = Math.max(down * 0.92, 150)
      ride.vx = tx * along + nx * up; ride.vy = ty * along + ny * up
      ride.on = null; ride.air = 0
      ride.events.push({ type: 'bounce', x: ride.x, y: ride.y })
      return
    }
    const wall = Math.abs(ny) < 0.4
    if (down > (wall ? BUMP : ny > 0 ? 200 : hard)) { ride.x = path.pts[seg][0] + tx * d + nx; ride.y = path.pts[seg][1] + ty * d + ny; return end('crash', wall ? 'wall' : ny > 0 ? 'head' : 'hard') }
    if (ride.air > 6 && down > 25) ride.events.push({ type: 'land', hard: down / hard, x: ride.x, y: ride.y })
    // A landing along the line keeps the speed, a flat one costs it.
    const flat = down / (speed || 1), keep = flat < 0.42 ? 1 : flat > 0.8 ? 0 : (0.8 - flat) / 0.38
    sit(path, seg, d, (along < 0 ? -1 : 1) * (Math.abs(along) + (speed - Math.abs(along)) * keep))
  }

  const pullAt = (x, y) => {
    let gx = 0, gy = gravity
    for (const w of level.wind || []) if (x > w.box[0] && x < w.box[0] + w.box[2] && y > w.box[1] && y < w.box[1] + w.box[3]) { gx += w.push[0]; gy += w.push[1] }
    return [gx, gy]
  }

  // A line of another kind drawn along the ground works like paint on it.
  const paints = paths.filter((p) => typeof p.stroke === 'number' && p.kind !== 'snow')
  const paintAt = (path, x, y) => {
    if (!path.solid || !paints.length) return path.kind
    for (const p of paints) for (let c = 0; c < p.boxes.length; c++) {
      const box = p.boxes[c]
      if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue
      for (let i = c * 12; i <= Math.min(p.n, c * 12 + 12); i++) if ((p.pts[i][0] - x) ** 2 + (p.pts[i][1] - y) ** 2 < 49) return p.kind
    }
    return path.kind
  }

  const slide = () => {
    const p = ride.on, [gx, gy] = pullAt(ride.x, ride.y - 4)
    let i = ride.seg
    const tx = p.tx[i], ty = p.ty[i], nx = ty, ny = -tx, press = -dot(gx, gy, nx, ny)
    let v = ride.v + dot(gx, gy, tx, ty) * DT
    v -= v * drag * DT
    const rub = RUB * Math.max(0, press) * DT
    v = Math.abs(v) < rub ? 0 : v - Math.sign(v) * rub
    const kind = ride.kind = paintAt(p, ride.x, ride.y)
    if (kind === 'fast') v += (v < 0 ? -1 : 1) * Math.max(0, 1 - Math.abs(v) / 460) * 1100 * DT
    if (kind === 'slow') v -= Math.sign(v) * Math.max(0, Math.abs(v) - 42) * 5 * DT
    ride.v = v
    const k = ride.d / p.len[i], bend = p.bend[i] + (p.bend[i + 1] - p.bend[i]) * k
    if (press + v * v * bend < -gravity * 0.12) { place(); return takeOff() }

    const x0 = ride.x + nx, y0 = ride.y + ny
    ride.d += v * DT
    while (ride.d < 0 || ride.d > p.len[i]) {
      const up = ride.d > 0, next = up ? i + 1 : i - 1
      if (next < 0 || next >= p.n) {
        ride.d = up ? p.len[i] : 0; ride.seg = i; place()
        if (!goOn()) takeOff()
        return
      }
      const straight = dot(p.tx[i], p.ty[i], p.tx[next], p.ty[next]), rise = (p.tx[next] * p.ty[i] - p.ty[next] * p.tx[i]) * (up ? 1 : -1)
      if (straight < 0.82 && rise < 0) { ride.d = up ? p.len[i] : 0; ride.seg = i; place(); if (!goOn()) takeOff(); return }
      if (straight < 0.42) {
        ride.d = up ? p.len[i] : 0; ride.seg = i; place()
        if (Math.abs(v) > BUMP) return end('crash', 'wall')
        ride.v *= -0.15
        return
      }
      if (rise > 0 && straight < 0.97) { ride.v = v = v * (0.5 + straight / 2) }
      ride.d = up ? ride.d - p.len[i] : ride.d + p.len[next]
      i = ride.seg = next
    }
    place()
    // Another line across the way: he takes it, or it is a wall.
    const hit = meet(x0, y0, ride.x + p.ty[i], ride.y - p.tx[i], 0.02, p.stroke)
    if (!hit) return
    const across = Math.abs(dot(ride.vx, ride.vy, hit.path.tx[hit.seg], hit.path.ty[hit.seg])) / (Math.abs(v) || 1)
    if (across < 0.42 && hit.path.kind !== 'bounce') {
      if (Math.abs(v) > BUMP) return end('crash', 'wall')
      ride.d -= ride.v * DT * 2; ride.d = Math.max(0, Math.min(p.len[i], ride.d)); ride.v *= -0.15; place()
      return
    }
    skip = null
    land(hit)
    if (ride.on !== p) { skip = p.stroke; skipUntil = ride.ticks + 36 }
  }

  const fly = () => {
    const [gx, gy] = pullAt(ride.x, ride.y - 4), { x, y } = ride
    const x1 = x + ride.vx * DT + gx * DT * DT / 2, y1 = y + ride.vy * DT + gy * DT * DT / 2
    ride.vx += gx * DT; ride.vy += gy * DT
    const hit = meet(x, y, x1, y1, 9)
    if (hit) return land(hit)
    ride.x = x1; ride.y = y1
  }

  // Which way is up for him: across the line between his two runners, in the air
  // slowly along his flight. Turned a little each step, never in a jump.
  const lean = () => {
    let wx, wy, fast
    const p = ride.on
    if (p) {
      const find = (off) => {
        let i = ride.seg, d = ride.d + off
        while (d < 0 && i > 0 && dot(p.tx[i], p.ty[i], p.tx[i - 1], p.ty[i - 1]) > 0.7) { i--; d += p.len[i] }
        while (d > p.len[i] && i < p.n - 1 && dot(p.tx[i], p.ty[i], p.tx[i + 1], p.ty[i + 1]) > 0.7) { d -= p.len[i]; i++ }
        return [p.pts[i][0] + p.tx[i] * d, p.pts[i][1] + p.ty[i] * d]
      }
      const a = find(-TIP), b = find(TIP), l = size(b[0] - a[0], b[1] - a[1]) || 1
      wx = (b[1] - a[1]) / l; wy = -(b[0] - a[0]) / l; fast = 16
    } else {
      const s = size(ride.vx, ride.vy) || 1, way = Math.abs(ride.vx) < 20 ? 0 : Math.sign(ride.vx)
      const k = s < 60 ? 0 : 0.8
      wx = way * ride.vy / s * k; wy = -Math.abs(ride.vx) / s * k - (1 - k)
      const l = size(wx, wy) || 1
      wx /= l; wy /= l; fast = 2.6
    }
    const turn = ride.ux * wy - ride.uy * wx, same = dot(ride.ux, ride.uy, wx, wy)
    const want = same < 0 ? (turn < 0 ? -1 : 1) : turn, most = fast * DT
    const by = Math.max(-most, Math.min(most, want))
    const ux = ride.ux - ride.uy * by, uy = ride.uy + ride.ux * by, l = size(ux, uy)
    ride.ux = ux / l; ride.uy = uy / l
  }

  const look = () => {
    const bx = ride.x + ride.ux * 13, by = ride.y + ride.uy * 13
    ;(level.stars || []).forEach(([x, y], i) => {
      if (!ride.stars[i] && (bx - x) ** 2 + (by - y) ** 2 < 24 * 24) { ride.stars[i] = true; ride.events.push({ type: 'star', i, x, y }) }
    })
    ;(level.bells || []).forEach(({ at: [x, y] }, i) => {
      if (!ride.bells[i] && (bx - x) ** 2 + (by - y) ** 2 < 24 * 24) { ride.bells[i] = true; ride.rang = ride.time; ride.events.push({ type: 'bell', i, x, y }) }
    })
    for (const { box } of level.spikes || []) if (touches(bx, by, 7, box)) return end('crash', 'spikes')
    for (const m of level.movers || []) if (touches(bx, by, 7, moverAt(m, ride.time))) return end('crash', 'mover')
    for (const g of level.gates || []) if (!ride.bells[g.bell] && touches(bx, by, 7, g.box)) return end('crash', 'gate')
    for (const h of level.holes || []) if (ride.time > (ride.dug || 0) && (bx - h.from[0]) ** 2 + (by - h.from[1]) ** 2 < 17 * 17) {
      const speed = Math.max(size(ride.vx, ride.vy), 90)
      if (ride.on) takeOff()
      ride.x = h.to[0] - ride.ux * 13; ride.y = h.to[1] - ride.uy * 13
      ride.vx = h.out[0] * speed; ride.vy = h.out[1] * speed
      ride.dug = ride.time + 0.5
      ride.events.push({ type: 'hole', x: h.to[0], y: h.to[1] })
    }
    const top = [ride.x + ride.ux * 20, ride.y + ride.uy * 20]
    if (solids.some((s, i) => paths[i + 1].alive && inside(top, s))) return end('crash', ride.on ? 'head' : 'wall')
    if (level.flag) {
      const [fx, fy] = level.flag
      if (Math.abs(ride.x - fx) < 15 && ride.y > fy - 58 && ride.y < fy + 8) return end('done')
    }
  }

  ride.step = () => {
    ride.events.length = 0
    ride.ticks++
    ride.time = ride.ticks * TICK
    for (const p of paths) if (p.thin && ride.thin[p.ground] < ride.time && p.alive) { p.alive = false; ride.events.push({ type: 'break', i: p.ground }); if (ride.on === p) takeOff() }
    if (ride.state === 'crash') { ride.body.forEach(tumble); return ride }
    for (let k = 0; k < PARTS && ride.state !== 'crash'; k++) {
      if (ride.on) slide(); else { ride.air += 1 / PARTS; fly() }
      if (ride.state === 'crash') break
      lean()
      if (ride.state === 'ride') look()
      else if (ride.state === 'done') {
        // He brakes and comes to stand just behind the flag.
        ride.brake ??= Math.max(4.5, Math.sqrt(ride.vx * ride.vx + ride.vy * ride.vy) / 28)
        ride.v *= 1 - ride.brake * DT; ride.vx *= 1 - ride.brake * DT
      }
    }
    if (ride.state !== 'ride') return ride
    // He sits the way he slides.
    const way = ride.on ? ride.v * -ride.on.tx[ride.seg] * ride.uy : 0
    backwards = way * ride.face < -14 ? backwards + 1 : 0
    if (backwards > 8) { ride.face = -ride.face; backwards = 0 }
    ride.best = Math.max(ride.best, (ride.x - level.start[0]) * dir)
    if (ride.y > (level.floor ?? H + 40)) return end('crash', 'fell'), ride
    if (!endless && (ride.x < -50 || ride.x > W + 50)) return end('crash', 'out'), ride
    if (size(ride.x - lately[0], ride.y - lately[1]) > 14) { lately = [ride.x, ride.y]; still = 0 } else still++
    // To and fro in a dip he would swing for a long time.
    const now = ride.on && Math.abs(ride.v) > 6 ? Math.sign(ride.v * -ride.on.tx[ride.seg] * ride.uy) : went
    if (now !== went) { went = now; turns++ }
    if (still > 100 || turns > 5 || ride.ticks > longest) end('crash', 'slow')
    return ride
  }

  // After a fall sled and rider roll on by themselves for a moment.
  const tumble = (b) => {
    for (let k = 0; k < PARTS; k++) {
      const x1 = b.x + b.vx * DT, y1 = b.y + b.vy * DT
      b.vy += gravity * DT; b.a += b.w * DT
      const hit = meet(b.x, b.y, x1, y1, 0.02)
      if (!hit) { b.x = x1; b.y = y1; continue }
      const nx = hit.path.ty[hit.seg], ny = -hit.path.tx[hit.seg], into = dot(b.vx, b.vy, nx, ny)
      b.vx = (b.vx - nx * into * 1.35) * 0.86; b.vy = (b.vy - ny * into * 1.35) * 0.86; b.w *= 0.7
      b.x += nx * 0.4; b.y += ny * 0.4
    }
  }

  // How high the next line below him is, for his shadow.
  ride.floor = (x) => {
    const hit = meet(x, ride.y, x, ride.y + 170, 0.02)
    return hit ? hit.path.pts[hit.seg][1] + hit.path.ty[hit.seg] * hit.d : null
  }

  // He starts on the ramp, a push behind him.
  sit(paths[0], 0, left ? paths[0].len[0] * 0.62 : paths[0].len[0] * 0.38, dir * 60)
  ride.lines = 0
  ride.touched = false
  const n = [paths[0].ty[0], -paths[0].tx[0]]
  ride.ux = n[0]; ride.uy = n[1]
  return ride
}

// A whole ride at once.
export function rideOut(level, strokes, options) {
  const ride = createRide(level, strokes, options), way = []
  while (ride.state === 'ride') { ride.step(); way.push([ride.x, ride.y]) }
  return { state: ride.state, why: ride.why, stars: ride.stars.filter(Boolean).length, seconds: ride.time, x: ride.x, y: ride.y, best: ride.best, lines: ride.lines, way }
}
