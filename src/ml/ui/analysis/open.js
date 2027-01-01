// What the chapters and the report of a model without an answer show: the numbers of fewer.js for one run, each worked out once, and the words that go with a row.
import { drive } from '../../core/analysis.js'
import { startRun } from '../../core/client.js'
import { num } from '../../stage/fmt.js'
import { nameOfRow } from './facts.js'
import * as F from './fewer.js'
import { spreadOf, tellingColumns } from './rows.js'
import * as S from './say.js'

/** What several chapters ask for is worked out once for each result. */
const kept = new WeakMap()
async function* once(f, run, name, make) {
  if (!kept.has(f.result)) kept.set(f.result, new Map())
  const own = kept.get(f.result)
  if (!own.has(name)) own.set(name, yield* make(await F.stateOf(run, f)))
  return own.get(name)
}
const places = (f, run) => once(f, run, 'places', (state) => F.placesOf(f, state))
/** Trains the same model beside the page with other settings: says how far it is, { done, of }, and gives its state. When the walk is ended early, so is the training. */
async function* trained(f, run, params) {
  const { slug, way, seed } = run.job ?? f.result
  let now = { done: 0, of: 1 }
  const r = startRun(slug, { data: f.data, params, way, seed, look: false }, { onFrames: (list) => { const e = list.at(-1); if (e?.of > 0) now = { done: Math.min(e.step, e.of), of: e.of } } }), ended = r.result.then(() => true)
  ended.catch(() => {}) // nobody may be waiting any more when it fails
  try {
    while (!(await Promise.race([ended, new Promise((next) => { setTimeout(next, 120, false) })]))) yield now
    return f.model.load(await r.save())
  } finally { r.drop() }
}
/** Walks for drive() of core/analysis.js, one for each chapter. */
export const walks = {
  map: (f, run) => once(f, run, 'map', async function* () { return yield* F.paintedOf(f, yield* places(f, run)) }),
  keeps: (f, run, long = false) => once(f, run, long ? 'keeps, longer' : 'keeps', (state) => F.keptOf(f, state, { long, again: (params) => trained(f, run, params) })),
  ties: async function* (f, run) { const P = yield* places(f, run); return { ...(yield* F.tiesOf(f.data, P)), of: P.k } },
  near: (f, run) => once(f, run, 'near', (state) => F.keptNear(f, state)),
  copies: (f, run) => once(f, run, 'copies', (state) => F.lostBy(f, state)),
  scores: (f, run) => once(f, run, 'scores', async function* (state) { return { ...(yield* F.unusualOf(f, state)), state } }),
}

/* ── Unusual rows in words. U: the scores ── */

/** The run as the list of rows wants it: the looked at rows, and no answer of the model. */
const asList = (f, U) => ({ ...f, k: 0, at: { rows: U.rows, n: U.n, P: null }, rowName: (i) => nameOfRow(f.data, U.rows[i]) })
/** The columns of a row that its copy misses most. */
export function missedColumns(f, U, e) {
  const r = U.rows[e.i], { off, copy } = F.copyOf(U.state, f.data, r)
  return { copy, list: f.columns.map((name, j) => ({ j, name, v: f.data.X[r * f.data.d + j], copy: copy[j], pull: off[j], s: spreadOf(f.data, j) })).sort((a, b) => b.pull - a.pull || a.j - b.j) }
}
/** What stands in the line of a row: its class where one is known, and the one column that tells the most. alone: there is no mix of values that could be unusual. */
function lineOf(f, U, L, e, alone) {
  const { data } = f, r = U.rows[e.i], cls = f.truth && data.y ? f.truth[data.y[r]] ?? null : null, say = (c, v) => (c.s.options ? c.s.options[v] ?? '–' : S.value(v, c.name))
  let text = ''
  if (!data.picture && data.d <= 400) {
    const c = U.way === 'copies' ? missedColumns(f, U, e).list[0] : tellingColumns(L, e)[0], own = c && `${S.bare(c.name)}${c.s.options || /\d$/.test(S.bare(c.name)) ? ':' : ''} ${say(c, c.v)}`
    text = !c ? '' : U.way === 'copies' ? `${own}${c.s.options ? '' : `, rebuilt as ${say(c, c.copy)}`}` : c.s.options || c.pull >= 2 || alone ? own : 'an unusual mix of values'
  }
  return { cls, text }
}
/** The most unusual rows with their words: { L: asList(), list, say, note }. most: how many the list has. */
export function strangersOf(f, U, most = 12) {
  const L = asList(f, U), list = F.strangest(U, most), rare = F.rareName(f, U), copies = U.way === 'copies', all = F.standing(U.score), alone = f.data.d === 1 || all.same === all.n
  return {
    L, list: list.map((e) => ({ ...e, ...lineOf(f, U, L, e, alone) })), say: S.strangers(list, all, { way: U.way, rare: rare.name && { name: rare.name, hits: list.filter((e) => f.data.y[U.rows[e.i]] === rare.c).length } }, L.rowName),
    note: S.join(copies ? 'The error of a row is how far its copy is off; 1 is as much as rows differ from their mean.' : 'The score goes from 0 to 1. A row that a few random cuts set apart from all others comes near 1.', S.sample(U.n, U.of), 'Unusual is not wrong: look at a row before you throw it away.'),
  }
}
/** Where the line between unusual and not comes from. L: lineFor() of fewer.js. */
export function limitNote(f, U, L) {
  const { params = {} } = f.result, from = num(L.start)
  return S.join(U.way === 'copies' ? `This model sets no limit of its own. The line begins at ${from}, with ${S.percent(F.above(U.score, L.start).marked / U.n)} of the rows above it.` : params.auto ? 'The model itself draws it at 0.5.' : `The model itself draws it at ${from}, as it was told to mark ${S.percent(params.share ?? 0.05)} of the rows.`, L.scale.steep ? 'A few scores are far above the rest, so each step to the right multiplies.' : '', S.sample(U.n, U.of))
}

/** All of it for the report: { map, keeps, ties, near, copies } or { strange, limit, copies }, null for a model that has nothing of this. What fails is left out. */
export async function openOf(f, run, stop = () => false) {
  const kind = F.opens(f, run), { slug } = f, wide = f.data?.d > 1, out = {}, get = (name) => drive(walks[name](f, run), { stop }).catch((e) => { if (!stop()) console.error(e); return null })
  if (!kind) return null
  if (kind === 'kept') return { keeps: await get('keeps') }
  if (kind === 'strays') {
    const U = await get('scores')
    if (U) { const rare = F.rareName(f, U), line = F.lineFor(f, U, rare.c); out.strange = strangersOf(f, U, 8); out.limit = { U, line, name: rare.name, note: limitNote(f, U, line) } }
  } else {
    const m = await get('map')
    if (m) out.map = { m, hue: m.hues[m.best] }
    if (wide && ['pca', 'kernel-pca'].includes(slug)) out.keeps = await get('keeps')
    if (wide && ['pca', 'kernel-pca', 'independent-components', 'autoencoder'].includes(slug)) out.ties = await get('ties')
    if (['t-sne', 'umap', 'self-organising-map'].includes(slug)) out.near = await get('near')
  }
  if (wide && slug === 'autoencoder') out.copies = await get('copies')
  return out
}
