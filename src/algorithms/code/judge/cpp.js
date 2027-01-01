// C++ from C++11 on. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeOf, uses } from '../forms.js'
import { AT_ONCE, callsOf, inSolution, stays } from './shared.js'

// One header first and alone: then the server can have it compiled before, which saves most of the time.
// What is needed of the system is named here one by one: its headers would take names like link and pause away.
const HEAD = `#include <bits/stdc++.h>
extern "C" int page_dup(int) __asm__("dup");
extern "C" long long page_write(int, const void*, std::size_t) __asm__("write");
#ifndef _WIN32
extern "C" int page_limit(int, unsigned long long*) __asm__("getrlimit");
#endif
`
// Our part is only translated quickly, the solution with all that the compiler can do.
const PAGE = (tree, list) => `#pragma GCC push_options
#pragma GCC optimize("O1")
namespace page_ {
${tree ? 'void read(TreeNode*& x);\nvoid show(std::string& out, TreeNode* x);\n' : ''}${list ? 'void read(ListNode*& x);\nvoid show(std::string& out, ListNode* x);\n' : ''}typedef std::chrono::steady_clock Clock;
std::FILE* in = nullptr;
std::string line, token;
const char* at = nullptr;
int real = 1;
bool runs = false;
long long spent = 0;
Clock::time_point from, since;
long long between(Clock::time_point a, Clock::time_point b) { return std::chrono::duration_cast<std::chrono::nanoseconds>(b - a).count(); }
void go() { runs = true; from = Clock::now(); }
void rest() { Clock::time_point now = Clock::now(); if (runs) spent += between(from, now); runs = false; }
bool next() {
  static char some[65536];
  line.clear();
  while (std::fgets(some, sizeof some, in)) { line += some; if (line[line.size() - 1] == '\\n') break; }
  since = Clock::now();
  spent = 0;
  at = line.c_str() + 1;
  return line.size() > 1;
}
void pour(int to, const char* s, std::size_t n) { while (n > 0) { long long k = (long)page_write(to, s, n); if (k <= 0) break; s += k; n -= k; } }
void put(const char* s, std::size_t n) { pour(real, s, n); }
// What the solution prints. Each way out of the program costs time, and endl asks for one with every line.
// The first lines of a test go out at once, later ones together.
struct Paper : std::streambuf {
  int to, lines;
  std::size_t n;
  std::atomic_flag busy = ATOMIC_FLAG_INIT;
  char held[4096];
  explicit Paper(int to) : to(to), lines(0), n(0) {}
  void out() { std::size_t k = n; n = 0; pour(to, held, k); }
  void line() { if (lines < ${AT_ONCE}) { lines++; out(); } }
  void keep(const char* s, std::size_t k) {
    while (busy.test_and_set(std::memory_order_acquire)) {}
    bool ends = k && s[k - 1] == '\\n';
    while (k > 0) { if (n == sizeof held) out(); std::size_t part = std::min(k, sizeof held - n); std::memcpy(held + n, s, part); n += part; s += part; k -= part; }
    if (ends) line();
    busy.clear(std::memory_order_release);
  }
  int overflow(int c) { if (c != EOF) { char one = (char)c; keep(&one, 1); } return 0; }
  std::streamsize xsputn(const char* s, std::streamsize k) { keep(s, k); return k; }
  int sync() { while (busy.test_and_set(std::memory_order_acquire)) {} if (n) line(); busy.clear(std::memory_order_release); return 0; }
};
Paper* papers[2] = {nullptr, nullptr}; // never given back: the last words come after everything else has ended
void all_out() { for (Paper* p : papers) if (p) { p->out(); p->lines = 0; } }
void say(const std::string& text) {
  long long whole = between(since, Clock::now());
  std::cout.flush(); std::cerr.flush(); std::fflush(stdout);
  all_out();
  std::string all = "\\n@" + token + " " + std::to_string(spent / 1000) + " " + std::to_string(whole / 1000) + " " + text + "\\n";
  put(all.data(), all.size());
}

// Reading: the types are known, so this is all the JSON there is.
bool more() { if (*at == ',') at++; if (*at == ']') { at++; return false; } return true; }
void open() { at++; }
void read(int& x) { char* end; x = (int)std::strtoll(at, &end, 10); at = end; }
void read(long long& x) { char* end; x = std::strtoll(at, &end, 10); at = end; }
void read(double& x) { char* end; x = std::strtod(at, &end); at = end; }
void read(bool& x) { x = *at == 't'; at += x ? 4 : 5; }
unsigned four() { unsigned n = 0; for (int i = 0; i < 4; i++) { char c = *at++; n = n * 16 + (c <= '9' ? c - '0' : (c | 32) - 'a' + 10); } return n; }
void letter(std::string& s, unsigned c) {
  if (c < 128) s += (char)c;
  else if (c < 2048) { s += (char)(192 | c >> 6); s += (char)(128 | (c & 63)); }
  else if (c < 65536) { s += (char)(224 | c >> 12); s += (char)(128 | (c >> 6 & 63)); s += (char)(128 | (c & 63)); }
  else { s += (char)(240 | c >> 18); s += (char)(128 | (c >> 12 & 63)); s += (char)(128 | (c >> 6 & 63)); s += (char)(128 | (c & 63)); }
}
void read(std::string& x) {
  x.clear();
  for (at++; *at != '"';) {
    if (*at != '\\\\') { x += *at++; continue; }
    char c = at[1];
    at += 2;
    if (c == 'u') { unsigned n = four(); if (n >= 0xd800 && n < 0xdc00 && *at == '\\\\') { at += 2; n = 0x10000 + ((n & 1023) << 10) + (four() & 1023); } letter(x, n); }
    else x += c == 'n' ? '\\n' : c == 't' ? '\\t' : c == 'r' ? '\\r' : c == 'b' ? '\\b' : c == 'f' ? '\\f' : c;
  }
  at++;
}
void read(char& x) { std::string s; read(s); x = s.empty() ? ' ' : s[0]; }
template <class T> void read(std::vector<T>& x) { x.clear(); for (open(); more();) { T y = T(); read(y); x.push_back(std::move(y)); } }

// Writing
void show(std::string& out, bool x) { out += x ? "true" : "false"; }
void show(std::string& out, int x) { out += std::to_string(x); }
void show(std::string& out, long x) { out += std::to_string(x); }
void show(std::string& out, long long x) { out += std::to_string(x); }
void show(std::string& out, unsigned x) { out += std::to_string(x); }
void show(std::string& out, unsigned long x) { out += std::to_string(x); }
void show(std::string& out, unsigned long long x) { out += std::to_string(x); }
void show(std::string& out, double x) { char some[40]; if (x - x != 0) out += "null"; else { std::snprintf(some, sizeof some, "%.15g", x); out += some; } }
void show(std::string& out, const std::string& x) {
  out += '"';
  for (char c : x) { if (c == '"' || c == '\\\\') { out += '\\\\'; out += c; } else if ((unsigned char)c > 31) out += c; else { char odd[8]; std::snprintf(odd, sizeof odd, "\\\\u%04x", (unsigned)(unsigned char)c); out += odd; } }
  out += '"';
}
void show(std::string& out, char x) { show(out, std::string(1, x)); }
template <class A, class B> void show(std::string& out, const std::pair<A, B>& x);
template <class T> void show(std::string& out, const std::vector<T>& x) { out += '['; bool first = true; for (T y : x) { if (!first) out += ','; first = false; show(out, y); } out += ']'; }
template <class A, class B> void show(std::string& out, const std::pair<A, B>& x) { out += '['; show(out, x.first); out += ','; show(out, x.second); out += ']'; }
`
const START = `template <class T> std::string text(const T& x) { std::string out; show(out, x); return out; }
void fault(const char* kind, const char* words) { rest(); std::string s; show(s, std::string(words).substr(0, 600)); say(std::string("!") + kind + " 0 " + s); }
#ifndef _WIN32
const char* top = nullptr;
unsigned long long room = 0;
const char* digits(unsigned long long n) { static char d[24]; char* p = d + 23; *p = 0; do *--p = '0' + n % 10; while (n /= 10); return p; }
// Only what is allowed in here: no memory is taken and nothing is flushed.
void fell(int sig, siginfo_t* info, void*) {
  const char* where = (const char*)info->si_addr;
  bool deep = sig == SIGSEGV && where < top && (unsigned long long)(top - where) < room + (1 << 20);
  const char* why = deep ? "deep 0 \\"\\"" : sig == SIGFPE ? "error 0 \\"It divided by zero.\\"" : sig == SIGILL || sig == SIGTRAP ? "error 0 \\"It divided by zero, or came to a place that no run may reach.\\"" : sig == SIGABRT ? "error 0 \\"The program was ended by its own library: an error that nobody caught, or memory that was given back twice.\\"" : "error 0 \\"It used memory that is not its own: a place outside a list, or a pointer that leads nowhere.\\"";
  rest();
  all_out();
  put("\\n@", 2); put(token.data(), token.size()); put(" ", 1);
  const char* n = digits(spent / 1000); put(n, std::strlen(n)); put(" ", 1); put(n, std::strlen(n)); put(" !", 2);
  put(why, std::strlen(why)); put("\\n", 1);
  std::_Exit(70);
}
void listen() {
  static char stack[65536];
  stack_t own = stack_t();
  own.ss_sp = stack; own.ss_size = sizeof stack;
  sigaltstack(&own, nullptr);
  struct sigaction act = {};
  act.sa_sigaction = fell; act.sa_flags = SA_SIGINFO | SA_ONSTACK | SA_RESETHAND;
  for (int sig : {SIGSEGV, SIGBUS, SIGFPE, SIGABRT, SIGILL, SIGTRAP}) sigaction(sig, &act, nullptr);
  unsigned long long most[2] = {0, 0};
  page_limit(3, most); // 3: the stack
  room = most[0] > 1ull << 33 ? 1ull << 33 : most[0];
  char here; top = &here + 4096;
}
const char* const NOTHING = "/dev/null";
#else
void listen() {}
const char* const NOTHING = "NUL";
#endif
void begin() {
  std::cout.flush(); std::fflush(stdout);
  for (int i = 0; i < 2; i++) papers[i] = new Paper(page_dup(i + 1));
  std::ios::sync_with_stdio(false); // it works once only, so a solution that says it too changes nothing
  std::cout.rdbuf(papers[0]); std::cerr.rdbuf(papers[1]); std::clog.rdbuf(papers[1]);
  std::cerr << std::nounitbuf;
  std::atexit(all_out);
#ifdef __GLIBC__
  // printf writes on the same paper, so that both keep their order.
  cookie_io_functions_t how = {nullptr, [](void* to, const char* s, std::size_t k) -> ssize_t { ((Paper*)to)->keep(s, k); return k; }, nullptr, nullptr};
  if (std::FILE* f = ::fopencookie(papers[0], "w", how)) { std::setvbuf(f, nullptr, _IONBF, 0); stdout = f; }
  if (std::FILE* f = ::fopencookie(papers[1], "w", how)) { std::setvbuf(f, nullptr, _IONBF, 0); stderr = f; }
#else
  std::setvbuf(stdout, nullptr, _IOLBF, 1 << 16);
#endif
  in = ::fdopen(page_dup(0), "r");
  real = page_dup(1);
  if (!std::freopen(NOTHING, "r", stdin)) std::fclose(stdin);
  next();
  token = line.substr(0, line.find_last_not_of("\\r\\n") + 1);
  listen();
  std::string all = "\\n@" + token + " ready\\n";
  put(all.data(), all.size());
}
}
`
const TREE = `void read(TreeNode*& x) {
  std::vector<TreeNode*> all;
  x = nullptr;
  open();
  for (std::size_t i = 0; more(); i++) {
    if (*at == 'n') { at += 4; continue; }
    int v; read(v);
    TreeNode* n = new TreeNode(v);
    if (i == 0) x = n; else if (i % 2) all[(i - 1) / 2]->left = n; else all[(i - 1) / 2]->right = n;
    all.push_back(n);
  }
}
void show(std::string& out, TreeNode* x) {
  std::vector<TreeNode*> all(1, x);
  std::size_t real = 0;
  for (std::size_t i = 0; i < all.size() && i < 400000; i++) if (all[i]) { real = i + 1; TreeNode *l = all[i]->left, *r = all[i]->right; all.push_back(l); all.push_back(r); }
  out += '[';
  for (std::size_t i = 0; i < real; i++) { if (i) out += ','; if (all[i]) out += std::to_string(all[i]->value); else out += "null"; }
  out += ']';
}
`
const LIST = `ListNode* chain(int back, const std::vector<int>& values) {
  std::vector<ListNode*> all;
  for (int v : values) { all.push_back(new ListNode(v)); if (all.size() > 1) all[all.size() - 2]->next = all.back(); }
  if (back >= 0) all.back()->next = all[back];
  return all.empty() ? nullptr : all[0];
}
void read(ListNode*& x) { std::vector<int> v; read(v); x = chain(-1, v); }
void ring(ListNode*& x) { std::vector<int> v; int back = -1; open(); more(); read(v); more(); if (*at == 'n') at += 4; else read(back); more(); x = chain(back, v); }
void show(std::string& out, ListNode* x) { out += '['; for (int i = 0; x && i < 250000; i++, x = x->next) { if (i) out += ','; out += std::to_string(x->value); } out += ']'; }
`

