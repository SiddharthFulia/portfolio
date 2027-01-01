// Java from 8 on. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeOf, uses } from '../forms.js'
import { AT_ONCE, callsOf, stays } from './shared.js'

const PAGE = (lines, tree, list) => `class Page_ {
  static java.io.PrintStream out;
  static java.io.BufferedReader in;
  static String token, line;
  static int at;
  static boolean runs;
  static long spent, from, since;

  static void begin() throws Exception {
    out = new java.io.PrintStream(new java.io.BufferedOutputStream(new java.io.FileOutputStream(java.io.FileDescriptor.out), 65536), false, "UTF-8");
    in = new java.io.BufferedReader(new java.io.InputStreamReader(System.in, "UTF-8"), 65536);
    System.setIn(new java.io.ByteArrayInputStream(new byte[0]));
    System.setOut(paper(java.io.FileDescriptor.out));
    System.setErr(paper(java.io.FileDescriptor.err));
    token = in.readLine();
  }
  static int lines;
  // What the solution prints. Each way out of the program costs time: the first lines of a test go out at once, later ones together.
  static java.io.PrintStream paper(java.io.FileDescriptor to) throws Exception {
    return new java.io.PrintStream(new java.io.BufferedOutputStream(new java.io.FileOutputStream(to), 4096) {
      public synchronized void flush() throws java.io.IOException { if (lines < ${AT_ONCE}) { lines++; super.flush(); } }
    }, true, "UTF-8");
  }
  static void put(String text) { out.print("\\n@" + token + " "); out.print(text); out.print("\\n"); out.flush(); }
  static boolean next() throws Exception { line = in.readLine(); since = System.nanoTime(); spent = 0; at = 1; return line != null && !line.isEmpty(); }
  static void go() { runs = true; from = System.nanoTime(); }
  static void rest() { long now = System.nanoTime(); if (runs) spent += now - from; runs = false; }
  static void say(CharSequence text) { long whole = System.nanoTime() - since; lines = 0; System.out.flush(); System.err.flush(); lines = 0; put(spent / 1000 + " " + whole / 1000 + " " + text); }
  static void fault(Throwable e) {
    rest();
    int where = 0;
    for (StackTraceElement s : e.getStackTrace()) if (s.getLineNumber() > 0 && s.getLineNumber() <= ${lines} && "Main.java".equals(s.getFileName())) { where = s.getLineNumber(); break; }
    String words;
    try { words = String.valueOf(e); } catch (Throwable no) { words = e.getClass().getName(); }
    StringBuilder text = new StringBuilder();
    show(text, words.length() > 600 ? words.substring(0, 600) : words);
    say("!" + (e instanceof StackOverflowError ? "deep" : e instanceof OutOfMemoryError ? "memory" : "error") + " " + where + " " + text);
  }

  static boolean more() { if (line.charAt(at) == ',') at++; if (line.charAt(at) == ']') { at++; return false; } return true; }
  static long whole() {
    boolean minus = line.charAt(at) == '-';
    if (minus) at++;
    long x = 0;
    for (char c; (c = line.charAt(at)) >= '0' && c <= '9'; at++) x = x * 10 + c - '0';
    return minus ? -x : x;
  }
  static String text() {
    StringBuilder all = new StringBuilder();
    for (at++; line.charAt(at) != '"'; at++) {
      char c = line.charAt(at);
      if (c != '\\\\') { all.append(c); continue; }
      c = line.charAt(++at);
      if (c == 'u') { all.append((char) Integer.parseInt(line.substring(at + 1, at + 5), 16)); at += 4; }
      else all.append(c == 'n' ? '\\n' : c == 't' ? '\\t' : c == 'r' ? '\\r' : c == 'b' ? '\\b' : c == 'f' ? '\\f' : c);
    }
    at++;
    return all.toString();
  }
  static Object read(Class<?> type) {
    if (type == int.class) return (int) whole();
    if (type == long.class) return whole();
    if (type == boolean.class) { boolean yes = line.charAt(at) == 't'; at += yes ? 4 : 5; return yes; }
    if (type == double.class) { int start = at; while (",]".indexOf(line.charAt(at)) < 0) at++; return Double.parseDouble(line.substring(start, at)); }
    if (type == String.class) return text();
    if (type == char.class) { String s = text(); return s.isEmpty() ? ' ' : s.charAt(0); }
${tree ? '    if (type == TreeNode.class) return tree();\n' : ''}${list ? '    if (type == ListNode.class) return chain((int[]) read(int[].class), -1);\n' : ''}    at++;
    if (type == int[].class) {
      int[] all = new int[8];
      int n = 0;
      while (more()) { if (n == all.length) all = java.util.Arrays.copyOf(all, 2 * n); all[n++] = (int) whole(); }
      return java.util.Arrays.copyOf(all, n);
    }
    java.util.ArrayList<Object> all = new java.util.ArrayList<>();
    while (more()) all.add(read(type.getComponentType()));
    Object list = java.lang.reflect.Array.newInstance(type.getComponentType(), all.size());
    for (int i = 0; i < all.size(); i++) java.lang.reflect.Array.set(list, i, all.get(i));
    return list;
  }

  static void show(StringBuilder out, Object x) {
    if (x instanceof int[]) { out.append('['); int[] all = (int[]) x; for (int i = 0; i < all.length; i++) { if (i > 0) out.append(','); out.append(all[i]); } out.append(']'); }
    else if (x instanceof Double || x instanceof Float) { double d = ((Number) x).doubleValue(); if (d - d != 0) out.append("null"); else out.append(x); }
    else if (x == null || x instanceof Number || x instanceof Boolean) out.append(x);
    else if (x.getClass().isArray()) {
      out.append('[');
      for (int i = 0, n = java.lang.reflect.Array.getLength(x); i < n; i++) { if (i > 0) out.append(','); show(out, java.lang.reflect.Array.get(x, i)); }
      out.append(']');
    }
    else if (x instanceof java.util.Map) show(out, ((java.util.Map<?, ?>) x).entrySet());
    else if (x instanceof java.util.Map.Entry) show(out, new Object[]{((java.util.Map.Entry<?, ?>) x).getKey(), ((java.util.Map.Entry<?, ?>) x).getValue()});
    else if (x instanceof Iterable) { out.append('['); boolean first = true; for (Object y : (Iterable<?>) x) { if (!first) out.append(','); first = false; show(out, y); } out.append(']'); }
${tree ? `    else if (x instanceof TreeNode) {
      java.util.ArrayList<TreeNode> all = new java.util.ArrayList<>();
      int real = 0;
      all.add((TreeNode) x);
      for (int i = 0; i < all.size() && i < 400000; i++) { TreeNode n = all.get(i); if (n != null) { real = i + 1; all.add(n.left); all.add(n.right); } }
      out.append('[');
      for (int i = 0; i < real; i++) { if (i > 0) out.append(','); if (all.get(i) == null) out.append("null"); else out.append(all.get(i).value); }
      out.append(']');
    }
