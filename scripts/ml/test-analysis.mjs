// Tests of the analysis: node scripts/ml/test-analysis.mjs [part of a name]
// 1. numbers (src/ml/core/analysis.js) against scikit-learn, scipy and numpy: ref/analysis.json, made by ref/analysis.py
// 2. the look at a table: what is odd about it has to be found, and nothing else
// 3. sentences (src/ml/ui/analysis/say.js): right words at every edge
// 4. what a run is judged by (src/ml/ui/analysis/facts.js), for a real run of every model
// 5. runs beside each other (src/ml/ui/analysis/runs.js)
// 6. the printed report: texts of visitors stay texts
import { readFileSync, existsSync } from 'node:fs'
import * as A from '../../src/ml/core/analysis.js'
import { makeRng } from '../../src/ml/core/rng.js'
import { loadSet } from '../../src/ml/data/index.js'

const ref = JSON.parse(readFileSync(new URL('./ref/analysis.json', import.meta.url), 'utf8'))
const only = process.argv[2] ?? '', begin = performance.now()
let good = 0
const bad = []
let name = ''
const real = (v) => (v === null || v === undefined ? NaN : v === 'Infinity' ? Infinity : v === '-Infinity' ? -Infinity : v)
const flat = (v) => (Array.isArray(v) || ArrayBuffer.isView(v) ? Array.from(v).flatMap(flat) : [real(v)])
/** The same numbers, lists of any depth, up to `near` of their size. */
function same(what, got, want, near = 1e-9) {
  const a = flat(got), b = flat(want)
  const at = a.length !== b.length ? -2 : a.findIndex((v, i) => !(Object.is(v, b[i]) || v === b[i] || Math.abs(v - b[i]) <= near * Math.max(1, Math.abs(b[i]))))
  if (at === -1) good++
  else bad.push(`${name}: ${what}${at === -2 ? ` has ${a.length} numbers, not ${b.length}` : ` is ${a[at]}, not ${b[at]} (place ${at})`}`)
}
function yes(what, is) { if (is) good++; else bad.push(`${name}: ${what}`) }
const is = (what, got, want) => { if (got === want) good++; else bad.push(`${name}: ${what}\n      is  ${JSON.stringify(got)}\n      not ${JSON.stringify(want)}`) }
const tests = {}

