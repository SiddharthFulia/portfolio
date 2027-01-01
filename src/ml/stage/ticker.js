// One loop for everything that moves. A picture that stands still, is off screen or in a hidden tab costs nothing.
const moving = new Set()
let raf = 0, last = 0

const ease = (k) => 1 - (1 - k) ** 3
function beat(now) {
  raf = 0
  if (now - last < 6 && now >= last) { raf = requestAnimationFrame(beat); return } // 144 pictures a second are enough, some screens ask for 480
  last = now
  for (const t of moving) {
    if (!t.seen) { moving.delete(t); t.stale = true; continue }
    if (t.start < 0) t.start = now
    const part = t.ms > 0 ? Math.min(1, (now - t.start) / t.ms) : 1
    t.at = t.flat ? part : ease(part)
    if (part >= 1) { t.at = 1; moving.delete(t) }
    t.draw(t.at)
    if (part >= 1) t.over?.()
  }
  if (moving.size) raf = requestAnimationFrame(beat)
}
const wake = (t) => { moving.add(t); if (!raf) raf = requestAnimationFrame(beat) }

/** draw(k) is called with k from 0 to 1 over `ms`, then over(). */
export class Track {
  at = 1; ms = 0; start = 0; flat = false; seen = false; stale = true
  constructor(draw, over) { this.draw = draw; this.over = over }
  run(ms, flat = false) { this.ms = ms; this.flat = flat; this.start = -1; this.at = ms > 0 ? 0 : 1; if (this.seen) wake(this); else this.stale = true }
  again() { if (this.seen) wake(this); else this.stale = true }
  see(on) { this.seen = on; if (on && this.stale) { this.stale = false; wake(this) } }
  end() { moving.delete(this); this.seen = false }
}
