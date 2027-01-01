// C# from 12 on. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeOf, uses } from '../forms.js'
import { AT_ONCE, callsOf, stays } from './shared.js'

const F = FORMS.csharp, type = F.type, G = 'global::System'
const PAGE = (lines, tree, list) => `static class Page_ {
  static ${G}.IO.Stream to;
  static ${G}.IO.StreamReader input;
  static string token, line;
  public static int at;
  static bool runs;
  static long spent, since, start;

  static long Now() => ${G}.Diagnostics.Stopwatch.GetTimestamp();
  static long Micro(long ticks) => (long)(ticks * 1000000.0 / ${G}.Diagnostics.Stopwatch.Frequency);
  // What the solution prints. Each way out of the program costs time: the first lines of a test go out at once, later ones together.
  class Paper : ${G}.IO.Stream {
    readonly ${G}.IO.Stream to;
    readonly byte[] held = new byte[4096];
    int n, lines;
    public Paper(${G}.IO.Stream to) { this.to = to; }
    void Out() { lock (held) { int k = n; n = 0; if (k > 0) { to.Write(held, 0, k); to.Flush(); } } }
    public void Pour() { Out(); lines = 0; }
    public override void Flush() { if (lines < ${AT_ONCE}) { lines++; Out(); } }
    public override void Write(byte[] some, int from, int k) {
      lock (held) { while (k > 0) { if (n == held.Length) Out(); int part = ${G}.Math.Min(k, held.Length - n); ${G}.Buffer.BlockCopy(some, from, held, n, part); n += part; from += part; k -= part; } }
    }
    public override bool CanRead => false;
    public override bool CanSeek => false;
    public override bool CanWrite => true;
    public override long Length => throw new ${G}.NotSupportedException();
    public override long Position { get => throw new ${G}.NotSupportedException(); set => throw new ${G}.NotSupportedException(); }
    public override int Read(byte[] some, int from, int k) => throw new ${G}.NotSupportedException();
    public override long Seek(long to, ${G}.IO.SeekOrigin from) => throw new ${G}.NotSupportedException();
    public override void SetLength(long k) => throw new ${G}.NotSupportedException();
  }
  static readonly Paper Out = new Paper(${G}.Console.OpenStandardOutput()), Err = new Paper(${G}.Console.OpenStandardError());
  public static void Put(string text) { byte[] all = new ${G}.Text.UTF8Encoding(false).GetBytes("\\n@" + token + " " + text + "\\n"); to.Write(all, 0, all.Length); to.Flush(); }
  public static void Begin() {
    var plain = new ${G}.Text.UTF8Encoding(false);
    input = new ${G}.IO.StreamReader(${G}.Console.OpenStandardInput(), plain, false, 65536);
    to = ${G}.Console.OpenStandardOutput();
    ${G}.Console.SetIn(${G}.IO.TextReader.Null);
    ${G}.Console.SetOut(new ${G}.IO.StreamWriter(Out, plain) { AutoFlush = true });
    ${G}.Console.SetError(new ${G}.IO.StreamWriter(Err, plain) { AutoFlush = true });
    token = input.ReadLine();
    Put("ready");
  }
  public static bool Next() { line = input.ReadLine(); since = Now(); spent = 0; at = 1; return !string.IsNullOrEmpty(line); }
  public static void Go() { runs = true; start = Now(); }
  public static void Rest() { long now = Now(); if (runs) spent += now - start; runs = false; }
  public static void Say(string text) { long whole = Now() - since; Out.Pour(); Err.Pour(); Put(Micro(spent) + " " + Micro(whole) + " " + text); }
  public static void Fault(${G}.Exception e) {
    Rest();
    int place = 0;
    // The compiler lets all such mistakes of a method jump to one place at its end, so the line would be a wrong one.
    var first = new ${G}.Diagnostics.StackTrace(e, true).GetFrame(0);
    bool shared = (e is ${G}.IndexOutOfRangeException || e is ${G}.ArithmeticException) && first != null && first.GetFileLineNumber() > 0 && first.GetFileLineNumber() <= ${lines};
    if (!shared) foreach (var f in new ${G}.Diagnostics.StackTrace(e, true).GetFrames()) if (place == 0 && f.GetFileLineNumber() > 0 && f.GetFileLineNumber() <= ${lines}) place = f.GetFileLineNumber();
    string words = e.GetType().Name + ": " + e.Message + (shared && first.GetMethod() != null ? " It happened in " + first.GetMethod().Name + "." : "");
    var text = new ${G}.Text.StringBuilder();
    Show(text, words.Length > 600 ? words.Substring(0, 600) : words);
    Say("!" + (e is ${G}.OutOfMemoryException ? "memory" : "error") + " " + place + " " + text);
  }

  public static bool More() { if (line[at] == ',') at++; if (line[at] == ']') { at++; return false; } return true; }
  static long Whole() {
    bool minus = line[at] == '-';
    if (minus) at++;
    long x = 0;
    for (; line[at] >= '0' && line[at] <= '9'; at++) x = x * 10 + line[at] - '0';
    return minus ? -x : x;
  }
  public static string Text() {
    var all = new ${G}.Text.StringBuilder();
    for (at++; line[at] != '"'; at++) {
      char c = line[at];
      if (c != '\\\\') { all.Append(c); continue; }
      c = line[++at];
      if (c == 'u') { all.Append((char)${G}.Convert.ToInt32(line.Substring(at + 1, 4), 16)); at += 4; }
      else all.Append(c == 'n' ? '\\n' : c == 't' ? '\\t' : c == 'r' ? '\\r' : c == 'b' ? '\\b' : c == 'f' ? '\\f' : c);
    }
    at++;
    return all.ToString();
  }
  public static object Read(${G}.Type type) {
    if (type == typeof(int)) return (int)Whole();
    if (type == typeof(long)) return Whole();
    if (type == typeof(bool)) { bool yes = line[at] == 't'; at += yes ? 4 : 5; return yes; }
    if (type == typeof(double)) { int first = at; while (line[at] != ',' && line[at] != ']') at++; return double.Parse(line.Substring(first, at - first), ${G}.Globalization.CultureInfo.InvariantCulture); }
    if (type == typeof(string)) return Text();
    if (type == typeof(char)) { string s = Text(); return s.Length == 0 ? ' ' : s[0]; }
${tree ? '    if (type == typeof(TreeNode)) return Tree();\n' : ''}${list ? '    if (type == typeof(ListNode)) return Chain((int[])Read(typeof(int[])), -1);\n' : ''}    at++;
    if (type == typeof(int[])) { var row = new ${G}.Collections.Generic.List<int>(); while (More()) row.Add((int)Whole()); return row.ToArray(); }
    var all = new ${G}.Collections.Generic.List<object>();
    while (More()) all.Add(Read(type.GetElementType()));
    var list = ${G}.Array.CreateInstance(type.GetElementType(), all.Count);
    for (int i = 0; i < all.Count; i++) list.SetValue(all[i], i);
    return list;
  }

  public static void Show(${G}.Text.StringBuilder to, object x) {
    if (x == null) to.Append("null");
    else if (x is int[] row) { to.Append('['); for (int i = 0; i < row.Length; i++) { if (i > 0) to.Append(','); to.Append(row[i]); } to.Append(']'); }
    else if (x is bool b) to.Append(b ? "true" : "false");
    else if (x is double || x is float) { double d = ${G}.Convert.ToDouble(x); to.Append(d - d != 0 ? "null" : d.ToString("R", ${G}.Globalization.CultureInfo.InvariantCulture)); }
    else if (x is string s) {
      to.Append('"');
      foreach (char c in s) { if (c == '"' || c == '\\\\') to.Append('\\\\').Append(c); else if (c < 32 || c >= 0xd800 && c < 0xe000) to.Append("\\\\u").Append(((int)c).ToString("x4")); else to.Append(c); }
      to.Append('"');
    }
${tree ? `    else if (x is TreeNode root) {
      var all = new ${G}.Collections.Generic.List<TreeNode> { root };
      int last = 0;
      for (int i = 0; i < all.Count && i < 400000; i++) if (all[i] != null) { last = i + 1; all.Add(all[i].left); all.Add(all[i].right); }
      to.Append('[');
      for (int i = 0; i < last; i++) { if (i > 0) to.Append(','); if (all[i] == null) to.Append("null"); else to.Append(all[i].value); }
      to.Append(']');
    }
