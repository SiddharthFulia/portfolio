// The sentences of the analysis (src/ml/ui/analysis/say.js): exact words for known numbers, and then thousands of odd cases
// in which no sentence may have a NaN, an "undefined", "1 rows" or a claim without rows. Run by test-analysis.mjs.
import * as S from '../../src/ml/ui/analysis/say.js'

export default ({ A, is, yes, loadSet, makeRng }) => {
  const birds = { classes: ['Adelie', 'Chinstrap', 'Gentoo'], columns: ['bill length (mm)', 'body mass (g)'], target: 'species' }, mass = { classes: null, columns: birds.columns, target: 'body mass (g)' }
  const rows = (...parts) => { const y = [], p = []; for (const [real, said, n] of parts) for (let i = 0; i < n; i++) { y.push(real); p.push(said) } return [y, p] }
  const conf = (...parts) => A.confusionOf(...rows(...parts), 3)
  const good = (text, where) => {
    const wrong = typeof text !== 'string' || !text ? 'empty' : /NaN|undefined|null|Infinity|∞|\[object| {2}|(?<![\d.,])1 (rows|columns|classes|groups|cases|others|points|models|values|gaps)\b|\.\.|\( ?\)|“”|–/.exec(text)?.[0] ?? (!/^[A-Z“\d]/.test(text) ? 'no capital at the beginning' : !/[.?]$/.test(text) ? 'no full stop' : '')
    yes(`${where} says “${text}” (${wrong})`, !wrong)
  }
  return {
    'say: words': () => {
      is('1 row', S.count(1), '1 row'); is('1,204 rows', S.count(1204), '1,204 rows')
      is('percent', [1, 0.9999, 0.985, 0.97, 0.05, 0.0001, 0, NaN].map((v) => S.percent(v)).join(' · '), '100% · 99.9% · 98.5% · 97% · 5% · under 0.1% · 0% · unknown')
      is('whole percent', [0.996, 0.999999, 0.004, 0.5].map((v) => S.percent(v, 0)).join(' · '), '99% · 99% · under 1% · 50%')
      is('points', [0.01, 0.125, -0.02, 0.0001].map(S.points).join(' · '), '1 point · 12.5 points · 2 points · less than 0.1 points')
      is('lists', [[], ['a'], ['a', 'b'], ['a', 'b', 'c'], ['a', 'b', 'c', 'd'], ['a', 'b', 'c', 'd', 'e']].map((l) => S.listOf(l)).join(' · '), ' · a · a and b · a, b and c · a, b, c and d · a, b, c and 2 more')
      is('units', [S.bare('body mass (g)'), S.unitOf('body mass (g)'), S.unitOf('weight'), S.value(312.4, 'body mass (g)'), S.value(3, 'share (%)'), S.bare('(g)')].join(' · '), 'body mass · g ·  · 312.4 g · 3% · (g)')
      is('names that could be misread', ['Gentoo', '3', 'no', 'B', '', ' x y '].map(S.named).join(' · '), 'Gentoo · “3” · “no” · “B” · the class without a name · x y')
      is('signs that can’t be seen', [' ', '\n', '\t', null].map(S.named).join(' · '), 'a space · a line break · a tab · the class without a name')
      is('and in a cell', [' ', '\n', '\t', '   ', '', null, ' x', 7].map(S.shown).join(' · '), 'space · line break · tab · spaces · no name · no name ·  x · 7')
    },
    'say: classes': () => {
      is('the sentence of the order', S.mixups(conf([2, 2, 97], [2, 0, 3], [0, 0, 20], [1, 1, 5]), birds), 'Of 100 rows that are Gentoo, 97 were found; the 3 others were taken for Adelie.')
      is('one other', S.mixups(conf([2, 2, 9], [2, 0, 1], [1, 0, 1], [1, 1, 20], [0, 0, 2]), birds), 'Of 21 rows that are Chinstrap, 20 were found; the other one was taken for Adelie.')
      is('two kinds of others', S.mixups(conf([2, 2, 9], [2, 0, 3], [2, 1, 2], [0, 0, 4], [1, 1, 1]), birds), 'Of 14 rows that are Gentoo, 9 were found; the 5 others were taken for Adelie (3) and Chinstrap (2).')
      is('one mistake', S.mixups(conf([0, 0, 9], [1, 0, 1], [2, 2, 3]), birds), 'There is one mistake: a row that is Chinstrap was taken for Adelie.')
      is('no mistake, one class missing', S.mixups(conf([0, 0, 9], [1, 1, 4]), birds), 'No mix-up: all 13 rows are in the right class. No row here is Gentoo, so nothing can be said about that class.')
      is('nobody found', S.mixups(conf([0, 1, 4], [1, 1, 4], [2, 2, 1]), birds), 'None of the 4 rows that are Adelie was found: they were taken for Chinstrap.')
      is('one row', S.mixups(conf([0, 0, 1]), birds), 'The only row is in the right class. No row here is Chinstrap and Gentoo, so nothing can be said about those classes.')
      const head = (...parts) => { const [y, p] = rows(...parts), h = S.headClasses(A.confusionOf(y, p, 3), A.duel(y, p, y.map(() => 0)), 0, birds); return [h.head, h.note].join(' | ') }
      is('a good model', head([0, 0, 29], [1, 1, 14], [2, 2, 23], [1, 0, 1]), 'Of 67 rows the model has not seen, it names 66 right. | Always answering Adelie would get 29 right.')
      is('all right', head([0, 0, 29], [1, 1, 20]), 'All 49 rows the model has not seen are named right. | Always answering Adelie would get 29 right.')
      is('luck', head([0, 0, 9], [1, 1, 2], [1, 0, 1]), 'Of 12 rows the model has not seen, it names 11 right. | Always answering Adelie would get 9 right. With so few rows a difference of 2 can be luck.')
      is('no better', head([0, 0, 9], [1, 0, 2]), 'Of 11 rows the model has not seen, it names 9 right. | Always answering Adelie would get 9 right, as many as the model. It is no better than that.')
      is('worse', head([0, 1, 20], [0, 0, 5], [1, 1, 1]), 'Of 26 rows the model has not seen, it names 6 right. | Always answering Adelie would get 25 right, which is 19 more. The model is worse than that.')
      is('none right', head([0, 1, 2]), 'Of 2 rows the model has not seen, none is named right. | Always answering Adelie would get all of them right, which is 2 more. The model is no better than that.')
      is('scores', S.classScores(conf([0, 0, 9], [1, 0, 3], [1, 1, 5], [2, 2, 4]), birds), 'Hardest to find is Chinstrap: 5 of 8 rows. When the model says Adelie, it is right in 9 of 12 cases.')
      is('all found', S.classScores(conf([0, 0, 9], [1, 1, 5]), birds), 'Every class is found completely, and no answer is wrong.')
      const T = A.thresholds([1, 1, 1, 0, 0], [0.9, 0.8, 0.3, 0.4, 0.1])
      is('roc', S.roc(T, 'Gentoo'), 'Take one row that is Gentoo and one that is not. In 83 of 100 such pairs the right one gets the higher probability.')
      is('roc, perfect', S.roc(A.thresholds([1, 0], [0.9, 0.1]), 'yes'), 'Take one row that is “yes” and one that is not. The right one always gets the higher probability.')
      is('roc, one class', S.roc(A.thresholds([0, 0], [0.9, 0.1]), 'Gentoo'), 'None of these rows is Gentoo, so there is nothing to tell apart.')
      is('roc, a coin', S.roc(A.thresholds([1, 0], [0.5, 0.5]), 'Gentoo'), 'Take one row that is Gentoo and one that is not. Which one gets the higher probability is like throwing a coin (50 of 100).')
      is('threshold', S.atCut(A.atThreshold(T, 0.35), 'Gentoo'), 'At 0.35 the model says Gentoo for 3 rows: 2 are right, 1 is not. It misses 1 of 3.')
      is('threshold too high', S.atCut(A.atThreshold(T, 1), 'Gentoo'), 'At 1 the model never says Gentoo. It misses 3 of 3.')
      is('threshold at 0.85', S.atCut(A.atThreshold(T, 0.85), 'Gentoo'), 'At 0.85 the model says Gentoo for 1 row: it is right. It misses 2 of 3.')
      const rng = makeRng(2), p = Float64Array.from({ length: 600 }, () => 0.5 + 0.5 * rng.next()), honest = p.map((v) => +(rng.next() < v)), sure = p.map(() => +(rng.next() < 0.6)), a = A.calibrationOf(honest, p), b = A.calibrationOf(sure, p)
      yes('honest probabilities pass', /Nothing speaks against/.test(S.calibration(a, A.calibrationLuck(p, a.error))))
      yes(`too sure is told: ${S.calibration(b, A.calibrationLuck(p, b.error))}`, /surer than it should be/.test(S.calibration(b, A.calibrationLuck(p, b.error))))
    },
    'say: numbers': () => {
      const y = [3000, 3200, 4000, 5000, 4500], r = A.residualsOf(y, [3100, 3200, 3900, 4400, 4500])
      is('head', Object.values(S.headNumbers(r, A.residualsOf(y, Array(5).fill(3940)), { sure: true }, mass)).join(' | '), 'On 5 rows the model has not seen, it is off by 160 g on average. | Always answering the mean would be off by 672 g.')
      is('no better', S.headNumbers(r, { mae: 100 }, { sure: true }, mass).note, 'Always answering the mean would be off by 100 g. The model is no better than that.')
      const line = Float64Array.from({ length: 20 }, (_, i) => i * 3e4), nearly = A.residualsOf(line, line.map((v) => v + 1e-9)), off = A.residualsOf(line, line.map((v) => v + 1))
      yes('rounding is no error, one is', nearly.exact && !off.exact && !A.residualsOf([2, 2], [2, 2.001]).exact && A.residualsOf([2, 2], [2, 2]).exact)
      is('right to the last digit', S.headNumbers(nearly, off, null, mass).head, 'On 20 rows the model has not seen, every answer is right to the last digit shown.'); is('and on the line', S.againstReal(nearly, line, line, String, mass), 'Every point lies on the line: each answer is right to the last digit shown.')
      is('exactly right', S.headNumbers(A.residualsOf(line, line), off, null, mass).head, 'On 20 rows the model has not seen, every answer is exactly right.')
      is('real against said', S.againstReal(r, y, [3100, 3200, 3900, 4400, 4500], (i) => `row ${i + 1}`, mass), 'The nearer a point is to the line, the better the answer. Farthest off is row 4: really 5,000 g, answered 4,400 g.')
      is('few errors', S.errors(r, mass), 'These are too few rows to see a shape.')
      is('normal with few rows', S.normal(A.normalPlot(r.r)), 'With 5 rows nobody can tell what shape the errors have.')
      const rng = makeRng(5), many = Array.from({ length: 300 }, () => rng.normal()), heavy = many.map((v) => v ** 3)
      yes('normal errors pass', /nothing speaks against/.test(S.normal(A.normalPlot(many)))); yes('heavy ends are told', /very large errors/.test(S.normal(A.normalPlot(heavy))))
      is('too low on the whole', S.errors(A.residualsOf(many.map((v) => v + 2), many.map(() => 0)), { target: 'y' }).split('. ')[1].replace(/[\d.]+/, '#'), 'On the whole they are # too low.')
      const x = Float64Array.from({ length: 200 }, (_, i) => i), bent = A.errorsAlong(x, x.map((v) => (v > 150 ? 50 : -10) + many[v % 300])); yes(`a place not learned: ${S.along(bent, 'age (years)', mass)}`, /^Around [\d.]+ years of “age” the answers are [\d.]+ g too low on average/.test(S.along(bent, 'age (years)', mass)))
      yes('noise is called nothing', /stay around 0/.test(S.along(A.errorsAlong(x, x.map((v) => many[v])), 'age', mass, 5)))
      is('worst number', S.worst(A.worstOf({ y, p: [3100, 3200, 3900, 4400, 4500] }), mass, (i) => `row ${i + 1}`), 'Row 4 is the worst: really 5,000 g, answered 4,400 g.')
      is('worst class', S.worst(A.worstOf({ y: [1, 0], p: [0, 0], P: [0.93, 0.07, 0, 1, 0, 0], k: 3 }), birds, (i) => `row ${i + 1}`, 1), 'The only mistake: row 1 is Chinstrap, the model said Adelie, and was 93% sure.')
      is('no mistake', S.worst([], birds, () => ''), 'There is no mistake to show.')
    },
    'say: columns and rows': () => {
      const c = (j, mean, sd = 0.002) => ({ j, mean, sd, drops: [] })
      is('importance', S.importance({ base: 0.98, columns: [c(0, 0.32, 0.02), c(1, 0.001)] }, birds, 'class'), 'The model leans most on “bill length”: with that column shuffled it loses 32 points of accuracy. The other one hardly matters.')
      is('importance of numbers', S.importance({ base: -160, columns: [c(0, 480, 20), c(1, 90, 5)] }, mass, 'number'), 'The model leans most on “bill length”: with that column shuffled its answers are off by 640 g instead of 160 g.')
      is('nothing matters', S.importance({ base: 0.5, columns: [c(0, 0.001), c(1, 0)] }, birds, 'class'), 'No single column matters much: shuffling any of them changes hardly anything.')
      yes('twins are told', /say nearly the same/.test(S.importance({ base: 0.9, columns: [c(0, 0.1, 0.01), c(1, 0.05, 0.01)] }, birds, 'class', [{ a: 0, b: 1 }])))
      const dep = (at, m) => ({ at, means: [m], singles: [] })
      is('rises', S.dependence(dep([32, 45, 58], [0.03, 0.4, 0.91]), 'bill length (mm)', birds, 'Gentoo'), 'When “bill length” goes from 32 mm to 58 mm and nothing else changes, the probability of Gentoo rises from 3% to 91% on average.')
      is('a hill', S.dependence(dep([32, 45, 58], [0.03, 0.78, 0.1]), 'bill length (mm)', birds, 'Chinstrap'), 'The probability of Chinstrap is highest where “bill length” is 45 mm (78% on average) and lowest where it is 32 mm (3%).')
      is('flat', S.dependence(dep([1, 2], [3000, 3001]), 'bill length (mm)', mass), 'Whatever “bill length” is, the answer stays about the same.'); is('a constant', S.dependence(dep([1], [3000]), 'bill length (mm)', mass), 'The column “bill length” never changes, so it can\'t change the answer.')
      is('a class column', S.dependence(dep([0, 1], [3000, 4000]), 'island', { target: 'body mass (g)', options: ['Dream', 'Biscoe'] }), 'The answer is highest for Biscoe (4,000 g) and lowest for Dream (3,000 g).')
      is('a share of answers', S.dependence(dep([32, 58], [0.03, 0.91]), 'bill length (mm)', { ...birds, share: true }, 'Gentoo'), 'When “bill length” goes from 32 mm to 58 mm and nothing else changes, the share of Gentoo rises from 3% to 91% on average.')
      const pull = (name, pull, more = {}) => ({ name, pull, ...more }), w = { real: 1, said: 0 }
      is('looks like the other class', S.looksLike([pull('bill length (mm)', 1.2), pull('body mass (g)', -0.5)], w, birds), 'In 1 of 2 columns it looks more like Adelie than like Chinstrap, above all in “bill length”.')
      is('in every column', S.looksLike([pull('bill length (mm)', 1.2), pull('body mass (g)', 0.5)], w, birds), 'In every column it looks more like Adelie than like Chinstrap, above all in “bill length”.')
      is('one column', S.looksLike([pull('x', 1)], w, birds), 'It looks more like Adelie than like Chinstrap.')
      is('in no column', S.looksLike([pull('x', -1), pull('y', 0)], w, birds), 'In no single column does it look more like Adelie than like Chinstrap.')
      is('unusual', S.unusual([pull('bill length (mm)', 2.41), pull('island', 9, { s: { options: ['a'] } }), pull('body mass (g)', 1.9)]), 'Unusual here: “bill length”, 2.4 times the usual distance from the mean.')
      is('nothing unusual', S.unusual([pull('x', 1)]), 'No value of this row is unusual by itself.')
      const lit = (...on) => ({ columns: Array.from({ length: 64 }, (_, j) => ({ j, mean: on.includes(j) ? 0.1 : 0, sd: 0 })) })
      is('a picture, the middle', S.pixels(lit(27, 28, 35, 36), [8, 8]), '100% of what it leans on lies in the middle quarter of the picture. Shuffling 60 of 64 places changes nothing.')
      is('two corners are not the middle', S.pixels(lit(0, 63), [8, 8]), 'What it leans on is spread over the picture. Shuffling 62 of 64 places changes nothing.')
      is('above', S.pixels(lit(0, 7, 8, 63), [8, 8]), '75% of what it leans on lies in the upper half of the picture. Shuffling 60 of 64 places changes nothing.')
      is('no place', S.pixels(lit(), [8, 8]), 'No single place matters much: with any one of them shuffled it is nearly as good as before.')
      const pt = (size, train, test, testSd = 0.005) => ({ size, train, test, testSd, trainSd: 0, tries: 3 })
      is('more rows help', S.learning([pt(10, 1, 0.71, 0.05), pt(60, 0.99, 0.85), pt(266, 0.98, 0.97)], { noise: 0.01 }), 'With 10 rows the accuracy on new rows is 71%, with 266 it is 97%. It was still getting better at the end, so more rows would probably help.')
      is('with the unit of the answer', S.learning([pt(16, 1, 12.51), pt(375, 1.9, 5.02), pt(824, 2.88, 3.95)], { form: 'number', up: false, noise: 0.2, score: 'mean error', target: 'strength (MPa)' }), 'With 16 rows the mean error on new rows is 12.5 MPa, with 824 it is 3.95 MPa. It was still getting better at the end, so more rows would probably help.')
      is('they do not', S.learning([pt(10, 1, 0.71, 0.05), pt(130, 1, 0.9), pt(266, 1, 0.9)], { noise: 0.01 }), 'With 10 rows the accuracy on new rows is 71%, with 266 it is 90%. The last rows brought no clear gain. More rows like these would hardly help; other columns or another model might. On the rows it learned from it reaches 100%: it knows them better than it understands the rest.')
      is('curves', S.curves({ steps: [0, 1, 2, 3, 4, 5], loss: [1.1, 0.5, 0.1, 0.08, 0.08, 0.08], settled: 3, best: -1 }), 'The loss fell from 1.1 to 0.08, and hardly changes after step 3 of 5.')
      yes('a finished tree needs no more steps', !/more steps/.test(S.curves({ steps: [0, 1, 2, 3, 4, 5], loss: [9, 8, 7, 6, 5, 4], settled: 5, best: -1, more: false }))); yes('nor does a loss of 0', !/more steps/.test(S.curves({ steps: [0, 1, 2, 3, 4, 5], loss: [9, 8, 7, 6, 5, 0], settled: 5, best: -1 }))); yes('others may', /more steps may help/.test(S.curves({ steps: [0, 1, 2, 3, 4, 5], loss: [9, 8, 7, 6, 5, 4], settled: 5, best: -1 })))
      is('down to rounding', S.curves({ steps: [0, 1, 2], loss: [1.39e9, 5, 4.74e-22], settled: 2, best: -1 }), 'The loss fell from 1.39·10⁹ to zero, as near as these numbers can show.')
      is('learned too long', S.curves({ steps: [0, 10, 20, 30], loss: [1, 0.5, 0.2, 0.1], held: [1, 0.6, 0.7, 0.9], settled: 3, best: 1 }), 'The loss fell from 1 to 0.1. On held-out rows step 10 was best. After it the model only got better on rows it already knew.')
      is('small parts', [0, 1, 9, 30, 50].map((n) => S.small(n, { classes: true })).join(' | '), 'No rows were held back, so these numbers say nothing about new rows. | Only 1 row was held back. That is too few to judge a model. | Only 9 rows were held back. That is too few to judge a model. | Only 30 rows were held back, and one mistake more or less is 3.3 points. Take the numbers as a rough hint. | ')
    },
    'say: groups': () => {
      const X = Float64Array.from([0, 0.1, 0.2, 5, 5.1, 9]), s = A.finish(A.silhouetteOf(X, 6, 1, [0, 0, 0, 1, 1, 2]))
      is('head', Object.values(S.headGroups(s)).join(' | '), 'The model found 3 groups in 6 rows. | They are clearly apart.'); is('sizes', S.sizes(s), 'The largest is Group 1 with 3 rows, the smallest Group 3 with 1 row.')
      is('one group', Object.values(S.headGroups(A.finish(A.silhouetteOf(X, 6, 1, new Float64Array(6))))).join(' | '), 'All 6 rows are in one group. | There is nothing to compare it with.')
      is('only noise', S.headGroups(A.finish(A.silhouetteOf(X, 6, 1, new Float64Array(6).fill(-1)))).head, 'No group was found in 6 rows.')
      const kn = (...counts) => ({ ids: [0, 1, 2], counts, sum: counts.map((c) => c.reduce((a, b) => a + b, 0)) })
      is('known classes', S.knownClasses(kn([0, 22, 124, 0], [0, 63, 5, 0], [119, 0, 0, 0]), birds.classes, 0.8), 'The groups follow the classes, with some rows elsewhere. Least together is Adelie: 124 of 146 rows lie in Group 3.')
      is('the same as the classes', S.knownClasses(kn([5, 0, 0, 0], [0, 6, 0, 0], [0, 0, 7, 0]), birds.classes, 1), 'The groups are nearly the same as the classes. Every class lies in one group of its own.')
      is('two classes in one group', S.knownClasses(kn([5, 0, 0, 0], [6, 1, 0, 0], [0, 0, 7, 0]), birds.classes, 0.55), 'The groups follow the classes, with some rows elsewhere. Some classes share a group.')
      is('one of two', S.knownClasses(kn([1, 0, 0, 1], [0, 6, 0, 0], [0, 0, 7, 0]), birds.classes, NaN), 'Least together is Adelie: 1 of 2 rows lies in Group 1.')
      is('no groups', S.knownClasses({ ids: [], counts: [[3]], sum: [3] }, ['a'], 0), 'There is nothing to compare.')
      is('elbow', S.elbow([1, 2, 3, 4, 5], A.elbowOf([1, 2, 3, 4, 5], [100, 40, 8, 6, 5]), [NaN, 0.5, 0.8, 0.6, 0.5]), 'The curve bends at 3 groups: beyond that, more groups bring little. The silhouette is highest there too.')
      is('no elbow', S.elbow([1, 2, 3], A.elbowOf([1, 2, 3], [3, 2, 1])), 'The curve has no clear bend, so it does not say how many groups there are.')
    },
    'say: the table': async () => {
      const look = async (id) => A.finish(A.lookAt(await loadSet(id))), p = await look('penguins'), w = await look('wine')
      is('penguins', S.table(p), '333 rows and 4 columns of numbers. The answer is “species”, one of 3 classes. Nothing is missing.')
      const towns = ['N', 'S', 'E'], mixed = [{ name: 'size', kind: 'number' }, { name: 'rooms', kind: 'number' }, ...towns.map((k) => ({ name: `town = ${k}`, kind: 'number', of: 'town' }))]
      const made = (columns, row, n = 60) => A.finish(A.lookAt({ X: Float64Array.from(Array.from({ length: n }, (_, i) => row(i)).flat()), y: null, n, d: columns.length, columns })), hot = (i) => towns.map((_, k) => +(i % 3 === k)), sizes = Array.from({ length: 60 }, (_, i) => 40 + ((i * 37) % 60))
      const flats = made(mixed, (i) => [sizes[i], 1 + (i % 5), ...hot(i)]), first = (L) => S.table(L).split('.')[0]
      is('the columns of the visitor are counted', S.table(flats), '60 rows and 3 columns, 2 of numbers and 1 of categories. There is no answer to predict, only rows to compare. Nothing is missing.')
      is('only categories', first(made(mixed.slice(2), hot)), '60 rows and 1 column of categories'); is('with dates', first(made([...mixed, { name: 'day', kind: 'number', unit: 'date' }], (i) => [sizes[i], 1 + (i % 5), ...hot(i), i])), '60 rows and 4 columns, 2 of numbers, 1 of categories and 1 of dates')
      is('two columns of one name stay two', S.ownColumns([{ name: 'a', kind: 'number' }, { name: 'a', kind: 'number' }]).length, 2)
      is('a category is yes or no', S.spread(flats.columns[2]), 'Yes in 33% of the rows, no in the others.'); yes(`categories of one column are no pair: ${S.bonds(flats)}`, !/“town = .” and “town = .”/.test(S.bonds(flats))); is('one column of categories', S.bonds(made(mixed.slice(2), hot)), 'With one column there is nothing to compare.')
      const sexes = made([mixed[0], ...['a', 'b'].map((k) => ({ name: `sex = ${k}`, kind: 'number', of: 'sex' }))], (i) => [sizes[i], +(i % 5 < 2), +(i % 5 >= 2)]); is('no advice to drop a category', S.notes(sexes).filter((n) => n.act === 'drop').length, 0); yes(`scales name the column: ${S.notes(sexes).find((n) => n.id === 'scales')?.title}`, /^“size” is spread about \d+ times as wide as the yes or no columns of “sex”\.$/.test(S.notes(sexes).find((n) => n.id === 'scales')?.title))
      is('balance', S.balance(p), 'Most common is Adelie with 44% of the rows, rarest Chinstrap with 20%. Always answering Adelie would be right in 44% of the rows. A model has to beat that.')
      is('bonds', S.bonds(p), 'The columns “flipper length” and “body mass” rise together clearly (0.87). That is the strongest pair.')
      const twin = A.finish(A.lookAt({ X: Float64Array.from({ length: 40 }, (_, i) => (i % 2 ? 2 : 1) * (i >> 1)), y: null, n: 20, d: 2, columns: ['a', 'b'] }))
      yes(`a copy is exact: ${S.bonds(twin)}`, /^The columns “a” and “b” rise together exactly \(1\)\.$/.test(S.bonds(twin)))
      is('penguins have nothing strange but their scales', S.notes(p).map((n) => n.id).join(), 'scales'); yes('wine has to be scaled', S.notes(w).some((n) => n.id === 'scales' && n.act === 'scale'))
      for (const id of ['line', 'curve', 'counts', 'blobs', 'xor', 'iris', 'wine', 'breast-cancer', 'digits', 'series', 'ratings', 'strays', 'moons']) {
        const L = await look(id)
        for (const t of [S.table(L), L.balance ? S.balance(L) : 'None.', S.bonds(L), S.toAnswer(L), ...L.columns.slice(0, 5).map(S.spread), ...S.notes(L).flatMap((n) => [n.title, n.advice])]) good(t, id)
        yes(`${id}: no false alarm (${S.notes(L).filter((n) => n.weight === 'stop').map((n) => n.title)})`, !S.notes(L).some((n) => n.weight === 'stop'))
      }
    },
    'say: odd cases': () => {
      const rng = makeRng(11), names = ['Adelie', '3', 'no', '', 'A very long name of a class that somebody typed (again)', 'x'], cols = ['bill (mm)', 'x', '', '100%', 'weight (kg)']
      for (let t = 0; t < 3000; t++) {
        const n = rng.pick([1, 2, 3, 5, 12, 40, 90]), k = 2 + rng.int(4), classes = rng.shuffle([...names]).slice(0, k), only = rng.next() < 0.2 ? rng.int(k) : -1, skill = rng.next()
        const y = Float64Array.from({ length: n }, () => (only >= 0 ? only : rng.int(k))), p = y.map((v) => (rng.next() < skill ? v : rng.int(k))), P = new Float64Array(n * k), ctx = { classes, columns: cols, target: rng.pick(cols) || 'y' }
        for (let i = 0; i < n; i++) { const sure = 1 / k + rng.next() * (1 - 1 / k); for (let c = 0; c < k; c++) P[i * k + c] = c === p[i] ? sure : (1 - sure) / (k - 1) }
        const c = A.confusionOf(y, p, k), g = rng.int(k), h = S.headClasses(c, A.duel(y, p, y.map(() => g)), g, ctx), T = A.thresholds(y.map((v) => +(v === 0)), A.probabilityOf(P, k, 0)), sure = A.certainty(y, P, k), q = A.calibrationOf(sure.right, sure.p), row = (i) => `row ${i + 1}`, list = A.worstOf({ y, p, P, k })
        for (const s of [h.head, h.note, S.mixups(c, ctx), S.classScores(c, ctx), S.roc(T, classes[0]), S.atCut(A.atThreshold(T, rng.next()), classes[0]), S.calibration(q, rng.next()), S.worst(list, ctx, row, n - c.hits), S.range(A.shareRange(c.hits, n))]) good(s, `classes ${t}`)
        const real = y.map((v) => (rng.next() < 0.1 ? 0 : v * 10 ** rng.int(6) + rng.normal())), same = rng.next() < 0.1, said = same ? real : real.map((v) => v + rng.normal() * skill), r = A.residualsOf(real, said), m = A.residualsOf(real, real.map(() => 2)), N = { ...ctx, classes: null }, hn = S.headNumbers(r, m, A.duel(real, said, real.map(() => 2), { classes: false }), N), x = y.map(() => rng.int(5)), e = A.errorsAlong(x, r.r)
        for (const s of [hn.head, hn.note || 'None.', S.errors(r, N), S.normal(A.normalPlot(r.r)), S.againstReal(r, real, said, row, N), S.along(e, cols[rng.int(5)] || 'x', N), S.worst(A.worstOf({ y: real, p: said }), N, row), S.explained(r.r2, N.target)]) good(s, `numbers ${t}`)
        const X = Float64Array.from({ length: n * 2 }, () => (rng.next() < 0.1 ? NaN : rng.int(4))), L = A.finish(A.lookAt({ X, y: rng.next() < 0.5 ? y : real, n, d: 2, columns: ['a', { name: 'b', kind: 'class', classes: ['u', 'v', 'w', 'z'] }], ...(rng.next() < 0.5 ? {} : {}), classes: null, target: ctx.target }))
        for (const s of [S.table(L), S.bonds(L), S.toAnswer(L), ...L.columns.map(S.spread), ...S.notes(L).flatMap((o) => [o.title, o.advice])]) good(s, `table ${t}`)
        const M = A.finish(A.lookAt({ X, y, n, d: 2, columns: ['a', 'b'], classes, target: ctx.target })); for (const s of [S.table(M), S.balance(M), ...S.notes(M).flatMap((o) => [o.title, o.advice])]) good(s, `table with classes ${t}`)
        const Z = X.map((v) => v || 0), labels = y.map((v) => (rng.next() < 0.1 ? -1 : v)), w = A.finish(A.silhouetteOf(Z, n, 2, labels)), hg = S.headGroups(w)
        for (const s of [hg.head, hg.note || 'None.', S.silhouette(w), S.sizes(w)]) good(s, `groups ${t}`)
        const gm = A.groupMeans(Z, n, 2, labels); if (gm.ids.length) good(S.groupTraits(gm, { columns: ['a', 'b'] }, undefined, 0), `traits ${t}`)
      }
    },
  }
}
