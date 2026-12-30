// The first seconds: a hand held still says where the middle is, four movements
// say how far this person moves. No camera and no React here either.

export const STEPS = ['left', 'right', 'up', 'down']
const DARK = 0.13

/** What is not right yet with the hand in the picture, or null. */
export function hintFor(s, { light = 0.5, aspect, still = true }) {
  if (!s.seen || !s.at) return light < DARK ? 'dark' : 'none'
  const { size, at } = s
  // Room for the way to an outer lane and for half a hand beside it.
  const side = Math.min(size * 1.35, aspect * 0.42)
  if (size > 0.34 || size * 1.05 > aspect * 0.46) return 'near'
  if (size < 0.045) return 'far'
  if (at.x < side || at.x > aspect - side || at.y < size * 1.2 || at.y > 1 - size * 0.7) return 'edge'
  if (s.open < 0.55) return 'open'
  if (still && Math.hypot(s.vx, s.vy) > 0.9) return 'still'
  return null
}

/** A ring that fills while all is well and runs back, not to nothing, when it is not. */
export function makeRing(seconds) {
  let fill = 0
  return {
    get fill() { return fill },
    read(ok, dt) {
      fill = Math.max(0, Math.min(1, fill + (ok ? dt / seconds : -dt / 0.7)))
      return fill >= 1
    },
    empty() { fill = 0 },
  }
}

/** Watches one movement after the other: → true when the last one is done. */
export function makeLessons(steer) {
  let step = 0, doneAt = null, since = null, most = 0
  const reach = {}
  const far = (s) => ({ left: -s.x, right: s.x, up: s.y, down: -s.y })[STEPS[step]]
  const fits = (e) => (step < 2 ? e.type === 'lane' && e.lane === (step ? 2 : 0) : e.type === (step === 2 ? 'jump' : 'slide'))

  return {
    reach,
    get step() { return step },
    get done() { return doneAt != null },
    get timid() { return since != null && doneAt == null && most > 0.25 },
    read(t, events) {
      const s = steer.state
      since ??= t
      if (s.seen) most = Math.max(most, far(s))
      if (doneAt == null) {
        if (events.some(fits) || (step < 2 && s.lane === step * 2)) doneAt = t
        // Somebody with small movements: bring the border to the hand.
        else if (t - since > 2.6 && most > 0.3) {
          const near = Math.max(0.36, most * 0.72)
          if (step < 2) steer.tune({ side: near / steer.rules.out, sure: 0.2 })
          else steer.tune({ [STEPS[step]]: Math.min(steer.rules[STEPS[step]], near), swing: 0.35 })
          since = t
          most = 0
        }
        return false
      }
      if (t - doneAt < (step === 3 ? 0.55 : 0.42)) return false
      if (step < 2) reach.side = reach.side ? Math.min(reach.side, most) : most
      // A fist slides too and says nothing about the way down.
      else if (most > 0.45) reach[STEPS[step]] = most
      if (step === 3) return true
      step++
      doneAt = null; since = t; most = 0
      return false
    },
  }
}

