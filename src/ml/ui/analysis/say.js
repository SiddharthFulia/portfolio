// The sentences of the analysis: what a picture says about these data, made from its numbers (src/ml/core/analysis.js).
// Plain strings. Names of columns stand in “ ”, names of classes only where they would be misread (a number, a letter, yes and no).
// A sentence never says more than its numbers: where there are too few rows to tell, it says that.
// Tests: scripts/ml/analysis-say.mjs
import { num, words } from '../../stage/fmt.js'
import { percent } from '../parts/percent.js'

export { percent }
const ok = Number.isFinite
const big = (n) => Math.round(n).toLocaleString('en-US')
/** 1 row, 3 rows, 1,204 rows */
export const count = (n, one = 'row', many = `${one}s`) => `${big(n)} ${n === 1 ? one : many}`
/** A difference of two shares: 0.125 → 12.5 points, 0.01 → 1 point */
export const points = (v) => { const r = Math.round(Math.abs(v) * 1000) / 10; return r === 0 && v !== 0 ? 'less than 0.1 points' : `${r} ${r === 1 ? 'point' : 'points'}` }
/** a, b and c — at most `most` of them, then “and 4 more”. */
export function listOf(names, most = 3) {
  const all = names.length, some = all > most + 1 ? names.slice(0, most) : names
  if (some.length < all) return `${some.join(', ')} and ${big(all - some.length)} more`
  return some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} and ${some.at(-1)}`
}
const UNIT = /\s*[([]([^()[\]]{1,12})[)\]]\s*$/
/** body mass (g) → body mass */
export const bare = (name) => String(name ?? '').replace(UNIT, '').trim() || String(name ?? '')
/** body mass (g) → g */
export const unitOf = (name) => String(name ?? '').match(UNIT)?.[1] ?? ''
export const column = (name) => `“${bare(name)}”`
const AMBIGUOUS = new Set(['yes', 'no', 'true', 'false', 'none', 'other', 'others', 'the', 'a', 'and', 'or', 'not', 'all', 'usual', 'left', 'right', 'up', 'down', 'high', 'low', 'good', 'bad'])
const SIGNS = { ' ': 'space', '\u00a0': 'space', '\n': 'line break', '\r': 'line break', '\r\n': 'line break', '\t': 'tab' }, NAMELESS = 'no name', SPOKEN = { space: 'a space', 'line break': 'a line break', tab: 'a tab' }
/** A class can be a sign that can't be seen. What stands for it in a cell, a list or a picture. */
export const shown = (name) => { const s = String(name ?? ''); return s.trim() ? s : s ? SIGNS[s] ?? 'spaces' : NAMELESS }
/** The name of a class inside a sentence. */
export const named = (name) => { const s = shown(name).trim(); return s === NAMELESS ? 'the class without a name' : SPOKEN[s] ? SPOKEN[s] : /^[\d.,+−-]+$/.test(s) || s.length < 3 || AMBIGUOUS.has(s.toLowerCase()) ? `“${s}”` : s }
export const plain = (v) => num(v)
/** learningRate → Learning rate */
export const nameOfId = (id) => words(id)
const LARGE = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']]
/** 36,600,000 → 36.6 million; what is shorter or longer stays as num() has it. */
export const spoken = (v) => { const a = Math.abs(v), by = a >= 1e7 && a < 1e15 && LARGE.find(([e]) => a >= e * 0.9995); return by ? `${num(v / by[0])} ${by[1]}` : num(v) }
/** A value with its unit: 312 g */
export const value = (v, name) => { const u = unitOf(name); return `${spoken(v)}${u ? (u === '%' ? u : ` ${u}`) : ''}` }
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const verb = (n, one, many) => (n === 1 ? one : many)
/** x of n as words: all 12, none of the 12, 3 of 12 */
const of = (x, n) => (x === n ? (n === 1 ? 'the only one' : `all ${big(n)}`) : x === 0 ? `none of the ${big(n)}` : `${big(x)} of ${big(n)}`)
export const join = (...parts) => parts.filter(Boolean).join(' ')
/** the one row, both rows, all 12 rows */
const every = (n, one = 'row', many = `${one}s`) => (n === 1 ? `the one ${one}` : n === 2 ? `both ${many}` : `all ${big(n)} ${many}`)
/** A number as it stands in a sentence, with its verb: 1 is, 1.9 are */
const be = (text) => `${text} ${text === '1' ? 'is' : 'are'}`
/** A share that misses 0 or 1 only by the rounding of its sum. */
export const clean = (v) => (v > 1 - 1e-9 ? 1 : v < 1e-9 ? 0 : v)

/* ── How much one may believe ── */

/** One sentence when the held-out part is small, else nothing. */
export function small(n, { classes = false } = {}) {
  if (!n) return 'No rows were held back, so these numbers say nothing about new rows.'
  if (n < 10) return `Only ${count(n, 'row was', 'rows were')} held back. That is too few to judge a model.`
  if (n < 50) return classes ? `Only ${big(n)} rows were held back, and one mistake more or less is ${points(1 / n)}. Take the numbers as a rough hint.` : `Only ${big(n)} rows were held back. Take the numbers as a rough hint.`
  return ''
}
export const sample = (rows, n, { counted = false } = {}) => (rows < n ? `Worked out on ${big(rows)} of ${big(n)} rows, picked by chance.${counted ? ' Rows, classes and missing values are counted in all of them.' : ''}` : '')

/* ── The answer in one sentence ── */

/** Classes: how many are right, against always saying the most common one. c: confusionOf, d: duel(model, guess), guess: its class. */
export function headClasses(c, d, guess, { classes }, { seen = false } = {}) {
  if (!c.n) return { head: 'There are no answers to look at.', note: '' }
  const rows = seen ? count(c.n) : `${count(c.n)} the model has not seen`, them = c.n === 1 ? 'it' : 'them'
  const head = c.hits === c.n ? (c.n === 1 ? `The one row ${seen ? '' : 'the model has not seen '}is named right.` : `All ${rows} are named right.`) : c.hits === 0 ? `Of ${rows}, none is named right.` : `Of ${rows}, it names ${big(c.hits)} right.`
  return { head, note: d && ok(d.b) ? againstGuess(d, classes[guess], them) : '' }
}
function againstGuess(d, name, them) {
  const other = `Always answering ${named(name)} would get ${d.b === d.n ? `all of ${them}` : d.b === 0 ? `none of ${them}` : big(d.b)} right`
  if (d.a === d.b) return `${other}, as many as the model. It is no better than that.`
  if (d.a < d.b) return `${other}, which is ${d.b - d.a === 1 ? 'one more' : `${big(d.b - d.a)} more`}. ${d.sure ? 'The model is worse than that.' : 'The model is no better than that.'}`
  return d.sure ? `${other}.` : `${other}. With so few rows a difference of ${big(d.a - d.b)} can be luck.`
}
/** Numbers: how far off on average, against always saying the mean. r: residualsOf, g: the same for the guess, d: duel. */
export function headNumbers(r, g, d, { target }, { seen = false } = {}) {
  if (!r.n) return { head: 'There are no answers to look at.', note: '' }
  const rows = seen ? count(r.n) : `${count(r.n)} the model has not seen`, off = (v) => value(v, target)
  if (r.exact) return { head: `On ${rows}, every answer is ${r.mae === 0 ? 'exactly right' : 'right to the last digit shown'}.`, note: 'That is rare with real data. Check that no column holds the answer itself.' }
  const head = `On ${rows}, it is off by ${off(r.mae)} on average.`, other = `Always answering the mean would be off by ${off(g?.mae)}`
  if (!g || !ok(g.mae)) return { head, note: '' }
  if (g.mae <= r.mae) return { head, note: `${other}. The model is no better than that.` }
  return { head, note: d && !d.sure ? `${other}. ${r.n < 200 ? 'With so few rows the' : 'The'} difference can be luck.` : `${other}.` }
}
export function headGroups(s, { thing = 'group' } = {}) {
  const k = s.groups.length, all = s.n
  if (!k) return { head: `No ${thing} was found in ${count(all)}.`, note: s.noise ? 'All of them count as strays. Larger distances or smaller groups may change that.' : '' }
  if (k === 1) return { head: all - s.noise === 1 ? `The ${thing} has one row.` : `All ${big(all - s.noise)} rows are in one ${thing}.`, note: 'There is nothing to compare it with.' }
  return { head: `The model found ${count(k, thing)} in ${count(all)}.`, note: join(apart(s.mean), s.noise ? `${cap(count(s.noise, 'row belongs', 'rows belong'))} to none of them.` : '') }
}
const apart = (v) => (!ok(v) ? '' : v >= 0.7 ? 'They are clearly apart.' : v >= 0.5 ? 'They are apart, with some rows in between.' : v >= 0.25 ? 'They touch or overlap in many places.' : 'They overlap so much that other borders would be as good.')
export function headStrays(marked, n) {
  if (marked === n) return `${cap(every(n))} ${verb(n, 'stands', 'stand')} out.`
  return marked === 0 ? `${n === 1 ? 'The one row does not stand' : `${n === 2 ? 'Neither of the two rows' : `None of the ${big(n)} rows`} stands`} out.` : `${cap(count(marked, 'row'))} of ${big(n)} ${verb(marked, 'stands', 'stand')} out.`
}
/** What to expect on other rows. */
/** A large file: the scores count all rows, the pictures a part. */
export const partly = ({ shown, of, first }, kind) => (kind ? `The pictures${kind === 'number' ? ' and the comparison with the mean' : ''} use ${big(shown)} of these ${big(of)} rows, picked by chance.` : `Looked at on ${first ? 'the first ' : ''}${big(shown)} of the ${big(of)} rows it learned from${first ? '' : ', picked by chance'}.`)
export const taken = ({ used, rows }) => `The model worked with ${big(used)} of the ${big(rows)} rows, picked by chance.`
export function range([low, high], what = 'right') {
  const places = [0, 1].find((n) => percent(low, n) !== percent(high, n)) // of very many rows both ends are the same
  return `On other rows like these, expect ${places === undefined ? `about ${percent((low + high) / 2, 1)}` : `between ${percent(low, places)} and ${percent(high, places)}`} ${what}.`
}
export const explained = (r2, target) => (!ok(r2) ? '' : r2 <= 0 ? `It explains nothing of why ${column(target)} differs from row to row.` : `It explains ${percent(r2, 0)} of the differences in ${column(target)}.`)

/* ── Classes ── */

export function mixups(c, { classes }) {
  if (!c.n) return 'There are no answers to compare.'
  const gone = c.each.map((e, i) => (e.rows ? -1 : i)).filter((i) => i >= 0), left = gone.length ? `No row here is ${listOf(gone.map((i) => named(classes[i])), 2)}, so nothing can be said about ${gone.length === 1 ? 'that class' : 'those classes'}.` : ''
  if (!c.pairs.length) return join(c.n === 1 ? 'The only row is in the right class.' : `No mix-up: all ${big(c.n)} rows are in the right class.`, left)
  if (c.n - c.hits === 1) { const p = c.pairs[0]; return join(`There is one mistake: a row that is ${named(classes[p.real])} was taken for ${named(classes[p.said])}.`, left) }
  const { real } = c.pairs[0], e = c.each[real], others = c.pairs.filter((p) => p.real === real), miss = e.rows - e.hit
  const to = others.length === 1 ? named(classes[others[0].said]) : listOf(others.map((p) => `${named(classes[p.said])} (${big(p.count)})`), 3)
  const text = e.hit === 0
    ? `None of the ${count(e.rows)} that ${verb(e.rows, 'is', 'are')} ${named(classes[real])} was found: ${e.rows === 1 ? 'it was' : 'they were'} taken for ${to}.`
    : `Of ${count(e.rows)} that are ${named(classes[real])}, ${big(e.hit)} ${verb(e.hit, 'was', 'were')} found; the ${miss === 1 ? 'other one was' : `${big(miss)} others were`} taken for ${to}.`
  return join(text, left)
}
export function classScores(c, { classes }) {
  const there = c.each.map((e, i) => ({ ...e, i })).filter((e) => e.rows)
  if (!there.length) return 'There are no rows to score.'
  if (there.every((e) => e.recall === 1 && !(e.precision < 1))) return there.length === 1 ? 'Only one class is in these rows, and all of it is found.' : 'Every class is found completely, and no answer is wrong.'
  const low = [...there].sort((a, b) => a.recall - b.recall)[0], doubt = [...there].filter((e) => e.said).sort((a, b) => a.precision - b.precision)[0]
  const first = low.recall < 1 ? `Hardest to find is ${named(classes[low.i])}: ${of(low.hit, low.rows)} ${verb(low.rows, 'row', 'rows')}.` : ''
  const second = doubt && doubt.precision < 1 ? `When the model says ${named(classes[doubt.i])}, it is right in ${of(doubt.hit, doubt.said)} ${verb(doubt.said, 'case', 'cases')}.` : ''
  return join(first, second)
}
export function roc(T, name) {
  const who = named(name)
  if (!T.P || !T.N) return `${T.P ? 'All' : 'None'} of these rows ${T.P ? 'are' : 'is'} ${who}, so there is nothing to tell apart.`
  const pair = `Take one row that is ${who} and one that is not.`
  if (T.auc === 1) return `${pair} The right one always gets the higher probability.`
  if (T.auc < 0.45) return `${pair} The right one gets the higher probability in only ${big(T.auc * 100)} of 100 such pairs, which is worse than a coin.`
  if (T.auc < 0.55) return `${pair} Which one gets the higher probability is like throwing a coin (${big(T.auc * 100)} of 100).`
  return `${pair} In ${big(Math.min(99, T.auc * 100))} of 100 such pairs the right one gets the higher probability.`
}
/** What happens at the threshold that is set. */
export function atCut(a, name) {
  const who = named(name), says = a.tp + a.fp, at = Number(a.cut.toFixed(2))
  const first = says === 0 ? `At ${at} the model never says ${who}.` : `At ${at} the model says ${who} for ${count(says)}: ${a.fp === 0 ? `${says === 1 ? 'it is right' : 'all are right'}` : a.tp === 0 ? `${says === 1 ? 'it is wrong' : 'all are wrong'}` : `${big(a.tp)} ${verb(a.tp, 'is', 'are')} right, ${big(a.fp)} ${verb(a.fp, 'is', 'are')} not`}.`
  const all = a.tp + a.fn
  return join(first, !all ? `No row here really is ${who}.` : a.fn === 0 ? `It misses none of the ${big(all)}.` : `It misses ${big(a.fn)} of ${big(all)}.`)
}
/** q: calibrationOf, luck: how often a perfectly honest model would look as bad on these rows. */
export function calibration(q, luck) {
  if (!q.n) return 'This model gives no probabilities.'
  if (q.n < 30) return `With ${count(q.n)} nobody can tell whether its probabilities are honest.`
  if (!(luck < 0.05)) return `Nothing speaks against its probabilities: promise and truth differ by ${points(q.error)} on average, which is no more than chance makes with ${count(q.n)}.`
  // The example is the group of rows that weighs most in what the sentence then says.
  const way = Math.abs(q.over) < q.error / 2 ? 0 : Math.sign(q.over), weight = (b) => b.n * (way ? way * (b.mean - b.share) : Math.abs(b.mean - b.share))
  const top = q.bins.filter((b) => b.n > 0).sort((a, b) => weight(b) - weight(a))[0]
  const seen = `Where it says about ${percent(top.mean, 0)}, it is right in ${big(top.share * 100)} of 100 cases.`
  return `${seen} ${!way ? `Its probabilities are off by ${points(q.error)} on average, sometimes too high and sometimes too low.` : way > 0 ? 'It is surer than it should be.' : 'It is more careful than it has to be.'}`
}

/* ── Numbers ── */

export function againstReal(r, y, p, rowName, { target, part }) {
  if (r.n === 1) return `The real value is ${value(y[0], target)}, the model says ${value(p[0], target)}.`
  if (r.exact) return `Every point lies on the line: each answer is ${r.mae === 0 ? 'exactly right' : 'right to the last digit shown'}.`
  return `The nearer a point is to the line, the better the answer. Farthest off${part ? ' of the points here' : ''} is ${rowName(r.far)}: really ${value(y[r.far], target)}, answered ${value(p[r.far], target)}.`
}
export function errors(r, { target }) {
  if (r.n < 2) return 'One row has no distribution.'
  const half = r.n < 10 ? '' : `Half of the answers are off by less than ${value(r.half, target)}, nine of ten by less than ${value(r.most, target)}.`
  const t = r.sd > 0 ? Math.abs(r.mean) / (r.sd / Math.sqrt(r.n)) : 0
  return join(half, r.n >= 10 && t > 2.6 ? `On the whole they are ${value(Math.abs(r.mean), target)} too ${r.mean > 0 ? 'low' : 'high'}.` : half ? 'Too high and too low about balance out.' : 'These are too few rows to see a shape.')
}
export function normal(q) {
  if (q.n < 30) return `With ${count(q.n)} nobody can tell what shape the errors have.`
  if (!ok(q.chance)) return 'All errors are the same, so they have no shape.'
  if (q.chance >= 0.05) return `The points follow the line: nothing speaks against errors that are spread like a normal distribution.`
  if (q.kurtosis > 1) return `The ends leave the line: very large errors come more often than in a normal distribution.${Math.abs(q.skew) > 1 ? ` Most of them are answers that were too ${q.skew > 0 ? 'low' : 'high'}.` : ''}`
  if (Math.abs(q.skew) > 0.4) return `The points bend away from the line: the errors reach further on the side where answers were too ${q.skew > 0 ? 'low' : 'high'}.`
  return 'The points do not follow the line: the errors are not spread like a normal distribution.'
}
/** a: errorsAlong, tests: how many columns were looked at (the more, the more often chance finds something). */
export function along(a, name, { target, classes = null }, tests = 1) {
  const col = column(name)
  if (a.parts.length < 2) return `${cap(col)} has too few different values to see anything along it.`
  if (!(a.chance * tests < 0.01)) return `Along ${col} the errors stay around 0. Nothing is left to learn from it that one could see here.`
  const far = [...a.parts].sort((x, y) => Math.abs(y.mean) * Math.sqrt(y.n) - Math.abs(x.mean) * Math.sqrt(x.n))[0]
  const where = classes ? `Where ${col} is ${named(classes[Math.round(far.x)])}` : `Around ${value(far.x, name)} of ${col}`
  return `${where} the answers are ${value(Math.abs(far.mean), target)} too ${far.mean > 0 ? 'low' : 'high'} on average. There is something there the model has not learned.`
}

/* ── Mistakes, columns, rows ── */

export function worst(list, { classes, target, part }, rowName, wrong = list.length) {
  if (!list.length) return 'There is no mistake to show.'
  const w = list[0]
  if (!classes) return `${cap(rowName(w.i))} is the worst${part ? ' of the rows here' : ''}: really ${value(w.real, target)}, answered ${value(w.said, target)}.`
  const sure = ok(w.sure) ? `, and was ${percent(w.sure, 0)} sure` : ''
  return `${wrong === 1 ? 'The only mistake' : ok(w.sure) ? `The mistake it was surest of${part ? ' among the rows here' : ''}` : 'One of the mistakes'}: ${rowName(w.i)} is ${named(classes[w.real])}, the model said ${named(classes[w.said])}${sure}.`
}
/** m: importanceOf. kind: 'class' (points of accuracy) or 'number' (how far the answers are off). twins: pairs of columns that say nearly the same. */
export function importance(m, { columns, target }, kind, twins = []) {
  const real = (c) => c.mean > 2 * c.sd && c.mean > (kind === 'class' ? 0.005 : Math.abs(m.base) * 0.01), top = m.columns[0], some = m.columns.filter(real), rest = m.columns.length - some.length
  const pair = twins.length ? ` The columns ${column(columns[twins[0].a])} and ${column(columns[twins[0].b])} say nearly the same: when only one is shuffled, the other helps out, and both look less important than they are.` : ''
  if (!top) return 'There are no columns to compare.'
  if (!some.length) return `No single column matters much: shuffling any of them changes hardly anything.${pair}`
  const lead = kind === 'class' ? `The model leans most on ${column(columns[top.j])}: with that column shuffled it loses ${points(top.mean)} of accuracy.` : `The model leans most on ${column(columns[top.j])}: with that column shuffled its answers are off by ${value(top.mean - m.base, target)} instead of ${value(-m.base, target)}.`
  return `${lead}${rest > 0 ? ` ${rest === m.columns.length - 1 && rest === 1 ? 'The other one hardly matters.' : rest === 1 ? 'One column hardly matters.' : `${big(rest)} columns hardly matter.`}` : ''}${pair}`
}
/** m: importanceOf for a picture of [high, wide] places. */
export function pixels(m, [h, w]) {
  const real = m.columns.filter((c) => c.mean > 2 * c.sd && c.mean > 0.005), idle = m.columns.filter((c) => c.mean <= 0 && c.sd === 0).length
  if (!real.length) return 'No single place matters much: with any one of them shuffled it is nearly as good as before.'
  const sum = real.reduce((a, c) => a + c.mean, 0), part = (inside) => real.reduce((a, c) => a + (inside(((c.j % w) + 0.5) / w, (Math.floor(c.j / w) + 0.5) / h) ? c.mean : 0), 0) / sum
  const middle = part((x, y) => x > 0.25 && x < 0.75 && y > 0.25 && y < 0.75), half = [['upper', part((_, y) => y < 0.5)], ['lower', part((_, y) => y > 0.5)], ['left', part((x) => x < 0.5)], ['right', part((x) => x > 0.5)]].sort((a, b) => b[1] - a[1])[0]
  return join(middle >= 0.5 ? `${percent(middle, 0)} of what it leans on lies in the middle quarter of the picture.` : half[1] >= 0.65 ? `${percent(half[1], 0)} of what it leans on lies in the ${half[0]} half of the picture.` : 'What it leans on is spread over the picture.', idle ? `Shuffling ${idle === 1 ? 'one place' : `${big(idle)} of ${big(h * w)} places`} changes nothing.` : '')
}
/** dep: dependenceOf, name: the column, about: a class (then the numbers are probabilities, or with `share` how many rows get this answer) or null. */
export function dependence(dep, name, { target, options = null, share = false }, about = null, out = 0) {
  const m = dep.means[out], n = m.length
  if (n < 2) return `The column ${column(name)} never changes, so it can't change the answer.`
  let lo = 0, hi = 0
  for (let i = 1; i < n; i++) { if (m[i] < m[lo]) lo = i; if (m[i] > m[hi]) hi = i }
  const write = (v) => (about !== null ? percent(v, 0) : value(v, target)), what = about !== null ? `the ${share ? 'share' : 'probability'} of ${named(about)}` : `the answer`, at = (i) => (options ? named(options[Math.round(dep.at[i])]) : value(dep.at[i], name))
  const spread = m[hi] - m[lo], base = about !== null ? 1 : Math.max(Math.abs(m[hi]), Math.abs(m[lo]))
  if (spread < 0.02 * base) return `Whatever ${column(name)} is, ${what} stays about the same.`
  if (options) return `${cap(what)} is highest for ${at(hi)} (${write(m[hi])}) and lowest for ${at(lo)} (${write(m[lo])}).`
  let back = 0
  for (let i = 1; i < n; i++) back += Math.max(0, (m[i - 1] - m[i]) * (m[n - 1] >= m[0] ? 1 : -1))
  if (back <= 0.05 * spread) return `When ${column(name)} goes from ${at(0)} to ${at(n - 1)} and nothing else changes, ${what} ${m[n - 1] > m[0] ? 'rises' : 'falls'} from ${write(m[0])} to ${write(m[n - 1])} on average.`
  return `${cap(what)} is highest where ${column(name)} is ${at(hi)} (${write(m[hi])} on average) and lowest where it is ${at(lo)} (${write(m[lo])}).`
}
/** points: learningCurve. form: 'percent' or 'number'. up: more is better. target: the column with the answers, for its unit. noise: how much the last score moves by chance alone. */
export function learning(list, { form = 'percent', up = true, noise = 0, score = 'accuracy', target = '' } = {}) {
  const pts = list.filter((p) => ok(p.test)), write = (v) => (form === 'percent' ? percent(v) : value(v, target))
  if (pts.length < 2) return 'Two sizes at least are needed for a curve.'
  const a = pts[0], z = pts.at(-1), half = [...pts].reverse().find((p) => p.size <= z.size * 0.62) ?? pts.at(-2), gain = (z.test - half.test) * (up ? 1 : -1), gap = (z.train - z.test) * (up ? 1 : -1)
  const wide = Math.max(noise, half.testSd ?? 0), first = `With ${count(a.size)} the ${score} on new rows is ${write(a.test)}, with ${big(z.size)} it is ${write(z.test)}.`
  const more = gain > wide ? 'It was still getting better at the end, so more rows would probably help.' : 'The last rows brought no clear gain. More rows like these would hardly help; other columns or another model might.'
  return join(first, more, ok(gap) && gap > Math.max(3 * noise, form === 'percent' ? 0.05 : Math.abs(z.train) * 0.5) ? `On the rows it learned from it reaches ${write(z.train)}: it knows them better than it understands the rest.` : '')
}
/** The main curve over the training, and the same on held-out rows when the model measured it. */
const nil = (v, from) => v !== 0 && Math.abs(v) <= 1e-12 * Math.abs(from) // what is left is rounding
/** more: the number of rounds is a setting, so more of them can be had. */
export function curves({ steps, loss, held = null, settled, best, name = 'loss', more = true }) {
  const v = Array.from(loss).filter(ok)
  if (v.length < 2) return 'This training has one step, so there is no curve.'
  const fell = v.at(-1) < v[0], end = steps[settled] < steps.at(-1) * 0.8 && settled > 0, first = `${name.startsWith('minus ') ? cap(name) : `The ${name}`} ${v.at(-1) === v[0] ? `is ${num(v[0])} at both ends` : `${fell ? 'fell' : 'rose'} from ${num(v[0])} to ${nil(v.at(-1), v[0]) ? 'zero, as near as these numbers can show' : num(v.at(-1))}`}${end ? `, and hardly changes after step ${big(steps[settled])} of ${big(steps.at(-1))}` : ''}.`
  if (!held || best < 0) return join(first, more && !end && fell && v.length > 4 && v.at(-1) < v.at(-2) && v.at(-1) > 0.01 * v[0] ? 'It was still falling when the training ended: more steps may help.' : '')
  return join(first, steps[best] < steps.at(-1) * 0.9 ? `On held-out rows step ${big(steps[best])} was best. After it the model only got better on rows it already knew.` : 'On held-out rows it was best at the end, so it did not learn too long.')
}

