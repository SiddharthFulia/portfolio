// The public compiler service stops a program that prints much more than 1,000
// letters, and then most of its answers are lost. So a program keeps count. What it
// prints is one line for each thing, and nothing else gets through:
//
//   @abc                  it begins, with the word of this visit
//   =0a7[1,2]             an answer: time in tenths of a millisecond, base 36, then the text
//   #0a71z4k9qf2s         an answer that is too long: time, mark of its text, letters
//   ~0a7root              time, and the name of an input that is not as it was before
//   !0a7e1c:text          an error: time, kind (d too deep, m memory, e other), line, text
//   >text   <text         printed by the solution: a line, a piece of a line
//   .5k                   letters printed by the solution that found no room
//
// Every test keeps room for the short form of its answer, so none is ever left out.
export const ROOM = {
  all: 960,
  least: 17, // the longest “#” line
  prints: 200, // for all that the solution prints
  error: 130, // the first error is told in full, up to 120 letters
  end: 10,
}

/** How a mark is made when the order does not count: s = in any order, k = in this order, for each level of lists. */
export const howOf = ({ same }) => ({ 'any order': 's', 'any order inside': 'ks', 'any order inside too': 'ss' })[same] ?? ''

const typesOf = ({ call }) => [call.gives, ...Object.values(call.does ?? {}).map((d) => d.gives)].filter(Boolean)
/** Can a mark stand for the answer? Not where several answers are right, or where numbers have a point. */
export const canMark = (problem) => typeof problem.same !== 'function' && !typesOf(problem).some((t) => t.startsWith('double'))

const SHORT = { b: '08', t: '09', n: '0a', f: '0c', r: '0d' }
/** As the other languages write it: there a new line in a word is \u000a. */
const spelled = (x) => JSON.stringify(x ?? null).replace(/\\(.)/g, (all, c) => (SHORT[c] ? `\\u00${SHORT[c]}` : all))
const sum = (text) => new TextEncoder().encode(text).reduce((h, c) => Math.imul(h ^ c, 16777619), 2166136261) >>> 0
function mark(x, how) {
  if (!how || !Array.isArray(x)) return sum(spelled(x))
  const all = x.map((y) => mark(y, how.slice(1)))
  return how[0] === 's' ? sum(`${all.reduce((a, b) => (a + b) >>> 0, 0)},${x.length}`) : sum(all.map((m) => `${m},`).join(''))
}
/** The mark of an answer, the same as langs/java.js and langs/cpp.js make it. */
export const markOf = (problem, value) => mark(value, howOf(problem)).toString(36).padStart(7, '0')
