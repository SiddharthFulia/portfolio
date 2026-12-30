// The last hit of a run, as the scene shows it: the fall that the runner games
// share, with the things of this path. Every call to that fall is made here, and
// nothing of three.js, so that node plays it too: scripts/test-hand-runner-fall.mjs.
//
//   const last = lastHit(e, run)         e: the crash event of the rules
//   last.step(dt, still)                 → seconds the fall itself moves on
//   last.touch(cam, tall, still)         once, when they touch it → what the figure has to know
//   last.look(cam, tall, still, head)    turns the camera of the run to the face
//   last.now(still)                      where the runner and the thing are; sunk: 0..1, how far the path has
//                                        taken back what stands beside them
//   last.sinks(o)                        whether o does that: the camera needs the room
//   last.hit, last.of                    the kind of hit, the thing itself
import newFall from '../../../pages/arcade/subway-runner/fall.js'
import { LANE } from '../rules.js'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t) => t * t * (3 - 2 * t)
const laneX = (lane) => (lane - 1) * LANE
const ROOM = 4 // metres ahead; no further than what is cleared when the run goes on, or something unseen would be in the way

// metres: from the middle to the front, half the width, height, lower edge, depth
export const SIZES = {
  low: { front: 0.25, half: 0.9, top: 0.66, under: 0, deep: 0.5 },
  high: { front: 0.15, half: 0.98, top: 2.52, under: 1.1, deep: 0.3 },
  wall: { front: 1.9, half: 0.86, top: 2.36, under: 0, deep: 3.75 },
}

export default function lastHit({ into, hit, side }, run) {
  const size = SIZES[into.kind], ahead = into.at - run.way
  // beside a long block they touch it where they are
  const off = hit === 'side' ? clamp(ahead, 0.35 - size.front, size.front - 0.35) : 0, z = ahead - off
  // What they ran into stays, but a wall that threw them back goes too: the camera stands there.
  const { way } = run, sinks = (o) => (o === into ? hit === 'side' && o.kind === 'wall' : o.at - o.reach < way + ROOM)
  const fall = newFall({ hit, side, into: { z, of: into } }, {
    M: 1, x: run.x, speed: run.speed, kind: into.kind === 'low' || sinks(into) ? 0 : 1, where: 0, size, lane: laneX(into.lane), high: run.y, sink: -run.vy, shown: -z, others: [],
  })
  return {
    hit, of: into, landed: false, sinks,
    step: (dt, still) => fall.step(dt, still),
    touch(cam, tall, still) {
      fall.aim({ x: cam.x, y: cam.y, z: cam.z }, tall, still)
      return fall.facts()
    },
    look: (cam, tall, still, head) => fall.look(cam, tall, still, head),
    now(still) {
      const { touched, real } = fall
      return {
        touched, ran: fall.ran, x: fall.x, y: fall.high, z: fall.z - off, age: fall.age, lies: fall.age >= fall.lands,
        turned: touched ? fall.turned(still) : 0,
        sunk: !touched ? 0 : still ? 1 : smooth(clamp((real - 0.08) / 0.36)),
      }
    },
    get focus() { return fall.focus },
  }
}
