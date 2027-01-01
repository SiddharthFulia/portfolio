// C from C11 on. See code/judged.js for what goes in and out.
import { FORMS, doesOf, fieldsOf, isClass, nodesOf, typeOf, uses } from '../forms.js'
import { given, small } from '../starters.js'
import { AT_ONCE, callsOf, stays } from './shared.js'

// What is needed of the system is named here one by one, and each of our names begins with
// page_: a header would take names like link, pause or time away from the visitor.
const PAGE = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>
extern int page_dup(int) __asm__("dup");
extern long page_write(int, const void*, size_t) __asm__("write");
extern FILE* page_fdopen(int, const char*) __asm__("fdopen");
static FILE* page_in;
static char *page_line, *page_at, page_token[64];
static size_t page_room = 65536;
static int page_real = 1, page_runs;
static long long page_spent, page_from, page_since;
#ifdef _WIN32
extern int page_count(long long*) __asm__("QueryPerformanceCounter");
extern int page_each(long long*) __asm__("QueryPerformanceFrequency");
static long long page_now(void) { long long n, each; page_count(&n); page_each(&each); return n / each * 1000000000 + n % each * 1000000000 / each; }
#else
extern int page_clock(int, long*) __asm__("clock_gettime");
static long long page_now(void) { long t[2]; page_clock(1, t); return t[0] * 1000000000LL + t[1]; }
#endif
static void page_go(void) { page_runs = 1; page_from = page_now(); }
static void page_rest(void) { long long now = page_now(); if (page_runs) page_spent += now - page_from; page_runs = 0; }
static int page_next(void) {
  size_t n = 0;
  if (!page_line) page_line = malloc(page_room);
  page_line[0] = 0;
  while (fgets(page_line + n, page_room - n, page_in)) {
    n += strlen(page_line + n);
    if (n && page_line[n - 1] == '\\n') break;
    if (page_room - n < 2) page_line = realloc(page_line, page_room *= 2);
  }
  page_since = page_now(); page_spent = 0; page_at = page_line + 1;
  return n > 1;
}
static void page_pour(int to, const char* s, size_t n) { while (n > 0) { long k = page_write(to, s, n); if ((int)k <= 0) break; s += (int)k; n -= (int)k; } }
static void page_put(const char* s, size_t n) { page_pour(page_real, s, n); }

// What the solution prints. Each way out of the program costs time, and a printf with a new line asks for one.
// The first lines of a test go out at once, later ones together.
struct page_paper { int to, lines; size_t n; char held[4096]; };
static struct page_paper page_papers[2];
static void page_give(struct page_paper* p) { size_t k = p->n; p->n = 0; page_pour(p->to, p->held, k); }
static void page_all(void) { for (int i = 0; i < 2; i++) { page_give(&page_papers[i]); page_papers[i].lines = 0; } }
#ifdef __GLIBC__
struct page_ways { long (*read)(void*, char*, size_t); long (*write)(void*, const char*, size_t); int (*seek)(void*, long*, int); int (*close)(void*); };
extern FILE* page_cookie(void*, const char*, struct page_ways) __asm__("fopencookie");
static long page_keep(void* to, const char* s, size_t k) {
  struct page_paper* p = to;
  size_t all = k;
  int ends = k && s[k - 1] == '\\n';
  while (k > 0) { if (p->n == sizeof p->held) page_give(p); size_t part = sizeof p->held - p->n; if (part > k) part = k; memcpy(p->held + p->n, s, part); p->n += part; s += part; k -= part; }
  if (ends && p->lines < ${AT_ONCE}) { p->lines++; page_give(p); }
  return (long)all;
}
#endif

// A text that grows
static char* page_out;
static size_t page_n, page_most;
static void page_add(const char* s, size_t n) {
  if (page_n + n + 1 > page_most) page_out = realloc(page_out, page_most = 2 * (page_n + n) + 256);
  memcpy(page_out + page_n, s, n); page_n += n; page_out[page_n] = 0;
}
static void page_word(const char* s) { page_add(s, strlen(s)); }
static void page_say(void) {
  long long whole = page_now() - page_since;
  char head[128];
  fflush(stdout); fflush(stderr); page_all();
  page_put(head, snprintf(head, sizeof head, "\\n@%s %lld %lld ", page_token, page_spent / 1000, whole / 1000));
  page_add("\\n", 1); page_put(page_out, page_n); page_n = 0;
}

