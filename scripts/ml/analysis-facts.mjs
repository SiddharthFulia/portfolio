// What a run is judged by (src/ml/ui/analysis/facts.js), for a real run of every model on the data its page begins with: the kind of task is
// known, the numbers are those of the run, and every sentence can be read. Run by test-analysis.mjs; `node scripts/ml/test-analysis.mjs facts` alone.
import { readdirSync, readFileSync } from 'node:fs'
import { readable } from '../../src/ml/core/fit.js'
import { problemWith, runModel } from '../../src/ml/core/run.js'
import { AT_ONCE, curvesOf, factsOf, heldOf } from '../../src/ml/ui/analysis/facts.js'
import { percent } from '../../src/ml/ui/parts/percent.js'

const MODELS = new URL('../../src/ml/models/', import.meta.url), TRY = ['penguins', 'auto-mpg', 'blobs', 'flats', 'moons', 'messages', 'series', 'ratings', 'digits']

export default ({ A, is, yes, same, loadSet }) => {
  const word = (text, where) => yes(`${where} says “${text}”`, typeof text === 'string' && text.length > 3 && !/NaN|undefined|null|Infinity|\[object| {2}|“”/.test(text) && /^[A-Z“\d]/.test(text))
  const train = async (model, data, options = {}) => {
    const frames = [], run = runModel(model, { data, seed: 1, look: false, budget: { ms: 1500 }, onFrame: (f) => frames.push({ step: f.step, values: f.values }), ...options })
    return { result: await run.result, frames }
  }
  return {
    'facts: ways that solve at once': async () => {
      for (const [slug, ways] of Object.entries(AT_ONCE)) { const model = (await import(new URL(`${slug}/model.js`, MODELS))).default, there = model.ways.map((w) => w.id); if (ways !== true) for (const w of ways) yes(`${slug} has the way ${w}`, there.includes(w)) }
    },
    'facts: every model': async () => {
      const kinds = {}
      for (const slug of readdirSync(MODELS).filter((s) => !s.startsWith('_')).sort()) {
        const load = async (file) => { try { return (await import(new URL(`${slug}/${file}.js`, MODELS))).default } catch (e) { if (e.code === 'ERR_MODULE_NOT_FOUND') return null; throw e } }
        const model = await load('model'), page = await load('page')
        if (!model) continue
        const first = [page?.data?.[0], page?.data?.first, ...TRY].map((s) => s?.id ?? s).filter((s) => typeof s === 'string')
        let data = null
        if (model.needs) for (const id of first) { try { const d = await loadSet(id); if (!problemWith(model, d)) { data = d; break } } catch { /* not a table of its own */ } }
        let out
        try { out = await train(model, data) } catch (e) { yes(`${slug} on ${data?.id ?? 'nothing'} runs: ${e.message}`, /time|memory|needs/i.test(e.message)); continue }
        const f = factsOf({ model, data, result: out.result }), where = `${slug} on ${data?.id ?? 'no data'}`
        kinds[f.kind] = (kinds[f.kind] ?? 0) + 1
        word(f.head, where); if (f.note) word(f.note, where); if (f.small) word(f.small, where)
        for (const s of f.scores) { yes(`${where}: ${s.id} has a name and a text (${s.label}, ${s.text})`, !!s.label && !!s.text && !/NaN|undefined/.test(s.text + s.label + (s.than?.text ?? ''))); word(s.say || 'None', `${where}, ${s.id}`) }
        const want = { classification: 'class', regression: 'number', clustering: 'groups' }[model.task]
        if (want && out.result.scores.train && Object.keys(out.result.scores.train).length) is(`${where}: the kind`, f.kind, model.needs?.y === 'either' ? (data.classes ? 'class' : 'number') : want)
        if (f.kind === 'class' && f.c) {
          const s = out.result.scores.test ?? out.result.scores.train
          if (s.accuracy !== undefined) same(`${where}: right answers`, f.c.accuracy, s.accuracy, 1e-9)
          yes(`${where}: held back`, f.held === (out.result.rows.test.length > 0)); yes(`${where}: the class looked at is there`, f.c.each[f.focus]?.rows > 0)
        }
        if (f.kind === 'number' && f.r && out.result.scores.test?.mae !== undefined) same(`${where}: mean error`, f.r.mae, out.result.scores.test.mae, 1e-9)
        for (const s of f.scores) is(`${where}: the name of ${s.id} is written as everywhere else`, s.label, readable(s.label))
        const { steps, values } = curvesOf(out.frames); for (const id in values) yes(`${where}: the curve ${id} has a place for every step`, values[id].length === steps.length)
      }
      yes(`models of every kind were seen (${Object.entries(kinds).map((e) => e.join(' ')).join(', ')})`, kinds.class > 5 && kinds.number > 5 && kinds.groups > 2)
    },
    // A yardstick or a score of our own may stand in the panel only where the answers of the model are answers to y.
    'facts: no borrowed yardstick': async () => {
      const seen = [], with1 = [], count = (list) => { const m = new Map(); for (const v of list) m.set(v, (m.get(v) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1])[0] }
      for (const slug of readdirSync(MODELS).filter((s) => !s.startsWith('_')).sort()) {
        const model = await import(new URL(`${slug}/model.js`, MODELS)).then((m) => m.default, () => null), page = model && await import(new URL(`${slug}/page.js`, MODELS)).then((m) => m.default, () => null)
        if (!model || (model.needs?.y ?? 'none') !== 'none') continue
        const sets = model.needs ? [] : [null]
        for (const id of model.needs ? page?.stage?.sets ?? [] : []) { try { const d = await loadSet(id); if (d.n <= 100000 && !problemWith(model, d)) sets.push(d) } catch { /* not a table of its own */ } }
        seen.push(slug)
        for (const data of sets) {
          let result; try { result = (await train(model, data, { budget: { ms: 250 } })).result } catch { continue }
          const own = result.scores?.test ?? result.scores?.train ?? {}, where = `${slug} on ${data?.id ?? 'no data'}`
          for (const [how, f] of [['with its model', factsOf({ model, data, result })], ['without', factsOf({ task: model.task, data, result })]]) {
            for (const s of f.scores) if (s.id !== 'groups') {
              yes(`${where}, ${how}: ${s.id} is a score of the run`, s.id in own || (f.kind === 'class' && ['f1', 'auc', 'logLoss'].includes(s.id)))
              if (s.id in own) same(`${where}, ${how}: ${s.id}`, s.value, own[s.id], slug === 'markov-chain' ? 0.002 : 1e-9) // the chain leaves out the last row, which nothing follows
            }
            const main = f.scores.find((s) => s.than); if (!main) continue
            with1.push(`${slug} ${data.id}`); const rows = result.rows.test.length ? result.rows.test : result.rows.train, often = count(Array.from(result.rows.train, (i) => data.y[i]))[0]
            yes(`${where}, ${how}: a yardstick only for an answer to y (${main.than.name})`, slug === 'markov-chain' ? [...rows].every((i) => i + 1 >= data.n || data.y[i] === data.X[i + 1]) : f.c ? Math.abs(f.c.accuracy - own.accuracy) < 1e-9 : false)
            if (f.c) is(`${where}, ${how}: the head and the score count the same`, main.text, percent(f.c.hits / f.c.n))
            same(`${where}, ${how}: what guessing gets`, main.than.share, [...rows].filter((i) => data.y[i] === often).length / rows.length, 1e-9)
          }
        }
      }
      yes(`models that learn without an answer: ${seen.length} (${seen.join(', ')})`, seen.length > 30); yes(`a yardstick stands at ${[...new Set(with1)].join(', ')}`, with1.length > 0 && !with1.some((w) => /neural-ode|markov-chain (dice|weather)/.test(w)))
    },
    'facts: whoever shows a run hands over its model': () => {
      const UI = new URL('../../src/ml/ui/', import.meta.url); let n = 0
      for (const name of readdirSync(UI, { recursive: true }).map((s) => String(s).replaceAll('\\', '/')).filter((s) => s.endsWith('.jsx') && !s.startsWith('analysis/'))) {
        for (const m of readFileSync(new URL(name, UI), 'utf8').matchAll(/<(Scores|Verdict|Analysis|Report)\s[^>]*>/g)) { n++; yes(`${name}: ${m[0].slice(0, 90)}`, /\smodel=|\{\.\.\./.test(m[0])) }
      }
      yes(`places that show a run: ${n}`, n >= 3)
    },
    'facts: shapes': async () => {
      const data = await loadSet('penguins'), model = (await import(new URL('logistic-regression/model.js', MODELS))).default, { result, frames } = await train(model, data), here = factsOf({ model, data, result })
      const plain = JSON.parse(JSON.stringify({ ...result, state: undefined, rows: { train: [...result.rows.train], test: [...result.rows.test] }, held: { ...result.held, predictions: [...result.held.predictions], proba: [...result.held.proba] }, seen: null })), there = factsOf({ model, data, result: plain })
      is('the server says the same', `${there.head} ${there.note}`, `${here.head} ${here.note}`); same('and has the same probabilities', there.at.P, here.at.P)
      const named = factsOf({ model, data: { ...data, classes: undefined }, result, names: { classes: ['A', 'B', 'C'], columns: ['1', '2', '3', '4'], target: 'kind' } }); is('names from outside', [...named.classes, ...named.columns, named.target].join(), 'A,B,C,1,2,3,4,kind')
      const blind = factsOf({ task: 'classification', result: { scores: { test: { accuracy: 0.9 } }, rows: null } }); yes('only scores: no answers, and it says so', blind.at === null && /not kept/.test(blind.note) && !blind.c)
      const lone = factsOf({ task: 'classification', data: null, result: { ...plain, scores: result.scores } }); yes('without the table nothing breaks', lone.kind === 'class' && typeof lone.head === 'string')
      for (const id of ['neural-network', 'gradient-boosting']) { const both = (await import(new URL(`${id}/model.js`, MODELS))).default, cars = await loadSet('auto-mpg'), o = await train(both, cars); is(`${id} learns numbers too`, factsOf({ model: both, data: cars, result: o.result }).kind, 'number'); is(`${id}, known by its scores alone`, factsOf({ task: both.task, result: o.result }).kind, 'number') }
      is('the focus of two classes is the rarer one', factsOf({ task: 'classification', data: { y: Float64Array.of(0, 0, 0, 1), n: 4, classes: ['a', 'b'] }, result: { scores: { test: { accuracy: 1 } }, rows: { train: [0], test: [0, 1, 2, 3] }, held: { predictions: [0, 0, 0, 1] } } }).focus, 1)
      const c = curvesOf({ step: [0, 1], loss: [2, 1] }); same('curves of the server', [c.steps, c.values.loss], [[0, 1], [2, 1]])
      const g = curvesOf([{ step: 0, values: { loss: 2 } }, { step: 0, values: { rows: 3 } }, { step: 2 }, { step: 3, values: { loss: 1, held: 1.1 } }]); is('frames of the same step are one', JSON.stringify(g), JSON.stringify({ steps: [0, 3], values: { loss: [2, 1], rows: [3, null], held: [null, 1.1] } }))
      is('a held-out curve is known by its size', [heldOf({ loss: [2, 1], held: [2.1, 1.4] }), heldOf({ loss: [2, 1], held: [60, 61] }), heldOf({ loss: [2, 1] })].join(), 'held,,')
      yes(`the curve of a real run has a loss (${Object.keys(curvesOf(frames).values)}, ${curvesOf(frames).steps.length})`, curvesOf(frames).values.loss?.filter(Number.isFinite).length > 2)
    },
  }
}
