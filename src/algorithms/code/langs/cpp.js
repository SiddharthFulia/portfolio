import { ROOM, howOf } from '../room.js'
import { fieldsOf, given, inner, isClass, isNode, isVoid, json, real, some, stays, typeOf, verbCall, verbs } from './shared.js'

const TYPES = { int: 'int', long: 'long long', double: 'double', bool: 'bool', string: 'string', char: 'char', tree: 'TreeNode*', list: 'ListNode*', ring: 'ListNode*' }
const EMPTY = { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: "' '", tree: 'nullptr', list: 'nullptr', ring: 'nullptr' }
const type = (t, std = '') => { const { base, depth } = typeOf(t); return `${std}vector<`.repeat(depth) + (base === 'string' ? std : '') + TYPES[base] + '>'.repeat(depth) }
const blank = (t) => { const { base, depth } = typeOf(t); return depth ? '{}' : EMPTY[base] }

// What goes out of the sandbox, see code/room.js. The solution writes to std::cout and
// std::cerr of its own, and what C functions such as printf write goes to a small file.
const tell = (token, room, tests, how) => `int left = ${room}, open = ${tests}, spare = ${ROOM.prints}, real = 1, prints = -1;
long long lost = 0;
bool told = false;
std::string said;
std::string base(unsigned long long n, std::size_t wide) { std::string s; do s += "0123456789abcdefghijklmnopqrstuvwxyz"[n % 36]; while (n /= 36); while (s.size() < wide) s += '0'; std::reverse(s.begin(), s.end()); return s; }
std::string time(std::chrono::steady_clock::time_point start) { return base(std::min<long long>(46655, std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - start).count() / 100), 3); }
void line(std::string s) { s += '\\n'; left -= s.size(); for (std::size_t at = 0; at < s.size();) { auto n = ::write(real, s.data() + at, s.size() - at); if (n <= 0) break; at += n; } }
int room() { return left - ${ROOM.least} * open - (told ? ${ROOM.end} : ${ROOM.end + ROOM.error}); }
char plain(int c) { return c > 31 && c < 127 ? c : c == 9 ? ' ' : '?'; }
void print(char kind) {
  int n = std::min<int>(said.size(), std::min(spare, room()) - 2);
  if (n >= 0) { line(kind + said.substr(0, n)); spare -= n + 2; }
  lost += (int)said.size() - std::max(0, n);
  said.clear();
}
void put(int c) {
  if (c == '\\r') return;
  if (spare < 3) lost++;
  else if (c == '\\n') print('>');
  else { said += plain(c); if ((int)said.size() > spare - 3) print('<'); }
}
void printed() {
  char some[512];
  std::fflush(stdout);
  for (int n; prints >= 0 && (n = ::read(prints, some, sizeof some)) > 0;) for (int i = 0; i < n; i++) put(some[i]);
}
struct Mine : std::streambuf { int overflow(int c) override { if (spare > 2 && said.empty()) printed(); if (c != EOF) put(c); return 0; } } mine;
std::streambuf *out = nullptr, *err = nullptr;
void begin() {
  std::fflush(stdout);
  real = ::dup(1);
  int to = -1;
  for (const char* name : {".prints", "/tmp/.prints"}) if (to < 0 && (to = ::open(name, O_WRONLY | O_CREAT | O_TRUNC, 0600)) >= 0) { prints = ::open(name, O_RDONLY); ::unlink(name); }
  if (to < 0) to = ::open("/dev/null", O_WRONLY);
  if (to >= 0) { ::dup2(to, 1); ::close(to); }
  out = std::cout.rdbuf(&mine); err = std::cerr.rdbuf(&mine);
  line("@${token}");
}
void heard() { printed(); if (!said.empty()) print('<'); }
void end() {
  if (lost) line("." + base(lost, 1));
  std::cout.rdbuf(out); std::cerr.rdbuf(err);
  std::fflush(stdout); ::dup2(real, 1); ::close(prints); ::unlink(".prints");
}
struct Got { std::string text; unsigned mark; };
std::string changed; // the name of an input that is not as it was before
unsigned sum(const std::string& s) { unsigned h = 2166136261u; for (unsigned char c : s) h = (h ^ c) * 16777619u; return h; }
template <class T> std::string text(const T& x) { std::ostringstream out; show(out, x); return out.str(); }
template <class T> unsigned mark(const T& x, const char*) { return sum(text(x)); }
${how ? MARK_LISTS : ''}template <class T> Got got(const T& x) { return {text(x), mark(x, "${how}")}; }
void answer(const std::string& took, const Got& got) {
  heard();
  open--;
  if (!changed.empty()) { line("~" + took + changed); changed.clear(); return; }
  line((int)got.text.size() + 5 <= room() ? "=" + took + got.text : "#" + took + base(got.mark, 7) + base(got.text.size(), 1));
}
void error(const std::string& took, char kind, const std::string& all) {
  heard();
  changed.clear();
  open--;
  std::string head = "!" + took + kind + "0:", text;
  int most = told ? std::min(40, room() - (int)head.size() - 1) : 120;
  for (int i = 0; i < (int)all.size() && i < most; i++) text += plain(all[i]);
  told = true;
  line(head + text);
}
`
const MARK_LISTS = `template <class T> unsigned mark(const std::vector<T>& x, const char* how) {
  if (!*how) return sum(text(x));
  unsigned all = 0;
  std::string row;
  for (const T& y : x) { unsigned h = mark(y, how + 1); all += h; row += std::to_string(h) + ","; }
  return sum(*how == 's' ? std::to_string(all) + "," + std::to_string(x.size()) : row);
}
`

