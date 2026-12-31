// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// Rising numbers as a search tree, level by level. top(lo, hi) says which place of a part comes on top.
const treeFrom = (sorted, top) => {
  const out = [], waiting = [[0, sorted.length - 1]]
  for (const [lo, hi] of waiting) {
    if (lo > hi) { out.push(null); continue }
    const middle = top(lo, hi)
    out.push(sorted[middle])
    waiting.push([lo, middle - 1], [middle + 1, hi])
  }
  while (out.at(-1) === null) out.pop()
  return out
}
// The places of each level, from left to right
const levelsOf = (cells) => {
  const kids = kidsOf(cells), out = []
  let level = cells.length ? [0] : []
  for (; level.length; level = level.flatMap((i) => kids[i].filter((k) => k !== null))) out.push(level)
  return out
}
// The first value that stands on the wrong side of a node above it
const misplaced = (cells) => {
  const kids = kidsOf(cells), waiting = cells.length ? [[0, -Infinity, Infinity]] : []
  for (const [i, low, high] of waiting) {
    if (cells[i] <= low || cells[i] >= high) return cells[i]
    const [l, r] = kids[i]
    if (l !== null) waiting.push([l, low, cells[i]])
    if (r !== null) waiting.push([r, cells[i], high])
  }
  return undefined
}
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`
const values = (n) => (n === 1 ? '1 value' : `${n || 'no'} values`)

export default {
  rank: 274,
  title: 'The k-th smallest in a search tree',
  known: ['order statistic'],
  also: ['kth smallest element in a BST', 'k-th value of a binary search tree', 'nth smallest in a tree'],
  level: 'medium',
  tags: ['tree', 'stack', 'depth-first search', 'sorting'],
  topics: ['bst', 'trees', 'balanced-trees'],
  about: 'The times of a race hang in a search tree. Which one is the k-th best? You need not put all of them in order.',

  task: [
    'The times of a race are kept in a search tree: at every node the smaller times hang on the left, the larger ones on the right. No two runners have the same time.',
    'You get the `root` and a number `k`. Return the time of the runner who came in `k`-th, that is the `k`-th smallest value of the tree. The fastest one has `k` = 1, and `k` is never larger than the number of runners. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'kthSmallest',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 11 },
      k: { type: 'int', label: 'Rank k, counted from 1', min: 1, max: 100000 },
    },
    gives: 'int',
    valid({ root, k }) {
      const odd = misplaced(root), n = root.filter((x) => x !== null).length
      if (odd !== undefined) return `Search tree: ${odd} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
      return k > n ? `Rank k: there are only ${n} values in the tree.` : undefined
    },
  },
  examples: [
    { in: { root: [30, 12, 44, 5, 21, 38, 50, null, null, 17, null, null, null, 47], k: 3 }, out: 17, why: 'In rising order the times are 5, 12, 17, 21 and so on. The third one is 17.' },
    { in: { root: [30, 12, 44, 5, 21, 38, 50, null, null, 17, null, null, null, 47], k: 6 }, out: 38, why: 'Five times are smaller than 38: the whole left part and the 30.' },
    { in: { root: [8, null, 9], k: 1 }, out: 8, why: 'Nothing hangs on the left of the root, so the root is the smallest.' },
  ],
  limits: [
    { is: '1 to 100,000 nodes', so: 'Sorting them all takes about 1.7 million comparisons, although only one of the values is wanted.' },
    { is: 'At most 500 levels', so: 'The way down to the smallest value has at most 500 steps. A recursion stays below the 1,000 calls of Python.', met: ({ root }) => levelsOf(root).length === 500 },
    { is: 'Different times between 0 and 1,000,000,000' },
  ],
  hints: [
    'Where in a search tree do you find the smallest value of all? And where the one that comes right after it?',
    'Read the tree from left to right, and the values rise. After how many of them may you stop?',
    'You need not go through the whole left side first to know the way to it. Note the nodes that you pass on your way down to the left: they are the next ones in the order.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, order: { type: 'row', label: 'the times in rising order', index: false } },
    *steps({ root: cells }) {
      const sorted = cells.filter((x) => x !== null).sort((a, b) => a - b), place = (n) => sorted.slice(0, n).map((x) => cells.indexOf(x))
      const draw = (say, tone, n, row) => ({ say, vars: { k: 3 }, tree: { cells, tone }, order: { cells: sorted.slice(0, n), tone: row } })
      yield draw('Nine times hang in a search tree. Which one is the third smallest, so k = 3?', {}, 0, {})
      yield draw('In rising order the times begin with 5 and 12. These are number 1 and number 2.', { kept: place(2) }, 2, { kept: [0, 1] })
      yield draw('17 is number 3. This value is the answer.', { kept: place(2), good: [9] }, 3, { kept: [0, 1], good: [2] })
      yield draw('Not the third node from the top: 30, 12 and 44 stand high up, but height says nothing about the rank.', { bad: [0, 1, 2], good: [9] }, 3, { good: [2] })
      yield draw('What comes after the 17 was not asked for. Whoever can leave it out saves work.', { good: [9], gone: [4, 0, 5, 2, 13, 6] }, 9, { good: [2], gone: [3, 4, 5, 6, 7, 8] })
    },
  },
  cases: [
    { name: 'A single node', in: { root: [7], k: 1 } },
    { name: 'The smallest of all', in: { root: [40, 20, 60, 10, 30, 50, 70], k: 1 } },
    { name: 'The largest of all', in: { root: [40, 20, 60, 10, 30, 50, 70], k: 7 } },
    { name: 'The root itself', in: { root: [40, 20, 60, 10, 30, 50, 70], k: 4 } },
    { name: 'The first one after the root', in: { root: [40, 20, 60, 10, 30, 50, 70], k: 5 } },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3, null, 4], k: 3 } },
    { name: 'A branch to the left', in: { root: [9, 7, null, 5, null, 3], k: 2 } },
    { name: 'Numbers with one, two and ten digits', in: { root: [10, 9, 1000000000, 0], k: 2 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 11)) {
    let x = 0
    const sorted = r.list(n, () => { x += r.int(1, 8); return x })
    return { root: treeFrom(sorted, r.int), k: r.int(1, n) }
  },
  // The largest values form a branch of 483 nodes, the rest hangs below it in 17 levels
  worst: (n) => ({ root: treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - Math.min(483, Math.ceil(n / 8)) ? hi : (lo + hi) >> 1)), k: n }),

  approaches: [
    {
      id: 'collect-and-sort',
      name: 'Collect all values and sort them',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Collecting takes one step per node. Sorting is what costs: about n · log₂ n comparisons, 17 for each value with 100,000 of them.',
      idea: [
        'Forget for a moment that this is a search tree. Go through all nodes in any order and write their values into a list.',
        'Sort the list. The smallest value then stands at place 0, so the `k`-th smallest stands at place `k - 1`.',
      ],
      right: 'Every node is visited, so every value is in the list exactly once. After sorting, exactly `k - 1` values stand before place `k - 1`, and all of them are smaller. That is what “`k`-th smallest” means.',
      use: 'For a tree without any order. In a search tree it throws away what the tree already knows.',
      views: { tree: { type: 'tree', label: 'tree' }, found: { type: 'row', label: 'values' } },
      *steps({ root: cells, k }) {
        const levels = levelsOf(cells), found = [], done = []
        const draw = (at, say, tone, row = {}, marks = {}) => ({ at, say, vars: { k }, tree: { cells, tone: { kept: done, ...tone } }, found: { cells: found, tone: row, at: marks } })
        for (const [n, level] of levels.entries()) {
          const from = found.length
          found.push(...level.map((i) => cells[i]))
          yield draw('collect', n ? `Next level: ${level.map((i) => cells[i]).join(', ')}. ${n === 1 ? 'The order does not matter yet, so just add them.' : 'Add them at the end.'}` : `Wanted is the ${nth(k)} smallest value. Collect all of them first, beginning with the root ${cells[0]}.`, { now: level }, { now: level.map((_, i) => from + i) })
          done.push(...level)
        }
        found.sort((a, b) => a - b)
        yield draw('sort', found.length === 1 ? 'A single value is sorted already.' : `All ${found.length} values are there. Sort them, the smallest one first.`, {})
        const place = k - 1, node = cells.indexOf(found[place])
        yield draw('pick', `Places are counted from 0, so the ${nth(k)} smallest stands at place ${place}. It is ${found[place]}.`, { good: [node] }, { good: [place] }, { 'k - 1': place })
        return found[place]
      },
      code: {
        python: `
def kth_smallest(root, k):
    values = []
    waiting = [root]
    while waiting:
        node = waiting.pop()
        values.append(node.value)         #@ collect
        for child in (node.left, node.right):
            if child:
                waiting.append(child)     #@ collect
    values.sort()                         #@ sort
    return values[k - 1]                  #@ pick
`,
        js: `
function kthSmallest(root, k) {
  const values = [], waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    values.push(node.value);              //@ collect
    for (const child of [node.left, node.right]) {
      if (child) waiting.push(child);     //@ collect
    }
  }
  values.sort((a, b) => a - b);           //@ sort
  return values[k - 1];                   //@ pick
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthSmallest(TreeNode root, int k) {
    List<Integer> values = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      values.add(node.value);                            //@ collect
      if (node.left != null) waiting.push(node.left);    //@ collect
      if (node.right != null) waiting.push(node.right);  //@ collect
    }
    Collections.sort(values);                            //@ sort
    return values.get(k - 1);                            //@ pick
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int kthSmallest(TreeNode* root, int k) {
  vector<int> values;
  vector<TreeNode*> waiting = {root};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    values.push_back(node->value);                    //@ collect
    if (node->left) waiting.push_back(node->left);    //@ collect
    if (node->right) waiting.push_back(node->right);  //@ collect
  }
  sort(values.begin(), values.end());                 //@ sort
  return values[k - 1];                               //@ pick
}
`,
      },
    },
    {
      id: 'count-the-parts',
      name: 'Count each part, then go to one side only',
      time: 'O(n)', space: 'O(n)',
      cost: 'Counting visits every node once. After that a question costs one step per level. If the tree keeps the counts in its nodes, only this second, short part is left.',
      idea: [
        'For every node, count how many nodes hang in its part, itself included. Call this its size.',
        'Now stand at the root. The size of the left part tells how many values are smaller than the root, call it `smaller`. So the root itself is number `smaller + 1`.',
        'If `k` is that number, you are there. If `k` is less, the answer is on the left. If it is more, go to the right, and take off everything you leave behind: `smaller + 1` values.',
      ],
      right: 'All values on the left are smaller than the node, all on the right are larger. So the left part holds the ranks 1 to `smaller`, the node the next one, the right part all others. One comparison says which of the three holds rank `k`. On the right, the counting starts anew after the `smaller + 1` values that come before, so exactly these are taken off.',
      use: 'When many questions are asked and the tree stores the sizes. Then the rank `k` may be as large as it likes, a question takes one walk down.',
      views: { tree: { type: 'tree', label: 'tree, below each node the size of its part' } },
      *steps({ root: cells, k }) {
        const kids = kidsOf(cells), sizes = {}, out = new Set()
        const count = (i) => (i === null ? 0 : (sizes[i] = 1 + count(kids[i][0]) + count(kids[i][1])))
        const part = (i) => (i === null ? [] : [i, ...part(kids[i][0]), ...part(kids[i][1])])
        const draw = (at, say, tone, vars = { k }) => ({ at, say, vars, tree: { cells, notes: sizes, tone: { gone: [...out], ...tone } } })
        yield draw('begin', `Wanted is the value with rank ${k}. It would be found in a few steps if every node knew how many values hang in its part.`, {})
        count(0)
        yield draw('count', `So count them once, from the leaves up. ${kids[0][0] !== null ? `The part of ${cells[kids[0][0]]} has ${values(sizes[kids[0][0]])}, the whole tree ${sizes[0]}.` : `The whole tree has ${values(sizes[0])}.`}`, {})
        let node = 0
        for (;;) {
          const [l, r] = kids[node], smaller = l === null ? 0 : sizes[l], x = cells[node]
          yield draw('look', `${x}: ${smaller ? `${values(smaller)} ${smaller === 1 ? 'hangs' : 'hang'} on its left and ${smaller === 1 ? 'is' : 'are'} smaller` : 'nothing hangs on its left'}. So here ${x} has rank ${smaller + 1}.`, { now: [node], pair: part(l) }, { k, smaller })
          if (k === smaller + 1) {
            yield draw('found', `That is just the rank we want. The answer is ${x}.`, { good: [node] }, { k, smaller })
            return x
          }
          if (k <= smaller) {
            for (const i of [node, ...part(r)]) out.add(i)
            yield draw('left', `We want rank ${k}, so it is one of the smaller ones on the left. ${r === null ? `Leave out ${x}.` : `Leave out ${x} and all on its right, they are too large.`}`, { now: [l] }, { k, smaller })
            node = l
          } else {
            for (const i of [node, ...part(l)]) out.add(i)
            k -= smaller + 1
            yield draw('right', `We want more than rank ${smaller + 1}. So ${smaller ? `these ${smaller + 1} values are too small` : `${x} is too small`}. Take ${smaller + 1} off: on the right it is rank ${k}.`, { now: [r] }, { k, smaller })
            node = r
          }
        }
      },
      code: {
        python: `
def kth_smallest(root, k):
    sizes = {}                               #@ begin
    count(root, sizes)                       #@ count
    node = root
    while True:
        smaller = sizes.get(node.left, 0)    #@ look
        if k == smaller + 1:
            return node.value                #@ found
        if k <= smaller:
            node = node.left                 #@ left
        else:
            k -= smaller + 1                 #@ right
            node = node.right                #@ right


def count(node, sizes):
    if not node:
        return 0
    sizes[node] = 1 + count(node.left, sizes) + count(node.right, sizes)   #@ count
    return sizes[node]
`,
        js: `
function kthSmallest(root, k) {
  const sizes = new Map();                           //@ begin
  count(root, sizes);                                //@ count
  let node = root;
  while (true) {
    const smaller = sizes.get(node.left) ?? 0;       //@ look
    if (k === smaller + 1) return node.value;        //@ found
    if (k <= smaller) {
      node = node.left;                              //@ left
    } else {
      k -= smaller + 1;                              //@ right
      node = node.right;                             //@ right
    }
  }
}

function count(node, sizes) {
  if (!node) return 0;
  const size = 1 + count(node.left, sizes) + count(node.right, sizes);   //@ count
  sizes.set(node, size);
  return size;
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthSmallest(TreeNode root, int k) {
    Map<TreeNode, Integer> sizes = new HashMap<>();         //@ begin
    count(root, sizes);                                     //@ count
    TreeNode node = root;
    while (true) {
      int smaller = sizes.getOrDefault(node.left, 0);       //@ look
      if (k == smaller + 1) return node.value;              //@ found
      if (k <= smaller) {
        node = node.left;                                   //@ left
      } else {
        k -= smaller + 1;                                   //@ right
        node = node.right;                                  //@ right
      }
    }
  }

  static int count(TreeNode node, Map<TreeNode, Integer> sizes) {
    if (node == null) return 0;
    int size = 1 + count(node.left, sizes) + count(node.right, sizes);   //@ count
    sizes.put(node, size);
    return size;
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

int countNodes(TreeNode* node, unordered_map<TreeNode*, int>& sizes) {
  if (!node) return 0;
  int size = 1 + countNodes(node->left, sizes) + countNodes(node->right, sizes);   //@ count
  return sizes[node] = size;
}

int kthSmallest(TreeNode* root, int k) {
  unordered_map<TreeNode*, int> sizes;               //@ begin
  countNodes(root, sizes);                           //@ count
  TreeNode* node = root;
  while (true) {
    int smaller = node->left ? sizes[node->left] : 0;   //@ look
    if (k == smaller + 1) return node->value;        //@ found
    if (k <= smaller) {
      node = node->left;                             //@ left
    } else {
      k -= smaller + 1;                              //@ right
      node = node->right;                            //@ right
    }
  }
}
`,
      },
    },
    {
      id: 'stop-after-k',
      name: 'Read from left to right and stop after k',
      time: 'O(h + k)', space: 'O(h)',
      growth: false,
      cost: 'h is the number of levels. The way down to the smallest value takes up to h steps, and from there each of the k values costs a few steps. Of the larger values only those on the way down are passed, at most one for each level.',
      idea: [
        'Read from left to right, a search tree gives its values in rising order. So the `k`-th value you read is the answer.',
        'From the root go left as far as you can. The nodes you pass are not due yet, so put them onto a stack, a pile whose top one is taken first. At the end of the way stands the smallest value.',
        'Take the top node off: it is the next one in the order. Count it. If it was not the last one you need, go to its right child and from there to the left again.',
      ],
      right: 'A node is put on the pile before everything on its left, and it is taken off after all of that. So whenever a node comes off, all smaller values have been read already, and nothing smaller is left out. The values come in rising order, and the `k`-th of them has exactly `k - 1` smaller ones.',
      use: 'The usual answer for a single question. The pile remembers where you are, so you can also go on later and ask for the next value.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'stack', label: 'waiting nodes' }, read: { type: 'row', label: 'read so far, in rising order', index: false } },
      *steps({ root: cells, k }) {
        const kids = kidsOf(cells), waiting = [], read = [], done = [], all = k
        let node = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { k }, tree: { cells, tone: { good: done, pair: [...waiting], ...tone } }, waiting: { cells: waiting.map((i) => cells[i]) }, read: { cells: read, tone: { good: ['take', 'found'].includes(at) ? [read.length - 1] : [] } } })
        for (;;) {
          while (node !== null) {
            const [l] = kids[node]
            waiting.push(node)
            const first = !read.length && waiting.length === 1
            yield draw('down', `${first ? `Read the times in rising order and stop at number ${all}. ` : ''}${l === null ? `${cells[node]} has nothing on its left, so nothing below it is smaller. Go no further.` : `${cells[node]} has to wait: what hangs on its left, from ${cells[l]} on, is smaller.`}`, { now: [node] })
            node = l
          }
          node = waiting.pop()
          k--
          read.push(cells[node]); done.push(node)
          if (!k) {
            const rest = cells.map((_, i) => i).filter((i) => cells[i] !== null && !done.includes(i))
            yield draw('found', `${cells[node]} is the ${nth(all)} value in rising order, so it is the answer. ${rest.length ? 'All others are larger and need not be read.' : 'It was the last one.'}`, { gone: rest, good: [node], kept: done.filter((i) => i !== node), pair: [] })
            return cells[node]
          }
          yield draw('take', `Take ${cells[node]} off the pile: everything smaller has been read. It is number ${read.length}, so ${k === 1 ? 'one more is' : `${k} more are`} needed.`, { now: [node] })
          const r = kids[node][1]
          yield draw('right', r === null ? `Nothing hangs on the right of ${cells[node]}. So the next one is ${cells[waiting.at(-1)]}, on top of the pile.` : `What hangs on the right of ${cells[node]} is larger than ${cells[node]}${waiting.length ? `, but smaller than the waiting ${cells[waiting.at(-1)]}` : ''}. Go there first.`, r === null ? {} : { now: [r] })
          node = r
        }
      },
      code: {
        python: `
def kth_smallest(root, k):
    waiting = []
    node = root
    while True:
        while node:
            waiting.append(node)    #@ down
            node = node.left        #@ down
        node = waiting.pop()        #@ take
        k -= 1                      #@ take
        if k == 0:
            return node.value       #@ found
        node = node.right           #@ right
`,
        js: `
function kthSmallest(root, k) {
  const waiting = [];
  let node = root;
  while (true) {
    while (node) {
      waiting.push(node);             //@ down
      node = node.left;               //@ down
    }
    node = waiting.pop();             //@ take
    k--;                              //@ take
    if (k === 0) return node.value;   //@ found
    node = node.right;                //@ right
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthSmallest(TreeNode root, int k) {
    Deque<TreeNode> waiting = new ArrayDeque<>();
    TreeNode node = root;
    while (true) {
      while (node != null) {
        waiting.push(node);            //@ down
        node = node.left;              //@ down
      }
      node = waiting.pop();            //@ take
      k--;                             //@ take
      if (k == 0) return node.value;   //@ found
      node = node.right;               //@ right
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int kthSmallest(TreeNode* root, int k) {
  vector<TreeNode*> waiting;
  TreeNode* node = root;
  while (true) {
    while (node) {
      waiting.push_back(node);        //@ down
      node = node->left;              //@ down
    }
    node = waiting.back();            //@ take
    waiting.pop_back();
    k--;                              //@ take
    if (k == 0) return node->value;   //@ found
    node = node->right;               //@ right
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes to the right side with the same k',
      js: `
function kthSmallest(root, k) {
  const size = (node) => (node ? 1 + size(node.left) + size(node.right) : 0);
  let node = root, last = root;
  while (node) {
    const smaller = size(node.left);
    last = node;
    if (k === smaller + 1) return node.value;
    node = k <= smaller ? node.left : node.right;
  }
  return last.value;
}
`,
    },
    {
      name: 'Takes off the left part but forgets the node itself',
      js: `
function kthSmallest(root, k) {
  const size = (node) => (node ? 1 + size(node.left) + size(node.right) : 0);
  let node = root, last = root;
  while (node) {
    const smaller = size(node.left);
    last = node;
    if (k === smaller + 1) return node.value;
    if (k <= smaller) node = node.left;
    else { k -= smaller; node = node.right; }
  }
  return last.value;
}
`,
    },
    {
      name: 'Counts the nodes from the top down instead of from left to right',
      js: `
function kthSmallest(root, k) {
  const read = [];
  const walk = (node) => {
    if (!node) return;
    read.push(node.value);
    walk(node.left);
    walk(node.right);
  };
  walk(root);
  return read[k - 1];
}
`,
    },
    {
      name: 'Counts from the largest value',
      js: `
function kthSmallest(root, k) {
  const read = [];
  const walk = (node) => {
    if (!node) return;
    walk(node.right);
    read.push(node.value);
    walk(node.left);
  };
  walk(root);
  return read[k - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Not lowering k on the way to the right', text: 'On the right, the smaller values are not counted any more. Whoever looks for rank 3 there has already left one or two of the three behind.', wrong: 'Goes to the right side with the same k', shows: { root: [4, 2, 7, null, null, 6, 9], k: 3 } },
    { title: 'Forgetting to count the node itself', text: 'If you go to the right, the left part stays behind, and so does the node you stood on. So one more than the size of the left part has to be taken off.', wrong: 'Takes off the left part but forgets the node itself', shows: { root: [4, 2, 7, null, null, 6, 9], k: 3 } },
    { title: 'Writing a node down when you first come past it', text: 'On the way down a node is not due yet, everything on its left comes before it. Count it only after the left part is finished.', wrong: 'Counts the nodes from the top down instead of from left to right', shows: { root: [2, 1, 3], k: 1 } },
    { title: 'Reading the tree from the wrong end', text: 'With the right side first the values fall. Then the first one read is the largest, not the smallest.', wrong: 'Counts from the largest value', shows: { root: [2, 1, 3], k: 1 } },
  ],
  questions: [
    { q: 'How do I get the k-th largest value?', a: 'Read from right to left: go to the right first and take the left side last. Or ask for the smallest with rank n + 1 - k, if you know the number of values n.' },
    { q: 'What if values come and go between the questions?', a: 'Then store the size of its part in every node. An insertion changes only the sizes on the way from the root to the new node. A removal changes those on the way to the place that becomes empty. If the node had two children, its replacement came from there. If the tree also balances itself, every question takes about log₂ n steps.' },
    { q: 'Why O(h + k) and not O(k)?', a: 'Because even for k = 1 you first have to walk down to the smallest value, which can be h levels below the root. After that, each arrow is followed at most twice.' },
    { q: 'Would a heap help?', a: 'Not here. A heap finds the k-th smallest among values without order. The search tree already has an order, and reading along it is less work than filling a heap.' },
  ],
  related: ['inorder-walk-of-a-tree', 'search-in-a-search-tree', 'is-it-a-search-tree'],
}
