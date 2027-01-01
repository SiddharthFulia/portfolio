// What is needed to go on with a run that reads a file, after the page was closed: which
// file it was, what the first look at it gave, and for a run in this browser what the
// model has learned so far. Never the file itself. Where a browser refuses to keep
// things (no room, a private window, another tab of an older version), keepRun() gives false: the run goes on, and the page says that it can't be taken up again later.
//
//   { id, where, slug, name, print, from: { survey, settled, recipe } | { made }, options, keep?, curve?, told?: { recipe, columns }, at }
// Of a run elsewhere that is over, { id, where, slug, name, told } stays: what its columns mean.
import { reader } from './stream.js'

const DAYS = 14 * 86_400_000
let opened = null

const open = () => (opened ??= new Promise((yes, no) => {
  const ask = indexedDB.open('sid-ml', 2)
  ask.onupgradeneeded = () => { const db = ask.result, there = db.objectStoreNames; if (!there.contains('runs')) db.createObjectStore('runs', { keyPath: 'id' }); if (!there.contains('facts')) db.createObjectStore('facts') }
  ask.onsuccess = () => { ask.result.onversionchange = () => { ask.result.close(); opened = null }; yes(ask.result) }
  ask.onerror = () => no(ask.error)
  ask.onblocked = () => no(new Error('Another tab holds an older version.')) // else this would wait until that tab is closed
}).catch((e) => { opened = null; throw e }))
const work = (mode, act) => open().then((db) => new Promise((yes, no) => {
  const t = db.transaction(['runs', 'facts'], mode), ask = act(t.objectStore('runs'), t.objectStore('facts'))
  t.oncomplete = () => yes(ask?.result)
  t.onerror = () => no(t.error)
  t.onabort = () => no(t.error)
}))

// What the looks at the file gave is large (up to 24 MB of sampled rows) and never changes: it stands apart and is written once. So do the
// rows that are set aside for the scores (`keep.kept`, some MB): they only grow in the first pass. What the model has learned changes every 20 seconds.
const FACTS = ['survey', 'settled', 'rows'], keyOf = (id, fact) => `${id}/${fact}`
const written = new WeakMap() // a survey → for which run it stands there
let drops = 0                 // after one was dropped everything is written again
const mark = (id) => `${id} ${drops}`
let last = null               // the rows that were written last, they come as a new copy each time
const alike = (a, b) => a === b || (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => alike(a[k], b[k])))

export async function keepRun({ from, keep, ...entry }) {
  const { id } = entry, { survey, settled, ...way } = from ?? {}, { kept, ...state } = keep ?? {}, mine = mark(id)
  if (last && kept && written.get(last) === mine && alike(last, kept)) keep = { ...keep, kept: last }
  const all = { survey, settled, rows: keep?.kept }
  const fresh = FACTS.filter((f) => all[f] && written.get(all[f]) !== mine)
  for (const f of fresh) written.set(all[f], mine)
  if (all.rows) last = all.rows
  try {
    await work('readwrite', (runs, facts) => {
      for (const f of fresh) facts.put(all[f], keyOf(id, f))
      if (!from) for (const f of FACTS) facts.delete(keyOf(id, f))
      return runs.put({ ...entry, ...(from && { from: way }), ...(keep && { keep: state }), at: Date.now() })
    })
    return true
  } catch { for (const f of fresh) written.delete(all[f]); return false }
}
export const dropRun = (id) => { drops++; last = null; return work('readwrite', (runs, facts) => { for (const f of FACTS) facts.delete(keyOf(id, f)); return runs.delete(id) }).catch(() => {}) }
/** It is over: only what its columns mean is still of use. */
export const leaveRun = (id) => keptRun(id).then((e) => (e?.told ? keepRun({ id, where: e.where, slug: e.slug, name: e.name, told: e.told }) : dropRun(id)))
export async function keptRun(id) {
  const found = {}
  try {
    const entry = await work('readonly', (runs, facts) => { for (const f of FACTS) { const ask = facts.get(keyOf(id, f)); ask.onsuccess = () => { if (ask.result) found[f] = ask.result } } return runs.get(id) })
    if (!entry?.from) return entry
    const { rows, ...facts } = found
    for (const f in found) written.set(found[f], mark(id))
    if (rows) last = rows
    return { ...entry, from: { ...entry.from, ...facts }, ...(entry.keep && { keep: { ...entry.keep, ...(rows && { kept: rows }) } }) }
  } catch { return undefined }
}
/** All of them, the newest first, without what the looks at their files gave. Old ones go. */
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
  if (samePrint(kept.from.survey?.print ?? kept.print, print) === 'other') throw not('OTHER_FILE', 'This is another file than the one this run began with.')
  return { from: { ...kept.from, file } }
}
