import { FORMS } from '../forms.js'
import { fieldsOf, given, inner, isClass, isNode, json, some, typeOf, verbCall, verbs } from './shared.js'

const F = FORMS.js
const self = {
  id: 'js', name: 'JavaScript', ext: 'js', runs: 'here', note: '//',
  type: F.type,
  value(t, v) {
    if (!isNode(t)) return json(v)
    if (typeOf(t).depth) return `[${v.map((x) => self.value(inner(t), x)).join(', ')}]`
    return t === 'ring' ? `ringOf(${json(v.cells)}, ${v.back})` : `${t}Of(${json(v)})`
  },
  parts: {
    tree: F.tree,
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
    list: F.list,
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
  if (x && x.constructor?.name === "ListNode") { const out = []; for (let n = x; n && out.length < 250000; n = n.next) out.push(n.value); return out }
  if (x && x.constructor?.name === "TreeNode") {
    const out = [], waiting = [x]
    for (const n of waiting) { if (out.push(n ? n.value : null) > 400000) break; if (n) waiting.push(n.left, n.right) }
    while (out.length && out[out.length - 1] === null) out.pop()
    return out
  }
  return x === undefined ? null : typeof x === "bigint" ? Number(x) : x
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
}
export default self
