import { fieldsOf, given, inner, isClass, isNode, json, some, typeOf, verbCall, verbs } from './shared.js'

const EMPTY = { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: '""', tree: 'null', list: 'null', ring: 'null' }
const blank = (t) => { const { base, depth } = typeOf(t); return depth ? '[]' : EMPTY[base] }

const self = {
  id: 'js', name: 'JavaScript', ext: 'js', runs: 'here', note: '//',
  type: (t) => t,
  value(t, v) {
    if (!isNode(t)) return json(v)
    if (typeOf(t).depth) return `[${v.map((x) => self.value(inner(t), x)).join(', ')}]`
    return t === 'ring' ? `ringOf(${json(v.cells)}, ${v.back})` : `${t}Of(${json(v)})`
  },
  parts: {
    tree: `class TreeNode {
  constructor(value, left = null, right = null) { this.value = value; this.left = left; this.right = right }
}
`,
    treeOf: `function treeOf(values) {
  const nodes = values.map((v) => (v === null ? null : new TreeNode(v))), waiting = nodes.slice(0, 1)
  let i = 1
  for (const node of waiting) for (const side of ["left", "right"]) if (node && i < nodes.length) {
    node[side] = nodes[i++]
    if (node[side]) waiting.push(node[side])
  }
  return nodes[0] ?? null
}
`,
    list: `class ListNode {
  constructor(value, next = null) { this.value = value; this.next = next }
}
`,
    listOf: `function listOf(values) {
  return values.reduceRight((next, v) => new ListNode(v, next), null)
}
`,
    ringOf: `function ringOf(values, back) {
  const nodes = values.map((v) => new ListNode(v))
  nodes.forEach((n, i) => { n.next = nodes[i + 1] ?? nodes[back] ?? null })
  return nodes[0] ?? null
}
`,
    plain: `function plain(x) {
  if (x instanceof Map) return [...x].map((e) => e.map(plain))
  if (x instanceof Set || Array.isArray(x) || ArrayBuffer.isView(x)) return Array.from(x, plain)
  if (x && x.constructor?.name === "ListNode") { const out = []; for (let n = x; n && out.length < 10000; n = n.next) out.push(n.value); return out }
  if (x && x.constructor?.name === "TreeNode") {
    const out = [], waiting = [x]
    for (const n of waiting) { if (out.push(n ? n.value : null) > 400000) break; if (n) waiting.push(n.left, n.right) }
    while (out.length && out[out.length - 1] === null) out.pop()
    return out
  }
  return x === undefined ? null : x
}
`,
  },
  build({ problem, code, inputs, wants }) {
    const body = inputs.map((input, i) => {
      const call = isClass(problem)
        ? `(() => { const it = new ${problem.call.name}(${given(self, problem, input).join(', ')}); return [${verbs(problem, input).map((v) => `it.${verbCall(self, problem, v)}`).join(', ')}] })()`
        : `${problem.call.name}(${given(self, problem, input).join(', ')})`
      return `console.log("Example ${i + 1}:", JSON.stringify(plain(${call})), " expected", ${json(json(wants[i]))})`
    })
    return `${some(self, problem, ['tree', 'list'])}${code}\n\n// ── Runs the examples ──\n${some(self, problem, ['treeOf', 'listOf', 'ringOf', 'plain'])}${body.join('\n')}\n`
  },
  starter(problem) {
    const { call } = problem, list = (of) => of.map(([k]) => k).join(', ')
    if (!isClass(problem)) return `function ${call.name}(${list(fieldsOf(problem))}) {\n  // your code\n  return ${blank(call.gives)};\n}`
    const does = Object.entries(call.does).map(([verb, { takes = {}, gives = 'void' }]) => `  ${verb}(${list(Object.entries(takes))}) {${gives === 'void' ? '' : `\n    return ${blank(gives)};\n  `}}`)
    return `class ${call.name} {\n  constructor(${list(fieldsOf(problem))}) {\n    // your code\n  }\n${does.join('\n')}\n}`
  },
}
export default self
