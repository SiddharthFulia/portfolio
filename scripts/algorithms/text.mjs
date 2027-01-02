// What the pages of the library say, as plain data and without React. page-text.mjs
// makes the HTML that search engines and assistants read out of it.
//
//   await problemText('pair-with-given-sum')
//   await sectionText('hashing')            both null when there is no such page
//   await problemsOn('hash-tables')         the problems that belong to a lesson
//   await topicOf('hash-tables')            the topic a lesson belongs to first
//
// `code` is ready to print. Everything else may hold `code` and **bold**.
import { bestTime } from '../../src/algorithms/cost.js'
import { SECTIONS, SECTION_BY_ID, levelOf } from '../../src/algorithms/sections.js'
import { pathOf, sectionPath } from '../../src/algorithms/entry.js'
import { withoutMarks } from '../../src/algorithms/code/languages.js'
import { spoken } from '../../src/algorithms/code/spoken.js'
import { runSteps } from '../../src/algorithms/scene/run.js'
import { spell } from '../../src/algorithms/scene/words.js'
import { homeOf } from '../../src/algorithms/ui/topic/homes.js'
import { TOPICS_BY_SLUG } from '../../src/components/algorithms/topics.js'
import { allProblems, partsOf, relatedTo } from './files.mjs'

let read
const problems = () => (read ??= allProblems())
const link = (p) => ({ title: p.title, path: pathOf(p.slug), about: p.about })

const say = (p, all) => ({
  path: pathOf(p.slug),
  title: p.title,
  about: p.about,
  known: p.known ?? [],
  level: levelOf(p.level).name,
  tags: p.tags,
  section: { title: SECTION_BY_ID[p.section].title, path: sectionPath(p.section) },
  also: (p.sections ?? []).map((id) => ({ title: SECTION_BY_ID[id].name, path: sectionPath(id) })),
  task: p.task,
  asked: runSteps(p.asks, p.examples[0].in).frames.map((f) => f.say),
  examples: p.examples.map((e) => ({ input: spoken(p, e.in), output: spell(e.out), why: e.why })),
  limits: p.limits.map((l) => ({ is: l.is, so: l.so ?? null })),
  hints: p.hints,
  approaches: p.approaches.map((a) => ({
    name: a.name, time: a.time, space: a.space, cost: a.cost, idea: [a.idea].flat(), right: [a.right].flat(), use: a.use,
    code: Object.fromEntries(Object.entries(a.code).map(([id, code]) => [id, withoutMarks(code).text])),
  })),
  mistakes: p.mistakes.map(({ title, text, shows }) => ({ title, text, shows: shows && spoken(p, shows) })),
  questions: p.questions.map(({ q, a }) => ({ question: q, answer: a })),
  related: relatedTo(p, all).map(link),
  topics: (p.topics ?? []).map((t) => ({ title: TOPICS_BY_SLUG[t].title, path: `/algorithms/${t}` })),
})

export async function problemText(slug) {
  const all = await problems(), p = all.find((x) => x.slug === slug)
  return p ? say(p, all) : null
}
export const problemsOn = async (topic) => (await problems()).filter((p) => p.topics?.includes(topic)).map(link)
export async function topicOf(lesson) {
  const s = homeOf(lesson)
  return { name: s.name, path: sectionPath(s.id), problems: (await problems()).filter((p) => p.section === s.id).length }
}
export async function sectionText(id) {
  const s = SECTIONS.find((x) => x.id === id), parts = await partsOf(id, await problems())
  if (!s || !parts.length) return null
  const line = (p) => ({ ...link(p), level: levelOf(p.level).name, time: bestTime(p.approaches) })
  return { path: sectionPath(id), title: s.title, about: s.about, intro: s.intro, parts: parts.map((part) => ({ title: part.title, about: part.about, problems: part.problems.map(line) })), topics: s.topics.map((t) => ({ title: TOPICS_BY_SLUG[t].title, path: `/algorithms/${t}` })) }
}
