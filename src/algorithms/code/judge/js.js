// JavaScript in Node, from 20 on. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, uses } from '../forms.js'
import js from '../langs/js.js'
import { AT_ONCE, stays } from './shared.js'

// It reads and writes without waiting, so that what was printed before the time ran out is there.
// It knows `require`, `it` (the function or class of the visitor), TreeNode and ListNode.
export const PAGE = (call, kit, lines) => `
  const fs = require("fs"), { Writable } = require("stream")
  const now = () => process.hrtime.bigint(), call = ${call}
${kit}
  const write = (fd, data) => {
    for (let at = 0; at < data.length;) try { at += fs.writeSync(fd, data, at) } catch (e) { if (e.code !== "EAGAIN") throw e }
  }
  // Each way out of the program costs time: the first lines of a test go out at once, later ones together.
  let lines = 0
  const papers = [], pour = () => { for (const out of papers) out(); lines = 0 }
  const stream = (fd) => {
    let all = [], size = 0
    const out = () => { if (size) { const data = Buffer.concat(all); all = []; size = 0; write(fd, data) } }
    papers.push(out)
    return new Writable({ decodeStrings: true, write(data, _, done) { all.push(data); size += data.length; if (lines < ${AT_ONCE} || size >= 4096) { lines++; out() } done() } })
  }
  const out = stream(1), err = stream(2)
  process.on("exit", pour)
  Object.defineProperty(process, "stdout", { value: out, configurable: true })
  Object.defineProperty(process, "stderr", { value: err, configurable: true })
  // Everything in one line, like the page writes it when the code runs in the browser (run/js-worker.js).
  globalThis.console = new (require("console").Console)({ stdout: out, stderr: err, inspectOptions: { compact: true, breakLength: Infinity } })
  let held = Buffer.alloc(0), over = false
  const room = Buffer.alloc(65536)
  const next = () => {
    const parts = [held]
    for (;;) {
      const last = parts[parts.length - 1], at = last.indexOf(10)
      if (at >= 0) { parts[parts.length - 1] = last.subarray(0, at); held = last.subarray(at + 1); return Buffer.concat(parts).toString() }
      if (over) { held = Buffer.alloc(0); return Buffer.concat(parts).toString() }
      let n = 0
      try { n = fs.readSync(0, room, 0, room.length, null) } catch (e) { if (e.code === "EAGAIN") { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1); continue } if (e.code !== "EOF") throw e }
      if (n) parts.push(Buffer.from(room.subarray(0, n))); else over = true
    }
  }
  const token = next().trim(), put = (text) => { pour(); write(1, Buffer.from("\\n@" + token + " " + text + "\\n")) }
  const lineOf = (e, nth) => { const at = [...String((e && e.stack) || "").matchAll(/main\\.(?:js|ts):(\\d+)/g)].map((m) => +m[1]).filter((n) => n <= ${lines}); return at[nth] || at[0] || 0 }
  const told = (e) => {
    const range = e instanceof RangeError
    if (range && /call stack|recursion/i.test(e.message)) return "!deep " + lineOf(e, 1) + ' ""'
    if (range && /array length|buffer|allocation|string length|map maximum|set maximum/i.test(e.message)) return "!memory " + lineOf(e, 0) + ' ""'
    let text
    try { text = e instanceof Error ? e.name + ": " + e.message : "Thrown: " + (typeof e === "string" ? e : JSON.stringify(e)) } catch { text = "An error that cannot be shown" }
    return "!error " + lineOf(e, 0) + " " + JSON.stringify(text.slice(0, 600))
  }
  const given = (type, v) => type === "ring" ? ringOf(v[0], v[1]) : type === "tree" ? treeOf(v) : type === "list" ? listOf(v) : /^(tree|list)/.test(type) ? v.map((x) => given(type.slice(0, -2), x)) : v
  let spent = 0n
  const test = (line) => {
    const data = JSON.parse(line), args = call.takes.map(([, type], i) => given(type, data[i]))
    if (call.calls) {
      const steps = data[data.length - 1].map(([verb, ...rest]) => [verb, rest.map((v, i) => given(call.calls[verb][i], v))]), got = []
      const start = now()
      try { const one = new it(...args); for (const [verb, rest] of steps) got.push(one[verb](...rest)) } finally { spent = now() - start }
      return "=" + JSON.stringify(got.map(plain))
    }
    const was = call.stays.map((i) => JSON.stringify(plain(args[i])))
    const start = now()
    let got
    try { got = it(...args) } finally { spent = now() - start }
    const changed = call.stays.find((i, n) => JSON.stringify(plain(args[i])) !== was[n])
    return changed === undefined ? "=" + JSON.stringify(plain(got)) : "~" + call.takes[changed][0]
  }
  if (typeof it !== "function") return put('0 0 !missing 0 ""')
  put("ready")
  for (let line; (line = next()).length > 1;) {
    const since = now()
    spent = 0n
    let text
    try { text = test(line) } catch (e) { text = told(e) }
    put(spent / 1000n + " " + (now() - since) / 1000n + " " + text)
  }
  process.exit(0)
`
export const callOf = (problem) => {
  const takes = fieldsOf(problem), same = stays(problem)
  return JSON.stringify({ takes, stays: same.map((k) => takes.findIndex(([key]) => key === k)), ...(isClass(problem) && { calls: Object.fromEntries(doesOf(problem).map(([verb, args]) => [verb, args.map(([, t]) => t)])) }) })
}
/** What turns values into trees and lists and back, the same as in the visitor's browser. */
export const kitOf = (problem) => {
  const P = js.parts, tree = uses(problem, 'tree'), ring = uses(problem, 'ring')
  return [tree && P.treeOf, (ring || uses(problem, 'list')) && P.listOf, ring && P.ringOf, P.plain].filter(Boolean).join('')
}

export default function build({ problem, code }) {
  const { name } = problem.call, tree = uses(problem, 'tree'), list = uses(problem, 'ring') || uses(problem, 'list')
  const one = (text, name) => `globalThis.${name} = ${text.replace(/\n\s*/g, ' ').trim()}; `
  return `${tree ? one(FORMS.js.tree, 'TreeNode') : ''}${list ? one(FORMS.js.list, 'ListNode') : ''}${code}
;((it, TreeNode, ListNode) => {${PAGE(callOf(problem), kitOf(problem), code.split('\n').length)}})(typeof ${name} === "undefined" ? undefined : ${name}, globalThis.TreeNode, globalThis.ListNode)
`
}
