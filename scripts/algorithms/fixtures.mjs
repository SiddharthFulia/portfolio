// Small tasks made up to test the program builder: every type, a class, node types.
import { markOf } from '../../src/algorithms/code/room.js'

// `spoils` gives the right answers too, but changes an input that has to stay as it was.
const one = (slug, call, examples, code, spoils) => ({ slug, title: slug, call, examples, approaches: [{ id: 'only', code }], spoils })

// A task that gives back what it gets, for each type an answer can have.
const ECHO = [
  ['bool', 'boolean', 'bool', [true, false]], ['double', 'double', 'double', [0.1, 1e9, -2.5]], ['long', 'long', 'long long', [9007199254740991, -9000000000]], ['char', 'char', 'char', ['x', '"']],
  ['bool[]', 'boolean[]', 'vector<bool>', [[true, false], []]], ['double[]', 'double[]', 'vector<double>', [[0.5, 3], []]], ['long[]', 'long[]', 'vector<long long>', [[9000000000], []]],
  ['string[]', 'String[]', 'vector<string>', [['a "b"', '', 'c, d'], []]], ['string[][]', 'String[][]', 'vector<vector<string>>', [[['a'], []], []]], ['int[][]', 'int[][]', 'vector<vector<int>>', [[[1], [], [2, 3]], []]],
].map(([type, java, cpp, values]) => one(`fixture-echo-${type}`, { name: 'echo', takes: { x: { type } }, gives: type }, values.map((x) => ({ in: { x }, out: x })), {
  python: 'def echo(x):\n    return x', js: 'const echo = (x) => x', java: `class Solution {\n  static ${java} echo(${java} x) {\n    return x;\n  }\n}`, cpp: `#include <string>\n#include <vector>\nusing namespace std;\n${cpp} echo(${cpp} x) { return x; }`,
}))

