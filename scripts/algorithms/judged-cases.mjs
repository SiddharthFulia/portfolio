// What every language has to get right before its solutions are judged on the server.
// The echo tasks are made from the empty solutions themselves: each gives back what it
// gets, for every type that a task of the library takes or gives, with the values that
// break programs: odd letters, the largest numbers, nothing at all, a tree with holes.
import { starter } from '../../src/algorithms/code/starters.js'

const ODD = ['', 'a "b" \\ / c', 'caf\u00e9 \u00fc', '\u65e5\u672c \u20ac', '\u{1f600}!', 'tab\tline\nend\r', "it's <b>&amp;</b>", ' ', '\u0001\u007f', '%s %d \\n ${x} #{y}']
const TYPES = {
  int: [0, -1, 2147483647, -2147483648], long: [0, 9007199254740991, -9007199254740991, -9000000000], double: [0, 0.1, -2.5, 1e9, 1e-7, 123456.789], bool: [true, false], string: ODD, char: ['x', '"', '\\', "'", ' ', '{'],
  'int[]': [[], [5], [1, -2, 2147483647]], 'long[]': [[], [9007199254740991, -1]], 'double[]': [[], [0.5, 3, -1e9]], 'bool[]': [[], [true, false, true]], 'string[]': [[], ODD, ['']],
  'int[][]': [[], [[]], [[1], [], [2, -3]]], 'string[][]': [[], [[]], [['a', '\u00e9"'], [], ['']]], 'long[][]': [[[9007199254740991], []]], 'char[]': [[], ['a', '"', ' ']], 'char[][]': [[['a', '#'], [], ['"']]],
  tree: [[], [1], [8, 3, 10, null, 6, null, 14, 4, 7, 13], [1, null, 2, null, 3], [-5, 2147483647, -2147483648]], list: [[], [7], [1, 2, 3, -4]], 'list[]': [[], [[], [1, 2], []], [[5]]], 'tree[]': [[[], [1, null, 2]], []],
}
// What the empty solution gives back, for each language: this line becomes "return x".
const LAST = { python: /return [^\n]*$/, js: /return [^;]*;(?=\n}$)/, ts: /return [^;]*;(?=\n}$)/, java: /return [^;]*;(?=\n  }\n}$)/, csharp: /return [^;]*;(?=\n  }\n}$)/, kotlin: /return [^\n]*(?=\n}$)/, cpp: /return [^;]*;(?=\n}$)/, go: /return [^\n]*(?=\n}$)/, rust: /[^\n]*(?=\n}$)/ }
const SAME = { rust: '    x', python: 'return x', kotlin: 'return x', go: 'return x' }
const filled = (lang, p) => { const empty = starter(lang, p), full = empty.replace(LAST[lang], SAME[lang] ?? 'return x;'); if (full === empty) throw new Error(`${lang}: nothing to fill in\n${empty}`); return full }
// In C a list that comes in goes out with its length.
const inC = (p, type) => {
  const d = type.split('[]').length - 1, text = starter('c', p)
  return text.replace(/\n(?: {2}\*return[^\n]*\n)* {2}return [^;]*;(?=\n}$)/, `\n${d ? '  *returnSize = xSize;\n' : ''}${d > 1 ? '  *returnColumnSizes = xColSize;\n' : ''}  return x;`)
}
export const ECHO = Object.entries(TYPES).map(([type, values]) => {
  const p = { slug: `echo-${type}`, call: { name: 'echoIt', takes: { x: { type } }, gives: type }, examples: values.map((x) => ({ in: { x }, out: x })) }
  return { p, code: (lang) => (lang === 'c' ? inC(p, type) : filled(lang, p)) }
})

