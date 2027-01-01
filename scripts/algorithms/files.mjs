// The problems of src/algorithms/problems, read from the folder. For everything
// that runs in Node: the build, the sitemap, the tests, the readable text.
//
//   problemFiles()          [{ slug, section, file }] in the order of the list
//   await allProblems()     the same with everything that is in the files
//   relatedTo(p, all)       what to go on with: what the file names, then the nearest others
//   await partsOf(id, all)  one topic in its parts: [{ id, title, about, problems }], from src/algorithms/parts/<id>.js
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { LEVELS, sectionsOf } from '../../src/algorithms/sections.js'

// PROBLEMS=<folder>/ checks the files of another copy, one that somebody is writing in, with the scripts of this one.
const FOLDER = process.env.PROBLEMS ?? fileURLToPath(new URL('../../src/algorithms/problems/', import.meta.url)).replaceAll('\\', '/')

export const problemFiles = () => readdirSync(FOLDER, { withFileTypes: true }).filter((d) => d.isDirectory())
  .flatMap((d) => readdirSync(FOLDER + d.name).filter((f) => f.endsWith('.js')).map((f) => ({ slug: f.slice(0, -3), section: d.name, file: `${FOLDER}${d.name}/${f}` })))

export async function allProblems(files = problemFiles()) {
  const all = await Promise.all(files.map(async (f) => ({ ...f, ...(await import(pathToFileURL(f.file).href)).default })))
  return all.sort((a, b) => a.rank - b.rank || (a.slug < b.slug ? -1 : 1))
}

// Who shares a technique, a topic or a lesson with whom is noted once for the whole list: asked anew for each of thousands it takes seconds.
const notes = new WeakMap()
function notesOf(all) {
  let n = notes.get(all)
  if (!n) {
    notes.set(all, n = { at: new Map(), with: new Map() })
    all.forEach((p, i) => {
      n.at.set(p.slug, i)
      for (const what of ofWhat(p)) n.with.get(what)?.push(i) ?? n.with.set(what, [i])
    })
  }
  return n
}
const ofWhat = (p) => [...p.tags.map((t) => `tag ${t}`), `in ${p.section}`, ...(p.topics ?? []).map((t) => `lesson ${t}`)]
const WORTH = { tag: 3, in: 2, lesson: 1 }
export function relatedTo(p, all, most = 4) {
  const { at, with: sharing } = notesOf(all), named = (p.related ?? []).map((s) => all[at.get(s)]).filter(Boolean)
  if (named.length >= most) return named
  const near = new Uint8Array(all.length), off = (i) => Math.abs(all[i].rank - p.rank), best = []
  for (const what of ofWhat(p)) { const worth = WORTH[what.split(' ')[0]]; for (const i of sharing.get(what)) near[i] += worth }
  for (let i = 0; i < near.length; i++) {
    if (near[i] < 2 || all[i] === p || named.includes(all[i])) continue
    let k = best.length
    while (k && (near[i] - near[best[k - 1]] || off(best[k - 1]) - off(i)) > 0) k--
    if (k < most - named.length) { best.splice(k, 0, i); best.length = Math.min(best.length, most - named.length) }
  }
  return [...named, ...best.map((i) => all[i])]
}

const PARTS = fileURLToPath(new URL('../../src/algorithms/parts/', import.meta.url)).replaceAll('\\', '/')
/** What parts/<id>.js says, null when there is no such file. */
export const partList = async (id) => (existsSync(`${PARTS}${id}.js`) ? (await import(pathToFileURL(`${PARTS}${id}.js`).href)).default : null)
const levelAt = (p) => LEVELS.findIndex((l) => l.id === p.level)
/** A problem stands in the part that names it, or in the one it names itself (`parts: { arrays: 'prefix-sums' }`).
    In a part the easy ones come first, and those of one level in the order of the list, then by rank.
    One without a part stands at the end under "More", and scripts/check-parts.mjs says so. One of another
    topic that belongs here too (`sections`) and has no part here stands with its like at the very end. */
export async function partsOf(id, all) {
  const left = new Map(all.filter((p) => sectionsOf(p).includes(id)).map((p) => [p.slug, p]))
  const take = (slugs) => slugs.flatMap((slug) => { const p = left.get(slug); left.delete(slug); return p ?? [] })
  const parts = (await partList(id) ?? []).map((part) => ({ ...part, problems: take(part.problems) }))
  for (const part of parts) part.problems = [...part.problems, ...take([...left.values()].filter((p) => p.parts?.[id] === part.id).map((p) => p.slug))].sort((a, b) => levelAt(a) - levelAt(b))
  const rest = [...left.values()], own = rest.filter((p) => p.section === id), guests = rest.filter((p) => p.section !== id)
  if (own.length) parts.push({ id: 'more', title: parts.length ? 'More' : 'All problems', about: '', problems: own })
  if (guests.length) parts.push({ id: 'also', title: 'From other topics', about: 'At home in another topic, and a good exercise for this one too.', problems: guests.sort((a, b) => levelAt(a) - levelAt(b) || a.rank - b.rank) })
  return parts.filter((part) => part.problems.length)
}
