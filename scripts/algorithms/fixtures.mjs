// Small tasks made up to test the program builder: every type, a class, node types.
const one = (slug, call, examples, code) => ({ slug, title: slug, call, examples, approaches: [{ id: 'only', code }] })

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
  one('fixture-list', { name: 'joinAll', takes: { lists: { type: 'list[]' }, tail: { type: 'list' } }, gives: 'list' },
    [{ in: { lists: [[1, 2], [], [3]], tail: [9] }, out: [1, 2, 3, 9] }, { in: { lists: [], tail: [] }, out: [] }],
    {
      python: 'def join_all(lists, tail):\n    for head in reversed(lists):\n        values = []\n        while head:\n            values.append(head.value)\n            head = head.next\n        for v in reversed(values):\n            tail = ListNode(v, tail)\n    return tail',
      js: 'function joinAll(lists, tail) { for (const head of lists.reverse()) { const v = []; for (let n = head; n; n = n.next) v.push(n.value); for (const x of v.reverse()) tail = new ListNode(x, tail) } return tail }',
      java: 'class Solution {\n  static ListNode joinAll(ListNode[] lists, ListNode tail) {\n    for (int i = lists.length - 1; i >= 0; i--) {\n      ListNode end = lists[i];\n      if (end == null) continue;\n      while (end.next != null) end = end.next;\n      end.next = tail;\n      tail = lists[i];\n    }\n    return tail;\n  }\n}',
      cpp: '#include <vector>\nusing namespace std;\nListNode* joinAll(vector<ListNode*>& lists, ListNode* tail) {\n  for (int i = (int)lists.size() - 1; i >= 0; i--) {\n    ListNode* end = lists[i];\n    if (!end) continue;\n    while (end->next) end = end->next;\n    end->next = tail;\n    tail = lists[i];\n  }\n  return tail;\n}',
    }),
]
