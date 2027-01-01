// How a task looks in each language: its types, its names, the nodes of trees and lists.
// This is all the page needs before somebody presses Run, so it stays small. What runs
// a solution is in langs/ (here in the browser, the public service) and judge/ (our server).
//
//   FORMS[lang]   { type(type), blank(type), name(word), verb(word), word(word), tree, list }
//     type   int[][] in its own words          blank   what an empty solution gives back
//     name   of the function, verb of a call on a class, word of an argument
//     tree, list   the node classes that a solution may use
//   nodesOf(lang, problem)   those that this problem has, for the visitor to read
//
// The types are those of code/values.js.
export const typeOf = (type) => { const base = type.replace(/(\[\])+$/, ''); return { base, depth: (type.length - base.length) / 2 } }
export const snake = (name) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const big = (name) => name[0].toUpperCase() + name.slice(1)
const same = (name) => name
// Words that a language keeps for itself get a line behind them.
const free = (words, form = same) => { const kept = new Set(words.split(' ')); return (name) => { const n = form(name); return kept.has(n) ? `${n}_` : n } }

/* ── What a task is made of ── */
export const isClass = (problem) => problem.call.kind === 'class'
export const isNode = (type) => /^(tree|list|ring)/.test(type)
/** [key, type] of what a solution, or the constructor of a class, takes. */
export const fieldsOf = (problem) => Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([k, t]) => [k, t.type])
/** [verb, [[key, type], …], what it gives] for each call of a class. */
export const doesOf = (problem) => Object.entries(problem.call.does ?? {}).map(([verb, { takes = {}, gives = 'void' }]) => [verb, Object.entries(takes), gives])
/** Does any type of the problem have this base? */
export const uses = (problem, base) => [...fieldsOf(problem).map(([, t]) => t), problem.call.gives, ...doesOf(problem).flatMap(([, takes, gives]) => [...takes.map(([, t]) => t), gives])].some((t) => t && t !== 'void' && typeOf(t).base === base)

/* ── The languages ── */
// A language where a list is written around or behind the type of what is in it.
const form = (bases, empties, list, none, more) => ({
  type: (t) => { const { base, depth } = typeOf(t); return list(bases[base], depth, base) },
  blank: (t) => { const { base, depth } = typeOf(t); return depth ? none(bases[base], depth, base) : empties[base] },
  name: same, verb: same, word: same,
  ...more,
})
const of = (words) => { const [int, long, double, bool, string, char, tree, list] = words; return { int, long, double, bool, string, char, tree, list, ring: list } }
const KOTLIN = { int: 'IntArray', long: 'LongArray', double: 'DoubleArray', bool: 'BooleanArray', char: 'CharArray' }
const around = (open, close) => (type, depth) => open.repeat(depth) + type + close.repeat(depth)
const behind = (type, depth) => type + '[]'.repeat(depth)
const kotlin = (type, depth, base) => (!depth ? type : KOTLIN[base] ? `${'Array<'.repeat(depth - 1)}${KOTLIN[base]}${'>'.repeat(depth - 1)}` : around('Array<', '>')(type, depth))

