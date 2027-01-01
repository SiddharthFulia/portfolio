// Models that have no answer to give (src/ml/ui/analysis/fewer.js and the block for them in say.js): their numbers against scikit-learn
// (ref/analysis-open.json) and against the run itself, every sentence at every edge, and that nothing changes for a model with an answer.
// Run by test-analysis.mjs; `node scripts/ml/test-analysis.mjs open` alone.
import { readFileSync } from 'node:fs'
import { quit } from '../../src/ml/core/client.js'
import { runModel } from '../../src/ml/core/run.js'
import { serve } from '../../src/ml/core/worker.js'
import { curveWords, curvesOf, factsOf, pointsOf } from '../../src/ml/ui/analysis/facts.js'
import * as F from '../../src/ml/ui/analysis/fewer.js'
import { limitNote, openOf, strangersOf, walks } from '../../src/ml/ui/analysis/open.js'
import { partOf } from '../../src/ml/ui/analysis/report.js'
import * as S from '../../src/ml/ui/analysis/say.js'

const MODELS = new URL('../../src/ml/models/', import.meta.url), ref = JSON.parse(readFileSync(new URL('./ref/analysis-open.json', import.meta.url), 'utf8'))
const MAPS = ['pca', 'kernel-pca', 'independent-components', 't-sne', 'umap', 'self-organising-map', 'autoencoder']
const modelOf = async (slug) => (await import(new URL(`${slug}/model.js`, MODELS))).default