/* ── Groups ── */

export const group = (id, { groups = null, thing = 'Group' } = {}) => groups?.[id] ?? `${thing} ${big(id + 1)}`
export function silhouette(s, names) {
  const list = s.groups.filter((g) => ok(g.mean))
  if (s.groups.length < 2 || !ok(s.mean)) return 'With one group there is no other one to be nearer to.'
  const best = [...list].sort((a, b) => b.mean - a.mean)[0], worst = [...list].sort((a, b) => a.mean - b.mean)[0], below = list.reduce((a, g) => a + g.values.filter((v) => v < 0).length, 0)
  const first = `${group(best.id, names)} hangs together best (${num(best.mean, 2)}), ${group(worst.id, names)} least (${num(worst.mean, 2)}).`
  return join(first, below ? `${cap(count(below))} ${verb(below, 'is', 'are')} nearer to another group than to ${verb(below, 'its', 'their')} own.` : 'Every row is nearest to its own group.')
}
export function sizes(s, names) {
  const g = [...s.groups].sort((a, b) => b.n - a.n)
  if (!g.length) return 'There are no groups.'
  if (g.length === 1) return `${group(g[0].id, names)} has ${count(g[0].n)}.`
  const even = g.at(-1).n >= g[0].n * 0.8
  return join(g.at(-1).n === g[0].n ? `Every group has ${count(g[0].n)}.` : even ? `The groups are about equally large, ${big(g.at(-1).n)} to ${big(g[0].n)} rows.` : `The largest is ${group(g[0].id, names)} with ${count(g[0].n)}, the smallest ${group(g.at(-1).id, names)} with ${count(g.at(-1).n)}.`, s.noise ? `${cap(count(s.noise))} ${verb(s.noise, 'belongs', 'belong')} to none.` : '')
}
/** ks: the numbers of groups, e: elbowOf, sil: the silhouette of each (or null). */
export function elbow(ks, e, sil = null) {
  const top = sil ? sil.reduce((b, v, i) => (ok(v) && (b < 0 || v > sil[b]) ? i : b), -1) : -1
  const bend = e.at > 0 && e.bend >= 0.25 ? `The curve bends at ${count(ks[e.at], 'group')}: beyond that, more groups bring little.` : 'The curve has no clear bend, so it does not say how many groups there are.'
  if (top < 0) return bend
  return join(bend, e.at > 0 && e.bend >= 0.25 && top === e.at ? 'The silhouette is highest there too.' : `The silhouette is highest at ${count(ks[top], 'group')} (${num(sil[top], 2)}).`)
}
export function groupTraits(m, { columns }, names, g = 0) {
  const d = columns.length, list = m.top[g].map((j) => ({ j, v: m.values[g * d + j] })).filter((t) => Math.abs(t.v) >= 0.5).slice(0, 2)
  const who = group(m.ids[g], names)
  if (!list.length) return `${who} is average in every column.`
  const word = (t) => `${Math.abs(t.v) >= 1 ? 'very ' : ''}${t.v > 0 ? 'high' : 'low'} ${column(columns[t.j])}`
  return `${who} stands out by ${listOf(list.map(word))}.`
}