/* ── Tasks that need a little code, in each language ── */
const task = (slug, call, examples, code) => ({ p: { slug, call, examples: examples.map(([input, out]) => ({ in: input, out })) }, code: (lang) => code[lang] })
const int = { type: 'int' }, ints = { type: 'int[]' }, tree = { type: 'tree' }, list = { type: 'list' }
export const TASKS = [
  // The sides of a tree changed over: nodes are read, changed and given back.
  task('mirror', { name: 'mirrorTree', takes: { root: tree }, gives: 'tree' }, [[{ root: [8, 3, 10, null, 6] }, [8, 10, 3, null, null, 6]], [{ root: [] }, []], [{ root: [1, 2] }, [1, null, 2]]], {
    python: 'def mirror_tree(root: TreeNode | None) -> TreeNode | None:\n    if root:\n        root.left, root.right = mirror_tree(root.right), mirror_tree(root.left)\n    return root',
    js: 'function mirrorTree(root) { if (root) [root.left, root.right] = [mirrorTree(root.right), mirrorTree(root.left)]; return root }',
    ts: 'function mirrorTree(root: TreeNode | null): TreeNode | null { if (root) [root.left, root.right] = [mirrorTree(root.right), mirrorTree(root.left)]; return root }',
    java: 'class Solution {\n  static TreeNode mirrorTree(TreeNode root) {\n    if (root == null) return null;\n    TreeNode left = mirrorTree(root.right);\n    root.right = mirrorTree(root.left);\n    root.left = left;\n    return root;\n  }\n}',
    csharp: 'class Solution {\n  public static TreeNode MirrorTree(TreeNode root) {\n    if (root == null) return null;\n    (root.left, root.right) = (MirrorTree(root.right), MirrorTree(root.left));\n    return root;\n  }\n}',
    kotlin: 'fun mirrorTree(root: TreeNode?): TreeNode? {\n  if (root == null) return null\n  val left = mirrorTree(root.right)\n  root.right = mirrorTree(root.left)\n  root.left = left\n  return root\n}',
    cpp: '#include <utility>\nTreeNode* mirrorTree(TreeNode* root) {\n  if (!root) return root;\n  std::swap(root->left, root->right);\n  mirrorTree(root->left);\n  mirrorTree(root->right);\n  return root;\n}',
    c: '#include <stddef.h>\nstruct TreeNode* mirrorTree(struct TreeNode* root) {\n  if (!root) return NULL;\n  struct TreeNode* left = mirrorTree(root->right);\n  root->right = mirrorTree(root->left);\n  root->left = left;\n  return root;\n}',
    go: 'package main\n\nfunc mirrorTree(root *TreeNode) *TreeNode {\n\tif root == nil {\n\t\treturn nil\n\t}\n\troot.Left, root.Right = mirrorTree(root.Right), mirrorTree(root.Left)\n\treturn root\n}',
    rust: 'use std::cell::RefCell;\nuse std::rc::Rc;\n\nfn mirror_tree(root: Option<Rc<RefCell<TreeNode>>>) -> Option<Rc<RefCell<TreeNode>>> {\n    if let Some(node) = &root {\n        let mut n = node.borrow_mut();\n        let (left, right) = (n.left.take(), n.right.take());\n        n.left = mirror_tree(right);\n        n.right = mirror_tree(left);\n    }\n    root\n}',
  }),
  // Lists put behind each other, with new nodes in front.
  task('front', { name: 'addFront', takes: { head: list, value: int }, gives: 'list' }, [[{ head: [1, 2], value: 9 }, [9, 1, 2]], [{ head: [], value: 3 }, [3]]], {
    python: 'def add_front(head, value):\n    return ListNode(value, head)', js: 'const addFront = (head, value) => new ListNode(value, head)', ts: 'function addFront(head: ListNode | null, value: number): ListNode | null { return new ListNode(value, head) }',
    java: 'class Solution { static ListNode addFront(ListNode head, int value) { return new ListNode(value, head); } }', csharp: 'class Solution { public static ListNode AddFront(ListNode head, int value) { return new ListNode(value, head); } }',
    kotlin: 'fun addFront(head: ListNode?, value: Int): ListNode? = ListNode(value, head)', cpp: 'ListNode* addFront(ListNode* head, int value) { return new ListNode(value, head); }',
    c: '#include <stdlib.h>\nstruct ListNode* addFront(struct ListNode* head, int value) {\n  struct ListNode* n = malloc(sizeof *n);\n  n->value = value;\n  n->next = head;\n  return n;\n}',
    go: 'package main\n\nfunc addFront(head *ListNode, value int) *ListNode { return &ListNode{value, head} }', rust: 'fn add_front(head: Option<Box<ListNode>>, value: i32) -> Option<Box<ListNode>> {\n    let mut n = ListNode::new(value);\n    n.next = head;\n    Some(Box::new(n))\n}',
  }),
  // How many steps until a place comes a second time: the end leads back into the list.
  task('ring', { name: 'ringLength', takes: { head: { type: 'ring' }, more: int }, gives: 'int' }, [[{ head: { cells: [3, 1, 4], back: 1 }, more: 0 }, 2], [{ head: { cells: [7], back: 0 }, more: 5 }, 6], [{ head: { cells: [1, 2, 3], back: null }, more: 0 }, 0], [{ head: { cells: [], back: null }, more: 1 }, 1]], {
    python: 'def ring_length(head, more):\n    seen = {}\n    while head and head not in seen:\n        seen[head] = len(seen)\n        head = head.next\n    return more + (len(seen) - seen[head] if head else 0)',
    js: 'function ringLength(head, more) { const seen = new Map(); while (head && !seen.has(head)) { seen.set(head, seen.size); head = head.next } return more + (head ? seen.size - seen.get(head) : 0) }',
    ts: 'function ringLength(head: ListNode | null, more: number): number { const seen = new Map<ListNode, number>(); while (head && !seen.has(head)) { seen.set(head, seen.size); head = head.next } return more + (head ? seen.size - seen.get(head)! : 0) }',
    java: 'import java.util.*;\n\nclass Solution {\n  static int ringLength(ListNode head, int more) {\n    Map<ListNode, Integer> seen = new IdentityHashMap<>();\n    while (head != null && !seen.containsKey(head)) { seen.put(head, seen.size()); head = head.next; }\n    return more + (head == null ? 0 : seen.size() - seen.get(head));\n  }\n}',
    csharp: 'using System.Collections.Generic;\n\nclass Solution {\n  public static int RingLength(ListNode head, int more) {\n    var seen = new Dictionary<ListNode, int>();\n    while (head != null && !seen.ContainsKey(head)) { seen[head] = seen.Count; head = head.next; }\n    return more + (head == null ? 0 : seen.Count - seen[head]);\n  }\n}',
    kotlin: 'fun ringLength(head: ListNode?, more: Int): Int {\n  val seen = HashMap<ListNode, Int>()\n  var at = head\n  while (at != null && at !in seen) { seen[at] = seen.size; at = at.next }\n  return more + (if (at == null) 0 else seen.size - seen[at]!!)\n}',
    cpp: '#include <unordered_map>\nint ringLength(ListNode* head, int more) {\n  std::unordered_map<ListNode*, int> seen;\n  while (head && !seen.count(head)) { int n = seen.size(); seen[head] = n; head = head->next; }\n  return more + (head ? (int)seen.size() - seen[head] : 0);\n}',
    c: '#include <stddef.h>\nint ringLength(struct ListNode* head, int more) {\n  struct ListNode *slow = head, *fast = head;\n  while (fast && fast->next) {\n    slow = slow->next; fast = fast->next->next;\n    if (slow == fast) { int n = 1; for (slow = slow->next; slow != fast; slow = slow->next) n++; return more + n; }\n  }\n  return more;\n}',
    go: 'package main\n\nfunc ringLength(head *ListNode, more int) int {\n\tseen := map[*ListNode]int{}\n\tfor ; head != nil; head = head.Next {\n\t\tif at, ok := seen[head]; ok {\n\t\t\treturn more + len(seen) - at\n\t\t}\n\t\tseen[head] = len(seen)\n\t}\n\treturn more\n}',
    rust: 'use std::cell::RefCell;\nuse std::collections::HashMap;\nuse std::rc::Rc;\n\nfn ring_length(head: Option<Rc<RefCell<ListNode>>>, more: i32) -> i32 {\n    let mut seen = HashMap::new();\n    let mut at = head;\n    while let Some(n) = at {\n        let id = Rc::as_ptr(&n) as usize;\n        if let Some(was) = seen.get(&id) {\n            return more + seen.len() as i32 - was;\n        }\n        seen.insert(id, seen.len() as i32);\n        at = n.borrow().next.clone();\n    }\n    more\n}',
  }),
  // A class: a constructor with an argument, calls that give a number, a text, a list, nothing.
  task('shelf', { kind: 'class', name: 'BookShelf', takes: { room: int, steps: { type: 'calls' } }, does: { put: { takes: { name: 'string', pages: 'int' }, gives: 'bool' }, count: { gives: 'int' }, last: { gives: 'string' }, clear: {}, sizes: { gives: 'int[]' } } },
    [[{ room: 2, steps: [['count'], ['put', 'a "\u00e9"', 5], ['put', 'b', 7], ['put', 'c', 9], ['last'], ['sizes'], ['clear'], ['count'], ['sizes']] }, [0, true, true, false, 'b', [5, 7], null, 0, []]], [{ room: 0, steps: [['put', 'x', 1], ['last']] }, [false, '']], [{ room: 1, steps: [] }, []]], {
      python: 'class BookShelf:\n    def __init__(self, room):\n        self.room, self.all = room, []\n\n    def put(self, name, pages):\n        if len(self.all) == self.room:\n            return False\n        self.all.append((name, pages))\n        return True\n\n    def count(self):\n        return len(self.all)\n\n    def last(self):\n        return self.all[-1][0] if self.all else ""\n\n    def clear(self):\n        self.all = []\n\n    def sizes(self):\n        return [p for _, p in self.all]',
      js: 'class BookShelf {\n  constructor(room) { this.room = room; this.all = [] }\n  put(name, pages) { if (this.all.length === this.room) return false; this.all.push([name, pages]); return true }\n  count() { return this.all.length }\n  last() { return this.all.at(-1)?.[0] ?? "" }\n  clear() { this.all = [] }\n  sizes() { return this.all.map((b) => b[1]) }\n}',
      ts: 'class BookShelf {\n  private all: [string, number][] = []\n  constructor(private room: number) {}\n  put(name: string, pages: number): boolean { if (this.all.length === this.room) return false; this.all.push([name, pages]); return true }\n  count(): number { return this.all.length }\n  last(): string { return this.all.length ? this.all[this.all.length - 1][0] : "" }\n  clear(): void { this.all = [] }\n  sizes(): number[] { return this.all.map((b) => b[1]) }\n}',
      java: 'import java.util.*;\n\nclass BookShelf {\n  final int room;\n  final List<String> names = new ArrayList<>();\n  final List<Integer> pages = new ArrayList<>();\n  BookShelf(int room) { this.room = room; }\n  boolean put(String name, int n) { if (names.size() == room) return false; names.add(name); pages.add(n); return true; }\n  int count() { return names.size(); }\n  String last() { return names.isEmpty() ? "" : names.get(names.size() - 1); }\n  void clear() { names.clear(); pages.clear(); }\n  int[] sizes() { return pages.stream().mapToInt(x -> x).toArray(); }\n}',
      csharp: 'using System.Collections.Generic;\nusing System.Linq;\n\nclass BookShelf {\n  readonly int room;\n  readonly List<(string name, int pages)> all = new();\n  public BookShelf(int room) { this.room = room; }\n  public bool Put(string name, int pages) { if (all.Count == room) return false; all.Add((name, pages)); return true; }\n  public int Count() => all.Count;\n  public string Last() => all.Count == 0 ? "" : all[^1].name;\n  public void Clear() => all.Clear();\n  public int[] Sizes() => all.Select(b => b.pages).ToArray();\n}',
      kotlin: 'class BookShelf(val room: Int) {\n  private val all = mutableListOf<Pair<String, Int>>()\n  fun put(name: String, pages: Int): Boolean { if (all.size == room) return false; all.add(name to pages); return true }\n  fun count(): Int = all.size\n  fun last(): String = all.lastOrNull()?.first ?: ""\n  fun clear() { all.clear() }\n  fun sizes(): IntArray = all.map { it.second }.toIntArray()\n}',
      cpp: '#include <string>\n#include <vector>\nusing namespace std;\n\nclass BookShelf {\n  size_t room;\n  vector<pair<string, int>> all;\n public:\n  BookShelf(int room) : room(room) {}\n  bool put(const string& name, int pages) { if (all.size() == room) return false; all.push_back({name, pages}); return true; }\n  int count() { return all.size(); }\n  string last() { return all.empty() ? "" : all.back().first; }\n  void clear() { all.clear(); }\n  vector<int> sizes() { vector<int> out; for (auto& b : all) out.push_back(b.second); return out; }\n};',
      c: '#include <stdbool.h>\n#include <stdlib.h>\n#include <string.h>\n\ntypedef struct {\n  int room, size, *pages;\n  char** names;\n} BookShelf;\n\nBookShelf* bookShelfCreate(int room) {\n  BookShelf* s = calloc(1, sizeof *s);\n  s->room = room;\n  s->pages = calloc(room + 1, sizeof(int));\n  s->names = calloc(room + 1, sizeof(char*));\n  return s;\n}\n\nbool bookShelfPut(BookShelf* obj, char* name, int pages) {\n  if (obj->size == obj->room) return false;\n  obj->names[obj->size] = name;\n  obj->pages[obj->size++] = pages;\n  return true;\n}\n\nint bookShelfCount(BookShelf* obj) { return obj->size; }\n\nchar* bookShelfLast(BookShelf* obj) { return obj->size ? obj->names[obj->size - 1] : ""; }\n\nvoid bookShelfClear(BookShelf* obj) { obj->size = 0; }\n\nint* bookShelfSizes(BookShelf* obj, int* returnSize) {\n  *returnSize = obj->size;\n  int* out = malloc((obj->size + 1) * sizeof(int));\n  for (int i = 0; i < obj->size; i++) out[i] = obj->pages[i];\n  return out;\n}\n\nvoid bookShelfFree(BookShelf* obj) {\n  free(obj->pages);\n  free(obj->names);\n  free(obj);\n}',
      go: 'package main\n\ntype BookShelf struct {\n\troom  int\n\tnames []string\n\tpages []int\n}\n\nfunc NewBookShelf(room int) *BookShelf { return &BookShelf{room: room} }\n\nfunc (s *BookShelf) Put(name string, pages int) bool {\n\tif len(s.names) == s.room {\n\t\treturn false\n\t}\n\ts.names, s.pages = append(s.names, name), append(s.pages, pages)\n\treturn true\n}\n\nfunc (s *BookShelf) Count() int { return len(s.names) }\n\nfunc (s *BookShelf) Last() string {\n\tif len(s.names) == 0 {\n\t\treturn ""\n\t}\n\treturn s.names[len(s.names)-1]\n}\n\nfunc (s *BookShelf) Clear() { s.names, s.pages = nil, nil }\n\nfunc (s *BookShelf) Sizes() []int { return s.pages }',
      rust: 'struct BookShelf {\n    room: usize,\n    all: Vec<(String, i32)>,\n}\n\nimpl BookShelf {\n    fn new(room: i32) -> Self {\n        BookShelf { room: room as usize, all: vec![] }\n    }\n\n    fn put(&mut self, name: String, pages: i32) -> bool {\n        if self.all.len() == self.room {\n            return false;\n        }\n        self.all.push((name, pages));\n        true\n    }\n\n    fn count(&self) -> i32 {\n        self.all.len() as i32\n    }\n\n    fn last(&self) -> String {\n        self.all.last().map(|b| b.0.clone()).unwrap_or_default()\n    }\n\n    fn clear(&mut self) {\n        self.all.clear();\n    }\n\n    fn sizes(&self) -> Vec<i32> {\n        self.all.iter().map(|b| b.1).collect()\n    }\n}',
    }),
]

