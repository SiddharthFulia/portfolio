// Does every problem of the algorithm library stand in exactly one part of its topic?
//   node scripts/check-parts.mjs [topic ...]     see src/algorithms/parts/README.md
import { partList, problemFiles } from './algorithms/files.mjs'
import { FAMILIES, SECTIONS } from '../src/algorithms/sections.js'

const files = problemFiles(), wanted = process.argv.slice(2), wrong = []
const ids = SECTIONS.map((s) => s.id).filter((id) => files.some((f) => f.section === id))
for (const id of wanted) if (!ids.includes(id)) wrong.push(`there is no topic "${id}"`)
const shelved = FAMILIES.flatMap((f) => f.topics)
for (const id of SECTIONS.map((s) => s.id)) if (shelved.filter((x) => x === id).length !== 1) wrong.push(`${id}: stands ${shelved.filter((x) => x === id).length} times in FAMILIES of sections.js`)

let parts = 0, problems = 0
for (const id of wanted.length ? ids.filter((x) => wanted.includes(x)) : ids) {
  const bad = (what) => wrong.push(`${id}: ${what}`)
  const list = await partList(id), here = files.filter((f) => f.section === id).map((f) => f.slug), seen = new Map()
  if (!list) { bad('has no file in src/algorithms/parts'); continue }
  if (list.length < 2 || list.length > 8) bad(`${list.length} parts, 2 to 8 are allowed`)
  for (const part of list) {
    const at = `part "${part.id}"`
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(part.id) || part.id === 'more') bad(`${at}: this id does not work in an address`)
    if (list.filter((x) => x.id === part.id || x.title === part.title).length > 1) bad(`${at}: its id or title is there twice`)
    if (!part.title || part.title.length > 26) bad(`${at}: the title has ${part.title?.length ?? 0} characters, 1 to 26 are allowed`)
    if (!part.about || part.about.length > 90) bad(`${at}: the sentence has ${part.about?.length ?? 0} characters, 1 to 90 are allowed`)
    if (part.problems.length < 2 || part.problems.length > 12) bad(`${at}: ${part.problems.length} problems, 2 to 12 are allowed`)
    for (const slug of part.problems) {
      if (!here.includes(slug)) bad(`${at}: "${slug}" is no problem of this topic`)
      if (seen.has(slug)) bad(`"${slug}" stands in "${seen.get(slug)}" and in "${part.id}"`)
      seen.set(slug, part.id)
    }
  }
  for (const slug of here) if (!seen.has(slug)) bad(`"${slug}" stands in no part`)
  parts += list.length; problems += seen.size
}
if (wrong.length) { console.error(wrong.slice(0, 60).join('\n')); console.error(`${wrong.length} things are wrong with the parts of the topics.`); process.exit(1) }
console.log(`${problems} problems stand in ${parts} parts.`)