const type = (t) => { const { base, depth } = typeOf(t); return `${'std::vector<'.repeat(depth)}${base === 'string' ? 'std::' : ''}${FORMS.cpp.type(base)}${'>'.repeat(depth)}` }
const NEW = { int: ' = 0', long: ' = 0', double: ' = 0', bool: ' = false', char: " = ' '", tree: ' = nullptr', list: ' = nullptr', ring: ' = nullptr' }
const take = (k, t) => { const { base, depth } = typeOf(t); return `page_::more(); ${type(t)} ${k}${depth ? '' : NEW[base] ?? ''}; page_::${base === 'ring' ? 'ring' : 'read'}(${k});` }

export default function cpp({ problem, code }) {
  const { call } = problem, same = stays(problem), fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t, k]), names = fields.map(([k]) => k).join(', ')
  const tree = uses(problem, 'tree'), list = uses(problem, 'list') || uses(problem, 'ring')
  const reads = fields.map(([k, t]) => `  ${take(k, t)}`).join('\n')
  const body = isClass(problem)
    ? `${reads}
  std::string out = "[", verb;
  page_::more(); page_::open();
  page_::go();
  ${call.name} it${names && `(${names})`};
  page_::rest();
  while (page_::more()) {
    page_::open(); page_::more(); page_::read(verb);
    if (out.size() > 1) out += ',';
${callsOf(doesOf(problem), (verb, takes, gives) => {
    const list = takes.map(([k, t]) => [`${k}_`, t])
    return [`if (verb == "${verb}") {`, ...list.map(([k, t]) => `  ${take(k, t)}`), `  page_::go(); ${gives === 'void' ? '' : 'auto got = '}it.${verb}(${list.map(([k]) => k).join(', ')}); page_::rest(); ${gives === 'void' ? 'out += "null"' : 'page_::show(out, got)'};`, '}']
  }, '    ', ' else ')}
    page_::more();
  }
  page_::say("=" + out + "]");`
    : `${reads}
${same.map((k, i) => `  std::string was${i} = page_::text(${k}_);\n`).join('')}  page_::go();
  auto got = ${inSolution(code, /\b(?:class|struct)\s+Solution\b/) ? 'Solution().' : ''}${call.name}(${names});
  page_::rest();
${same.map((k, i) => `  if (page_::text(${k}_) != was${i}) { page_::say("~${k}"); return; }\n`).join('')}  page_::say("=" + page_::text(got));`
  return `${HEAD}${nodesOf('cpp', problem)}${PAGE(tree, list)}${tree ? TREE : ''}${list ? LIST : ''}${START}#pragma GCC pop_options
#line 1 "your-code"
${code}

// ── Added by the page ──
#pragma GCC optimize("O1")
static void page_test() {
${body}
}
signed main() {
  page_::begin();
  while (page_::next()) {
    try { page_test(); }
    catch (const std::bad_alloc&) { page_::fault("memory", ""); }
    catch (const std::exception& e) { page_::fault("error", e.what()); }
    catch (...) { page_::fault("error", "Something was thrown that is no std::exception."); }
  }
}
`
}