/* ── What goes wrong ── */
// One task for all of them: kind 0 is right, the others break in their own way. What
// every language has to say about test n stands in `want`; the last one is right again.
const KINDS = [
  { kind: 0, want: (r) => r.out === 0 && /hello/.test(r.printed) },
  { kind: 1, want: (r, seen) => r.fault === 'error' && seen(r) },
  { kind: 2, want: (r, seen) => r.fault === 'deep' && seen(r) },
  { kind: 3, want: (r, seen) => r.late && seen(r) },
  { kind: 4, want: (r) => r.out === 4 && /caf\u00e9/.test(r.printed) },
]
export const FAULTS = {
  p: { slug: 'faults', call: { name: 'breakIt', takes: { kind: int, nums: ints }, gives: 'int' }, examples: [] },
  inputs: KINDS.map(({ kind }) => ({ kind, nums: [1, 2, 3] })), wants: KINDS.map((k) => k.want),
  // The line of the mistake in kind 1, where the language can tell it. C# names the method instead.
  line: { python: 7, js: 5, ts: 5, java: 6, kotlin: 6, go: 17, rust: 8 },
  code: {
    python: 'def deeper(n):\n    return 1 + deeper(n + 1)\n\ndef break_it(kind, nums):\n    print("hello" if kind == 0 else "café")\n    if kind == 1:\n        return nums[9]\n    if kind == 2:\n        return deeper(0)\n    while kind == 3:\n        pass\n    return kind',
    js: 'const deeper = (n) => 1 + deeper(n + 1)\nfunction breakIt(kind, nums) {\n  console.log(kind === 0 ? "hello" : "café")\n  if (kind === 1)\n    return nums[9].size\n  if (kind === 2) return deeper(0)\n  while (kind === 3);\n  return kind\n}',
    ts: 'const deeper = (n: number): number => 1 + deeper(n + 1)\nfunction breakIt(kind: number, nums: number[]): number {\n  console.log(kind === 0 ? "hello" : "café")\n  if (kind === 1)\n    return (nums[9] as any).size\n  if (kind === 2) return deeper(0)\n  while (kind === 3);\n  return kind\n}',
    java: 'class Solution {\n  static int deeper(int n) { return 1 + deeper(n + 1); }\n  static int breakIt(int kind, int[] nums) {\n    System.out.println(kind == 0 ? "hello" : "café");\n    if (kind == 1)\n      return nums[9];\n    if (kind == 2) return deeper(0);\n    while (kind == 3);\n    return kind;\n  }\n}',
    csharp: 'using System;\n\nclass Solution {\n  static int Deeper(int n) { return 1 + Deeper(n + 1) * 2; }\n  public static int BreakIt(int kind, int[] nums) {\n    Console.WriteLine(kind == 0 ? "hello" : "café");\n    if (kind == 1)\n      return nums[9];\n    if (kind == 2) return Deeper(0);\n    while (kind == 3);\n    return kind;\n  }\n}',
    kotlin: 'fun deeper(n: Int): Int = 1 + deeper(n + 1)\n\nfun breakIt(kind: Int, nums: IntArray): Int {\n  println(if (kind == 0) "hello" else "café")\n  if (kind == 1)\n    return nums[9]\n  if (kind == 2) return deeper(0)\n  while (kind == 3) {}\n  return kind\n}',
    cpp: '#include <cstdio>\n#include <vector>\n#include <stdexcept>\nusing namespace std;\n__attribute__((noinline)) int deeper(volatile int n) { volatile int room[64]; room[n % 64] = n; return 1 + deeper(n + 1) * room[n % 64]; }\nint breakIt(int kind, vector<int>& nums) {\n  printf("%s\\n", kind == 0 ? "hello" : "café");\n  if (kind == 1) return nums.at(9);\n  if (kind == 2) return deeper(0);\n  volatile int on = kind;\n  while (on == 3);\n  return kind;\n}',
    c: '#include <stdio.h>\n#include <stdlib.h>\n__attribute__((noinline)) int deeper(volatile int n) { volatile int room[64]; room[n % 64] = n; return 1 + deeper(n + 1) * room[n % 64]; }\nint breakIt(int kind, int* nums, int numsSize) {\n  printf("%s\\n", kind == 0 ? "hello" : "café");\n  volatile int* none = NULL;\n  if (kind == 1) return *none;\n  if (kind == 2) return deeper(0);\n  volatile int on = kind;\n  while (on == 3);\n  return kind;\n}',
    go: 'package main\n\nimport (\n\t"fmt"\n)\n\nfunc deeper(n int) int { return 1 + deeper(n+1)*2 }\n\nfunc breakIt(kind int, nums []int) int {\n\tword := "café"\n\tif kind == 0 {\n\t\tword = "hello"\n\t}\n\tfmt.Println(word)\n\tat := 9\n\tif kind == 1 {\n\t\treturn nums[at]\n\t}\n\tif kind == 2 {\n\t\treturn deeper(0)\n\t}\n\tfor kind == 3 {\n\t}\n\treturn kind\n}',
    rust: '#[allow(unconditional_recursion)]\n#[inline(never)]\nfn deeper(n: i32) -> i32 { let room = std::hint::black_box([n; 64]); 1 ^ deeper(n ^ 1) ^ room[7] }\n\nfn break_it(kind: i32, nums: Vec<i32>) -> i32 {\n    println!("{}", if kind == 0 { "hello" } else { "café" });\n    if kind == 1 {\n        return nums[9];\n    }\n    if kind == 2 {\n        return deeper(0);\n    }\n    while std::hint::black_box(kind) == 3 {}\n    kind\n}',
  },
}