/* ── The table before the training ── */

/** The columns as the visitor knows them: [{ name, kind }]. One of categories that became a yes or no column for each (`of`) counts once. */
export function ownColumns(columns) {
  const own = new Map()
  for (const [j, c] of (columns ?? []).entries()) { const name = String(c?.of ?? c?.name ?? c ?? `x${j + 1}`), key = c?.of ? `of ${name}` : j; if (!own.has(key)) own.set(key, { name, kind: c?.of || c?.kind === 'class' ? 'categories' : c?.unit === 'date' ? 'dates' : 'numbers' }) }
  return [...own.values()]
}
export function table(L) {
  const own = ownColumns(L.columns), t = L.target, kinds = ['numbers', 'categories', 'dates'].map((kind) => [kind, own.filter((c) => c.kind === kind).length]).filter(([, n]) => n)
  const what = `${count(own.length, 'column')}${kinds.length === 1 ? ` of ${kinds[0][0]}` : `, ${listOf(kinds.map(([kind, n]) => `${big(n)} of ${kind}`))}`}`
  const gone = L.columns.reduce((a, c) => a + c.missing, 0)
  return join(`${count(L.n)} and ${what}.`, t ? (t.kind === 'class' ? `The answer is ${column(t.name)}, one of ${count(L.balance.k, 'class', 'classes')}.` : `The answer is ${column(t.name)}, a number${ok(t.min) ? ` from ${num(t.min)} to ${value(t.max, t.name)}` : ''}.`) : 'There is no answer to predict, only rows to compare.', gone ? `${cap(count(gone, 'value is', 'values are'))} missing.` : 'Nothing is missing.')
}
export function balance(L) {
  const b = L.balance, c = L.target.classes, list = [...b.counts].map((n, i) => ({ n, i })).filter((e) => e.n).sort((x, y) => y.n - x.n)
  if (list.length < 2) return list.length ? `All rows are ${named(c[list[0].i])}. There is nothing to tell apart.` : 'No row has a class.'
  const even = b.least >= b.most * 0.8
  return join(list.length === 2 && !even ? `${percent(b.share, 0)} of the rows are ${named(c[list[0].i])}, ${percent(b.least / L.n, 0)} ${named(c[list[1].i])}.` : even ? `The ${list.length === 2 ? 'two classes have' : `${big(list.length)} classes have`} about equally many rows.` : `Most common is ${named(c[list[0].i])} with ${percent(b.share, 0)} of the rows, rarest ${named(c[list.at(-1).i])} with ${percent(b.least / L.n, 0)}.`, `Always answering ${named(c[list[0].i])} would be right in ${percent(b.share, 0)} of the rows. A model has to beat that.`)
}
/** One category of a column, as 1 and 0. */
export const yesNo = (c) => !!c.of && [c.min, c.max].every((v) => v === 0 || v === 1)
export function spread(c) {
  if (!c.n) return 'This column is empty.'
  if (c.kind === 'class') { const top = [...c.counts].reduce((b, v, i, a) => (v > a[b] ? i : b), 0); return c.constant ? `Always ${named(c.classes?.[top])}.` : `${count(c.distinct, 'class', 'classes')}. Most common is ${named(c.classes?.[top])}, ${percent(c.counts[top] / c.n, 0)}.` }
  if (yesNo(c)) return c.constant ? `Always ${c.min ? 'yes' : 'no'}.` : `Yes in ${percent(c.mean, 0)} of the rows, no in the others.`
  if (c.constant) return `Always ${value(c.min, c.name)}.`
  if (c.q1 === c.q3) return `From ${num(c.min)} to ${value(c.max, c.name)}. At least half of the values are ${num(c.q1)}.`
  return `From ${num(c.min)} to ${value(c.max, c.name)}. Half of the values lie between ${num(c.q1)} and ${num(c.q3)}.`
}
export function bonds(L) {
  const { shown, values, signed } = L.bonds, s = shown.length
  if (s < 2) return 'With one column there is nothing to compare.'
  let best = null
  for (let a = 0; a < s; a++) for (let b = a + 1; b < s; b++) { const v = values[a * s + b]; if (ok(v) && (!best || Math.abs(v) > Math.abs(best.v))) best = { a: shown[a], b: shown[b], v, sign: signed[a * s + b] } }
  if (!best) return ownColumns(L.columns).length < 2 ? 'With one column there is nothing to compare.' : 'None of these columns can be compared: they never change.'
  const A = column(L.columns[best.a].name), B = column(L.columns[best.b].name), a = Math.abs(best.v), size = num(a, a > 0.99 ? 4 : 2)
  if (a < 0.05) return 'Between the columns there is no link to be seen.'
  if (a < 0.2) return `No two columns have much to do with each other. The closest are ${A} and ${B} (${size}).`
  const how = best.sign ? (best.v > 0 ? 'rise together' : 'move against each other') : 'go together'
  return `The columns ${A} and ${B} ${how} ${a > 0.99995 ? 'exactly' : a >= 0.9 ? 'almost exactly' : a >= 0.6 ? 'clearly' : 'a little'} (${best.sign && best.v < 0 ? '−' : ''}${size}).${a < 0.9 && s > 2 ? ' That is the strongest pair.' : ''}`
}
export function toAnswer(L) {
  const list = L.toTarget.filter((t) => ok(t.value)).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)), t = column(L.target?.name)
  if (!list.length) return 'No column can be compared with the answer.'
  const top = list[0], v = Math.abs(top.value)
  return v < 0.15 ? (L.d === 1 ? `The column ${column(L.columns[top.j].name)} says hardly anything about ${t}.` : `No column alone says much about ${t}. Together they still may.`) : L.d === 1 ? `The column ${column(L.columns[top.j].name)} goes together with ${t} ${v >= 0.9 ? 'almost exactly' : v >= 0.6 ? 'clearly' : 'a little'} (${num(v, 2)} on a scale up to 1).` : `Of all columns ${column(L.columns[top.j].name)} says most about ${t} (${num(v, 2)} on a scale up to 1).`
}

