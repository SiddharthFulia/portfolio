// What the pages download, and when. The lists come from the problem files
// themselves (scripts/algorithms/plugin.mjs), none is written by hand.
import { shardOf, unpacked } from './entry.js'

const own = (list, key) => (Object.hasOwn(list, key) ? list[key] : undefined) // addresses are typed by hand too
const once = (load) => { let p; return () => (p ??= load().catch((e) => { p = null; throw e })) }

/** Every problem with title, section, level and techniques: for lists and counts. */
export const loadList = once(() => import('virtual:algorithms/names').then((m) => m.default.map(unpacked)))

/** The same problems with their other names in `also`, more than twice as much to download: for searching. */
export const loadNames = once(() => Promise.all([loadList(), import('virtual:algorithms/words')]).then(([list, { default: words }]) => {
  list.forEach((p, i) => { p.also = words[i] })
  return list
}))

/** The problems of one section with their sentences, null when there is no such section. */
export const loadSection = (id) => import('virtual:algorithms/sections').then((m) => own(m.default, id)?.().then((s) => s.default) ?? null)

/** The same with the parts of the topic: { list, parts: [{ id, title, about }] }, each problem names its `part`. */
export const loadParts = (id) => import('virtual:algorithms/sections').then((m) => own(m.default, id)?.().then((s) => ({ list: s.default, parts: s.parts })) ?? null)

/** One problem: { problem, part: { id, title }, related, before, after }, null when there is none. */
export const loadProblem = async (slug) => {
  const { default: shards } = await import('virtual:algorithms/shards')
  const entry = own((await shards[shardOf(slug, shards.length)]()).default, slug)
  if (!entry) return null
  const { load, ...around } = entry
  return { problem: { ...(await load()).default, slug, section: around.section }, ...around }
}

/** The problems that belong to one of the hand-made topic pages. */
export const loadForTopic = (slug) => import('virtual:algorithms/topics').then((m) => own(m.default, slug)?.().then((t) => t.default) ?? null)