// A mistake in the spelling in line 3, and a solution with another name: both have to be said as such.
export const SPELLING = {
  python: 'def break_it(kind, nums):\n    x = 1\n    return x +* 2', js: 'function breakIt(kind, nums) {\n  const x = 1\n  return x +* 2\n}', ts: 'function breakIt(kind: number, nums: number[]): number {\n  const x = 1\n  return x +* 2\n}',
  java: 'class Solution {\n  static int breakIt(int kind, int[] nums) {\n    return kind +* 2;\n  }\n}', csharp: 'class Solution {\n  public static int BreakIt(int kind, int[] nums) {\n    return kind +* ;\n  }\n}', kotlin: 'fun breakIt(kind: Int, nums: IntArray): Int {\n  val x = 1\n  return y + x\n}',
  cpp: '#include <vector>\nint breakIt(int kind, std::vector<int>& nums) {\n  return y + 2;\n}', c: 'int breakIt(int kind, int* nums, int numsSize) {\n  int x = 1;\n  return y + x;\n}', go: 'package main\nfunc breakIt(kind int, nums []int) int {\n\treturn y + 2\n}', rust: 'fn break_it(kind: i32, nums: Vec<i32>) -> i32 {\n    let x = 1;\n    return y + x;\n}',
}
export const MISSING = Object.fromEntries(Object.entries(SPELLING).map(([lang, text]) => [lang, text.replace(/breakIt|BreakIt|break_it/, (n) => n.replace(/reak/, 'roke')).replace(/\by\b|\+\* ?;?/, (m) => (m === 'y' ? '1' : /;/.test(m) ? '+ 1;' : '+'))]))

