// What a run is made of, and how it stands in the address: a link shows the same run.
//
//   { set, way, seed, params, other: null | { way, params } }
//
//   /ml/k-means?data=moons&way=random&seed=4&k=5&vs=batch&vs-k=5
//
// Only what differs from the page's own start is written. `other` is the second run of
// the comparison: same data, same seed, its own way and settings.
import { startValues } from '../parts/Param.jsx'

const TAKEN = ['data', 'way', 'seed', 'vs']
const nameOf = (id) => (TAKEN.includes(id) || id.startsWith('vs-') ? `set-${id}` : id)

export const firstSetup = ({ page, model }) => ({
  set: page.stage.set ?? page.stage.sets?.[0] ?? null,
  way: page.stage.way ?? model.ways[0].id,
  seed: 1,
  params: { ...startValues(model.params), ...page.stage.params },
  other: null,
})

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

export function readSetup(search, { page, model }) {
  const q = new URLSearchParams(search), first = firstSetup({ page, model }), seed = Number(q.get('seed'))
  const way = (id, otherwise) => (model.ways.some((w) => w.id === id) ? id : otherwise)
  const params = paramsFrom(q, model, first.params)
  return {
    set: page.stage.sets?.includes(q.get('data')) ? q.get('data') : first.set,
    way: way(q.get('way'), first.way),
    seed: Number.isInteger(seed) && seed > 0 && seed < 1e9 ? seed : 1,
    params,
    other: !q.has('vs') ? null : model.ways.some((w) => w.id === q.get('vs')) ? { way: q.get('vs'), params: paramsFrom(q, model, params, 'vs-') } : otherOf({ way: way(q.get('way'), first.way), params }, model),
  }
}

/** The search of the address for this setup. What belongs to somebody else (utm_…) stays. */
export function writeSetup(setup, { page, model }, search = '') {
  const q = new URLSearchParams(search), first = firstSetup({ page, model })
  const put = (name, v, start) => (v === start || v === null || v === undefined ? q.delete(name) : q.set(name, write(v)))
  put('data', setup.set, first.set); put('way', setup.way, first.way); put('seed', setup.seed, 1)
  for (const p of model.params) put(nameOf(p.id), setup.params[p.id], first.params[p.id])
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