` : ''}${list ? `    else if (x instanceof ListNode) {
      out.append('[');
      int i = 0;
      for (ListNode n = (ListNode) x; n != null && i < 250000; n = n.next) { if (i++ > 0) out.append(','); out.append(n.value); }
      out.append(']');
    }
` : ''}    else {
      String s = x.toString();
      out.append('"');
      for (int i = 0; i < s.length(); i++) { char c = s.charAt(i); if (c == '"' || c == '\\\\') out.append('\\\\').append(c); else if (c < 32 || c >= 0xd800 && c < 0xe000) out.append(String.format("\\\\u%04x", (int) c)); else out.append(c); }
      out.append('"');
    }
  }
  static String text(Object x) { StringBuilder out = new StringBuilder(); show(out, x); return out.toString(); }
${tree ? `  static TreeNode tree() {
    java.util.ArrayList<TreeNode> all = new java.util.ArrayList<>();
    at++;
    for (int i = 0; more(); i++) {
      if (line.charAt(at) == 'n') { at += 4; continue; }
      TreeNode n = new TreeNode((int) whole());
      if (i > 0) { TreeNode up = all.get((i - 1) / 2); if (i % 2 == 1) up.left = n; else up.right = n; }
      all.add(n);
    }
    return all.isEmpty() ? null : all.get(0);
  }