// Reading
static int page_more(void) { if (*page_at == ',') page_at++; if (*page_at == ']') { page_at++; return 0; } return 1; }
static long long page_whole(void) { return strtoll(page_at, &page_at, 10); }
static double page_point(void) { return strtod(page_at, &page_at); }
static _Bool page_bool(void) { _Bool x = *page_at == 't'; page_at += x ? 4 : 5; return x; }
static unsigned page_four(void) { unsigned n = 0; for (int i = 0; i < 4; i++) { char c = *page_at++; n = n * 16 + (c <= '9' ? c - '0' : (c | 32) - 'a' + 10); } return n; }
static char* page_text(void) {
  char *end = ++page_at, *all, *to;
  while (*end != '"') end += *end == '\\\\' ? 2 : 1;
  to = all = malloc(end - page_at + 1);
  while (*page_at != '"') {
    if (*page_at != '\\\\') { *to++ = *page_at++; continue; }
    char c = page_at[1];
    page_at += 2;
    if (c != 'u') { *to++ = c == 'n' ? '\\n' : c == 't' ? '\\t' : c == 'r' ? '\\r' : c == 'b' ? '\\b' : c == 'f' ? '\\f' : c; continue; }
    unsigned n = page_four();
    if (n >= 0xd800 && n < 0xdc00 && *page_at == '\\\\') { page_at += 2; n = 0x10000 + ((n & 1023) << 10) + (page_four() & 1023); }
    if (n < 128) *to++ = n;
    else if (n < 2048) { *to++ = 192 | n >> 6; *to++ = 128 | (n & 63); }
    else if (n < 65536) { *to++ = 224 | n >> 12; *to++ = 128 | (n >> 6 & 63); *to++ = 128 | (n & 63); }
    else { *to++ = 240 | n >> 18; *to++ = 128 | (n >> 12 & 63); *to++ = 128 | (n >> 6 & 63); *to++ = 128 | (n & 63); }
  }
  page_at++; *to = 0;
  return all;
}
static char page_char(void) { char* s = page_text(); return *s ? *s : ' '; }

