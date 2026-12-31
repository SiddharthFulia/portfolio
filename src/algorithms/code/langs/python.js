import { fieldsOf, given, inner, isClass, isNode, json, real, snake, some, typeOf, verbCall, verbs } from './shared.js'

const TYPES = { int: 'int', long: 'int', double: 'float', bool: 'bool', string: 'str', char: 'str', tree: 'TreeNode | None', list: 'ListNode | None', ring: 'ListNode | None' }
const EMPTY = { int: '0', long: '0', double: '0.0', bool: 'False', string: '""', char: '""', tree: 'None', list: 'None', ring: 'None' }
const type = (t) => { const { base, depth } = typeOf(t); return 'list['.repeat(depth) + TYPES[base] + ']'.repeat(depth) }
const blank = (t) => { const { base, depth } = typeOf(t); return depth ? '[]' : EMPTY[base] }

const self = {
  id: 'python', name: 'Python', ext: 'py', runs: 'here', note: '#',
  type,
  value(t, v) {
    const { base, depth } = typeOf(t)
    if (depth) return `[${v.map((x) => self.value(inner(t), x)).join(', ')}]`
    if (base === 'ring') return `ring_of([${v.cells.join(', ')}], ${v.back ?? 'None'})`
    if (isNode(t)) return `${base}_of([${v.map((x) => x ?? 'None').join(', ')}])`
    return typeof v === 'boolean' ? (v ? 'True' : 'False') : v === null ? 'None' : base === 'double' ? real(v) : json(v)
  },
  parts: {
    tree: `class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right
`,
    treeOf: `def tree_of(values):
    nodes = [None if v is None else TreeNode(v) for v in values]
    waiting, i = nodes[:1], 1
    for node in waiting:
        for side in ("left", "right"):
            if node and i < len(nodes):
                setattr(node, side, nodes[i])
                waiting += [nodes[i]] if nodes[i] else []
                i += 1
    return nodes[0] if nodes else None
`,
    list: `class ListNode:
    def __init__(self, value, next=None):
        self.value, self.next = value, next
`,
    listOf: `def list_of(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)
    return head
`,
    ringOf: `def ring_of(values, back):
    nodes = [ListNode(v) for v in values]
    for node, after in zip(nodes, nodes[1:]):
        node.next = after
    if back is not None:
        nodes[-1].next = nodes[back]
    return nodes[0] if nodes else None
`,
    plain: `def plain(x):
    if type(x).__name__ == "ListNode":
        out = []
        while x and len(out) < 10000:
            out.append(x.value)
            x = x.next
        return out
    if type(x).__name__ == "TreeNode":
        out, waiting = [], [x]
        for node in waiting:
            out.append(node.value if node else None)
            if len(out) > 400000:
                break
            if node:
                waiting += [node.left, node.right]
        while out and out[-1] is None:
            out.pop()
        return out
    if isinstance(x, dict):
        return [[plain(k), plain(v)] for k, v in x.items()]
    if isinstance(x, (list, tuple, set, frozenset)) or hasattr(x, "popleft"):
        return [plain(y) for y in x]
    return x
`,
  },
  build({ problem, code, inputs, wants }) {
    const body = inputs.map((input, i) => {
      const args = given(self, problem, input).join(', ')
      if (!isClass(problem)) return `print("Example ${i + 1}:", json.dumps(plain(${snake(problem.call.name)}(${args}))), " expected", ${json(json(wants[i]))})`
      return `it = ${problem.call.name}(${args})\nprint("Example ${i + 1}:", json.dumps(plain([${verbs(problem, input).map((v) => `it.${verbCall(self, problem, v, snake(v[0]))}`).join(', ')}])), " expected", ${json(json(wants[i]))})`
    })
    return `${some(self, problem, ['tree', 'list'])}${code}\n\n\n# ── Runs the examples ──\nimport json\n\n${some(self, problem, ['treeOf', 'listOf', 'ringOf', 'plain'])}\n${body.join('\n')}\n`
  },
  starter(problem) {
    const { call } = problem, list = (of) => of.map(([k, t]) => `${snake(k)}: ${type(t)}`).join(', ')
    if (!isClass(problem)) return `def ${snake(call.name)}(${list(fieldsOf(problem))}) -> ${type(call.gives)}:\n    # your code\n    return ${blank(call.gives)}`
    const does = Object.entries(call.does).map(([verb, { takes = {}, gives = 'void' }]) => `    def ${snake(verb)}(${['self', list(Object.entries(takes))].filter(Boolean).join(', ')}) -> ${gives === 'void' ? 'None' : type(gives)}:\n        ${gives === 'void' ? 'pass' : `return ${blank(gives)}`}`)
    return `class ${call.name}:\n    def __init__(${['self', list(fieldsOf(problem))].filter(Boolean).join(', ')}):\n        pass  # your code\n\n${does.join('\n\n')}`
  },
}
export default self
