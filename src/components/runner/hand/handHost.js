// Everything between the camera and the runner, as one plain object that keeps
// its state in `view` (for the picture on the page) and `live` (for the world,
// read in every frame). useHandSteer puts it into React.
import { openHands } from '../../../lib/hands'
import { getSfx } from '../../arcade/sfx'
import { makeSteer, reachToRules } from './steer'
import { hintFor, makeLessons, makeRing } from './lessons'

const KEY = 'sid-runner-hand'
const NOBODY_S = 90          // s without a hand until the camera goes off
const DARK = 0.08           // of 1: here the model finds a hand only now and then
const TICK = 100             // ms between two looks whether pictures still come
const GONE = 1000            // ms without a hand until a run does not begin; a slow model alone takes 400
const BEAT = 420             // ms, three of them before the run goes on

export const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }
export const keep = (more) => { try { localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...more })) } catch { /* private window */ } }

export function makeHandHost(say) {
  const steer = makeSteer(reachToRules(kept().reach))
  const live = { seen: false, lane: 1, x: 0, act: null, actAt: -1e9, wait: 0 }
  const picture = { hand: null, aspect: 16 / 9, fill: 0, drawn: 0, fps: 0 }
  const listeners = new Set()
  let view = { phase: 'off', step: 0, done: false, timid: false, hint: null, reason: null, part: 0, count: 0, sees: false, dark: false, camera: false }
  let on = false, core = null, video = null, wanted = false, again = false, status = 'ready'
  let runs = 0, ring = makeRing(0.8), lessons = null, asks = {}, byKeys = false
  let last = 0, frameAt = 0, handAt = 0, since = 0, clock = 0, tickAt = 0, beat = 0, asked = 0

  const set = (more) => {
    if (Object.keys(more).every((k) => view[k] === more[k])) return
    view = { ...view, ...more }
    listeners.forEach((f) => f())
  }
  const phase = (name, more) => { since = performance.now(); set({ phase: name, hint: null, reason: null, ...more }) }

  // ── Camera ──
  function close() {
    clearInterval(clock); clearTimeout(beat); clearTimeout(asked)
    core?.stop()
    core = null
    live.seen = false
    picture.hand = null
    set({ sees: false, camera: false })
  }

  function open() {
    close()
    ring.empty()
    handAt = performance.now()
    phase('opening')
    // The picture appears with this phase, and then calls again.
    wanted = !video
    if (!wanted) core = openHands({ video, hands: 2, onFrame, onState })
  }

  function onState(state, reason, part) {
    // A tab that was away for long: the core takes the camera again by itself.
    const away = view.phase !== 'opening'
    clearTimeout(asked)
    if (state === 'asking') { if (!away) asked = setTimeout(set, 500, { reason: 'asking' }) }
    else if (state === 'loading') { if (!away) set({ reason: null, part: part || 0 }) }
    else if (state === 'running') {
      handAt = frameAt = tickAt = performance.now()
      clearInterval(clock)
      clock = setInterval(quiet, TICK)
      set({ camera: true })
      if (steer.state.ready) steer.lose()
      if (again) { again = false; phase('lost') }
      else if (!away) { phase('find'); say.lane(1) }
      else if (view.phase === 'steer' && status === 'playing') wait()
    } else if (state === 'error') {
      if (view.phase === 'steer' && status === 'playing') say.lost()
      close()
      again = steer.state.ready && status !== 'practice'
      phase('error', { reason })
    }
  }

  // ── Readings ──
  function onFrame({ t, fps, hands, light }) {
    awake()
    frameAt = performance.now()
    picture.aspect = video?.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9
    picture.fps = fps
    take(steer.read({ t: t / 1000, hands, aspect: picture.aspect }), t, light)
    picture.hand = steer.state.seen ? hands.find((h) => h.id === steer.state.id) || null : null
    picture.drawn++
  }

  // The page itself stood still: that time counts neither for nor against the hand.
  function awake() {
    const now = performance.now(), late = now - tickAt - TICK
    tickAt = now
    if (late > 200) { frameAt = Math.min(now, frameAt + late); handAt = Math.min(now, handAt + late); steer.stood(late / 1000, now / 1000) }
    return now
  }

  // No new picture: the camera stutters, or the tab was away.
  function quiet() {
    const now = awake()
    if (document.hidden || now - frameAt < 150) return
    take(steer.wait(now / 1000), now)
  }

  function take(events, t, light) {
    const s = steer.state, now = performance.now(), dt = Math.min(0.15, Math.max(0, (t - last) / 1000))
    last = t
    if (s.seen) handAt = now
    live.seen = s.seen && s.ready
    live.lane = s.lane
    live.x = Math.max(-1, Math.min(1, s.x / steer.reach[s.x < 0 ? 'left' : 'right']))
    set({ sees: s.seen, dark: !s.seen && light < DARK })

    const moves = view.phase === 'try' || view.phase === 'steer' || view.phase === 'count'
    for (const e of events) {
      if (e.type === 'lost') { if (view.phase === 'steer' && status === 'playing' && !byKeys) wait() }
      else if (e.type === 'back') { byKeys = false; if (view.phase === 'lost') count(3) }
      else if (moves) {
        live.wait = now - t
        if (e.type === 'lane') say.lane(e.lane)
        else if (view.phase !== 'count') { live.act = e.type; live.actAt = now; say[e.type]() }
      }
    }

    if (view.phase === 'find') {
      const hint = hintFor(s, { light, aspect: picture.aspect })
      if (ring.read(!hint, dt)) begin()
      else if (hint !== view.hint && (!hint || now - since > (hint === 'none' ? 2500 : 700))) { since = now; set({ hint }) }
      picture.fill = ring.fill
    } else if (view.phase === 'try') {
      const over = lessons.read(t / 1000, events)
      if (lessons.done && !view.done) getSfx().climb(lessons.step)
      set({ step: lessons.step, done: lessons.done, timid: lessons.timid, hint: now - handAt > 700 ? 'none' : null })
      if (over) {
        steer.tune(reachToRules(lessons.reach))
        keep({ taught: true, reach: lessons.reach })
        ready()
      }
    } else if (view.phase === 'count' && !s.seen) { clearTimeout(beat); steer.lose(); phase('lost') }
    else if (view.phase === 'steer' && status === 'over' && asks.again) {
      // An open hand held still at the end starts the next run.
      const ok = now - since > 1400 && !hintFor(s, { light, aspect: picture.aspect })
      if (ring.read(ok, dt)) { ring.empty(); steer.settle(); asks.again() }
      picture.fill = ring.fill
    }

    if (now - handAt > NOBODY_S * 1000) { close(); again = steer.state.ready && status !== 'practice'; if (view.phase !== 'steer') phase('asleep') }
  }

  // ── From one phase to the next ──
  function begin() {
    ring.empty()
    picture.fill = 0
    steer.settle()
    getSfx().climb(2)
    say.lane(1)
    if (kept().taught) { ready(); return }
    lessons = makeLessons(steer)
    phase('try', { step: 0, done: false, timid: false })
  }
  function ready() { phase('steer'); asks.ready?.() }
  function wait() { phase('lost'); say.lost() }
  function count(n) {
    if (!n) { phase('steer'); say.lane(steer.state.lane); say.back(); return }
    if (n === 3) { phase('count', { count: 3 }); say.lane(steer.state.lane) } else set({ count: n })
    getSfx().tick()
    beat = setTimeout(count, BEAT, n - 1)
  }
  // Whoever takes the keys while the game waits for the hand goes on with them.
  function goOn() {
    if (view.phase !== 'lost' && view.phase !== 'count') return
    clearTimeout(beat)
    byKeys = true
    phase('steer')
    say.back()
  }

  const onKey = (e) => { if (/^(Arrow|Space$|Key[WASD]$)/.test(e.code)) goOn() }
  return {
    live, steer, picture, say,
    get view() { return view },
    get mirrored() { return core?.mirrored ?? true },
    subscribe(f) { listeners.add(f); return () => listeners.delete(f) },
    asks(what) { asks = what },
    video(el) { video = el; if (el && wanted) open() },

    turn(to) {
      if (to === on) return
      on = to
      if (on) { window.addEventListener('keydown', onKey); open(); return }
      close()
      window.removeEventListener('keydown', onKey)
      steer.forget()
      again = byKeys = wanted = false
      phase('off')
    },
    open,
    skip() { if (view.phase === 'try') { keep({ taught: true }); ready() } },
    goOn,
    keys() {
      if (view.phase === 'lost' || view.phase === 'count' || view.phase === 'error' || view.phase === 'asleep') { if (status === 'playing') say.back() }
      asks.keys?.()
    },

    // What the page is doing: 'practice', 'playing', 'paused', 'over' …, and in which run.
    follow(now, run) {
      const before = run === runs ? status : 'ready'
      status = now
      runs = run
      if (now === 'over') { ring.empty(); picture.fill = 0; since = performance.now(); byKeys = false }
      if (now !== 'playing' || before === 'playing' || view.phase !== 'steer' || byKeys) return
      if (!core) { again = steer.state.ready; say.lost(); open() }
      else if (steer.state.lost || performance.now() - handAt > GONE) { steer.lose(); wait() }
      else say.lane(steer.state.lane)
    },
  }
}
