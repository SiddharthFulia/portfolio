// The page's part of a live game against a small server in this file, with a line
// that is slow, uneven and sometimes stands still. The time is made up, so it runs in a moment.
//   node scripts/test-rooms-net.mjs
import assert from 'node:assert/strict'
import { Reader, Writer, diff } from '../src/components/play/shared/codec.js'
import { BIN, EARLY, STEP_MS, wholeTick } from '../src/components/play/shared/protocol.js'
import { Track } from '../src/components/play/shared/track.js'
import makeClock from '../src/components/play/net/clock.js'
import makeLive from '../src/components/play/net/live.js'

// Two points on a line. The first one goes where its player steers and hops, the second one by itself.
const rules = {
  create: () => ({ x: [0, 0], v: [0, 0], hops: 0, n: 0 }),
  step(s, inputs) {
    s.n++
    const me = inputs[0]
    if (me) { s.v[0] += (me.b & 1 ? 3 : 0) - (me.b & 2 ? 3 : 0) - s.v[0] * 0.02; if (me.hit & 4) s.hops++ }
    s.v[1] = 100
    for (const i of [0, 1]) s.x[i] += s.v[i] / 128
  },
  write(s, w) { for (const i of [0, 1]) w.fix(s.x[i], 8).fix(s.v[i], 50); w.u16(s.hops).u16(s.n) },
  read: (r) => { const s = { x: [], v: [] }; for (const i of [0, 1]) { s.x[i] = r.fix(8); s.v[i] = r.fix(50) } s.hops = r.u16(); s.n = r.u16(); return s },
  input: { neutral: { b: 0 }, write: (i, w) => w.u8(i.b), read: (r) => ({ b: r.u8() }) },
  soft: (s) => [s.x[0]],
}

function play({ delay, jitter, stops, seconds, drift = 0, pause = 0, over = Infinity }) {
  let seed = 7
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const T0 = 5000.3
  // After a long pause the server does 32 of the missing steps and puts its clock back for the others.
  const PAUSED = 10_000
  let putBack = 0
  const serverTick = (now) => (now * (1 + drift)) / STEP_MS + T0 - putBack
  const pipe = () => { const q = []; let free = 0; return { put(now, m) { free = Math.max(free, now + delay / 2 + random() * jitter + (random() < stops ? 200 : 0)); q.push({ at: free, m }) }, get(now) { return q.length && q[0].at <= now ? q.shift().m : null } } }
  const up = pipe(), down = pipe()
  const clock = makeClock()
  const at = Math.ceil(T0) + 200, state = rules.create(), track = new Track(rules.input.neutral)
  let done = at - 1, before = null, margin = 127, late = 0, inputs = 0, refused = 0, deafUntil = 0
  const live = makeLive({ clock, send: (b) => { up.put(now, b); return true }, seat: 0, seats: 2, at, options: {} })
  live.rules = rules
  // Every step is told in order, and starts again from a picture.
  let told = null, gaps = 0
  live.onStep = (s, step, sure) => { if (!sure && step !== 1 && step !== told + 1) gaps++; told = step }
  const w = new Writer(), w2 = new Writer()
  let now = 0, lastPing = -1000, last = null
  const seen = { back: 0, jump: 0, off: 0, frames: 0, gap: 0, end: 0 }
  const picture = (tick) => {
    w.start(); rules.write(state, w)
    const bytes = w.bytes().slice()
    w2.start().u8(before ? BIN.DELTA : BIN.FULL).u16(tick & 0xffff)
    if (before) diff(before, bytes, w2); else w2.put(bytes)
    before = bytes
    down.put(now, w2.bytes().slice())
  }
  const END = at + Math.round((over * 1000) / STEP_MS)
  let ended = false
  const steps = () => { for (const due = Math.min(END, Math.floor(serverTick(now))); done < due;) { done++; if (done > at) rules.step(state, [track.take(done), null]); if (done >= at && (done % 2 === 0 || done === END)) picture(done); if (done === END) down.put(now, 'end') } }
  let frames = 0
  for (now = 0; now < seconds * 1000; now += 1) {
    const stands = now >= PAUSED && now < PAUSED + pause
    // The steps come first then, and after them what the line has brought in the meantime.
    if (pause && now === PAUSED + pause) { putBack = Math.max(0, Math.floor(serverTick(now)) - done - 32); steps() }
    for (let m; !stands && (m = up.get(now));) {
      const r = new Reader(m), kind = r.u8()
      if (kind === BIN.PING) { const t = serverTick(now); down.put(now, new Writer(16).u8(BIN.PONG).u32(r.u32()).u32(Math.floor(t)).u8((t % 1) * 256).i8(margin).bytes()); margin = 127; continue }
      const tick = wholeTick(r.u16(), done)
      r.u8()
      inputs++
      if (tick <= done) late++
      margin = Math.min(margin, Math.max(-100, Math.min(100, tick - done - 1)))
      if (tick - done - 1 > EARLY) { refused++; deafUntil = now; continue }
      track.push(Math.max(tick, done + 1), rules.input.read(r))
    }
    if (!stands) steps()
    for (let m; (m = down.get(now));) {
      if (m === 'end') { ended = true; live.finish(); continue }
      const r = new Reader(m), kind = r.u8()
      if (kind === BIN.PONG) { if (clock.pong(r.u32(), r.u32() + r.u8() / 256, now)) lastPing = -1000; live.margin(r.i8()) } else live.message(kind, r, m.length, now)
    }
    if (now - lastPing >= (now < 400 ? 60 : 1000)) { lastPing = now; up.put(now, new Writer(8).u8(BIN.PING).u32(now).bytes()) }
    if (now % 16) continue
    const s = now / 1000
    live.input = { b: (Math.floor(s * 1.3) % 3 === 0 ? 1 : Math.floor(s * 1.3) % 3 === 1 ? 2 : 0) | (frames % 40 === 0 ? 4 : 0) }
    frames++
    const f = live.frame(now)
    if (!f || f.step < 1 || now < 4000) continue
    const other = f.past.x[1] + (f.next.x[1] - f.past.x[1]) * f.k
    const own = f.was.x[0] + (f.mine.x[0] - f.was.x[0]) * f.j + (f.off[0] || 0)
    if (last && ended) seen.end = Math.max(seen.end, Math.abs(own - last.own))
    else if (last) {
      const step = other - last.other
      if (step < -0.01) seen.back++
      seen.gap = Math.max(seen.gap, Math.abs(step - 1.6))
      seen.jump = Math.max(seen.jump, Math.abs(own - last.own - (f.mine.v[0] * 16) / 1000))
    }
    seen.off = Math.max(seen.off, Math.abs(f.off[0] || 0))
    seen.frames++
    last = { other, own }
  }
  return { ...seen, gaps, refused, deaf: Math.max(0, deafUntil - PAUSED - pause), late: `${late}/${inputs}`, lateShare: late / inputs, hops: [state.hops, Math.ceil(frames / 40)], ping: Math.round(clock.ping), error: Math.abs(clock.tick(now) - serverTick(now)).toFixed(2), stats: live.stats }
}

