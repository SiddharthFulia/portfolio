// Who is on the streets, and why: people walk or drive from home to work and
// to the shops and back again, vans carry goods from the factories to the shops,
// and a fire engine comes when something burns.
//
//   const traffic = makeTraffic()
//   traffic.step(s, dt, dark)  traffic.fire(s, i)  traffic.clear()  traffic.all
//
// Everyone has x, y on the map and dx, dy where they look.
import { around, COLS, HOMES, isZone, ROAD, SHOPS, TILE, WORKS } from './engine.js'

const PAINT = ['#e0524a', '#f0b33c', '#3f8fb5', '#f4efe2', '#5a9f7a', '#7a6fb0']
const MOST = 64

// The way over the streets from one lot to another.
export function wayOf(s, from, to) {
  const came = new Map(), queue = around(from).filter((i) => s.map[i] === ROAD)
  const ends = new Set(around(to).filter((i) => s.map[i] === ROAD))
  queue.forEach((i) => came.set(i, -1))
  for (let at = 0; at < queue.length; at++) {
    const i = queue[at]
    if (ends.has(i)) { const way = [to]; for (let j = i; j !== -1; j = came.get(j)) way.push(j); way.push(from); return way.reverse() }
    for (const n of around(i)) if (s.map[n] === ROAD && !came.has(n)) { came.set(n, i); queue.push(n) }
  }
  return null
}

export default function makeTraffic() {
  let all = [], next = 0, id = 0
  const one = (list) => list[Math.floor(Math.random() * list.length)]
  const middle = (i) => [(i % COLS + 0.5) * TILE, (Math.floor(i / COLS) + 0.5) * TILE]
  const send = (kind, way, speed) => {
    const [x, y] = middle(way[0]), [nx, ny] = middle(way[1])
    const who = { id: ++id, kind, way, k: 0, u: 0.35, speed, x: x + (nx - x) * 0.35, y: y + (ny - y) * 0.35, dx: Math.sign(nx - x), dy: Math.sign(ny - y), seen: 0, wait: 0, back: false, color: PAINT[id % PAINT.length], pace: 0 }
    all.push(who)
    return who
  }
  const spawn = (s, dark) => {
    const lots = { [HOMES]: [], [SHOPS]: [], [WORKS]: [] }
    for (let i = 0; i < s.map.length; i++) if (isZone(s.map[i]) && s.density[i] > 0.4 && s.powered[i]) lots[s.map[i]].push(i)
    const many = Math.min(MOST, 2 + s.people / 9) * (dark > 0.6 ? 0.4 : 1)
    if (all.length >= many) return
    const goods = lots[WORKS].length && lots[SHOPS].length && Math.random() < 0.22, from = one(goods ? lots[WORKS] : lots[HOMES])
    const to = goods ? one(lots[SHOPS]) : one(Math.random() < 0.55 && lots[SHOPS].length ? lots[SHOPS] : lots[WORKS].length ? lots[WORKS] : lots[SHOPS])
    if (from === undefined || to === undefined) return
    const way = wayOf(s, from, to)
    if (!way) return
    if (goods) send('van', way, 25)
    else if (way.length < 8 || Math.random() < 0.3) send('walk', way, 8 + Math.random() * 2.5)
    else send('car', way, 30 + Math.random() * 7)
  }
  return {
    get all() { return all },
    clear() { all = [] },
    fire(s, i) {
      const near = around(i).filter((n) => s.map[n] === ROAD)
      if (!near.length) return
      // From as far as twelve tiles of street away.
      const came = new Map([[near[0], -1]]), queue = [near[0]], far = new Map([[near[0], 0]])
      for (let at = 0; at < queue.length && far.get(queue[at]) < 12; at++) for (const n of around(queue[at])) if (s.map[n] === ROAD && !came.has(n)) { came.set(n, queue[at]); far.set(n, far.get(queue[at]) + 1); queue.push(n) }
      const way = []
      for (let j = queue.at(-1); j !== -1; j = came.get(j)) way.push(j)
      if (way.length > 1) { const who = send('engine', way, 58); who.u = 0; who.stay = 6; who.at = i }
    },
    step(s, dt, dark) {
      next -= dt
      if (next < 0) { next = 0.22; if (s.people > 0) spawn(s, dark) }
      for (const a of all) {
        a.seen = a.gone ? a.seen - dt * 3 : Math.min(1, a.seen + dt * 3)
        if (a.gone) continue
        if (a.wait > 0) { a.wait -= dt; a.seen = a.kind === 'engine' ? 1 : 0; if (a.wait <= 0) { if (a.back) a.gone = true; else { a.back = true; a.way.reverse(); a.k = 0; a.u = 0.35; a.seen = 0 } } continue }
        const to = a.way[a.k + 1], last = a.k + 2 === a.way.length
        if (to === undefined || (s.map[to] !== ROAD && !last)) { a.gone = true; continue }
        // Behind someone in the same lane one drives slower.
        let v = a.speed
        if (a.kind !== 'walk') for (const b of all) if (b !== a && b.kind !== 'walk' && !b.wait && !b.gone) { const fx = b.x - a.x, fy = b.y - a.y, ahead = fx * a.dx + fy * a.dy; if (ahead > 0.5 && ahead < 11 && Math.abs(fx * a.dy - fy * a.dx) < 2.4 && b.dx * a.dx + b.dy * a.dy > 0.5) v = Math.min(v, Math.max(0, (ahead - 7) * 6), b.speed) }
        const [x0, y0] = middle(a.way[a.k]), [x1, y1] = middle(to), cx = Math.sign(x1 - x0), cy = Math.sign(y1 - y0)
        a.u += (v * dt) / TILE
        a.pace += v * dt
        const side = a.kind === 'walk' ? 7.3 : 3.1
        // To the right of the way, and round the corners: the place is chased, not jumped to.
        const gx = x0 + (x1 - x0) * a.u - cy * side, gy = y0 + (y1 - y0) * a.u + cx * side, ease = 1 - 0.0008 ** (dt * (a.kind === 'walk' ? 0.6 : 1))
        const mx = (gx - a.x) * ease, my = (gy - a.y) * ease, d = Math.hypot(mx, my)
        a.x += mx; a.y += my
        if (d > 0.02) { const turn = 1 - 0.0001 ** dt; a.dx += (mx / d - a.dx) * turn; a.dy += (my / d - a.dy) * turn; const n = Math.hypot(a.dx, a.dy) || 1; a.dx /= n; a.dy /= n }
        const end = last ? (a.kind === 'engine' ? 0.5 : 0.65) : 1
        if (a.u >= end) { if (last) { a.wait = a.stay ?? 3 + Math.random() * 5; if (a.stay) a.back = true } else { a.k += 1; a.u -= 1 } }
      }
      all = all.filter((a) => a.seen > -0.01 || !a.gone)
    },
  }
}
