// Says in one sentence why a step from the solver must be so. `words` is how a
// game speaks of its own points and clues.
import { LINE } from './grid.js'

export function why({ moves, rule, broken, look }, marks, words) {
  const line = moves[0][1] === LINE
  if (broken) {
    const start = `${line ? 'If this edge stayed empty' : 'With a line here'}${look > 3 ? ', a few moves on' : ','}`
    if (broken.ring) return `${start} the loop would close too early.`
    if (broken.dot !== undefined) return `${start} the line would be stuck at the marked ${words.point}.`
    return `${start} ${words.fail(broken)}.`
  }
  if (rule.ring) return 'A line here would close the loop too early, so it is crossed out.'
  if (rule.dot === undefined) return words.clue(rule, moves, marks)
  if (line) return `The line has only one way on from this ${words.point}.`
  return rule.edges.some((e) => marks[e] === LINE)
    ? `The loop already passes through this ${words.point}, so its other edges are crossed out.`
    : `Only one edge is left at this ${words.point}, and a line could not get out again.`
}
