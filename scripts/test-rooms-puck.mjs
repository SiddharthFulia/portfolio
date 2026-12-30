// Glass Hockey over a slow line: is the puck where the mallets are when it is hit, and
// does it fly without jumping? The page's own live.js and puckClock.js against the real
// rules, in made-up time.
//   node scripts/test-rooms-puck.mjs
import assert from 'node:assert/strict'
import { Reader, Writer, diff } from '../src/components/play/shared/codec.js'
import { BIN, STEP_MS, wholeTick } from '../src/components/play/shared/protocol.js'
import { Track } from '../src/components/play/shared/track.js'
import makeClock from '../src/components/play/net/clock.js'
import makeLive from '../src/components/play/net/live.js'
import rules from '../src/components/play/shared/games/glass-hockey.js'
import makePuckClock from '../src/components/play/games/glass-hockey/puckClock.js'

const most = (list, k) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * k))]

function watch(trip, jitter, seconds) {
  let seed = 7, now = 0, before = null, last = null
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, T0 = 5000.3, serverTick = () => now / STEP_MS + T0
  const pipe = () => { const q = []; let free = 0; return { put(m) { free = Math.max(free, now + trip / 2 + random() * jitter); q.push({ at: free, m }) }, get: () => (q[0]?.at <= now ? q.shift().m : null) } }
  const up = pipe(), down = pipe(), clock = makeClock(), at = Math.ceil(T0) + 200, w = new Writer(), w2 = new Writer()
  const state = rules.create({ options: { goals: 11 }, seats: 2, seed: 3 }), tracks = [0, 1].map(() => new Track(rules.input.neutral)), other = { level: 2, rand: 10 }, me = { level: 3, rand: 55 }
  const live = makeLive({ clock, send: (b) => { up.put(b); return true }, seat: 0, seats: 2, at, options: {} })
  live.rules = rules
  const puck = makePuckClock(live, { ...rules.look, teamOf: rules.teamOf }, 0), seen = { beside: [], mine: [], theirs: [], inside: 0, frames: 0 }
  let done = at - 1, margin = 127
  for (; now < seconds * 1000 && !rules.over(state); now++) {
    for (let m; (m = up.get());) {
      const r = new Reader(m)
      if (r.u8() === BIN.PING) { const t = serverTick(); down.put(new Writer(16).u8(BIN.PONG).u32(r.u32()).u32(Math.floor(t)).u8((t % 1) * 256).i8(margin).bytes()); margin = 127; continue }
      const tick = wholeTick(r.u16(), done), back = r.u8()
      margin = Math.min(margin, Math.max(-100, tick - done - 1))
      tracks[0].push(Math.max(tick, done + 1), { ...rules.input.read(r), seen: back })
    }
    while (done < Math.floor(serverTick())) {
      if (++done > at) {
        if ((done - at) % 8 === 0) tracks[1].push(done, rules.bot(state, 1, other))
        rules.step(state, tracks.map((t) => t.take(done)))
      }
      if (done < at || done % 2) continue
      w.start(); rules.write(state, w)
      const bytes = w.bytes().slice()
      w2.start().u8(before ? BIN.DELTA : BIN.FULL).u16(done & 0xffff)
      if (before) diff(before, bytes, w2); else w2.put(bytes)
      before = bytes
      down.put(w2.bytes().slice())
    }
    for (let m; (m = down.get());) { const r = new Reader(m), kind = r.u8(); if (kind === BIN.PONG) { clock.pong(r.u32(), r.u32() + r.u8() / 256, now); live.margin(r.i8()) } else live.message(kind, r, m.length, now) }
    if (now % (now < 400 ? 60 : 1000) === 0) up.put(new Writer(8).u8(BIN.PING).u32(now).bytes())
    if (now % 16) continue
    const f = live.frame(now)
    if (!f || f.step < 1) continue
    if (now % 64 === 0) { const { top, ...wish } = rules.bot(f.mine, 0, me); live.input = wish }
    const between = (a, b, k, i) => ({ x: a.m[i].x + (b.m[i].x - a.m[i].x) * k, y: a.m[i].y + (b.m[i].y - a.m[i].y) * k })
    const mallets = [between(f.was, f.mine, f.j, 0), between(f.past, f.next, f.k, 1)], p = puck.show(f, 0.016, mallets[0], [mallets[1]])
    if (!p) continue
    seen.frames++
    for (const e of p.events) if (e.kind === 'hit') (e.by ? seen.theirs : seen.mine).push(Math.hypot(mallets[e.by].x - p.x, mallets[e.by].y - p.y))
    if (!p.wait && mallets.some((m) => Math.hypot(m.x - p.x, m.y - p.y) < 0.087)) seen.inside++
    if (last && !p.wait && !last.wait && !p.events.length) seen.beside.push(Math.abs(Math.hypot(p.x - last.x, p.y - last.y) / 0.016 - Math.hypot(p.vx, p.vy)))
    last = { x: p.x, y: p.y, wait: p.wait }
  }
  return seen
}

// Touching is .117 between the middles. Four of five hits must be right there; a few are strikes
// of the other that this page learns of too late, and those may be a little way off.
for (const [name, trip, jitter, jump, late] of [['a good line', 30, 4, 4, 0.19], ['a slow line', 150, 5, 8, 0.32]]) {
  const s = watch(trip, jitter, 90), say = `${name}: ${s.frames} frames, hits mine ${s.mine.length}, 80 % within ${most(s.mine, 0.8).toFixed(2)}, 95 % within ${most(s.mine, 0.95).toFixed(2)}, theirs ${s.theirs.length}, ${most(s.theirs, 0.8).toFixed(2)} and ${most(s.theirs, 0.95).toFixed(2)}, beside its speed at most ${most(s.beside, 1).toFixed(1)}, inside a mallet ${s.inside}`
  assert.ok(s.frames > 3000 && s.mine.length > 15 && s.theirs.length > 15, say)
  for (const list of [s.mine, s.theirs]) assert.ok(most(list, 0.8) < 0.17 && most(list, 0.95) < late, say)
  assert.ok(most(s.beside, 1) < jump, say)
  assert.ok(s.inside < s.frames * 0.01, say)
  console.log(`ok  ${say}`)
}
