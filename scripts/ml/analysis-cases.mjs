// The finished sentences about models without an answer, case by case: with 0, 1, 2 and many, with ties, with one column, with a class of one row.
// Each line is [what, sentence, the words it has to be]. A new case is a new line. Below the table the same sentences run through every small number.
// Run by test-analysis.mjs; `node scripts/ml/test-analysis.mjs cases` alone.
import { runModel } from '../../src/ml/core/run.js'
import { factsOf } from '../../src/ml/ui/analysis/facts.js'
import * as F from '../../src/ml/ui/analysis/fewer.js'
import { openOf } from '../../src/ml/ui/analysis/open.js'
import { partOf } from '../../src/ml/ui/analysis/report.js'
import * as S from '../../src/ml/ui/analysis/say.js'

const MODELS = new URL('../../src/ml/models/', import.meta.url)
const modelOf = async (slug) => (await import(new URL(`${slug}/model.js`, MODELS))).default
const forest = (marked, n, params) => { const t = S.headOpen({ slug: 'isolation-forest', params, d: 3, n, marked }); return `${t.head} ${t.note}` }
const pca = (k, d, kept, more = {}) => { const t = S.headOpen({ slug: 'pca', params: { k }, d, scores: { kept }, ...more }); return `${t.head} ${t.note}` }
const limit = (tp, fn, fp, n, name = 'stray') => S.atLimit({ tp, fn, fp, tn: n - tp - fn - fp, marked: tp + fp }, n, name)
/** The list of the most unusual rows for these scores. */
const list = (score, rare = null, way = 'straight') => { const U = { score, n: score.length }; return S.strangers(F.strangest(U), F.standing(score), { way, rare }, (i) => `row ${i + 1}`) }
/** The map of rows that stand in groups along a line: of each group, how many rows of each class. */
const map = (groups, classes, K = 10) => {
  const c = groups.flatMap((g) => g.flatMap((n, k) => Array(n).fill(k))), at = groups.flatMap((g, i) => Array(g.reduce((a, b) => a + b, 0)).fill(i)), n = c.length, near = new Int32Array(n * K)
  // the neighbours of a row are spread evenly over its group, whatever its class
  for (let i = 0; i < n; i++) { const own = at.flatMap((g, j) => (g === at[i] && j !== i ? [j] : [])); for (let k = 0; k < K; k++) near[i * K + k] = own[Math.floor(((k + 0.5) * own.length) / K)] }
  return S.onMap(F.alike({ at: near, K, n }, Float64Array.from(c), classes.length), { name: 'kind', classes }, K)
}
const col = (name, share) => ({ name, share }), odd = (name, pull) => ({ name, pull }), miss = (name, v, copy, sd = 1) => ({ name, v, copy, pull: Math.abs(v - copy) / sd, s: { sd } })
const town = (name) => ({ name: `Ort = ${name}`, of: 'Ort' })
const as = 'The limit was set to mark 5% of the rows', alone = 'so the number alone says nothing. What counts is which', half = 'the score of a row that takes as many cuts as expected.', both = 'so this is no reduction.'

