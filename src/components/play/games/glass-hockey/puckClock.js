// Where the puck is shown, and when.
//
// My mallet is drawn in my own time, a little ahead of the server; the mallet of the
// other is drawn as the server last told it, a little behind. A puck drawn in one of
// the two would fly through a mallet in the other and jump back. So the puck has a
// clock of its own: near my mallet it shows my time, near theirs it shows theirs, and
// on the way it runs a little faster or slower. Nobody sees that, and every hit is
// seen where it happens.
//
//   const puck = makePuckClock(live)       takes live.onStep
//   puck.show(f, dt, mine, others, over)   mine: {x, y} of the own mallet as drawn or null; others: a list
//     → { x, y, w, vx, vy, t, events, … }  the same object every time
import { MOST_JUMP, NEAR } from './look.js'

const SIZE = 512, MASK = SIZE - 1
const FASTER = 0.9, SLOWER = 0.5       // how much the clock may run beside the real one
const FADE = 0.09                      // seconds in which a correction disappears
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smooth = (t) => t * t * (3 - 2 * t)

export default function makePuckClock(live, { L, HOLD, CHEER, teamOf }, seat) {
  const own = teamOf(Math.max(0, seat)) ? 1 : -1
  const at = new Int32Array(SIZE).fill(-1e9)
  const row = Array.from({ length: SIZE }, () => ({ x: 0, y: 0, vx: 0, vy: 0, w: 0, hits: 0, by: -1, wait: 0, held: 0, side: 1 }))
  const out = { x: 0, y: 0, w: 0, vx: 0, vy: 0, wait: 0, held: 0, side: 1, by: -1, t: 0, lag: 0, off: 0, events: [] }
  let t = null, lag = 0, offX = 0, offY = 0, before = null

  const keep = (s, step) => {
    const r = row[step & MASK], p = s.puck
    at[step & MASK] = step
    r.x = p.x; r.y = p.y; r.vx = p.vx; r.vy = p.vy; r.w = p.w
    r.hits = s.hits; r.by = s.by; r.wait = s.wait; r.held = s.held; r.side = s.side
  }
  const has = (step) => at[step & MASK] === step
  /** The step kept at or before n, and the one after: pictures alone leave gaps. */
  const below = (n) => { for (let i = 0; i < 24; i++) if (has(n - i)) return n - i; return null }
  const above = (n) => { for (let i = 0; i < 24; i++) if (has(n + i)) return n + i; return null }
  function place(when) {
    const a = below(Math.floor(when)), b = above(Math.floor(when) + 1)
    if (a === null && b === null) return null
    const p = row[(a ?? b) & MASK], q = row[(b ?? a) & MASK]
    const jump = Math.hypot(q.x - p.x, q.y - p.y) > MOST_JUMP * Math.max(1, (b ?? 0) - (a ?? 0))
    const k = a === null || b === null || jump ? 0 : (when - a) / (b - a)
    return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, row: p }
  }

  live.onStep = (s, step, sure) => {
    // A new picture: what was believed until now is about to be written over.
    const p = sure && t !== null ? place(t) : null
    if (p) before = { ...p.row, x: p.x, y: p.y }
    keep(s, step)
  }

  // What happened on the way from one shown moment to the next. A hit is a bend in
  // the way: the page may count the touches of one strike differently than the server.
  let quiet = 0
  function tell(r, hard, hit) {
    if (hard < (hit ? 0.35 : 0.25) || r.wait || (hit && t - quiet < 10)) return
    if (hit) quiet = t
    out.events.push({ kind: hit ? 'hit' : 'wall', hard, by: r.by, x: r.x, y: r.y })
  }
  function listen(from, to) {
    let last = below(Math.floor(from))
    for (let n = Math.floor(from) + 1; n <= Math.floor(to); n++) {
      if (!has(n)) continue
      const r = row[n & MASK], p = last === null ? r : row[last & MASK]
      last = n
      if (!p.wait) tell(r, Math.hypot(r.vx - p.vx, r.vy - p.vy), r.hits !== p.hits)
    }
  }

  return {
    show(f, dt, mine, others, over = false) {
      const watching = !f.mine
      if (watching) { keep(f.past, f.past.t); keep(f.next, f.next.t) }
      const now = watching ? f.past.t + (f.next.t - f.past.t) * f.k : f.step - 1 + f.j
      out.events.length = 0
      if (before && t !== null) {
        const after = place(t), dx = before.x - (after?.x ?? before.x), dy = before.y - (after?.y ?? before.y)
        offX += dx; offY += dy
        if (Math.hypot(offX, offY) > 0.45 || after?.row.wait) offX = offY = 0
        // A hit before the shown moment that nobody knew of.
        if (after && before.hits !== after.row.hits) tell(after.row, Math.hypot(after.row.vx - before.vx, after.row.vy - before.vy) * 0.3, true)
        before = null
      }
      const fade = Math.exp(-dt / FADE)
      offX *= fade; offY *= fade

      const most = watching ? 0 : Math.max(0, now - f.shown)
      if (t === null || now - t > 200 || t > now + 40) { t = now - most * 0.5; lag = most * 0.5 }
      // How near is it to me and to the others? A goal counts like its keeper.
      const from = (p, q) => Math.max(0, Math.hypot(p.x - q.x, p.y - q.y) - NEAR)
      const far = (p) => from(p, out), ahead = place(now)
      const goal = (side) => Math.max(0, Math.hypot(Math.max(0, Math.abs(out.x) - 0.12), side * L - out.y) - 0.03)
      const me = Math.min(mine ? Math.min(far(mine), ahead ? from(mine, ahead) : 9) : 9, goal(own)), they = Math.min(goal(-own), ...others.map(far))
      const want = over ? 0 : most * smooth(clamp(me / Math.max(1e-3, me + they), 0, 1)) // after the end it runs on to the last place
      const steps = dt * 128
      const hurry = me < 0.12 ? 2 : 1                    // I am about to strike: it must be here in time
      lag = clamp(lag + clamp(want - lag, -FASTER * hurry * steps, SLOWER * steps), 0, most)
      const was = t
      t = Math.max(t, now - lag)
      const p = place(t)
      if (!p) return null
      listen(was, t)
      const { row: r } = p
      Object.assign(out, { x: p.x + offX, y: p.y + offY, vx: r.vx, vy: r.vy, w: r.w, wait: r.wait, held: r.held, side: r.side, by: r.by, t, lag, off: Math.hypot(offX, offY) })
      out.late = r.held > HOLD * 0.5 ? r.held / HOLD : 0
      out.fell = r.wait > CHEER - 200 && r.wait > 0 && Math.abs(p.y) > L ? (CHEER - r.wait) / 128 : -1
      return out
    },
  }
}
