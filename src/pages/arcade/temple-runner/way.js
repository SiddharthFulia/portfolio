// The path as a line on the land: straight legs, joined by quarter turns.
//
//   const way = makeWay()
//   way.bend(s, dir)       the last leg ends at s and turns, -1 left, 1 right
//   way.at(s, x, out)      a place on it: s metres along, x to the right of the
//                          middle -> out.x, out.z, out.turn (what rotation.y is
//                          for something that looks along the path)
//   way.legAt(s)           { i, from, to, x, z, turn, dir }, `to` is Infinity
//                          until its corner is known
//   way.free(x, z, room)   nobody runs within `room` metres of this spot
export const METRE = 1.1          // metres in the scene for one z of the rules
export const LANE = 1.62          // from the middle of one lane to the next
export const HALF = 2.75          // half the width of the path
export const ROUND = 4.2          // the radius in which a corner is run
export const ARC = ROUND * Math.PI / 2

export const laneX = (lane) => (lane - 1) * LANE

export default function makeWay() {
  let legs
  const start = () => { legs = [{ i: 0, from: -30, to: Infinity, x: 0, z: 30, turn: 0, dir: 0 }] }
  start()

  const way = {
    clear: start,
    get legs() { return legs },
    get last() { return legs[legs.length - 1] },
    legAt(s) {
      for (let i = legs.length - 1; i > 0; i--) if (s >= legs[i].from - ARC) return s < legs[i].from ? legs[i - 1] : legs[i]
      return legs[0]
    },
    at(s, x, out) {
      const leg = way.legAt(s), sin = Math.sin(leg.turn), cos = Math.cos(leg.turn)
      const d = Math.min(s, leg.to) - leg.from
      let ax = x, az = -d
      out.turn = leg.turn
      if (s > leg.to) {
        const a = (s - leg.to) / ROUND, r = ROUND - leg.dir * x
        ax = leg.dir * (ROUND - Math.cos(a) * r)
        az = -d - Math.sin(a) * r
        out.turn -= leg.dir * a
      }
      out.x = leg.x + ax * cos + az * sin
      out.z = leg.z - ax * sin + az * cos
      return out
    },
    bend(s, dir) {
      const leg = way.last, to = {}
      leg.to = s
      leg.dir = dir
      way.at(s + ARC, 0, to)
      legs.push({ i: leg.i + 1, from: s + ARC, to: Infinity, x: to.x, z: to.z, turn: leg.turn - dir * Math.PI / 2, dir: 0 })
      if (legs.length > 5) legs.shift()
      return way.last
    },
    free(x, z, room, except = -1) {
      for (const leg of legs) {
        if (leg.i === except) continue
        const sin = Math.sin(leg.turn), cos = Math.cos(leg.turn), dx = x - leg.x, dz = z - leg.z
        const side = dx * cos - dz * sin, along = -(dx * sin + dz * cos)
        if (Math.abs(side) < HALF + room && along > -ROUND * 2 - room && along < Math.min(leg.to - leg.from + ROUND * 2, 400) + room) return false
      }
      return true
    },
  }
  return way
}
