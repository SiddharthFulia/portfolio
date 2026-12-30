// The server's clock, as this page can best know it. A ping goes out with our time
// and comes back with the server's; half the way there and back lies between them.
import { STEP_MS } from '../shared/protocol.js'

const KEPT = 16
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0 }

export default function makeClock() {
  let samples = [], ahead = null // ticks the server is ahead of performance.now() / STEP_MS

  return {
    get ready() { return ahead !== null },
    ping: 0,
    jitter: 0,
    /** `sent` is our time in the ping, `tick` the server's when it answered. */
    pong(sent, tick, now = performance.now()) {
      const trip = Math.max(0, now - sent)
      samples.push({ trip, ahead: tick + (trip / 2 - now) / STEP_MS })
      if (samples.length > KEPT) samples.shift()
      // The quickest trips waited nowhere, so they know the time best.
      const quick = [...samples].sort((a, b) => a.trip - b.trip).slice(0, Math.ceil(samples.length / 2))
      const best = median(quick.map((s) => s.ahead))
      // A small mistake is taken back slowly, so that nothing jumps.
      ahead = ahead === null || Math.abs(best - ahead) > 16 || samples.length < 5 ? best : ahead + (best - ahead) * 0.2
      const trips = samples.map((s) => s.trip)
      this.ping = median(trips)
      this.jitter = median(trips.map((t) => Math.abs(t - this.ping)))
    },
    /** The server's tick now, with parts of a step. */
    tick: (now = performance.now()) => now / STEP_MS + ahead,
    /** Another process answers now, with a clock of its own. */
    forget() { samples = []; ahead = null },
  }
}
