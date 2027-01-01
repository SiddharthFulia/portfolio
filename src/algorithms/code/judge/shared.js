// What the files of this folder share. Each one is a language: ({ problem, code }) → the
// text of the whole program. What goes in and out of it is written in code/judged.js.
import { fieldsOf, isClass } from '../forms.js'

/** The names of the arguments that have to be the same after the call. */
export const stays = (problem) => (isClass(problem) ? [] : fieldsOf(problem).map(([k]) => k).filter((k) => problem.call.takes[k].stays))
/** Has the visitor put the function into a class Solution, as other sites want it? Comments don't count. */
export const inSolution = (code, pattern) => pattern.test(code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''))
/** One piece of code for each call that a class has, with `between` them. */
export const callsOf = (does, write, space, between = '\n') => does.map(([verb, takes, gives], i) => { const lines = write(verb, takes, gives); return lines.map((l, n) => (i && !n ? (between === '\n' ? space + l : l) : space + l)).join('\n') }).join(between)
/** Lines that a solution prints in one test and that leave the program at once. What comes later leaves it in pieces of 4 KB and at the end of the test. */
export const AT_ONCE = 200
export const MOST = { tree: 400000, list: 250000 } // entries of an answer, so that a circle comes to an end