/**
 * Worth knowing before the training, the most important first: [{ id, weight: 'stop' | 'care' | 'hint', title, advice, columns: [j], act: 'drop' | 'scale' | null }].
 * Nothing found: an empty list.
 */
export function notes(L) {
  const out = [], col = (j) => column(L.columns[j].name), add = (id, weight, columns, title, advice, act = null) => out.push({ id, weight, title, advice, columns, act })
  const c = L.columns, t = L.target, many = (list, one, more) => (list.length === 1 ? one(list[0]) : more(listOf(list.map((x) => col(x.j ?? x)))))

  if (t?.constant) add('one-answer', 'stop', [], `Every row has the same answer${t.kind === 'class' ? '' : `, ${value(t.min, t.name)}`}.`, 'There is nothing to learn. Choose another column as the answer, or add rows with other answers.')
  for (const l of L.leaks) add(`leak-${l.j}`, 'stop', [l.j], `${col(l.j)} alone ${t.kind === 'class' ? `gives the right answer for ${percent(l.alone)} of the rows` : `says nearly exactly what ${column(t.name)} will be`}.`, `Would you know it before you know ${column(t.name)}? If not, leave it out: the model would look perfect here and fail later.`, 'drop')
  const empty = c.filter((x) => !x.n)
  if (empty.length) add('empty', 'stop', empty.map((x) => x.j), many(empty, (x) => `${col(x.j)} has no values at all.`, (l) => `${big(empty.length)} columns have no values at all: ${l}.`), empty.length === 1 ? 'Leave it out.' : 'Leave them out.', 'drop')
  const still = c.filter((x) => x.n && x.constant)
  if (still.length) add('constant', 'care', still.map((x) => x.j), many(still, (x) => `${col(x.j)} has the same value in every row.`, (l) => `${big(still.length)} columns never change: ${l}.`), still.length === 1 ? 'No model can learn from it. Leave it out.' : 'No model can learn from them. Leave them out.', 'drop')
  const id = c.filter((x) => x.rowNumber && !(L.d === 1))
  if (id.length) add('row-number', 'care', id.map((x) => x.j), many(id, (x) => `${col(x.j)} counts the rows.`, (l) => `${l} count the rows.`), 'A model can learn the order of your file from it, and that says nothing about new rows. Leave it out, unless it is a time.', 'drop')
  const twins = L.same.filter((p) => !c[p.a].constant)
  if (twins.length) add('same', 'care', [...new Set(twins.map((p) => p.b))], twins.length === 1 ? `${col(twins[0].a)} and ${col(twins[0].b)} say exactly the same.` : `${big(twins.length)} pairs of columns say exactly the same, for example ${col(twins[0].a)} and ${col(twins[0].b)}.`, 'One of them is enough.', 'drop')
  if (L.n < 50 || (t && L.n < 5 * L.d)) add('few-rows', 'care', [], L.n < 50 ? `There ${verb(L.n, 'is', 'are')} only ${count(L.n)}.` : `There are ${big(L.n)} rows for ${big(L.d)} columns${ownColumns(L.columns).length < L.d ? ', each category counted as one' : ''}.`, L.n < 50 ? 'A few rows more or less will change the result. Look at the range of a score, not only at the score.' : 'A model can find patterns in so many columns that are only chance. Take fewer columns, or a model with a penalty.')
  if (L.balance && !t.constant) {
    const b = L.balance, names = t.classes, top = [...b.counts].indexOf(b.most), rare = [...b.counts].map((n, i) => ({ n, i })).filter((e) => e.n > 0 && e.n < 10)
    if (b.share >= 0.8) add('balance', 'care', [], `${percent(b.share, 0)} of the rows are ${named(names[top])}.`, `A model that always says ${named(names[top])} is already right that often. Judge it by how many of the others it finds.`)
    if (rare.length) add('rare', 'care', [], rare.length === 1 ? `Only ${count(rare[0].n, 'row is', 'rows are')} ${named(names[rare[0].i])}.` : `${big(rare.length)} classes have fewer than 10 rows each.`, 'That is too few to learn from and to test on. Add rows, or join small classes into one.')
    if (b.empty) add('no-rows', 'hint', [], `${count(b.empty, 'class has', 'classes have')} no rows.`, 'The model can never answer with a class it has not seen.')
  }
  const holes = c.filter((x) => x.n && x.missing).sort((a, b) => b.missing - a.missing), filled = c.filter((x) => x.filled).sort((a, b) => b.filled - a.filled)
  if (holes.length) add('missing', 'care', holes.map((x) => x.j), many(holes, (x) => `${col(x.j)} has no value in ${count(x.missing)} of ${big(L.n)}.`, (l) => `${big(holes.length)} columns have gaps: ${l}.`), 'Most models need a number everywhere. Fill the gaps with the middle value, or leave out the rows or the column.')
  if (filled.length) add('filled', 'hint', filled.map((x) => x.j), many(filled, (x) => `${col(x.j)} had ${count(x.filled, 'gap', 'gaps')} that ${verb(x.filled, 'was', 'were')} filled.`, (l) => `Gaps were filled in ${big(filled.length)} columns: ${l}.`), 'The filled values are guesses. Where there are many, trust that column less.')
  if (L.repeated && L.d >= 3) add('repeated', 'hint', [], L.repeated === 1 ? 'One row is an exact copy of another one.' : `${big(L.repeated)} rows are exact copies of others.`, 'A copy among the held-out rows makes the score look a little too good.')
  const s = L.scales, sets = (j) => c.filter((x) => x.of === c[j].of).length, wide = (j) => (c[j].of ? `The yes or no ${sets(j) > 1 ? 'columns' : 'column'} of ${column(c[j].of)}` : col(j))
  if (s && s.times >= 20) add('scales', 'hint', [s.small, s.large], `${wide(s.large)} ${c[s.large].of && sets(s.large) > 1 ? 'are' : 'is'} spread ${s.times >= 1e4 ? 'many thousand' : `about ${big(Number(s.times.toPrecision(1)))}`} times as wide as ${wide(s.small).replace(/^The/, 'the')}.`, 'Models that measure distances or go downhill need columns of similar size. Scale them. Trees do not mind.', 'scale')
  const tail = c.filter((x) => x.kind === 'number' && !x.constant && x.far > 0 && Math.abs(x.skew) < 2 && !x.rowNumber)
  if (tail.length) add('far', 'hint', tail.map((x) => x.j), many(tail, (x) => `${col(x.j)} has ${count(x.far, 'value', 'values')} far away from all others.`, (l) => `${big(tail.length)} columns have values far away from all others: ${l}.`), 'Check that they are no typing mistakes. Straight-line models let such rows pull them away.')
  const skew = c.filter((x) => x.kind === 'number' && !x.constant && Math.abs(x.skew) >= 2 && x.distinct > 10).sort((a, b) => Math.abs(b.skew) - Math.abs(a.skew))
  if (skew.length) add('skew', 'hint', skew.map((x) => x.j), many(skew, (x) => `Most values of ${col(x.j)} are ${x.skew > 0 ? 'small, and a few are very large' : 'large, and a few are very small'}.`, (l) => `${big(skew.length)} columns have a long tail: ${l}.`), skew.every((x) => x.min > 0) ? `The logarithm of ${skew.length === 1 ? 'it' : 'them'} often works better.` : 'A model that compares sizes may be led by these few rows.')
  const close = L.strong.filter((p) => Math.abs(p.value) >= 0.95)
  if (close.length) add('close', 'hint', [...new Set(close.flatMap((p) => [p.a, p.b]))], close.length === 1 ? `${col(close[0].a)} and ${col(close[0].b)} say almost the same.` : `${big(close.length)} pairs of columns say almost the same, for example ${col(close[0].a)} and ${col(close[0].b)}.`, 'The weights of a linear model can\'t be read then. Trees and networks cope with it.')
  const order = { stop: 0, care: 1, hint: 2 }
  return out.sort((a, b) => order[a.weight] - order[b.weight])
}
export const noNotes = 'Nothing stands out. These data are ready for a training.'

