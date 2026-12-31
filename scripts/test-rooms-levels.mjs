// Can somebody who has never played beat the computer in the rooms? A simulated beginner
// (human-player.mjs) sees everything 250 ms late, aims a little off and presses one key
// after the other. Easy: at least 80 of 100 won, Medium 30 to 70, Hard some.
//
//   node scripts/test-rooms-levels.mjs [game or all] [matches per level, 100] [seats, 2]
//
// With more seats the others are computer players of the same level; in Wet Paint one of
// them is on the beginner's side.
import { BEGINNER, FAIR, player } from './human-player.mjs'

const DIR = new URL('../src/components/play/shared/', import.meta.url)
const rules = async (id) => (await import(new URL(`games/${id}.js`, DIR))).default
const { Track } = await import(new URL('track.js', DIR)), { cleanOptions } = await import(new URL('games/list.js', DIR))
const { cos, sin, atan2, PI, abs, hypot, floor, max, min } = Math
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI))
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

// How far off they are when they compare places: a little with each, and in one decision of ten by a lot.
const judge = (me, far) => { const much = far * (me.any() < 0.1 ? 4 : 1); return () => (me.any() + me.any() - 1) * 2 * much }

/* Each gives a function that is asked about 60 times a second and answers with an input. */
const PEOPLE = {
  // Four keys. Goes where they see most to paint, thinks anew about twice a second, and
  // throws the tin a while after it is full.
  'wet-paint'(R, seat, me) {
    let until = 0, keys = [0, 0], full = 0, b = 0
    return (s, n) => {
      const seen = me.see(() => ({ p: { ...s.people[seat] }, w: s.w, h: s.h, cells: s.cells.slice() }))
      if (!seen) return { x: 0, y: 0, b: 0 }
      const { p } = seen, free = (x, y) => { const c = R.at(seen, x, y); return c === 3 ? -1 : c === p.team + 1 ? 0 : c ? 1.5 : 1 }
      if (n >= until && !me.slips()) {
        until = n + 24 + me.any() * 24
        const off = judge(me, 1)
        let best = -1e9
        for (let i = 0; i < 8; i++) {
          const a = (i * PI) / 4
          let good = off() + cos(a - p.a) * 0.5
          for (let d = 1; d < 6; d += 0.8) { const v = free(p.x + cos(a) * d, p.y + sin(a) * d); if (v < 0) { if (d < 2) good -= 3; break } good += v }
          if (good > best) { best = good; keys = [Math.round(cos(a)), Math.round(sin(a))] }
        }
        if (best < 1.2) { // all theirs around here: off to the other half
          keys = [p.team ? -1 : 1, me.any() < 0.5 ? -1 : 1]
          until += 30
        }
      }
      full = p.tin > 0.7 ? full || n + 20 + me.any() * 60 : 0
      b = full && n > full && n % 16 < 4 ? 1 : 0
      const l = hypot(...keys) || 1
      return { x: Math.round((keys[0] / l) * 127), y: Math.round((keys[1] / l) * 127), b }
    }
  },

  // Four keys and the mouse. Drives towards the nearest one, points at where they saw them,
  // not ahead of them, fires when nothing is between, and tries to get out of the way.
  'tin-tanks'(R, seat, me) {
    let until = 0, keys = [0, 0], a = 0, off = 0, fire = 0, side = 1, b = 0
    return (s, n) => {
      const seen = me.see(() => ({ k: s.k, go: s.go, W: s.W, H: s.H, rows: s.rows, tanks: s.tanks.map((t) => ({ ...t })), shells: s.shells.map((o, i) => ({ ...o, of: o, i })) }))
      if (!seen) return { x: 0, y: 0, a: 0, b: 0 }
      const p = seen.tanks[seat], f = R.fence(seen), others = seen.tanks.filter((t, i) => t.in && i !== seat).sort((x, y) => hypot(x.x - p.x, x.y - p.y) - hypot(y.x - p.x, y.y - p.y)), to = others[0]
      if (!p.in || !to) return { x: 0, y: 0, a, b: 0 }
      const d = hypot(to.x - p.x, to.y - p.y), clear = R.yard.sees(seen, p.x, p.y, to.x, to.y, f)
      if (n % 30 === 0) off = me.off(0.09)
      // The hand takes the mouse there, not at once.
      const want = atan2(to.y - p.y, to.x - p.x) + off, turn = wrap(want - a)
      a = wrap(a + max(-0.16, min(0.16, turn * 0.25)))
      if (n >= until) {
        until = n + 12 + me.any() * 14
        const danger = me.next(seen.shells.filter((o) => o.on && (floor(o.i / 3) !== seat || o.free) && hypot(o.x - p.x, o.y - p.y) < 3.2 && (p.x - o.x) * o.vx + (p.y - o.y) * o.vy > 0), (o) => hypot(o.x - p.x, o.y - p.y))[0]
        let x, y
        if (danger) { // across its way, to the side on which they are
          const v = hypot(danger.vx, danger.vy), nx = -danger.vy / v, ny = danger.vx / v, on = (p.x - danger.x) * nx + (p.y - danger.y) * ny
          x = nx * (on < 0 ? -1 : 1); y = ny * (on < 0 ? -1 : 1)
        } else if (clear && d < 6) {
          if (me.any() < 0.25) side = -side
          x = -((to.y - p.y) / d) * side + ((to.x - p.x) / d) * (d < 3 ? -0.7 : 0.3); y = ((to.x - p.x) / d) * side + ((to.y - p.y) / d) * (d < 3 ? -0.7 : 0.3)
        } else {
          const far = R.yard.ways(seen, floor(to.x), floor(to.y), f), cx = floor(p.x), cy = floor(p.y)
          let best = far[cy * seen.W + cx]; x = 0; y = 0
          for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = cx + i, Y = cy + j; if (X >= 0 && Y >= 0 && X < seen.W && Y < seen.H && far[Y * seen.W + X] < best) { best = far[Y * seen.W + X]; x = X + 0.5 - p.x; y = Y + 0.5 - p.y } }
        }
        const l = hypot(x, y) || 1
        keys = [abs(x / l) > 0.38 ? Math.sign(x) : 0, abs(y / l) > 0.38 ? Math.sign(y) : 0]
      }
      if (clear && abs(turn) < 0.12 && n > fire && !me.slips()) { fire = n + 32 + me.any() * 40; b = n + 5 }
      const l = hypot(...keys) || 1
      return { x: Math.round((keys[0] / l) * 127), y: Math.round((keys[1] / l) * 127), a, b: n < b ? 1 : 0 }
    }
  },

  // Looks at the piece, finds a good place for it, not the best, turns it, moves it key by
  // key, and lets it drop.
  'row-rush'(R, seat, me) {
    const { W, ROWS, NONE } = R.look, KEY = { left: 1, right: 2, down: 4, drop: 8, turn: 16 }
    let piece = -1, plan = null, at = 0, press = 0, end = 0
    const well = (cells, turn, kind, x) => {
      const shape = R.TURNS[kind][turn], hit = (y) => shape.some(([cx, cy]) => x + cx < 0 || x + cx >= W || y + cy >= ROWS || (y + cy >= 0 && cells[(y + cy) * W + x + cx]))
      let y = -2
      if (hit(y)) return null
      while (!hit(y + 1)) y++
      const now = cells.slice()
      for (const [cx, cy] of shape) if (y + cy >= 0) now[(y + cy) * W + x + cx] = 1
      let holes = 0, high = 0, rows = 0, uneven = 0, before = null
      for (let r = 0; r < ROWS; r++) if (now.slice(r * W, r * W + W).every(Boolean)) rows++
      for (let c = 0; c < W; c++) { let top = 0; while (top < ROWS && !now[top * W + c]) top++; for (let r = top; r < ROWS; r++) if (!now[r * W + c]) holes++; high += ROWS - top; if (before !== null) uneven += abs(before - top); before = top }
      return rows * 3 - holes * 1.6 - high * 0.35 - uneven * 0.22
    }
    return (s, n) => {
      const seen = me.see(() => { const w = s.wells[seat]; return { ...w, cells: w.cells.slice() } }), now = s.wells[seat]
      if (n < end) return { b: press, col: 0 }
      if (press) { press = 0; at = max(at, n + 7 + me.any() * 6); return { b: 0, col: 0 } }
      if (!seen || seen.kind === NONE || seen.n !== now.n || now.kind === NONE) return { b: 0, col: 0 }
      const tap = (key, steps = 4) => { press = KEY[key]; end = n + steps; return { b: press, col: 0 } }
      if (piece !== seen.n) {
        const off = judge(me, 1)
        piece = seen.n; at = n + 22 + me.any() * 26; plan = { turn: 0, x: seen.x, good: -1e9 }
        for (let turn = 0; turn < 4; turn++) for (let x = -2; x < W; x++) { const w = well(seen.cells, turn, seen.kind, x), good = w === null ? -1e9 : w + off(); if (good > plan.good) plan = { turn, x, good } }
        if (me.any() < 1 / 30) plan.x += me.any() < 0.5 ? 1 : -1 // now and then a column off
        return { b: 0, col: 0 }
      }
      if (n < at || me.slips()) return { b: 0, col: 0 }
      if (now.turn !== plan.turn) return tap('turn')
      if (now.x !== plan.x) { if (now.x === plan.stuck) plan.x = now.x; plan.stuck = now.x; return tap(now.x < plan.x ? 'right' : 'left') }
      return tap('drop')
    }
  },
}

