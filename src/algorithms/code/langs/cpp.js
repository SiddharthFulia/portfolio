import { fieldsOf, given, inner, isClass, isNode, isVoid, json, real, some, typeOf, verbCall, verbs } from './shared.js'

const TYPES = { int: 'int', long: 'long long', double: 'double', bool: 'bool', string: 'string', char: 'char', tree: 'TreeNode*', list: 'ListNode*' }
const EMPTY = { int: '0', long: '0', double: '0', bool: 'false', string: '""', char: "' '", tree: 'nullptr', list: 'nullptr' }
const type = (t, std = '') => { const { base, depth } = typeOf(t); return `${std}vector<`.repeat(depth) + (base === 'string' ? std : '') + TYPES[base] + '>'.repeat(depth) }
const blank = (t) => { const { base, depth } = typeOf(t); return depth ? '{}' : EMPTY[base] }

const self = {
  id: 'cpp', name: 'C++', ext: 'cpp', runs: 'server', note: '//',
  type,
  value(t, v) {
    const { base, depth } = typeOf(t)
    // Each inner list says its type: {{"a", "b"}} alone would mean something else to C++.
    if (depth) return `${type(t, 'std::')}{${v.map((x) => self.value(inner(t), x)).join(', ')}}`
    if (isNode(t)) return `${base}Of({${v.map((x) => x ?? 'NONE').join(', ')}})`
    if (base === 'char') return `'${v === "'" || v === '\\' ? `\\${v}` : v}'`
    if (base === 'string') return `std::string(${json(v)})`
    if (base === 'double') return real(v)
    if (base === 'long') return `${v}LL`
    return v === -2147483648 ? 'INT_MIN' : String(v)
  },
  parts: {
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
  build({ problem, code, inputs, wants, token = '' }) {
    const each = inputs.map((input, i) => {
      const keys = Object.entries(problem.call.takes).filter(([, t]) => t.type !== 'calls')
      const args = given(self, problem, input), names = keys.map(([key]) => `${key}_`)
      const set = args.map((a, n) => `auto ${names[n]} = ${a};`).join(' ')
      if (!isClass(problem)) return `void run${i}(std::ostream& out) { ${set} auto got = ${problem.call.name}(${names.join(', ')}); page::show(out, got); }`
      const calls = verbs(problem, input).map((v) => (isVoid(problem, v[0]) ? `it.${verbCall(self, problem, v)}; out << "null";` : `page::show(out, it.${verbCall(self, problem, v)});`))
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
      std::cout << "\\n@@${token} " << i << " " << took << " " << out.str() << std::endl;
    } catch (const std::exception& e) {
      std::cout << "\\n@!${token} " << i << " " << e.what() << std::endl;
    }
  }`
    const extra = some(self, problem, ['treeOf', 'listOf'])
    return `#include <chrono>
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
${some(self, problem, ['treeShow', 'listShow', 'show'])}}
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
