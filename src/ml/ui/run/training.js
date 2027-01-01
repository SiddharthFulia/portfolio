// One run and the place in it: the frames that have come so far, and which of them is on
// show. The run itself goes on in a web worker (engine.js) and is usually finished long
// before its last frame has been shown.
//
//   const t = useTraining()                     one for each stage
//   t.start({ slug, data, params, way, seed })  begins anew and plays
//   t.play() t.pause() t.step(-1) t.seek(12) t.setSpeed(2) t.stop()
//   await t.predict(X, n, { proba })            a question to the trained model, in the worker
//   await t.save()                              the trained model as plain JSON
//   useRead(t, (t) => t.at)                     draws again only when this changes
//
// state: 'idle' | 'running' | 'done' | 'stopped' | 'failed'. `frames` keeps being the
// same list while it grows; `count` says how long it is. Whoever asked for less movement
// sees the last frame at once and can go through the others by hand.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { still } from '../../../components/redesign/motion'
import { startRun } from './engine.js'

const LONG = 20, QUICK = 24, SLOW = 2.5 // seconds for a whole run at speed 1, and frames a second at most and at least
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export class Training {
  frames = []
  count = 0
  at = 0
  state = 'idle'
  playing = false
  speed = 1
  result = null
  error = null
  job = null
  seen = true
  #run = null
  #ears = new Set()
  #clock = 0
  #last = 0
  #told = 0

  subscribe = (ear) => { this.#ears.add(ear); return () => this.#ears.delete(ear) }
  #tell() { this.#told += 1; for (const ear of this.#ears) ear() }
  get version() { return this.#told }

  start(job, { play = true } = {}) {
    this.#run?.stop()
    Object.assign(this, { job, frames: [], count: 0, at: 0, state: 'running', result: null, error: null, playing: play && !still() })
    const mine = {
      onFrames: (list) => {
        if (run !== this.#run) return
        for (const f of list) this.frames.push(f)
        const first = this.count === 0
        this.count = this.frames.length
        if (still() && play) this.at = this.count - 1
        if (first) this.#last = performance.now()
        this.#tell(); this.#wake()
      },
      onDone: (result) => { if (run === this.#run) { this.state = result?.stopped ? 'stopped' : 'done'; this.result = result; this.#tell() } },
      onError: (error) => { if (run === this.#run) { this.state = 'failed'; this.error = String(error?.message ?? error); this.playing = false; this.#tell() } },
    }
    const run = startRun(job, mine)
    this.#run = run
    this.#tell()
  }
  stop() { if (this.state === 'running') { this.#run?.stop(); this.state = 'stopped'; this.#tell() } }
  predict(X, n, how) { return this.#run ? this.#run.predict(X, n, how) : Promise.reject(new Error('Nothing is trained yet.')) }
  save() { return this.#run ? this.#run.save() : Promise.reject(new Error('Nothing is trained yet.')) }

  play() { if (this.at >= this.count - 1 && this.state !== 'running') this.at = 0; this.playing = true; this.#last = performance.now(); this.#tell(); this.#wake() }
  pause() { this.playing = false; cancelAnimationFrame(this.#clock); this.#clock = 0; this.#tell() }
  seek(i) { this.at = clamp(Math.round(i), 0, Math.max(0, this.count - 1)); this.#last = performance.now(); this.#tell() }
  step(by) { this.playing = false; this.seek(this.at + by) }
  setSpeed(v) { this.speed = clamp(v, 0.25, 4); this.#tell() }
  /** Off the screen nothing plays. */
  setSeen(on) { this.seen = on; if (on) { this.#last = performance.now(); this.#wake() } }

  /** Frames a second: a whole run takes some twenty seconds, a short one is not rushed. */
  get pace() { return clamp(Math.max(this.count, this.frames[0]?.of ? Math.min(this.frames[0].of, 400) : 0) / LONG, SLOW, QUICK) * this.speed }
  #wake() { if (this.playing && this.seen && !this.#clock) this.#clock = requestAnimationFrame(this.#beat) }
  #beat = (now) => {
    this.#clock = 0
    if (!this.playing || !this.seen) return
    const due = Math.floor((now - this.#last) / 1000 * this.pace)
    if (due > 0) {
      const to = Math.min(this.at + due, this.count - 1)
      this.#last = now
      if (to !== this.at) { this.at = to; this.#tell() }
      if (to === this.count - 1 && this.state !== 'running') { this.playing = false; this.#tell(); return }
    }
    this.#wake()
  }
  end() { this.#run?.end(); cancelAnimationFrame(this.#clock); this.#clock = 0; this.playing = false; this.#run = null }
}

/** One run for this component. `box`: the element that has to be in view for it to play. */
export function useTraining(box) {
  const [t] = useState(() => new Training())
  useEffect(() => {
    const el = box?.current
    if (!el) return undefined
    const io = new IntersectionObserver((list) => t.setSeen(list.at(-1).isIntersecting && !document.hidden))
    const tab = () => t.setSeen(!document.hidden)
    io.observe(el); document.addEventListener('visibilitychange', tab)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', tab) }
  }, [t, box])
  useEffect(() => () => t.end(), [t])
  return t
}

const same = (a, b) => Object.is(a, b) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => Object.is(x, b[i])))
/** What `pick` takes out of the run; an array is compared by its entries. */
export function useRead(t, pick = (x) => x.version) {
  const last = useRef(undefined)
  const get = () => { const now = pick(t); return same(last.current, now) ? last.current : (last.current = now) }
  return useSyncExternalStore(t.subscribe, get)
}