export const FIXTURES = [
  ...ECHO,
  one('fixture-types', { name: 'mixAll', takes: { a: { type: 'string' }, b: { type: 'bool' }, c: { type: 'double' }, d: { type: 'long' }, e: { type: 'char' }, f: { type: 'string[]' }, g: { type: 'int[][]' }, h: { type: 'string[][]' }, i: { type: 'double[]' } }, gives: 'string' },
    [{ in: { a: 'say "hi" \\', b: true, c: 2, d: 9000000000, e: 'x', f: ['a', 'b'], g: [[1, 2], []], h: [['a', 'b'], ['c', 'd']], i: [0.5, 2] }, out: 'say "hi" \\x|2|2|2|2' }],
    {
      python: 'def mix_all(a, b, c, d, e, f, g, h, i):\n    return a + e + "|" + str(len(f)) + "|" + str(len(g)) + "|" + str(len(h[1])) + "|" + str(len(i)) if b and d > 5e9 and c == 2.0 else "no"',
      js: 'const mixAll = (a, b, c, d, e, f, g, h, i) => (b && d > 5e9 && c === 2 ? a + e + "|" + [f.length, g.length, h[1].length, i.length].join("|") : "no")',
      java: 'class Solution {\n  static String mixAll(String a, boolean b, double c, long d, char e, String[] f, int[][] g, String[][] h, double[] i) {\n    return b && d > 5e9 && c == 2 ? a + e + "|" + f.length + "|" + g.length + "|" + h[1].length + "|" + i.length : "no";\n  }\n}',
      cpp: '#include <string>\n#include <vector>\nusing namespace std;\nstring mixAll(string a, bool b, double c, long long d, char e, vector<string>& f, vector<vector<int>>& g, vector<vector<string>>& h, vector<double>& i) {\n  return b && d > 5000000000LL && c == 2 ? a + e + "|" + to_string(f.size()) + "|" + to_string(g.size()) + "|" + to_string(h[1].size()) + "|" + to_string(i.size()) : "no";\n}',
    }),
  one('fixture-tree', { name: 'mirror', takes: { root: { type: 'tree' } }, gives: 'tree' },
    [{ in: { root: [8, 3, 10, null, 6] }, out: [8, 10, 3, null, null, 6] }, { in: { root: [] }, out: [] }, { in: { root: [1, 2] }, out: [1, null, 2] }],
    {
      python: 'def mirror(root):\n    if root:\n        root.left, root.right = mirror(root.right), mirror(root.left)\n    return root',
      js: 'function mirror(root) { if (root) [root.left, root.right] = [mirror(root.right), mirror(root.left)]; return root }',
      java: 'class Solution {\n  static TreeNode mirror(TreeNode root) {\n    if (root == null) return null;\n    TreeNode left = mirror(root.right);\n    root.right = mirror(root.left);\n    root.left = left;\n    return root;\n  }\n}',
      cpp: '#include <utility>\nusing namespace std;\nTreeNode* mirror(TreeNode* root) {\n  if (!root) return root;\n  swap(root->left, root->right);\n  mirror(root->left);\n  mirror(root->right);\n  return root;\n}',
    }),
  one('fixture-ring', { name: 'lengthOf', takes: { head: { type: 'ring' }, more: { type: 'int' } }, gives: 'int' },
    [{ in: { head: { cells: [3, 1, 4], back: 1 }, more: 0 }, out: 2 }, { in: { head: { cells: [7], back: 0 }, more: 5 }, out: 6 }, { in: { head: { cells: [1, 2, 3], back: null }, more: 0 }, out: 0 }, { in: { head: { cells: [], back: null }, more: 1 }, out: 1 }],
    {
      python: 'def length_of(head: ListNode | None, more):\n    seen, at = {}, head\n    while at and at not in seen:\n        seen[at] = len(seen)\n        at = at.next\n    return more + (len(seen) - seen[at] if at else 0)',
      js: 'function lengthOf(head, more) { const seen = new Map(); let at = head; while (at && !seen.has(at)) { seen.set(at, seen.size); at = at.next } return more + (at ? seen.size - seen.get(at) : 0) }',
      java: 'import java.util.*;\n\nclass Solution {\n  static int lengthOf(ListNode head, int more) {\n    Map<ListNode, Integer> seen = new HashMap<>();\n    while (head != null && !seen.containsKey(head)) { seen.put(head, seen.size()); head = head.next; }\n    return more + (head == null ? 0 : seen.size() - seen.get(head));\n  }\n}',
      cpp: '#include <unordered_map>\nusing namespace std;\nint lengthOf(ListNode* head, int more) {\n  unordered_map<ListNode*, int> seen;\n  while (head && !seen.count(head)) { int n = seen.size(); seen[head] = n; head = head->next; }\n  return more + (head ? (int)seen.size() - seen[head] : 0);\n}',
    }),
  one('fixture-stays', { name: 'topOf', takes: { root: { type: 'tree', stays: true }, nums: { type: 'int[]', stays: true }, extra: { type: 'int' }, tail: { type: 'ring', stays: true } }, gives: 'int' },
    [{ in: { root: [8, 3, 10], nums: [5, 2, 9], extra: 1, tail: { cells: [4, 6], back: 0 } }, out: 28 }, { in: { root: [1, null, 2], nums: [1, 3, 2], extra: 0, tail: { cells: [2], back: null } }, out: 6 }],
    {
      python: 'def top_of(root, nums, extra, tail):\n    return sorted(nums)[-1] + root.value + extra + (tail.next.value if tail.next else tail.value) + (4 if tail.next else 0)',
      js: 'const topOf = (root, nums, extra, tail) => [...nums].sort((a, b) => b - a)[0] + root.value + extra + (tail.next ?? tail).value + (tail.next ? 4 : 0)',
      java: 'class Solution {\n  static int topOf(TreeNode root, int[] nums, int extra, ListNode tail) {\n    int top = nums[0];\n    for (int x : nums) top = Math.max(top, x);\n    return top + root.value + extra + (tail.next == null ? tail.value : tail.next.value + 4);\n  }\n}',
      cpp: '#include <algorithm>\n#include <vector>\nusing namespace std;\nint topOf(TreeNode* root, vector<int>& nums, int extra, ListNode* tail) {\n  return *max_element(nums.begin(), nums.end()) + root->value + extra + (tail->next ? tail->next->value + 4 : tail->value);\n}',
    }, {
      python: 'def top_of(root, nums, extra, tail):\n    out = max(nums) + root.value + extra + (tail.next.value + 4 if tail.next else tail.value)\n    root.left = root\n    return out',
      js: 'const topOf = (root, nums, extra, tail) => { nums.sort((a, b) => b - a); return nums[0] + root.value + extra + (tail.next ?? tail).value + (tail.next ? 4 : 0) }',
      java: 'class Solution {\n  static int topOf(TreeNode root, int[] nums, int extra, ListNode tail) {\n    java.util.Arrays.sort(nums);\n    return nums[nums.length - 1] + root.value + extra + (tail.next == null ? tail.value : tail.next.value + 4);\n  }\n}',
      cpp: '#include <algorithm>\n#include <vector>\nusing namespace std;\nint topOf(TreeNode* root, vector<int>& nums, int extra, ListNode* tail) {\n  int out = *max_element(nums.begin(), nums.end()) + root->value + extra + (tail->next ? tail->next->value + 4 : tail->value);\n  tail->next = nullptr;\n  nums.push_back(1);\n  return out;\n}',
    }),
  one('fixture-list', { name: 'joinAll', takes: { lists: { type: 'list[]' }, tail: { type: 'list' } }, gives: 'list' },
    [{ in: { lists: [[1, 2], [], [3]], tail: [9] }, out: [1, 2, 3, 9] }, { in: { lists: [], tail: [] }, out: [] }],
    {
      python: 'def join_all(lists, tail):\n    for head in reversed(lists):\n        values = []\n        while head:\n            values.append(head.value)\n            head = head.next\n        for v in reversed(values):\n            tail = ListNode(v, tail)\n    return tail',
      js: 'function joinAll(lists, tail) { for (const head of lists.reverse()) { const v = []; for (let n = head; n; n = n.next) v.push(n.value); for (const x of v.reverse()) tail = new ListNode(x, tail) } return tail }',
      java: 'class Solution {\n  static ListNode joinAll(ListNode[] lists, ListNode tail) {\n    for (int i = lists.length - 1; i >= 0; i--) {\n      ListNode end = lists[i];\n      if (end == null) continue;\n      while (end.next != null) end = end.next;\n      end.next = tail;\n      tail = lists[i];\n    }\n    return tail;\n  }\n}',
      cpp: '#include <vector>\nusing namespace std;\nListNode* joinAll(vector<ListNode*>& lists, ListNode* tail) {\n  for (int i = (int)lists.size() - 1; i >= 0; i--) {\n    ListNode* end = lists[i];\n    if (!end) continue;\n    while (end->next) end = end->next;\n    end->next = tail;\n    tail = lists[i];\n  }\n  return tail;\n}',
    }),
]