const cases = () => [
  // how many rows a forest marks
  ['forest, none of many', forest(0, 300, { share: 0.05 }), `None of the 300 rows stands out. ${as}, but the highest scores are all the same, so no line parts them.`],
  ['forest, less than one row', forest(0, 10, { share: 0.05 }), `None of the 10 rows stands out. ${as}, and that is less than one row here.`],
  ['forest, one', forest(1, 30, { share: 0.05 }), `1 row of 30 stands out. ${as}, ${alone} row it is.`],
  ['forest, two', forest(2, 30, { share: 0.05 }), `2 rows of 30 stand out. ${as}, ${alone} rows they are.`],
  ['forest at 0.5, none', forest(0, 30, { auto: true }), `None of the 30 rows stands out. No score lies above 0.5, ${half}`],
  ['forest at 0.5, one', forest(1, 30, { auto: true }), `1 row of 30 stands out. Its score lies above 0.5, ${half}`],
  ['forest at 0.5, all', forest(30, 30, { auto: true }), `All 30 rows stand out. Their scores lie above 0.5, ${half}`],
  ['the one row, marked', S.headStrays(1, 1), 'The one row stands out.'], ['the one row, not marked', S.headStrays(0, 1), 'The one row does not stand out.'],
  ['two rows, both', S.headStrays(2, 2), 'Both rows stand out.'], ['two rows, neither', S.headStrays(0, 2), 'Neither of the two rows stands out.'], ['two rows, one', S.headStrays(1, 2), '1 row of 2 stands out.'],
  // who is among them
  ['found 0 of 1', limit(0, 1, 3, 300), '3 rows of 300 stand out. The one that is stray is not among them.'], ['found 0 of 2', limit(0, 2, 3, 300, 'yes'), '3 rows of 300 stand out. Neither of the 2 that are “yes” is among them.'], ['found 0 of 15', limit(0, 15, 3, 300), '3 rows of 300 stand out. None of the 15 that are stray is among them.'],
  ['found 1 of 1', limit(1, 0, 2, 300), '3 rows of 300 stand out. The one that is stray is among them, and 2 others.'], ['found 1 of 15', limit(1, 14, 1, 300), '2 rows of 300 stand out. 1 of the 15 that are stray is among them, and 1 other.'],
  ['found 2 of 2', limit(2, 0, 0, 300), '2 rows of 300 stand out. Both that are stray are among them, and no others.'], ['found 15 of 15', limit(15, 0, 285, 300), 'All 300 rows stand out. All 15 that are stray are among them, and 285 others.'],
  ['one marked, it is the one', limit(1, 0, 0, 300), '1 row of 300 stands out. It is the one that is stray.'], ['one marked, one of 15', limit(1, 14, 0, 300), '1 row of 300 stands out. It is one of the 15 that are stray.'],
  ['one marked, not the one', limit(0, 1, 1, 300), '1 row of 300 stands out. It is not the one that is stray.'], ['one marked, none of 15', limit(0, 15, 1, 300), '1 row of 300 stands out. It is not one of the 15 that are stray.'],
  ['none marked', limit(0, 15, 0, 300), 'None of the 300 rows stands out.'], ['no class is known', limit(0, 0, 4, 300, null), '4 rows of 300 stand out.'],
  ['two sides, many', S.bothSides(15, 285, 'stray'), 'The upper bars are the 15 rows that are stray, the lower ones the 285 others. The height of a bar is its share of the rows on its own side.'], ['two sides, one and one', S.bothSides(1, 1, 'yes'), 'The upper bar is the one row that is “yes”, the lower one the other row. The height of a bar is its share of the rows on its own side.'],
  // the highest scores and their ties
  ['one on top', list([0.4, 0.3, 0.9, 0.5, 0.2]), 'Row 3 is the most unusual, with a score of 0.9. 60% of all rows have 0.4 or less.'], ['two on top', list([0.9, 0.3, 0.9, 0.5, 0.2, 0.1, 0.4, 0.45]), 'Row 1 and row 3 are the most unusual, both with a score of 0.9. 63% of all rows have 0.45 or less.'],
  ['three on top', list([0.9, 0.9, 0.9, 0.5, 0.2, 0.1, 0.4, 0.3]), 'Row 1, row 2 and row 3 are the most unusual, each with a score of 0.9. 63% of all rows have 0.5 or less.'], ['four on top', list([0.9, 0.9, 0.9, 0.9, 0.5, 0.2, 0.1, 0.4, 0.3, 0.25]), '4 rows are the most unusual, each with a score of 0.9. 60% of all rows have 0.5 or less.'],
  ['more on top than the list holds', list([...Array(20).fill(0.9), ...Array(30).fill(0.2)]), '20 rows are the most unusual, each with a score of 0.9. 60% of all rows have 0.2 or less.'], ['more than half the same', list([...Array(30).fill(0.3), 0.5, 0.6, 0.7, 0.8]), 'Row 34 is the most unusual, with a score of 0.8. 88% of all rows have 0.3 or less.'],
  ['half of all on top', list([0.1, 0.9, 0.9, 0.9]), 'Row 2, row 3 and row 4 are the most unusual, each with a score of 0.9. That is half of all rows or more.'], ['all the same', list([0.5, 0.5, 0.5]), 'Every row has the same score, 0.5, so none is more unusual than the others.'], ['all the same, copies', list([0, 0, 0], null, 'copies'), 'Every row has the same error, 0, so none is more unusual than the others.'],
  ['copies', list([0.1, 0.2, 0.3, 4], null, 'copies'), 'Row 4 is rebuilt worst, with an error of 4. 75% of all rows have 0.3 or less.'], ['the list, none', list([0.1, 0.2, 0.3], { name: 'yes', hits: 0 }), 'Row 3 is the most unusual, with a score of 0.3. 67% of all rows have 0.2 or less. None of the 3 rows in this list is “yes”.'],
  ['the list, one', list([0.1, 0.2, 0.3], { name: 'stray', hits: 1 }), 'Row 3 is the most unusual, with a score of 0.3. 67% of all rows have 0.2 or less. Of the 3 rows in this list 1 is stray.'], ['the list, both', list([0.1, 0.3], { name: 'stray', hits: 2 }), 'Row 2 is the most unusual, with a score of 0.3. That is half of all rows or more. Both rows in this list are stray.'],
  // what is kept
  ['all columns', pca(2, 2, 1 - 1e-16), `2 new columns keep 100% of the differences in the 2 columns. Nothing is lost. There are as many new columns as old ones, ${both}`], ['the one column', pca(1, 1, 1), `1 new column keeps 100% of the differences in the column. Nothing is lost. There are as many new columns as old ones, ${both}`],
  ['nearly all', pca(2, 3, 0.9996), '2 new columns keep 99.9% of the differences in the 3 columns. Less than 0.1% is lost when only these are kept.'], ['a part', pca(2, 4, 0.881), '2 new columns keep 88.1% of the differences in the 4 columns. The other 11.9% are lost when only these are kept.'], ['one of many', pca(1, 4, 0.99), '1 new column keeps 99% of the differences in the 4 columns. The other 1% is lost when only this one is kept.'],
  ['a column of names', pca(3, 5, 0.9, { of: 3, names: [{ name: 'a' }, { name: 'b' }, town('Köln'), town('Bonn'), town('Aachen')] }), '3 new columns keep 90% of the differences in the 3 columns. The other 10% are lost when only these are kept.'],
  ['more than the visitor’s columns', pca(4, 5, 0.9, { of: 3, names: [{ name: 'a' }, { name: 'b' }, town('Köln'), town('Bonn'), town('Aachen')] }), '4 new columns keep 90% of the differences in the 3 columns. The other 10% are lost when only these are kept. “Ort” counts as 3 columns, one for each name, which makes 5 in all.'],
  ['no names', S.asNames([{ name: 'a' }]), ''], ['no columns', S.asNames(undefined), ''], ['two of names', S.asNames([town('Köln'), town('Bonn'), { name: 'x = 1', of: 'x' }, { name: 'x = 2', of: 'x' }]), '“Ort” counts as 2 columns and “x” as 2, one for each name, which makes 4 in all.'],
  ['keeps, one and enough', S.keeps({ values: [1 - 1e-16], k: 1, all: 1, need: 1 }), 'Component 1 keeps 100% of the differences. For 90% one is enough.'], ['keeps, both', S.keeps({ values: [0.6, 0.4 - 1e-16], k: 2, all: 2, need: 2 }), 'Component 1 keeps 60% of the differences, the first 2 together 100%. For 90% it takes both.'],
  ['keeps, all', S.keeps({ values: [0.4, 0.3, 0.3], k: 2, all: 3, need: 3 }), 'Component 1 keeps 40% of the differences, the first 2 together 70%. For 90% it takes all 3.'], ['keeps, one is not enough', S.keeps({ values: [0.3], k: 1, need: 0 }), 'Component 1 keeps 30% of the differences. So 90% takes more than this one.'], ['keeps, two are not enough', S.keeps({ values: [0.3, 0.2], k: 2, need: 0 }), 'Component 1 keeps 30% of the differences, the first 2 together 50%. So 90% takes more than these.'],
  // the ties
  ['ties, one', S.ties({ r: [0.9], d: 1, k: 1 }, ['a'], ['One']), 'One rises with “a”.'], ['ties, none', S.ties({ r: [0.1, 0.2], d: 2, k: 1 }, ['a', 'b'], ['One']), 'One follows no single column.'], ['ties, the same in both directions', S.ties({ r: [-0.33, 0.33], d: 2, k: 1 }, ['x', 'y'], ['One']), 'One rises a little with “y” and falls a little with “x”.'],
  // the map
  ['map, apart', map([[30, 0], [0, 30]], ['a1b', 'c1d']), 'Rows with the same “kind” lie together. Of the 10 nearest rows, all 10 are of the same class; by chance it would be 4.9.'],
  ['map, a small class among a large one', map([[285, 15]], ['common', 'stray']), '“kind” can hardly be seen in the picture. Of the 10 nearest rows, 8.6 are of the same class; by chance it would be 9. Most mixed is stray, with common: none is of its own.'],
  ['map, a class of one row', map([[30, 0, 1], [0, 30, 0]], ['red', 'blue', 'green']), 'Rows with the same “kind” lie together. Of the 10 nearest rows, 9.8 are of the same class; by chance it would be 4.8.'],
  ['map, each row a class', map([[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]], [...'abcdefghijkl']), 'No two rows have the same “kind”, so there is nothing to compare.'], ['map, one class', map([[30]], ['red']), 'All rows here are of one class.'],
  ['map, a still column', S.onMap({ told: NaN }, { name: 'floor', classes: null }), '“floor” is the same in every row, so there is nothing to see.'],
  ['map, a number', S.onMap({ told: 0.86 }, { name: 'size (m²)', classes: null }), '“size” changes step by step across the picture. A guess from the 10 nearest rows in the picture is 2.7 times as close as the mean of all rows.'], ['map, a number told wholly', S.onMap({ told: 1 }, { name: 'x', classes: null }), '“x” changes step by step across the picture. A guess from the 10 nearest rows in the picture is over 100 times as close as the mean of all rows.'],
  ['map, a number not told', S.onMap({ told: -0.2 }, { name: 'x', classes: null }), '“x” can hardly be seen in the picture. A guess from the 10 nearest rows in the picture is no better than the mean of all rows.'],
  // what a copy loses
  ['copies, none', S.copies([]), 'No column has differences that could be lost.'], ['copies, exact', S.copies([col('a', 1e-20), col('b', 0)]), 'The copies are exact: nothing is lost in any column.'], ['copies, one column', S.copies([col('a', 0.3)]), 'In “a” 30% of its differences are lost.'], ['copies, useless', S.copies([col('a', 1.01), col('b', 1)]), 'In no column is the copy better than the mean of the column.'],
  ['copies, hardly anything', S.copies([col('a', 0.002), col('b', 0.001)]), 'All columns are rebuilt about equally well: of each, under 1% of the differences are lost.'], ['copies, one worse than the mean', S.copies([col('a', 1.4), col('b', 0.03)]), 'Worst rebuilt is “a”: the copy is no better than its mean. Best is “b”: 3% of its differences are lost.'], ['copies, one exact', S.copies([col('a', 0.4), col('b', 0)]), 'Worst rebuilt is “a”: 40% of its differences are lost. Best is “b”: none of its differences are lost.'],
  ['lost is never more than all', S.lostShare(1.01), '100%'], ['and never less than nothing', S.lostShare(-1e-20), '0%'],
  ['missed, one', S.missed([miss('y', -6.5, -1.2)]), 'Its copy misses “y” most: it says −1.2 instead of −6.5.'], ['missed, nothing', S.missed([miss('y', 1, 1.01)]), 'Its copy is close in every column.'], ['missed, no columns', S.missed([]), 'Its copy is close in every column.'],
  // one row
  ['unusual, nothing', S.unusual([odd('a', 1.9)]), 'No value of this row is unusual by itself.'], ['unusual, one', S.unusual([odd('a', 3.31)]), 'Unusual here: “a”, 3.3 times the usual distance from the mean.'], ['unusual, two', S.unusual([odd('a', 3.31), odd('b', 2.6)]), 'Unusual here: “a”, 3.3 times the usual distance from the mean, and “b”, 2.6 times.'],
  ['unusual, three', S.unusual([odd('a', 3.31), odd('b', 2.6), odd('c', 2.1)]), 'Unusual here: “a”, 3.3 times the usual distance from the mean, “b”, 2.6 times, and 1 more column.'], ['unusual, four', S.unusual([odd('a', 3.31), odd('b', 2.6), odd('c', 2.1), odd('e', 2)]), 'Unusual here: “a”, 3.3 times the usual distance from the mean, “b”, 2.6 times, and 2 more columns.'],
  ['a large number', S.value(3.66e7, 'Preis (€)'), '36.6 million €'], ['below it', S.value(366000, 'Preis (€)'), '366,000 €'], ['a large one below zero', S.value(-2.5e9, 'x'), '−2.5 billion'], ['just below a billion', S.value(999999999, 'x'), '1 billion'],
]

