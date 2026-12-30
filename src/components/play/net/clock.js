// The server's clock, as this page can best know it. A ping goes out with our time
// and comes back with the server's; half the way there and back lies between them.
import { STEP_MS } from '../shared/protocol.js'

const KEPT = 16
const MOVED = 6 // ticks
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0 }

export default function makeClock() {
  let samples = [], trips = [], ahead = null // ticks the server is ahead of performance.now() / STEP_MS

  return {
    get ready() { return ahead !== null },
    ping: 0,
    jitter: 0,
    /** `sent` is our time in the ping, `tick` the server's when it answered. True: the server's clock moved, ask again soon. */
    pong(sent, tick, now = performance.now()) {
      const trip = Math.max(0, now - sent), half = trip / 2 / STEP_MS, seen = tick + half - now / STEP_MS
      // Half a trip is the most a pong can be wrong by. If we are further off, the server stood still
      // and put its clock back, or this computer slept: what we knew before is worth nothing.
      const moved = ahead !== null && Math.abs(seen - ahead) > half + MOVED
      if (moved) samples = []
      samples.push({ trip, ahead: seen })
      trips.push(trip)
      for (const list of [samples, trips]) if (list.length > KEPT) list.shift()
      // The quickest trips waited nowhere, so they know the time best.
      const quick = [...samples].sort((a, b) => a.trip - b.trip).slice(0, Math.ceil(samples.length / 2))
      const best = median(quick.map((s) => s.ahead))
      // A small mistake is taken back slowly, so that nothing jumps.
      ahead = ahead === null || Math.abs(best - ahead) > 16 || samples.length < 5 ? best : ahead + (best - ahead) * 0.2
      this.ping = median(trips)
      this.jitter = median(trips.map((t) => Math.abs(t - this.ping)))
      return moved
    },
    /** The server's tick now, with parts of a step. */
    tick: (now = performance.now()) => now / STEP_MS + ahead,
    /** Another process answers now, with a clock of its own. */
    forget() { samples = []; trips = []; ahead = null },
  }
}
