// Where the camera of a run is, and how a torn gate falls out of its way. Only
// numbers, so that codex.templeView.mjs can look along the same lines.
//
//   sore(trip, vine)      0..1, how near the camera is while a stumble hurts
//   behind(cam, now, dt)  the camera behind the runner, moved on by dt
//   topple(t, away)       { off, up, lean } of a gate torn down t seconds ago
import { TRIP_S } from './run.js'

const ease = (t) => t * t * (3 - 2 * t)
const near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const part = (v) => ease(Math.max(0, Math.min(1, v)))

export const POST = 0.78 // from the middle of a gate to its post
const HOLD = 0.3         // so long the camera stays above torn vines

export const sore = (trip, vine) => {
  const t = TRIP_S - trip
  return trip <= 0 ? 0 : part((t - (vine ? HOLD : 0)) / 0.144) * (1 - part((t / TRIP_S - 0.55) / 0.45))
}

/** Over its outer post and aside, before its beam comes between camera and runner. */
export const topple = (t, away) => {
  const lean = 1.42 * Math.min(1, t / 0.22) ** 2
  return { off: away * (9 * Math.min(0.4, t) + POST * (1 - Math.cos(lean))), up: POST * Math.sin(lean), lean }
}

/** now: { x, trip, vine, side, pull, high, dip, wide, tall, calm }; cam.follow is its own. */
export const behind = (cam, { x, trip = 0, vine = false, side = 1, pull = 0, high = 0, dip = 0, wide = 0, tall, calm }, dt) => {
  const hurts = calm ? 0 : sore(trip, vine), over = calm || !vine || trip <= 0 ? 0 : part((TRIP_S - trip) / 0.1) * (1 - part((TRIP_S - trip - HOLD) / 0.2))
  const follow = near(cam.follow ?? 0, x * 0.66, 7, dt)
  return Object.assign(cam, {
    follow,
    x: follow + hurts * side * 0.85, tx: follow * 0.86 + x * 0.06,
    y: near(cam.y, (tall ? 3.7 : 2.95) + pull * 0.75 - hurts * 0.45 + over * 0.4 + (calm ? 0 : dip) + Math.max(0, high) * 0.22, 40, dt),
    z: near(cam.z, (tall ? 6.2 : 5) + pull * 1.35 - hurts * 1.75, 40, dt), // nearer while it hurts
    ty: near(cam.ty, (tall ? 0.55 : 1.05) + high * 0.12, 40, dt),
    tz: near(cam.tz, tall ? -6 : -7, 40, dt),
    fov: near(cam.fov, (tall ? 62 : 56) + wide, 10, dt),
  })
}
