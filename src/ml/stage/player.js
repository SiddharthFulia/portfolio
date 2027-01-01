// Goes through a list of frames. The same words as `Training` in src/ml/ui/run/training.js, so that the stage takes either.
//
//   const run = new Player(frames)          or  new Player() and then push(frames) while they come, finish() at the end
//   run.play() pause() step(-1) seek(12) setSpeed(2)   run.subscribe(ear) → leave
import { mergeViews } from '../core/fit.js'

const LONG = 24, QUICK = 22, SLOW = 1.3 // seconds for a whole run at speed 1, and frames a second at most and at least
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export class Player {
  frames = []; count = 0; at = 0; state = 'idle'; playing = false; speed = 1; seen = false; version = 0
  #ears = new Set(); #timer = 0; #raf = 0; #next = 0

  constructor(frames) { if (frames) { this.frames = [...frames].filter(Boolean); this.count = this.frames.length; this.state = 'done' } }
  subscribe = (ear) => { this.#ears.add(ear); return () => this.#ears.delete(ear) }
  #tell() { this.version++; for (const ear of this.#ears) ear() }

  push(more) { for (const f of Array.isArray(more) ? more : [more]) this.frames.push(f); this.count = this.frames.length; this.state = 'running'; this.#tell(); this.#wake() }
  finish(state = 'done') { this.state = state; this.#tell(); this.#wake() }

  get pace() { return clamp(Math.max(this.count, this.state === 'running' ? Math.min(400, this.frames[0]?.of ?? 0) : 0) / LONG, SLOW, QUICK) * this.speed }
  play() { if (this.at >= this.count - 1 && this.state !== 'running') this.at = 0; this.playing = true; this.#next = performance.now() + 1000 / this.pace; this.#tell(); this.#wake() }
  pause() { this.playing = false; this.#rest(); this.#tell() }
  seek(i) { this.at = clamp(Math.round(i) || 0, 0, Math.max(0, this.count - 1)); this.#next = performance.now() + 1000 / this.pace; this.#tell() }
  step(by) { this.playing = false; this.#rest(); this.seek(this.at + by) }
  setSpeed(v) { this.speed = v; this.#tell() }
  setSeen(on) { if (on === this.seen) return; this.seen = on; if (on) this.#wake(); else this.#rest() }
  end() { this.playing = false; this.#rest() }

  #rest() { clearTimeout(this.#timer); cancelAnimationFrame(this.#raf); this.#timer = this.#raf = 0 }
  get #waits() { return this.#timer || this.#raf }
  #wake() { if (this.playing && this.seen && !this.#waits) { this.#next = Math.max(this.#next, performance.now()); this.#wait() } }
  // A long wait is a timer, a short one the next picture of the screen.
  #wait() { const left = this.#next - performance.now(); if (left > 40) this.#timer = setTimeout(this.#beat, left - 8); else this.#raf = requestAnimationFrame(this.#beat) }
  #beat = () => {
    this.#timer = this.#raf = 0
    if (!this.playing || !this.seen) return
    const now = performance.now(), gap = 1000 / this.pace, last = this.count - 1
    let to = this.at
    while (now >= this.#next - 1 && to < last && to - this.at < 8) { to++; this.#next += gap }
    if (this.#next < now) this.#next = now
    if (to !== this.at) { this.at = to; this.#tell() }
    if (this.at >= last) { if (this.state === 'running') return; this.playing = false; this.#tell(); return } // push() wakes it again
    if (!this.#waits) this.#wait()
  }
}

/** The complete views of every frame, made from "only what changed", each once. */
export class Fold {
  #from = null; #views = []
  at(frames, i) {
    const old = this.#from, n = this.#views.length
    if (frames !== old && !(n && n <= frames.length && old[0] === frames[0] && old[n - 1] === frames[n - 1]) || n > frames.length) this.#views = [] // another run
    this.#from = frames
    const v = this.#views
    for (let j = v.length; j <= i; j++) { const now = frames[j]?.views; v.push(now ? mergeViews(v[j - 1] ?? {}, now) : v[j - 1] ?? {}) }
    return v[i] ?? {}
  }
}