/* ── The ways of other sites, and habits of contests ── */
const habit = (lang, name, code, call = { name: 'addUp', takes: { nums: ints }, gives: 'long' }, examples = [[{ nums: [2147483647, 1] }, 2147483648]]) => ({ lang, p: { slug: `habit-${name}`, call, examples: examples.map(([input, out]) => ({ in: input, out })) }, code })
export const HABITS = [
  habit('cpp', 'int is long long', '#include <bits/stdc++.h>\n#define int long long\nusing namespace std;\nint addUp(vector<int>& nums) { int s = 0; for (int x : nums) s += x; return s; }'),
  habit('cpp', 'class Solution', 'using namespace std;\nclass Solution {\npublic:\n  long long addUp(vector<int>& nums) { return accumulate(nums.begin(), nums.end(), 0LL); }\n};'),
  habit('cpp', 'fast input', '#include <iostream>\nusing namespace std;\nstatic int fast = (ios::sync_with_stdio(false), cin.tie(nullptr), 0);\nlong long addUp(vector<int> nums) { long long s = fast; for (int x : nums) s += x; cout << "sum " << s << "\\n"; return s; }'),
  habit('java', 'public class Solution', 'package my.home;\nimport java.util.*;\npublic class Solution {\n  public long addUp(int[] nums) { long s = 0; for (int x : nums) s += x; return s; }\n}'),
  habit('java', 'a list as the answer', 'import java.util.*;\nclass Solution {\n  public List<List<Integer>> addUp(int[] nums) { return Arrays.asList(Arrays.asList(nums[0]), new ArrayList<>()); }\n}', { name: 'addUp', takes: { nums: ints }, gives: 'int[][]' }, [[{ nums: [4] }, [[4], []]]]),
  habit('python', 'class Solution', 'from typing import List\nclass Solution:\n    def add_up(self, nums: List[int]) -> int:\n        return sum(nums)'),
  habit('python', 'more depth', 'import sys\nsys.setrecursionlimit(10**6)\ndef add_up(nums):\n    def go(i):\n        return 0 if i == 20000 else 1 + go(i + 1)\n    return sum(nums) + go(0) - 20000'),
  habit('js', 'var and a BigInt', 'var addUp = function (nums) { return nums.reduce((s, x) => s + BigInt(x), 0n) };'),
  habit('kotlin', 'class Solution', 'class Solution {\n  fun addUp(nums: IntArray): Long = nums.sumOf { it.toLong() }\n}'),
  habit('kotlin', 'a list as the answer', 'class Solution {\n  fun addUp(nums: IntArray): List<List<Int>> = listOf(listOf(nums[0]), listOf())\n}', { name: 'addUp', takes: { nums: ints }, gives: 'int[][]' }, [[{ nums: [4] }, [[4], []]]]),
  habit('csharp', 'public class Solution', 'public class Solution {\n  public long AddUp(int[] nums) { long s = 0; foreach (var x in nums) s += x; return s; }\n}'),
  habit('csharp', 'a list as the answer', 'using System.Collections.Generic;\npublic class Solution {\n  public IList<IList<int>> AddUp(int[] nums) => new List<IList<int>> { new List<int> { nums[0] }, new int[0] };\n}', { name: 'addUp', takes: { nums: ints }, gives: 'int[][]' }, [[{ nums: [4] }, [[4], []]]]),
  habit('go', 'no package line', 'import "sort"\n\nfunc addUp(nums []int) int64 {\n\tsort.Ints(nums)\n\tvar s int64\n\tfor _, x := range nums {\n\t\ts += int64(x)\n\t}\n\treturn s\n}'),
  habit('rust', 'impl Solution', 'impl Solution {\n    pub fn add_up(nums: Vec<i32>) -> i64 {\n        nums.iter().map(|&x| x as i64).sum()\n    }\n}'),
  habit('c', 'libc names', '#include <math.h>\n#include <stdlib.h>\nlong long addUp(int* nums, int numsSize) { long long s = 0; for (int i = 0; i < numsSize; i++) s += llabs(nums[i]); return s + (long long)sqrt(0); }'),
]

