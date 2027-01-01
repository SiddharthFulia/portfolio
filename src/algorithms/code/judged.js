// A visitor's solution as a whole program for our own server: compiled once, then it
// takes one test after the other from stdin. No Vite and no page in here, the server
// and the tests use this file as it is. The page itself never loads it.
//
//   judged(lang, problem, code, { version })   → { files: { 'main.cpp': text }, main, first: 1 }
//   stdinOf(problem, input)                    → one line for stdin, without its line break
//   reader(problem, token)                     → { push(text) → events, end() → events }
//   timeOf({ wall, whole }, cpu)               → ms that the solution needed
//
// stdin    first line: a word that only this run knows (the token). Then for each test one
//          line of JSON, the arguments in the order of call.takes; for a class the arguments
//          of its constructor, then the list of calls. The next line may wait for the answer.
// stdout   what the visitor prints, as it comes. Before the first test
//              @<token> ready
//          and after each test, behind a line break of its own and with one flush,
//              @<token> <µs of the calls> <µs of all, reading and writing too> <kind><text>
//          kind  =  an answer as JSON             ~  the name of an argument that has changed
//                !  <deep|memory|error|compile|missing> <line or 0> <JSON text>
//          A ! before "ready" says that no test can be tried.
// end      A C or C++ program that fell says so with a ! first and then ends by itself with
//          FELL. So whoever gives it the next test at that moment finds it gone: that test
//          has not begun, and a new process takes it. Any other end belongs to the test at work.
//
// Every program is one file, and the visitor's first line stays line 1 of it for the
// compiler. Added code stands behind it, or before it with a #line (C and C++), or on
// the same line (Go, Java, JavaScript). Oldest versions it is written for: C11, C++11, Java 8,
// Python 3.10, Node 20, TypeScript 5, Rust 2021, Go 1.21, C# 12, Kotlin 1.9.
import c from './judge/c.js'
import cpp from './judge/cpp.js'
import csharp from './judge/csharp.js'
import go from './judge/go.js'
import java from './judge/java.js'
import js from './judge/js.js'
import kotlin from './judge/kotlin.js'
import python from './judge/python.js'
import rust from './judge/rust.js'
import ts from './judge/ts.js'
import { isClass, typeOf } from './forms.js'

const BUILD = { c, cpp, csharp, go, java, js, kotlin, python, rust, ts }
const FILES = { c: 'main.c', cpp: 'main.cpp', csharp: 'Main.cs', go: 'main.go', java: 'Main.java', js: 'main.js', kotlin: 'Main.kt', python: 'main.py', rust: 'main.rs', ts: 'main.ts' }
export const JUDGED = Object.keys(BUILD)
export const FELL = 70

export function judged(lang, problem, code, { version } = {}) {
  const main = FILES[lang]
  return { files: { [main]: BUILD[lang]({ problem, code: code.replaceAll('\r', ''), version }) }, main, first: 1 }
}

// Numbers beyond 2^53 may come as a BigInt. JSON has no word for it, so its digits are put in by hand.
const BIG = /"\u0001(-?\d+)\u0001"/g
const json = (x) => { let big = false; const text = JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? (big = true, `\u0001${v}\u0001`) : v)); return big ? text.replaceAll('\\u0001', '\u0001').replace(BIG, '$1') : text }
export function stdinOf(problem, input) {
  const takes = Object.entries(problem.call.takes)
  const args = takes.filter(([, t]) => t.type !== 'calls').map(([k, t]) => (typeOf(t.type).base === 'ring' ? [input[k].cells, input[k].back] : input[k]))
  if (isClass(problem)) args.push(input[takes.find(([, t]) => t.type === 'calls')[0]])
  return json(args)
}

/**
 * What the program printed, as events. Test n counts from 0:
 *   { kind: 'ready' }
 *   { kind: 'test', n, ms, wall, whole, out }            an answer
 *   { kind: 'test', n, ms, wall, whole, changed }        an argument that should have stayed as it was
 *   { kind: 'test', n, ms, wall, whole, fault, text, line }   fault: deep, memory, error or unread
 *   { kind: 'broken', fault, text, line }     no test can be tried: fault is compile (Python finds that out itself),
 *                                             missing (the function isn't there), deep, memory or error
 * Each of them has `printed`: what the visitor's code printed before it. end() gives
 * { kind: 'rest', printed }, the last words of a program that ended in the middle.
 */
export function reader(problem, token) {
  const mark = `\n@${token} `
  let n = 0, ready = false
  // Pieces wait in lists and are joined once: 4 MB may come in very small ones.
  let before = [], tail = '\n', line = null // the first line has no line break before it
  const clean = (text) => text.replaceAll('\r', '').replace(/^\n/, '')
  const one = (line, printed) => {
    if (line === 'ready') { ready = true; return { kind: 'ready', printed } }
    const [, wall, whole, sort, rest] = line.match(/^(\d+) (\d+) ([=~!])(.*)$/s) ?? []
    if (!sort) return { kind: 'test', n: n++, ms: 0, wall: 0, whole: 0, fault: 'unread', printed }
    const at = { wall: wall / 1000, whole: whole / 1000 }, test = { kind: 'test', n, ms: at.wall, ...at }
    if (sort === '!') {
      const [, fault, where, said] = rest.match(/^(\w+) (\d+) (.*)$/s) ?? [], words = { fault, text: read(said) ?? '', line: +where || undefined, printed }
      if (!ready) return { kind: 'broken', ...words }
      n++
      return { ...test, ...words }
    }
    n++
    if (sort === '~') return { ...test, changed: rest, printed }
    const out = read(rest)
    return out === undefined ? { ...test, fault: 'unread', printed } : { ...test, out, printed }
  }
  return {
    push(text) {
      const events = []
      for (let rest = text; ;) {
        if (!line) {
          const all = tail + rest, from = all.indexOf(mark)
          if (from < 0) { const keep = Math.max(0, all.length - mark.length + 1); before.push(all.slice(0, keep)); tail = all.slice(keep); return events }
          before.push(all.slice(0, from))
          rest = all.slice(from + mark.length)
          line = []
        }
        const to = rest.indexOf('\n')
        if (to < 0) { line.push(rest); return events }
        line.push(rest.slice(0, to))
        events.push(one(line.join('').replace(/\r$/, ''), clean(before.join(''))))
        before = []; tail = ''; line = null
        rest = rest.slice(to)
      }
    },
    end: () => [{ kind: 'rest', printed: clean(before.join('') + (line ? '' : tail)) }],
  }
}
const read = (text) => { try { return JSON.parse(text) } catch { return undefined } }

/**
 * The time of the solution in ms. `wall` is the clock around its calls, `whole` the clock
 * from the input to the answer, `cpu` what the kernel counted from outside for the same
 * stretch. When others keep the machine busy the clock goes on without the program, so the
 * share that the calls had of the counted time is nearer to the truth. Both can only be
 * too large, never too small: the smaller one counts.
 */
export const timeOf = ({ wall, whole }, cpu) => (cpu === undefined || !whole ? wall : Math.min(wall, (cpu * wall) / whole))