// As loud and as faulty as a solution can be, with as many tests as a visitor can have.
// What its program prints still has to stay below the limit of the compiler service.
const WORD = 'loud "\u00e9"\n', FAULT = 'x'.repeat(400)
const shout = (n) => (n % 3 === 1 ? null : n % 3 ? 'ok' : WORD.repeat(30 + n))
export const LOUD = {
  slug: 'loud', title: 'loud', call: { name: 'shout', takes: { n: { type: 'int' } }, gives: 'string' }, inputs: Array.from({ length: 38 }, (_, n) => ({ n })),
  approaches: [{ id: 'only', code: {
    java: `class Solution {\n  static String shout(int n) {\n    System.out.println("hello " + n);\n    System.err.print("=000fake");\n    if (n % 6 == 4) return shout(n) + shout(n);\n    if (n % 3 == 1) throw new IllegalStateException("${FAULT}");\n    for (int i = 0; i < 200; i++) System.out.print("0123456789");\n    return n % 3 == 2 ? "ok" : "loud \\"\\u00e9\\"\\n".repeat(30 + n);\n  }\n}`,
    cpp: `#include <cstdio>\n#include <iostream>\n#include <stdexcept>\n#include <string>\nusing namespace std;\nstring shout(int n) {\n  printf("hello %d\\n", n);\n  cerr << "=000fake";\n  if (n % 3 == 1) throw runtime_error("${FAULT}");\n  for (int i = 0; i < 20000; i++) printf("0123456789"), fflush(stdout);\n  for (int i = 0; i < 200; i++) cout << "0123456789" << endl;\n  string all;\n  for (int i = 0; i < 30 + n; i++) all += "loud \\"\u00e9\\"\\n";\n  return n % 3 == 2 ? "ok" : all;\n}`,
  } }],
  fault(got) {
    const { read, printed } = got, first = got.findIndex((r) => r.kind)
    if (printed > 1000) return `prints ${printed} letters`
    for (const [n, r] of got.entries()) {
      if (r.late) return `test ${n + 1} has no answer`
      if (n % 3 === 1 ? !/^[de]$/.test(r.kind) : r.mark ? r.mark !== markOf(LOUD, shout(n)) : r.out !== shout(n)) return `test ${n + 1} gives ${JSON.stringify(r).slice(0, 200)}`
    }
    if (!got[first].error.includes('x'.repeat(60))) return `the first error is cut: ${got[first].error}`
    if (!read.printed.includes('hello 0') || !read.lost || read.printed.length > 200) return `of the prints this is left: ${JSON.stringify(read.printed)}, ${read.lost} letters lost`
    return ''
  },
}

