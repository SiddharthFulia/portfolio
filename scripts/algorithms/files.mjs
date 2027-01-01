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

export function relatedTo(p, all, most = 4) {
  const named = (p.related ?? []).map((s) => all.find((x) => x.slug === s)).filter(Boolean)
  const near = (x) => 3 * x.tags.filter((t) => p.tags.includes(t)).length + 2 * (x.section === p.section) + (x.topics ?? []).filter((t) => p.topics?.includes(t)).length
  const rest = named.length >= most ? [] : all.filter((x) => x !== p && !named.includes(x)).map((x) => [near(x), x]).filter(([n]) => n > 1)
    .sort(([a, x], [b, y]) => b - a || Math.abs(x.rank - p.rank) - Math.abs(y.rank - p.rank)).map(([, x]) => x)
  return [...named, ...rest.slice(0, Math.max(0, most - named.length))]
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