// Writing
static void page_showInt(int x) { char s[16]; page_add(s, snprintf(s, sizeof s, "%d", x)); }
static void page_showLong(long long x) { char s[32]; page_add(s, snprintf(s, sizeof s, "%lld", x)); }
static void page_showPoint(double x) { char s[40]; if (x - x != 0) page_word("null"); else page_add(s, snprintf(s, sizeof s, "%.15g", x)); }
static void page_showBool(_Bool x) { page_word(x ? "true" : "false"); }
static void page_showText(const char* x) {
  if (!x) { page_word("null"); return; }
  page_add("\\"", 1);
  for (; *x; x++) { if (*x == '"' || *x == '\\\\') { page_add("\\\\", 1); page_add(x, 1); } else if ((unsigned char)*x > 31) page_add(x, 1); else { char s[8]; page_add(s, snprintf(s, sizeof s, "\\\\u%04x", (unsigned char)*x)); } }
  page_add("\\"", 1);
}
static void page_showChar(char x) { char s[2] = {x, 0}; page_showText(s); }
// A list and a list of lists of any type. Their length stands beside them.
#define PAGE_LIST(NAME, TYPE, READ, SHOW) \\
  static TYPE* page_list##NAME(int* size) { int n = 0, room = 8; TYPE* all = malloc(room * sizeof *all); page_at++; while (page_more()) { if (n == room) all = realloc(all, (room *= 2) * sizeof *all); all[n++] = READ; } *size = n; return all; } \\
  static void page_showList##NAME(TYPE* x, int size) { page_add("[", 1); for (int i = 0; i < size; i++) { if (i) page_add(",", 1); SHOW(x[i]); } page_add("]", 1); }
#define PAGE_GRID(NAME, TYPE) \\
  static TYPE** page_grid##NAME(int* size, int** sizes) { int n = 0, room = 8; TYPE** all = malloc(room * sizeof *all); *sizes = malloc(room * sizeof(int)); page_at++; while (page_more()) { if (n == room) { room *= 2; all = realloc(all, room * sizeof *all); *sizes = realloc(*sizes, room * sizeof(int)); } all[n] = page_list##NAME(*sizes + n); n++; } *size = n; return all; } \\
  static void page_showGrid##NAME(TYPE** x, int size, int* sizes) { page_add("[", 1); for (int i = 0; i < size; i++) { if (i) page_add(",", 1); page_showList##NAME(x[i], sizes ? sizes[i] : 0); } page_add("]", 1); }
`
const START = `#ifndef _WIN32
// On the system of the server these are the same for every processor with 64 bits.
struct page_stack { void* at; int flags; size_t size; };
struct page_act { void (*act)(int, char*, void*); unsigned long mask[16]; int flags; void (*back)(void); };
extern int page_sigstack(const struct page_stack*, struct page_stack*) __asm__("sigaltstack");
extern int page_sigact(int, const struct page_act*, struct page_act*) __asm__("sigaction");
extern int page_limit(int, unsigned long*) __asm__("getrlimit");
extern void page_exit(int) __asm__("_exit");
static char* page_top;
static unsigned long page_deep;
// Only what is allowed in here: no memory is taken and nothing is flushed.
static void page_fell(int sig, char* info, void* more) {
  char *where = *(char**)(info + 16), digits[24], *p = digits + 23;
  int deep = sig == 11 && where < page_top && (unsigned long)(page_top - where) < page_deep + (1 << 20);
  const char* why = deep ? "deep 0 \\"\\"" : sig == 8 ? "error 0 \\"It divided by zero.\\"" : sig == 4 || sig == 5 ? "error 0 \\"It divided by zero, or came to a place that no run may reach.\\"" : sig == 6 ? "error 0 \\"The program was ended by its own library: memory that was given back twice, or a check that failed.\\"" : "error 0 \\"It used memory that is not its own: a place outside a list, or a pointer that leads nowhere.\\"";
  page_rest(); page_all();
  long long n = page_spent / 1000;
  *p = 0; do *--p = '0' + n % 10; while (n /= 10);
  page_put("\\n@", 2); page_put(page_token, strlen(page_token)); page_put(" ", 1);
  page_put(p, strlen(p)); page_put(" ", 1); page_put(p, strlen(p)); page_put(" !", 2); page_put(why, strlen(why)); page_put("\\n", 1);
  page_exit(70);
}
static void page_listen(void) {
  static char room[65536];
  struct page_stack own = {room, 0, sizeof room};
  struct page_act act = {page_fell, {0}, 0x08000004 | (int)0x80000000, 0}; // on that stack, with the place, once
  unsigned long most[2] = {0, 0};
  char here;
  page_sigstack(&own, 0);
  const int all[] = {11, 7, 8, 6, 4, 5};
  for (int i = 0; i < 6; i++) page_sigact(all[i], &act, 0);
  page_limit(3, most); // 3: the stack
  page_deep = most[0] > 1ul << 33 ? 1ul << 33 : most[0];
  page_top = &here + 4096;
}
#define PAGE_NOTHING "/dev/null"
#else
static void page_listen(void) {}
#define PAGE_NOTHING "NUL"
#endif
static void page_begin(void) {
  page_in = page_fdopen(page_dup(0), "r");
  page_real = page_dup(1);
  if (!freopen(PAGE_NOTHING, "r", stdin)) fclose(stdin);
  for (int i = 0; i < 2; i++) page_papers[i].to = page_dup(i + 1);
  atexit(page_all);
#ifdef __GLIBC__
  struct page_ways how = {0, page_keep, 0, 0};
  FILE *out = page_cookie(&page_papers[0], "w", how), *err = page_cookie(&page_papers[1], "w", how);
  if (out) { setvbuf(out, NULL, _IONBF, 0); stdout = out; }
  if (err) { setvbuf(err, NULL, _IONBF, 0); stderr = err; }
#else
  setvbuf(stdout, NULL, _IOLBF, 1 << 16);
#endif
  page_next();
  page_line[strcspn(page_line, "\\r\\n")] = 0;
  strncpy(page_token, page_line, sizeof page_token - 1);
  page_listen();
  page_put("\\n@", 2); page_put(page_token, strlen(page_token)); page_put(" ready\\n", 7);
}
`
const TREE = `static struct TreeNode* page_tree(void) {
  int n = 0, room = 64;
  struct TreeNode **all = malloc(room * sizeof *all), *root = NULL;
  page_at++;
  for (int i = 0; page_more(); i++) {
    if (*page_at == 'n') { page_at += 4; continue; }
    struct TreeNode* x = malloc(sizeof *x);
    x->value = (int)page_whole(); x->left = x->right = NULL;
    if (!i) root = x; else if (i % 2) all[(i - 1) / 2]->left = x; else all[(i - 1) / 2]->right = x;
    if (n == room) all = realloc(all, (room *= 2) * sizeof *all);
    all[n++] = x;
  }
  free(all);
  return root;
}
static void page_showTree(struct TreeNode* x) {
  int n = 1, room = 64, real = 0;
  struct TreeNode** all = malloc(room * sizeof *all);
  all[0] = x;
  for (int i = 0; i < n && i < 400000; i++) if (all[i]) { real = i + 1; if (n + 2 > room) all = realloc(all, (room *= 2) * sizeof *all); struct TreeNode* at = all[i]; all[n++] = at->left; all[n++] = at->right; }
  page_add("[", 1);
  for (int i = 0; i < real; i++) { if (i) page_add(",", 1); if (all[i]) page_showInt(all[i]->value); else page_word("null"); }
  page_add("]", 1);
  free(all);
}
PAGE_LIST(Tree, struct TreeNode*, page_tree(), page_showTree)
`
const LIST = `static struct ListNode* page_ring(int ring) {
  struct ListNode *head = NULL, *last = NULL, *x;
  if (ring) { page_at++; page_more(); }
  page_at++;
  while (page_more()) { x = malloc(sizeof *x); x->value = (int)page_whole(); x->next = NULL; if (last) last->next = x; else head = x; last = x; }
  if (ring) { page_more(); if (*page_at == 'n') page_at += 4; else { int back = (int)page_whole(); for (x = head; back--; ) x = x->next; last->next = x; } page_more(); }
  return head;
}
static struct ListNode* page_chain(void) { return page_ring(0); }
static void page_showChain(struct ListNode* x) { page_add("[", 1); for (int i = 0; x && i < 250000; i++, x = x->next) { if (i) page_add(",", 1); page_showInt(x->value); } page_add("]", 1); }
PAGE_LIST(Chain, struct ListNode*, page_chain(), page_showChain)
`
// name of the parts of a type, how one of it is read, how it is shown
const KIND = { int: ['Int', '(int)page_whole()', 'page_showInt'], long: ['Long', 'page_whole()', 'page_showLong'], double: ['Point', 'page_point()', 'page_showPoint'], bool: ['Bool', 'page_bool()', 'page_showBool'], string: ['Text', 'page_text()', 'page_showText'], char: ['Char', 'page_char()', 'page_showChar'], tree: ['Tree', 'page_tree()', 'page_showTree'], list: ['Chain', 'page_chain()', 'page_showChain'], ring: ['Chain', 'page_ring(1)', 'page_showChain'] }
const type = FORMS.c.type
const take = (k, t) => {
  const { base, depth } = typeOf(t), [name, read] = KIND[base]
  if (!depth) return `page_more(); ${type(t)} ${k} = ${read};`
  return depth === 1 ? `page_more(); int ${k}Size; ${type(t)} ${k} = page_list${name}(&${k}Size);` : `page_more(); int ${k}Size, *${k}ColSize; ${type(t)} ${k} = page_grid${name}(&${k}Size, &${k}ColSize);`
}
const pass = ([k, t]) => [k, `${k}Size`, `${k}ColSize`].slice(0, typeOf(t).depth + 1).join(', ')
const show = (t, k, n, ns) => { const { base, depth } = typeOf(t), name = KIND[base][0]; return depth === 2 ? `page_showGrid${name}(${k}, ${n}, ${ns});` : depth ? `page_showList${name}(${k}, ${n});` : `${KIND[base][2]}(${k});` }
const back = (t) => (t === 'void' ? [] : ['&page_size', '&page_sizes'].slice(0, given(t).length))

export default function build({ problem, code }) {
  const { call } = problem, tree = uses(problem, 'tree'), list = uses(problem, 'list') || uses(problem, 'ring'), fields = fieldsOf(problem).map(([k, t]) => [`${k}_`, t, k]), own = small(call.name), same = stays(problem)
  const types = [...fields.map(([, t]) => t), call.gives, ...doesOf(problem).flatMap(([, takes, gives]) => [...takes.map(([, t]) => t), gives])].filter((t) => t && t !== 'void').map(typeOf)
  const lists = ['int', 'long', 'double', 'bool', 'string', 'char'].filter((b) => types.some((t) => t.base === b && t.depth)).map((b) => `PAGE_LIST(${KIND[b][0]}, ${type(b)}, ${KIND[b][1]}, ${KIND[b][2]})\n`).join('')
  const grids = [...new Set(types.filter((t) => t.depth > 1).map((t) => t.base))].map((b) => `PAGE_GRID(${KIND[b][0]}, ${type(b)})\n`).join('')
  const reads = fields.map(([k, t]) => `  ${take(k, t)}`).join('\n'), sizes = '  int page_size = 0, *page_sizes = NULL;\n'
  const body = isClass(problem)
    ? `${sizes}${reads}
  page_word("="); page_add("[", 1);
  page_more(); page_at++;
  page_go();
  ${call.name}* page_it = ${own}Create(${fields.map(pass).join(', ')});
  page_rest();
  while (page_more()) {
    page_at++; page_more();
    char* page_verb = page_text();
    if (page_n > 2) page_add(",", 1);
    page_size = 0; page_sizes = NULL;
${callsOf(doesOf(problem), (verb, takes, gives) => {
    const args = takes.map(([k, t]) => [`${k}_`, t]), run = `${own}${verb[0].toUpperCase()}${verb.slice(1)}(${['page_it', ...args.map(pass), ...back(gives)].join(', ')})`
    return [`if (!strcmp(page_verb, "${verb}")) {`, ...args.map(([k, t]) => `  ${take(k, t)}`), gives === 'void' ? `  page_go(); ${run}; page_rest(); page_word("null");` : `  page_go(); ${type(gives)} page_got = ${run}; page_rest(); ${show(gives, 'page_got', 'page_size', 'page_sizes')}`, '}']
  }, '    ', ' else ')}
    page_more();
  }
  page_add("]", 1);
  page_say();`
    : `${sizes}${reads}
${same.map((k, i) => { const [name, t] = fields.find((f) => f[2] === k); return `  ${show(t, name, `${name}Size`, `${name}ColSize`)} page_add("", 1); char* page_was${i} = page_out; page_out = NULL; page_n = page_most = 0;\n` }).join('')}  page_go();
  ${type(call.gives)} page_got = ${call.name}(${[...fields.map(pass), ...back(call.gives)].join(', ')});
  page_rest();
${same.map((k, i) => { const [name, t] = fields.find((f) => f[2] === k); return `  ${show(t, name, `${name}Size`, `${name}ColSize`)} page_add("", 1); if (strcmp(page_was${i}, page_out)) { page_n = 0; page_word("~${k}"); page_say(); return; } page_n = 0;\n` }).join('')}  page_word("=");
  ${show(call.gives, 'page_got', 'page_size', 'page_sizes')}
  page_say();`
  return `${nodesOf('c', problem)}#line 1 "your-code"
${code}

// ── Added by the page ──
#pragma GCC optimize("O1")
${PAGE}${tree ? TREE : ''}${list ? LIST : ''}${lists}${grids}${START}static void page_test(void) {
${body}
}
int main(void) {
  page_begin();
  while (page_next()) page_test();
  return 0;
}
`
}