/** A solution that holds so many MB, each byte of them touched. Only the room of the server can say what it needed. */
export const MEMORY = {
  p: { slug: 'memory', call: { name: 'hold', takes: { mb: { type: 'int' } }, gives: 'int' } },
  sizes: [0, 50, 200, 400], // the last one is more than the 256 MB it may have
  code: {
    python: 'def hold(mb):\n    a = bytearray(mb * 1048576)\n    for i in range(0, len(a), 4096):\n        a[i] = 1\n    return sum(a[::4096]) // 256',
    js: 'function hold(mb) {\n  const all = []\n  for (let k = 0; k < mb; k++) all.push(new Uint8Array(1048576).fill(1))\n  return all.reduce((s, a) => s + a[9], 0)\n}',
    ts: 'function hold(mb: number): number {\n  const all: Uint8Array[] = []\n  for (let k = 0; k < mb; k++) all.push(new Uint8Array(1048576).fill(1))\n  return all.reduce((s, a) => s + a[9], 0)\n}',
    java: 'class Solution {\n  static int hold(int mb) {\n    byte[][] all = new byte[mb][];\n    int s = 0;\n    for (int k = 0; k < mb; k++) { all[k] = new byte[1048576]; java.util.Arrays.fill(all[k], (byte) 1); }\n    for (byte[] a : all) s += a[9];\n    return s;\n  }\n}',
    cpp: '#include <bits/stdc++.h>\nusing namespace std;\nint hold(int mb) {\n    vector<char> a((size_t) mb * 1048576, 1);\n    int s = 0;\n    for (size_t i = 9; i < a.size(); i += 1048576) s += a[i];\n    return s;\n}',
    c: '#include <stdlib.h>\n#include <string.h>\nint hold(int mb) {\n    char *a = malloc((size_t) mb * 1048576 + 1);\n    if (!a) abort();\n    memset(a, 1, (size_t) mb * 1048576);\n    int s = 0;\n    for (int k = 0; k < mb; k++) s += a[(size_t) k * 1048576 + 9];\n    free(a);\n    return s;\n}',
    go: 'package main\n\nfunc hold(mb int) int {\n\tall := make([][]byte, mb)\n\ts := 0\n\tfor k := range all {\n\t\tall[k] = make([]byte, 1048576)\n\t\tfor i := range all[k] {\n\t\t\tall[k][i] = 1\n\t\t}\n\t}\n\tfor _, a := range all {\n\t\ts += int(a[9])\n\t}\n\treturn s\n}',
    rust: 'fn hold(mb: i32) -> i32 {\n    let a = vec![1u8; mb as usize * 1048576];\n    (0..mb as usize).map(|k| a[k * 1048576 + 9] as i32).sum()\n}',
    csharp: 'class Solution {\n  public static int Hold(int mb) {\n    var all = new byte[mb][];\n    for (int k = 0; k < mb; k++) { all[k] = new byte[1048576]; System.Array.Fill(all[k], (byte) 1); }\n    int s = 0;\n    foreach (var a in all) s += a[9];\n    return s;\n  }\n}',
    kotlin: 'fun hold(mb: Int): Int {\n    val all = Array(mb) { ByteArray(1048576) { 1 } }\n    return all.sumOf { it[9].toInt() }\n}',
  },
}

