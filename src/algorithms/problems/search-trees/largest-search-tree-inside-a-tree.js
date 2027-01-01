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
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// A place and everything below it
const below = (kids, i) => (i === null ? [] : [i, ...below(kids, kids[i][0]), ...below(kids, kids[i][1])])
const nodes = (n) => (n === 1 ? '1 node' : `${n} nodes`)
// The first node of a branch that breaks the rule, and the node above it whose rule it breaks
const faultIn = (cells, kids, i, low = null, high = null) => {
  if (i === null) return null
  const x = cells[i]
  if (low !== null && x <= cells[low]) return { at: i, by: low, side: 'right' }
  if (high !== null && x >= cells[high]) return { at: i, by: high, side: 'left' }
  return faultIn(cells, kids, kids[i][0], low, i) ?? faultIn(cells, kids, kids[i][1], i, high)
}

export default {
  rank: 489,
  title: 'The largest branch that is still in order',
  also: ['largest BST in a binary tree', 'largest binary search tree subtree', 'biggest search tree inside a tree'],
  level: 'hard',
  sections: ['binary-trees'],
  tags: ['tree', 'depth-first search', 'recursion'],
  topics: ['bst', 'trees'],
  about: 'A tree was once a search tree, then numbers got mixed up. Find the largest branch in which you can still search.',

  task: [
    'The index of an archive is a binary tree with a number in every node. Once it was a search tree. Then some cards were put back in the wrong place, and now a search can miss its goal.',
    'A branch is one node together with everything that hangs below it, down to the last leaf. A branch is in order if for each of its nodes all numbers on the left are smaller and all on the right are larger. Equal numbers are not in order.',
    'You get the tree by its `root`. Return how many nodes the largest branch has that is in order, and 0 for an empty tree. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'largestBranch',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 11 } },
    gives: 'int',
  },
  examples: [
    { in: { root: [50, 20, 70, 10, 40, 60, null, null, null, 30, 45, null, null, 15, 35] }, out: 5, why: '15 hangs on the right of 20, though it is smaller. That spoils the branches of 20 and of 50. The branch of 40 is in order: 40, 30, 45, 15 and 35.' },
    { in: { root: [5, 3, 8, 1, 4, null, 9] }, out: 6, why: 'The whole tree is in order.' },
    { in: { root: [7, 7, 7] }, out: 1, why: 'Equal numbers are not in order. Only the single leaves are left.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Checking the branch of every node from scratch looks at deep nodes again and again.' },
    { is: 'At most 500 levels', so: 'So deep a recursion may go, and no deeper. All four languages can do that.', met: ({ root }) => height(root) === 500 },
    { is: 'Numbers between 0 and 1,000,000,000', so: 'The same number may stand in several nodes.' },
  ],
  hints: [
    'It is not enough to compare a node with its two children. Which numbers of the left side do you have to know to be sure that all of them are smaller?',
    'If both sides of a node are in order, two numbers decide about the node: the largest on the left and the smallest on the right. Who could tell you these?',
    'There is another way to see it. Read the tree from left to right. Where in this row do the numbers of a branch stand, and what does the row look like there if the branch is in order?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'index of the archive' } },
    *steps({ root }) {
      const kids = kidsOf(root), at = (x) => root.indexOf(x)
      yield { say: 'In a search tree smaller numbers hang on the left and larger ones on the right. Here some cards were mixed up.', tree: { cells: root, tone: {} } }
      yield { say: '15 is smaller than 30 and hangs on its left. Between these two all is well.', tree: { cells: root, tone: { good: [at(30), at(15)] } } }
      yield { say: 'But 15 also hangs on the right of 20, and there all numbers have to be larger than 20.', tree: { cells: root, tone: { now: [at(20)], bad: [at(15)], pair: [at(40), at(30)] } } }
      yield { say: 'So the branch of 20 is not in order. Neither is the branch of 50, because it holds the same fault.', tree: { cells: root, tone: { bad: [0, ...below(kids, at(20))] } } }
      yield { say: 'The branch of 70 is in order. It has 2 nodes.', tree: { cells: root, tone: { good: below(kids, at(70)) } } }
      yield { say: 'The branch of 40 is in order too, as the 20 is not part of it. It has 5 nodes, and that is the answer.', tree: { cells: root, tone: { good: below(kids, at(40)) } } }
    },
  },
  cases: [
    { name: 'Empty tree', in: { root: [] } },
    { name: 'One node', in: { root: [0] } },
    { name: 'Both children on the wrong side', in: { root: [5, 9, 1] } },
    { name: 'Fault deep on the right of the root', in: { root: [40, 20, 60, 10, 30, 50, 70, null, null, null, null, 35] } },
    { name: 'Fault deep on the left of the root', in: { root: [40, 20, 60, 10, 30, null, null, null, null, null, 45] } },
    { name: 'An equal number far below', in: { root: [30, 10, 40, null, 20, null, null, null, 30] } },
    { name: 'An equal number right below', in: { root: [20, 10, 30, null, null, 30] } },
    { name: 'Only the root is wrong', in: { root: [90, 20, 60, 10, 30, 50, 70, null, null, null, null, null, null, 65] } },
    { name: 'Smallest and largest number', in: { root: [500, 0, 1000000000] } },
    { name: 'A thin branch, right in the middle', in: { root: [1, 9, null, 5, null, 7, null, 6, null, 4] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 11)) {
    let x = 0
    const values = r.list(n, () => { x += r.int(1, n > 100 ? 9000 : 9); return x })
    for (let k = n > 100 ? n >> 7 : r.int(0, 2); k > 0 && n > 1; k--) { const [a, b] = [r.int(0, n - 1), r.int(0, n - 1)]; if (r.chance(0.2)) values[a] = values[b]; else [values[a], values[b]] = [values[b], values[a]] }
    return { root: treeFrom(values, r.int) }
  },
  // A branch of up to 483 nodes leads down to a part with 17 levels. The one fault is the node that a check reaches last.
  worst(n) {
    const long = Math.min(483, n >> 3), values = Array.from({ length: n }, (_, i) => i + 1)
    values[n - 1 - long] = 0
    return { root: treeFrom(values, (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)) }
  },

  approaches: [
    {
      id: 'check-each-branch',
      name: 'Check the branch of every node',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'One check can look at the whole branch. A node can be looked at again for each node above it whose branch has a fault, and that can be all h levels.',
      idea: [
        'Start at the root and check its branch. On the way down carry two borders: each number has to lie between them. Going left, the node becomes the upper border, going right, it becomes the lower one.',
        'If all numbers keep to their borders, the branch is in order. Count its nodes. Nothing below it can be larger, so do not look further down there.',
        'If there is a fault, the branch is out. Try the left and the right child in the same way.',
      ],
      right: 'The two borders of a node are the nearest numbers above it that limit it, so they stand for all the nodes above. If every number lies between its borders, every node has the smaller ones on its left and the larger ones on its right. All branches are tried, except those inside a branch that is in order, and they are smaller.',
      use: 'When faults are rare or lie high up, or to check a single branch. For a fault deep down it repeats most of its work.',
      views: { tree: { type: 'tree', label: 'tree, the branch that is checked in blue' } },
      *steps({ root }) {
        const kids = kidsOf(root), waiting = root.length ? [0] : [], out = []
        let best = 0, good = []
        while (waiting.length) {
          const i = waiting.pop(), branch = below(kids, i), fault = faultIn(root, kids, i)
          if (fault) {
            out.push(i)
            for (const k of [kids[i][1], kids[i][0]]) if (k !== null) waiting.push(k)
            yield { at: ['check', 'fault'], say: `Branch of ${root[i]}: ${root[fault.at]} hangs on the ${fault.side} of ${root[fault.by]} and is ${root[fault.at] === root[fault.by] ? 'equal' : fault.side === 'right' ? 'smaller' : 'larger'}. Not in order, so try the children of ${root[i]}.`, vars: { best }, tree: { cells: root, tone: { gone: out.filter((k) => k !== i && k !== fault.by), pair: branch.filter((k) => k !== fault.at && k !== fault.by), now: [fault.by], bad: [fault.at] } } }
          } else {
            const more = branch.length > best
            if (more) { best = branch.length; good = branch }
            yield { at: ['check', 'best'], say: `Branch of ${root[i]}: every number keeps to its borders. ${branch.length === 1 ? 'It has 1 node' : `It has ${branch.length} nodes`}${more ? ', the most so far.' : `, not more than ${best}.`}`, vars: { best }, tree: { cells: root, tone: { gone: out, good: branch } } }
          }
        }
        yield { at: 'done', say: root.length ? `Nothing is left to try. The largest branch in order has ${nodes(best)}.` : 'The tree is empty, so the answer is 0.', vars: { best }, tree: { cells: root, tone: { good } } }
        return best
      },
      code: {
        python: `
def largest_branch(root):
    best = 0
    waiting = [root]
    while waiting:
        node = waiting.pop()
        if not node:
            continue
        size = count(node, -1, 1_000_000_001)    #@ check
        if size < 0:
            waiting += [node.right, node.left]   #@ fault
        else:
            best = max(best, size)               #@ best
    return best                                  #@ done


def count(node, low, high):
    if not node:
        return 0
    if not low < node.value < high:
        return -1
    left = count(node.left, low, node.value)
    if left < 0:
        return -1
    right = count(node.right, node.value, high)
    return -1 if right < 0 else left + right + 1
`,
        js: `
function largestBranch(root) {
  let best = 0;
  const waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (!node) continue;
    const size = count(node, -1, 1000000001);    //@ check
    if (size < 0) waiting.push(node.right, node.left);   //@ fault
    else best = Math.max(best, size);            //@ best
  }
  return best;                                   //@ done
}

function count(node, low, high) {
  if (!node) return 0;
  if (node.value <= low || node.value >= high) return -1;
  const left = count(node.left, low, node.value);
  if (left < 0) return -1;
  const right = count(node.right, node.value, high);
  return right < 0 ? -1 : left + right + 1;
}
`,
        java: `
import java.util.*;

class Solution {
  static int largestBranch(TreeNode root) {
    int best = 0;
    Deque<TreeNode> waiting = new ArrayDeque<>();
    if (root != null) waiting.push(root);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      int size = count(node, -1, 1000000001);    //@ check
      if (size < 0) {
        if (node.right != null) waiting.push(node.right);   //@ fault
        if (node.left != null) waiting.push(node.left);     //@ fault
      } else {
        best = Math.max(best, size);             //@ best
      }
    }
    return best;                                 //@ done
  }

  static int count(TreeNode node, int low, int high) {
    if (node == null) return 0;
    if (node.value <= low || node.value >= high) return -1;
    int left = count(node.left, low, node.value);
    if (left < 0) return -1;
    int right = count(node.right, node.value, high);
    return right < 0 ? -1 : left + right + 1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countNodes(TreeNode* node, int low, int high) {
  if (!node) return 0;
  if (node->value <= low || node->value >= high) return -1;
  int left = countNodes(node->left, low, node->value);
  if (left < 0) return -1;
  int right = countNodes(node->right, node->value, high);
  return right < 0 ? -1 : left + right + 1;
}

int largestBranch(TreeNode* root) {
  int best = 0;
  vector<TreeNode*> waiting = {root};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (!node) continue;
    int size = countNodes(node, -1, 1000000001);   //@ check
    if (size < 0) {
      waiting.push_back(node->right);            //@ fault
      waiting.push_back(node->left);             //@ fault
    } else {
      best = max(best, size);                    //@ best
    }
  }
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'report-three-numbers',
      name: 'Let every branch report size, smallest and largest',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is visited once, asks its two sides and compares two numbers. Only the calls on the way down are open at the same time, at most h.',
      idea: [
        'Work from the leaves to the top. Every branch reports three numbers to the node above: how many nodes it has, its smallest and its largest number.',
        'A node is in order with its sides if the largest on the left is smaller than it and the smallest on the right is larger. Then it adds up the sizes and reports for itself.',
        'Two reports are special. An empty side reports values that disturb nobody: a huge smallest and a tiny largest number. A branch with a fault reports the opposite, so that every node above it fails too.',
      ],
      right: 'If the largest number on the left is smaller than the node, all on the left are. The same holds on the right with the smallest. Together with two sides that are in order this is all that the rule asks for. And if one side has a fault, no node above can be in order, which is what the special report brings about.',
      use: 'As the usual way for questions about branches: decide what a branch has to tell the node above, and one walk is enough.',
      views: { tree: { type: 'tree', label: 'tree, below a node its smallest and largest' } },
      *steps({ root }) {
        const kids = kidsOf(root), told = {}, done = [], broken = []
        let best = 0
        const answer = (i) => (i === null ? { size: 0 } : told[i])
        const shown = () => Object.fromEntries(Object.entries(told).filter(([, t]) => !t.used).map(([i, t]) => [i, t.size < 0 ? 'fault' : t.size === 1 ? t.low : `${t.low}-${t.high}`]))
        const order = [], waiting = root.length ? [0] : []
        while (waiting.length) { const i = waiting.pop(); order.unshift(i); for (const k of kids[i]) if (k !== null) waiting.push(k) }
        if (!root.length) yield { at: 'empty', say: 'The tree is empty. Its report has size 0.', vars: { best }, tree: { cells: root, kids } }
        for (const i of order) {
          const [l, r] = kids[i], a = answer(l), b = answer(r), x = root[i], sides = [l, r].filter((k) => k !== null)
          const why = a.size < 0 || b.size < 0 ? `One side of ${x} has reported a fault, so ${x} reports a fault as well.`
            : a.size && a.high >= x ? `${x}: the largest on the left is ${a.high}, and that is not smaller. Report a fault.`
              : b.size && b.low <= x ? `${x}: the smallest on the right is ${b.low}, and that is not larger. Report a fault.` : null
          for (const k of sides) told[k].used = true
          if (why) { told[i] = { size: -1 }; broken.push(i) } else {
            told[i] = { size: a.size + b.size + 1, low: a.size ? a.low : x, high: b.size ? b.high : x }
            best = Math.max(best, told[i].size)
          }
          const { size, low, high } = told[i], tests = [a.size ? `${a.high} < ${x}` : '', b.size ? `${x} < ${b.low}` : ''].filter(Boolean).join(' and ')
          yield { at: why ? ['test', 'fault'] : ['test', 'report'], say: why ?? (sides.length ? `${tests}, so the branch of ${x} is in order. It reports ${nodes(size)}, from ${low} to ${high}.` : `${x} is a leaf. It reports 1 node, and ${x} is smallest and largest at once.`), vars: { size: Math.max(size, 0), best }, tree: { cells: root, kids, notes: shown(), tone: { kept: done.filter((k) => !broken.includes(k) && !sides.includes(k)), bad: broken.filter((k) => k !== i), pair: sides.filter((k) => !broken.includes(k)), now: [i] } } }
          done.push(i)
        }
        yield { at: 'done', say: `The root has its report. The largest size that came up without a fault was ${best}.`, vars: { best }, tree: { cells: root, kids, notes: {}, tone: { bad: broken, kept: done.filter((k) => !broken.includes(k)) } } }
        return best
      },
      code: {
        python: `
HUGE = 2_000_000_000

def largest_branch(root):
    best = 0

    def report(node):
        nonlocal best
        if not node:
            return 0, HUGE, -1                   #@ empty
        size, low, left_high = report(node.left)
        right_size, right_low, high = report(node.right)
        if left_high < node.value < right_low:   #@ test
            size += right_size + 1               #@ report
            best = max(best, size)               #@ report
            return size, min(low, node.value), max(high, node.value)   #@ report
        return 0, -1, HUGE                       #@ fault

    report(root)
    return best                                  #@ done
`,
        js: `
const HUGE = 2000000000;

function largestBranch(root) {
  let best = 0;
  function report(node) {
    if (!node) return [0, HUGE, -1];             //@ empty
    const [leftSize, low, leftHigh] = report(node.left);
    const [rightSize, rightLow, high] = report(node.right);
    if (leftHigh < node.value && node.value < rightLow) {   //@ test
      const size = leftSize + rightSize + 1;     //@ report
      best = Math.max(best, size);               //@ report
      return [size, Math.min(low, node.value), Math.max(high, node.value)];   //@ report
    }
    return [0, -1, HUGE];                        //@ fault
  }
  report(root);
  return best;                                   //@ done
}
`,
        java: `
class Solution {
  static final int HUGE = 2000000000;
  static int best;

  static int largestBranch(TreeNode root) {
    best = 0;
    report(root);
    return best;                                 //@ done
  }

  // size, smallest, largest
  static int[] report(TreeNode node) {
    if (node == null) return new int[] {0, HUGE, -1};   //@ empty
    int[] left = report(node.left), right = report(node.right);
    if (left[2] < node.value && node.value < right[1]) {   //@ test
      int size = left[0] + right[0] + 1;         //@ report
      best = Math.max(best, size);               //@ report
      int low = Math.min(left[1], node.value), high = Math.max(right[2], node.value);   //@ report
      return new int[] {size, low, high};        //@ report
    }
    return new int[] {0, -1, HUGE};              //@ fault
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

const int HUGE_VALUE = 2000000000;
struct Report { int size, low, high; };

Report report(TreeNode* node, int& best) {
  if (!node) return {0, HUGE_VALUE, -1};         //@ empty
  Report left = report(node->left, best), right = report(node->right, best);
  if (left.high < node->value && node->value < right.low) {   //@ test
    int size = left.size + right.size + 1;       //@ report
    best = max(best, size);                      //@ report
    return {size, min(left.low, node->value), max(right.high, node->value)};   //@ report
  }
  return {0, -1, HUGE_VALUE};                    //@ fault
}

int largestBranch(TreeNode* root) {
  int best = 0;
  report(root, best);
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'rising-stretch',
      name: 'Read from left to right, see where the row rises',
      time: 'O(n)', space: 'O(h)',
      cost: 'One walk with a single comparison for each node. Besides the open calls only four numbers are kept, and no report goes up.',
      idea: [
        'Read the tree from left to right: left side, node, right side. The nodes of one branch are read directly after each other, so in this row a branch is a stretch without gaps.',
        'A branch is in order exactly if its numbers rise in this stretch. So remember where the current rising stretch began: `start`. If a number is not larger than the one before it, a new stretch begins there.',
        'Before a branch is read, note how many numbers were read so far: that is where it begins. When it is finished and `start` is not behind this place, the whole branch rises. Its size is what was read since.',
      ],
      right: 'In a row that rises, everything read before a node is smaller and everything after it is larger. So each node of the branch has the smaller ones on its left and the larger ones on its right. If the stretch does not rise somewhere, two numbers that follow each other are in the wrong order, and one of them hangs below the other on the wrong side.',
      use: 'When you want the shortest code. It also shows why the walk from left to right is the first thing to try with a search tree.',
      views: { tree: { type: 'tree', label: 'tree' }, row: { type: 'row', label: 'numbers read from left to right', bars: true } },
      *steps({ root }) {
        const kids = kidsOf(root), row = [], read = []
        let best = 0, start = 0, good = []
        const cells = () => row.map((i) => root[i])
        const visit = function* (i) {
          if (i === null) return
          const [l, r] = kids[i], begin = row.length, x = root[i]
          yield* visit(l)
          const last = row.length ? root[row.at(-1)] : null, breaks = last !== null && x <= last
          if (breaks) start = row.length
          row.push(i)
          yield { at: ['read', 'compare', ...(breaks ? ['fall'] : [])], say: last === null ? `The leftmost number is ${x}. The first rising stretch begins at place 0.` : breaks ? `Read ${x}. It is not larger than ${last}, so a new rising stretch begins here, at place ${start}.` : `Read ${x}. It is larger than ${last}, the row goes on rising.`, vars: { start, best }, tree: { cells: root, kids, tone: { kept: [...read], now: [i] } }, row: { cells: cells(), at: { start }, tone: { now: [row.length - 1] } } }
          read.push(i)
          yield* visit(r)
          const end = row.length - 1, size = end - begin + 1, rises = start <= begin, more = rises && size > best, branch = below(kids, i), places = branch.map((k) => row.indexOf(k))
          if (more) { best = size; good = branch }
          const where = size === 1 ? `place ${end}` : `places ${begin} to ${end}`
          yield { at: rises ? ['test', 'best'] : 'test', say: rises ? `The branch of ${x} is finished: ${where}. It rises from start to end, so it is in order, with ${nodes(size)}.` : `The branch of ${x} is finished: ${where}. But the row rises only from place ${start} on. Not in order.`, vars: { start, best }, tree: { cells: root, kids, tone: { kept: read.filter((k) => !branch.includes(k)), [rises ? 'good' : 'bad']: branch } }, row: { cells: cells(), at: { start }, tone: { [rises ? 'good' : 'bad']: places } } }
        }
        yield* visit(root.length ? 0 : null)
        yield { at: 'done', say: root.length ? `All branches are finished. The largest one that rises has ${nodes(best)}.` : 'The tree is empty, so the answer is 0.', vars: { best }, tree: { cells: root, kids, tone: { good } }, row: { cells: cells(), at: {}, tone: { good: good.map((k) => row.indexOf(k)) } } }
        return best
      },
      code: {
        python: `
def largest_branch(root):
    best = count = start = 0
    last = -1

    def visit(node):
        nonlocal best, count, start, last
        if not node:
            return
        begin = count
        visit(node.left)
        if node.value <= last:                   #@ compare
            start = count                        #@ fall
        last = node.value                        #@ read
        count += 1                               #@ read
        visit(node.right)
        if start <= begin:                       #@ test
            best = max(best, count - begin)      #@ best

    visit(root)
    return best                                  #@ done
`,
        js: `
function largestBranch(root) {
  let best = 0, count = 0, start = 0, last = -1;
  function visit(node) {
    if (!node) return;
    const begin = count;
    visit(node.left);
    if (node.value <= last) start = count;       //@ fall compare
    last = node.value;                           //@ read
    count++;                                     //@ read
    visit(node.right);
    if (start <= begin) {                        //@ test
      best = Math.max(best, count - begin);      //@ best
    }
  }
  visit(root);
  return best;                                   //@ done
}
`,
        java: `
class Solution {
  static int best, count, start, last;

  static int largestBranch(TreeNode root) {
    best = count = start = 0;
    last = -1;
    visit(root);
    return best;                                 //@ done
  }

  static void visit(TreeNode node) {
    if (node == null) return;
    int begin = count;
    visit(node.left);
    if (node.value <= last) start = count;       //@ fall compare
    last = node.value;                           //@ read
    count++;                                     //@ read
    visit(node.right);
    if (start <= begin) {                        //@ test
      best = Math.max(best, count - begin);      //@ best
    }
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

struct Walk {
  int best = 0, count = 0, start = 0, last = -1;

  void visit(TreeNode* node) {
    if (!node) return;
    int begin = count;
    visit(node->left);
    if (node->value <= last) start = count;      //@ fall compare
    last = node->value;                          //@ read
    count++;                                     //@ read
    visit(node->right);
    if (start <= begin) {                        //@ test
      best = max(best, count - begin);           //@ best
    }
  }
};

int largestBranch(TreeNode* root) {
  Walk walk;
  walk.visit(root);
  return walk.best;                              //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Compares every node only with its two children',
      js: `
function largestBranch(root) {
  let best = 0;
  function size(node) {
    if (!node) return 0;
    const left = size(node.left), right = size(node.right);
    if (left < 0 || right < 0) return -1;
    if (node.left && node.left.value >= node.value) return -1;
    if (node.right && node.right.value <= node.value) return -1;
    best = Math.max(best, left + right + 1);
    return left + right + 1;
  }
  size(root);
  return best;
}
`,
    },
    {
      name: 'Leaves out the nodes that do not fit and counts the rest',
      js: `
function largestBranch(root) {
  let best = 0;
  function fitting(node, low, high) {
    if (!node || node.value <= low || node.value >= high) return 0;
    return 1 + fitting(node.left, low, node.value) + fitting(node.right, node.value, high);
  }
  function go(node) {
    if (!node) return;
    best = Math.max(best, fitting(node, -1, 1000000001));
    go(node.left);
    go(node.right);
  }
  go(root);
  return best;
}
`,
    },
    {
      name: 'Lets equal numbers pass',
      js: `
function largestBranch(root) {
  let best = 0, count = 0, start = 0, last = -1;
  function visit(node) {
    if (!node) return;
    const begin = count;
    visit(node.left);
    if (node.value < last) start = count;
    last = node.value;
    count++;
    visit(node.right);
    if (start <= begin) best = Math.max(best, count - begin);
  }
  visit(root);
  return best;
}
`,
    },
    {
      name: 'Takes the longest rising stretch, whether it is a branch or not',
      js: `
function largestBranch(root) {
  let best = 0, run = 0, last = -1;
  function visit(node) {
    if (!node) return;
    visit(node.left);
    run = node.value > last ? run + 1 : 1;
    best = Math.max(best, run);
    last = node.value;
    visit(node.right);
  }
  visit(root);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the children', text: 'A number deep on the right can be right for its parent and still be too small for a node far above. Every node has to fit to all nodes above it.', wrong: 'Compares every node only with its two children', shows: { root: [10, 5, 20, null, null, 8] } },
    { title: 'Leaving out the disturbing nodes', text: 'A branch always goes down to the last leaf. If one node in it does not fit, the whole branch is out, and you may not cut the node off.', wrong: 'Leaves out the nodes that do not fit and counts the rest', shows: { root: [4, 2, 6, 1, 5] } },
    { title: 'Treating a twin as in order', text: 'Two cards with the same number below each other break the rule here. So a new stretch begins as soon as a number is not larger than the last one, also when both are the same.', wrong: 'Lets equal numbers pass', shows: { root: [3, 3] } },
    { title: 'Forgetting that the stretch has to be a branch', text: 'The row can rise over the end of one branch into the next one. Only stretches that hold a node and all that hangs below it count.', wrong: 'Takes the longest rising stretch, whether it is a branch or not', shows: { root: [2, 3, 4] } },
  ],
  questions: [
    { q: 'Why does an empty side report a huge smallest number?', a: 'So that no extra case is needed. The test asks whether the smallest number on the right is larger than the node. For an empty side that has to come out as yes, whatever the node holds.' },
    { q: 'Is there always a branch in order?', a: 'Yes, as soon as the tree has a node. A single leaf has nothing on its left and nothing on its right, so it is always in order.' },
    { q: 'What if I need the branch itself?', a: 'Keep the node together with its size whenever a new best one is found. In both quick approaches this is one more line.' },
    { q: 'How does the task change if nodes may be cut off?', a: 'Then a connected part counts that need not go down to the leaves. For each node you would have to know how many nodes below still fit between two borders, and the simple reports are no longer enough.' },
    { q: 'What use is the row from left to right in other tasks?', a: 'In a search tree it is sorted. So a question about the tree often turns into a question about a sorted list: is it right, which is the k-th, which two are next to each other.' },
  ],
  related: ['is-it-a-search-tree', 'two-values-in-the-wrong-place', 'balance-number-of-every-node', 'smallest-difference-in-a-search-tree'],
}
