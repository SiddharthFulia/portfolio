// One match of a live game in this page: the pictures the server sent, the time in
// which the others are shown, and the own figure a little ahead.
//
//   live.input = {…}          what this player wants, at any time
//   const f = live.frame()    once for every picture on the screen, null at the start
//     f.past, f.next, f.k     two pictures from the server and the place between them
//     f.was, f.mine, f.j      the prediction, one step before and now, and the place between them; null for somebody who watches
//     f.off                   what a correction moved, fading: add it to the numbers of rules.soft()
//     f.step                  the step of f.mine, 0 or less while it counts down; f.shown the same for the others
//     f.tick                  the server's now
//
// The rules may give soft(state, seat) -> [numbers], the places of what the player
// sees in the prediction. A correction of them is then not a jump but a glide.
import { Reader, Writer, patch } from '../shared/codec.js'
import { BIN, EARLY, REWIND, STEP_MS, TPS, wholeTick } from '../shared/protocol.js'
import { Track } from '../shared/track.js'

const KEPT = 80            // pictures
const FARTHEST = 56        // steps the prediction runs beyond the newest picture
const WELCOME = EARLY - 8  // steps an input may be early, with some to spare: the server refuses what is more than EARLY
const SEND_MS = 1000 / 60, SAY_AGAIN_MS = 250
const OFTEN = 3            // steps between two pictures: with more of them, steering goes out half as often
const FADE_MS = 70
const copy = (v) => {
  if (Array.isArray(v)) return v.map(copy)
  if (v === null || typeof v !== 'object') return v
  const out = {}
  for (const key in v) out[key] = copy(v[key])
  return out
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])

