// Would the hidden tests notice a small slip in the best solution? Each slip that people
// make (< for <=, a missing + 1, max for min, a left out special case) is put into a copy
// of it, one at a time, and the copy has to fail at a hidden test. What nobody notices is
// either no mistake at all (left <= right where both can't be equal) or a test that is missing.
import { withoutMarks } from '../../src/algorithms/code/languages.js'
import { sameAnswer } from '../../src/algorithms/code/values.js'
import { rolled } from './hidden.mjs'
import { runJs } from './run-code.mjs'

const SLIPS = [
  [/(?<![<>=!])<=(?!=)/g, '<'], [/(?<![<=])<(?![<=])/g, '<='], [/(?<![<>=!])>=(?!=)/g, '>'], [/(?<![>=])>(?![>=])/g, '>='],
  [/ \+ 1\b(?!\.)/g, ''], [/ - 1\b(?!\.)/g, ''], [/\bMath\.max\b/g, 'Math.min'], [/\bMath\.min\b/g, 'Math.max'],
  [/(?<==\s)0\b(?!\.)/g, '1'], [/(?<==\s)-?Infinity\b/g, '0'], [/&&/g, '||'], [/\|\|/g, '&&'],
  [/\bif \([^;{}]*\) (?:continue|break|return[^;{}]*);/g, ''],
]
/** [{ line, from, to }] of the slips that pass every hidden test that is not rolled, and how many were tried. */
export function slips(p, tests, wants) {
  const code = withoutMarks(p.approaches.at(-1).code.js).text, own = tests.map((t, i) => ({ t, want: wants[i] })).filter((x) => x.t.group === 'hidden' && !rolled(x.t) && x.want !== undefined)
  const near = own.filter((x) => !x.t.make), far = own.filter((x) => x.t.make), unseen = []
  const fails = (js, list, ms) => list.some(({ t, want }) => { const [r] = runJs(p, js, [t.input], { ms }); return r.error || !sameAnswer(p, r.out, want, t.input) })
  let tried = 0
  for (const [find, to] of SLIPS) for (const m of code.matchAll(find)) {
    const js = code.slice(0, m.index) + to + code.slice(m.index + m[0].length)
    tried++
    if (fails(js, near, 300) || fails(js, far, 2000)) continue
    const at = code.slice(0, m.index).split('\n').length
    unseen.push({ at, line: code.split('\n')[at - 1].trim(), from: m[0].trim(), to: to.trim() || 'nothing' })
  }
  return { tried, unseen }
}
