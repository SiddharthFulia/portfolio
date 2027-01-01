// What the page of a model says, as plain data and without React. page-text.mjs makes
// the HTML out of it that search engines and assistants read.
//
//   await modelText('k-means')     null when there is no such model
//
// Texts may hold `code`, **bold** and $formulas$; `tex` is a formula as it is written.
import { existsSync } from 'node:fs'
import { FAMILIES, LEVELS } from '../../src/ml/families.js'
import { MODELS } from '../../src/ml/list.js'

const entry = (slug) => { const m = MODELS.find((x) => x.slug === slug); return m && { title: m.title, path: `/ml/${slug}`, about: m.about } }

export async function modelText(slug) {
  const m = MODELS.find((x) => x.slug === slug), at = new URL(`../../src/ml/models/${slug}/`, import.meta.url)
  if (!m || !existsSync(new URL('page.js', at))) return null
  const [page, model] = await Promise.all(['page.js', 'model.js'].map((f) => import(new URL(f, at)).then((x) => x.default)))
  const family = FAMILIES.find((f) => f.id === m.family), row = MODELS.filter((x) => x.family === m.family), here = row.indexOf(m)
  return {
    ...m, level: LEVELS[m.level].name, family: family.name,
    idea: [page.idea].flat(), phases: page.phases ?? [], math: page.math ?? [], derive: page.derive ?? [], flow: page.flow ?? null,
    ways: (model.ways ?? []).map((w) => ({ title: w.label, ...page.ways?.[w.id] })),
    settings: (model.params ?? []).map((p) => [p.label, p.say]),
    cost: page.cost ?? null, good: page.good ?? [], bad: page.bad ?? [], mistakes: page.mistakes ?? [], code: page.code ?? {},
    related: (page.related ?? []).map(entry).filter(Boolean), sources: page.sources ?? [],
    near: [row[here - 1], row[here + 1]].filter(Boolean).map((x) => entry(x.slug)), row: row.filter((x) => x !== m).map((x) => entry(x.slug)),
  }
}
