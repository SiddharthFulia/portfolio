// Says in one sentence why a step from the solver must be so. `words` is how a
// game speaks of its own points, its clues and its line.
import { LINE } from './grid.js'

export function why({ moves, rule, broken, look }, marks, words) {
  const line = moves[0][1] === LINE, { one = 'a line', the = 'the line', edge = 'edge' } = words, big = (s) => s[0].toUpperCase() + s.slice(1)
  if (broken) {
    const start = `${line ? `If this ${edge} stayed empty` : `With ${one} here`}${look > 3 ? ', a few moves on' : ','}`
    if (broken.ring) return `${start} the loop would close too early.`
    if (broken.dot !== undefined) return `${start} ${the} would be stuck at the marked ${words.point}.`
    return `${start} ${words.fail(broken)}.`
  }
  if (rule.ring) return `${big(one)} here would close the loop too early, so it is crossed out.`
  if (rule.dot === undefined) return words.clue(rule, moves, marks)
  if (line) return `${big(the)} has only one way on from this ${words.point}.`
  return rule.edges.some((e) => marks[e] === LINE)
    ? `The loop already passes through this ${words.point}, so its other ${edge}s are crossed out.`
    : `Only one ${edge} is left at this ${words.point}, and ${the} could not get out again.`
}
