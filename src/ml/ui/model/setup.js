// What a run is made of, and how it stands in the address: a link shows the same run.
//
//   { set, way, seed, params, drawn: null | { w, h, kinds }, other: null | { way, params } }
//
//   /ml/k-means?data=moons&way=random&seed=4&k=5&vs=batch&vs-k=5
//
// Only what differs from the page's own start is written. `other` is the second run of
// the comparison: same data, same seed, its own way and settings. A model that learns by
// trying has worlds in the place of data: `set` names one, `drawn` is what was changed in it.
import { startValues } from '../parts/Param.jsx'
import { readDrawn, writeDrawn } from './live/worlds.js'

const TAKEN = ['data', 'way', 'seed', 'vs', 'world']
const nameOf = (id) => (TAKEN.includes(id) || id.startsWith('vs-') ? `set-${id}` : id)

const firstSet = ({ page, model }) => page.stage.set ?? page.stage.sets?.[0] ?? model.worlds?.[0].id ?? null
/** What there is to choose from: ids of data sets, or of worlds. */
export const setsOf = ({ page, model }) => page.stage.sets ?? model.worlds?.map((w) => w.id) ?? []
/** The world of a setup, with what was drawn into it, or null. */
export const worldOf = (model, set, drawn) => { const w = model.worlds?.find((x) => x.id === set); return w ? (w.draw && drawn ? { ...w, ...drawn } : w) : null }
// Some worlds come with the settings that suit them.
const startOf = ({ page, model }, set) => ({ ...startValues(model.params), ...page.stage.params, ...worldOf(model, set)?.params })

export const firstSetup = (loaded) => {
  const set = firstSet(loaded)
  return { set, way: loaded.page.stage.way ?? loaded.model.ways[0].id, seed: 1, params: startOf(loaded, set), drawn: null, other: null }
}
/** The same setup on other data. Only the settings that either world asks for change with it. */
export function onSet(loaded, setup, set) {
  const start = startOf(loaded, set), asked = Object.keys({ ...worldOf(loaded.model, setup.set)?.params, ...worldOf(loaded.model, set)?.params })
  const fit = (params) => ({ ...params, ...Object.fromEntries(asked.map((id) => [id, start[id]])) })
  return { ...setup, set, params: fit(setup.params), other: setup.other && { ...setup.other, params: fit(setup.other.params) } }
}

function read(p, text) {
  if (text === null) return undefined
  if (p.kind === 'switch') return text === '1' ? true : text === '0' ? false : undefined
  if (p.kind === 'text') return text.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, p.most ?? 200).trim() || undefined
  if (p.kind === 'choice') return p.choices.find(([v]) => String(v) === text)?.[0]
  const v = Number(text)
  if (text.trim() === '' || !Number.isFinite(v)) return undefined
  return Math.min(p.max, Math.max(p.min, p.kind === 'whole' ? Math.round(v) : v))
}
const write = (v) => (typeof v === 'boolean' ? (v ? '1' : '0') : String(v))
const paramsFrom = (q, model, start, before = '') => Object.fromEntries(model.params.map((p) => [p.id, read(p, q.get(before + nameOf(p.id))) ?? start[p.id]]))

export function readSetup(search, loaded) {
  const { model } = loaded, q = new URLSearchParams(search), first = firstSetup(loaded), seed = Number(q.get('seed'))
  const way = (id, otherwise) => (model.ways.some((w) => w.id === id) ? id : otherwise)
  const set = setsOf(loaded).includes(q.get('data')) ? q.get('data') : first.set, params = paramsFrom(q, model, startOf(loaded, set))
  return {
    set,
    drawn: worldOf(model, set)?.draw ? readDrawn(q.get('world')) : null,
    way: way(q.get('way'), first.way),
    seed: Number.isInteger(seed) && seed > 0 && seed < 1e9 ? seed : 1,
    params,
    other: !q.has('vs') ? null : model.ways.some((w) => w.id === q.get('vs')) ? { way: q.get('vs'), params: paramsFrom(q, model, params, 'vs-') } : otherOf({ way: way(q.get('way'), first.way), params }, model),
  }
}

/** The search of the address for this setup. What belongs to somebody else (utm_…) stays. */
export function writeSetup(setup, loaded, search = '') {
  const { model } = loaded, q = new URLSearchParams(search), first = firstSetup(loaded), start = startOf(loaded, setup.set)
  const put = (name, v, usual) => (v === usual || v === null || v === undefined ? q.delete(name) : q.set(name, write(v)))
  put('data', setup.set, first.set); put('way', setup.way, first.way); put('seed', setup.seed, 1)
  for (const p of model.params) put(nameOf(p.id), setup.params[p.id], start[p.id])
  put('world', setup.drawn && worldOf(model, setup.set)?.draw ? writeDrawn(setup.drawn) : null, null)
  put('vs', setup.other?.way ?? null, null)
  for (const p of model.params) put(`vs-${nameOf(p.id)}`, setup.other ? setup.other.params[p.id] : null, setup.params[p.id])
  const text = q.toString()
  return text ? `?${text}` : ''
}

/** The settings that belong to a way, the most important ones first. */
export const paramsOf = (model, way) => model.params.filter((p) => !p.ways || p.ways.includes(way))

/** A second way to set beside the first: the next one in the list, or the same with other settings. */
export function otherOf({ way, params }, model) {
  const i = model.ways.findIndex((w) => w.id === way), next = model.ways[(i + 1) % model.ways.length]
  if (next.id !== way) return { way: next.id, params }
  const p = model.params.find((x) => x.kind === 'number' || x.kind === 'whole')
  if (!p) return { way, params }
  const far = params[p.id] * (p.log ? 10 : 2), v = far <= p.max ? far : Math.max(p.min, params[p.id] / (p.log ? 10 : 2))
  return { way, params: { ...params, [p.id]: p.kind === 'whole' ? Math.round(v) : +v.toPrecision(3) } }
}