/* ── Runs side by side ── */

const LUCK = 'A difference this small can be luck. Choose the simpler or quicker one.', SURE = 'The difference is larger than chance explains.', OTHER = 'They were not measured on the same rows; the same seed makes the comparison fairer.'
/** Several runs beside each other: the best one, and how much that means. C: compareRuns (runs.js). */
export function runsHead({ kind, alike, best, next, twice, duel: d, same, score }) {
  if (!alike) return { head: 'These runs can\'t be ranked.', note: 'They learned from different tables or answer different questions. Below is what each one says for itself.' }
  if (!best) return { head: 'None of these runs has a score to compare.', note: 'Hold back some rows when you train, then the runs can be measured on them.' }
  const name = (e) => `“${e.run.name}”`, how = (e) => (kind === 'class' ? `${e.text} right` : score.id === 'mae' ? `off by ${e.text} on average` : `${score.label} ${e.text}`)
  if (!next) return { head: `Only ${name(best)} has a score to compare: ${how(best)}.`, note: 'The others were not measured on held-out rows.' }
  const luck = !d ? (kind === 'groups' ? 'The silhouette says how clearly the groups are apart, not whether they are the right ones.' : 'Whether that is more than luck can\'t be told from the scores alone.') : d.sure ? SURE : LUCK
  if (twice) return { head: `${name(best)} and ${name(next)} are the same training twice: ${how(best)}.`, note: 'The same model with the same settings and the same seed gives the same result. Change a setting to see a difference.' }
  if (best.value === next.value) return { head: `${name(best)} and ${name(next)} are equally good: ${how(best)}.`, note: join(d && 'onlyA' in d ? alone(d, best, next) : '', 'Choose the simpler or quicker one.', same === false ? OTHER : '') }
  const then = kind === 'class' ? `${name(next)} gets ${next.text} right.` : score.id === 'mae' ? `${name(next)} is off by ${next.text}.` : `${name(next)} has ${next.text}.`
  return { head: `${name(best)} is best: ${how(best)}.`, note: join(then, d && 'onlyA' in d ? alone(d, best, next) : '', luck, same === false ? OTHER : '') }
}
const alone = (d, a, b) => (d.onlyA + d.onlyB ? `Of the same ${count(d.n)}, ${big(d.onlyA)} ${verb(d.onlyA, 'is', 'are')} right only with “${a.run.name}” and ${big(d.onlyB)} only with “${b.run.name}”.` : d.a === d.n ? 'Both are right on every row.' : 'They are right and wrong on the same rows.')
/** One run against the best, in a few words. d: duel or twoShares (best, this one). */
export function behind({ beside, value: v }, best, { kind, score }, target) {
  const d = beside?.d, luck = d ? (d.sure ? ', more than luck' : ', can be luck') : ''
  if (v === best.value) return 'equally good'
  if (d && 'onlyA' in d && !beside.part) return `${big(d.a - d.b)} fewer right${luck}`
  if (kind === 'class') return `${points(best.value - v)} lower${luck}`
  return score.id === 'mae' ? `${value(v - best.value, target)} more${luck}` : ''
}
/** The curves of several runs. raw: their losses are counted the same way. */
export function curvesOfRuns({ raw, lines }) {
  if (!raw) return 'Different models count their loss in different ways. So each curve goes from its first value, 1, to its lowest, 0. It shows how quickly each one learned, not how good it is.'
  const low = lines.map((l) => { const v = Math.min(...l.y); return { label: l.label, v: nil(v, l.y[0]) ? 0 : v } }).sort((a, b) => a.v - b.v)
  return low[0].v === low[1].v ? `The lowest loss is the same for “${low[0].label}” and “${low[1].label}”: ${num(low[0].v)}.` : `“${low[0].label}” comes to the lowest loss on the rows it learned from, ${num(low[0].v)}. That alone does not make it better on new rows.`
}
export const noCurve = (names) => (names.length ? `${listOf(names.map((n) => `“${n}”`), 6)} ${verb(names.length, 'works its answer out at once, so it has', 'work their answers out at once, so they have')} no curve.` : '')
/** 0.4 s, 12 s, 3 min 20 s */
export const time = (ms) => (!ok(ms) ? '–' : ms < 1000 ? `${num(Math.max(1, Math.round(ms)) / 1000, 2)} s` : ms < 59500 ? `${num(ms / 1000, 2)} s` : `${Math.floor(Math.round(ms / 1000) / 60)} min ${Math.round(ms / 1000) % 60} s`)

