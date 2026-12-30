// What the hint knows, beside the page (think.worker.js) and on it.
//
//   help(level, past)   { steps } the way to the solution, or { steps: null, lost, back }:
//                       lost, there is none from here; back, so many steps have to be
//                       taken back until there is one again (missing: more than `past`)
import findWay from './solver.js'

export default function help(level, past) {
  const way = findWay(level)
  if (way.steps || !way.lost) return way
  // Whatever can be solved could be solved the step before too, so halving finds the last one.
  let can = -1, not = past.length
  while (not - can > 1) { const at = (can + not) >> 1; if (findWay(past[at], 1).steps) can = at; else not = at }
  return can < 0 ? way : { ...way, back: past.length - can }
}

// Keeps the way that was found last. A way through a large room is not always a
// shortest one, so whoever follows the hints has to stay on the same one.
const sign = ({ player, boxes }) => `${player} ${boxes.map(String).sort().join(' ')}`
export function makeGuide(move) {
  let signs = [], steps = []
  return {
    learn(level, way) { steps = way; signs = [sign(level), ...way.map((w) => sign((level = move(level, w).level)))] },
    next: (level) => steps[signs.indexOf(sign(level))] ?? null,
  }
}
