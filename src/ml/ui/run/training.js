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
//   await t.open(id)                            a run that was begun before: it goes on, rests, or is over
//   await t.hold()   await t.goOn(file)         a run that reads a file rests, and goes on
//
// remote   null for a usual run in this browser, else { id, where, status: 'reading' | 'sending' | 'queued' | 'feeding' |
//          'running' | 'paused' | 'stopping' | 'over', link: 'open' | 'lost' | 'full', position, inLine, estimateMs, memory,
//          temperature, ms, why, until, loads (reports come, nothing was learned yet), left (ms still to go, null while
//          that would be a guess), slow (others learn in between, because its file is slow), waits (the model waits for the file nearly all the time) }
// flow     null, or the newest report about the pieces of a large file (src/ml/data/pieces.js)
// log      what has happened, one fact after the other (facts.js), for flow/Log.jsx. The same list while it grows; `logged` says how many there were
// trouble  null, or what `error` was: { code, message, data, retryAfterMs }
//
// state: 'idle' | 'running' | 'done' | 'stopped' | 'failed'. `frames` keeps being the
// same list while it grows; `count` says how long it is. Whoever asked for less movement
// sees the last frame at once and can go through the others by hand.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { still } from '../../../components/redesign/motion'
import { findRun, startRun } from './engine.js'

const LONG = 24, QUICK = 22, SLOW = 1.3 // seconds for a whole run at speed 1, and frames a second at most and at least
const LINES = 5000, MORE = 500 // of the log: so many stay, and the oldest go in heaps
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
/** Frames a second, the same wherever a run plays: a long one takes some 24 seconds, in a short one every step can be read. */
export const paceOf = (count, speed = 1) => clamp(count / LONG, SLOW, QUICK) * speed

export class Training {
  frames = []
  count = 0
  at = 0
  state = 'idle'
  playing = false
  speed = 1
  result = null
  error = null
  trouble = null
  remote = null
  flow = null
  log = []
  logged = 0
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

  start(job, how) {
    if (this.state === 'running') this.#run?.stop()
    this.#run?.end()
    this.#begin(job, (ears) => startRun(job, ears), how)
  }
  /** Shows a run by its id. Nothing changes here when it can't be found. */
  async open(id, how) {
    const found = await findRun(id)
    this.#run?.end()
    this.#begin(found.job, found.open, { ...how, live: found.live })
    return this
  }
  #begin(job, begin, { play = true, live = false } = {}) {
    Object.assign(this, { job, frames: [], count: 0, at: 0, state: 'running', result: null, error: null, trouble: null, remote: null, flow: null, log: [], logged: 0, playing: play && !still() })
    const mine = (act) => (...a) => { if (run === this.#run) { act(...a); this.#tell() } }
    let run = null // some places speak before they have given back their handle
    const ears = {
      onFrames: mine((list, { old = false } = {}) => {
        for (const f of list) this.frames.push(f)
        const first = this.count === 0
        this.count = this.frames.length
        if ((still() && play) || (live && old)) this.at = this.count - 1
        if (first) this.#last = performance.now()
        this.#wake()
      }),
      onDone: mine((result) => { this.state = result?.stopped ? 'stopped' : 'done'; this.result = result }),
      onError: mine((error) => {
        Object.assign(this, { state: 'failed', error: String(error?.message ?? error), playing: false })
        this.trouble = { code: error?.code ?? 'FAILED', reason: error?.reason ?? null, message: this.error, data: error?.data ?? null, retryAfterMs: error?.retryAfterMs ?? null }
      }),
      onRemote: mine((change) => { this.remote = { ...this.remote, ...change } }),
      onReport: mine((report) => { this.flow = report }),
      onLog: mine((lines) => { for (const line of lines) this.log.push(line); this.logged += lines.length; if (this.log.length > LINES + MORE) this.log.splice(0, MORE) }),
      onClear: mine(() => { this.frames = []; this.count = 0; this.at = 0 }),
    }
    this.#run = null
    run = begin(ears)
    this.#run = run
    this.#tell()
  }
  stop() { if (this.state === 'running') { this.#run?.stop(); this.state = 'stopped'; this.#tell() } }
  predict(X, n, how) { return this.#run ? this.#run.predict(X, n, how) : Promise.reject(new Error('Nothing is trained yet.')) }
  hold() { return this.#run?.hold?.() ?? Promise.resolve() }
  goOn(how) { return this.#run?.goOn?.(how) ?? Promise.resolve() }
  move(where) { return this.#run?.move?.(where) ?? Promise.resolve() }
  save() { return this.#run ? this.#run.save() : Promise.reject(new Error('Nothing is trained yet.')) }

  play() { if (this.at >= this.count - 1 && this.state !== 'running') this.at = 0; this.playing = true; this.#last = performance.now(); this.#tell(); this.#wake() }
  pause() { this.playing = false; cancelAnimationFrame(this.#clock); this.#clock = 0; this.#tell() }
  seek(i) { this.at = clamp(Math.round(i), 0, Math.max(0, this.count - 1)); this.#last = performance.now(); this.#tell() }
  step(by) { this.playing = false; this.seek(this.at + by) }
  setSpeed(v) { this.speed = clamp(v, 0.25, 4); this.#tell() }
  /** Off the screen nothing plays. */
  setSeen(on) { this.seen = on; if (on) { this.#last = performance.now(); this.#wake() } }

  /** While it still runs, as many steps as it has announced count; afterwards those it has taken. */
  get pace() { return paceOf(Math.max(this.count, this.state === 'running' ? Math.min(this.frames[0]?.of ?? 0, 400) : 0), this.speed) }
  #wake() { if (this.playing && this.seen && !this.#clock) this.#clock = requestAnimationFrame(this.#beat) }
  #beat = (now) => {
    this.#clock = 0
    if (!this.playing || !this.seen || !this.count) return // before the first step there is no place to go to; it wakes the clock
    const due = Math.floor((now - this.#last) / 1000 * this.pace)
    if (due > 0) {
      const to = Math.min(this.at + due, this.count - 1)
      this.#last = now
      if (to !== this.at) { this.at = to; this.#tell() }
      // after a stop the last steps are still on their way until there is a result
      if (to === this.count - 1 && this.state !== 'running' && (this.state !== 'stopped' || this.result)) { this.playing = false; this.#tell(); return }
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
