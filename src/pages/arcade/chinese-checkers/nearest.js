// On a phone the holes are about 24 px apart, too close to hit one exactly.
// A tap therefore goes to the nearest hole that means something: a piece that
// can move, or a place where the picked piece may land. A piece with no way out
// counts only when it is hit itself.

export const SPACING = 38 // between two neighbouring holes
const REACH = SPACING * 1.4 // a tap further away than this was not meant for a hole
const ON_IT = 13 // the radius of a piece

// holes: [{ x, y, use }] with use 'land', 'move', 'stuck' or null
export function nearestHole(holes, x, y) {
  let best = -1, least = REACH
  holes.forEach((hole, i) => {
    if (!hole.use) return
    const far = Math.hypot(hole.x - x, hole.y - y)
    if (hole.use === 'stuck' && far > ON_IT) return
    // Between a piece and a landing place the landing place is the likelier wish.
    const weight = hole.use === 'land' ? far * 0.85 : far
    if (weight < least) { least = weight; best = i }
  })
  return best
}