export const FORMS = {
  python: form(of(['int', 'int', 'float', 'bool', 'str', 'str', 'TreeNode | None', 'ListNode | None']), of(['0', '0', '0.0', 'False', '""', '""', 'None', 'None']), around('list[', ']'), () => '[]', {
    name: snake, verb: snake, word: snake,
    tree: `class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right
`,
    list: `class ListNode:
    def __init__(self, value, next=None):
        self.value, self.next = value, next
`,
  }),
  js: form(of(['int', 'long', 'double', 'bool', 'string', 'char', 'tree', 'list']), of(['0', '0', '0', 'false', '""', '""', 'null', 'null']), behind, () => '[]', {
    tree: `class TreeNode {
  constructor(value, left = null, right = null) { this.value = value; this.left = left; this.right = right }
}
`,
    list: `class ListNode {
  constructor(value, next = null) { this.value = value; this.next = next }
}
`,
  }),
  ts: form(of(['number', 'number', 'number', 'boolean', 'string', 'string', 'TreeNode | null', 'ListNode | null']), of(['0', '0', '0', 'false', '""', '""', 'null', 'null']), (type, depth) => (depth && type.includes('|') ? `(${type})` : type) + '[]'.repeat(depth), () => '[]', {
    tree: `class TreeNode {
  value: number
  left: TreeNode | null
  right: TreeNode | null
  constructor(value: number, left: TreeNode | null = null, right: TreeNode | null = null) { this.value = value; this.left = left; this.right = right }
}
`,
    list: `class ListNode {
  value: number
  next: ListNode | null
  constructor(value: number, next: ListNode | null = null) { this.value = value; this.next = next }
}
`,
  }),
  java: form(of(['int', 'long', 'double', 'boolean', 'String', 'char', 'TreeNode', 'ListNode']), of(['0', '0', '0', 'false', '""', "' '", 'null', 'null']), behind, (type, depth) => `new ${type}[0]${'[]'.repeat(depth - 1)}`, {
    tree: 'class TreeNode {\n  int value;\n  TreeNode left, right;\n  TreeNode(int value) { this.value = value; }\n}\n',
    list: 'class ListNode {\n  int value;\n  ListNode next;\n  ListNode(int value) { this.value = value; }\n  ListNode(int value, ListNode next) { this.value = value; this.next = next; }\n}\n',
  }),
  kotlin: form(of(['Int', 'Long', 'Double', 'Boolean', 'String', 'Char', 'TreeNode?', 'ListNode?']), of(['0', '0L', '0.0', 'false', '""', "' '", 'null', 'null']), kotlin, (type, depth, base) => (depth === 1 && KOTLIN[base] ? `${KOTLIN[base]}(0)` : 'arrayOf()'), {
    word: free('as break class continue do else false for fun if in interface is null object package return super this throw true try typealias typeof val var when while'),
    tree: 'class TreeNode(var value: Int) {\n  var left: TreeNode? = null\n  var right: TreeNode? = null\n}\n',
    list: 'class ListNode(var value: Int, var next: ListNode? = null)\n',
  }),
  csharp: form(of(['int', 'long', 'double', 'bool', 'string', 'char', 'TreeNode', 'ListNode']), of(['0', '0', '0', 'false', '""', "' '", 'null', 'null']), behind, (type, depth) => `new ${type}[0]${'[]'.repeat(depth - 1)}`, {
    name: big, verb: big,
    word: free('abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while'),
    tree: 'class TreeNode {\n  public int value;\n  public TreeNode left, right;\n  public TreeNode(int value) { this.value = value; }\n}\n',
    list: 'class ListNode {\n  public int value;\n  public ListNode next;\n  public ListNode(int value, ListNode next = null) { this.value = value; this.next = next; }\n}\n',
  }),
  cpp: form(of(['int', 'long long', 'double', 'bool', 'string', 'char', 'TreeNode*', 'ListNode*']), of(['0', '0', '0', 'false', '""', "' '", 'nullptr', 'nullptr']), around('vector<', '>'), () => '{}', {
    tree: 'struct TreeNode {\n  int value;\n  TreeNode *left = nullptr, *right = nullptr;\n  TreeNode(int value) : value(value) {}\n};\n',
    list: 'struct ListNode {\n  int value;\n  ListNode *next = nullptr;\n  ListNode(int value, ListNode* next = nullptr) : value(value), next(next) {}\n};\n',
  }),
  c: form(of(['int', 'long long', 'double', 'bool', 'char*', 'char', 'struct TreeNode*', 'struct ListNode*']), of(['0', '0', '0', 'false', '""', "' '", 'NULL', 'NULL']), (type, depth) => type + '*'.repeat(depth), () => 'NULL', {
    word: free('auto break case char const continue default do double else enum extern float for goto if inline int long register restrict return short signed sizeof static struct switch typedef union unsigned void volatile while bool true false'),
    tree: 'struct TreeNode {\n  int value;\n  struct TreeNode *left, *right;\n};\n',
    list: 'struct ListNode {\n  int value;\n  struct ListNode *next;\n};\n',
  }),
  rust: form(of(['i32', 'i64', 'f64', 'bool', 'String', 'char', 'Option<Rc<RefCell<TreeNode>>>', 'Option<Box<ListNode>>']), of(['0', '0', '0.0', 'false', 'String::new()', "' '", 'None', 'None']), around('Vec<', '>'), () => 'vec![]', {
    name: snake, verb: free('move', snake),
    word: free('as break const continue crate else enum extern false fn for if impl in let loop match mod move mut pub ref return self static struct super trait true type unsafe use where while async await dyn abstract become box do final macro override priv typeof unsized virtual yield try gen', snake),
    tree: '#[derive(Debug, Clone, PartialEq, Eq)]\nstruct TreeNode {\n    value: i32,\n    left: Option<Rc<RefCell<TreeNode>>>,\n    right: Option<Rc<RefCell<TreeNode>>>,\n}\nimpl TreeNode {\n    fn new(value: i32) -> Self {\n        TreeNode { value, left: None, right: None }\n    }\n}\n',
    list: '#[derive(Debug, Clone, PartialEq, Eq)]\nstruct ListNode {\n    value: i32,\n    next: Option<Box<ListNode>>,\n}\nimpl ListNode {\n    fn new(value: i32) -> Self {\n        ListNode { value, next: None }\n    }\n}\n',
    // A node that two others lead to can't be in a Box.
    ring: '#[derive(Debug, Clone, PartialEq, Eq)]\nstruct ListNode {\n    value: i32,\n    next: Option<Rc<RefCell<ListNode>>>,\n}\nimpl ListNode {\n    fn new(value: i32) -> Self {\n        ListNode { value, next: None }\n    }\n}\n',
  }),
  go: form(of(['int', 'int64', 'float64', 'bool', 'string', 'byte', '*TreeNode', '*ListNode']), of(['0', '0', '0', 'false', '""', "' '", 'nil', 'nil']), (type, depth) => '[]'.repeat(depth) + type, () => 'nil', {
    verb: big,
    word: free('break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var'),
    tree: 'type TreeNode struct {\n\tValue       int\n\tLeft, Right *TreeNode\n}\n',
    list: 'type ListNode struct {\n\tValue int\n\tNext  *ListNode\n}\n',
  }),
}
// Where a linked list may run in a circle, each of its nodes is shared.
export const typeIn = (lang, problem) => (lang === 'rust' && uses(problem, 'ring') ? (t) => FORMS.rust.type(t).replace('Box<ListNode>', 'Rc<RefCell<ListNode>>') : FORMS[lang].type)

export const nodesOf = (lang, problem) => {
  const f = FORMS[lang], ring = uses(problem, 'ring')
  return [uses(problem, 'tree') && f.tree, (ring || uses(problem, 'list')) && ((ring && f.ring) || f.list)].filter(Boolean).join('\n')
}
