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
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
const real = (cells) => cells.map((_, i) => i).filter((i) => cells[i] !== null)
// The parcels as points on a scale, with the range as a band
const scale = (cells, tone, low, high) => {
  const all = real(cells).map((i) => cells[i]), on = {}
  for (const [name, list] of Object.entries(tone)) on[name] = list.map((i) => cells[i])
  return { from: Math.min(low, ...all), to: Math.max(high, ...all), points: all, tone: on, span: { taken: [low, high, 'good'] } }
}
// A place and everything below it
const below = (kids, i) => (i === null ? [] : [i, ...below(kids, kids[i][0]), ...below(kids, kids[i][1])])

export default {
  rank: 483,
  title: 'Sum of a range in a search tree',
  also: ['range sum of BST', 'sum of BST nodes in a range', 'add up a part of a search tree'],
  level: 'easy',
  tags: ['tree', 'depth-first search', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Parcels hang in a search tree by weight. How much do all of them weigh together that are neither too light nor too heavy?',

  task: [
    'The parcels of a depot are kept in a search tree by their weight in grams: at every node the lighter ones hang on the left, the heavier ones on the right. No two have the same weight.',
    'A cargo bike takes every parcel that weighs at least `low` and at most `high` grams. You get the `root` of the tree and these two bounds. Return what the parcels on the bike weigh together. If none fits, that is 0. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'weightBetween',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 11 },
      low: { type: 'int', label: 'Lowest weight, low', min: 0, max: 1000000000 },
      high: { type: 'int', label: 'Highest weight, high', min: 0, max: 1000000000 },
    },
    gives: 'long',
    valid({ root, low, high }) {
      const odd = misplaced(root)
      if (odd !== undefined) return `Search tree: ${odd} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
      return low > high ? 'The lowest weight must not be above the highest one.' : undefined
    },
  },
  examples: [
    { in: { root: [50, 24, 78, 10, 36, 60, 92, null, null, 30, 44], low: 30, high: 62 }, out: 220, why: '30 + 36 + 44 + 50 + 60. The parcel with 24 g is too light, but 30, 36 and 44 hang below it.' },
    { in: { root: [50, 24, 78, 10, 36, 60, 92, null, null, 30, 44], low: 61, high: 77 }, out: 0, why: 'No parcel weighs between 61 and 77 g.' },
    { in: { root: [8, 5, null, 2], low: 0, high: 8 }, out: 15, why: 'All three fit. The 8 is exactly as heavy as allowed.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Often only a few parcels fit. Whoever looks at all 100,000 for them has done nearly everything in vain.' },
    { is: 'At most 500 levels', so: 'The way down to the edge of the range has at most 500 nodes.', met: ({ root }) => height(root) === 500 },
    { is: 'Different weights between 0 and 1,000,000,000', so: 'Three heavy parcels are enough for a sum that no longer fits into 32 bits. In Java and C++ the sum needs 64 bits.' },
  ],
  hints: [
    'Which nodes do you look at if you do not use the order of the tree at all? That already gives the right answer.',
    'You stand at a parcel that is lighter than `low`. What do you know about everything that hangs on its left? And what about its right side?',
    'A node that does not count itself can still have fitting ones below it. So decide three things on their own: does it count, is the left side worth a look, is the right side?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'parcels in the tree' }, scale: { type: 'line', label: 'the same parcels by weight' } },
    *steps({ root, low, high }) {
      const all = real(root), fit = all.filter((i) => root[i] >= low && root[i] <= high), draw = (say, tone = {}) => ({ say, tree: { cells: root, tone }, scale: scale(root, tone, low, high) })
      yield draw('Nine parcels hang in a search tree, sorted by their weight in grams.')
      yield draw('The cargo bike takes all from 30 to 62 g. On the scale that is the marked piece.', { now: fit })
      yield draw('30 g is exactly the lower bound. The bounds belong to the range, so this parcel is taken too.', { now: fit.filter((i) => root[i] !== 30), good: [root.indexOf(30)] })
      yield draw('24 g is too light and 78 g too heavy. They stay, although parcels that fit hang below them.', { now: fit, bad: [root.indexOf(24), root.indexOf(78)] })
      yield draw('Add up the weights, not the number of parcels: 30 + 36 + 44 + 50 + 60. The answer is 220.', { good: fit })
    },
  },
  cases: [
    { name: 'No parcels', in: { root: [], low: 1, high: 5 } },
    { name: 'One parcel, both bounds equal', in: { root: [7], low: 7, high: 7 } },
    { name: 'All too heavy', in: { root: [40, 20, 60], low: 1, high: 9 } },
    { name: 'All too light', in: { root: [40, 20, 60], low: 61, high: 90 } },
    { name: 'A sum beyond 32 bits', in: { root: [999999999, 999999998, 1000000000], low: 0, high: 1000000000 } },
    { name: 'The only one that fits hangs far down', in: { root: [90, 10, null, null, 80, 20, null, null, 50], low: 40, high: 60 } },
    { name: 'The bounds are parcels', in: { root: [50, 25, 75, 12, 37, 62, 87], low: 25, high: 62 } },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3, null, 4, null, 5], low: 2, high: 4 } },
    { name: 'Only weights of 0', in: { root: [5, 0, 9], low: 0, high: 0 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 11)) {
    const least = n > 100 ? 100 : 1, most = n > 100 ? 9000 : 9
    let x = r.int(0, 5)
    const sorted = r.list(n, () => { x += r.int(least, most); return x }), [a, b] = [r.int(0, x + 3), r.int(0, x + 3)]
    return { root: treeFrom(sorted, r.int), low: Math.min(a, b), high: Math.max(a, b) }
  },
  // The heaviest parcels form a branch of up to 483 nodes, the rest hangs below it in 17 levels. The range lies in the middle of it.
  worst(n) {
    const long = Math.min(483, n >> 3), third = Math.floor(n / 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), low: 3 * third, high: 6 * third }
  },

  approaches: [
    {
      id: 'look-at-every-parcel',
      name: 'Look at every parcel',
      time: 'O(n)', space: 'O(h)',
      cost: 'All n parcels are taken from the pile once and compared with two bounds. The pile holds at most one waiting branch for each level.',
      idea: [
        'Go through the whole tree with a pile of nodes that still have to be looked at. It begins with the root.',
        'Take a node from the pile. If its weight lies between `low` and `high`, add it to the sum. Then put both children on the pile, whatever the weight was.',
      ],
      right: 'Every child gets onto the pile when its parent is taken off, so each node has its turn exactly once. The comparison is the rule of the task, so exactly the parcels that fit are added.',
      use: 'For a binary tree without order. There a parcel that fits can hang anywhere, and all of them have to be looked at.',
      views: { tree: { type: 'tree', label: 'tree' }, scale: { type: 'line', label: 'parcels by weight' } },
      *steps({ root, low, high }) {
        const kids = kidsOf(root), waiting = root.length ? [0] : [], good = [], bad = []
        let sum = 0
        const draw = (at, say, now = []) => ({ at, say, vars: { sum }, tree: { cells: root, kids, tone: { good, bad, now } }, scale: scale(root, { good, bad, now }, low, high) })
        yield draw('start', root.length ? `Add up the parcels from ${low} to ${high} g. Look at one after the other, starting with the root.` : 'There are no parcels at all.')
        while (waiting.length) {
          const i = waiting.pop(), x = root[i], fits = x >= low && x <= high
          for (const k of [kids[i][1], kids[i][0]]) if (k !== null) waiting.push(k)
          if (fits) sum += x
          yield draw(fits ? ['fits', 'both'] : 'both', `${x} g ${fits ? `fits, the sum is ${sum}` : `is too ${x < low ? 'light' : 'heavy'}, it does not count`}. ${kids[i].some((k) => k !== null) ? 'Look at everything below it as well.' : 'Nothing hangs below it.'}`, [i])
          ;(fits ? good : bad).push(i)
        }
        yield draw('done', `All ${good.length + bad.length} parcels were looked at, and ${good.length} of them fit. Together they weigh ${sum} g.`)
        return sum
      },
      code: {
        python: `
def weight_between(root, low, high):
    total = 0                                    #@ start
    waiting = [root]                             #@ start
    while waiting:
        node = waiting.pop()
        if not node:
            continue
        if low <= node.value <= high:
            total += node.value                  #@ fits
        waiting.append(node.right)               #@ both
        waiting.append(node.left)                #@ both
    return total                                 #@ done
`,
        js: `
function weightBetween(root, low, high) {
  let sum = 0;                                   //@ start
  const waiting = [root];                        //@ start
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (!node) continue;
    if (low <= node.value && node.value <= high) {
      sum += node.value;                         //@ fits
    }
    waiting.push(node.right);                    //@ both
    waiting.push(node.left);                     //@ both
  }
  return sum;                                    //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static long weightBetween(TreeNode root, int low, int high) {
    long sum = 0;                                //@ start
    Deque<TreeNode> waiting = new ArrayDeque<>();
    if (root != null) waiting.push(root);        //@ start
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      if (low <= node.value && node.value <= high) {
        sum += node.value;                       //@ fits
      }
      if (node.right != null) waiting.push(node.right);   //@ both
      if (node.left != null) waiting.push(node.left);     //@ both
    }
    return sum;                                  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long weightBetween(TreeNode* root, int low, int high) {
  long long sum = 0;                             //@ start
  vector<TreeNode*> waiting = {root};            //@ start
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (!node) continue;
    if (low <= node->value && node->value <= high) {
      sum += node->value;                        //@ fits
    }
    waiting.push_back(node->right);              //@ both
    waiting.push_back(node->left);               //@ both
  }
  return sum;                                    //@ done
}
`,
      },
    },
    {
      id: 'leave-out-branches',
      name: 'Leave out branches that lie outside the range',
      time: 'O(h + k)', space: 'O(h)',
      cost: 'The k parcels that fit are looked at once each. Others are only met along the two edges of the range, and that is at most two ways down with h nodes each.',
      idea: [
        'The walk is the same as before, but both children no longer go onto the pile in every case.',
        'Lighter parcels hang on the left. That side is worth a look only if the node is heavier than `low`. If it is as light as `low` or lighter, nothing on its left can fit.',
        'Heavier parcels hang on the right. That side is worth a look only if the node is lighter than `high`.',
      ],
      right: 'A branch is left out in two cases only: it hangs on the left of a node of at most `low`, so all of it is lighter than `low`, or on the right of a node of at least `high`, so all of it is heavier than `high`. No parcel in it could count. All the others are looked at as before, so the sum is the same.',
      use: 'For every question about a range in a search tree: a sum, a count, a list. The narrower the range, the more is saved.',
      views: { tree: { type: 'tree', label: 'tree' }, scale: { type: 'line', label: 'parcels by weight' } },
      *steps({ root, low, high }) {
        const kids = kidsOf(root), waiting = root.length ? [0] : [], good = [], bad = [], gone = []
        let sum = 0
        const draw = (at, say, now = []) => ({ at, say, vars: { sum }, tree: { cells: root, kids, tone: { good, bad, gone, now } }, scale: scale(root, { good, bad, gone, now }, low, high) })
        yield draw('start', root.length ? `Add up the parcels from ${low} to ${high} g, but skip every branch in which none can fit.` : 'There are no parcels at all.')
        while (waiting.length) {
          const i = waiting.pop(), x = root[i], [l, r] = kids[i], fits = x >= low && x <= high, said = []
          if (fits) sum += x
          if (x < high && r !== null) waiting.push(r)
          if (x > low && l !== null) waiting.push(l)
          said.push(fits ? `${x} g fits, the sum is ${sum}.` : `${x} g is too ${x < low ? 'light' : 'heavy'}.`)
          const skipLeft = x <= low && l !== null, skipRight = x >= high && r !== null
          if (skipLeft) said.push(`On its left all are lighter still, so leave that side out.${r === null ? '' : ' Go right.'}`)
          else if (skipRight) said.push(`On its right all are heavier still, so leave that side out.${l === null ? '' : ' Go left.'}`)
          else if (l === null && r === null) said.push('Nothing hangs below it.')
          else if (l !== null && r !== null) said.push('Both sides may hold more that fit.')
          else said.push(`Only the ${l === null ? 'right' : 'left'} side has parcels, and some of them may fit.`)
          const marks = [...(fits ? ['fits'] : []), ...(x < high && !skipLeft ? ['right'] : []), ...(x > low && !skipRight ? ['left'] : []), ...(skipLeft ? ['right'] : []), ...(skipRight ? ['left'] : [])]
          if (skipLeft) gone.push(...below(kids, l))
          if (skipRight) gone.push(...below(kids, r))
          yield draw([...new Set(marks)], said.join(' '), [i])
          ;(fits ? good : bad).push(i)
        }
        yield draw('done', `${good.length === 1 ? 'The only parcel that fits weighs' : `Together the ${good.length} parcels that fit weigh`} ${sum} g. ${gone.length ? `${gone.length} of the ${good.length + bad.length + gone.length} were never looked at.` : 'Nothing could be left out this time.'}`)
        return sum
      },
      code: {
        python: `
def weight_between(root, low, high):
    total = 0                                    #@ start
    waiting = [root]                             #@ start
    while waiting:
        node = waiting.pop()
        if not node:
            continue
        if low <= node.value <= high:
            total += node.value                  #@ fits
        if node.value < high:
            waiting.append(node.right)           #@ right
        if node.value > low:
            waiting.append(node.left)            #@ left
    return total                                 #@ done
`,
        js: `
function weightBetween(root, low, high) {
  let sum = 0;                                   //@ start
  const waiting = [root];                        //@ start
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (!node) continue;
    if (low <= node.value && node.value <= high) {
      sum += node.value;                         //@ fits
    }
    if (node.value < high) waiting.push(node.right);   //@ right
    if (node.value > low) waiting.push(node.left);     //@ left
  }
  return sum;                                    //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static long weightBetween(TreeNode root, int low, int high) {
    long sum = 0;                                //@ start
    Deque<TreeNode> waiting = new ArrayDeque<>();
    if (root != null) waiting.push(root);        //@ start
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      if (low <= node.value && node.value <= high) {
        sum += node.value;                       //@ fits
      }
      if (node.value < high && node.right != null) waiting.push(node.right);   //@ right
      if (node.value > low && node.left != null) waiting.push(node.left);      //@ left
    }
    return sum;                                  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long weightBetween(TreeNode* root, int low, int high) {
  long long sum = 0;                             //@ start
  vector<TreeNode*> waiting = {root};            //@ start
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (!node) continue;
    if (low <= node->value && node->value <= high) {
      sum += node->value;                        //@ fits
    }
    if (node->value < high) waiting.push_back(node->right);   //@ right
    if (node->value > low) waiting.push_back(node->left);     //@ left
  }
  return sum;                                    //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives up a whole branch as soon as its top node does not fit',
      js: `
function weightBetween(root, low, high) {
  if (!root || root.value < low || root.value > high) return 0;
  return root.value + weightBetween(root.left, low, high) + weightBetween(root.right, low, high);
}
`,
    },
    {
      name: 'Leaves out the parcels that weigh exactly as much as a bound',
      js: `
function weightBetween(root, low, high) {
  if (!root) return 0;
  if (root.value <= low) return weightBetween(root.right, low, high);
  if (root.value >= high) return weightBetween(root.left, low, high);
  return root.value + weightBetween(root.left, low, high) + weightBetween(root.right, low, high);
}
`,
    },
    {
      name: 'Follows one single way down instead of both sides',
      js: `
function weightBetween(root, low, high) {
  let sum = 0, node = root;
  while (node) {
    if (node.value >= low && node.value <= high) sum += node.value;
    node = node.value < low ? node.right : node.left;
  }
  return sum;
}
`,
    },
    {
      name: 'Counts the parcels instead of adding their weights',
      js: `
function weightBetween(root, low, high) {
  if (!root) return 0;
  const own = root.value >= low && root.value <= high ? 1 : 0;
  return own + weightBetween(root.left, low, high) + weightBetween(root.right, low, high);
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving up the whole branch', text: 'A node that is too light can have heavier ones on its right, and these may fit. Only its left side is out of the question.', wrong: 'Gives up a whole branch as soon as its top node does not fit', shows: { root: [10, null, 20], low: 15, high: 25 } },
    { title: 'Forgetting that the bounds count', text: '“At least `low`” includes `low` itself. Check the comparison once with a parcel that weighs exactly as much as a bound.', wrong: 'Leaves out the parcels that weigh exactly as much as a bound', shows: { root: [5, 3, 8], low: 3, high: 8 } },
    { title: 'Going to one side only', text: 'When you search for a single number, one side always drops out. For a range both sides can matter: below a node that fits there may be more on the left and on the right.', wrong: 'Follows one single way down instead of both sides', shows: { root: [5, 3, 8], low: 1, high: 9 } },
    { title: 'Adding in 32 bits', text: 'In Java and C++ an `int` ends at 2,147,483,647. A few heavy parcels are more than that, and then the sum becomes negative without a warning. Python and JavaScript do not have this trouble here.' },
  ],
  questions: [
    { q: 'What do h and k mean in O(h + k)?', a: '`h` is the number of levels of the tree, `k` the number of parcels in the range. If all parcels fit, k is n and nothing is saved. If few fit, it is little more than one or two ways down.' },
    { q: 'Why are nodes outside the range looked at in spite of this?', a: 'Because you only learn at the node itself that it does not fit. But from each such node the walk goes on to one side only, so they lie along the two edges of the range.' },
    { q: 'What if there are many questions about the same tree?', a: 'Note at each node the sum of everything below it. Then “all up to `high`” is one way down, and so is “all below `low`”. The difference of the two is the answer, in O(h) for any range.' },
    { q: 'Would a sorted list do as well?', a: 'If nothing changes, yes: with running sums over the sorted weights two binary searches are enough. A tree is better when parcels come and go.' },
    { q: 'Can I write it with a recursion?', a: 'Yes: return 0 for an empty side, ask only the right side for a node that is too light, only the left side for one that is too heavy, and otherwise add both sides and the node.' },
  ],
  related: ['smallest-difference-in-a-search-tree', 'search-in-a-search-tree', 'sum-of-a-range-many-questions'],
}