/* ── Models without an answer: fewer columns, unusual rows ── */

export const FAR = 'How far apart two groups lie, and how wide they are, means little here. What counts is who lies near whom.'
const nearby = (t) => (t >= 0.95 ? 'Rows that lie near each other on the map are near each other in the table too.' : t >= 0.85 ? 'Most rows that lie near each other on the map are near each other in the table too.' : t >= 0.7 ? 'Many rows lie beside others on the map that they are not near in the table.' : 'The map says little: rows that lie near each other are often far apart in the table.')
const noLess = (k, d, what, old = 'old ones') => (k >= d ? `There are ${k > d ? 'more' : 'as many'} ${what} ${k > d ? 'than' : 'as'} ${old}, so this is no reduction.` : '')
const gone = (lost, k) => `${lost < 0.001 ? 'Less than 0.1% is' : `The other ${percent(lost)} ${percent(lost) === '1%' ? 'is' : 'are'}`} lost when only ${k === 1 ? 'this one is' : 'these are'} kept.`
/** Why a forest marks so many rows, or none. */
function whyMarked(marked, n, { auto, share }) {
  if (auto) return `${marked === 0 ? 'No score lies' : marked === 1 ? 'Its score lies' : 'Their scores lie'} above 0.5, the score of a row that takes as many cuts as expected.`
  if (!ok(share)) return ''
  const told = `The limit was set to mark ${percent(share)} of the rows`
  return marked === 0 ? `${told}, ${share * n < 1 ? 'and that is less than one row here' : 'but the highest scores are all the same, so no line parts them'}.` : `${told}, so the number alone says nothing. What counts is which ${marked === 1 ? 'row it is' : 'rows they are'}.`
}
/**
 * What such a model did, in one sentence and a second one, or null when its scores don't say it. d: the columns it got, of: the columns as the visitor knows them,
 * photo: they are the points of a picture, n: the rows it was measured on, held: it has not seen them, marked: how many of them the isolation forest marks,
 * names: data.columns, to say why d is more than of. Shares come as the run has them; clean() takes the rounding off.
 */