export default ({ A, is, yes, same, loadSet, makeRng }) => {
  const good = (text, where) => yes(`${where} says “${text}”`, typeof text === 'string' && text.length > 3 && !/NaN|undefined|null|Infinity|∞|\[object| {2}|“”|–|\b1 (rows|columns|numbers|others|pictures|signals)\b/.test(text) && /^[A-Z“\d]/.test(text) && /[.)]$/.test(text))
  const all = (v) => Array.from(v).every(Number.isFinite)
  const train = async (model, data, options = {}) => {
    const frames = [], run = runModel(model, { data, seed: 1, look: false, budget: { ms: 1200 }, onFrame: (f) => frames.push({ step: f.step, values: f.values }), ...options }), result = await run.result
    return { result, frames, save: async () => result.save() }
  }
  /** What a run holds, as the page has it: results are taken from there and nowhere else. */
  const open = async (slug, data, asked, options) => {
    const model = await modelOf(slug), run = await train(model, data, options), f = factsOf({ model, asked, data, result: run.result })
    return { model, run, f, state: await F.stateOf(run, f) }
  }
  const walk = (w) => A.drive(w, {})
  const table = (X, names, more = {}) => { const n = X.length, d = X[0].length; return { id: 'own', X: Float64Array.from(X.flat()), y: null, n, d, columns: names ?? Array.from({ length: d }, (_, j) => `c${j + 1}`), classes: null, ...more } }

  /** Every walk and every sentence of a model that makes fewer columns; f: factsOf, x: where. */
  const checkFewer = async ({ f, state, run }, x) => {
    is(`${x}: there is something to show`, F.opens(f, run), 'fewer')
    const P = await walk(F.placesOf(f, state)), m = await walk(F.paintedOf(f, P)), hue = m.hues[m.best]
    yes(`${x}: every row has a place`, P.on.length === 2 * P.n && all(P.on) && P.n <= 1500 && P.n <= f.data.n)
    for (const h of m.hues) if (h.a) { good(S.onMap(h.a, h, m.near.K), `${x}, ${h.name}`); if (h.a.each) yes(`${x}, ${h.name}: shares are shares`, h.a.share >= 0 && h.a.share <= 1 && h.a.chance <= 1) }
    good(S.aboutMap(P, f.slug) || 'Nothing to add.', x)
    yes(`${x}: the picture begins with a colour`, !!hue && hue.v.length === P.n)
    if (hue.classes) { const o = F.folded(hue.v, hue.classes); yes(`${x}: at most twelve marks`, o.classes.length <= 12 && o.c.every((c) => c >= -1 && c < o.classes.length)) }
    if (f.data.d < 2) return { P, m }
    if (f.slug === 'pca' || f.slug === 'kernel-pca') { const k = await walk(F.keptOf(f, state)); if (k) { yes(`${x}: shares between 0 and 1`, k.values.every((v) => v >= 0 && v <= 1 + 1e-9) && k.values.reduce((a, v) => a + v, 0) <= 1 + 1e-9); good(S.keeps(k), x) } }
    if (MAPS[f.slug] !== '' && ['pca', 'kernel-pca', 'independent-components', 'autoencoder'].includes(f.slug)) { const T = await walk(F.tiesOf(f.data, P)); yes(`${x}: ties between −1 and 1`, T.r.every((v) => v >= -1 && v <= 1) && all(T.pull)); good(S.ties(T, f.columns, F.newNames(f, T.k)), x) }
    if (['t-sne', 'umap', 'self-organising-map'].includes(f.slug)) { const t = await walk(F.keptNear(f, state)); yes(`${x}: neighbours are counted`, t && all(t.share) && t.near >= 0 && t.near <= 1 && t.trust <= 1); good(S.stays(t), x); good(S.trusted(t, t.of), x) }
    if (f.slug === 'autoencoder') { const c = await walk(F.lostBy(f, state)); yes(`${x}: what is lost is a number`, all(c.lost) && c.columns.every((e) => e.share >= 0)); good(S.copies(c.columns), x) }
    return { P, m }
  }
  const checkStrays = async ({ f, state, run }, x) => {
    is(`${x}: there is something to show`, F.opens(f, run), 'strays')
    const U = await walk(F.unusualOf(f, state)), rare = F.rareName(f, U), L = F.lineFor(f, U, rare.c), list = F.strangest(U), sorted = Float64Array.from(U.score).sort()
    yes(`${x}: every row has a score`, all(U.score) && U.score.length === U.n && (U.way === 'copies' || U.score.every((v) => v > 0 && v < 1)))
    yes(`${x}: the list begins with the most unusual`, list.length === Math.min(12, U.n) && list[0].score === sorted.at(-1) && list.every((e, i) => !i || e.score <= list[i - 1].score))
    good(S.strangers(list, F.standing(U.score), { way: U.way, rare: rare.name && { name: rare.name, hits: 1 } }, (i) => `row ${i + 1}`), x)
    yes(`${x}: the line begins at a number`, Number.isFinite(L.start) && (L.best === null || Number.isFinite(L.best)))
    yes(`${x}: every row is in the drawing once`, L.up.reduce((a, v) => a + v, 0) + (L.down ?? [0]).reduce((a, v) => a + v, 0) === U.n)
    for (const t of L.scale.flat ? [] : [0, 1e-9, 0.01, 0.37, 0.5, 0.99, 1 - 1e-9, 1]) {
      const cut = L.scale.back(t), a = F.above(U.score, cut, L.yes)
      yes(`${x}: the line at ${t} is a number (${cut}) and the way back leads there`, Number.isFinite(cut) && Math.abs(L.scale.at(cut) - t) < 1e-6)
      if (t === 0) is(`${x}: at the lower end every row is marked`, a.marked, U.n)
      if (t === 1) is(`${x}: at the upper end none is marked`, a.marked, 0)
      if (L.yes) is(`${x}: every row is counted once at ${t}`, a.tp + a.fp + a.fn + a.tn, U.n)
      good(S.atLimit(a, U.n, rare.name), `${x} at ${t}`)
    }
    return { U, L, rare }
  }

  return {
    'open: what principal components keep, as scikit-learn has it': async () => {
      for (const [name, t] of Object.entries(ref.tables)) {
        const data = table(t.X), n = data.n, d = data.d, model = await modelOf('pca'), run = await train(model, data, { params: { k: 2 }, split: 0 }), f = factsOf({ model, asked: 'reduction', data, result: run.result }), k = await walk(F.keptOf(f, await F.stateOf(run, f)))
        same(`${name}: explained variance ratio`, k.values, t.share, 1e-8); is(`${name}: for 90 %`, k.need, t.need['0.9'])
        const { values, total } = await walk(F.variancesOf(data.X, n, d, await F.stateOf(run, f)))
        for (const q of ['0.5', '0.9', '0.99']) is(`${name}: how many for ${q}`, F.needed(values, total, +q), t.need[q])
        is(`${name}: as many as the model has`, k.k, 2); good(S.keeps(k), name)
      }
      is('a share that is not reached', F.needed([0.5, 0.2], 1, 0.9), 0); is('one is enough', F.needed([0.95, 0.05], 1, 0.9), 1); is('exactly reached', F.needed([0.5, 0.4, 0.1], 1, 0.9), 2)
    },
    'open: trustworthiness, as scikit-learn has it, for the same k': async () => {
      const { apply } = await import('../../src/ml/core/data.js')
      for (const [name, t] of Object.entries(ref.tables)) {
        const X = Float64Array.from(t.X.flat()), n = t.X.length, d = t.X[0].length, mean = new Float64Array(d), scale = new Float64Array(d)
        for (let j = 0; j < d; j++) { let m = 0, v = 0; for (let i = 0; i < n; i++) m += X[i * d + j] / n; for (let i = 0; i < n; i++) v += (X[i * d + j] - m) ** 2 / n; mean[j] = m; scale[j] = Math.sqrt(v) }
        const Z = apply(X, n, d, { mean, scale })
        for (const [kind, { Y, trust }] of Object.entries(t.maps)) for (const k in trust) {
          const o = await walk(F.trustOf(Z, n, d, Float64Array.from(Y.flat()), { k: +k, rows: Infinity }))
          same(`${name}, ${kind}, ${k} neighbours`, o.trust, trust[k], 1e-12); is(`${name}: it looked at every row`, o.looked, n); yes(`${name}, ${kind}: shares rise to 1 at most`, o.share.every((v) => v >= 0 && v <= 1))
        }
      }
    },
    'open: found, missed and false alarms, as scikit-learn has them': () => {
      for (const [name, t] of Object.entries(ref.strays)) {
        const yesRows = Uint8Array.from(t.y), U = { score: Float64Array.from(t.score), n: t.y.length, rows: t.y.map((_, i) => i), limit: t.limit, way: 'paths' }
        is(`${name}: as many marked as scikit-learn marks`, F.above(U.score, t.limit).marked, t.marked)
        for (const [cut, tp, fp, fn, tn] of t.rows) { const a = F.above(U.score, cut, yesRows); same(`${name} at ${cut}`, [a.tp, a.fp, a.fn, a.tn], [tp, fp, fn, tn], 0); good(S.atLimit(a, U.n, 'odd'), `${name} at ${cut}`) }
        const L = F.lineFor({ data: { y: t.y }, truth: ['usual', 'odd'] }, U, 1), b = F.above(U.score, L.best, yesRows); same(`${name}: the best balance is the best F1`, (2 * b.tp) / (2 * b.tp + b.fp + b.fn), t.bestF1, 1e-9)
        const share = F.limitFor(U.score, 0.05); is(`${name}: 5 % stand out`, F.above(U.score, share).marked, Math.max(1, Math.round(0.05 * U.n)))
      }
    },
    'open: what the forest marks is what it says': async () => {
      for (const id of ['strays', 'penguins']) {
        const data = await loadSet(id), { f, state, run, model } = await open('isolation-forest', data, 'anomaly'), x = `isolation forest on ${id}`, U = await walk(F.unusualOf(f, state)), said = model.predict(state, data.X, data.n)
        same(`${x}: above the limit is what the model marks`, U.score.map((v) => +(v > U.limit)), Float64Array.from(said, (v) => +(v > 0)), 0)
        const { L, rare } = await checkStrays({ f, state, run }, x), s = f.result.scores.test ?? f.result.scores.train
        good(f.head, x); if (f.note) good(f.note, x)
        if (rare.name && s.caught !== undefined && !f.result.rows?.test?.length) { const a = F.above(U.score, U.limit, L.yes); same(`${x}: found is the score of the run`, a.tp / (a.tp + a.fn), s.caught, 1e-9) }
      }
      for (const way of (await modelOf('isolation-forest')).ways.map((w) => w.id)) { const o = await open('isolation-forest', await loadSet('blobs'), 'anomaly', { way }); await checkStrays(o, `isolation forest, ${way}`) }
    },
    'open: the copies of an autoencoder': async () => {
      for (const [id, asked] of [['penguins', 'reduction'], ['strays', 'anomaly'], ['digits', 'reduction']]) {
        const o = await open('autoencoder', await loadSet(id), asked), { f, state } = o, x = `autoencoder on ${id}`, c = await walk(F.lostBy(f, state)), s = f.result.scores.test ?? f.result.scores.train
        if (c.n === (f.result.rows?.test?.length || f.data.n)) same(`${x}: what is kept is the score of the run`, c.kept, s.kept, 1e-6)
        yes(`${x}: measured on rows it has not seen where there are some`, c.held === !!f.result.rows?.test?.length)
        const { off, copy } = F.copyOf(state, f.data, 3), again = (await walk(F.copiesOf(state, f.data, Int32Array.of(3)))).row[0]; yes(`${x}: a copy is as wide as the row`, copy.length === f.data.d && all(copy) && all(off)); same(`${x}: a row's error is its misses`, again, off.reduce((a, v) => a + v * v, 0) / state.total, 1e-6)
        if (asked === 'anomaly') await checkStrays(o, x); else await checkFewer(o, x)
        good(f.head, x); if (f.note) good(f.note, x)
        if (f.data.picture) { const { worst, share } = F.spots(c); good(S.copiesOfPictures(Math.floor(worst / f.data.picture[1]), worst % f.data.picture[1], share), x) }
      }
    },
    'open: every model that makes fewer columns': async () => {
      for (const id of ['penguins', 'swiss-roll']) for (const slug of MAPS.slice(0, 6)) {
        const o = await open(slug, await loadSet(id), 'reduction'), { f, state } = o, x = `${slug} on ${id}`, { P, m } = await checkFewer(o, x)
        good(f.head, x); if (f.note) good(f.note, x)
        if (slug === 't-sne' || slug === 'umap') { const { judgeMap } = await import('../../src/ml/core/fit.js').catch(() => ({})); yes(`${x}: says that far means little`, S.aboutMap(P, slug).startsWith(S.FAR)); if (judgeMap && typeof f.result.scores.train?.trust === 'number') yes(`${x}: the trustworthiness shown is the one of the run`, (await walk(F.keptNear(f, state))).trust === f.scores.find((s) => s.id === 'trust')?.value) }
        if (slug === 'pca' && state.k >= 2) {
          const Y = o.model.space(state, f.data.X, f.data.n); same(`${x}: the places are those of the model`, P.on, Float64Array.from({ length: 2 * P.n }, (_, i) => Y[P.rows[i >> 1] * state.k + (i % 2)]), 1e-9)
          const T = await walk(F.tiesOf(f.data, P)); for (let j = 0; j < f.data.d; j++) { const v = Array.from(P.rows, (r) => f.data.X[r * f.data.d + j]), p = A.pearson(v, Array.from({ length: P.n }, (_, i) => P.Y[i * P.k])).r; if (v.some((e) => e !== v[0])) same(`${x}: the tie of column ${j + 1} is Pearson's`, T.r[j * T.k], p, 1e-9) }
        }
        yes(`${x}: the known class comes first`, !f.truth || m.hues[0].id === 'y')
      }
    },
    'open: few rows and odd tables': async () => {
      const rng = makeRng(5).next, five = table([[1, 2], [2, 1], [3, 5], [4, 4], [9, 0]]), still = table(Array.from({ length: 40 }, () => [rng(), 7, rng() * 3])), names = Array.from({ length: 30 }, (_, i) => `Kind ${i + 1}`)
      const kinds = table(Array.from({ length: 300 }, (_, i) => [rng() + (i % 30), rng(), rng()]), ['a', 'b', 'c'], { y: Float64Array.from({ length: 300 }, (_, i) => i % 30), classes: names })
      const equal = table(Array.from({ length: 30 }, () => [1, 2, 3])), one = table(Array.from({ length: 30 }, (_, i) => [i % 7]))
      for (const [what, data] of [['5 rows and 2 columns', five], ['a column that never changes', still], ['30 classes', kinds]]) {
        for (const slug of MAPS) {
          let o; try { o = await open(slug, data, 'reduction') } catch (e) { yes(`${slug} with ${what} says why it can't: ${e.message}`, /^[A-Z“\d].{6,}/.test(e.message)); continue }
          if (!F.opens(o.f, o.run)) continue
          const { m } = await checkFewer(o, `${slug} with ${what}`)
          if (data === kinds) { const v = F.folded(m.hues[0].v, names); is(`${slug}: of 30 classes eleven have a mark`, v.classes.length, 11); is(`${slug}: and the others a name`, v.none, '19 others') }
        }
        for (const slug of ['isolation-forest', 'autoencoder']) { const o = await open(slug, data, 'anomaly').catch((e) => { yes(`${slug} with ${what} says why it can't: ${e.message}`, /^[A-Z“\d].{6,}/.test(e.message)); return null }); if (o) await checkStrays(o, `${slug}, unusual, with ${what}`) }
      }
      for (const [what, data] of [['rows that are all alike', equal], ['one column', one]]) for (const [slug, asked] of [['pca', 'reduction'], ['isolation-forest', 'anomaly'], ['autoencoder', 'anomaly']]) {
        let o; try { o = await open(slug, data, asked) } catch (e) { yes(`${slug} with ${what} says why it can't: ${e.message}`, /^[A-Z“\d].{6,}/.test(e.message)); continue }
        if (F.opens(o.f, o.run) === 'strays') { const { L } = await checkStrays(o, `${slug} with ${what}`); if (data === equal) yes(`${slug}: no line where all scores are the same`, L.scale.flat) } else if (F.opens(o.f, o.run)) await checkFewer(o, `${slug} with ${what}`)
      }
      const flat = F.scaleOfScores([0.4, 0.4, 0.4]); yes('a flat scale has one place', flat.flat && flat.at(0.4) === 0.5 && flat.back(0.2) === 0.4); same('a single row', [F.limitFor([0.3])], [0.3])
    },
    'open: ten thousand rows': async () => {
      const rng = makeRng(7).next, n = 10000, X = Array.from({ length: n }, (_, i) => [rng() + (i % 3), rng() * 2, rng() - (i % 3), rng()]), data = table(X, null, { y: Float64Array.from({ length: n }, (_, i) => i % 3), classes: ['a', 'b', 'c'] })
      const o = await open('pca', data, 'reduction'), t = performance.now(), { P } = await checkFewer(o, 'pca with 10,000 rows'); yes(`a sample of them is drawn (${P.n})`, P.n === 1500 && P.of === n); yes(`it says so: ${S.aboutMap(P, 'pca')}`, /1,500 of 10,000/.test(S.aboutMap(P, 'pca'))); yes(`in ${Math.round(performance.now() - t)} ms`, performance.now() - t < 4000)
      const each = [0, 0, 0]; for (const r of P.rows) each[data.y[r]]++; yes(`the sample is fair (${each})`, each.every((c) => Math.abs(c / P.n - 1 / 3) < 0.06))
      const u = await open('isolation-forest', data, 'anomaly'); const { U } = await checkStrays(u, 'isolation forest with 10,000 rows'); is('every row has a score', U.n, n)
    },
    'open: runs that don\'t have their rows, or can\'t be asked': async () => {
      const o = await open('pca', await loadSet('penguins'), 'reduction'), { result } = o.run, { model, data } = { model: o.model, data: o.f.data }
      const cut = (f, run, x, want = null) => { is(`${x}: no empty chapter`, F.opens(f, run), want); good(f.head, x); if (f.note) good(f.note, x) }
      cut(factsOf({ model, asked: 'reduction', data: null, result }), o.run, 'without the table', 'kept')
      cut(factsOf({ model, asked: 'reduction', data, result }), { result }, 'without the model')
      cut(factsOf({ model, asked: 'reduction', data: null, result }), { result }, 'without both')
      // The rows are gone, the model is not: PCA still knows the shares of its own columns, the same as with the rows. Everybody else says nothing of them.
      for (const [slug, k] of [['pca', 2], ['pca', 3], ['pca', 4], ['pca', 1], ['kernel-pca', 2], ['kernel-pca', 1]]) {
        const x = `${slug} with ${k} without its rows`, one = await open(slug, data, 'reduction', { params: { k } }), bare = factsOf({ model: one.model, asked: 'reduction', data: null, result: { ...one.run.result } }), got = await openOf(bare, one.run)
        cut(bare, one.run, x, k > 1 ? 'kept' : null)
        if (k === 1) { is(x, got, null); continue }
        const whole = await walk(F.keptOf(one.f, one.state)), { keeps } = got
        is(`${x}: nothing else is shown`, Object.keys(got).join(), 'keeps'); is(`${x}: as many as it has`, keeps.values.length, k); same(`${x}: the same shares as with the rows`, Array.from(keeps.values), Array.from(whole.values.slice(0, k)), 1e-9); good(S.keeps(keeps), x)
        if (keeps.need) is(`${x}: the same number for 90%`, keeps.need, whole.need); else yes(`${x}: says that it takes more: ${S.keeps(keeps)}`, /So 90% takes more than (these|this one)\.$/.test(S.keeps(keeps)))
      }
      for (const [slug, asked] of [['independent-components', 'reduction'], ['self-organising-map', 'reduction'], ['autoencoder', 'reduction'], ['autoencoder', 'anomaly'], ['isolation-forest', 'anomaly']]) { const one = await open(slug, data, asked), bare = factsOf({ model: one.model, asked, data: null, result: { ...one.run.result } }); cut(bare, one.run, `${slug}, ${asked}, without its rows`); is(`${slug}: nothing for the report`, await openOf(bare, one.run), null) }
      const hollow = factsOf({ model, asked: 'reduction', data: { ...data, X: null }, result: { ...result } }); cut(hollow, o.run, 'the table without its rows', 'kept'); is('the table without its rows: the shares of the model', (await openOf(hollow, o.run)).keeps?.values.length, 2)
      const sent = factsOf({ model, asked: 'reduction', data, result: JSON.parse(JSON.stringify({ ...result, state: undefined, rows: null })) }), run = { save: o.run.save }, P = await walk(F.placesOf(sent, await F.stateOf(run, sent))); yes('a run from the server that doesn\'t say which rows it took shows them all', P.n === data.n && all(P.on))
      let calls = 0; const gone = { save: () => { calls++; return Promise.reject(new Error('Gone')) } }, f = factsOf({ model, asked: 'reduction', data, result: { ...result } })
      for (let i = 0; i < 2; i++) await F.stateOf(gone, f).then(() => yes('a lost model is not found', false), (e) => is('a lost model says so', e.message, 'Gone')); is('and is asked for again the next time', calls, 2)
    },
    'open: the sentences name what their picture shows': async () => {
      // every strong tie of the table is named or counted, on its own side
      for (const [id, slug, k] of [['penguins', 'pca', 2], ['penguins', 'pca', 4], ['wine', 'pca', 3], ['breast-cancer', 'pca', 2], ['wine', 'independent-components', 3], ['penguins', 'kernel-pca', 2], ['wine', 'autoencoder', 2]]) {
        const data = await loadSet(id).catch(() => null); if (!data) continue
        const { f, state } = await open(slug, data, 'reduction', { params: { k } }), T = await walk(F.tiesOf(f.data, await walk(F.placesOf(f, state)))), names = F.newNames(f, T.k), words = S.ties(T, f.columns, names), parts = words.split(/(?<=\.) (?=(?:Component|Signal|Number) \d)/)
        is(`${slug} with ${k} on ${id}: a sentence for each of the first three`, parts.length, Math.min(3, T.k)); good(words, `${slug} with ${k} on ${id}`)
        parts.forEach((part, c) => {
          const [up, down] = [/rises with (.*?)(?:,? and falls with|\.$)/, /falls with (.*)\.$/].map((re) => { const m = part.match(re)?.[1] ?? ''; return { named: [...m.matchAll(/“([^”]*)”/g)].map((e) => e[1]), more: Number(m.match(/and (\d+) more$/)?.[1] ?? 0) } })
          for (const [side, said] of [[1, up], [-1, down]]) {
            const strong = f.columns.map((name, j) => ({ name: S.bare(name), v: Number(S.tie(T.r[j * T.k + c]).replace('−', '-')) })).filter((t) => side * t.v >= 0.5)
            is(`${slug} on ${id}, ${names[c]}: ${side > 0 ? 'rising' : 'falling'} columns, named or counted`, said.named.length + said.more, strong.length); yes(`${slug} on ${id}, ${names[c]}: and those that are named are strong`, said.named.every((n) => strong.some((t) => t.name === n)))
          }
        })
        if (id === 'penguins' && slug === 'pca') yes(`bill depth is not left out: ${parts[0]}`, /falls with “bill depth”|rises with “bill depth”/.test(parts[0]))
      }
      is('a tie always has two decimals', [0.7, 0.53, -0.66, 1, -1, 0, -0.001, 0.004, 0.006, -0.125].map(S.tie).join(' '), '0.70 0.53 −0.66 1.00 −1.00 0.00 0.00 0.00 0.01 −0.13')
      is('a weak tie is called weak, in either direction', S.ties({ r: [0.4, -0.4, 0.1, 0.2], d: 2, k: 2 }, ['a', 'b'], ['One', 'Two']), 'One rises a little with “a”. Two falls a little with “a”.'); is('only falling', S.ties({ r: [-0.9, -0.8], d: 2, k: 1 }, ['a', 'b'], ['One']), 'One falls with “a” and “b”.')
      // the rows a sentence counts are the rows of the list it stands over
      for (const [slug, id] of [['isolation-forest', 'strays'], ['autoencoder', 'strays'], ['isolation-forest', 'penguins']]) {
        const data = await loadSet(id), { f, run, model } = await open(slug, data, 'anomaly'), U = await walk(F.unusualOf(f, await F.stateOf(run, f))), rare = F.rareName(f, U)
        for (const o of [strangersOf(f, { ...U, state: await F.stateOf(run, f) }), (await openOf(f, run)).strange]) { const hits = o.list.filter((e) => e.cls === rare.name).length; good(o.say, `${slug} on ${id}`); if (rare.name) yes(`${slug} on ${id}, ${o.list.length} rows, ${hits} of them: ${o.say}`, hits === o.list.length ? o.say.includes(`All ${hits} rows in this list`) : hits ? o.say.includes(`Of the ${o.list.length} rows in this list ${hits} `) : o.say.includes(`None of the ${o.list.length} rows in this list`)) }
        const page = String(partOf({ facts: f, model, data, result: run.result, run, open: await openOf(f, run), curve: null, date: '1 January 2027' })), figure = page.slice(page.indexOf('The most unusual rows')).split('</table>')[0], drawn = [...figure.matchAll(/<th scope="row">Row\s[\d,]+/g)].length
        is(`${slug} on ${id}: the report draws the rows it counts`, drawn, 8)
      }
      // a class the sentence names has a mark of its own, however few rows it has
      const kinds = Array.from({ length: 30 }, (_, i) => `Kind ${i + 1}`), v = Float64Array.from({ length: 900 }, (_, i) => (i < 880 ? i % 28 : 28 + (i % 2))), few = F.folded(v, kinds, [28, 29]), plain = F.folded(v, kinds)
      yes('of 30 classes those the sentence names are told apart', few.classes.includes('Kind 29') && few.classes.includes('Kind 30') && few.classes.length === 11 && few.none === '19 others'); yes('without them the most frequent ones are', !plain.classes.includes('Kind 29'))
      is('and its rows carry that mark', v.every((c, i) => c < 28 || few.classes[few.c[i]] === kinds[c]), true)
      const three = { share: 0.6, chance: 0.3, each: [{ c: 0, n: 90, share: 0.9, reach: 0.9, over: 0.86, with: 1 }, { c: 1, n: 90, share: 0.4, reach: 0.4, over: 0.14, with: 2 }, { c: 2, n: 90, share: 0.5, reach: 0.5, over: 0.29, with: 1 }] }
      is('the sentence names the same two', S.onMap(three, { name: 'k', classes: ['Adelie', 'Chinstrap', 'Gentoo'] }).includes('Most mixed is Chinstrap, with Gentoo: only 4 are of its own.'), true); is('by number', S.mostMixed(three).join(), '1,2')
    },
    'open: training once more can be stopped and begun again': async () => {
      // the worker of the page, in this process: what the walk starts, hears and ends is the real thing
      const heard = []
      class Here { constructor() { this.port = { postMessage: (data) => setImmediate(() => this.onmessage?.({ data: structuredClone(data) })) }; serve(this.port, modelOf) } postMessage(m) { heard.push(m.type); const data = structuredClone(m); setImmediate(() => this.port.onmessage({ data })) } terminate() {} }
      const before = globalThis.Worker; globalThis.Worker = Here
      try {
        const data = await loadSet('digits'), { f, run, state } = await open('kernel-pca', data, 'reduction', { params: { k: 2 } }), first = await walk(walks.keeps(f, run)); yes('it offers to find out how many it takes', first.more === true && first.need === 0)
        for (const after of [1, 4]) { let steps = 0; const begun = heard.length, none = await A.drive(walks.keeps(f, run, true), { onStep: () => { steps++ }, stop: () => steps >= after }); is(`stopped after ${after}: nothing is given`, none, null); is(`stopped after ${after}: the training is ended`, heard.slice(begun).join(), 'start,drop') }
        is('the numbers from before still stand', await walk(walks.keeps(f, run)), first)
        const told = [], all = await A.drive(walks.keeps(f, run, true), { onStep: (now) => told.push(now) })
        yes(`begun again it goes to the end: ${all.values.length} columns, for 90% ${all.need}`, all.values.length > first.values.length && !all.more && (all.need > 0 || all.values.length === f.model.params.find((p) => p.id === 'k').max)); good(S.keeps(all), 'kernel PCA on digits, longer'); same('and begins with the same shares', Array.from(all.values.slice(0, 2)), Array.from(first.values), 1e-6)
        yes(`on the way it says how far it is: ${told.map((t) => `${t.done}/${t.of}`).slice(0, 6)}`, told.every((t, i) => t.done >= 0 && t.done <= t.of && (!i || t.done >= told[i - 1].done)) && (told.length < 5 || told.some((t) => t.done > 0)))
        globalThis.Worker = class { constructor() { this.port = {}; } postMessage(m) { if (m.type === 'start') setImmediate(() => this.onmessage({ data: { type: 'error', id: m.id, message: 'No room' } })) } terminate() {} }; quit()
        const other = await open('kernel-pca', data, 'reduction', { params: { k: 2 } })
        await walk(walks.keeps(other.f, other.run, true)).then(() => yes('a training that fails says so', false), (e) => is('a training that fails says so', e.message, 'No room'))
        const short = await walk(F.keptOf({ ...f, model: { ...f.model, cost: () => ({ ops: 1 }) } }, state, { again: async function* () { throw new Error('No room') } })); yes('where nobody asked for it, the button is offered instead', short.more === true && short.values.length === first.values.length)
      } finally { quit(); globalThis.Worker = before }
      is('the slider says the score and how many rows', [S.cutInWords('0.577', 15, 300), S.cutInWords('0.752', 0, 300), S.cutInWords('1.2', 1, 1, true)].join(' | '), 'score 0.577, 15 of 300 rows marked | score 0.752, no row of 300 marked | error 1.2, 1 of 1 row marked')
    },
    'open: the report takes them along': async () => {
      const names = { pca: ['The rows in the new columns', 'How much the new columns keep', 'What the new columns are made of'], 'kernel-pca': ['The rows in the new columns', 'How much the new columns keep', 'What the new columns are made of'], 'independent-components': ['The rows in the new columns', 'Which columns a signal is in'], 't-sne': ['The rows in the new columns', 'Do neighbours stay neighbours?'], umap: ['The rows in the new columns', 'Do neighbours stay neighbours?'], 'self-organising-map': ['The rows in the new columns', 'Do neighbours stay neighbours?'], autoencoder: ['The rows in the new columns', 'What the new columns are made of'] }
      const check = async (slug, id, asked, want) => {
        const data = typeof id === 'string' ? await loadSet(id) : id, { f, run, model } = await open(slug, data, asked), x = `the report of ${slug} on ${data.id}, ${asked}`, { values, steps } = curvesOf(run.frames), words = curveWords(values, { slug, kind: f.kind, asked }), o = await openOf(f, run)
        const page = String(partOf({ facts: f, model, data, result: run.result, run, open: o, curve: words.id ? { steps, loss: values[words.id], held: null, more: false, ...words } : null, date: '1 January 2027' })), heads = [...page.matchAll(/<h[23][^>]*>([^<]*)/g)].map((m) => m[1])
        for (const head of want) yes(`${x} has “${head}” (${heads.join(', ')})`, heads.some((h) => h.startsWith(head)))
        const text = page.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ')
        yes(`${x} has no empty or broken number`, !/NaN|undefined|null|Infinity|\[object/.test(page)); yes(`${x} speaks of no answer that is right or wrong`, !/\b(right answers?|mistakes?|held[- ]out|guess(es|ing)?)\b/i.test(text))
        for (const m of page.matchAll(/ (?:d|x|y|cx|cy|width|height|x1|x2|y1|y2)="([^"]*)"/g)) if (!/^[MLHVACZ\d .,eE+%-]*$/i.test(m[1]) || / (?:width|height)="-/.test(m[0])) { yes(`${x}: a drawing holds ${m[0]}`, false); break }
      }
      for (const slug of MAPS) await check(slug, 'penguins', 'reduction', names[slug])
      await check('autoencoder', 'digits', 'reduction', ['What the new columns are made of', 'Where the copies go wrong']); await check('pca', 'digits', 'reduction', ['What the new columns are made of'])
      await check('isolation-forest', 'strays', 'anomaly', ['The most unusual rows', 'Where the line is drawn', 'How the scores settled']); await check('isolation-forest', 'penguins', 'anomaly', ['The most unusual rows', 'Where the line is drawn']); await check('autoencoder', 'strays', 'anomaly', ['The most unusual rows', 'Where the line is drawn', 'Which columns it rebuilds worst'])
      const equal = table(Array.from({ length: 30 }, () => [1, 2, 3])); await check('isolation-forest', equal, 'anomaly', ['The most unusual rows'])
    },
    'open: the curve of the forest counts trees': async () => {
      const { addPaths } = await import('../../src/ml/models/isolation-forest/forest.js'), { someRows } = await import('../../src/ml/core/fit.js')
      for (const [id, options] of [['strays', { look: true }], ['strays', { look: false }], ['penguins', { look: true, way: 'straight', params: { trees: 37 } }], ['penguins', { look: true, params: { trees: 20, size: 32 } }]]) {
        const { f, state, run } = await open('isolation-forest', await loadSet(id), 'anomaly', options), { steps, values } = curvesOf(run.frames), x = `isolation forest on ${id}, ${JSON.stringify(options)}`, p = pointsOf(steps, values.loss, { forest: true, trees: f.result.params.trees })
        yes(`${x}: trees from 2 to ${f.result.params.trees} (${p.steps})`, p.steps.at(-1) === f.result.params.trees && p.steps.every((t, i) => t > (i ? p.steps[i - 1] : 1)) && (options.look ? p.steps[0] === 2 : true))
        const few = someRows(f.data.n, 1000), sum = new Float64Array(f.data.n), change = [0]
        let old = null
        if (!state.slanted) { for (const [t, tree] of state.trees.entries()) { addPaths(tree, f.data.X, f.data.d, f.data.n, sum); const s = Float64Array.from(few, (r) => 2 ** (-sum[r] / ((t + 1) * state.norm))); change.push(old ? s.reduce((a, v, i) => a + Math.abs(v - old[i]) / few.length, 0) : NaN); old = s } same(`${x}: each point is what that tree changed`, p.loss, p.steps.map((t) => change[t]), 1e-9) }
        if (p.steps.length > 1) good(S.settling(p), x)
      }
      same('steps that measure nothing are left out', Object.values(pointsOf([0, 1, 2, 3], [null, null, 5, 4])).flat(), [2, 3, 5, 4]); is('a curve without points', pointsOf([0, 1], [null, null], { forest: true }).steps.length, 0)
    },
    'open: words for a row': async () => {
      for (const [slug, id] of [['isolation-forest', 'strays'], ['isolation-forest', 'penguins'], ['autoencoder', 'penguins'], ['isolation-forest', 'digits']]) {
        const { f, state } = await open(slug, await loadSet(id), 'anomaly'), x = `${slug} on ${id}`, U = { ...(await walk(F.unusualOf(f, state))), state }, o = strangersOf(f, U)
        good(o.say, x); good(o.note, x); good(limitNote(f, U, F.lineFor(f, U, -1)), x)
        for (const e of o.list) yes(`${x}: ${o.L.rowName(e.i)}: ${e.cls}, ${e.text}`, !/NaN|undefined|null/.test(`${e.text}${e.cls ?? ''}`) && (!!f.data.picture || e.text.length > 2))
        if (slug === 'isolation-forest' && !f.data.picture) for (const e of o.list) { const r = U.rows[e.i], far = Math.max(...f.columns.map((_, j) => { let m = 0, v = 0; for (let i = 0; i < f.data.n; i++) m += f.data.X[i * f.data.d + j] / f.data.n; for (let i = 0; i < f.data.n; i++) v += (f.data.X[i * f.data.d + j] - m) ** 2 / f.data.n; return Math.abs(f.data.X[r * f.data.d + j] - m) / Math.sqrt(v) })); if (f.data.columns?.every?.((c) => c.kind !== 'class')) yes(`${x}: ${e.text} at ${far.toFixed(2)} deviations`, (e.text === 'an unusual mix of values') === far < 2) }
      }
    },
    'open: nothing changes without the question': async () => {
      for (const slug of ['pca', 'isolation-forest', 'autoencoder', 't-sne', 'umap', 'self-organising-map', 'independent-components', 'kernel-pca']) {
        const model = await modelOf(slug), data = await loadSet('penguins'), run = await train(model, data, { budget: { ms: 400 } }), f = factsOf({ model, data, result: run.result }), { values } = curvesOf(run.frames)
        is(`${slug}: no chapter`, F.opens(f, run), null); yes(`${slug}: no words of its own`, f.asked === null || f.asked === undefined); const w = curveWords(values, { slug, kind: f.kind }); if (w) is(`${slug}: the curve is called as before`, [w.title, w.name === 'loss' ? 'Loss' : w.label].join(), `How the training went,${w.name === 'loss' ? 'Loss' : w.label}`)
      }
      for (const [slug, id] of [['neural-network', 'penguins'], ['neural-network', 'auto-mpg'], ['decision-tree', 'penguins'], ['decision-tree', 'messages'], ['gradient-boosting', 'penguins'], ['gradient-boosting', 'auto-mpg'], ['logistic-regression', 'penguins'], ['k-means', 'penguins'], ['gaussian-mixture', 'strays']]) {
        const model = await modelOf(slug), data = await loadSet(id), run = await train(model, data), a = factsOf({ model, data, result: run.result }), b = factsOf({ model, asked: data.classes ? 'class' : 'number', data, result: run.result }), x = `${slug} on ${id}`, { values, steps } = curvesOf(run.frames), look = (f) => JSON.stringify([f.head, f.note, f.small, f.scores.map((s) => [s.label, s.text, s.say, s.than?.text])])
        is(`${x}: the same words with the question as without`, look(b), look(a)); is(`${x}: no chapter`, F.opens(b, run), null)
        const one = { slug, kind: a.kind }, p = curveWords(values, one), q = curveWords(values, { ...one, asked: 'class' })
        if (a.kind === 'groups') { is(`${x}: the curve keeps its heading`, q.title, p.title); continue } // what it measures is said there now
        is(`${x}: the same curve`, JSON.stringify(q), JSON.stringify(p)); is(`${x}: with the words it always had`, JSON.stringify([q.title, q.over, q.label, q.note, q.x, q.forest]), JSON.stringify(['How the training went', 'Loss over the steps', 'Loss', '', 'Step', false]))
        const page = (f, c) => partOf({ facts: f, model, data, result: run.result, run, curve: c && { steps, loss: values.loss, held: values.held ?? null, ...c }, date: '1 January 2027' }); is(`${x}: the same page`, String(page(b, q)), String(page(a, p)))
      }
    },
  }
}
