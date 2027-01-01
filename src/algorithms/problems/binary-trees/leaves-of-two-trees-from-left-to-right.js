// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const levels = (cells) => { const kids = kidsOf(cells); let level = [0], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// The places of the leaves from left to right.
function leavesOf(cells) {
  const kids = kidsOf(cells), out = []
  const walk = (i) => { const below = kids[i].filter((k) => k !== null); if (!below.length) out.push(i); below.forEach(walk) }
  walk(0)
  return out
}
// A tree [value, left, right] as the usual list, level by level.
function listed(tree) {
  const cells = [tree[0]]
  let row = [tree]
  while (row.length) {
    row = row.flatMap(([, left, right]) => [left, right])
    cells.push(...row.map((t) => (t ? t[0] : null)))
    row = row.filter((t) => t)
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// Rods over a row of figures: cut somewhere, and hang a rod over both parts. `spare` more rods carry only one thing.
function over(r, row, most, spare = 0) {
  const build = (from, to) => {
    let tree = [row[from], null, null]
    if (to - from > 1) { const cut = r.int(from + 1, to - 1); tree = [r.int(0, most), build(from, cut), build(cut, to)] }
    if (spare > 0 && r.chance(0.4)) { spare--; tree = r.chance(0.5) ? [r.int(0, most), tree, null] : [r.int(0, most), null, tree] }
    return tree
  }
  let whole = build(0, row.length)
  while (spare-- > 0) whole = [r.int(0, most), whole, null]
  return listed(whole)
}
// One rod below the other, each with a figure on its free side.
function comb(row, side) {
  const order = side ? row : [...row].reverse()
  let tree = [order.at(-1), null, null]
  for (const v of order.slice(0, -1).reverse()) tree = side ? [1, [v, null, null], tree] : [1, tree, [v, null, null]]
  return listed(tree)
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 12001,
  title: 'Leaves of two trees from left to right',
  also: ['leaf-similar trees', 'leaf value sequence', 'compare the fringe of two trees', 'same fringe'],
  level: 'easy',
  parts: { 'binary-trees': 'compare-and-mirror' },
  tags: ['tree', 'depth-first search', 'recursion', 'stack'],
  topics: ['trees', 'stacks'],
  about: 'Read only the leaves of two binary trees from left to right and say whether both trees show the same row.',

  task: [
    'A mobile hangs from the ceiling. At each of its rods hang one or two things, on the left and on the right: another rod, or a figure. So it is a binary tree with rods as inner nodes, and the figures are the leaves. Rods and figures have numbers.',
    'You get the top of two mobiles, `first` and `second`. Look at each of them from the front and read the numbers of its figures from left to right, however deep they hang. Return true if both show the same row of figures, otherwise false. How the rods are arranged and what numbers they have makes no difference.',
    'In the samples a mobile is listed from the top down, each level from left to right, and `null` means that nothing hangs on this side.',
  ],
  call: {
    name: 'sameRow',
    takes: {
      first: { type: 'tree', label: 'First mobile, level by level', min: 0, max: 1000, least: 1, upTo: 10000, most: 9 },
      second: { type: 'tree', label: 'Second mobile, level by level', min: 0, max: 1000, least: 1, upTo: 10000, most: 9 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { first: [13, 4, 6, null, 10, 2, 11, 7, 3, 15], second: [8, 7, 5, null, null, 9, 11, 3, 15] }, out: true, why: 'Both show the figures 7, 3, 15, 11. In the first one the 11 hangs highest, in the second one the 7 does, but from left to right the row is the same.' },
    { in: { first: [5, 2, 8, 4, 7], second: [6, 4, 3, null, null, 8, 7] }, out: false, why: 'The same three figures, but 4, 7, 8 is another row than 4, 8, 7.' },
    { in: { first: [4, 1, 7], second: [4, 1] }, out: false, why: 'The first row is 1, 7. The second one stops after the 1.' },
  ],
  limits: [
    { is: '1 to 10,000 rods and figures in each mobile', so: 'One walk through each of them is enough, 20,000 steps in all.' },
    { is: 'At most 500 levels', so: 'A recursion goes at most 500 calls deep. Python allows 1,000.', met: ({ first, second }) => levels(first) === 500 && levels(second) === 500 },
    { is: 'Numbers from 0 to 1,000', so: 'The same number can occur several times, also on a rod and on a figure.' },
  ],
  hints: [
    'How do you see that a node is a figure and not a rod? And which walk through a tree finishes everything on the left before it goes to the right?',
    'Write the numbers of the figures down while you walk. What is left to compare when you have done that for both mobiles?',
    'Two rows are the same when they are equally long and agree at every place. If you want to save the rows, read one figure from each mobile in turn.',
  ],
  asks: {
    views: { first: { type: 'tree', label: 'first' }, second: { type: 'tree', label: 'second' }, rows: { type: 'grid', label: 'figures from left to right' } },
    *steps({ first, second }) {
      const [a, b] = [leavesOf(first), leavesOf(second)], row = (cells, at) => at.map((i) => cells[i])
      const draw = (say, one, two, rows) => ({ say, first: { cells: first, tone: one }, second: { cells: second, tone: two }, rows: { left: ['first', 'second'], ...rows } })
      yield draw('Two mobiles. Rods carry something, figures are the ends where nothing hangs any more.', { now: a }, { now: b }, { rows: [['', '', '', ''], ['', '', '', '']] })
      yield draw('From left to right the first one shows 7, 3, 15, 11. The 11 hangs higher than the others, and still comes last.', { good: a }, {}, { rows: [row(first, a), ['', '', '', '']], tone: { good: a.map((_, c) => [0, c]) } })
      yield draw('Rod 2 carries only the 15. It is no figure, so its number is not read.', { good: a, bad: [5] }, {}, { rows: [row(first, a), ['', '', '', '']] })
      yield draw('The second one shows 7, 3, 15, 11 too, although its rods are arranged in another way.', { good: a }, { good: b }, { rows: [row(first, a), row(second, b)], tone: { good: b.map((_, c) => [1, c]) } })
      yield draw('Both rows agree at every place, so the answer is true.', { good: a }, { good: b }, { rows: [row(first, a), row(second, b)], tone: { good: a.flatMap((_, c) => [[0, c], [1, c]]) } })
    },
  },
  hidden: [
    { name: 'Two single figures', in: { first: [3], second: [3] }, breaks: 'Code that begins to look for figures below the top. Here the top is a figure itself, and both show the row 3.' },
    { name: 'A rod with one thing', in: { first: [5, null, 7], second: [7] }, breaks: 'Taking every node for a figure that lacks a child. Rod 5 carries the 7 on its right, so the only figure is the 7.', catches: ['Takes a rod with one thing for a figure'] },
    { name: 'The same figures in another order', in: { first: [1, 2, 9, 6, 3], second: [1, 2, 9, 3, 6] }, breaks: 'Comparing which figures there are, sorted or as a set. Both have 3, 6 and 9, but the rows are 6, 3, 9 and 3, 6, 9.', catches: ['Compares the figures without their order'] },
    { name: 'The first row goes on', in: { first: [8, 2, 1, null, null, 3, 4], second: [8, 2, 3] }, breaks: 'Comparing only as far as the second row reaches. It is 2, 3, and the first one has a 4 behind that.', catches: ['Stops at the end of the shorter row'] },
    { name: 'The second row goes on', in: { first: [6, 6], second: [6, null, 6, 6, 6] }, breaks: 'Comparing only as far as the first row reaches. The second mobile shows one figure 6 more.', catches: ['Stops at the end of the shorter row'] },
    { name: 'Hung at different depths', in: { first: [1, 2, 5, 3, 4], second: [1, 3, 2, null, null, 4, 5] }, breaks: 'Reading the figures floor by floor. That gives 5, 3, 4 and 3, 4, 5, while from left to right both rows are 3, 4, 5.', catches: ['Reads the figures level by level'] },
    { name: 'The same from the top down', in: { first: [1, 2, 5, 3, 4], second: [1, 5, 2, null, null, 3, 4] }, breaks: 'Reading the figures floor by floor. Both times that gives 5, 3, 4, but from left to right the first row is 3, 4, 5.', catches: ['Reads the figures level by level'] },
    { name: 'A figure with the number 0', in: { first: [1, 0, 2], second: [1, 2] }, breaks: 'Asking for the number where the node is meant. A 0 counts as nothing in some languages, and the figure gets lost.' },
    { name: 'No comma in between', in: { first: [5, 1, 23], second: [5, 12, 3] }, breaks: 'Joining the numbers into one text. 1 and 23 then look like 12 and 3, both times 123.', catches: ['Joins the numbers without a comma'] },
    { name: 'Two figures or one', in: { first: [4, 1, 1], second: [11] }, breaks: 'Joining the numbers into one text. Two figures with a 1 are not the same as one with an 11.', catches: ['Joins the numbers without a comma'] },
    { name: 'Smallest and largest number', in: { first: [1000, 0, 1000], second: [0, 0, 1000] }, breaks: 'Comparing the rods as well. The tops 1000 and 0 differ, but both rows are 0, 1000.' },
    { name: '500 levels each', size: 500, make: (r, n) => { const row = r.ints(n, 0, 1000); return { first: comb(row, 0), second: comb(row, 1) } }, want: () => true, breaks: 'Reading floor by floor: in the first mobile the last figure hangs highest, in the second one the first figure does.', catches: ['Reads the figures level by level'] },
    { name: 'Largest size, other rods', size: 10000, make: (r, n) => { const row = r.ints(n / 2 | 0, 0, 1000); return { first: over(r, row, 1000, n - 2 * row.length + 1), second: over(r, row, 1000, n - 2 * row.length + 1) } }, want: () => true, breaks: 'Any comparison that looks at the rods. 5,000 figures agree, and hardly two rods hang in the same place.', catches: ['Reads the figures level by level'] },
    { name: 'Largest size, two figures swapped', size: 10000, make: (r, n) => { const row = r.ints(n / 2 | 0, 1, 900), other = [...row]; row.push(1, 11); other.push(11, 1); return { first: over(r, row.slice(2), 1000, n - 2 * (row.length - 2) + 1), second: over(r, other.slice(2), 1000, n - 2 * (row.length - 2) + 1) } }, want: () => false, breaks: 'Comparing sums, sets or sorted rows. Only the last two of 5,000 figures have changed places, a 1 and an 11.', catches: ['Compares the figures without their order', 'Joins the numbers without a comma'] },
  ],
  random(r, n = r.int(1, 9)) {
    const most = n > 9 ? 1000 : 4, row = r.ints(r.int(Math.max(1, n >> 2), Math.ceil(n / 2)), 0, most), other = [...row], way = r.int(0, 5), i = r.int(0, row.length - 1), j = r.int(0, row.length - 1)
    if (way === 0) [other[i], other[j]] = [other[j], other[i]]
    if (way === 1 && row.length > 1) other.pop()
    if (way === 2) other[i] = r.int(0, most)
    return { first: over(r, row, most, r.int(0, n - 2 * row.length + 1)), second: over(r, other, most, r.int(0, n - 2 * other.length + 1)) }
  },
  worst(n) { const row = range(0, n >> 1); return { first: over({ int: (a, b) => (a + b) >> 1, chance: () => false }, row, 9), second: over({ int: (a, b) => (a + b) >> 1, chance: () => false }, row, 9) } },

  approaches: [
    {
      id: 'two-rows',
      name: 'Write both rows down and compare them',
      time: 'O(n)', space: 'O(n)',
      cost: 'n counts the nodes of both trees together. Each is visited once, and the rows hold at most one number per node.',
      idea: [
        'A node is a figure when nothing hangs on either side of it. All other nodes are rods, and their numbers are not written down.',
        'Walk through the first mobile, always everything on the left before anything on the right, and write down the number of each figure you meet. Do the same with the second one.',
        'Then compare the two lists, first their length and then place by place.',
      ],
      right: 'Take any two figures and the rod where their ways part. One hangs on its left side and one on its right, and the walk finishes the left side first. So of every two figures the left one is written down first, whatever their depth. The list is the row as you see it from the front.',
      use: 'Short and clear. The usual choice when both trees fit into memory anyway.',
      views: { first: { type: 'tree', label: 'first' }, second: { type: 'tree', label: 'second' }, rows: { type: 'grid', label: 'figures written down' } },
      *steps({ first, second }) {
        const trees = [first, second], all = trees.map(leavesOf), kids = trees.map(kidsOf), rows = [[], []], wide = Math.max(all[0].length, all[1].length), seen = [[], []]
        const show = (tone) => ({ left: ['first', 'second'], rows: rows.map((row) => range(0, wide).map((c) => row[c] ?? '')), tone })
        const draw = (now = [[], []]) => ({ first: { cells: first, tone: { good: seen[0], now: now[0] } }, second: { cells: second, tone: { good: seen[1], now: now[1] } } })
        yield { at: 'begin', say: 'Walk through the first mobile, at every rod the left side before the right one.', vars: {}, ...draw(), rows: show({}) }
        for (const t of [0, 1]) {
          const way = []
          const walk = function* (i) {
            way.push(i)
            const below = kids[t][i].filter((k) => k !== null)
            if (!below.length) {
              const rods = way.slice(0, -1).map((k) => trees[t][k])
              rows[t].push(trees[t][i])
              yield { at: 'figure', say: !rods.length ? `The top ${trees[t][i]} carries nothing. It is a figure itself, the only one.` : !rows[t][1] && !t ? `Over ${rods.length === 1 ? 'rod' : 'the rods'} ${rods.join(', ')} down to ${trees[t][i]}. Nothing hangs below it, so it is a figure: write it down.` : `The next figure is ${trees[t][i]}, over ${rods.length === 1 ? 'rod' : 'the rods'} ${rods.join(', ')}.`, vars: {}, ...draw(t ? [[], [...way]] : [[...way], []]), rows: show({ now: [[t, rows[t].length - 1]] }) }
              seen[t].push(i)
            }
            for (const k of below) yield* walk(k)
            way.pop()
          }
          yield* walk(0)
          if (!t) yield { at: 'second', say: `The first row is ${rows[0].join(', ')}. Now the second mobile in the same way.`, vars: {}, ...draw(), rows: show({}) }
        }
        const same = JSON.stringify(rows[0]) === JSON.stringify(rows[1]), odd = range(0, wide).find((c) => rows[0][c] !== rows[1][c])
        yield { at: 'compare', say: same ? 'Both rows are equally long and agree at every place. The answer is true.' : rows[0].length !== rows[1].length ? `One row has ${rows[0].length} and the other ${rows[1].length}, so they are not the same. The answer is false.` : `At place ${odd}, counted from 0, stand ${rows[0][odd]} and ${rows[1][odd]}. The answer is false.`, vars: {}, ...draw(), rows: show(same ? { good: rows.flatMap((row, t) => row.map((_, c) => [t, c])) } : { bad: [0, 1].map((t) => [t, odd]) }) }
        return same
      },
      code: {
        python: `
def same_row(first, second):
    def read(node, row):
        if not node.left and not node.right:
            row.append(node.value)           #@ figure
        if node.left:
            read(node.left, row)
        if node.right:
            read(node.right, row)
        return row

    one = read(first, [])                    #@ begin
    two = read(second, [])                   #@ second
    return one == two                        #@ compare
`,
        js: `
function sameRow(first, second) {
  function read(node, row) {
    if (!node.left && !node.right) row.push(node.value);   //@ figure
    if (node.left) read(node.left, row);
    if (node.right) read(node.right, row);
    return row;
  }

  const one = read(first, []);                             //@ begin
  const two = read(second, []);                            //@ second
  if (one.length !== two.length) return false;             //@ compare
  return one.every((figure, i) => figure === two[i]);      //@ compare
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameRow(TreeNode first, TreeNode second) {
    List<Integer> one = read(first, new ArrayList<>());                //@ begin
    List<Integer> two = read(second, new ArrayList<>());               //@ second
    return one.equals(two);                                            //@ compare
  }

  static List<Integer> read(TreeNode node, List<Integer> row) {
    if (node.left == null && node.right == null) row.add(node.value);  //@ figure
    if (node.left != null) read(node.left, row);
    if (node.right != null) read(node.right, row);
    return row;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void read(TreeNode* node, vector<int>& row) {
  if (!node->left && !node->right) row.push_back(node->value);   //@ figure
  if (node->left) read(node->left, row);
  if (node->right) read(node->right, row);
}

bool sameRow(TreeNode* first, TreeNode* second) {
  vector<int> one, two;
  read(first, one);                                              //@ begin
  read(second, two);                                             //@ second
  return one == two;                                             //@ compare
}
`,
      },
    },
    {
      id: 'figure-by-figure',
      name: 'Read one figure from each in turn',
      time: 'O(n)', space: 'O(h)',
      cost: 'At most one visit per node of both trees, and it stops at the first difference. Only the sides that still wait are kept, at most one per level, so h is the height.',
      idea: [
        'To compare the rows you never need more than one figure of each. So read both mobiles side by side: the next figure here, the next figure there, compare, go on.',
        'For that the walk has to pause and go on later. A recursion cannot do this, so keep the waiting parts in a stack of your own. Take the top one. If it is a rod, put its right part back first and then its left one, so that the left one comes off next. If it is a figure, pause.',
      ],
      right: 'The parts in the stack are all that has not been read yet, the leftmost on top. Every part has at least one figure, so a stack that is not empty means that the row goes on. If all pairs agree and both stacks run empty together, the rows are the same. If only one runs empty, the other row is longer.',
      use: 'When the trees are large and often differ early, or when the rows do not fit into memory.',
      views: { first: { type: 'tree', label: 'first, parts that wait are marked' }, second: { type: 'tree', label: 'second' }, rows: { type: 'grid', label: 'figures compared' } },
      *steps({ first, second }) {
        const trees = [first, second], kids = trees.map(kidsOf), open = [[0], [0]], rows = [[], []], seen = [[], []], wide = Math.max(...trees.map((t) => leavesOf(t).length))
        const draw = (now = [[], []]) => ({ first: { cells: first, tone: { good: seen[0], pair: open[0], now: now[0] } }, second: { cells: second, tone: { good: seen[1], pair: open[1], now: now[1] } } })
        const show = (tone) => ({ left: ['first', 'second'], rows: rows.map((row) => range(0, wide).map((c) => row[c] ?? '')), tone })
        const next = (t) => { for (;;) { const i = open[t].pop(), [left, right] = kids[t][i]; if (left === null && right === null) return i; if (right !== null) open[t].push(right); if (left !== null) open[t].push(left) } }
        yield { at: 'begin', say: 'In both stacks waits the whole mobile, marked at its top.', vars: {}, ...draw(), rows: show({}) }
        while (open[0].length && open[1].length) {
          const pair = [next(0), next(1)], [a, b] = pair.map((i, t) => trees[t][i]), c = rows[0].length, wait = (t) => (open[t].length ? `${open[t].map((i) => trees[t][i]).reverse().join(', ')} ${open[t].length === 1 ? 'waits' : 'wait'}` : 'nothing waits')
          rows[0].push(a); rows[1].push(b)
          yield { at: a === b ? 'figure' : ['figure', 'differ'], say: a === b ? `The next figure is ${a} in both. ${wait(0) === wait(1) ? `Now ${wait(0)} on both sides.` : `In the first ${wait(0)}, in the second ${wait(1)}.`}` : `Here the next figure is ${a}, there it is ${b}. That decides it: the answer is false.`, vars: {}, ...draw(pair.map((i) => [i])), rows: show({ [a === b ? 'good' : 'bad']: [[0, c], [1, c]] }) }
          if (a !== b) return false
          seen[0].push(pair[0]); seen[1].push(pair[1])
        }
        const same = open[0].length === open[1].length
        yield { at: 'end', say: same ? 'Nothing waits any more, on both sides at the same time. The answer is true.' : `The ${open[0].length ? 'second' : 'first'} row has ended, but the ${open[0].length ? 'first' : 'second'} one goes on. The answer is false.`, vars: {}, ...draw(), rows: show(same ? { good: rows.flatMap((row, t) => row.map((_, c) => [t, c])) } : {}) }
        return same
      },
      code: {
        python: `
def same_row(first, second):
    def next_figure(waiting):
        while True:
            node = waiting.pop()                  #@ figure
            if not node.left and not node.right:
                return node.value                 #@ figure
            if node.right:
                waiting.append(node.right)
            if node.left:
                waiting.append(node.left)

    one, two = [first], [second]                  #@ begin
    while one and two:
        if next_figure(one) != next_figure(two):  #@ figure
            return False                          #@ differ
    return len(one) == len(two)                   #@ end
`,
        js: `
function sameRow(first, second) {
  function nextFigure(waiting) {
    for (;;) {
      const node = waiting.pop();                            //@ figure
      if (!node.left && !node.right) return node.value;      //@ figure
      if (node.right) waiting.push(node.right);
      if (node.left) waiting.push(node.left);
    }
  }

  const one = [first], two = [second];                       //@ begin
  while (one.length > 0 && two.length > 0) {
    if (nextFigure(one) !== nextFigure(two)) return false;   //@ figure differ
  }
  return one.length === two.length;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameRow(TreeNode first, TreeNode second) {
    Deque<TreeNode> one = new ArrayDeque<>(), two = new ArrayDeque<>();
    one.push(first);                                               //@ begin
    two.push(second);                                              //@ begin
    while (!one.isEmpty() && !two.isEmpty()) {
      if (nextFigure(one) != nextFigure(two)) return false;        //@ figure differ
    }
    return one.size() == two.size();                               //@ end
  }

  static int nextFigure(Deque<TreeNode> waiting) {
    while (true) {
      TreeNode node = waiting.pop();                               //@ figure
      if (node.left == null && node.right == null) return node.value;   //@ figure
      if (node.right != null) waiting.push(node.right);
      if (node.left != null) waiting.push(node.left);
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int nextFigure(vector<TreeNode*>& waiting) {
  while (true) {
    TreeNode* node = waiting.back();                         //@ figure
    waiting.pop_back();                                      //@ figure
    if (!node->left && !node->right) return node->value;     //@ figure
    if (node->right) waiting.push_back(node->right);
    if (node->left) waiting.push_back(node->left);
  }
}

bool sameRow(TreeNode* first, TreeNode* second) {
  vector<TreeNode*> one = {first}, two = {second};           //@ begin
  while (!one.empty() && !two.empty()) {
    if (nextFigure(one) != nextFigure(two)) return false;    //@ figure differ
  }
  return one.size() == two.size();                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Reads the figures level by level',
      js: `
function sameRow(first, second) {
  function read(root) {
    const row = [], queue = [root];
    for (const node of queue) {
      if (!node.left && !node.right) row.push(node.value);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    return row.join();
  }
  return read(first) === read(second);
}
`,
    },
    {
      name: 'Takes a rod with one thing for a figure',
      js: `
function sameRow(first, second) {
  function read(node, row) {
    if (!node) return row;
    if (!node.left || !node.right) row.push(node.value);
    read(node.left, row);
    return read(node.right, row);
  }
  return read(first, []).join() === read(second, []).join();
}
`,
    },
    {
      name: 'Compares the figures without their order',
      js: `
function sameRow(first, second) {
  function read(node, row) {
    if (!node.left && !node.right) row.push(node.value);
    if (node.left) read(node.left, row);
    if (node.right) read(node.right, row);
    return row;
  }
  const order = (a, b) => a - b;
  return read(first, []).sort(order).join() === read(second, []).sort(order).join();
}
`,
    },
    {
      name: 'Stops at the end of the shorter row',
      js: `
function sameRow(first, second) {
  function read(node, row) {
    if (!node.left && !node.right) row.push(node.value);
    if (node.left) read(node.left, row);
    if (node.right) read(node.right, row);
    return row;
  }
  const one = read(first, []), two = read(second, []);
  for (let i = 0; i < Math.min(one.length, two.length); i++) {
    if (one[i] !== two[i]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Joins the numbers without a comma',
      js: `
function sameRow(first, second) {
  function read(node) {
    if (!node) return '';
    if (!node.left && !node.right) return String(node.value);
    return read(node.left) + read(node.right);
  }
  return read(first) === read(second);
}
`,
    },
  ],
  mistakes: [
    { title: 'Collecting the leaves level by level', text: 'A queue reads the tree from the top down. A leaf far on the left that hangs deep then comes after one on the right that hangs high. Walk in depth, left before right.', wrong: 'Reads the figures level by level', shows: { first: [1, 2, 5, 3, 4], second: [1, 3, 2, null, null, 4, 5] } },
    { title: 'Asking for one missing child', text: 'A leaf has no child at all. With “no left or no right child” every node with a single child counts too. The test needs an `and`.', wrong: 'Takes a rod with one thing for a figure', shows: { first: [5, null, 7], second: [7] } },
    { title: 'Forgetting the length', text: 'If one row is the beginning of the other, all pairs agree and the rows are still different. Compare the lengths too, or check at the end that both walks are finished.', wrong: 'Stops at the end of the shorter row', shows: { first: [6, 6], second: [6, null, 6, 6, 6] } },
    { title: 'Putting the numbers together without a mark', text: 'Joined into one text, 1 and 23 look like 12 and 3. Compare lists, or put a comma between the numbers.', wrong: 'Joins the numbers without a comma', shows: { first: [5, 1, 23], second: [5, 12, 3] } },
  ],
  questions: [
    { q: 'Can different trees have the same leaves?', a: 'Yes, as soon as there are three of them. 1, 2, 3 can be joined first on the left or first on the right. With ten leaves and only forks there are 4,862 different shapes.' },
    { q: 'Is it enough to compare the leaves while walking both trees together?', a: 'Not with one common recursion, because the trees have different shapes and the two walks would soon be out of step. Each tree needs its own walk that can wait for the other, such as a stack or a generator.' },
    { q: 'Do preorder, inorder and postorder give the leaves in the same order?', a: 'Yes. They differ only in when a node comes that has something below it. All three go through the left part before the right one, so the leaves stand in the same order.' },
  ],
  related: ['are-two-trees-the-same', 'inorder-walk-of-a-tree', 'postorder-walk-without-recursion', 'is-a-tree-its-own-mirror'],
}
