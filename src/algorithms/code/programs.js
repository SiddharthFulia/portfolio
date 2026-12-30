// Whole programs around a solution: the inputs written into the source, and a
// main that calls the solution and prints what came out. One program runs all
// inputs, because the sandbox allows few requests.
//
//   program(lang, problem, code, inputs)          for the sandbox and the tests
//   program(lang, problem, code, inputs, wants)   to save: prints answer and expected answer
//   starter(lang, problem)                        an empty solution to fill in
//
// Each answer is a line  @@ number microseconds json   or   @! number error
import { spell } from '../scene/words.js'
import { typeOf } from './values.js'

export const snake = (name) => name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)
const isClass = (problem) => problem.call.kind === 'class'
const uses = (problem, base) => {
  const { takes, gives, does = {} } = problem.call
  return [...Object.values(takes).map((t) => t.type), gives, ...Object.values(does).flatMap(({ takes: t = {}, gives: g }) => [...Object.values(t), g])].some((t) => t && t !== 'void' && typeOf(t).base === base)
}
const json = (v) => JSON.stringify(v)

/* ── A value as source ── */
const JAVA = { int: 'int', long: 'long', double: 'double', bool: 'boolean', string: 'String', char: 'char', tree: 'TreeNode', list: 'ListNode' }
const CPP = { int: 'int', long: 'long long', double: 'double', bool: 'bool', string: 'string', char: 'char', tree: 'TreeNode*', list: 'ListNode*' }
const PY = { int: 'int', long: 'int', double: 'float', bool: 'bool', string: 'str', char: 'str', tree: 'TreeNode | None', list: 'ListNode | None' }
const javaType = (type) => { const { base, depth } = typeOf(type); return JAVA[base] + '[]'.repeat(depth) }
const cppType = (type, std = '') => { const { base, depth } = typeOf(type); return `${std}vector<`.repeat(depth) + (base === 'string' ? std : '') + CPP[base] + '>'.repeat(depth) }
const pyType = (type) => { const { base, depth } = typeOf(type); return 'list['.repeat(depth) + PY[base] + ']'.repeat(depth) }

const real = (v) => (Number.isInteger(v) ? `${v}.0` : String(v))
const inner = (type) => type.slice(0, -2)
export function source(lang, type, v) {
  const { base, depth } = typeOf(type)
  if (base === 'tree' || base === 'list') {
    if (depth) return lang === 'java' ? `new ${javaType(type)}{${v.map((x) => source(lang, inner(type), x)).join(', ')}}` : lang === 'cpp' ? `${cppType(type, 'std::')}{${v.map((x) => source(lang, inner(type), x)).join(', ')}}` : `[${v.map((x) => source(lang, inner(type), x)).join(', ')}]`
    const list = v.map((x) => (x === null ? { js: 'null', python: 'None', java: 'null', cpp: 'NONE' }[lang] : x)).join(', ')
    return { js: `${base}Of([${list}])`, python: `${base}_of([${list}])`, java: `Page.${base}(${list && `new Integer[]{${list}}`})`, cpp: `${base}Of({${list}})` }[lang]
  }
  if (lang === 'js') return json(v)
  if (depth) {
    const parts = v.map((x) => source(lang, inner(type), x)).join(', ')
    // Each inner list says its type: {{"a", "b"}} alone would mean something else to C++.
    return lang === 'python' ? `[${parts}]` : lang === 'java' ? `new ${javaType(type)}{${parts}}` : `${cppType(type, 'std::')}{${parts}}`
  }
  if (lang === 'python') return typeof v === 'boolean' ? (v ? 'True' : 'False') : v === null ? 'None' : base === 'double' ? real(v) : json(v)
  if (base === 'char') return `'${v === "'" || v === '\\' ? `\\${v}` : v}'`
  if (base === 'double') return real(v)
  if (base === 'long') return `${v}${lang === 'java' ? 'L' : 'LL'}`
  if (base === 'string') return lang === 'cpp' ? `std::string(${json(v)})` : json(v)
  if (base === 'int' && v === -2147483648) return lang === 'java' ? 'Integer.MIN_VALUE' : 'INT_MIN'
  return String(v)
}

