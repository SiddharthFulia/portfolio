// What a problem page says, as plain data and without React: for the HTML that
// search engines and assistants read.
//
//   await problemText('pair-with-given-sum')
//   await sectionText('hashing')            both null when there is no such page
//   await problemTexts()                    all problems, for a build
//
// `code` is ready to print. Everything else may hold `code` and **bold**, which
// plain() takes out.
import { bestTime } from '../../src/algorithms/cost.js'
import { SECTIONS, SECTION_BY_ID, levelOf } from '../../src/algorithms/sections.js'
import { pathOf, sectionPath } from '../../src/algorithms/entry.js'
import { languageOf, withoutMarks } from '../../src/algorithms/code/languages.js'
import { spoken } from '../../src/algorithms/code/programs.js'
import { runSteps } from '../../src/algorithms/scene/run.js'
import { spell } from '../../src/algorithms/scene/words.js'
import { TOPICS_BY_SLUG } from '../../src/components/algorithms/topics.js'
import { allProblems } from './files.mjs'

let read
const problems = () => (read ??= allProblems())
export const plain = (text) => text.replace(/`([^`]*)`/g, '$1').replace(/\*\*([^*]*)\*\*/g, '$1')
const link = (p) => ({ title: p.title, path: pathOf(p.slug), about: p.about })

const say = (p, all) => ({
  path: pathOf(p.slug),
  title: p.title,
  also: p.also ?? [],
  about: p.about,
  level: levelOf(p.level).name,
  tags: p.tags,
  section: { title: SECTION_BY_ID[p.section].title, path: sectionPath(p.section) },
  trail: [{ title: 'Algorithms', path: '/algorithms' }, { title: SECTION_BY_ID[p.section].title, path: sectionPath(p.section) }, { title: p.title, path: pathOf(p.slug) }],
  task: p.task,
  asked: runSteps(p.asks, p.examples[0].in).frames.map((f) => f.say),
  examples: p.examples.map((e) => ({ input: spoken(p, e.in), output: spell(e.out), why: e.why })),
  limits: p.limits.map((l) => ({ is: l.is, so: l.so ?? null })),
  hints: p.hints,
  tests: p.cases.map((c) => c.name),
  approaches: p.approaches.map((a) => ({
    name: a.name, time: a.time, space: a.space, cost: a.cost, idea: [a.idea].flat(), right: [a.right].flat(), use: a.use,
    code: Object.entries(a.code).map(([id, code]) => ({ language: languageOf(id).name, code: withoutMarks(code).text })),
  })),
  mistakes: p.mistakes,
  questions: p.questions.map(({ q, a }) => ({ question: q, answer: a })),
  related: p.related.map((s) => all.find((x) => x.slug === s)).filter(Boolean).map(link),
  topics: (p.topics ?? []).map((t) => ({ title: TOPICS_BY_SLUG[t].title, path: `/algorithms/${t}` })),
})

export async function problemText(slug) {
  const all = await problems(), p = all.find((x) => x.slug === slug)
  return p ? say(p, all) : null
}
export async function problemTexts() {
  const all = await problems()
  return all.map((p) => say(p, all))
}
export async function sectionText(id) {
  const s = SECTIONS.find((x) => x.id === id), list = (await problems()).filter((p) => p.section === id)
  return s && list.length ? { path: sectionPath(id), title: s.title, about: s.about, intro: s.intro, problems: list.map((p) => ({ ...link(p), level: levelOf(p.level).name, time: bestTime(p.approaches) })), topics: s.topics.map((t) => ({ title: TOPICS_BY_SLUG[t].title, path: `/algorithms/${t}` })) } : null
}
