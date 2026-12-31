// Where the monkey is. Far off it leaps through the trees beside the path, nearer
// it gallops on the wall behind the runner, close it is at their heels and
// stretches out a hand. A corner or a gem throws it back head over heels.
//
//   const chase = makeChase(look, { onCall })     onCall('far' | 'near' | 'close' | 'yelp' | 'step', how loud)
//   chase.update(dt, { run, s, x, speed, live, put, trees, end, calm })
//       put(s, x) -> { x, z, yaw } in the picture; end: { cause, t, side } after the end
//   chase.comes(lane)    the runner has stumbled there
//   chase.shown      0..1, as far as one sees it now (the rules jump, it runs)
//   chase.side       -1 | 1, the side of the path it runs on
import makeMonkey from './monkey'
import { HALF, laneX } from './way'

const BEHIND = [[0, 13], [0.2, 7.5], [0.27, 4.6], [0.36, 3.7], [0.45, 2.7], [0.6, 1.9], [0.8, 1.3], [1, 1]]
const NEAR = 0.25, CLOSE = 0.45 // of `shown`: on the wall behind, and at their heels
const WALL = HALF + 0.12, SEAT = 9.4
const mix = (list, v) => {
  for (let i = 1; i < list.length; i++) if (v <= list[i][0]) { const [a, b] = [list[i - 1], list[i]]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]) }
  return list[list.length - 1][1]
}
const near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const ramp = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

export default function makeChase(look, { onCall = () => {} } = {}) {
  const monkey = makeMonkey(look), { root } = monkey
  let mode, shown, back, tumbling, side, x, hop, seen, row, wait, called, stepped, from

  const chase = {
    root,
    get shown() { return shown },
    get side() { return side },
    get close() { return mode === 'chase' ? shown : 0 },
    reset() {
      mode = 'sit'; shown = 0.2; back = tumbling = hop = stepped = 0
      side = -1; x = -WALL; seen = -1; wait = 5; called = 3; from = null
      root.visible = true
    },
    comes(lane) {
      called = 0; seen = -1
      if (mode === 'sit') { mode = 'chase'; hop = 1 }
      if (shown < NEAR) { side = lane === 1 ? side : lane > 1 ? -1 : 1; x = side * WALL } // never across the runner's way
    },
    thrown(much) {
      if (mode !== 'chase') return
      if (shown > NEAR) { tumbling = 0.5; onCall('yelp', shown) }
      back += much
    },
    update(dt, { run, s, x: runnerX, speed, live, put, trees, end, calm }) {
      let at, y = 0, move = 'run', reach = 0, turned = 0
      shown = near(shown, run.monkey > 0 ? 0.3 + 0.7 * run.monkey : 0, run.monkey > 0 ? 5 : 1.6, dt)
      back = near(back, 0, 1.3, dt)
      tumbling = Math.max(0, tumbling - dt)
      hop = Math.max(0, hop - dt / 0.42)

      if (mode === 'sit') { // it waits on the wall and lets the runner pass
        at = put(SEAT, -WALL)
        y = 0.36
        move = 'sit'
        if (s > SEAT - 1.5) { mode = 'chase'; hop = 1; onCall('near', 1) }
      } else if (end) {
        const { cause, t } = end, caught = cause === 'monkey', way = Math.abs(runnerX) < 0.5 ? -end.side : end.side // beside the hole, never across the view of it
        from ??= { d: Math.min(5, mix(BEHIND, shown) + back), x, t0: t }
        const e = ramp(0, caught ? 0.34 : 1.15, t - from.t0)
        const to = caught ? { d: 0.62, x: runnerX } : cause === 'gap' ? { d: 0.35, x: runnerX + way * 1.45 } : { d: 1.2, x: runnerX * 0.4 }
        at = put(s - (from.d + (to.d - from.d) * e), from.x + (to.x - from.x) * e)
        move = e < 1 ? (caught ? 'leap' : 'run') : caught ? 'hold' : 'peer'
        y = caught ? Math.sin(e * Math.PI) * 0.7 : 0
        speed = 9
        if (cause === 'gap') turned = way * 1.1 * ramp(0.6, 1, e) // looking in
        if (e === 1 && !from.told) { from.told = true; onCall(caught ? 'close' : 'near', 1) }
      } else {
        const d = mix(BEHIND, shown) + back, inn = ramp(0.36, 0.56, shown)
        if (shown < NEAR) {
          // Seen now and then, out in the trees.
          wait -= dt
          if (seen < 0 && wait < 0 && !calm) {
            const there = [-side, side].find((way) => trees(s, way))
            if (there) { seen = 0; side = there; row = trees(s, side); onCall('far', 1) }
          }
          if (seen >= 0) {
            const long = row[1] - row[0]
            seen += dt / Math.max(1, Math.min(2.4, long / Math.max(5, speed * 0.8)))
            const leaps = seen * Math.max(1, Math.round(long / 7)), k = leaps % 1
            at = put(row[0] + seen * long, side * (5.1 + ramp(0.2, 0, seen) * 3 + ramp(0.8, 1, seen) * 4))
            y = 1.3 + Math.sin(k * Math.PI) * 1.7 - ramp(0.85, 1, seen) * 5
            move = k < 0.8 ? 'leap' : 'run'
            if (seen >= 1) { seen = -1; wait = 7 + (monkey.phase % 4) }
          }
          x = side * WALL
        } else {
          if (seen >= 0) { seen = -1; wait = 6 }
          const want = run.lane === 1 ? side : run.lane > 1 ? -1 : 1
          if (want !== side) { side = want; hop = 1 }
          x = near(x, side * WALL * (1 - inn) + Math.max(-2.2, Math.min(2.2, runnerX + side * 1.32)) * inn, 5.5, dt)
          at = put(s - d, x)
          y = 0.36 * ramp(2.1, 2.7, Math.abs(x))
          // over whatever lies in its way
          for (const l of live) if (l.kind === 'gap' || l.kind === 'rock') { const far = Math.abs(l.s - (s - d)); if (far < 1.8 && Math.abs(laneX(l.thing.lane) - x) < 1.1) y = Math.max(y, Math.cos((far / 1.8) * Math.PI / 2) * 1.05) }
          y = Math.max(y, Math.sin(hop * Math.PI) * 0.85)
          move = tumbling ? 'tumble' : y > 0.55 ? 'leap' : 'run'
          reach = ramp(0.48, 0.66, shown)
          const step = Math.floor(monkey.phase / Math.PI)
          if (step !== stepped && move === 'run') { stepped = step; onCall('step', shown) }
        }
        called -= dt
        if (called < 0) { called = shown > CLOSE ? 1.7 : shown > NEAR ? 3.2 : 8; onCall(shown > CLOSE ? 'close' : shown > NEAR ? 'near' : 'far', shown) }
      }
      root.visible = !!at
      if (!at) return
      root.position.set(at.x, y, at.z)
      root.rotation.y = at.yaw + (mode === 'sit' ? 2.75 : turned)
      monkey.update(dt, { move, speed, reach })
    },
    dispose: monkey.dispose,
  }
  chase.reset()
  return chase
}
