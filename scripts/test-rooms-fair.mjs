// Is a slow line a disadvantage? Two computer players of the same strength, one 20 ms
// away, one 150 ms, each sees the match through the page's own prediction and answers
// over its line. The time is made up.
//   node scripts/test-rooms-fair.mjs <game> [duels] [far, in ms] [near] [trick]
// trick: what the second player ("far") tries. `lie`: says it saw the others as late as
// possible. `hold`: answers the server's pings 200 ms later than it could. `both`: both.
import { Reader, Writer, diff } from '../src/components/play/shared/codec.js'
import { GAMES, cleanOptions } from '../src/components/play/shared/games/list.js'
import { BIN, STEP_MS, mostSeen, wholeTick } from '../src/components/play/shared/protocol.js'
import { Track } from '../src/components/play/shared/track.js'
import makeClock from '../src/components/play/net/clock.js'
import makeLive from '../src/components/play/net/live.js'
import makePuckClock from '../src/components/play/games/glass-hockey/puckClock.js'
import makeGlide from '../src/components/play/games/tin-tanks/glide.js'

const [id = 'glass-hockey', duels = 200, far = 150, near = 20, trick = ''] = process.argv.slice(2)
const { default: rules } = await import(`../src/components/play/shared/games/${id}.js`)
const PROBE = 0x7f // the server's own ping, which a browser answers by itself
const every = 128 / GAMES[id].hz
const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647

// What this player sees: their own figure ahead, the others as they were shown.
const SEEN = {
  // The puck has a clock of its own between the two times.
  'glass-hockey'(f, me, mind, now, live) {
    const puck = (mind.puck ??= makePuckClock(live, { ...rules.look, teamOf: rules.teamOf }, me)), mix = (a, b, k) => a + (b - a) * k
    const m = f.mine.m.map((p, i) => (i === me ? p : { ...f.next.m[i], x: mix(f.past.m[i].x, f.next.m[i].x, f.k), y: mix(f.past.m[i].y, f.next.m[i].y, f.k) }))
    const p = puck.show(f, 0.016, m[me], m.filter((_, i) => i !== me))
    return p ? { ...f.mine, m, puck: p, wait: p.wait } : f.mine
  },
  // The others where they were shown, the tiles near oneself ahead and those farther away in the others' time.
  'thin-floor'(f, me) {
    const mix = (a, b, k) => a + (b - a) * k, own = f.mine.people[me], floor = rules.floorOf(f.mine.map, f.mine.people.length)
    const near = floor.tiles.map((_, i) => { const [x, z] = rules.middleOf(floor, i, f.mine.t); return Math.hypot(x - own.x, z - own.z) < 2.6 })
    return {
      ...f.mine, tile: near.map((n, i) => (n ? f.mine : f.past).tile[i]), when: near.map((n, i) => (n ? f.mine : f.past).when[i]),
      people: f.next.people.map((q, i) => { const p = f.past.people[i]; return i === me ? own : { ...q, x: mix(p.x, q.x, f.k), y: mix(p.y, q.y, f.k), z: mix(p.z, q.z, f.k) } }),
    }
  },
  // The lights near the own head are taken at once on the page, before the server says so.
  'ribbon-arena'(f, me, mind, now) {
    const gone = (mind.gone ??= {}), { x, y } = f.mine.ribbons[me], lights = f.past.lights.slice()
    for (let i = 0; i < lights.length; i += 3) {
      if (lights[i] && !(now - gone[i] < 700) && (lights[i + 1] - x) ** 2 + (lights[i + 2] - y) ** 2 < 6) gone[i] = now
      if (now - gone[i] < 700) lights[i] = 0
    }
    return { ...f.past, lights, ribbons: f.past.ribbons.map((r, i) => (i === me ? f.mine.ribbons[i] : r)) }
  },
  // The floor as the page guesses it, the others where they were shown.
  'wet-paint'(f, me) {
    const mix = (a, b, k) => a + (b - a) * k
    return { ...f.mine, people: f.next.people.map((q, i) => { const p = f.past.people[i]; return i === me ? f.mine.people[i] : { ...q, x: mix(p.x, q.x, f.k), y: mix(p.y, q.y, f.k) } }) }
  },
  // The marbles as the page guesses them, the other tanks on their springs.
  'tin-tanks'(f, me, mind, now, live) {
    const s = f.mine.round === f.next.round ? f.mine : f.next, told = live.newest.round === s.round ? live.newest : s, fence = rules.fence(s), glides = (mind.glides ??= s.tanks.map(makeGlide))
    if (mind.round !== s.round) { mind.round = s.round; for (const g of glides) g.reset() }
    return { ...s, tanks: s.tanks.map((q, i) => { if (i === me || !q.on) return q; const [x, y] = glides[i].at(s, fence, q, told.tanks[i], 0.016); return { ...q, x, y } }) }
  },
  'row-rush': (f, me) => ({ ...f.next, wells: f.next.wells.map((w, i) => (i === me ? f.mine.wells[i] : w)) }),
  // Everybody where the page guesses them to be by now.
  'marigold-mile': (f) => f.mine,
}[id]