export default function makeLive({ clock, send, seat, seats, at, options }) {
  let rules = null, input = null, held = 0
  let pictures = [], every = 2                 // steps from one picture to the next
  let behind = 8, shown = -Infinity            // how far back the others are shown
  let lead = 4                                 // how far ahead of the server the own figure is
  let used = -1, was = null, mine = null, mineAt = 0, off = [], fadedAt = 0
  let sent = [], lastBytes = new Uint8Array(), lastSent = -Infinity, pressed = 0
  let track = null, over = false
  let bytesIn = 0, bytesOut = 0, countedAt = performance.now(), arrived = 0
  const out = new Writer(256)
  const stats = { ping: 0, jitter: 0, rate: 0, bytesIn: 0, bytesOut: 0 }

  const state = (p) => (p.state ??= rules.read(new Reader(p.bytes)))
  const nobody = () => Array(seats).fill(null)

  function add(tick, bytes, now) {
    const last = pictures[pictures.length - 1]
    if (last && tick <= last.tick) return
    if (last) {
      const gap = tick - last.tick
      every = gap < every ? gap : Math.min(gap, every + 0.1)
      // Quiet for a while means that nothing moved until just before this picture.
      if (gap > every * 3) pictures.push({ ...last, tick: tick - Math.round(every) })
    }
    pictures.push({ tick, bytes, state: null })
    if (pictures.length > KEPT) pictures.splice(0, pictures.length - KEPT)
    if (!clock.ready) return
    const age = clock.tick(now) - tick + every
    behind = age > behind ? behind + (age - behind) * 0.3 : behind + (age - behind) * 0.02
  }

  function say(now, tick) {
    if (!input || over || tick <= at) return
    const buttons = input.b | held
    if (now - lastSent < (every < OFTEN || buttons !== pressed ? SEND_MS : SEND_MS * 2) - 1) return
    pressed = buttons
    const wish = 'b' in input ? { ...input, b: buttons } : input
    held = 0
    out.start()
    rules.input.write(wish, out)
    const bytes = out.bytes().slice()
    if (same(bytes, lastBytes) && now - lastSent < SAY_AGAIN_MS) return
    const seen = Math.max(0, Math.min(255, Math.round(tick - shown)))
    out.start().u8(BIN.INPUT).u16(tick & 0xffff).u8(seen).put(bytes)
    if (!send(out.bytes().slice())) return
    bytesOut += out.n
    lastSent = now
    lastBytes = bytes
    // What the server reads is what we predict with, rounding included.
    const heard = { ...rules.input.read(new Reader(bytes)), seen: Math.min(REWIND, seen) }
    sent.push({ tick, input: heard })
    track?.push(tick, heard)
  }

  // Our inputs from one step on, the way the server's track has them there.
  function trackFrom(tick) {
    let base = 0
    while (base < sent.length && sent[base].tick <= tick) base++
    if (base > 1) sent.splice(0, base - 1)
    const t = new Track(rules.input.neutral)
    if (base) { Object.assign(t.now, sent[0].input, { hit: 0 }); t.at = sent[0].tick }
    t.next = sent.slice(base ? 1 : 0).map((s) => ({ ...s }))
    return t
  }

  function stepTo(s, from, to, watchAt, look) {
    const inputs = nobody()
    for (let n = from + 1; n <= to; n++) {
      // The match begins after the countdown, step 1 is the one after `at`.
      if (n > at) { inputs[seat] = track.take(n); rules.step(s, inputs); live.onStep?.(s, n - at, false) }
      if (n === watchAt) look(s)
    }
  }

  function predict(newest, to) {
    let old = null
    const soft = rules.soft
    if (newest.tick !== used) {
      if (soft && mine) old = { at: mineAt, points: soft(mine, seat) }
      used = newest.tick
      was = rules.read(new Reader(newest.bytes))
      mineAt = newest.tick
      live.onStep?.(was, mineAt - at, true)
      mine = null
      track = trackFrom(newest.tick)
    } else if (to <= mineAt) return
    else was = mine
    const correct = (s) => {
      const points = soft(s, seat)
      points.forEach((p, i) => {
        const d = (old.points[i] ?? p) - p + (off[i] || 0)
        off[i] = Math.abs(d) > (rules.softMost ?? Infinity) ? 0 : d
      })
    }
    // At the end nothing runs ahead any more, so there is no step to compare: from where it was seen.
    if (old && (over || old.at <= mineAt)) { correct(was); old = null }
    const last = Math.max(mineAt, to)
    stepTo(was, mineAt, last - 1, old?.at, correct)
    mine = last > mineAt ? copy(was) : was
    if (last > mineAt) stepTo(mine, last - 1, last, old?.at, correct)
    mineAt = last
  }

  function count(now) {
    if (now - countedAt < 1000) return
    const s = (now - countedAt) / 1000
    Object.assign(stats, { ping: Math.round(clock.ping), jitter: Math.round(clock.jitter), rate: Math.round(arrived / s), bytesIn: Math.round(bytesIn / s), bytesOut: Math.round(bytesOut / s) })
    countedAt = now
    bytesIn = bytesOut = arrived = 0
  }

  const live = {
    seat, seats, at, options, stats,
    /**
     * (state, step, sure) for every step of the prediction, again after each picture, whose own step is `sure`.
     * The next step changes the state that is handed over: copy the numbers, don't keep the object.
     */
    onStep: null,
    get rules() { return rules },
    set rules(r) { rules = r; input ??= { ...r.input.neutral } },
    get input() { return input },
    set input(v) { input = v; held |= v.b || 0 },
    /** What a picture says about itself, for the state of the match without drawing it. */
    get newest() { const p = pictures[pictures.length - 1]; return p && rules ? state(p) : null },

    message(kind, reader, size, now = performance.now()) {
      bytesIn += size
      arrived++
      const tick = wholeTick(reader.u16(), Math.round(clock.tick(now)))
      const last = pictures[pictures.length - 1]
      if (kind === BIN.FULL) add(tick, reader.take(reader.left).slice(), now)
      else if (last) add(tick, patch(last.bytes, reader), now)
    },
    /** From every pong: how many steps before its use the latest of our inputs was there, 127: there was none. */
    margin(m) {
      if (m === 127) return
      if (m < 2) lead += Math.min(6, 2 - m) * 0.7
      else if (m > 4) lead -= Math.min(1, (m - 4) * 0.15)
    },
    /** The match is decided, the last picture stays. */
    finish() { over = true },
    /** Lets go of everything, when the page goes into the background or the line is lost. */
    release() {
      if (!rules) return
      input = { ...rules.input.neutral }
      held = 0
      lastSent = -Infinity
      live.frame()               // a page in the background draws no pictures, and only they send
    },

    frame(now = performance.now()) {
      count(now)
      if (!rules || !clock.ready || !pictures.length) return null
      const server = clock.tick(now)
      const newest = pictures[pictures.length - 1]

      const far = Math.max(1, Math.min(EARLY - 6, clock.ping / 2 / STEP_MS + lead))
      // When our input arrives the server is a whole trip further than the newest picture, whatever its clock says.
      const farthest = Math.min(FARTHEST, clock.ping / STEP_MS + WELCOME)
      const ahead = over ? newest.tick : Math.max(mineAt, Math.min(server + far, newest.tick + farthest))
      const to = Math.floor(ahead)
      if (seat >= 0) {
        say(now, Math.max(to + 1, sent[sent.length - 1]?.tick ?? 0))
        const fade = Math.exp(-(now - fadedAt) / FADE_MS)
        fadedAt = now
        for (let i = 0; i < off.length; i++) off[i] = Math.abs(off[i] * fade) < 1e-4 ? 0 : off[i] * fade
        predict(newest, to)
      }

      shown = Math.max(shown, Math.min(server - behind, newest.tick))
      let i = pictures.length - 1
      while (i > 0 && pictures[i - 1].tick >= shown) i--
      const next = pictures[i], past = pictures[Math.max(0, i - 1)]
      return {
        past: state(past), next: state(next), k: next.tick > past.tick ? Math.max(0, Math.min(1, (shown - past.tick) / (next.tick - past.tick))) : 1,
        was, mine, j: Math.max(0, Math.min(1, ahead - to)), off,
        step: to - at, tick: server, shown: shown - at,
      }
    },
    /** Pictures a second the server sends at the moment. */
    get hz() { return Math.round(TPS / every) },
  }
  return live
}
