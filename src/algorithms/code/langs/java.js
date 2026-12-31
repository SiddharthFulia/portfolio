import { ROOM, howOf } from '../room.js'
import { fieldsOf, given, inner, isClass, isNode, isVoid, json, real, some, stays, typeOf, verbCall, verbs } from './shared.js'

const TYPES = { int: 'int', long: 'long', double: 'double', bool: 'boolean', string: 'String', char: 'char', tree: 'TreeNode', list: 'ListNode', ring: 'ListNode' }
const EMPTY = { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: "' '", tree: 'null', list: 'null', ring: 'null' }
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

// What goes out of the sandbox, see code/room.js. System.out is taken away from the solution.
const tell = (token, room, tests, how) => `  static java.io.PrintStream out, err;
  static int left = ${room}, open = ${tests}, spare = ${ROOM.prints};
  static long lost;
  static boolean told;
  static StringBuilder said = new StringBuilder();
  static void begin() {
    out = System.out;
    err = System.err;
    java.io.PrintStream mine = new java.io.PrintStream(new java.io.OutputStream() { public void write(int c) { put(c & 255); } });
    System.setOut(mine);
    System.setErr(mine);
    line("@${token}");
  }
  static void end() {
    if (lost > 0) line("." + base(lost, 1));
    System.setOut(out);
    System.setErr(err);
  }
  static void line(String s) { left -= s.length() + 1; out.print(s + "\\n"); out.flush(); }
  static int free() { return left - ${ROOM.least} * open - (told ? ${ROOM.end} : ${ROOM.end + ROOM.error}); }
  static String base(long n, int wide) { String s = Long.toString(n, 36); while (s.length() < wide) s = "0" + s; return s; }
  static String time(long start) { return base(Math.min(46655, (System.nanoTime() - start) / 100000), 3); }
  static char plain(int c) { return c > 31 && c < 127 ? (char) c : c == 9 ? ' ' : '?'; }
  static void put(int c) {
    if (c == '\\r') return;
    if (spare < 3) lost++;
    else if (c == '\\n') print('>');
    else { said.append(plain(c)); if (said.length() > spare - 3) print('<'); }
  }
  static void print(char kind) {
    int n = Math.min(said.length(), Math.min(spare, free()) - 2);
    if (n >= 0) { line(kind + said.substring(0, n)); spare -= n + 2; }
    lost += said.length() - Math.max(0, n);
    said.setLength(0);
  }
  static String ascii(String s) {
    StringBuilder all = new StringBuilder();
    for (char c : s.toCharArray()) all.append(c < 127 ? "" + c : String.format("\\\\u%04x", (int) c));
    return all.toString();
  }
  static void answer(String took, Object got) {
    if (said.length() > 0) print('<');
    String text = ascii(show(got)), mark = base(mark(got) & 0xffffffffL, 7);
    open--;
    line(text.length() + 5 <= free() ? "=" + took + text : "#" + took + mark + base(text.length(), 1));
  }
  static void error(String took, Throwable e) {
    if (said.length() > 0) print('<');
    int at = 0;
    for (StackTraceElement s : e.getStackTrace()) if (!s.getClassName().matches("java.*|.*(Runs|Page)")) { at = s.getLineNumber(); break; }
    String head = "!" + took + (e instanceof StackOverflowError ? "d" : e instanceof OutOfMemoryError ? "m" : "e") + base(at, 1) + ":", all = e.toString();
    open--;
    StringBuilder text = new StringBuilder();
    for (int i = 0, most = told ? Math.min(40, free() - head.length() - 1) : 120; i < all.length() && i < most; i++) text.append(plain(all.charAt(i)));
    told = true;
    line(head + text);
  }
  static int sum(String s) { int h = 0x811c9dc5; for (byte b : s.getBytes(java.nio.charset.StandardCharsets.UTF_8)) h = (h ^ (b & 255)) * 16777619; return h; }
${how ? markLists(how) : '  static int mark(Object x) { return sum(show(x)); }\n'}`
const markLists = (how) => `  static int mark(Object x) { return mark(x, "${how}"); }
  static int mark(Object x, String how) {
    if (x instanceof java.util.Collection) x = ((java.util.Collection<?>) x).toArray();
    if (how.isEmpty() || x == null || !x.getClass().isArray()) return sum(show(x));
    int all = 0, n = java.lang.reflect.Array.getLength(x);
    StringBuilder row = new StringBuilder();
    for (int i = 0; i < n; i++) {
      int h = mark(java.lang.reflect.Array.get(x, i), how.substring(1));
      all += h;
      row.append(h & 0xffffffffL).append(',');
    }
    return sum(how.charAt(0) == 's' ? (all & 0xffffffffL) + "," + n : row.toString());
  }
`