function duel(seed, delays, level, tricky) {
  const random = dice(seed), T0 = 1000 + random() * 50
  const serverTick = (now) => now / STEP_MS + T0
  const pipe = (delay) => { const q = []; let free = 0; return { put(now, m) { free = Math.max(free, now + delay / 2 + random() * delay * 0.06); q.push({ at: free, m }) }, get(now) { return q.length && q[0].at <= now ? q.shift().m : null } } }
  const at = Math.ceil(T0) + 200, state = rules.create({ options: { ...cleanOptions(id), goals: 5, minutes: 2, rounds: 1 }, seats: 2, seed: seed * 7 })
  let now = 0
  const people = delays.map((delay, seat) => {
    const up = pipe(delay), down = pipe(delay), clock = makeClock()
    const live = makeLive({ clock, send: (b) => { up.put(now, b); return true }, seat, seats: 2, at, options: {} })
    live.rules = rules
    return { up, down, clock, live, track: new Track(rules.input.neutral), margin: 127, trips: [], mind: { level, rand: seed * 31 + seat }, phase: Math.floor(random() * 16), thinks: 0 }
  })
  const w = new Writer(), w2 = new Writer(16384)
  let done = at - 1, before = null, result = null
  const held = []
  for (now = 0; !result; now++) {
    for (const p of people) for (let m; (m = p.up.get(now));) {
      const r = new Reader(m), kind = r.u8()
      if (kind === BIN.PING) { const t = serverTick(now); p.down.put(now, new Writer(16).u8(BIN.PONG).u32(r.u32()).u32(Math.floor(t)).u8((t % 1) * 256).i8(p.margin).bytes()); p.margin = 127; continue }
      if (kind === PROBE) { p.trips.push(now - r.u32()); if (p.trips.length > 8) p.trips.shift(); continue }
      const tick = wholeTick(r.u16(), done), claim = r.u8()
      const trip = [...p.trips].sort((a, b) => a - b)[p.trips.length >> 1] ?? 0
      const seen = Math.min((trick === 'lie' || trick === 'both') && p === people[tricky] ? 255 : claim, mostSeen(trip, every))
      seens[p === people[tricky] ? 'far' : 'near'].push(seen)
      p.margin = Math.min(p.margin, Math.max(-100, tick - done - 1))
      p.track.push(Math.max(tick, done + 1), { ...rules.input.read(r), seen })
    }
    for (const due = Math.floor(serverTick(now)); done < due && !result;) {
      done++
      if (done > at) { rules.step(state, people.map((p) => p.track.take(done))); result = rules.over(state) }
      if (done < at || (done - at) % every) continue
      w.start(); rules.write(state, w)
      const bytes = w.bytes().slice()
      w2.start().u8(before ? BIN.DELTA : BIN.FULL).u16(done & 0xffff)
      if (before) diff(before, bytes, w2); else w2.put(bytes)
      before = bytes
      const m = w2.bytes().slice()
      for (const p of people) p.down.put(now, m)
    }
    people.forEach((p, i) => {
      for (let m; (m = p.down.get(now));) {
        const r = new Reader(m), kind = r.u8()
        if (kind === PROBE) { if ((trick === 'hold' || trick === 'both') && i === tricky) held.push({ at: now + 200, m }); else p.up.put(now, m) } else if (kind === BIN.PONG) { p.clock.pong(r.u32(), r.u32() + r.u8() / 256, now); p.live.margin(r.i8()) } else p.live.message(kind, r, m.length, now)
      }
      if (now % 1000 === 0) p.down.put(now, new Writer(8).u8(PROBE).u32(now).bytes())
      if (i === tricky && held[0]?.at <= now) p.up.put(now, held.shift().m)
      if (now % 1000 === 7 * i || (now < 500 && now % 80 === 7 * i)) p.up.put(now, new Writer(8).u8(BIN.PING).u32(now).bytes())
      if ((now + p.phase) % 16) return
      const f = p.live.frame(now)
      if (!f) return
      const seen = SEEN(f, i, p.mind, now, p.live)
      if (++p.thinks % 4 === 0) p.live.input = { ...rules.input.neutral, ...rules.bot(seen, i, p.mind) }
    })
    if (now > 20 * 60000) return null
  }
  if (state.ribbons) state.ribbons.forEach((r, i) => { const k = i === tricky ? 'far' : 'near'; falls[k][0] += r.falls; falls[k][1] += r.points })
  return result.places.filter((p) => p.place === 1).map((p) => p.seat)
}

const falls = { near: [0, 0], far: [0, 0] }, seens = { near: [], far: [] }
const t0 = performance.now(), wins = { near: 0, far: 0, both: 0, none: 0 }
for (let n = 0; n < duels; n++) {
  const swap = n % 2, w = duel(n + 1, swap ? [+far, +near] : [+near, +far], 2 + (Math.floor(n / 2) % 2), swap ? 0 : 1)
  if (!w) wins.none++; else if (w.length > 1) wins.both++; else wins[(w[0] === 0) === !swap ? 'near' : 'far']++
}
const n = wins.near + wins.far, share = wins.far / n, spread = 1.96 * Math.sqrt(0.25 / n)
const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1]
console.log(`${id}${trick && ` (${trick})`}: rewound by ${middle(seens.near)} and ${middle(seens.far)} steps, ${duels} duels, ${near} ms against ${far} ms: ${JSON.stringify(wins)}${falls.near[0] ? `, falls and points ${JSON.stringify(falls)}` : ''}; the far one won ${(share * 100).toFixed(1)} % (chance alone: 50 +- ${(spread * 100).toFixed(1)}), ${((performance.now() - t0) / 1000).toFixed(0)} s`)