/** Words that no case may ever give, whatever its numbers are. */
const never = /NaN|undefined|null|Infinity|\b1 (rows|columns|others|numbers)\b|\b(?:[2-9]|\d\d+) (row|column|other)\b(?! of)|\bAll [12]\b|None of the [12]\b|\babout under\b|\b0 (?:rows|others)\b|other (?:under|0%)|e[−+-]?\d|⁻|by 1 dev|  /

export default ({ A, is, yes, loadSet }) => ({
  'cases: the table of sentences': () => { for (const [what, got, want] of cases()) is(what, got, want) },
  'cases: every small number': () => {
    const good = (what, text) => yes(`${what} says “${text}”`, text.length > 5 && !never.test(text) && /[.%]$/.test(text))
    for (const n of [1, 2, 3, 12, 40]) for (let yesses = 0; yesses <= Math.min(n, 4); yesses++) for (let tp = 0; tp <= yesses; tp++) for (let fp = 0; fp <= Math.min(n - yesses, 4); fp++) {
      const text = limit(tp, yesses - tp, fp, n, yesses ? 'stray' : null), marked = tp + fp; good(`limit ${[tp, yesses, fp, n]}`, text); yes(`one row is not “them”: ${text}`, marked !== 1 || !/them/.test(text)); yes(`who is not found has no others: ${text}`, tp > 0 || !/other/.test(text))
      good(`forest ${marked} of ${n}`, forest(marked, n, { share: 0.05 })); good(`forest ${marked} of ${n} at 0.5`, forest(marked, n, { auto: true }))
    }
    // scores in all patterns of four steps: whoever has less, has less
    for (let code = 0; code < 4 ** 6; code++) for (const n of [1, 2, 3, 6]) {
      if (code >= 4 ** n) continue
      const score = Array.from({ length: n }, (_, i) => (1 + (Math.floor(code / 4 ** i) % 4)) / 5), text = list(score), top = Math.max(...score), same = score.filter((v) => v === top).length, part = text.match(/(Half|\d+%) of all rows have (\S+) or less/)
      if (never.test(text)) yes(`scores ${score} say “${text}”`, false)
      if (part) { const share = score.filter((v) => v <= Number(part[2])).length / n; yes(`scores ${score}: ${text}`, part[1] === 'Half' ? Math.abs(share - 0.5) < 0.1 : Math.abs(share * 100 - parseFloat(part[1])) <= 0.5) }
      if (same < n) is(`scores ${score}: how many are on top`, same > 3 ? Number(text.match(/^\d+/)?.[0]) : (text.split(' the most unusual')[0].match(/row \d+/gi) ?? []).length, same); else yes(`scores ${score}: ${text}`, /^Every row has the same/.test(text))
    }
    for (const d of [1, 2, 3, 9]) for (let k = 1; k <= d; k++) for (const kept of [0, 1e-12, 0.0004, 0.004, 0.3, 0.9, 0.9896, 0.99, 0.9904, 0.9989, 0.9996, 1 - 1e-12, 1]) { const text = pca(k, d, kept); good(`PCA ${k} of ${d}, ${kept}`, text); is(`PCA ${k} of ${d}, ${kept}: whole or not`, /Nothing is lost/.test(text), /keeps? 100%/.test(text)); is(`PCA ${k} of ${d}, ${kept}: a reduction or not`, /no reduction/.test(text), k === d) }
    for (const a of [0, 1e-12, 0.001, 0.01, 0.3, 0.994, 0.996, 1, 1.3]) for (const b of [0, 1e-12, 0.001, 0.01, 0.3, 0.994, 0.996, 1, 1.3]) { const text = S.copies([col('x', Math.max(a, b)), col('y', Math.min(a, b))]); good(`copies ${a} and ${b}`, text); yes(`copies ${a} and ${b}: no more than all is lost: ${text}`, !/1[0-9][1-9]%/.test(text)) }
    for (let n = 1; n < 16; n++) for (let m = 0; m < 16; m++) good(`map of ${n} and ${m}`, map([[n, 0], [12, m]], ['red', 'blue']))
  },
  'cases: tables made for the edges': async () => {
    let seed = 7
    const walk = (w) => A.drive(w, {}), rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, bell = () => { let s = 0; for (let i = 0; i < 12; i++) s += rnd(); return s - 6 }
    const table = (rows, columns, more = {}) => ({ id: 'own', X: Float64Array.from(rows.flat()), y: null, n: rows.length, d: rows[0].length, classes: null, columns: columns.map((c) => (typeof c === 'string' ? { name: c, kind: 'number' } : { kind: 'class', ...c })), ...more })
    const open = async (slug, data, asked, params = {}) => { const model = await modelOf(slug), run = runModel(model, { data, params, seed: 1, look: false, budget: { ms: 1500 }, onFrame: () => {} }), result = await run.result; run.save ??= async () => result.save(); const f = factsOf({ model, asked, data, result }); return { model, run, f, state: await F.stateOf(run, f), result } }
    const page = async (o) => String(partOf({ facts: o.f, model: o.model, data: o.f.data, result: o.result, run: o.run, open: await openOf(o.f, o.run), curve: null, date: '1 January 2027' })).replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ')

    const all = await open('pca', await loadSet('strays'), 'reduction', { k: 2 }), kept = await walk(F.keptOf(all.f, all.state))
    is('strays, 2 of 2', all.f.head, '2 new columns keep 100% of the differences in the 2 columns.'); is('the chapter says the same', S.keeps(kept).includes('the first 2 together 100%. For 90% it takes both.'), true); is('the scores too', all.f.scores.map((s) => s.text).join(), all.f.scores.map((s) => (s.id === 'kept' ? '100%' : '0')).join())
    const paper = await page(all); yes('the report has no 10⁻³² and no 99.9%', !/10⁻|99\.9%/.test(paper))
    const m = await walk(F.paintedOf(all.f, await walk(F.placesOf(all.f, all.state)))), hue = m.hues.find((h) => h.id === 'y'), words = S.onMap(hue.a, hue); yes(`strays lie among the others, and the map says so: ${words}`, !/mostly lie together|same “[^”]*” lie together\./.test(words) && /Most mixed is stray, with “usual”: only 1\.\d are of its own\./.test(words))

    const towns = ['Köln', 'Bonn', 'Aachen'], homes = table(Array.from({ length: 90 }, (_, i) => [40 + 9 * bell(), i % 2, ...towns.map((_, t) => +(i % 3 === t))]), ['size (m²)', 'balcony', ...towns.map(town)]), o = await open('pca', homes, 'reduction', { k: 2 })
    const hues = F.huesOf(o.f); is('a column of names is offered once', hues.map((h) => h.name).join(), 'size (m²),balcony,Ort'); is('with its names', hues[2].classes.join(), towns.join()); is('each row has its own', [0, 1, 2, 3].map(hues[2].of).join(), '0,1,2,0'); is('yes or no is no colour bar', hues[1].classes?.join(), '0,1'); is('and a number is one', hues[0].classes, null)
    const made = await walk(F.paintedOf(o.f, await walk(F.placesOf(o.f, o.state)))); for (const h of made.hues) { const text = S.onMap(h.a, h); yes(`${h.name}: ${text}`, !never.test(text) && (h.name === 'size (m²)' || !/step by step/.test(text))) }
    yes('the report says why there are five', (await page(o)).includes('Ort counts as 3 columns, one for each name, which makes 5 in all.'))

    const single = await open('isolation-forest', table([...Array.from({ length: 39 }, () => [bell()]), [12]], ['column 4']), 'anomaly'), { strange } = await openOf(single.f, single.run); is('one column has no mix of values', strange.list.filter((e) => /mix of values/.test(e.text)).length, 0); is('a name that ends in a digit has a colon', strange.list[0].text, 'column 4: 12')
    const twins = await open('isolation-forest', table([...Array.from({ length: 38 }, () => [bell(), bell()]), [20, 20], [20, 20]], ['a', 'b']), 'anomaly'); yes('two rows that are the same share the first place', /^Row 39 and row 40 are the most unusual, both with/.test((await openOf(twins.f, twins.run)).strange.say))
    const known = await open('isolation-forest', table(Array.from({ length: 40 }, () => [bell(), bell()]), ['a', 'b'], { y: Float64Array.from({ length: 40 }, (_, i) => +(i === 7)), classes: ['no', 'yes'], target: 'odd' }), 'anomaly'); yes('the report says what the two sides are', (await page(known)).includes('The upper bar is the one row that is yes, the lower ones the 39 others.'))
  },
})
