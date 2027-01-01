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

export default {
  rank: 29,
  title: 'Is this really a search tree',
  also: ['validate binary search tree', 'validate BST', 'check whether a binary tree is a BST'],
  level: 'medium',
  sections: ['binary-trees'],
  tags: ['tree', 'recursion', 'depth-first search', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Check that every value on the left of a node is smaller and every value on the right is larger, all the way down.',

  task: [
    'You get the `root` of a binary tree with numbers. Return true if it is a search tree, otherwise false.',
    'In a search tree the rule holds for every node: all values in the part on its left are smaller than its own, all values in the part on its right are larger. Equal values are not allowed. The empty tree counts as a search tree. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'isSearchTree',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 11 } },
    gives: 'bool',
  },
  examples: [
    { in: { root: [12, 7, 18, 3, 15, null, 21] }, out: false, why: 'The 15 is larger than its parent 7, which is fine. But it hangs in the left part of 12, where everything has to be smaller than 12.' },
    { in: { root: [5, -2, 9, null, 3, 7] }, out: true, why: 'Left of 5 are −2 and 3, right of it 9 and 7. The rule holds below −2 and 9 as well.' },
    { in: { root: [8, 5, null, 6] }, out: false, why: 'The 6 is smaller than 8, but it hangs on the left of 5.' },
    { in: { root: [4, null, 4] }, out: false, why: 'The right child has to be larger. An equal value is not.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Comparing every node with every other one would take 5 billion comparisons.' },
    { is: 'At most 500 levels', so: 'A recursion goes 500 calls deep, which every language here allows.', met: ({ root }) => root.length === 999 && root.filter((x) => x !== null).length === 500 },
    { is: 'Each value between -1,000,000,000 and 1,000,000,000', so: 'If you start with a smallest and a largest allowed value, they have to lie outside of this.' },
  ],
  hints: [
    'It is not enough to look at a node and its two children. Draw a tree in which each child fits its parent and that still breaks the rule.',
    'You go left from 12 and then right from 7. What do you know about every value that may stand there?',
    'Or think of a tree that is right, and read its values from left to right. What do you notice about them?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}, vars = {}) => ({ say, vars, tree: { cells, tone } })
      yield draw('You get a tree with a number in every node.')
      yield draw('The rule for 12: everything in its left part has to be smaller than 12.', { now: [0], pair: [1, 3, 4] })
      yield draw('And everything in its right part has to be larger, here 18 and 21.', { now: [0], pair: [2, 6] })
      yield draw('The same rule holds for every other node. For 7 it is fulfilled: 3 is smaller, 15 is larger.', { now: [1], good: [3, 4] })
      yield draw('But 15 also belongs to the left part of 12, and it is not smaller than 12.', { now: [0], bad: [4] })
      yield draw('One value in the wrong place is enough. The answer is false.', { bad: [4] }, { answer: false })
    },
  },
  cases: [
    { name: 'No nodes', in: { root: [] } },
    { name: 'One node', in: { root: [0] } },
    { name: 'Left child is equal', in: { root: [2, 2] } },
    { name: 'Equal to a node two levels up', in: { root: [20, 11, 32, null, null, 20, 40] } },
    { name: 'Too large, three levels down', in: { root: [30, 10, null, null, 20, null, 31] } },
    { name: 'Wrong way round below the root', in: { root: [9, 6, 12, 7, 3] } },
    { name: 'All values below zero', in: { root: [-5, -8, -1] } },
    { name: 'Wrong only at the lowest level', in: { root: [16, 8, 24, 4, 12, 20, 28, 2, 6, 10, 11] } },
    { name: 'Smallest and largest value', in: { root: [0, -1000000000, 1000000000] } },
    { name: '500 levels', in: { root: Array.from({ length: 999 }, (_, i) => (i % 2 ? null : i / 2 + 1)) } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 9)) {
    let x = -8
    const root = treeFrom(r.list(n, () => { x += r.int(1, 5); return x }), r.int), full = root.map((_, i) => i).filter((i) => root[i] !== null)
    if (n > 1 && r.chance(0.5)) {
      const [a, b] = [r.pick(full), r.pick(full)]
      if (r.chance(0.5)) root[a] = root[b]
      else [root[a], root[b]] = [root[b], root[a]]
    }
    return { root }
  },
  worst: (n) => ({ root: treeFrom(Array.from({ length: n }, (_, i) => i), (lo, hi) => (lo < 480 ? lo : (lo + hi) >> 1)) }),

  approaches: [
    {
      id: 'each-with-all-below',
      name: 'Compare each node with all below it',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'h is the height, the number of levels. A node is compared once with every node above it, and there are at most h of them. In a tree like a chain that is n²/2.',
      idea: [
        'Take the rule at its word. For a node, walk through its whole left part and check that each value there is smaller. Then walk through the right part and check that each value is larger.',
        'Do the same for the left child and for the right child, until every node had its turn.',
      ],
      right: 'The rule speaks about each node and everything below it. Every such pair is compared, so a value in the wrong place cannot stay hidden, however far down it hangs.',
      use: 'As a check for the faster ways, or for a small tree. In a deep one the lower values are looked at again and again.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = []
        const draw = (at, say, vars, tone) => ({ at, say, vars, tree: { cells, tone: { kept: done, ...tone } } })
        if (!cells.length) { yield draw('empty', 'There is no node that could break the rule. The empty tree counts.', {}, {}); return true }
        function* all(i, top, right) {
          if (i === null) return true
          const x = cells[i], limit = cells[top], side = right ? 'right' : 'left', ok = right ? x > limit : x < limit
          yield draw(right ? (ok ? 'larger' : ['larger', 'low']) : ok ? 'smaller' : ['smaller', 'high'], ok ? `${x} hangs on the ${side} of ${limit} and is ${right ? 'larger' : 'smaller'}. That fits.` : `${x} hangs on the ${side} of ${limit}, but it is not ${right ? 'larger' : 'smaller'}. So this is no search tree.`, { 'node.value': x, limit }, { now: [top], [ok ? 'good' : 'bad']: [i] })
          return ok && (yield* all(kids[i][0], top, right)) && (yield* all(kids[i][1], top, right))
        }
        function* check(i) {
          if (i === null) return true
          const [l, r] = kids[i]
          yield draw('node', l === null && r === null ? `${cells[i]} has nothing below it, so there is nothing to compare.` : `Take ${cells[i]}. It is compared with everything below it, first on its left, then on its right.`, { 'root.value': cells[i] }, { now: [i] })
          if (!(yield* all(l, i, false)) || !(yield* all(r, i, true))) return false
          done.push(i)
          return (yield* check(l)) && (yield* check(r))
        }
        const ok = yield* check(0)
        if (ok) yield draw('deeper', 'Every node was compared with all that hang below it. It is a search tree.', {}, {})
        return ok
      },
      code: {
        python: `
def is_search_tree(root):
    if not root:                                        #@ empty
        return True                                     #@ empty
    if not all_smaller(root.left, root.value):          #@ node
        return False
    if not all_larger(root.right, root.value):          #@ node
        return False
    return is_search_tree(root.left) and is_search_tree(root.right)   #@ deeper


def all_smaller(node, limit):
    if not node:
        return True
    if node.value >= limit:                             #@ smaller
        return False                                    #@ high
    return all_smaller(node.left, limit) and all_smaller(node.right, limit)


def all_larger(node, limit):
    if not node:
        return True
    if node.value <= limit:                             #@ larger
        return False                                    #@ low
    return all_larger(node.left, limit) and all_larger(node.right, limit)
`,
        js: `
function isSearchTree(root) {
  if (!root) return true;                               //@ empty
  if (!allSmaller(root.left, root.value)) return false; //@ node
  if (!allLarger(root.right, root.value)) return false; //@ node
  return isSearchTree(root.left) && isSearchTree(root.right);   //@ deeper
}

function allSmaller(node, limit) {
  if (!node) return true;
  if (node.value >= limit) return false;                //@ smaller high
  return allSmaller(node.left, limit) && allSmaller(node.right, limit);
}

function allLarger(node, limit) {
  if (!node) return true;
  if (node.value <= limit) return false;                //@ larger low
  return allLarger(node.left, limit) && allLarger(node.right, limit);
}
`,
        java: `
class Solution {
  static boolean isSearchTree(TreeNode root) {
    if (root == null) return true;                          //@ empty
    if (!allSmaller(root.left, root.value)) return false;   //@ node
    if (!allLarger(root.right, root.value)) return false;   //@ node
    return isSearchTree(root.left) && isSearchTree(root.right);   //@ deeper
  }

  static boolean allSmaller(TreeNode node, int limit) {
    if (node == null) return true;
    if (node.value >= limit) return false;                  //@ smaller high
    return allSmaller(node.left, limit) && allSmaller(node.right, limit);
  }

  static boolean allLarger(TreeNode node, int limit) {
    if (node == null) return true;
    if (node.value <= limit) return false;                  //@ larger low
    return allLarger(node.left, limit) && allLarger(node.right, limit);
  }
}
`,
        cpp: `
bool allSmaller(TreeNode* node, int limit) {
  if (!node) return true;
  if (node->value >= limit) return false;                   //@ smaller high
  return allSmaller(node->left, limit) && allSmaller(node->right, limit);
}

bool allLarger(TreeNode* node, int limit) {
  if (!node) return true;
  if (node->value <= limit) return false;                   //@ larger low
  return allLarger(node->left, limit) && allLarger(node->right, limit);
}

bool isSearchTree(TreeNode* root) {
  if (!root) return true;                                   //@ empty
  if (!allSmaller(root->left, root->value)) return false;   //@ node
  if (!allLarger(root->right, root->value)) return false;   //@ node
  return isSearchTree(root->left) && isSearchTree(root->right);   //@ deeper
}
`,
      },
    },
    {
      id: 'bounds',
      name: 'Pass a lower and an upper bound down',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is looked at once and compared with two numbers. Only the open calls are in memory, one per level.',
      idea: [
        'On the way down you learn what is allowed. Go left from 12, and everything there must be smaller than 12. Go right from 7 after that, and it must also be larger than 7. So only values between 7 and 12 are left.',
        'Carry these two bounds along. Going left, the value of the node becomes the upper bound. Going right, it becomes the lower one. The other bound stays as it was.',
      ],
      right: 'Of all nodes above, those that were left to the right ask for something larger, and the largest of them is the lower bound. Those that were left to the left ask for something smaller, and the smallest of them is the upper bound. Whoever lies between the two fulfils the wishes of all nodes above at once.',
      use: 'The usual answer. The same idea, bounds that get narrower on the way down, also serves to print all values between two numbers or to rebuild a tree.',
      views: { tree: { type: 'tree', label: 'tree' }, line: { type: 'line', label: 'which values are allowed here' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = [], values = cells.filter((x) => x !== null)
        const from = Math.min(0, ...values) - 1, to = Math.max(1, ...values) + 1
        const draw = (at, say, i, low, high, tone = 'now') => ({
          at, say, vars: i === null ? {} : { low, high, value: cells[i] },
          tree: { cells, tone: { good: done, [tone]: i === null ? [] : [i] } },
          line: { from, to, points: i === null ? [] : [cells[i]], tone: { [tone]: i === null ? [] : [cells[i]] }, span: { allowed: [Math.max(from, low), Math.min(to, high)] } },
        })
        yield draw('begin', cells.length ? `At the root ${cells[0]} nothing is ruled out yet. Both bounds are open.` : 'There is no node, so nothing can lie outside of the bounds.', cells.length ? 0 : null, -Infinity, Infinity)
        function* fits(i, low, high) {
          if (i === null) return true
          const x = cells[i], ok = low < x && x < high
          const rule = low === -Infinity && high === Infinity ? 'anything is allowed' : low === -Infinity ? `it must be smaller than ${high}` : high === Infinity ? `it must be larger than ${low}` : `it must lie between ${low} and ${high}`
          yield draw(ok ? 'check' : ['check', 'bad'], `${x}: ${rule}. ${ok ? 'It fits.' : 'It does not, so this is no search tree.'}`, i, low, high, ok ? 'now' : 'bad')
          if (!ok) return false
          done.push(i)
          const [l, r] = kids[i]
          if (l !== null) yield draw('left', `Go left from ${x}. From now on ${x} is the upper bound${low === -Infinity ? '' : `, and ${low} stays the lower one`}.`, i, low, x, 'kept')
          if (!(yield* fits(l, low, x))) return false
          if (r !== null) yield draw('right', `Go right from ${x}. From now on ${x} is the lower bound${high === Infinity ? '' : `, and ${high} stays the upper one`}.`, i, x, high, 'kept')
          return yield* fits(r, x, high)
        }
        const ok = yield* fits(cells.length ? 0 : null, -Infinity, Infinity)
        if (ok && cells.length) yield draw('begin', 'Every value lies between its two bounds. It is a search tree.', null, -Infinity, Infinity)
        return ok
      },
      code: {
        python: `
def is_search_tree(root):
    def fits(node, low, high):
        if not node:
            return True
        if not low < node.value < high:                 #@ check
            return False                                #@ bad
        if not fits(node.left, low, node.value):        #@ left
            return False
        return fits(node.right, node.value, high)       #@ right

    return fits(root, float("-inf"), float("inf"))      #@ begin
`,
        js: `
function isSearchTree(root) {
  function fits(node, low, high) {
    if (!node) return true;
    if (node.value <= low || node.value >= high) {      //@ check
      return false;                                     //@ bad
    }
    if (!fits(node.left, low, node.value)) return false;   //@ left
    return fits(node.right, node.value, high);          //@ right
  }

  return fits(root, -Infinity, Infinity);               //@ begin
}
`,
        java: `
class Solution {
  static boolean isSearchTree(TreeNode root) {
    return fits(root, Long.MIN_VALUE, Long.MAX_VALUE);      //@ begin
  }

  static boolean fits(TreeNode node, long low, long high) {
    if (node == null) return true;
    if (node.value <= low || node.value >= high) {          //@ check
      return false;                                         //@ bad
    }
    if (!fits(node.left, low, node.value)) return false;    //@ left
    return fits(node.right, node.value, high);              //@ right
  }
}
`,
        cpp: `
#include <climits>

bool fits(TreeNode* node, long long low, long long high) {
  if (!node) return true;
  if (node->value <= low || node->value >= high) {          //@ check
    return false;                                           //@ bad
  }
  if (!fits(node->left, low, node->value)) return false;    //@ left
  return fits(node->right, node->value, high);              //@ right
}

bool isSearchTree(TreeNode* root) {
  return fits(root, LLONG_MIN, LLONG_MAX);                  //@ begin
}
`,
      },
    },
    {
      id: 'must-rise',
      name: 'Read from left to right, it must rise',
      time: 'O(n)', space: 'O(h)',
      cost: 'Two moves for each node: onto the stack and off again, with one comparison when it comes off. At most h nodes wait there, those above the place where you are.',
      idea: [
        'Read the tree from left to right: first the left part of a node, then the node itself, then its right part. In a search tree the values come out in rising order.',
        'So walk through the tree in this order and remember only the value before. As soon as a value is not larger than the one before, the tree breaks the rule. A stack keeps the nodes whose left part is still being read.',
      ],
      right: 'If the rule holds, each node is read after all smaller and before all larger values, so the row rises. The other way round, if the row rises, everything read before a node is smaller, and that includes its whole left part. Everything read later is larger, and that includes its right part. So a rising row and a search tree are the same thing.',
      use: 'When you need the values in order anyway. With the stack it also works for trees that are far too deep for a recursion.',
      views: { tree: { type: 'tree', label: 'tree' }, row: { type: 'row', label: 'values read so far', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), waiting = [], read = []
        const values = () => read.map((i) => cells[i])
        const draw = (at, say, vars, tone, rowTone = {}) => ({ at, say, vars, tree: { cells, tone: { good: read, kept: waiting, ...tone } }, row: { cells: values(), tone: rowTone } })
        if (!cells.length) { yield draw('done', 'There is nothing to read, so nothing can fall. The empty tree counts.', {}, {}); return true }
        yield draw('begin', `Start at the root ${cells[0]}. The smallest value has to be as far left as possible.`, {}, { now: [0] })
        let node = 0, before = null
        while (node !== null || waiting.length) {
          const way = []
          while (node !== null) { waiting.push(node); way.push(node); node = kids[node][0] }
          if (way.length) yield draw('down', way.length === 1 ? `${cells[way[0]]} has no left child. It is the next one to be read.` : `Go left as far as possible: ${way.map((i) => cells[i]).join(', ')}. All of them wait on the stack.`, before === null ? {} : { before }, { now: [way.at(-1)] })
          node = waiting.pop()
          const x = cells[node], ok = before === null || x > before
          read.push(node)
          yield draw(ok ? 'read' : ['read', 'bad'], before === null ? `Read ${x}. It is the first value.` : ok ? `Read ${x}. It is larger than ${before}, so the row still rises.` : `Read ${x}. It comes after ${before} but is not larger. The row does not rise, so this is no search tree.`, before === null ? { value: x } : { before, value: x }, { [ok ? 'now' : 'bad']: [node] }, { [ok ? 'now' : 'bad']: [read.length - 1] })
          if (!ok) return false
          before = x
          node = kids[node][1]
        }
        yield draw('done', `All ${read.length === 1 ? 'values are' : `${read.length} values are`} read and they rise. It is a search tree.`, { before }, {})
        return true
      },
      code: {
        python: `
def is_search_tree(root):
    waiting, node, before = [], root, None              #@ begin
    while node or waiting:
        while node:
            waiting.append(node)                        #@ down
            node = node.left                            #@ down
        node = waiting.pop()                            #@ read
        if before is not None and node.value <= before: #@ read
            return False                                #@ bad
        before = node.value                             #@ read
        node = node.right
    return True                                         #@ done
`,
        js: `
function isSearchTree(root) {
  const waiting = [];                                   //@ begin
  let node = root, before = null;                       //@ begin
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);                               //@ down
      node = node.left;                                 //@ down
    }
    node = waiting.pop();                               //@ read
    if (before !== null && node.value <= before) {      //@ read
      return false;                                     //@ bad
    }
    before = node.value;                                //@ read
    node = node.right;
  }
  return true;                                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isSearchTree(TreeNode root) {
    Deque<TreeNode> waiting = new ArrayDeque<>();           //@ begin
    TreeNode node = root;                                   //@ begin
    Integer before = null;                                  //@ begin
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);                                 //@ down
        node = node.left;                                   //@ down
      }
      node = waiting.pop();                                 //@ read
      if (before != null && node.value <= before) {         //@ read
        return false;                                       //@ bad
      }
      before = node.value;                                  //@ read
      node = node.right;
    }
    return true;                                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isSearchTree(TreeNode* root) {
  vector<TreeNode*> waiting;                                //@ begin
  TreeNode* node = root;                                    //@ begin
  TreeNode* before = nullptr;                               //@ begin
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);                              //@ down
      node = node->left;                                    //@ down
    }
    node = waiting.back();                                  //@ read
    waiting.pop_back();                                     //@ read
    if (before && node->value <= before->value) {           //@ read
      return false;                                         //@ bad
    }
    before = node;                                          //@ read
    node = node->right;
  }
  return true;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each node only with its two children',
      js: `
function isSearchTree(root) {
  if (!root) return true;
  if (root.left && root.left.value >= root.value) return false;
  if (root.right && root.right.value <= root.value) return false;
  return isSearchTree(root.left) && isSearchTree(root.right);
}
`,
    },
    {
      name: 'Lets equal values pass',
      js: `
function isSearchTree(root, low = -Infinity, high = Infinity) {
  if (!root) return true;
  if (root.value < low || root.value > high) return false;
  return isSearchTree(root.left, low, root.value) && isSearchTree(root.right, root.value, high);
}
`,
    },
    {
      name: 'Checks both parts of the root, but not the nodes below',
      js: `
function isSearchTree(root) {
  if (!root) return true;
  const every = (node, fits) => !node || (fits(node.value) && every(node.left, fits) && every(node.right, fits));
  return every(root.left, (x) => x < root.value) && every(root.right, (x) => x > root.value);
}
`,
    },
    {
      name: 'Takes 0 as the value before the first one',
      js: `
function isSearchTree(root) {
  let before = 0;
  function rises(node) {
    if (!node) return true;
    if (!rises(node.left) || node.value <= before) return false;
    before = node.value;
    return rises(node.right);
  }
  return rises(root);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the two children', text: 'Each child can fit its parent while a value further down is on the wrong side of a node far above it. What counts is the whole left and the whole right part.', wrong: 'Compares each node only with its two children', shows: { root: [50, 30, null, 20, 60] } },
    { title: 'Letting equal values pass', text: 'With `<=` instead of `<` a tree of nothing but sevens would count. If equal values were allowed, the task would have to say on which side they belong.', wrong: 'Lets equal values pass', shows: { root: [7, 7] } },
    { title: 'Stopping after the root', text: 'Both parts can be on the right side of the root and be in disorder inside. The rule holds for every node, so every node needs its turn.', wrong: 'Checks both parts of the root, but not the nodes below', shows: { root: [9, 4, null, 6] } },
    { title: 'Starting with a number that a value can have', text: 'If the value “before the first” is 0, a tree with a zero or a negative number fails. Use a mark for “none yet”, or a bound outside of everything that is allowed.', wrong: 'Takes 0 as the value before the first one', shows: { root: [-3, null, 5] } },
  ],
  questions: [
    { q: 'What is a search tree good for?', a: 'You can find a value by going down once. At each node you know on which side it must be, so the other side can be left out. That only works if the rule holds everywhere, and this is what the task checks.' },
    { q: 'Where should equal values go if they are allowed?', a: 'You have to agree on one side, mostly the right one, or keep a counter in each node. Then one of the two comparisons in the first two ways becomes “smaller or equal”. Reading in order cannot check this: it sees two equal values in a row, but not on which side they hang.' },
    { q: 'Which way is better, the bounds or the reading in order?', a: 'Both look at every node once. The bounds follow the rule directly and are easy to remember. Reading in order needs only the value before and gives you the sorted values on the way.' },
    { q: 'Can the check stop early?', a: 'Yes, all three ways end at the first value that is in the wrong place. For a tree that is right, every node has to be seen, because the last one could be the mistake.' },
  ],
  related: ['search-in-a-search-tree', 'insert-into-a-search-tree', 'balanced-search-tree-from-a-sorted-list'],
}
