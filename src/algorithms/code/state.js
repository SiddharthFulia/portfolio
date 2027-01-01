// Page and server go out one after the other, so for some minutes they can have different versions of a question.
//
//   stateOf(problem, lang)   "k3x9ab2f1c.2000.256": what is judged, and the time and memory for this language
//   coreOf(problem)          the first part, the same for every language
//
// A press brings the state of the page along, and the server compares it with its own. In it is what a visitor would
// trip over: what is called with which values, the samples, the names, sizes and small inputs of the hidden tests.
// Not in it, because nobody should be sent away for it: sentences and labels, the other languages, and whatever a
// function makes. The build writes functions shorter, and browsers can count the last digit of a sine differently.
// So whoever changes the `make` of a hidden test gives the test another name or size too.
import { limitsOf } from '../run/limits.js'
import { hiddenOf } from './tests.js'

const fields = (takes) => Object.fromEntries(Object.entries(takes ?? {}).map(([key, field]) => {
  if (!field || typeof field !== 'object') return [key, field]
  const { label, lettersSay, ...rest } = field
  return [key, rest]
}))
const called = (call) => ({ ...call, takes: fields(call.takes), ...(call.does && { does: Object.fromEntries(Object.entries(call.does).map(([verb, d]) => [verb, { ...d, takes: fields(d.takes) }])) }) })

/** 53 bits of a text, without waiting. Against a mix-up, not against anybody who wants one. */
function short(text) {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

export const coreOf = (problem) => short(JSON.stringify([called(problem.call), problem.examples.map((e) => [e.in, e.out]), hiddenOf(problem).map((h) => [h.name, h.size ?? null, h.in ?? null])]))
export const stateOf = (problem, lang) => { const { time, memory } = limitsOf(problem, lang); return `${coreOf(problem)}.${time}.${memory}` }
