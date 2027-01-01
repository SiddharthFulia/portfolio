// A file too large to lie in memory (src/ml/core/stream.js): the scores count all rows that were held back, the pictures only those that were kept. What the
// analysis says about such a run is compared with what it says when the same model answers every row. Run by test-analysis.mjs; `… large` alone.
import { rowHash, rowsSource, runStream } from '../../src/ml/core/stream.js'
import { runModel } from '../../src/ml/core/run.js'
import { factsOf } from '../../src/ml/ui/analysis/facts.js'
import { compareRuns, runOf } from '../../src/ml/ui/analysis/runs.js'
import { partOf } from '../../src/ml/ui/analysis/report.js'
import { sampleOf } from '../../src/ml/ui/studio/sample.js'

const ROWS = 150000, big = (n) => n.toLocaleString('en-US')

export default ({ A, is, yes, same, loadSet }) => {
  const load = async (slug, file) => (await import(`../../src/ml/models/${slug}/${file}.js`)).default
  const stream = async (model, data, options = {}) => { const run = runStream(model, rowsSource(data), { seed: 1, ...options }); for await (const _ of run) { /* to the end */ } return run.result }
  /** The same model, asked about every row that was held back (or, when none were, about all rows). */
  const whole = async (r, data) => {
    const held = r.n.test > 0, unit = rowHash(1), rows = Int32Array.from({ length: data.n }, (_, i) => i).filter((i) => !held || unit(i) < 0.2 * 4294967296), X = new Float64Array(rows.length * data.d)
    rows.forEach((row, i) => X.set(data.X.subarray(row * data.d, (row + 1) * data.d), i * data.d))
    const answers = { predictions: await r.predict(X, rows.length), proba: r.proba ? await r.proba(X, rows.length) : null }
    return { slug: r.slug, scores: r.scores, n: r.n, rows: held ? { train: r.rows.train, test: rows } : { train: rows, test: Int32Array.of() }, held: held ? answers : null, seen: held ? null : answers, steps: r.steps }
  }
  const odd = (t) => /NaN|undefined|null|Infinity|\[object| {2}/.exec(t)
  const MODELS = [['linear-regression', 'line-large'], ['logistic-regression', 'moons-large'], ['neural-network', 'moons-large', { passes: 1, params: { layers: 1, width: 8 } }], ['k-means', 'blobs-large', { passes: 2 }]]

  return {
    'large: numbers from all rows, pictures from some': async () => {
      for (const [slug, id, options] of MODELS) {
        const model = await load(slug, 'model'), page = await load(slug, 'page'), data = await loadSet(id, { rows: ROWS }), r = await stream(model, data, options), ref = factsOf({ model, data, result: await whole(r, data) }), groups = slug === 'k-means'
        for (const [how, f] of [['with its model', factsOf({ model, data: r.data, result: r })], ['without', factsOf({ task: model.task, data: r.data, result: r })], ['with the table of the page', factsOf({ model, data, result: r })]]) {
          const where = `${slug}, ${how}`
          is(`${where}: kind`, f.kind, ref.kind); yes(`${where}: a part is shown (${JSON.stringify(f.part)})`, f.part?.shown === f.at.n && f.at.n < f.part.of && f.at.n >= 15000)
          is(`${where}: rows that count`, f.part.of, groups ? r.n.train : ref.at.n); yes(`${where}: says so once: ${f.small}`, f.small.includes(big(f.at.n)) && f.small.includes(big(f.part.of)) && !odd(f.small))
          for (const s of f.scores) {
            const own = (r.scores.test ?? r.scores.train)[s.id], real = ref.scores.find((e) => e.id === s.id); if (own !== undefined) same(`${where}: ${s.id} is the run's own`, s.value, own, 1e-9)
            if (!groups) { is(`${where}: ${s.id} reads the same`, s.text, real.text); is(`${where}: the yardstick of ${s.id}`, s.than?.name, real.than?.name) }
            if (s.than?.share !== undefined) { same(`${where}: what guessing gets`, s.than.share, real.than.share, 1e-12); same(`${where}: the range`, s.range[0], real.range[0], 1e-12) } else if (s.than) same(`${where}: what the mean gets`, s.than.value, real.than.value, 0.02)
          }
          if (f.k) { is(`${where}: the head`, f.head, ref.head); is(`${where}: the note`, f.note, ref.note); is(`${where}: the mix-ups`, Array.from(f.c.counts).join(), Array.from(ref.c.counts).join()); is(`${where}: the pictures have their own`, f.near.n, f.at.n) }
          if (f.kind === 'number') is(`${where}: the head`, f.head, ref.head)
          if (groups) for (const g of f.groups.groups) same(`${where}: share of group ${g.id}`, g.n / f.at.n, ref.groups.groups.find((e) => e.id === g.id).n / ref.at.n, 0.02)
          if (f.at.y) yes(`${where}: every answer stands beside its own truth`, [0, 77, f.at.n - 1].every((i) => data.y[r.data.numbers[f.at.rows[i]]] === f.at.y[i]) && f.rowName(0) === `row ${big(r.data.numbers[f.at.rows[0]] + 1)}`)
        }
        const text = partOf({ facts: factsOf({ model, data: r.data, result: r }), model, page, data: r.data, result: r, name: 'Large' }).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
        yes(`${slug}: the report counts all rows`, text.includes(groups ? `Rows ${big(ROWS)} ` : `Rows ${big(ROWS)}: ${big(r.n.train)} to learn from, ${big(r.n.test)} held back`)); is(`${slug}: the report is sound`, odd(text)?.[0] ?? '', '')
        const job = { slug, data: r.data, params: r.params, seed: 1 }, runs = ['a', 'b'].map((i) => runOf({ job, result: r }, { id: i, name: i, task: model.task })), C = compareRuns([runs[0], { ...runs[1], seed: 2 }])
        is(`${slug}: kind in a comparison`, runs[0].kind, ref.kind); if (ref.kind === 'class') is(`${slug}: range in a comparison`, C.list[0].low, factsOf({ model, data: r.data, result: r }).scores[0].range[0])
        // rows of the table on the page in the place of those that were kept would be taken for the truth
        const lost = factsOf({ model, data, result: { ...r, data: null } }); yes(`${slug}: without its rows no answer gets a wrong truth`, !lost.at?.y)
      }
    },
    'large: a model that takes a sample': async () => {
      const model = await load('kernel-svm', 'model'), data = await loadSet('moons-large', { rows: ROWS }), r = await stream(model, data, { budget: { ms: 4000 } }), f = factsOf({ model, data: r.data, result: r }), ref = factsOf({ model, data: r.data, result: { ...r, stream: undefined } })
      yes(`it took a part (${r.stream.used} of ${r.stream.rows})`, r.stream.sampled && r.stream.used < ROWS); is('the head counts its own rows', f.head, ref.head); is('no part: every scored row is there', f.part, null); yes(`it says so: ${f.small}`, f.small.includes(big(r.stream.used)) && f.small.includes(big(ROWS)))
      const text = partOf({ facts: f, model, page: await load('kernel-svm', 'page'), data: r.data, result: r, name: 'Large' }).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); yes('and the report', text.includes(`Rows ${big(ROWS)}, of which ${big(r.stream.used)} were picked by chance: `))
    },
    'large: a table of which a part was drawn': async () => {
      const model = await load('logistic-regression', 'model'), all = await loadSet('moons-large', { rows: 20000 }), data = sampleOf(all, 3000), result = await runModel(model, { data, seed: 1, look: false }).result, f = factsOf({ model, data, result })
      yes(`it says so: ${f.small}`, f.small.includes('3,000 of the 20,000 rows')); yes('rows keep their number in the table', f.rowName(5) === `row ${big(data.rows[f.at.rows[5]] + 1)}`); is('no part', f.part, null)
      yes('and the report', partOf({ facts: f, model, page: null, data, result, name: 'Drawn' }).includes('20,000, of which 3,000 were picked by chance: '))
    },
    'large: an ordinary run has no part': async () => {
      const model = await load('logistic-regression', 'model'), data = await loadSet('penguins'), f = factsOf({ model, data, result: await runModel(model, { data, seed: 1, look: false }).result }); is('part', f.part, null); is('tested', f.tested, f.at.n); yes('one count', f.c === f.near)
    },
    'large: a duel out of the mix-ups, and coins by the million': () => {
      let s = 7; const next = () => (s = (s * 48271) % 2147483647) / 2147483647
      for (const k of [2, 3, 9]) for (const n of [1, 12, 900]) {
        const y = Float64Array.from({ length: n }, () => Math.floor(next() * k)), p = y.map((v) => (next() < 0.7 ? v : Math.floor(next() * k))), c = A.confusionOf(y, p, k)
        for (let g = 0; g < k; g++) { const a = A.duelWithOne(c, g), b = A.duel(y, p, new Float64Array(n).fill(g)); for (const id of ['n', 'a', 'b', 'onlyA', 'onlyB']) is(`${k} classes, ${n} rows, always ${g}: ${id}`, a[id], b[id]); same('chance', a.chance, b.chance, 1e-12) }
      }
      const t0 = performance.now(); same('2,500,000 to 2,500,000', A.coin(2500000, 2500000), 1, 1e-9); same('2,498,000 to 2,502,000', A.coin(2498000, 2502000), 0.07371033006734738, 1e-9); same('10 to 4,000,000', A.coin(10, 4000000), 0, 1e-12)
      yes(`in no time (${Math.round(performance.now() - t0)} ms)`, performance.now() - t0 < 200)
    },
  }
}