function match(R, id, level, seats, seed) {
  const s = R.create({ seats, seed: seed * 7919, options: cleanOptions(id, {}) }), any = dice(seed * 127 + 11), who = seed % seats
  const minds = Array.from({ length: seats }, (_, i) => ({ level, rand: seed * 131 + i })), tracks = minds.map(() => new Track(R.input.neutral)), ask = PEOPLE[id](R, who, player(any, BEGINNER))
  let n = 0, end = null, k = 0
  while (!(end = R.over(s)) && n < 128 * 1200) {
    n++
    if (n * 60 >= (k + 1) * 128) tracks[who].push(n, { ...ask(s, ++k), seen: 0 })
    if (n % 8 === 0) minds.forEach((mind, i) => { if (i !== who) tracks[i].push(n, { ...R.bot(s, i, mind), seen: 0 }) })
    R.step(s, tracks.map((t) => t.take(n)))
  }
  const first = end?.places.filter((p) => p.place === 1) ?? []
  return { won: first.some((p) => p.seat === who) && first.length < seats, seconds: n / 128 }
}

const [which = 'all', rounds = 100, seats = 2] = process.argv.slice(2)
let wrong = 0
for (const id of which === 'all' ? Object.keys(PEOPLE) : [which]) {
  const R = await rules(id)
  Object.entries(FAIR).forEach(([mode, [least, most]], i) => {
    const all = Array.from({ length: +rounds }, (_, k) => match(R, id, i + 1, +seats, k + 1)), of = Math.round((all.filter((r) => r.won).length / all.length) * 100), long = all.reduce((sum, r) => sum + r.seconds, 0) / all.length
    const good = of >= least && of <= most
    wrong += !good
    console.log(`${good ? 'ok  ' : 'FAIL'} ${id}, ${seats} seats, ${mode}: a beginner wins ${of} of 100 (${least} to ${most}), a match takes ${Math.round(long)} s`)
  })
}
process.exitCode = wrong ? 1 : 0
