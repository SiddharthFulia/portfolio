// Several runs beside each other (src/ml/ui/analysis/runs.js and its sentences): real runs, and the cases where nothing may be ranked. Run by test-analysis.mjs.
import { runModel } from '../../src/ml/core/run.js'
import { scoresOf } from '../../src/ml/ui/analysis/facts.js'
import { compareRuns, curvesBeside, differences, runOf, scoreRows, settingText } from '../../src/ml/ui/analysis/runs.js'
import * as S from '../../src/ml/ui/analysis/say.js'

export default ({ A, is, yes, same, loadSet, makeRng }) => {
  const model = async (slug) => (await import(`../../src/ml/models/${slug}/model.js`)).default
  const train = async (slug, data, name, options = {}) => {
    const m = await model(slug), frames = [], run = runModel(m, { data, seed: 1, look: false, onFrame: (f) => frames.push({ step: f.step, values: f.values }), ...options }), result = await run.result
    return runOf({ job: { slug, data, params: result.params, way: result.way, seed: result.seed, where: 'browser' }, frames, result }, { id: name, name, title: m.slug, task: m.task, at: 1 })
  }
  const word = (t, where) => yes(`${where}: “${t}”`, typeof t === 'string' && /^[A-Z“]/.test(t) && /[.]$/.test(t) && !/NaN|undefined|null|Infinity| {2}|\b1 (rows|fewer rights)\b/.test(t))
  return {
    'runs: classes': async () => {
      const moons = await loadSet('moons'), a = await train('logistic-regression', moons, 'Line'), b = await train('k-nearest-neighbours', moons, 'Neighbours'), c = await train('k-nearest-neighbours', moons, 'Many neighbours', { params: { k: 41 } }), C = compareRuns([a, b, c]), { head, note } = S.runsHead(C)
      const right = (r) => r.held.truth.filter((v, i) => v === r.held.predictions[i]).length, top = Math.max(...[a, b, c].map(right))
      yes('the best one has the most right', right(C.best.run) === top && C.best.rank === 1 && C.alike && C.same); word(head, 'head'); word(note, 'note'); yes(`the head names it (${head})`, head.includes(C.best.run.name))
      const d = A.duel(a.held.truth, C.best.run.held.predictions, C.next.run.held.predictions); is('the same test for luck', [C.duel.onlyA, C.duel.onlyB, C.duel.sure].join(), [d.onlyA, d.onlyB, d.sure].join()); yes('and the sentence follows it', /larger than chance/.test(note) === (d.sure && C.best.value !== C.next.value))
      yes('a run is plain data', JSON.stringify(JSON.parse(JSON.stringify(b))).length < 60000 && b.curves.step.length <= 300)
      const rows = differences([a, b], { 'logistic-regression': await model('logistic-regression'), 'k-nearest-neighbours': await model('k-nearest-neighbours') }); is('different models: the model and the way, and nothing that was left as it comes', rows.map((r) => r.id).filter((i) => i !== 'ms').join(), 'model,way')
      const two = differences([b, c], { 'k-nearest-neighbours': await model('k-nearest-neighbours') }); same('the same model: only the setting that differs', two.filter((r) => r.id !== 'ms').map((r) => r.cells), [['5', '41']].map((l) => l.map(Number))); is('with its name', two[0].label === 'Training time' ? two[1].label : two[0].label, 'Neighbours')
      is('names from ids, before the model is here', differences([b, c]).find((r) => r.id === 'p-k').label, 'K')
      const table = scoreRows([a, b, c], C); yes('one or more best in each row of scores', table.filter((r) => !r.id.endsWith('-seen')).every((r) => r.cells.some((x) => x.best) || new Set(r.cells.map((x) => x.text)).size === 1)); is('the main score is first, and the rows it knows are last', `${table[0].id} ${table.at(-1).id}`, 'accuracy accuracy-seen'); yes('no best on rows it knows', table.at(-1).cells.every((x) => !x.best))
      const other = await train('logistic-regression', moons, 'Other rows', { seed: 2 }), D = compareRuns([a, other]); yes('other rows are told', !D.same && /not measured on the same rows/.test(S.runsHead(D).note)); word(S.runsHead(D).note, 'other rows')
      const twice = S.runsHead(compareRuns([a, { ...a, id: 'again', name: 'Again' }], 'again')); is('the same training twice', twice.head.replace(/[\d.]+%/, '#'), '“Again” and “Line” are the same training twice: # right.'); yes('and no advice to choose', !/Choose/.test(twice.note))
      yes('another seed is another training', !compareRuns([a, { ...a, id: 'again', seed: 99 }]).twice); yes('other answers too', !compareRuns([a, { ...a, id: 'again', held: { ...a.held, predictions: a.held.predictions.map((v, i) => (i ? v : 1 - v)) } }]).twice)
      const draw = compareRuns([a, { ...a, id: 'again', name: 'Again', params: { ...a.params, rate: 0.123 } }], 'again'); is('a draw', S.runsHead(draw).head.replace(/[\d.]+%/, '#'), '“Again” and “Line” are equally good: # right.'); is('and the chosen one wins it', draw.best.run.id, 'again')
      const birds = await train('logistic-regression', await loadSet('penguins'), 'Birds'), no = compareRuns([a, birds]); yes('different tables are not ranked', !no.alike && !no.best && no.list.every((e) => !e.rank) && /can't be ranked/.test(S.runsHead(no).head)); yes('and no score is marked', scoreRows([a, birds], no).every((r) => r.cells.every((x) => !x.best)))
      for (const e of C.list) if (e !== C.best) yes(`behind: ${S.behind(e, C.best, C)}`, /^(equally good|\d+ fewer right, (can be luck|more than luck))$/.test(S.behind(e, C.best, C)))
    },
    'runs: numbers and groups': async () => {
      const stone = await loadSet('concrete'), a = await train('linear-regression', stone, 'Line'), b = await train('gradient-boosting', stone, 'Trees'), C = compareRuns([a, b], null, { target: a.data.target }), { head, note } = S.runsHead(C)
      is('boosting is best', C.best.run.name, 'Trees'); yes(`for sure (${note})`, C.duel.sure && /larger than chance/.test(note)); yes(`with its unit (${head})`, /^“Trees” is best: off by [\d.]+ MPa on average\.$/.test(head)); yes(`behind: ${S.behind(C.list[0], C.best, C, a.data.target)}`, /^[\d.]+ MPa more, more than luck$/.test(S.behind(C.list[0], C.best, C, a.data.target)))
      const strays = await loadSet('strays'), scoreNames = scoresOf((await import('../../src/ml/models/isolation-forest/model.js')).default), w = [await train('isolation-forest', strays, 'One'), await train('isolation-forest', strays, 'Two', { seed: 2 })], own = scoreRows(w, compareRuns(w, null, { scoreNames }), { scoreNames })
      for (const id of Object.keys(w[0].scores.test ?? w[0].scores.train)) { const row = own.find((r) => r.id === id); yes(`a score of the model's own, ${id}, stands beside under its name`, !!row && row.label === scoreNames[id].label && row.cells.every((c) => /\d/.test(c.text)) && (scoreNames[id]?.form !== 'percent' || row.cells.every((c) => c.text.endsWith('%')))) }
      const birds = await loadSet('penguins'), g = await train('k-means', birds, 'Three', { params: { k: 3 } }), h = await train('k-means', birds, 'Five', { params: { k: 5 } }), G = compareRuns([g, h]); is('groups go by the silhouette', G.score.id, 'silhouette'); word(S.runsHead(G).head, 'groups'); yes('which is not called luck', /clearly the groups are apart/.test(S.runsHead(G).note) && !/luck/.test(S.runsHead(G).note))
    },
    'runs: curves and settings': () => {
      const run = (name, model, loss, more = {}) => ({ id: name, name, model, kind: 'class', data: { title: 't' }, scores: { train: {}, test: null }, curves: { step: loss.map((_, i) => i), loss }, ...more }), one = curvesBeside([run('a', 'm', [2, 1, 0.5]), run('b', 'm', [3, null, 1])], ['a', 'b']), two = curvesBeside([run('a', 'm', [2, 1, 0.5]), run('b', 'n', [30, 20, 10])], ['a', 'b'])
      yes('one model: the losses as they are', one.raw); same('gaps are left out', one.lines[1].y, [3, 1]); yes('two models: not the same loss', !two.raw); same('from 1 to 0', two.lines.map((l) => [l.y[0], l.y.at(-1), l.x.at(-1)]), [[1, 0, 1], [1, 0, 1]]); yes('said so', /not how good it is/.test(S.curvesOfRuns(two)))
      const solved = curvesBeside([run('a', 'm', [2, 1]), run('b', 'linear-regression', [5, 7, 0], { way: 'exact' }), run('c', 'm', [3, 1])], ['a', 'b', 'c']); yes('a way that solves at once has no curve, and the others stay comparable', solved.raw && solved.lines.map((l) => l.label).join() === 'a,c'); is('said so', S.noCurve(solved.without), '“b” works its answer out at once, so it has no curve.'); is('nothing to say', S.noCurve([]), '')
      yes('one curve alone is none', curvesBeside([run('a', 'm', [2, 1]), run('b', 'm', [])], ['a', 'b']) === null)
      const none = compareRuns([run('a', 'm', [2, 1]), run('b', 'm', [2, 1])]); yes('no scores, no best', !none.best && /Hold back/.test(S.runsHead(none).note)); is('nobody was measured', none.list[0].text, 'not measured')
      const half = compareRuns([run('a', 'm', [2, 1], { scores: { test: { accuracy: 0.9 } } }), run('b', 'm', [2, 1])]); is('only one was', S.runsHead(half).head, 'Only “a” has a score to compare: 90% right.')
      is('settings', [[{ kind: 'switch' }, true], [{ kind: 'choice', choices: [['x', 'The x']] }, 'x'], [null, 0.001], [null, 12000], [null, [8, 4]], [null, null]].map(([p, v]) => settingText(p, v)).join(' | '), 'on | The x | 0.001 | 12,000 | 8, 4 | as it comes')
      is('times', [0.3, 412, 12345, 200000, NaN].map(S.time).join(' | '), '0.001 s | 0.41 s | 12 s | 3 min 20 s | –')
      const rng = makeRng(3)
      for (let t = 0; t < 1500; t++) {
        const n = rng.pick([1, 2, 7, 40]), truth = Float64Array.from({ length: n }, () => rng.int(3)), many = 2 + rng.int(5), rows = Int32Array.from({ length: n }, (_, i) => i)
        const runs = Array.from({ length: many }, (_, i) => { const p = truth.map((v) => (rng.next() < 0.6 ? v : rng.int(3))), acc = p.filter((v, j) => v === truth[j]).length / n; return run(`run ${i}`, rng.pick(['m', 'n']), [rng.next(), rng.next() - 0.5, rng.next()], { scores: { train: { accuracy: 1 }, test: rng.next() < 0.1 ? null : { accuracy: acc } }, held: rng.next() < 0.1 ? null : { rows: rng.next() < 0.2 ? rows.map((v) => v + 1) : rows, truth, predictions: p } }) })
        const C = compareRuns(runs), h = S.runsHead(C); word(h.head, `odd ${t}`); word(h.note, `odd ${t}`); for (const e of C.list) if (e.rank && e !== C.best) yes(`odd ${t}: ${S.behind(e, C.best, C)}`, !/NaN|undefined/.test(S.behind(e, C.best, C))); const c = curvesBeside(runs, [...'abcdefgh']); if (c) word(S.curvesOfRuns(c), `odd ${t}`)
      }
    },
  }
}