tests.chance = () => {
  const r = ref.chance
  same('places in a normal distribution', r.place.q.map(A.normalPlace), r.place.x, 1e-11)
  for (const [x, a, b, v] of r.beta) same(`beta ${x} ${a} ${b}`, A.betaPart(x, a, b), v, 1e-11)
  for (const [t, df, v] of r.student) { same(`student ${t} ${df}`, A.studentTail(t, df), v, 1e-11); if (v > 1e-12) same(`student ${t} ${df}, relative`, A.studentTail(t, df) / v, 1, 1e-7) }
  for (const [f, a, b, v] of r.fisher) same(`fisher ${f} ${a} ${b}`, A.fisherTail(f, a, b), v, 1e-11)
  for (const [df, v] of r.reach) same(`reach ${df}`, A.studentReach(df), v)
  for (const [k, n, lo, hi] of r.wilson) same(`range of ${k} in ${n}`, A.shareRange(k, n), [lo, hi])
  for (const [a, b, v] of r.coin) same(`coin ${a} ${b}`, A.coin(a, b), v, 1e-10)
  is('no trial says nothing', A.shareRange(0, 0).join(), '0,1')
}
tests.sums = () => {
  const r = ref.sums, m = A.moments(r.v), s = Float64Array.from(r.v).sort(), g = A.betweenGroups(r.v, r.g, 4), c = A.cramer(r.g, r.h, 4, 3)
  same('mean, sd, skew, kurtosis', [m.mean, m.sd, m.skew, m.kurtosis], [r.mean, r.sd, r.skew, r.kurtosis])
  same('quantiles', [0, 0.05, 0.25, 0.5, 0.75, 0.99, 1].map((q) => A.quantile(s, q)), r.quantiles)
  same('pearson', A.pearson(r.v, r.w).r, r.pearson)
  const t = A.together(r.v, r.w); same('spearman', [t.rho, t.chance], r.spearman)
  same('ranks', A.ranks(r.v), r.ranks)
  same('between groups', [g.F, g.chance, g.share, g.fair], [r.groups.F, r.groups.p, r.groups.eta2, Math.max(0, r.groups.epsilon2)])
  const close = A.betweenGroups(r.v, r.close.of, 3); same('between groups that differ', [close.F, close.chance, close.share, close.fair], [r.close.F, r.close.p, r.close.eta2, r.close.epsilon2])
  same("Cramér's V", [c.plain, c.fair], [r.cramer.plain, r.cramer.fair])
  for (const [key, bins] of [['auto', 0], ['seven', 7]]) { const h = A.histogramOf(r.v, { bins }); same(`histogram ${key}, edges`, h.edges, r[key].edges); same(`histogram ${key}, counts`, h.counts, r[key].counts) }
  const q = A.normalPlot(r.v)
  same('Q-Q, x', q.x, r.normal.x); same('Q-Q, y', q.y, r.normal.y); same('Q-Q, line', [q.slope, q.middle, q.r], [r.normal.slope, r.normal.middle, r.normal.r]); same('Jarque and Bera', q.chance, r.normal.jb)
  const a = [1, NaN, 3, 4, 9], b = [2, 5, 6, NaN, 1]
  same('a missing value leaves the pair out', A.pearson(a, b).r, A.pearson([1, 3, 9], [2, 6, 1]).r)
  yes('a constant has no r', Number.isNaN(A.pearson([2, 2, 2], [1, 2, 3]).r))
  yes('0.1 three times is constant', Number.isNaN(A.moments([0.1, 0.1, 0.1]).skew) && A.moments([0.1, 0.1, 0.1]).sd === 0)
  const normal = makeRng(4), many = A.normalPlot(Array.from({ length: 5000 }, () => normal.normal()))
  yes(`a normal distribution passes (${many.outside} of 5000 outside, chance ${many.chance})`, many.outside < 500 && many.chance > 0.05 && many.x.length <= 440)
  const whole = A.histogramOf([1, 1, 2, 5, 5, 5], { whole: true })
  same('whole numbers have a bin each', whole.counts, [2, 1, 0, 0, 3]); same('and stand in its middle', whole.edges[0], 0.5)
  const wide = A.histogramOf(Array.from({ length: 1000 }, (_, i) => i), { whole: true })
  yes('wide whole numbers: equally many in each bin', new Set(wide.counts.slice(0, -1)).size === 1 && wide.counts.reduce((x, y) => x + y) === 1000)
  same('one value', A.histogramOf([3, 3, 3]).counts, [3]); same('no value', A.histogramOf([NaN]).n, 0)
}
tests.classes = () => {
  const r = ref.classes, P = Float64Array.from(r.P.flat()), c = A.confusionOf(r.y, r.p, 3)
  same('confusion', c.counts, r.confusion); same('shares', c.share, r.shares); same('accuracy', [c.accuracy, c.balanced], [r.accuracy, r.balanced])
  same('per class', c.each.map((e) => [e.precision, e.recall, e.f1, e.rows]), r.precision.map((_, i) => [r.precision[i], r.recall[i], r.f1[i], r.rows[i]]))
  yes('most common mistake first', c.pairs.length > 1 && c.pairs.every((p, i) => !i || p.count <= c.pairs[i - 1].count) && c.pairs.reduce((a, p) => a + p.count, 0) === r.y.length - c.hits)
  const yesses = r.y.map((v) => +(v === 1)), score = A.probabilityOf(P, 3, 1), T = A.thresholds(yesses, score)
  same('ROC', [T.fpr, T.tpr, T.cut], [r.roc.fpr, r.roc.tpr, r.roc.cut]); same('area', T.auc, r.roc.auc); same('average precision', T.ap, r.pr.ap)
  // scikit-learn walks from the lowest threshold up and has no point at Infinity but (1, 0) without a threshold
  same('precision', [...T.precision].reverse(), r.pr.precision); same('recall', [...T.recall].reverse(), r.pr.recall); same('thresholds', T.cut.slice(1).reverse(), r.pr.cut)
  const half = A.atThreshold(T, 0.5), by = score.map((v) => +(v >= 0.5))
  same('at 0.5', [half.tp, half.fp, half.fn, half.tn], [1, 0].flatMap((s) => [s, 1 - s].map((t, i) => [...by].filter((v, j) => (s ? v === 1 && yesses[j] === t : v === 0 && yesses[j] === (i ? 0 : 1))).length)))
  same('at 2 nobody', [A.atThreshold(T, 2).tp, A.atThreshold(T, 2).fp], [0, 0]); same('at 0 everybody', [A.atThreshold(T, 0).fn, A.atThreshold(T, 0).tn], [0, 0])
  const best = A.bestThreshold(T); same('best F1', A.atThreshold(T, best).f1, Math.max(...T.f1))
  const sure = A.certainty(r.y, P, 3)
  for (const [key, hit, p, how] of [['one', yesses, score, {}], ['rows', yesses, score, { by: 'rows', bins: 5 }], ['sure', sure.right, sure.p, {}]]) {
    const q = A.calibrationOf(hit, p, how), w = r.calibration[key]
    same(`calibration ${key}`, [q.bins.map((b) => b.share), q.bins.map((b) => b.mean), q.bins.map((b) => b.n), q.error, q.brier], [w.share, w.mean, w.n, w.error, w.brier])
  }
  const t = ref.ties, E = A.thresholds(t.yes, t.score)
  same('equal scores', [E.fpr, E.tpr, E.cut, E.auc, E.ap], [t.fpr, t.tpr, t.cut, t.auc, t.ap])
  const line = A.corners(E.fpr, E.tpr); yes('corners keep both ends', line[0] === 0 && line.at(-1) === E.fpr.length - 1)
  const only1 = A.thresholds([1, 1], [0.2, 0.9]); yes('one class only has no area', Number.isNaN(only1.auc) && only1.ap === 1)
  const gone = A.confusionOf([0, 0, 1], [0, 1, 1], 3); yes('a class without rows has no recall and no precision', Number.isNaN(gone.each[2].recall) && Number.isNaN(gone.each[2].precision)); same('and does not count', gone.balanced, 0.75)
}
tests.numbers = () => {
  const r = ref.numbers, y = r.y.slice(80), q = A.residualsOf(y, r.p), d = A.duel(y, r.p, new Float64Array(40).fill(r.flat), { classes: false })
  same('scores', [q.r2, q.mae, q.rmse], [r.r2, r.mae, r.rmse]); same('against the mean', [d.chance, d.low, d.high], [r.duel.p, r.duel.low, r.duel.high], 1e-8); yes('is better for sure', d.sure && d.less > 0)
  same('the mean is the guess', A.guessOf(r.y, Int32Array.from({ length: 80 }, (_, i) => i)), r.flat)
  same('the most common class', A.guessOf([2, 2, 1, 0, 2, 1], null, 3), 2)
  const same2 = A.duel(y, r.p, r.p, { classes: false }); yes('a model is not better than itself', !same2.sure && same2.chance === 1)
  const root = (p) => Float64Array.from(p, (v, i) => Math.sqrt(Math.abs(y[i] - v))), flat = new Float64Array(40).fill(r.flat), one = A.duel(y, r.p, flat, { classes: false, power: 1 }), two = A.duel(new Float64Array(40), root(r.p), root(flat), { classes: false })
  same('mean errors against each other', [one.a, one.less, one.low, one.high, one.chance], [q.mae, two.less, two.low, two.high, two.chance])
  const c = A.duel([0, 0, 1, 1], [0, 0, 1, 0], [0, 1, 1, 1]); yes('one against one is luck', c.onlyA === 1 && c.onlyB === 1 && !c.sure)
  yes('two shares', !A.twoShares(66, 67, 64, 67).sure && A.twoShares(900, 1000, 800, 1000).sure)
  const along = A.errorsAlong(Float64Array.from({ length: 200 }, (_, i) => i), Float64Array.from({ length: 200 }, (_, i) => Math.sin(i / 30))); yes('a wave in the errors is found', along.chance < 1e-6 && along.parts.length === 10)
  const noise = makeRng(8), none = A.errorsAlong(Float64Array.from({ length: 200 }, (_, i) => i), Float64Array.from({ length: 200 }, () => noise.normal())); yes('and noise is not', none.chance > 0.01)
  const w = A.worstOf({ y: [1, 2, 3], p: [1, 5, 2] }); yes('largest error first', w[0].i === 1 && w[0].off === 3 && w.length === 3)
  const v = A.worstOf({ y: [0, 1, 0], p: [1, 1, 1], P: [0.4, 0.6, 0.1, 0.9, 0.02, 0.98], k: 2 }); yes('surest mistake first, right rows left out', v.length === 2 && v[0].i === 2)
  const t = A.worstOf({ y: [0, 0, 0], p: [1, 1, 1], P: [0.01, 0.98, 0.01, 0, 0.9, 0.1, 0.015, 0.98, 0.005], k: 3 }), u = A.worstOf({ y: [0, 0], p: [1, 1], P: [0.1, 0.9, 0, 0, 0.85, 0.15], k: 3 }); is('of three classes too, and of two alike the one that gave the truth less', t.map((e) => e.i).join(), '0,2,1'); is('a small chance for the truth is not being sure', u.map((e) => e.i).join(), '0,1')
}
tests.questions = async () => {
  const r = ref.numbers, X = Float64Array.from(r.X.flat()), held = X.slice(320), y = r.y.slice(80), n = 40, d = 4
  const ask = async (Z, m) => Float64Array.from({ length: m }, (_, i) => r.b + r.w.reduce((a, w, j) => a + w * Z[i * d + j], 0))
  const score = (p) => A.residualsOf(y, p).r2, q = ref.importance
  let steps = 0
  const got = await A.drive(A.importanceOf({ X: held, n, d, ask, score, repeats: 4, order: (j, t) => q.orders[j][t] }), { onStep: () => steps++ }), by = [...got.columns].sort((a, b) => a.j - b.j)
  same('importance', by.map((c) => c.drops), q.drops, 1e-10); same('mean and spread', [by.map((c) => c.mean), by.map((c) => c.sd)], [q.mean, q.sd], 1e-10); yes('a step for every question', steps === 16)
  const own = await A.drive(A.importanceOf({ X: held, n, d, ask, score, repeats: 20, seed: 5 })); yes('own orders say the same', own.columns[0].j === got.columns[0].j && Math.abs(own.columns[0].mean - got.columns[0].mean) < 0.25)
  yes('stop ends it', (await A.drive(A.importanceOf({ X: held, n, d, ask, score }), { stop: () => true })) === null)
  const w = ref.dependence, dep = await A.drive(A.dependenceOf({ X, n: 120, d, column: 1, ask, steps: 15 }))
  same('dependence, grid', dep.at, w.grid, 1e-10); same('dependence, mean', dep.means[0], w.mean, 1e-10); same('dependence, one row', dep.singles[0], w.single, 1e-10)
  same('few values are taken as they are', A.stepsOf(w.few.values, 15), w.few.grid, 1e-12)
  // a line over the first rows, as scikit-learn cuts them
  const fit = (rows) => solve(rows.length, (i) => [1, ...r.X[rows[i]]], (i) => r.y[rows[i]]), say = (c, x) => c.reduce((a, v, j) => a + v * (j ? x[j - 1] : 1), 0), L = ref.learning
  const curve = await A.drive(A.learningCurve({ rows: Int32Array.from({ length: 80 }, (_, i) => i), sizes: L.sizes, repeats: 1, order: () => Int32Array.from({ length: 80 }, (_, i) => i),
    train: ({ rows }) => { const c = fit(rows); return { train: A.residualsOf(Array.from(rows, (i) => r.y[i]), Array.from(rows, (i) => say(c, r.X[i]))).r2, test: A.residualsOf(y, r.X.slice(80).map((x) => say(c, x))).r2 } } }))
  same('learning curve', [curve.points.map((p) => p.train), curve.points.map((p) => p.test)], [L.train, L.test], 1e-8)
  const order = A.fairOrder(Int32Array.from({ length: 100 }, (_, i) => i), makeRng(1), Array.from({ length: 100 }, (_, i) => +(i >= 80)))
  const first = [...order.slice(0, 20)].filter((i) => i >= 80).length; yes(`the first 20 rows hold the rare class too (${first} of 4)`, first === 4 && new Set(order).size === 100)
  same('sizes', A.rowSteps(1000, { from: 10, steps: 5 }), [10, 32, 100, 316, 1000]); same('sizes of few rows', A.rowSteps(8), [8])
}
function solve(n, row, y) {                                           // least squares by the normal equations, enough for five columns
  const d = row(0).length, M = Array.from({ length: d }, () => new Float64Array(d + 1))
  for (let i = 0; i < n; i++) { const r = row(i); for (let a = 0; a < d; a++) { for (let b = 0; b < d; b++) M[a][b] += r[a] * r[b]; M[a][d] += r[a] * y(i) } }
  for (let a = 0; a < d; a++) { let p = a; for (let b = a + 1; b < d; b++) if (Math.abs(M[b][a]) > Math.abs(M[p][a])) p = b; [M[a], M[p]] = [M[p], M[a]]; for (let b = 0; b < d; b++) if (b !== a) { const f = M[b][a] / M[a][a]; for (let c = a; c <= d; c++) M[b][c] -= f * M[a][c] } }
  return M.map((r, a) => r[d] / r[a])
}
tests.groups = () => {
  const r = ref.groups, X = Float64Array.from(r.X.flat()), n = r.X.length, s = A.finish(A.silhouetteOf(X, n, 3, r.labels))
  same('silhouette of every row', s.each, r.each); same('mean', s.mean, r.mean); yes('values of a group fall', s.groups.every((g) => g.values.every((v, i) => !i || v <= g.values[i - 1])))
  const noisy = r.labels.map((l, i) => (i % 9 ? l : -1)), t = A.finish(A.silhouetteOf(X, n, 3, noisy)); same('without noise', t.mean, r.noisy); same('noise is counted', t.noise, 20)
  same('squares inside', A.withinGroups(X, n, 3, r.labels), r.inertia, 1e-8); same('means', A.groupMeans(X, n, 3, r.labels).values, r.means)
  const e = A.elbowOf([1, 2, 3, 4, 5, 6, 7, 8], r.elbow); yes(`the elbow of three wines is at 3 (place ${e.at}, bend ${e.bend})`, e.at === 2 && e.bend > 0.2)
  same('a straight line has no elbow', A.elbowOf([1, 2, 3], [3, 2, 1]).bend, 0)
  yes('one group has no silhouette', Number.isNaN(A.finish(A.silhouetteOf(X, n, 3, new Float64Array(n))).mean))
  const few = A.finish(A.silhouetteOf(X, n, 3, r.labels, { most: 60 })); yes('a sample says so', few.sampled && few.rows === 60 && Math.abs(few.mean - r.mean) < 0.1)
}
tests.curves = () => {
  same('best step', A.bestStep([5, 3, 2, 1.9999, 2.4, 3]), 2); same('best step upwards', A.bestStep([0.1, 0.5, 0.9, 0.7], 'up'), 2); same('no numbers', A.bestStep([null, NaN]), -1)
  same('settled', A.settledAt([10, 5, 2, 1.05, 1, 1, 1]), 3); same('flat from the start', A.settledAt([1, 1, 1]), 0)
}
tests.look = async () => {
  const at = async (id, how) => A.finish(A.lookAt(await loadSet(id, how)))
  const p = await at('penguins')
  yes('penguins: no column gives the answer away', p.leaks.length === 0); same('penguins: three classes', p.balance.counts, [146, 68, 119]); yes('penguins: nothing missing, nothing constant', p.columns.every((c) => !c.missing && !c.constant && !c.rowNumber) && !p.same.length)
  same('penguins: flipper and weight', p.bonds.values[2 * 4 + 3], 0.8729788985653614, 1e-9)
  const w = await at('wine'); yes(`wine: very different scales (${w.scales?.times})`, w.scales.times > 1000 && w.columns[w.scales.large].name.toLowerCase().includes('proline'))
  const b = await at('breast-cancer'); yes(`breast cancer: radius and perimeter go together (${b.strong.length} pairs)`, b.strong.length > 15 && Math.abs(b.strong[0].value) > 0.99 && !b.leaks.length)
  const i = await at('iris'); yes(`iris: some flowers twice (${i.repeated})`, i.repeated >= 1 && i.repeated <= 3)
  // a table full of traps
  const rng = makeRng(3), n = 400, d = 8, X = new Float64Array(n * d), y = new Float64Array(n)
  for (let r = 0; r < n; r++) { const v = rng.normal(), c = v + rng.normal() * 0.8 > 0.9 ? 1 : 0; y[r] = c; X.set([v, v, 7, c ? 3 + rng.next() : rng.next(), r + 1, rng.next() < 0.3 ? NaN : rng.normal(), Math.exp(2 * rng.normal()), rng.int(3)], r * d) }
  const columns = ['a', 'copy', 'same', 'result', 'id', 'holes', 'tail', { name: 'colour', kind: 'class', classes: ['red', 'blue', 'green', 'black'] }], t = A.finish(A.lookAt({ X, y, n, d, columns, classes: ['no', 'yes'], target: { name: 'ill' } }))
  same('the copy is found', t.same.map((s) => [s.a, s.b]), [[0, 1]]); yes('the constant is found', t.columns[2].constant && t.columns.filter((c) => c.constant).length === 1); same('the leak is found', t.leaks.map((l) => l.j), [3]); yes('the row number is found', t.columns[4].rowNumber && t.columns.filter((c) => c.rowNumber).length === 1)
  yes('the holes are counted', t.columns[5].missing === [...X].filter(Number.isNaN).length); yes('the long tail', t.columns[6].skew > 2 && t.columns[6].far > 5); yes('a class nobody has', t.columns[7].distinct === 3 && t.columns[7].counts[3] === 0)
  yes('colours have nothing to do with it', t.toTarget[7].value < 0.15)
  const m = await loadSet('line', {}), q = A.finish(A.lookAt({ ...m, X: Float64Array.from(m.y, (v) => Math.exp(v)) })); same('any rising function of the answer is a leak', q.leaks.length, 1)
  yes('a line alone is none', (await at('line')).leaks.length === 0)
  const big = await loadSet('moons-large', { rows: 100000 }), t0 = performance.now(), l = A.finish(A.lookAt(big)); yes('large: a fair sample, and it says so', l.sampled === 20000 && l.n === 100000 && l.balance.counts.reduce((a, c) => a + c, 0) === 100000)
  yes(`large: quick enough (${Math.round(performance.now() - t0)} ms)`, performance.now() - t0 < 2500)
  for (const [what, data] of Object.entries({ 'two rows': { X: Float64Array.of(1, 2), y: Float64Array.of(0, 1), n: 2, d: 1, classes: ['a', 'b'] }, 'no answer': { X: Float64Array.of(1, 2, 3, 4), n: 2, d: 2 }, 'nothing but holes': { X: new Float64Array(6).fill(NaN), y: Float64Array.of(1, 1, 1), n: 3, d: 2 }, 'one row': { X: Float64Array.of(1), y: Float64Array.of(1), n: 1, d: 1 } }))
    try { const r = A.finish(A.lookAt(data)); yes(`${what}: no leak is claimed`, r.leaks.length === 0) } catch (e) { bad.push(`look: ${what}: ${e.stack}`) }
}

for (const file of ['say', 'facts', 'open', 'cases', 'large', 'runs', 'report']) if (existsSync(new URL(`./analysis-${file}.mjs`, import.meta.url))) Object.assign(tests, (await import(`./analysis-${file}.mjs`)).default({ A, is, yes, same, ref, loadSet, makeRng }))

for (const key of Object.keys(tests)) {
  if (!key.includes(only)) continue
  name = key
  const before = bad.length, t0 = performance.now()
  try { await tests[key]() } catch (e) { bad.push(`${key}: ${e.stack}`) }
  console.log(`${bad.length === before ? 'ok  ' : 'BAD '} ${key.padEnd(12)} ${Math.round(performance.now() - t0)} ms`)
}
for (const line of bad) console.log('  ✗', line)
console.log(`${good} right, ${bad.length} wrong, ${((performance.now() - begin) / 1000).toFixed(1)} s`)
process.exit(bad.length ? 1 : 0)
