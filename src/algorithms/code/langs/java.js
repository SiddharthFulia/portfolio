import { fieldsOf, given, inner, isClass, isNode, isVoid, json, real, some, typeOf, verbCall, verbs } from './shared.js'

const TYPES = { int: 'int', long: 'long', double: 'double', bool: 'boolean', string: 'String', char: 'char', tree: 'TreeNode', list: 'ListNode' }
const EMPTY = { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: "' '", tree: 'null', list: 'null' }
const type = (t) => { const { base, depth } = typeOf(t); return TYPES[base] + '[]'.repeat(depth) }
const blank = (t) => { const { base, depth } = typeOf(t); return depth ? `new ${TYPES[base]}[0]${'[]'.repeat(depth - 1)}` : EMPTY[base] }

// The sandbox starts the first class of the file, so Main has to stand before the
// solution. It goes behind the last import on the same line: no line moves.
const MAIN = 'public class Main { public static void main(String[] args) { Runs.main(args); } }'
function mainFirst(code) {
  const next = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(?:import|package)\s[^;]*;/y
  let at = 0
  for (let m; (m = next.exec(code));) if (/^[ip]/.test(m[0])) at = next.lastIndex
  return `${code.slice(0, at)}${at ? ' ' : ''}${MAIN} ${code.slice(at)}`
}

const self = {
  id: 'java', name: 'Java', ext: 'java', runs: 'server', note: '//',
  type,
  value(t, v) {
    const { base, depth } = typeOf(t)
    if (depth) return `new ${type(t)}{${v.map((x) => self.value(inner(t), x)).join(', ')}}`
    if (isNode(t)) return `Page.${base}(${v.length ? `new Integer[]{${v.map((x) => x ?? 'null').join(', ')}}` : ''})`
    if (base === 'char') return `'${v === "'" || v === '\\' ? `\\${v}` : v}'`
    if (base === 'string') return json(v)
    if (base === 'double') return real(v)
    if (base === 'long') return `${v}L`
    return v === -2147483648 ? 'Integer.MIN_VALUE' : String(v)
  },
  parts: {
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
  build({ problem, code, inputs, wants, token = '' }) {
    const each = inputs.map((input, i) => {
      const args = given(self, problem, input).join(', ')
      if (!isClass(problem)) return `  static Object run${i}() { return Solution.${problem.call.name}(${args}); }`
      const lines = verbs(problem, input).map((v) => (isVoid(problem, v[0]) ? `it.${verbCall(self, problem, v)}; out.add(null);` : `out.add(it.${verbCall(self, problem, v)});`))
      return `  static Object run${i}() {\n    ${problem.call.name} it = new ${problem.call.name}(${args});\n    java.util.List<Object> out = new java.util.ArrayList<>();\n    ${lines.join('\n    ')}\n    return out;\n  }`
    })
    const main = wants
      ? inputs.map((_, i) => `    System.out.println("Example ${i + 1}: " + Page.show(run${i}()) + "  expected " + ${json(json(wants[i]))});`).join('\n')
      : `    for (int i = 0; i < ${inputs.length}; i++) {
      long start = System.nanoTime();
      try {
        Object got = run(i);
        long took = (System.nanoTime() - start) / 1000;
        System.out.println("\\n@@${token} " + i + " " + took + " " + Page.show(got));
      } catch (Throwable e) {
        String where = "";
        for (StackTraceElement s : e.getStackTrace()) if (!s.getClassName().startsWith("java.") && !s.getClassName().endsWith("Runs")) { where = " (line " + s.getLineNumber() + ")"; break; }
        System.out.println("\\n@!${token} " + i + " " + e.toString().replace('\\n', ' ') + where);
      }
      System.out.flush();
    }`
    const pick = wants ? '' : `  static Object run(int i) {\n    switch (i) {\n${inputs.map((_, i) => `      case ${i}: return run${i}();`).join('\n')}\n      default: return null;\n    }\n  }\n`
    return `${mainFirst(code)}\n\n// ── ${wants ? 'Runs the examples' : 'Added by the page'} ──\n${some(self, problem, ['tree', 'list'])}class Page {\n${some(self, problem, ['treeOf', 'listOf'])}  static String show(Object x) {\n${some(self, problem, ['treeShow', 'listShow', 'show'])}  }\n}\n\nclass Runs {\n${each.join('\n')}\n${pick}\n  public static void main(String[] args) {\n${main}\n  }\n}\n`
  },
  starter(problem) {
    const { call } = problem, list = (of) => of.map(([k, t]) => `${type(t)} ${k}`).join(', ')
    if (!isClass(problem)) return `import java.util.*;\n\nclass Solution {\n  static ${type(call.gives)} ${call.name}(${list(fieldsOf(problem))}) {\n    // your code\n    return ${blank(call.gives)};\n  }\n}`
    const does = Object.entries(call.does).map(([verb, { takes = {}, gives = 'void' }]) => `  ${gives === 'void' ? 'void' : type(gives)} ${verb}(${list(Object.entries(takes))}) {${gives === 'void' ? ' ' : ` return ${blank(gives)}; `}}`)
    return `import java.util.*;\n\nclass ${call.name} {\n  ${call.name}(${list(fieldsOf(problem))}) {\n    // your code\n  }\n${does.join('\n')}\n}`
  },
}
export default self
