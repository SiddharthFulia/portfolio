// What is needed to go on with a run that reads a file, after the page was closed: which
// file it was, what the first look at it gave, and for a run in this browser what the
// model has learned so far. Never the file itself. Where a browser refuses to keep
// things, a run simply cannot be continued later.
//
//   { id, where, slug, name, print, from: { survey, settled, recipe } | { made }, options, keep?, curve?, told?: { recipe, columns }, at }
// Of a run elsewhere that is over, { id, where, slug, name, told } stays: what its columns mean.
import { reader } from './stream.js'

const DAYS = 14 * 86_400_000
let opened = null

const open = () => (opened ??= new Promise((yes, no) => {
  const ask = indexedDB.open('sid-ml', 1)
  ask.onupgradeneeded = () => ask.result.createObjectStore('runs', { keyPath: 'id' })
  ask.onsuccess = () => yes(ask.result)
  ask.onerror = () => no(ask.error)
}).catch((e) => { opened = null; throw e }))
const work = (mode, act) => open().then((db) => new Promise((yes, no) => {
  const t = db.transaction('runs', mode), ask = act(t.objectStore('runs'))
  t.oncomplete = () => yes(ask?.result)
  t.onerror = () => no(t.error)
  t.onabort = () => no(t.error)
}))

export const keepRun = (entry) => work('readwrite', (s) => s.put({ ...entry, at: Date.now() })).then(() => true, () => false)
export const dropRun = (id) => work('readwrite', (s) => s.delete(id)).catch(() => {})
/** It is over: only what its columns mean is still of use. */
export const leaveRun = (id) => keptRun(id).then((e) => (e?.told ? keepRun({ id, where: e.where, slug: e.slug, name: e.name, told: e.told }) : dropRun(id)))
export const keptRun = (id) => work('readonly', (s) => s.get(id)).catch(() => undefined)
/** All of them, the newest first. Old ones go. */
export async function keptRuns() {
  const all = await work('readonly', (s) => s.getAll()).catch(() => [])
  const [fresh, old] = [[], []]
  for (const e of all) (Date.now() - e.at < DAYS ? fresh : old).push(e)
  for (const e of old) dropRun(e.id)
  return fresh.sort((a, b) => b.at - a.at)
}

const not = (code, message) => Object.assign(new Error(message), { code })
/**
 * Where the pieces of a kept run come from, once its file is there again. Rows that were made from a
 * seed need no file. → { from }, or an error with the code NOT_KEPT, NO_FILE, OTHER_FILE or FILE_UNREADABLE.
 */
export async function again(kept, file) {
  if (!kept?.from) throw not('NOT_KEPT', 'This run was begun in another browser, so only that one can go on with it.')
  if (kept.from.made) return { from: kept.from }
  if (!file) throw not('NO_FILE', 'The file has to be picked again.')
  const { printOf, samePrint } = await reader()
  let print
  try { print = await printOf(file) } catch { throw not('FILE_UNREADABLE', 'This file can’t be read.') }
  if (samePrint(kept.from.survey.print, print) === 'other') throw not('OTHER_FILE', 'This is another file than the one this run began with.')
  return { from: { ...kept.from, file } }
}