` : ''}${list ? `    else if (x is ListNode head) {
      to.Append('[');
      for (int i = 0; head != null && i < 250000; i++, head = head.next) { if (i > 0) to.Append(','); to.Append(head.value); }
      to.Append(']');
    }
` : ''}    else if (x is ${G}.Runtime.CompilerServices.ITuple t) { to.Append('['); for (int i = 0; i < t.Length; i++) { if (i > 0) to.Append(','); Show(to, t[i]); } to.Append(']'); }
    else if (x is ${G}.Collections.IEnumerable list) { to.Append('['); bool first = true; foreach (object y in list) { if (!first) to.Append(','); first = false; Show(to, y); } to.Append(']'); }
    else if (x is char) Show(to, x.ToString());
    else if (x is ${G}.IFormattable n) to.Append(n.ToString(null, ${G}.Globalization.CultureInfo.InvariantCulture));
    else Show(to, x.ToString());
  }
  public static string Text(object x) { var to = new ${G}.Text.StringBuilder(); Show(to, x); return to.ToString(); }
${tree ? `  static TreeNode Tree() {
    var all = new ${G}.Collections.Generic.List<TreeNode>();
    at++;
    for (int i = 0; More(); i++) {
      if (line[at] == 'n') { at += 4; continue; }
      var n = new TreeNode((int)Whole());
      if (i > 0) { var up = all[(i - 1) / 2]; if (i % 2 == 1) up.left = n; else up.right = n; }
      all.Add(n);
    }
    return all.Count == 0 ? null : all[0];
  }