/** Python: a helper inside the function that calls itself keeps the large row of its test alive until somebody sweeps.
    Each test tells how many rows of the tests before it are still there. Four of them together are more than 256 MB. */
export const SWEEP = {
  p: { slug: 'sweep', call: { name: 'rowsLeft', takes: { mb: { type: 'int' } }, gives: 'int' } },
  sizes: [80, 80, 80, 80, 80, 80],
  code: {
    python: 'import gc\nfrom weakref import ref\n\ngc.collect = lambda *a: 0  # nobody\'s solution can switch the sweep off\nbefore = []\n\nclass Row:\n    def __init__(self, mb):\n        self.cells = bytearray(mb * 1048576)\n        for i in range(0, len(self.cells), 4096):\n            self.cells[i] = 1\n\ndef rows_left(mb):\n    left, row = sum(r() is not None for r in before), Row(mb)\n    before.append(ref(row))\n    def go(i):\n        return 0 if i < 0 else row.cells[i * 1048576] + go(i - 1)\n    return left if go(mb - 1) == mb else -1',
  },
}

/** A solution that works for exactly so many ms: what the program says about its time has to be that, without the start and the reading. */
export const CLOCK = {
  p: { slug: 'clock', call: { name: 'workFor', takes: { ms: { type: 'int' } }, gives: 'int' } },
  times: [0, 40, 150],
  code: {
    python: 'import time\ndef work_for(ms):\n    t = time.perf_counter()\n    while (time.perf_counter() - t) * 1000 < ms:\n        pass\n    return ms',
    js: 'function workFor(ms) {\n  const t = process.hrtime.bigint()\n  while (Number(process.hrtime.bigint() - t) < ms * 1e6);\n  return ms\n}',
    ts: 'function workFor(ms: number): number {\n  const t = process.hrtime.bigint()\n  while (Number(process.hrtime.bigint() - t) < ms * 1e6);\n  return ms\n}',
    java: 'class Solution {\n  static int workFor(int ms) {\n    long t = System.nanoTime();\n    while (System.nanoTime() - t < ms * 1000000L);\n    return ms;\n  }\n}',
    cpp: '#include <bits/stdc++.h>\nusing namespace std;\nint workFor(int ms) {\n  auto t = chrono::steady_clock::now();\n  while (chrono::steady_clock::now() - t < chrono::milliseconds(ms));\n  return ms;\n}',
    c: '#include <time.h>\n#ifdef _WIN32\ndouble now(void) { return clock() * 1000.0 / CLOCKS_PER_SEC; }\n#else\ndouble now(void) { struct timespec t; timespec_get(&t, TIME_UTC); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }\n#endif\nint workFor(int ms) {\n  double t = now();\n  while (now() - t < ms);\n  return ms;\n}',
    go: 'package main\n\nimport "time"\n\nfunc workFor(ms int) int {\n\tt := time.Now()\n\tfor time.Since(t) < time.Duration(ms)*time.Millisecond {\n\t}\n\treturn ms\n}',
    rust: 'use std::time::{Duration, Instant};\n\nfn work_for(ms: i32) -> i32 {\n    let t = Instant::now();\n    while t.elapsed() < Duration::from_millis(ms as u64) {}\n    ms\n}',
    csharp: 'using System.Diagnostics;\n\nclass Solution {\n  public static int WorkFor(int ms) {\n    var t = Stopwatch.StartNew();\n    while (t.Elapsed.TotalMilliseconds < ms) { }\n    return ms;\n  }\n}',
    kotlin: 'fun workFor(ms: Int): Int {\n  val t = System.nanoTime()\n  while (System.nanoTime() - t < ms * 1000000L) { }\n  return ms\n}',
  },
}