export function headOpen({ slug, asked, way, params = {}, scores: s = {}, d, of = d, photo = false, n = 0, held = false, marked = null, names = null }) {
  const old = photo ? 'the pictures' : of === 1 ? 'the column' : `the ${big(of)} columns`, k = params.k && Math.min(params.k, slug === 'kernel-pca' ? Infinity : d), keep = k === 1 ? 'keeps' : 'keep', kept = clean(s.kept)
  const less = (what) => join(noLess(k, d, what, d > of ? 'the model was given' : 'old ones'), k > of && asNames(names)) // a column of names is several for the model
  if (slug === 'isolation-forest' && marked !== null && n) return { head: headStrays(marked, n), note: whyMarked(marked, n, params) }
  if (slug === 'pca' && k && ok(s.kept)) return { head: `${count(k, 'new column')} ${keep} ${percent(kept)} of the differences in ${old}.`, note: join(kept < 1 ? gone(1 - kept, k) : 'Nothing is lost.', less('new columns')) }
  if (slug === 'kernel-pca' && k && ok(s.kept)) return { head: `${count(k, 'new column')} ${keep} ${percent(kept)} of the differences that the kernel sees.`, note: join(params.kernel === 'line' ? '' : 'The kernel sees bent shapes as well, so this share can’t be compared with that of a plain PCA.', less('new columns')) }
  if (slug === 'independent-components' && k && ok(s.kept)) return { head: `${count(k, 'signal')} ${keep} ${percent(kept)} of the differences in ${old}.`, note: join('Signals have no order, and each could as well stand upside down. What counts is which columns it is in.', less('signals')) }
  if (slug === 'autoencoder' && ok(s.kept)) {
    const through = way === 'sparse' ? `Through ${big(params.units)} units, most of them silent,` : params.middle ? `From ${count(Math.max(1, Math.min(params.middle, d - 1)), 'number')} for each row` : 'From the numbers in its middle'
    return { head: kept > 0 ? `${through} it rebuilds ${percent(kept)} of the differences in ${old}.` : 'Its copies of the rows are no better than the mean of all rows.', note: join(asked === 'anomaly' ? 'A row that it rebuilds badly is unlike the others.' : '', held && n ? `Measured on ${count(n)} it has not seen.` : '') }
  }
  if ((slug === 't-sne' || slug === 'umap') && ok(s.trust)) return { head: nearby(s.trust), note: FAR }
  if (slug === 'self-organising-map' && ok(s.trust)) return { head: nearby(s.trust), note: params.across && params.up ? `The map has ${big(params.across)} × ${big(params.up)} places, and each row goes to the one it is most like.` : '' }
  return null
}

/** What to know before such a picture is read. places: placesOf of fewer.js. */
export const aboutMap = ({ k, n, of }, slug) => join(slug === 't-sne' || slug === 'umap' ? FAR : '', slug === 'self-organising-map' ? 'Rows that went to the same place of the map are spread around it, so that each can be seen.' : '', k > 2 ? `The first two of ${big(k)} new columns.` : k === 1 ? 'There is one new column. How high a dot lies means nothing, it only keeps the dots apart.' : '', sample(n, of))
/** The class whose rows lie most among others, and the one they lie among, as the sentence names them: two numbers, or none. a: alike() of fewer.js. */
export function mostMixed(a) {
  const list = (a.each ?? []).filter((e) => ok(e.reach)).sort((p, q) => p.reach - q.reach), low = list[0]
  if (!low || low.reach >= 0.95 || low.with < 0 || (a.each.length === 2 && list.at(-1).reach - low.reach < 0.1)) return [] // of two that are mixed alike none is the one
  return [low.c, low.with]
}
/** The picture of the rows in two new columns, coloured by one column. a: alike() of fewer.js, hue: { name, classes }, K: neighbours that were asked. */
export function onMap(a, { name, classes }, K = 10) {
  const what = column(name)
  if (!classes) {
    if (!ok(a.told)) return `${what} is the same in every row, so there is nothing to see.`
    const times = 1 / Math.sqrt(Math.max(1e-12, 1 - a.told)), tell = `A guess from the ${big(K)} nearest rows in the picture is ${times < 1.0005 ? 'no better than' : times < 1.05 ? 'hardly better than' : `${times > 100 ? 'over 100' : num(times, 2)} times as close as`} the mean of all rows.`
    return a.told >= 0.8 ? `${what} changes step by step across the picture. ${tell}` : a.told >= 0.35 ? `${what} can be seen in the picture, but not sharply. ${tell}` : `${what} can hardly be seen in the picture. ${tell}`
  }
  if (a.each.length < 2) return 'All rows here are of one class.'
  // judged class by class: where one of them has nearly all rows, the rows say little about the others
  const each = a.each.filter((e) => ok(e.over)), mean = each.reduce((s, e) => s + e.over, 0) / each.length, seen = each.filter((e) => e.over >= 0.5).length
  if (!each.length) return `No two rows have the same ${what}, so there is nothing to compare.`
  const first = mean >= 0.9 && seen === each.length ? `Rows with the same ${what} lie together.` : mean >= 0.5 && seen * 3 >= each.length * 2 ? `Rows with the same ${what} mostly lie together.` : mean >= 0.15 || seen ? `Rows with the same ${what} lie together only in part.` : `${what} can hardly be seen in the picture.`
  const many = (share) => { const text = num(share * K, 2); return text === '0' ? 'none is' : text === String(K) ? `all ${be(text)}` : be(text) }, [low, other] = mostMixed(a), m = a.each.find((e) => e.c === low)
  const near = `Of the ${big(K)} nearest rows, ${many(a.share)} of the same class; by chance it would be ${num(a.chance * K, 2)}.`, own = m && many(m.share)
  return join(first, near, m ? `Most mixed is ${named(classes[low])}, with ${named(classes[other])}${m.over < 0.5 && m.n > K ? `: ${own.startsWith('none') ? '' : 'only '}${own} of its own` : ''}.` : '')
}
/** Columns of names, which the model gets as one yes or no for each name. list: data.columns. */
export function asNames(list) {
  const many = new Map()
  for (const c of list ?? []) if (c?.of) many.set(c.of, (many.get(c.of) ?? 0) + 1)
  const own = [...many].filter(([, n]) => n > 1)
  if (!own.length) return ''
  const first = own.length > 3 ? 'Each column of names counts once for each name' : `${listOf(own.map(([name, n], i) => `${column(name)} ${i ? 'as' : 'counts as'} ${big(n)}${i ? '' : ' columns'}`))}, one for each name`
  return `${first}, which makes ${big(list.length)} in all.`
}
/** What the new columns keep. values: the shares, the greatest first, k: how many the model keeps, all: how many there can be, need: needed() for 90 %, 0 if not reached. */
export function keeps({ values, k, all, need }) {
  const sum = (m) => percent(clean(values.slice(0, m).reduce((a, v) => a + v, 0))), first = k === 1 ? `Component 1 keeps ${sum(1)} of the differences.` : `Component 1 keeps ${sum(1)} of the differences, the first ${big(k)} together ${sum(k)}.`
  return join(first, need === 1 ? 'For 90% one is enough.' : need > 1 ? `For 90% it takes ${need === all ? (all === 2 ? 'both' : `all ${big(all)}`) : `${big(need)}${ok(all) ? ` of ${big(all)}` : ''}`}.` : values.length > k ? `Even ${big(values.length)} hold only ${sum(values.length)}, so 90% takes more than that.` : `So 90% takes more than ${k === 1 ? 'this one' : 'these'}.`)
}
/** A tie as the table writes it: always two decimals, and no 0 with a sign. */
export const tie = (v) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2).replace('-', '−'))
/** Which old columns go with each new one: every strong tie, in both directions, by the same measure. T: tiesOf, names: of the new columns. */
export function ties({ r, d, k }, columns, names, most = 3) {
  return Array.from({ length: Math.min(k, most) }, (_, c) => {
    const all = Array.from({ length: d }, (__, j) => ({ j, v: r[j * k + c] })).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)), from = (least) => all.filter((t) => Math.round(Math.abs(t.v) * 100) >= least), strong = from(50), list = strong.length ? strong : from(30)
    if (!list.length) return `${names[c]} follows no single column.`
    const side = (up) => listOf(list.filter((t) => t.v > 0 === up).map((t) => column(columns[t.j]))), up = side(true), down = side(false), little = strong.length ? '' : ' a little'
    return `${names[c]} ${up && `rises${little} with ${up}`}${up && down && `${list.length > 2 ? ',' : ''} and `}${down && `falls${little} with ${down}`}.`
  }).join(' ')
}
/** T: trustOf of fewer.js. */
export const stays = ({ near, K, chance }) => `Of the ${big(K)} nearest rows in the table, ${be(num(near * K, 2))} also among the ${big(K)} nearest on the map. By chance it would be ${num(chance[K - 1] * K, 2)}.`
export const trusted = ({ trust, looked, n }, of) => join(`The trustworthiness is ${num(trust)}. It falls when rows lie side by side on the map that are far apart in the table: 1 is best, about 0.5 is chance.`, n < of ? `Worked out on ${big(n)} of ${big(of)} rows, picked by chance.` : looked < n ? `Looked at from ${big(looked)} of the ${big(n)} rows.` : '')
/** What the copies lose, column by column. list: [{ name, share }], the worst first. */
export function copies(list) {
  if (!list.length) return 'No column has differences that could be lost.'
  const worst = list[0], best = list.at(-1), all = (c) => c.share >= 0.995, how = (c) => (all(c) ? 'the copy is no better than its mean' : `${clean(c.share) ? lostShare(c.share) : 'none'} of its differences are lost`)
  if (!clean(worst.share)) return 'The copies are exact: nothing is lost in any column.'
  if (list.length === 1) return `In ${column(worst.name)} ${how(worst)}.`
  if (all(best)) return 'In no column is the copy better than the mean of the column.'
  if (worst.share - best.share < 0.02) { const p = lostShare(worst.share); return `All columns are rebuilt about equally well: of each, ${p.startsWith('under') ? '' : 'about '}${p} of the differences are lost.` }
  return `Worst rebuilt is ${column(worst.name)}: ${how(worst)}. Best is ${column(best.name)}: ${how(best)}.`
}
/** How much of a column is lost. A copy that is worse than the mean has lost everything, not more than that. */
export const lostShare = (v) => percent(Math.min(1, clean(v)), 0)
export const copiesOfPictures = (row, col, share) => `Most is lost at row ${big(row + 1)}, column ${big(col + 1)}. The ten worst points make up ${percent(share, 0)} of all that is lost.`
/** The most unusual rows. list: strangest(), all: standing() of fewer.js, rare: { name, hits } when one class is known to be the unusual one. */
export function strangers(list, { mid, same, upTo, n }, { way, rare = null }, rowName) {
  const score = list[0].score, top = num(score), copies = way === 'copies', a = copies ? 'an error' : 'a score', m = list.length, names = list.slice(0, same).map((e) => rowName(e.i))
  if (same === n) return `Every row has the same ${copies ? 'error' : 'score'}, ${top}, so none is more unusual than the others.`
  const first = same === 1 ? `${cap(names[0])} is ${copies ? 'rebuilt worst' : 'the most unusual'}, with ${a} of ${top}.` : `${same > 3 || names.length < same ? `${big(same)} rows` : cap(listOf(names))} are ${copies ? 'rebuilt worst' : 'the most unusual'}, ${same === 2 ? 'both' : 'each'} with ${a} of ${top}.`
  const rest = mid === score ? 'That is half of all rows or more.' : num(mid) === top ? 'Half of all rows have nearly as much.' : `${upTo < 0.6 ? 'Half' : percent(upTo, 0)} of all rows have ${num(mid)} or less.`
  return join(first, rest, rare ? `${rare.hits === m ? `${cap(every(m))} in this list` : rare.hits === 0 ? `None of the ${big(m)} rows in this list` : `Of the ${big(m)} rows in this list ${big(rare.hits)}`} ${verb(Math.max(1, rare.hits), 'is', 'are')} ${named(rare.name)}.` : '')
}
/** What a row's copy misses. list: the columns, the worst first, with the value v, its copy and s: how the values of the column are spread. */
export function missed(list) {
  const far = (c) => (c.s?.sd > 0 ? Math.abs(c.v - c.copy) / c.s.sd : c.pull), c = list[0]
  if (!c || list.every((e) => far(e) < 0.1)) return 'Its copy is close in every column.'
  return `Its copy misses ${column(c.name)} most${c.s?.options || !ok(c.copy) || value(c.copy, c.name) === value(c.v, c.name) ? '' : `: it says ${value(c.copy, c.name)} instead of ${value(c.v, c.name)}`}.`
}
/** The line between unusual and not, for somebody who hears it: its place on the slider says nothing, the score does. cut: as it is written beside the slider. */
export const cutInWords = (cut, marked, n, copies = false) => `${copies ? 'error' : 'score'} ${cut}, ${marked === 0 ? 'no row' : big(marked)} of ${big(n)} ${marked === 0 ? '' : `${verb(n, 'row', 'rows')} `}marked`
/** What stands out at a limit. a: above() of fewer.js, name: the class that is known to be unusual, or null. */
export function atLimit(a, n, name = null) {
  const first = headStrays(a.marked, n), all = a.tp + a.fn
  if (!name || !all || !a.marked) return first
  const who = named(name), them = all === 1 ? `the one that is ${who}` : `the ${big(all)} that are ${who}`
  if (a.marked === 1) return `${first} It is ${a.tp ? '' : 'not '}${all === 1 ? '' : 'one of '}${them}.`
  if (!a.tp) return `${first} ${all === 1 ? `${cap(them)} is not` : `${all === 2 ? `Neither of ${them}` : `None of ${them}`} is`} among them.`
  const found = a.tp < all ? `${big(a.tp)} of ${them} ${verb(a.tp, 'is', 'are')}` : all === 1 ? `${cap(them)} is` : `${all === 2 ? 'Both' : `All ${big(all)}`} that are ${who} are`
  return `${first} ${found} among them, and ${a.fp ? `${big(a.fp)} ${verb(a.fp, 'other', 'others')}` : 'no others'}.`
}
/** Under the drawing of the scores: whose bars stand up and whose hang down; "above" is said of the limit already. yes: how many rows are of the class, no: how many are not. */
export const bothSides = (yes, no, name) => `The upper ${yes === 1 ? 'bar is the one row' : `bars are the ${big(yes)} rows`} that ${verb(yes, 'is', 'are')} ${named(name)}, the lower ${no === 1 ? 'one the other row' : `ones the ${big(no)} others`}. The height of a bar is its share of the rows on its own side.`
/** A forest of random cuts learns nothing: each tree only steadies the scores. loss: by how much the last tree moved them. */
export function settling({ steps, loss }) {
  const on = Array.from(steps, (s, i) => [s, loss[i]]).filter((e) => ok(e[1]) && e[1] > 0)
  if (on.length < 2) return 'With so few trees the scores still hang on chance.'
  const [t, a] = on[0], [T, b] = on.at(-1)
  return `Tree ${big(t)} moved the scores by ${num(a, 2)} on average, tree ${big(T)} ${b < a ? 'only ' : ''}by ${num(b, 2)}. ${b < 0.002 ? 'They have settled: more trees would change next to nothing.' : 'They still move a little: more trees would make them steadier.'}`
}