const self = {
  id: 'java', name: 'Java', ext: 'java', runs: 'server', note: '//',
  type,
  value(t, v) {
    const { base, depth } = typeOf(t)
    if (depth) return `new ${type(t)}{${v.map((x) => self.value(inner(t), x)).join(', ')}}`
    if (base === 'ring') return `Page.ring(${[v.back ?? -1, ...v.cells].join(', ')})`
    if (isNode(t)) return `Page.${base}(${v.length ? `new Integer[]{${v.map((x) => x ?? 'null').join(', ')}}` : ''})`
    if (base === 'char') return `'${v === "'" || v === '\\' ? `\\${v}` : v}'`
    if (base === 'string') return json(v)
    if (base === 'double') return real(v)
    if (base === 'long') return `${v}L`
    return v === -2147483648 ? 'Integer.MIN_VALUE' : String(v)
  },
  many(t, steps, v) {
    const { base, depth } = typeOf(t), list = (x) => `Page.many(${x.map((n) => (Math.abs(n) > 2147483647 ? `${n}L` : n)).join(', ')})`, all = list(steps.all)
    if (base === 'tree') return `Page.tree(Page.holes(${list(steps.gone)}, ${all}))`
    if (base === 'list') return `Page.list(Page.holes(null, ${all}))`
    if (base === 'ring') return `Page.ring(${v.back ?? -1}, (int[]) Page.row(int.class, ${all}, 0, ${v.cells.length}))`
    const of = base === 'string' ? 'char' : TYPES[base]
    if (steps.wide) return `(${type(t)}) Page.rows(new ${TYPES[base]}[${v.length}]${'[]'.repeat(depth - 1)}, ${of}.class, ${list(steps.wide)}, ${all})`
    return base === 'string' ? `new String((char[]) Page.row(char.class, ${all}, 0, ${v.length}))` : `(${type(t)}) Page.row(${of}.class, ${all}, 0, ${v.length})`
  },
  parts: {
    many: `  static long[] many(long... steps) {
    int n = 0, at = 0;
    for (int i = 0; i < steps.length; i += steps[i] > 0 ? 3 : 1 - (int) steps[i]) n += Math.abs(steps[i]);
    long[] x = new long[n];
    for (int i = 0; i < steps.length;) {
      long k = steps[i++];
      if (k < 0) { while (k++ < 0) x[at++] = steps[i++]; continue; }
      int back = (int) steps[i++];
      long add = steps[i++];
      for (; k > 0; k--, at++) x[at] = x[at - back] + add;
    }
    return x;
  }
  static Object row(Class<?> of, long[] x, int from, int n) {
    Object all = java.lang.reflect.Array.newInstance(of, n);
    for (int i = 0; i < n; i++) {
      long v = x[from + i];
      if (of == int.class) ((int[]) all)[i] = (int) v;
      else if (of == long.class) ((long[]) all)[i] = v;
      else if (of == char.class) ((char[]) all)[i] = (char) v;
      else ((boolean[]) all)[i] = v != 0;
    }
    return all;
  }
  static Object[] rows(Object[] all, Class<?> of, long[] wide, long[] x) {
    for (int i = 0, at = 0; i < all.length; at += (int) wide[i++]) {
      Object r = row(of, x, at, (int) wide[i]);
      all[i] = all instanceof String[] ? new String((char[]) r) : r;
    }
    return all;
  }
`,
    treeMany: `  static Integer[] holes(long[] gone, long[] x) {
    Integer[] all = new Integer[gone == null ? x.length : gone.length];
    for (int i = 0, at = 0; i < all.length; i++) if (gone == null || gone[i] == 0) all[i] = (int) x[at++];
    return all;
  }
`,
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
    ringOf: `  static ListNode ring(int back, int... values) {
    ListNode[] nodes = new ListNode[values.length];
    for (int i = values.length - 1; i >= 0; i--) nodes[i] = new ListNode(values[i], i + 1 < values.length ? nodes[i + 1] : null);
    if (back >= 0) nodes[values.length - 1].next = nodes[back];
    return values.length == 0 ? null : nodes[0];
  }
`,
    keep: `  static java.util.List<Object[]> kept = new java.util.ArrayList<>();
  static <T> T keep(String name, T x) { kept.add(new Object[]{name, x, show(x)}); return x; }
  static String changed() {
    for (Object[] k : kept) if (!show(k[1]).equals(k[2])) return (String) k[0];
    return null;
  }
  static void spoilt(String took, String name) {
    if (said.length() > 0) print('<');
    open--;
    line("~" + took + name);
  }
`,
    treeShow: `    if (x instanceof TreeNode) {
      java.util.List<Object> out = new java.util.ArrayList<>();
      java.util.List<TreeNode> waiting = new java.util.ArrayList<>();
      waiting.add((TreeNode) x);
      for (int i = 0; i < waiting.size() && i < 400000; i++) {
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
    show: `    if (x instanceof String || x instanceof Character) {
      StringBuilder out = new StringBuilder("\\"");
      for (char c : x.toString().toCharArray()) out.append(c == '"' || c == '\\\\' ? "\\\\" + c : c < 32 ? String.format("\\\\u%04x", (int) c) : "" + c);
      return out + "\\"";
    }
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
  build({ problem, code, inputs, wants, token = '', room = ROOM.all }) {
    const same = wants ? [] : stays(problem), keys = fieldsOf(problem).map(([k]) => k)
    const each = inputs.map((input, i) => {
      const args = given(self, problem, input).map((a, n) => (same.includes(keys[n]) ? `Page.keep("${keys[n]}", ${a})` : a)).join(', ')
      if (!isClass(problem)) return `  static Object run${i}() { return Solution.${problem.call.name}(${args}); }`
      const lines = verbs(problem, input).map((v) => (isVoid(problem, v[0]) ? `it.${verbCall(self, problem, v)}; out.add(null);` : `out.add(it.${verbCall(self, problem, v)});`))
      return `  static Object run${i}() {\n    ${problem.call.name} it = new ${problem.call.name}(${args});\n    java.util.List<Object> out = new java.util.ArrayList<>();\n    ${lines.join('\n    ')}\n    return out;\n  }`
    })
    const main = wants
      ? inputs.map((_, i) => `    System.out.println("Example ${i + 1}: " + Page.show(run${i}()) + "  expected " + ${json(json(wants[i]))});`).join('\n')
      : `    Page.begin();
    for (int i = 0; i < ${inputs.length}; i++) {
      long start = System.nanoTime();${same.length ? '\n      Page.kept.clear();' : ''}
      try {
        Object got = run(i);
        ${same.length ? 'if (Page.changed() != null) Page.spoilt(Page.time(start), Page.changed());\n        else ' : ''}Page.answer(Page.time(start), got);
      } catch (Throwable e) {
        Page.error(Page.time(start), e);
      }
    }
    Page.end();`
    const pick = wants ? '' : `  static Object run(int i) {\n    switch (i) {\n${inputs.map((_, i) => `      case ${i}: return run${i}();`).join('\n')}\n      default: return null;\n    }\n  }\n`
    return `${mainFirst(code)}\n\n// ── ${wants ? 'Runs the examples' : 'Added by the page'} ──\n${some(self, problem, ['tree', 'list'])}class Page {\n${some(self, problem, ['treeOf', 'listOf', 'ringOf'])}${same.length ? self.parts.keep : ''}${each.some((e) => e.includes('Page.many(')) ? self.parts.many + (each.some((e) => e.includes('Page.holes(')) ? self.parts.treeMany : '') : ''}  static String show(Object x) {\n${some(self, problem, ['treeShow', 'listShow', 'show'])}  }\n${wants ? '' : tell(token, room, inputs.length, howOf(problem))}}\n\nclass Runs {\n${each.join('\n')}\n${pick}\n  public static void main(String[] args) {\n${main}\n  }\n}\n`
  },
  starter(problem) {
    const { call } = problem, list = (of) => of.map(([k, t]) => `${type(t)} ${k}`).join(', ')
    if (!isClass(problem)) return `import java.util.*;\n\nclass Solution {\n  static ${type(call.gives)} ${call.name}(${list(fieldsOf(problem))}) {\n    // your code\n    return ${blank(call.gives)};\n  }\n}`
    const does = Object.entries(call.does).map(([verb, { takes = {}, gives = 'void' }]) => `  ${gives === 'void' ? 'void' : type(gives)} ${verb}(${list(Object.entries(takes))}) {${gives === 'void' ? ' ' : ` return ${blank(gives)}; `}}`)
    return `import java.util.*;\n\nclass ${call.name} {\n  ${call.name}(${list(fieldsOf(problem))}) {\n    // your code\n  }\n${does.join('\n')}\n}`
  },
}
export default self