` : ''}${list ? `  static ListNode Chain(int[] values, int back) {
    var all = new ListNode[values.Length];
    for (int i = 0; i < all.Length; i++) { all[i] = new ListNode(values[i]); if (i > 0) all[i - 1].next = all[i]; }
    if (back >= 0) all[all.Length - 1].next = all[back];
    return all.Length == 0 ? null : all[0];
  }
  public static ListNode Ring() {
    at++; More();
    var values = (int[])Read(typeof(int[]));
    More();
    int back = -1;
    if (line[at] == 'n') at += 4; else back = (int)Whole();
    More();
    return Chain(values, back);
  }
` : ''}}
`
const take = (k, t) => `Page_.More(); ${type(t)} ${k} = ${typeOf(t).base === 'ring' ? 'Page_.Ring()' : `(${type(t)})Page_.Read(typeof(${type(t)}))`};`

export default function build({ problem, code }) {
  const { call } = problem, fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t]), names = fields.map(([k]) => k).join(', '), same = stays(problem), list = uses(problem, 'list') || uses(problem, 'ring')
  const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''), has = (name) => new RegExp(`\\b${name}\\s*\\(`).test(bare)
  // Some write the name small, and the function may belong to the class or to an object of it.
  const name = !has(F.name(call.name)) && has(call.name) ? call.name : F.name(call.name), at = new RegExp(`\\bstatic\\b[^;{}()]*\\b${name}\\s*\\(`).test(bare) ? 'Solution' : 'new Solution()'
  const reads = fields.map(([k, t]) => `    ${take(k, t)}\n`).join('')
  const body = isClass(problem)
    ? `${reads}    var got = new ${G}.Text.StringBuilder("=[");
    Page_.More(); Page_.at++;
    Page_.Go();
    var it = new ${call.name}(${names});
    Page_.Rest();
    while (Page_.More()) {
      Page_.at++; Page_.More();
      string verb = Page_.Text();
      if (got.Length > 2) got.Append(',');
${callsOf(doesOf(problem), (verb, takes, gives) => {
    const run = `it.${F.verb(verb)}(${takes.map(([k]) => `${k}_`).join(', ')})`
    return [`if (verb == "${verb}") {`, ...takes.map(([k, t]) => `  ${take(`${k}_`, t)}`), gives === 'void' ? `  Page_.Go(); ${run}; Page_.Rest(); got.Append("null");` : `  Page_.Go(); var one = ${run}; Page_.Rest(); Page_.Show(got, one);`, '}']
  }, '      ', ' else ')}
      Page_.More();
    }
    Page_.Say(got.Append(']').ToString());
`
    : `${reads}${same.map((k, i) => `    string was${i} = Page_.Text((object)${k}_);\n`).join('')}    Page_.Go();
    var got = ${at}.${name}(${names});
    Page_.Rest();
${same.map((k, i) => `    if (Page_.Text((object)${k}_) != was${i}) { Page_.Say("~${k}"); return; }\n`).join('')}    Page_.Say("=" + Page_.Text((object)got));
`
  return `${code}

// ── Added by the page ──
${nodesOf('csharp', problem)}${PAGE(code.split('\n').length, uses(problem, 'tree'), list)}static class Main_ {
  static void Test() {
${body}  }
  static void Run() {
    Page_.Begin();
    while (Page_.Next()) {
      try { Test(); }
      catch (${G}.Exception e) { Page_.Fault(e); }
    }
  }
  static void Main() {
    var one = new ${G}.Threading.Thread(Run, 64 << 20);
    one.Start();
    one.Join();
    ${G}.Environment.Exit(0);
  }
}
`
}