// A sum that no longer fits into an int. Only a long input shows it, and that has to find
// its place in the 20 KB of the compiler service: `narrow` must not be accepted there.
const sums = (total, one) => ({
  java: `class Solution {\n  static long[] sums(int[] a, int[][] b, String c) {\n    ${total} x = 0, y = 0, z = 0;\n    for (int v : a) x += v;\n    for (int[] r : b) for (int v : r) y += v;\n    for (char v : c.toCharArray()) z += v == 'a' ? 1 : 0;\n    return new long[]{x, y, z};\n  }\n}`,
  cpp: `#include <string>\n#include <vector>\nusing namespace std;\nvector<long long> sums(vector<int>& a, vector<vector<int>>& b, string c) {\n  ${one} x = 0, y = 0, z = 0;\n  for (int v : a) x += v;\n  for (auto& r : b) for (int v : r) y += v;\n  for (char v : c) z += v == 'a';\n  return {(long long)x, (long long)y, (long long)z};\n}`,
})
export const WIDE = {
  slug: 'fixture-wide', title: 'fixture-wide', call: { name: 'sums', takes: { a: { type: 'int[]' }, b: { type: 'int[][]' }, c: { type: 'string' } }, gives: 'long[]' },
  examples: [{ in: { a: [1, 2], b: [[3], [4, 5]], c: 'aba' }, out: [3, 12, 2] }],
  large: [2000, 100000],
  random: (r, n = 5) => ({ a: r.ints(n, 0, 1e6), b: r.list(3, () => r.ints(2, 0, 9)), c: r.word(5) }),
  worst: (n) => ({ a: Array(n).fill(1000000), b: Array.from({ length: n / 2 }, (_, i) => [100000, i % 7]), c: 'ab'.repeat(n / 2) }),
  approaches: [{ id: 'only', code: { js: "function sums(a, b, c) { const add = (x) => x.reduce((s, v) => s + v, 0); return [add(a), add(b.flat()), [...c].filter((v) => v === 'a').length] }", ...sums('long', 'long long') } }],
  narrow: sums('int', 'unsigned'),
}
