// What every language file needs. A language is one file in this folder, named in
// code/languages.js, with:
//
//   id, name, ext, note        note: how a comment begins
//   runs                       "here" in the visitor's browser, "server" in the public sandbox
//   type(type)                 int[][] in its own words
//   value(type, v)             a value as source
//   many(type, steps, v)       a long regular one in short form, see code/short.js; only for "server"
//   parts                      node classes (tree, list), and what turns values into them and back
//   build({ problem, code, inputs, wants, token })   a whole program, see programs.js
//   starter(problem)           an empty solution
//
// Types: see code/values.js.
import { short } from '../short.js'
import { typeOf } from '../values.js'

export { typeOf }
export const json = (v) => JSON.stringify(v)
export const snake = (name) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
export const isClass = (problem) => problem.call.kind === 'class'
export const inner = (type) => type.slice(0, -2)
export const real = (v) => (Number.isInteger(v) ? `${v}.0` : String(v))
export const isNode = (type) => /^(tree|list|ring)/.test(type)

/** Does any type of the problem have this base? */
export const uses = (problem, base) => {
  const { takes, gives, does = {} } = problem.call
  return [...Object.values(takes).map((t) => t.type), gives, ...Object.values(does).flatMap(({ takes: t = {}, gives: g }) => [...Object.values(t), g])].some((t) => t && t !== 'void' && typeOf(t).base === base)
}
/** The named parts of a language, without those for nodes the problem has none of. A ring is made of the nodes of a list. */
const needs = (problem, name) => !isNode(name) || uses(problem, name.slice(0, 4)) || (/^list(Show)?$/.test(name) && uses(problem, 'ring'))
export const some = (lang, problem, names, between = '\n') => names.filter((n) => needs(problem, n)).map((n) => lang.parts[n]).join(between)

/** The arguments of a call as source: findPair(new int[]{2, 7}, 9). */
export const given = (lang, problem, input) => Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([key, t]) => {
  const steps = lang.many && short(t.type, input[key])
  return steps ? lang.many(t.type, steps, input[key]) : lang.value(t.type, input[key])
})
/** [key, type] of what a solution, or the constructor of a class, takes. */
export const fieldsOf = (problem) => Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([k, t]) => [k, t.type])
/** The names of the arguments that have to be the same after the call (stays: true). */
export const stays = (problem) => (isClass(problem) ? [] : fieldsOf(problem).map(([k]) => k).filter((k) => problem.call.takes[k].stays))
/** The calls made on a class: [["push", 4], ["min"]]. */
export const verbs = (problem, input) => input[Object.keys(problem.call.takes).find((k) => problem.call.takes[k].type === 'calls')]
export const verbCall = (lang, problem, [verb, ...args], name = verb) => `${name}(${Object.values(problem.call.does[verb].takes ?? {}).map((t, i) => lang.value(t, args[i])).join(', ')})`
export const isVoid = (problem, verb) => (problem.call.does[verb].gives ?? 'void') === 'void'