/* ── One row ── */

/** list: the columns of a row, the most telling first, each with `pull`: above 0 where it looks more like the class it was taken for. */
export function looksLike(list, w, { classes }) {
  const more = list.filter((c) => c.pull > 0.05), other = named(classes[w.said])
  if (!more.length) return `In no single column does it look more like ${other} than like ${named(classes[w.real])}.`
  return `${list.length === 1 ? 'It looks' : more.length === list.length ? `In every column it looks` : `In ${big(more.length)} of ${big(list.length)} columns it looks`} more like ${other} than like ${named(classes[w.real])}${list.length > 1 ? `, above all in ${column(more[0].name)}` : ''}.`
}
/** list: the same for a model that answers with a number; `pull`: how many deviations a value is away from the mean of its column. */
export function unusual(list) {
  const odd = list.filter((c) => !c.s?.options && c.pull >= 2)
  if (!odd.length) return 'No value of this row is unusual by itself.'
  const parts = odd.slice(0, 2).map((c, i) => `${column(c.name)}, ${num(c.pull, 2)} times${i ? '' : ' the usual distance from the mean'}`)
  if (odd.length > 2) parts.push(count(odd.length - 2, 'more column', 'more columns'))
  return `Unusual here: ${parts.length < 2 ? parts[0] : `${parts.slice(0, -1).join(', ')}, and ${parts.at(-1)}`}.`
}
/** Groups against known classes. c: { ids, counts: [rows of a class in each group, last: in none], sum }. */
export function knownClasses(c, names, rand) {
  const list = names.map((name, r) => { const own = Array.from(c.counts[r]).slice(0, c.ids.length), g = own.indexOf(Math.max(...own)); return { name, g, n: own[g] ?? 0, of: c.sum[r] } }).filter((e) => e.of)
  if (!list.length || !c.ids.length) return 'There is nothing to compare.'
  const own = new Set(list.map((e) => e.g)).size === list.length, low = [...list].sort((a, b) => a.n / a.of - b.n / b.of)[0]
  const first = ok(rand) ? (rand >= 0.9 ? 'The groups are nearly the same as the classes.' : rand >= 0.5 ? 'The groups follow the classes, with some rows elsewhere.' : rand >= 0.1 ? 'The groups have something to do with the classes, but not much.' : 'The groups have next to nothing to do with the classes.') : ''
  return join(first, own ? (low.n === low.of ? 'Every class lies in one group of its own.' : `Least together is ${named(low.name)}: ${big(low.n)} of ${count(low.of)} ${low.n === 1 ? 'lies' : 'lie'} in ${group(c.ids[low.g])}.`) : 'Some classes share a group.')
}