for (const [name, line] of Object.entries({
  good: { delay: 20, jitter: 2, stops: 0, seconds: 20 },
  far: { delay: 150, jitter: 5, stops: 0, seconds: 20 },
  bad: { delay: 150, jitter: 40, stops: 0.002, seconds: 40, drift: 0.0001 },
})) {
  const r = play(line)
  console.log(name, JSON.stringify(r))
  assert.equal(r.back, 0, `${name}: the others never go backwards`)
  assert.ok(r.frames > 500)
  assert.equal(r.gaps, 0, `${name}: no step is left out for onStep`)
  assert.ok(r.lateShare < 0.03, `${name}: the inputs are there in time`)
  assert.ok(Math.abs(r.hops[0] - r.hops[1]) <= 2, `${name}: every press counts once`)
  assert.ok(r.off < 0.5, `${name}: the own figure is hardly corrected`)
  if (name !== 'bad') assert.ok(r.gap < 0.5 && r.jump < 0.5, `${name}: everything moves evenly`)
}

// The server stood still for a moment, and its clock is not where the page thinks: whoever steers is heard at once again.
for (const [name, line] of Object.entries({
  'near, a pause of 0.4 s': { delay: 20, jitter: 2, stops: 0, seconds: 20, pause: 400 },
  'near, a pause of 1.2 s': { delay: 20, jitter: 2, stops: 0, seconds: 20, pause: 1200 },
  'far, a pause of 1.2 s': { delay: 150, jitter: 20, stops: 0, seconds: 20, pause: 1200 },
})) {
  const r = play(line)
  console.log(name, JSON.stringify(r))
  assert.equal(r.refused, 0, `${name}: every input counts`)
  assert.ok(r.error < 3, `${name}: the page knows the new time`)
}

// The match is over: the server says where the own figure really was, and it glides there. At full speed it moves 2.3 from one frame to the next.
for (const delay of [20, 60, 150]) {
  const r = play({ delay, jitter: 2, stops: 0, seconds: 12, over: 9.6 })
  console.log(`the end, ${delay} ms`, r.end.toFixed(2))
  assert.ok(r.end > 0 && r.end < 2.3, `the own figure doesn't hop at the end: ${r.end}`)
}