` : ''}${list ? `  static ListNode chain(int[] values, int back) {
    ListNode[] all = new ListNode[values.length];
    for (int i = 0; i < all.length; i++) { all[i] = new ListNode(values[i]); if (i > 0) all[i - 1].next = all[i]; }
    if (back >= 0) all[all.length - 1].next = all[back];
    return all.length == 0 ? null : all[0];
  }
  static ListNode ring() {
    at++; more();
    int[] values = (int[]) read(int[].class);
    more();
    int back = -1;
    if (line.charAt(at) == 'n') at += 4; else back = (int) whole();
    more();
    return chain(values, back);
  }
` : ''}}
`
const BOX = { int: 'Integer', long: 'Long', double: 'Double', boolean: 'Boolean', char: 'Character' }
const type = FORMS.java.type
const take = (k, t) => `Page_.more(); ${type(t)} ${k} = ${typeOf(t).base === 'ring' ? 'Page_.ring()' : `(${BOX[type(t)] ?? type(t)}) Page_.read(${type(t)}.class)`};`

/** One file has one public class, and that is Main. A package has no place in it. Nothing moves. */
const quiet = (code) => code.replace(/^(\s*)(package\s[\w.]+\s*;)/, (_, a, b) => a + ' '.repeat(b.length)).replace(/^([ \t]*)public(?=\s+(?:final\s+|abstract\s+)*(?:class|interface|enum|record)\b)/gm, '$1      ')

export default function java({ problem, code }) {
  const { call } = problem, fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t, k]), names = fields.map(([k]) => k).join(', '), same = stays(problem)
  const list = uses(problem, 'list') || uses(problem, 'ring'), reads = fields.map(([k, t]) => `    ${take(k, t)}\n`).join('')
  const body = isClass(problem)
    ? `    StringBuilder out = new StringBuilder("[");
    Page_.more(); Page_.at++;
    Page_.go();
    ${call.name} it = new ${call.name}(${names});
    Page_.rest();
    while (Page_.more()) {
      Page_.at++; Page_.more();
      String verb = Page_.text();
      if (out.length() > 1) out.append(',');
${callsOf(doesOf(problem), (verb, takes, gives) => [
    `if (verb.equals("${verb}")) {`, ...takes.map(([k, t]) => `  ${take(`${k}_`, t)}`),
    gives === 'void' ? `  Page_.go(); it.${verb}(${takes.map(([k]) => `${k}_`).join(', ')}); Page_.rest(); out.append("null");` : `  Page_.go(); Object got = it.${verb}(${takes.map(([k]) => `${k}_`).join(', ')}); Page_.rest(); Page_.show(out, got);`, '}',
  ], '      ', ' else ')}
      Page_.more();
    }
    Page_.say("=" + out + "]");
`
    : `${same.map((k, i) => `    String was${i} = Page_.text((Object) ${k}_);\n`).join('')}    Page_.line = "";
    Page_.go();
    Object got = new Solution().${call.name}(${names});
    Page_.rest();
${same.map((k, i) => `    if (!Page_.text((Object) ${k}_).equals(was${i})) { Page_.say("~${k}"); return; }\n`).join('')}    StringBuilder out = new StringBuilder("=");
    Page_.show(out, got);
    Page_.say(out);
`
  return `${quiet(code)}

// ── Added by the page ──
${nodesOf('java', problem)}${PAGE(code.split('\n').length, uses(problem, 'tree'), list)}public class Main {
  static void test() {
${reads}${body}  }
  public static void main(String[] args) throws Exception {
    Page_.begin();
    Page_.put("ready");
    while (Page_.next()) {
      try { test(); }
      catch (Throwable e) { Page_.fault(e); }
    }
    System.exit(0);
  }
}
`
}
