// In which order the questions stand and which of them belong there, and where programs fail.
import { count, number } from '../house/say'
import { acceptedSaid, shareSaid } from './words'

const FEW = 5 // who knows little about a question says little about it
export const ORDERS = {
  used: { label: 'Most used', has: (q) => q.runs > 0, by: (q) => q.runs, fact: (q) => [count(q.runs, 'run', 'runs'), acceptedSaid(q.accepted, q.runs)], none: 'No question was used in these days.' },
  nobody: {
    label: 'Nobody solves', has: (q) => q.ever.tried > 0 && !q.ever.done, by: (q) => q.ever.tried, fact: (q) => [`${number(q.ever.tried)} tried`, count(q.ever.runs, 'run', 'runs')], none: 'Every question that somebody tried was also solved by somebody.',
    about: 'Tried since the beginning, and never solved. The more people tried, the likelier it is that the question or one of its tests is wrong.',
  },
  rare: { label: 'Rarely solved', has: (q) => q.ever.tried >= FEW && q.ever.done > 0, by: (q) => -q.ever.done / q.ever.tried, fact: (q) => [shareSaid(q.ever.done, q.ever.tried), `${number(q.ever.done)} of ${number(q.ever.tried)} people`], none: `No question was tried by ${FEW} people yet.`, about: `Of everybody who tried since the beginning. Only questions that at least ${FEW} people tried.` },
  starred: { label: 'Most starred', has: (q) => q.ever.stars > 0, by: (q) => q.ever.stars, fact: (q) => [count(q.ever.stars, 'star', 'stars'), q.stars ? `${number(q.stars)} new` : ''], none: 'No question has a star yet.' },
  never: { label: 'Never used', has: (q) => !q.ever.runs, by: () => 0, fact: () => ['never', ''], none: 'Every question was used at least once.' },
}

/** Where the programs of the newest runs fail, the most frequent first. The server only names tests of the site, as its own judge ran them. */
export function failsOf(runs) {
  const at = new Map(), failed = runs.filter((r) => r.failed)
  for (const { failed: { name } } of failed) if (name) at.set(name, (at.get(name) ?? 0) + 1)
  return { named: [...at].sort((a, b) => b[1] - a[1]).slice(0, 5), others: failed.filter((r) => !r.failed.name).length }
}
