// Several runs shown by one bar. They are laid over each other by their steps, so that
// all of them stand at round 7 at the same time; whoever is done first waits at its end.
//
//   const all = new Together(runs)      runs: anything with frames, count, state
//   <Transport run={all} />             the words of Player in src/ml/stage/player.js
//   all.places[i]                       the frame of run i at this moment
import { still } from '../../../components/redesign/motion'

const LONG = 20, QUICK = 24, SLOW = 2.5 // as in run/training.js
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const before = (a, b) => a.step - b.step || a.k - b.k

/** Every moment of a run: its step, and which frame of this step it is. */
function moments(frames) {
  let step = null, k = 0
  return frames.map((f) => { k = f.step === step ? k + 1 : 0; step = f.step; return { step, k } })
}

export class Together {
  frames = []; count = 0; at = 0; playing = false; speed = 1; version = 0; places = []; line = []
  #ears = new Set(); #raf = 0; #last = 0; #seen = false; #leave; #known = ''

  constructor(runs, { play = true } = {}) {
    this.runs = runs
    this.playing = play && !still()
    this.#leave = runs.map((r) => r.subscribe(this.#merge))
    this.#merge()
  }
  subscribe = (ear) => { this.#ears.add(ear); return () => this.#ears.delete(ear) }
  #tell() { this.version++; for (const ear of this.#ears) ear() }
  get state() { const s = this.runs.map((r) => r.state); return s.includes('running') ? 'running' : s.includes('failed') ? 'failed' : s.every((x) => x === 'idle') ? 'idle' : 'done' }

  #merge = () => {
    const known = this.runs.map((r) => `${r.count}${r.state}`).join()
    if (known === this.#known) return
    this.#known = known
    const all = this.runs.map((r) => moments(r.frames)), next = all.map(() => 0), line = [], frames = []
    for (;;) {
      let low = null
      all.forEach((m, i) => { const x = m[next[i]]; if (x && (!low || before(x, low) < 0)) low = x })
      if (!low) break
      let from = null
      all.forEach((m, i) => { const x = m[next[i]]; if (x && before(x, low) === 0) { from ??= this.runs[i].frames[next[i]]; next[i]++ } })
      line.push(next.map((n) => Math.max(0, n - 1))); frames.push(from)
    }
    const fresh = this.count === 0
    Object.assign(this, { line, frames, count: line.length })
    if (still() && this.state !== 'running') this.at = Math.max(0, this.count - 1)
    if (fresh) this.#last = performance.now()
    this.#place(); this.#tell(); this.#wake()
  }
  #place() { this.at = clamp(this.at, 0, Math.max(0, this.count - 1)); this.places = this.line[this.at] ?? this.runs.map(() => 0) }

  get pace() { return clamp(this.count / LONG, SLOW, QUICK) * this.speed }
  play() { if (this.at >= this.count - 1 && this.state !== 'running') this.at = 0; this.playing = true; this.#last = performance.now(); this.#place(); this.#tell(); this.#wake() }
  pause() { this.playing = false; cancelAnimationFrame(this.#raf); this.#raf = 0; this.#tell() }
  seek(i) { this.at = Math.round(i) || 0; this.#last = performance.now(); this.#place(); this.#tell() }
  step(by) { this.playing = false; this.seek(this.at + by) }
  setSpeed(v) { this.speed = clamp(v, 0.25, 4); this.#tell() }
  setSeen(on) { this.#seen = on; if (on) { this.#last = performance.now(); this.#wake() } }
  #wake() { if (this.playing && this.#seen && !this.#raf) this.#raf = requestAnimationFrame(this.#beat) }
  #beat = (now) => {
    this.#raf = 0
    if (!this.playing || !this.#seen) return
    const due = Math.floor(((now - this.#last) / 1000) * this.pace), last = this.count - 1
    if (due > 0) {
      const to = Math.min(this.at + due, last)
      this.#last = now
      if (to !== this.at) { this.at = to; this.#place(); this.#tell() }
      if (to >= last && this.state !== 'running') { this.playing = false; this.#tell(); return }
    }
    this.#wake()
  }
  end() { this.playing = false; cancelAnimationFrame(this.#raf); this.#raf = 0; this.#leave.forEach((off) => off()) }
}