const self = {
  id: 'cpp', name: 'C++', ext: 'cpp', runs: 'server', note: '//',
  type,
  value(t, v) {
    const { base, depth } = typeOf(t)
    // Each inner list says its type: {{"a", "b"}} alone would mean something else to C++.
    if (depth) return `${type(t, 'std::')}{${v.map((x) => self.value(inner(t), x)).join(', ')}}`
    if (base === 'ring') return `ringOf({${v.cells.join(', ')}}, ${v.back ?? -1})`
    if (isNode(t)) return `${base}Of({${v.map((x) => x ?? 'NONE').join(', ')}})`
    if (base === 'char') return `'${v === "'" || v === '\\' ? `\\${v}` : v}'`
    if (base === 'string') return `std::string(${json(v)})`
    if (base === 'double') return real(v)
    if (base === 'long') return `${v}LL`
    return v === -2147483648 ? 'INT_MIN' : String(v)
  },
  many(t, steps, v) {
    const { base } = typeOf(t), list = (x) => `page::many({${x.join(', ')}})`, all = list(steps.all), ints = `page::row<std::vector<int>>(${all})`
    if (base === 'tree') return `treeOf(page::holes(${list(steps.gone)}, ${all}))`
    if (base === 'list') return `listOf(${ints})`
    if (base === 'ring') return `ringOf(${ints}, ${v.back ?? -1})`
    return steps.wide ? `page::rows<${type(inner(t), 'std::')}>(${list(steps.wide)}, ${all})` : `page::row<${type(t, 'std::')}>(${all})`
  },
  parts: {
    many: `std::vector<long long> many(std::initializer_list<long long> steps) {
  std::vector<long long> x;
  for (auto p = steps.begin(); p != steps.end();) {
    long long n = *p++;
    if (n < 0) { while (n++) x.push_back(*p++); continue; }
    long long back = *p++, add = *p++;
    while (n--) x.push_back(x[x.size() - back] + add);
  }
  return x;
}
template <class T> T row(const std::vector<long long>& x) { return T(x.begin(), x.end()); }
template <class T> std::vector<T> rows(const std::vector<long long>& wide, const std::vector<long long>& x) {
  std::vector<T> all;
  auto at = x.begin();
  for (long long n : wide) { all.push_back(T(at, at + n)); at += n; }
  return all;
}
`,
    treeMany: `std::vector<int> holes(const std::vector<long long>& gone, const std::vector<long long>& x) {
  std::vector<int> all;
  auto at = x.begin();
  for (long long g : gone) all.push_back(g ? NONE : *at++);
  return all;
}
`,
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
    ringOf: `ListNode* ringOf(std::vector<int> values, int back) {
  std::vector<ListNode*> nodes;
  for (int v : values) { nodes.push_back(new ListNode(v)); if (nodes.size() > 1) nodes[nodes.size() - 2]->next = nodes.back(); }
  if (back >= 0) nodes.back()->next = nodes[back];
  return nodes.empty() ? nullptr : nodes[0];
}
`,
    keep: `template <class T> struct Keep { const char* name; T& x; std::string was; ~Keep() { if (text(x) != was) changed = name; } };
template <class T> Keep<T> keep(const char* name, T& x) { return {name, x, text(x)}; }
`,
    treeShow: `void show(std::ostream& out, TreeNode* x) {
  std::vector<TreeNode*> waiting{x};
  std::vector<std::string> words;
  for (std::size_t i = 0; x && i < waiting.size() && i < 400000; i++) {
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
void show(std::ostream& out, const std::string& x) { out << '"'; for (char c : x) { if (c == '"' || c == '\\\\') out << '\\\\' << c; else if ((unsigned char)c > 31) out << c; else { char odd[7]; std::snprintf(odd, 7, "\\\\u%04x", (unsigned char)c); out << odd; } } out << '"'; }
void show(std::ostream& out, char x) { show(out, std::string(1, x)); }
template <class A, class B> void show(std::ostream& out, const std::pair<A, B>& x);
template <class T> void show(std::ostream& out, const std::vector<T>& x) { out << "["; bool first = true; for (T y : x) { out << (first ? "" : ","); show(out, y); first = false; } out << "]"; }
template <class A, class B> void show(std::ostream& out, const std::pair<A, B>& x) { out << "["; show(out, x.first); out << ","; show(out, x.second); out << "]"; }
`,
  },
  build({ problem, code, inputs, wants, token = '', room = ROOM.all }) {
    const same = wants ? [] : stays(problem)
    const each = inputs.map((input, i) => {
      const keys = Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls')
      const args = given(self, problem, input), names = keys.map(([key]) => `${key}_`)
      const set = args.map((a, n) => `auto ${names[n]} = ${a};${same.includes(keys[n][0]) ? ` auto keep${n} = page::keep("${keys[n][0]}", ${names[n]});` : ''}`).join(' ')
      if (!isClass(problem)) return wants
        ? `void run${i}(std::ostream& out) { ${set} auto got = ${problem.call.name}(${names.join(', ')}); page::show(out, got); }`
        : `page::Got run${i}() { ${set} return page::got(${problem.call.name}(${names.join(', ')})); }`
      const calls = verbs(problem, input).map((v) => (isVoid(problem, v[0]) ? `it.${verbCall(self, problem, v)}; out << "null";` : `page::show(out, it.${verbCall(self, problem, v)});`))
      return `${wants ? `void run${i}(std::ostream& out) {` : `page::Got run${i}() {\n  std::ostringstream out;`}\n  ${set} ${problem.call.name} it${names.length ? `(${names.join(', ')})` : ''};\n  out << "[";\n  ${calls.join('\n  out << ",";\n  ')}\n  out << "]";\n${wants ? '' : '  return page::Got{out.str(), page::sum(out.str())};\n'}}`
    })
    const main = wants
      ? inputs.map((_, i) => `  std::cout << "Example ${i + 1}: "; run${i}(std::cout); std::cout << "  expected " << ${json(json(wants[i]))} << "\\n";`).join('\n')
      : `  page::Got (*runs[])() = {${inputs.map((_, i) => `run${i}`).join(', ')}};
  page::begin();
  for (auto run : runs) {
    auto start = std::chrono::steady_clock::now();
    try {
      page::Got got = run();
      page::answer(page::time(start), got);
    } catch (const std::bad_alloc& e) {
      page::error(page::time(start), 'm', e.what());
    } catch (const std::exception& e) {
      page::error(page::time(start), 'e', e.what());
    } catch (...) {
      page::error(page::time(start), 'e', "something was thrown that is no std::exception");
    }
  }
  page::end();`
    const extra = some(self, problem, ['treeOf', 'listOf', 'ringOf'])
    return `${wants ? '' : '#include <algorithm>\n#include <cstdio>\n#include <fcntl.h>\n#include <new>\n#include <unistd.h>\n'}#include <chrono>
#include <climits>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <utility>
#include <vector>
${some(self, problem, ['tree', 'list'])}
${wants ? '' : '#line 1 "your-code"\n'}${code}

// ── ${wants ? 'Runs the examples' : 'Added by the page'} ──
${extra ? 'const int NONE = INT_MIN;\n' : ''}${extra}namespace page {
${some(self, problem, ['treeShow', 'listShow', 'show'])}${wants ? '' : tell(token, room, inputs.length, howOf(problem))}${same.length ? self.parts.keep : ''}${each.some((e) => e.includes('page::many(')) ? some(self, problem, ['many', 'treeMany']) : ''}}
${each.join('\n')}
int main() {
${main}
}
`
  },
  starter(problem) {
    const { call } = problem, heavy = (t) => typeOf(t).depth || typeOf(t).base === 'string'
    const list = (of) => of.map(([k, t]) => `${heavy(t) ? `const ${type(t)}&` : type(t)} ${k}`).join(', ')
    if (!isClass(problem)) return `#include <bits/stdc++.h>\nusing namespace std;\n\n${type(call.gives)} ${call.name}(${list(fieldsOf(problem))}) {\n  // your code\n  return ${blank(call.gives)};\n}`
    const does = Object.entries(call.does).map(([verb, { takes = {}, gives = 'void' }]) => `  ${gives === 'void' ? 'void' : type(gives)} ${verb}(${list(Object.entries(takes))}) {${gives === 'void' ? ' ' : ` return ${blank(gives)}; `}}`)
    return `#include <bits/stdc++.h>\nusing namespace std;\n\nclass ${call.name} {\n public:\n  ${call.name}(${list(fieldsOf(problem))}) {\n    // your code\n  }\n${does.join('\n')}\n};`
  },
}
export default self