/** The call of a solution as it stands in the program: findPair(new int[]{2, 7}, 9). */
const given = (lang, problem, input) => Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls').map(([key, t]) => source(lang, t.type, input[key]))
const verbs = (problem, input) => input[Object.keys(problem.call.takes).find((k) => problem.call.takes[k].type === 'calls')]
const wordsOf = (lang, problem, [verb, ...args]) => {
  const { takes = {} } = problem.call.does[verb]
  return `${lang === 'python' ? snake(verb) : verb}(${Object.values(takes).map((t, i) => source(lang, t, args[i])).join(', ')})`
}

/* ── What the page adds to a solution ── */
const PARTS = {
  python: {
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
  js: {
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
    plain: `function plain(x) {
  if (x instanceof Map) return [...x].map((e) => e.map(plain))
  if (x instanceof Set || Array.isArray(x) || ArrayBuffer.isView(x)) return Array.from(x, plain)
  if (x && x.constructor?.name === "ListNode") { const out = []; for (let n = x; n && out.length < 10000; n = n.next) out.push(n.value); return out }
  if (x && x.constructor?.name === "TreeNode") {
    const out = [], waiting = [x]
    for (const n of waiting) { out.push(n ? n.value : null); if (n) waiting.push(n.left, n.right) }
    while (out.length && out[out.length - 1] === null) out.pop()
    return out
  }
  return x === undefined ? null : x
}
`,
  },
  java: {
    tree: 'class TreeNode {\n  int value;\n  TreeNode left, right;\n  TreeNode(int value) { this.value = value; }\n}\n',
    list: 'class ListNode {\n  int value;\n  ListNode next;\n  ListNode(int value) { this.value = value; }\n  ListNode(int value, ListNode next) { this.value = value; this.next = next; }\n}\n',
    treeOf: `  static TreeNode tree(Integer... values) {
    if (values.length == 0) return null;
    java.util.List<TreeNode> waiting = new java.util.ArrayList<>();
    waiting.add(new TreeNode(values[0]));
    for (int i = 1, at = 0; i < values.length; at++) {
      TreeNode node = waiting.get(at);
      if (values[i] != null) waiting.add(node.left = new TreeNode(values[i]));
      i++;
      if (i < values.length && values[i] != null) waiting.add(node.right = new TreeNode(values[i]));
      i++;
    }
    return waiting.get(0);
  }
`,
    listOf: `  static ListNode list(Integer... values) {
    ListNode head = null;
    for (int i = values.length - 1; i >= 0; i--) head = new ListNode(values[i], head);
    return head;
  }
`,
    treeShow: `    if (x instanceof TreeNode) {
      java.util.List<Object> out = new java.util.ArrayList<>();
      java.util.List<TreeNode> waiting = new java.util.ArrayList<>();
      waiting.add((TreeNode) x);
      for (int i = 0; i < waiting.size(); i++) {
        TreeNode n = waiting.get(i);
        out.add(n == null ? null : (Object) n.value);
        if (n != null) { waiting.add(n.left); waiting.add(n.right); }
      }
      while (out.get(out.size() - 1) == null) out.remove(out.size() - 1);
      return show(out);
    }
`,
    listShow: `    if (x instanceof ListNode) {
      java.util.List<Object> out = new java.util.ArrayList<>();
      for (ListNode n = (ListNode) x; n != null && out.size() < 10000; n = n.next) out.add(n.value);
      return show(out);
    }
`,
    show: `    if (x instanceof String || x instanceof Character) return "\\"" + x.toString().replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"") + "\\"";
    if (x instanceof java.util.Map) {
      java.util.List<Object> out = new java.util.ArrayList<>();
      for (java.util.Map.Entry<?, ?> e : ((java.util.Map<?, ?>) x).entrySet()) out.add(new Object[]{e.getKey(), e.getValue()});
      return show(out);
    }
    if (x instanceof java.util.Collection) return show(((java.util.Collection<?>) x).toArray());
    if (x != null && x.getClass().isArray()) {
      StringBuilder out = new StringBuilder("[");
      for (int i = 0; i < java.lang.reflect.Array.getLength(x); i++) out.append(i > 0 ? "," : "").append(show(java.lang.reflect.Array.get(x, i)));
      return out.append("]").toString();
    }
    return String.valueOf(x);
`,
  },
  cpp: {
    tree: 'struct TreeNode {\n  int value;\n  TreeNode *left = nullptr, *right = nullptr;\n  TreeNode(int value) : value(value) {}\n};\n',
    list: 'struct ListNode {\n  int value;\n  ListNode *next = nullptr;\n  ListNode(int value, ListNode* next = nullptr) : value(value), next(next) {}\n};\n',
    treeOf: `TreeNode* treeOf(std::vector<int> values) {
  if (values.empty()) return nullptr;
  std::vector<TreeNode*> waiting{new TreeNode(values[0])};
  for (std::size_t i = 1, at = 0; i < values.size(); at++) {
    TreeNode* node = waiting[at];
    if (values[i] != NONE) waiting.push_back(node->left = new TreeNode(values[i]));
    i++;
    if (i < values.size() && values[i] != NONE) waiting.push_back(node->right = new TreeNode(values[i]));
    i++;
  }
  return waiting[0];
}
`,
    listOf: `ListNode* listOf(std::vector<int> values) {
  ListNode* head = nullptr;
  for (int i = (int)values.size() - 1; i >= 0; i--) head = new ListNode(values[i], head);
  return head;
}
`,
    treeShow: `void show(std::ostream& out, TreeNode* x) {
  std::vector<TreeNode*> waiting{x};
  std::vector<std::string> words;
  for (std::size_t i = 0; x && i < waiting.size(); i++) {
    TreeNode* n = waiting[i];
    words.push_back(n ? std::to_string(n->value) : "null");
    if (n) { waiting.push_back(n->left); waiting.push_back(n->right); }
  }
  while (!words.empty() && words.back() == "null") words.pop_back();
  out << "[";
  for (std::size_t i = 0; i < words.size(); i++) out << (i ? "," : "") << words[i];
  out << "]";
}
`,
    listShow: `void show(std::ostream& out, ListNode* x) {
  out << "[";
  for (int i = 0; x && i < 10000; i++, x = x->next) out << (i ? "," : "") << x->value;
  out << "]";
}
`,
    show: `template <class T> void show(std::ostream& out, const T& x) { out << x; }
void show(std::ostream& out, bool x) { out << (x ? "true" : "false"); }
void show(std::ostream& out, double x) { out << std::setprecision(12) << x; }
void show(std::ostream& out, const std::string& x) { out << '"'; for (char c : x) { if (c == '"' || c == '\\\\') out << '\\\\'; out << c; } out << '"'; }
void show(std::ostream& out, char x) { show(out, std::string(1, x)); }
template <class A, class B> void show(std::ostream& out, const std::pair<A, B>& x);
template <class T> void show(std::ostream& out, const std::vector<T>& x) { out << "["; bool first = true; for (T y : x) { out << (first ? "" : ","); show(out, y); first = false; } out << "]"; }
template <class A, class B> void show(std::ostream& out, const std::pair<A, B>& x) { out << "["; show(out, x.first); out << ","; show(out, x.second); out << "]"; }
`,
  },
}
const some = (problem, lang, ...names) => names.filter((n) => !/^(tree|list)/.test(n) || uses(problem, n.slice(0, 4))).map((n) => PARTS[lang][n]).join(lang === 'java' ? '' : '\n')
/** The node classes a solution may use, for the visitor to read. */
export const helpers = (lang, problem) => (PARTS[lang] ? some(problem, lang, 'tree', 'list').trim() : '')

/* ── The programs ── */
const BUILD = {
  js(problem, code, inputs, wants) {
    const body = inputs.map((input, i) => {
      const call = isClass(problem)
        ? `(() => { const it = new ${problem.call.name}(${given('js', problem, input).join(', ')}); return [${verbs(problem, input).map((v) => `it.${wordsOf('js', problem, v)}`).join(', ')}] })()`
        : `${problem.call.name}(${given('js', problem, input).join(', ')})`
      return `console.log("Example ${i + 1}:", JSON.stringify(plain(${call})), " expected", ${json(json(wants[i]))})`
    })
    return `${some(problem, 'js', 'tree', 'list')}${code}\n\n// ── Runs the examples ──\n${some(problem, 'js', 'treeOf', 'listOf', 'plain')}${body.join('\n')}\n`
  },
  python(problem, code, inputs, wants) {
    const body = inputs.map((input, i) => {
      const args = given('python', problem, input).join(', ')
      if (!isClass(problem)) return `print("Example ${i + 1}:", json.dumps(plain(${snake(problem.call.name)}(${args}))), " expected", ${json(json(wants[i]))})`
      return `it = ${problem.call.name}(${args})\nprint("Example ${i + 1}:", json.dumps(plain([${verbs(problem, input).map((v) => `it.${wordsOf('python', problem, v)}`).join(', ')}])), " expected", ${json(json(wants[i]))})`
    })
    return `${some(problem, 'python', 'tree', 'list')}${code}\n\n\n# ── Runs the examples ──\nimport json\n\n${some(problem, 'python', 'treeOf', 'listOf', 'plain')}\n${body.join('\n')}\n`
  },
  java(problem, code, inputs, wants) {
    const each = inputs.map((input, i) => {
      const args = given('java', problem, input).join(', ')
      if (!isClass(problem)) return `  static Object run${i}() { return Solution.${problem.call.name}(${args}); }`
      const lines = verbs(problem, input).map((v) => ((problem.call.does[v[0]].gives ?? 'void') === 'void' ? `it.${wordsOf('java', problem, v)}; out.add(null);` : `out.add(it.${wordsOf('java', problem, v)});`))
      return `  static Object run${i}() {\n    ${problem.call.name} it = new ${problem.call.name}(${args});\n    java.util.List<Object> out = new java.util.ArrayList<>();\n    ${lines.join('\n    ')}\n    return out;\n  }`
    })
    const main = wants
      ? inputs.map((_, i) => `    System.out.println("Example ${i + 1}: " + Page.show(run${i}()) + "  expected " + ${json(json(wants[i]))});`).join('\n')
      : `    for (int i = 0; i < ${inputs.length}; i++) {
      long start = System.nanoTime();
      try {
        Object got = run(i);
        long took = (System.nanoTime() - start) / 1000;
        System.out.println("\\n@@ " + i + " " + took + " " + Page.show(got));
      } catch (Throwable e) {
        String where = "";
        for (StackTraceElement s : e.getStackTrace()) if (!s.getClassName().startsWith("java.") && !s.getClassName().equals("Main")) { where = " (line " + s.getLineNumber() + ")"; break; }
        System.out.println("\\n@! " + i + " " + e.toString().replace('\\n', ' ') + where);
      }
      System.out.flush();
    }`
    const pick = wants ? '' : `  static Object run(int i) {\n    switch (i) {\n${inputs.map((_, i) => `      case ${i}: return run${i}();`).join('\n')}\n      default: return null;\n    }\n  }\n`
    return `${code}\n\n// ── ${wants ? 'Runs the examples' : 'Added by the page'} ──\n${some(problem, 'java', 'tree', 'list')}class Page {\n${some(problem, 'java', 'treeOf', 'listOf')}  static String show(Object x) {\n${some(problem, 'java', 'treeShow', 'listShow', 'show')}  }\n}\n\npublic class Main {\n${each.join('\n')}\n${pick}\n  public static void main(String[] args) {\n${main}\n  }\n}\n`
  },
  cpp(problem, code, inputs, wants) {
    const each = inputs.map((input, i) => {
      const keys = Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls')
      const args = given('cpp', problem, input), names = keys.map(([key]) => `${key}_`)
      const set = args.map((a, n) => `auto ${names[n]} = ${a};`).join(' ')
      if (!isClass(problem)) return `void run${i}(std::ostream& out) { ${set} auto got = ${problem.call.name}(${names.join(', ')}); page::show(out, got); }`
      const calls = verbs(problem, input).map((v) => ((problem.call.does[v[0]].gives ?? 'void') === 'void' ? `it.${wordsOf('cpp', problem, v)}; out << "null";` : `page::show(out, it.${wordsOf('cpp', problem, v)});`))
      return `void run${i}(std::ostream& out) {\n  ${set} ${problem.call.name} it${names.length ? `(${names.join(', ')})` : ''};\n  out << "[";\n  ${calls.join('\n  out << ",";\n  ')}\n  out << "]";\n}`
    })
    const main = wants
      ? inputs.map((_, i) => `  std::cout << "Example ${i + 1}: "; run${i}(std::cout); std::cout << "  expected " << ${json(json(wants[i]))} << "\\n";`).join('\n')
      : `  void (*runs[])(std::ostream&) = {${inputs.map((_, i) => `run${i}`).join(', ')}};
  for (int i = 0; i < ${inputs.length}; i++) {
    std::ostringstream out;
    auto start = std::chrono::steady_clock::now();
    try {
      runs[i](out);
      auto took = std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - start).count();
      std::cout << "\\n@@ " << i << " " << took << " " << out.str() << std::endl;
    } catch (const std::exception& e) {
      std::cout << "\\n@! " << i << " " << e.what() << std::endl;
    }
  }`
    const extra = some(problem, 'cpp', 'treeOf', 'listOf')
    return `#include <chrono>
#include <climits>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
${some(problem, 'cpp', 'tree', 'list')}
${wants ? '' : '#line 1 "your-code"\n'}${code}

// ── ${wants ? 'Runs the examples' : 'Added by the page'} ──
${extra ? 'const int NONE = INT_MIN;\n' : ''}${extra}namespace page {
${some(problem, 'cpp', 'treeShow', 'listShow', 'show')}}
${each.join('\n')}
int main() {
${main}
}
`
  },
}
export const program = (lang, problem, code, inputs, wants) => BUILD[lang](problem, code, inputs, wants)
export const canSave = (lang) => lang in BUILD

/* ── An empty solution ── */
const zero = { js: { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: '""', tree: 'null', list: 'null' }, java: { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: "' '", tree: 'null', list: 'null' }, cpp: { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: "' '", tree: 'nullptr', list: 'nullptr' }, python: { int: '0', long: '0', double: '0.0', bool: 'False', string: '""', char: '""', tree: 'None', list: 'None' } }
const blank = (lang, type) => { const { base, depth } = typeOf(type); return depth ? { js: '[]', python: '[]', java: `new ${JAVA[base]}[0]${'[]'.repeat(depth - 1)}`, cpp: '{}' }[lang] : zero[lang][base] }
export function starter(lang, problem) {
  const { call } = problem, fields = Object.entries(call.takes).filter(([, t]) => t.type !== 'calls').map(([k, t]) => [k, t.type])
  const heavy = (t) => typeOf(t).depth || typeOf(t).base === 'string'
  const list = (of) => of.map(([k, t]) => ({ js: k, python: `${snake(k)}: ${pyType(t)}`, java: `${javaType(t)} ${k}`, cpp: `${heavy(t) ? `const ${cppType(t)}&` : cppType(t)} ${k}` })[lang]).join(', ')
  if (!isClass(problem)) {
    const { name, gives } = call
    return {
      js: `function ${name}(${list(fields)}) {\n  // your code\n  return ${blank('js', gives)}\n}`,
      python: `def ${snake(name)}(${list(fields)}) -> ${pyType(gives)}:\n    # your code\n    return ${blank('python', gives)}`,
      java: `import java.util.*;\n\nclass Solution {\n  static ${javaType(gives)} ${name}(${list(fields)}) {\n    // your code\n    return ${blank('java', gives)};\n  }\n}`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\n${cppType(gives)} ${name}(${list(fields)}) {\n  // your code\n  return ${blank('cpp', gives)};\n}`,
    }[lang]
  }
  const parts = Object.entries(call.does).map(([verb, { takes = {}, gives = 'void' }]) => {
    const of = Object.entries(takes), back = gives !== 'void'
    return {
      js: `  ${verb}(${list(of)}) {${back ? `\n    return ${blank('js', gives)}\n  ` : ''}}`,
      python: `    def ${snake(verb)}(${['self', list(of)].filter(Boolean).join(', ')}) -> ${back ? pyType(gives) : 'None'}:\n        ${back ? `return ${blank('python', gives)}` : 'pass'}`,
      java: `  ${back ? javaType(gives) : 'void'} ${verb}(${list(of)}) {${back ? ` return ${blank('java', gives)}; ` : ' '}}`,
      cpp: `  ${back ? cppType(gives) : 'void'} ${verb}(${list(of)}) {${back ? ` return ${blank('cpp', gives)}; ` : ' '}}`,
    }[lang]
  })
  return {
    js: `class ${call.name} {\n  constructor(${list(fields)}) {\n    // your code\n  }\n${parts.join('\n')}\n}`,
    python: `class ${call.name}:\n    def __init__(${['self', list(fields)].filter(Boolean).join(', ')}):\n        pass  # your code\n\n${parts.join('\n\n')}`,
    java: `import java.util.*;\n\nclass ${call.name} {\n  ${call.name}(${list(fields)}) {\n    // your code\n  }\n${parts.join('\n')}\n}`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nclass ${call.name} {\npublic:\n  ${call.name}(${list(fields)}) {\n    // your code\n  }\n${parts.join('\n')}\n};`,
  }[lang]
}

/** For the languages that run in the browser: what to run first, and the expression whose value is the answer. */
export function expression(lang, problem, input) {
  const args = given(lang, problem, input).join(', ')
  if (!isClass(problem)) return ['', `${lang === 'python' ? snake(problem.call.name) : problem.call.name}(${args})`]
  const list = verbs(problem, input).map((v) => `it__.${wordsOf(lang, problem, v)}`).join(', ')
  return [lang === 'python' ? `it__ = ${problem.call.name}(${args})` : `var it__ = new ${problem.call.name}(${args})`, `[${list}]`]
}
/** The node classes and the converters that such an expression needs. */
export const support = (lang, problem) => some(problem, lang, 'tree', 'treeOf', 'list', 'listOf', 'plain')

/** How a call reads for a person: findPair([3, 8], 11). */
export const spoken = (problem, input) => (isClass(problem)
  ? verbs(problem, input).map(([verb, ...args]) => `${verb}(${args.map(spell).join(', ')})`).join(', ')
  : Object.keys(problem.call.takes).map((k) => `${k} = ${spell(input[k])}`).join(', '))

/** Reads what the sandbox printed: answers, errors, and the prints of the solution itself. */
export function readPrinted(text, count) {
  const results = Array(count).fill(null), printed = []
  for (const line of text.split('\n')) {
    const ok = line.match(/^@@ (\d+) (\d+) (.*)$/), bad = line.match(/^@! (\d+) (.*)$/)
    if (ok) { let out; try { out = JSON.parse(ok[3]) } catch { out = ok[3] } results[+ok[1]] = { out, ms: +ok[2] / 1000 } } else if (bad) results[+bad[1]] = { error: bad[2] }
    else printed.push(line)
  }
  return { results, printed: printed.join('\n').replace(/\n{2,}/g, '\n').trim() }
}