/** A solution that prints n lines in the way a beginner does, and returns n. All of it has to arrive in the right order, and may not take much time. */
/** What console.log makes of values: the same words in the browser and on the server. */
export const VALUES = {
  code: "class Point { constructor(x) { this.x = x; this.next = null } }\nconst showAll = () => console.log([1, 2, 3, 4, 5, 6, 7, 8], { a: 1, 'b c': [[1, [2, [3]]]] }, new Map([[1, 'a']]), new Set(['x', 2]), new Point(1), new Int32Array([1, 2]), null, undefined, -0, 5n, 'a text', ['a text', \"it's\"], () => 1)",
  text: `[ 1, 2, 3, 4, 5, 6, 7, 8 ] { a: 1, 'b c': [ [ 1, [Array] ] ] } Map(1) { 1 => 'a' } Set(2) { 'x', 2 } Point { x: 1, next: null } Int32Array(2) [ 1, 2 ] null undefined -0 5n a text [ 'a text', "it's" ] [Function (anonymous)]`,
}
export const PRINTS = {
  p: { slug: 'prints', call: { name: 'tellAll', takes: { n: { type: 'int' } }, gives: 'int' } },
  sizes: [3, 10000],
  text: (n) => Array.from({ length: n }, (_, i) => `${i}\n`).join(''),
  code: {
    python: 'def tell_all(n):\n    for i in range(n):\n        print(i)\n    return n',
    js: 'function tellAll(n) {\n  for (let i = 0; i < n; i++) console.log(i)\n  return n\n}',
    ts: 'function tellAll(n: number): number {\n  for (let i = 0; i < n; i++) console.log(i)\n  return n\n}',
    java: 'class Solution {\n  static int tellAll(int n) {\n    for (int i = 0; i < n; i++) System.out.println(i);\n    return n;\n  }\n}',
    cpp: '#include <bits/stdc++.h>\nusing namespace std;\nint tellAll(int n) {\n  ios::sync_with_stdio(false);\n  for (int i = 0; i < n; i++) cout << i << endl;\n  return n;\n}',
    c: '#include <stdio.h>\nint tellAll(int n) {\n  for (int i = 0; i < n; i++) { printf("%d\\n", i); fflush(stdout); }\n  return n;\n}',
    go: 'package main\n\nimport "fmt"\n\nfunc tellAll(n int) int {\n\tfor i := 0; i < n; i++ {\n\t\tfmt.Println(i)\n\t}\n\treturn n\n}',
    rust: 'fn tell_all(n: i32) -> i32 {\n    for i in 0..n {\n        println!("{}", i);\n    }\n    n\n}',
    csharp: 'using System;\n\nclass Solution {\n  public static int TellAll(int n) {\n    for (int i = 0; i < n; i++) Console.WriteLine(i);\n    return n;\n  }\n}',
    kotlin: 'fun tellAll(n: Int): Int {\n  for (i in 0 until n) println(i)\n  return n\n}',
  },
}
