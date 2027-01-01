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
// A place and everything below it
const below = (kids, i) => (i === null ? [] : [i, ...below(kids, kids[i][0]), ...below(kids, kids[i][1])])
// The resistors as points on a scale, with the wanted value as a pointer
const scale = (cells, tone, wanted, span = {}) => {
  const all = real(cells).map((i) => cells[i]), on = {}
  for (const [name, list] of Object.entries(tone)) on[name] = list.map((i) => cells[i])
  return { from: Math.min(wanted, ...all), to: Math.max(wanted, ...all), points: all, tone: on, at: { wanted }, span }
}

export default {
  rank: 486,
  title: 'Closest value in a search tree',
  also: ['closest binary search tree value', 'nearest value in a BST', 'nearest neighbour in a search tree'],
  level: 'easy',
  sections: ['binary-search'],
  tags: ['tree', 'binary search'],
  topics: ['bst', 'trees'],
  about: 'A resistor of the wanted value is out of stock. Find the one that comes nearest to it, without opening every drawer.',

  task: [
    'A workshop keeps its resistors in a search tree by their value in ohms: smaller values hang on the left of a node, larger ones on the right. All values are different, and there is at least one.',
    'A circuit asks for `wanted` ohms. You get the `root` of the tree and this number. Return the value in the tree that is nearest to it, no matter whether it is a little smaller or larger. If two are equally near, return the smaller one. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'nearestValue',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 11 },
      wanted: { type: 'int', label: 'Wanted value', min: 0, max: 1000000000 },
    },
    gives: 'int',
    valid({ root }) {
      const odd = misplaced(root)
      return odd === undefined ? undefined : `Search tree: ${odd} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
    },
  },
  examples: [
    { in: { root: [50, 20, 80, 8, 38, 65, 94, null, null, 29, 44, 58], wanted: 36 }, out: 38, why: '38 is only 2 away. The next ones are 29 with 7 and 44 with 8.' },
    { in: { root: [50, 20, 80, 8, 38, 65, 94, null, null, 29, 44, 58], wanted: 47 }, out: 44, why: '44 and 50 are both 3 away. In a tie the smaller one counts.' },
    { in: { root: [12, 5, 30], wanted: 100 }, out: 30, why: 'All values are smaller than 100, so the largest is the nearest.' },
  ],
  limits: [
    { is: '1 to 100,000 nodes', so: 'Looking at all of them is possible. But if the tree is asked again and again, that is a lot of work for a single value.' },
    { is: 'At most 500 levels', so: 'One way down has at most 500 nodes, and in a well balanced tree of this size about 17.', met: ({ root }) => height(root) === 500 },
    { is: 'Values between 0 and 1,000,000,000' },
  ],
  hints: [
    'You stand at the root, and its value is larger than the wanted one. Can one of the values on its right be nearer than the root itself?',
    'So only one side is left at every node. But the nearest value may already be behind you when the way ends. What do you have to remember?',
    'Write down the nearest value so far and walk down as in a search. Think about when a value that is equally far away should take over.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'resistors in the tree' }, scale: { type: 'line', label: 'the same resistors by value' } },
    *steps({ root, wanted }) {
      const at = (x) => root.indexOf(x), draw = (say, tone = {}, span) => ({ say, tree: { cells: root, tone }, scale: scale(root, tone, wanted, span) })
      yield draw('Ten resistors hang in a search tree, sorted by their value in ohms.')
      yield draw('A circuit asks for 36 ohms. None of them has exactly this value, so you want the one that is nearest.')
      yield draw('29 ohms would do as well, but it is 7 away. The next smaller value is not always the nearest one.', { bad: [at(29)] }, { 7: [29, 36, 'bad'] })
      yield draw('38 ohms is only 2 away, and no other one is as near. The answer is 38, the value and not the distance.', { good: [at(38)] }, { 2: [36, 38, 'good'] })
    },
  },
  cases: [
    { name: 'One resistor', in: { root: [7], wanted: 1000 } },
    { name: 'The wanted value is there', in: { root: [40, 20, 60, 10, 30, 50, 70], wanted: 30 } },
    { name: 'Smaller than all', in: { root: [40, 20, 60, 10, 30, 50, 70], wanted: 0 } },
    { name: 'The root is nearest, the way goes on', in: { root: [50, 10, 90, null, 20, null, null, null, 30], wanted: 48 } },
    { name: 'A tie, the larger one comes first', in: { root: [40, 20, 60], wanted: 30 } },
    { name: 'A tie, the smaller one comes first', in: { root: [20, null, 40], wanted: 30 } },
    { name: 'The way first leads away from it', in: { root: [100, 10, null, null, 95, 60], wanted: 80 } },
    { name: 'Smallest and largest value', in: { root: [1000000000, 0], wanted: 500000000 } },
    { name: 'A branch to the left', in: { root: [90, 70, null, 55, null, 31, null, 4], wanted: 40 } },
    { name: 'Far above all', in: { root: [7, 3], wanted: 1000000000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 11)) {
    const most = n > 100 ? 9000 : 12
    let x = r.int(0, 9)
    const sorted = r.list(n, () => { x += r.int(1, most); return x })
    return { root: treeFrom(sorted, r.int), wanted: r.int(0, x + 5) }
  },
  // The largest values form a branch of up to 483 nodes, the rest hangs below it in 17 levels. The wanted value is down there.
  worst(n) {
    const long = Math.min(483, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 5 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), wanted: 7 }
  },

  approaches: [
    {
      id: 'measure-every-value',
      name: 'Measure the distance to every value',
      time: 'O(n)', space: 'O(h)',
      cost: 'All n nodes are taken off the pile once, and each time two distances are compared. One waiting branch for each level lies on the pile.',
      idea: [
        'Go through all nodes and work out how far each value is from the wanted one. Keep the nearest value so far as `best`.',
        'A value takes over if it is nearer than `best`, or if it is equally near and smaller.',
      ],
      right: 'Every value is compared with the best one so far. After the last node `best` is therefore at least as near as all of them, and in a tie the smaller one has won.',
      use: 'When the tree has no order, or when it is asked only once and is small.',
      views: { tree: { type: 'tree', label: 'tree' }, scale: { type: 'line', label: 'resistors by value' } },
      *steps({ root, wanted }) {
        const kids = kidsOf(root), waiting = [0], seen = [], dist = (i) => Math.abs(root[i] - wanted)
        let best = 0
        const draw = (at, say, now = [], vars = { best: root[best] }) => { const tone = { kept: seen, good: [best], now }; return { at, say, vars, tree: { cells: root, kids, tone }, scale: scale(root, tone, wanted) } }
        yield draw('start', `Which value is nearest to ${wanted}? Begin with the root as the best one so far: ${root[0]} is ${dist(0)} away.`)
        while (waiting.length) {
          const i = waiting.pop()
          for (const k of [kids[i][1], kids[i][0]]) if (k !== null) waiting.push(k)
          if (i) {
            const old = best, tie = dist(i) === dist(old), better = dist(i) < dist(old) || (tie && root[i] < root[old])
            if (better) best = i
            yield draw(better ? ['look', 'better'] : 'look', `${root[i]} is ${dist(i)} away. ${better ? `That is ${tie ? 'as near as' : 'nearer than'} ${root[old]}${tie ? ', but it is smaller' : ''}, so it is the best now.` : tie ? `${root[old]} is just as near and smaller, so it stays the best.` : `${root[old]} with ${dist(old)} stays the best.`}`, better ? [] : [i])
          }
          seen.push(i)
        }
        yield draw('done', `All ${seen.length === 1 ? 'values were' : `${seen.length} values were`} looked at. The nearest one is ${root[best]}.`)
        return root[best]
      },
      code: {
        python: `
def nearest_value(root, wanted):
    best = root.value                            #@ start
    waiting = [root]
    while waiting:
        node = waiting.pop()
        if not node:
            continue
        gap, least = abs(node.value - wanted), abs(best - wanted)   #@ look
        if gap < least or gap == least and node.value < best:
            best = node.value                    #@ better
        waiting.append(node.right)
        waiting.append(node.left)
    return best                                  #@ done
`,
        js: `
function nearestValue(root, wanted) {
  let best = root.value;                         //@ start
  const waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (!node) continue;
    const gap = Math.abs(node.value - wanted), least = Math.abs(best - wanted);   //@ look
    if (gap < least || (gap === least && node.value < best)) {
      best = node.value;                         //@ better
    }
    waiting.push(node.right, node.left);
  }
  return best;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int nearestValue(TreeNode root, int wanted) {
    int best = root.value;                       //@ start
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      int gap = Math.abs(node.value - wanted), least = Math.abs(best - wanted);   //@ look
      if (gap < least || (gap == least && node.value < best)) {
        best = node.value;                       //@ better
      }
      if (node.right != null) waiting.push(node.right);
      if (node.left != null) waiting.push(node.left);
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

int nearestValue(TreeNode* root, int wanted) {
  int best = root->value;                        //@ start
  vector<TreeNode*> waiting = {root};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (!node) continue;
    int gap = abs(node->value - wanted), least = abs(best - wanted);   //@ look
    if (gap < least || (gap == least && node->value < best)) {
      best = node->value;                        //@ better
    }
    waiting.push_back(node->right);
    waiting.push_back(node->left);
  }
  return best;                                   //@ done
}
`,
      },
    },
    {
      id: 'walk-down-and-remember',
      name: 'Walk down and remember the best one',
      time: 'O(h)', space: 'O(1)',
      cost: 'At each level one node is looked at, then the walk goes to one of its sides. After at most h nodes it ends. Only two variables are needed.',
      idea: [
        'Walk down as if you were searching for the wanted value: left if it is smaller than the node, right if it is larger.',
        'The side you leave behind needs no look. If the node is larger than the wanted value, all on its right are larger still, and so they are farther away than the node itself.',
        'But the node can be the nearest one. So compare it with the `best` value so far before you go on. If you meet the wanted value itself, you are done.',
      ],
      right: 'At each node either the wanted value is smaller and the right side drops out, or it is larger and the left side drops out. All that drops out lies beyond the node, so it is farther away than the node, and the node itself was compared. Nothing that drops out can win, not even in a tie. What does not drop out lies on the way and gets its turn.',
      use: 'Whenever the nearest entry of a sorted collection is needed. The same walk works on a sorted list, with the middle as the root.',
      views: { tree: { type: 'tree', label: 'tree' }, scale: { type: 'line', label: 'resistors by value, the band is still open' } },
      *steps({ root, wanted }) {
        const kids = kidsOf(root), seen = [], gone = [], dist = (i) => Math.abs(root[i] - wanted), all = real(root).map((i) => root[i])
        let node = 0, best = 0, low = Math.min(wanted, ...all), high = Math.max(wanted, ...all)
        const draw = (at, say, now = [], open = true) => { const tone = { gone, kept: seen, good: [best], now: now.filter((i) => i !== best) }; return { at, say, vars: { best: root[best] }, tree: { cells: root, kids, tone }, scale: scale(root, tone, wanted, open ? { open: [low, high, 'now'] } : {}) } }
        yield draw('start', `Which value is nearest to ${wanted}? Take the root, ${root[0]}, as the best one so far, and walk down from there.`)
        while (node !== null) {
          const x = root[node], old = best, tie = dist(node) === dist(old), better = dist(node) < dist(old) || (tie && x < root[old])
          if (better) best = node
          if (x === wanted) { yield draw(['better', 'exact'], `${x} is exactly the wanted value. Nothing can be nearer, so stop here.`, [node], false); return x }
          const side = wanted < x ? 0 : 1, lost = kids[node][1 - side], next = kids[node][side]
          gone.push(...below(kids, lost))
          if (side) low = Math.max(low, x); else high = Math.min(high, x)
          const first = node === 0 ? `${x} is ${dist(node)} away.` : better ? `${x} is ${dist(node)} away, ${tie ? `like ${root[old]}, but smaller` : `nearer than ${root[old]}`}: the best now.` : `${x} is ${dist(node)} away, ${root[old]} stays the best.`
          const drop = lost === null ? '' : ` All on its ${side ? 'left' : 'right'} are farther away.`
          yield draw(better ? ['better', 'down'] : 'down', `${first}${drop} ${next === null ? `There is nothing on the ${side ? 'right' : 'left'}, so the way ends.` : `Go ${side ? 'right' : 'left'}.`}`, [node])
          seen.push(node)
          node = next
        }
        yield draw('done', `The way is over after ${seen.length === 1 ? 'one node' : `${seen.length} nodes`}. The best one on it was ${root[best]}, ${dist(best)} away from ${wanted}.`, [], false)
        return root[best]
      },
      code: {
        python: `
def nearest_value(root, wanted):
    best = root.value                            #@ start
    node = root                                  #@ start
    while node:
        gap, least = abs(node.value - wanted), abs(best - wanted)
        if gap < least or gap == least and node.value < best:
            best = node.value                    #@ better
        if node.value == wanted:
            break                                #@ exact
        node = node.left if wanted < node.value else node.right   #@ down
    return best                                  #@ done
`,
        js: `
function nearestValue(root, wanted) {
  let best = root.value;                         //@ start
  let node = root;                               //@ start
  while (node) {
    const gap = Math.abs(node.value - wanted), least = Math.abs(best - wanted);
    if (gap < least || (gap === least && node.value < best)) {
      best = node.value;                         //@ better
    }
    if (node.value === wanted) break;            //@ exact
    node = wanted < node.value ? node.left : node.right;   //@ down
  }
  return best;                                   //@ done
}
`,
        java: `
class Solution {
  static int nearestValue(TreeNode root, int wanted) {
    int best = root.value;                       //@ start
    TreeNode node = root;                        //@ start
    while (node != null) {
      int gap = Math.abs(node.value - wanted), least = Math.abs(best - wanted);
      if (gap < least || (gap == least && node.value < best)) {
        best = node.value;                       //@ better
      }
      if (node.value == wanted) break;           //@ exact
      node = wanted < node.value ? node.left : node.right;   //@ down
    }
    return best;                                 //@ done
  }
}
`,
        cpp: `
#include <cstdlib>
using namespace std;

int nearestValue(TreeNode* root, int wanted) {
  int best = root->value;                        //@ start
  TreeNode* node = root;                         //@ start
  while (node) {
    int gap = abs(node->value - wanted), least = abs(best - wanted);
    if (gap < least || (gap == least && node->value < best)) {
      best = node->value;                        //@ better
    }
    if (node->value == wanted) break;            //@ exact
    node = wanted < node->value ? node->left : node->right;   //@ down
  }
  return best;                                   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Returns the last node of the search',
      js: `
function nearestValue(root, wanted) {
  let node = root;
  for (;;) {
    if (node.value === wanted) return wanted;
    const next = wanted < node.value ? node.left : node.right;
    if (!next) return node.value;
    node = next;
  }
}
`,
    },
    {
      name: 'Stops as soon as the next node is farther away',
      js: `
function nearestValue(root, wanted) {
  let node = root;
  for (;;) {
    const next = wanted < node.value ? node.left : node.right;
    if (!next || Math.abs(next.value - wanted) > Math.abs(node.value - wanted)) return node.value;
    node = next;
  }
}
`,
    },
    {
      name: 'Does not look at the size when two are equally near',
      js: `
function nearestValue(root, wanted) {
  let best = root.value, node = root;
  while (node) {
    if (Math.abs(node.value - wanted) < Math.abs(best - wanted)) best = node.value;
    node = wanted < node.value ? node.left : node.right;
  }
  return best;
}
`,
    },
    {
      name: 'Takes the next larger value, even if a smaller one is nearer',
      js: `
function nearestValue(root, wanted) {
  let best = null, node = root, largest = root;
  while (largest.right) largest = largest.right;
  while (node) {
    if (node.value >= wanted) { best = node.value; node = node.left; }
    else node = node.right;
  }
  return best === null ? largest.value : best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the node where the way ends', text: 'The way ends where the wanted value would be inserted. Its two neighbours in order both lie on this way, but the nearer one can stand far above the end.', wrong: 'Returns the last node of the search', shows: { root: [50, 20], wanted: 45 } },
    { title: 'Turning back too early', text: 'On the way down the distance may grow and then shrink again. A node that is farther away can still have the nearest one below it.', wrong: 'Stops as soon as the next node is farther away', shows: { root: [50, 10, null, null, 38], wanted: 36 } },
    { title: 'Forgetting the tie', text: 'If two values are equally near, the smaller one is asked for. With a plain “nearer than” the winner depends on which of them stands higher in the tree.', wrong: 'Does not look at the size when two are equally near', shows: { root: [30, 10], wanted: 20 } },
    { title: 'Looking to one side only', text: 'The next larger value is not always the nearest, the next smaller one may be closer. Both have to be compared.', wrong: 'Takes the next larger value, even if a smaller one is nearer', shows: { root: [30, 10], wanted: 12 } },
  ],
  questions: [
    { q: 'Why is one way down enough?', a: 'If the wanted value is in the tree, the search ends on it. If not, the values directly below and directly above it both lie on the way of a normal search. One of these two is the nearest, whatever the rest of the tree looks like.' },
    { q: 'What if I need the k nearest values?', a: 'Walk down in the same way, but to the very end. Then compare the largest value up to the wanted one with the smallest one above it, take the nearer of the two and step on, but only on its side. With two piles for the way down that takes about h + k steps.' },
    { q: 'How do I do this in a sorted list?', a: 'With a binary search for the first value that is not smaller than the wanted one. The nearest is this value or the one before it.' },
    { q: 'Do the libraries have it?', a: 'Java has `floor` and `ceiling` on a `TreeSet`, C++ has `lower_bound` on a `set`. Ask for the neighbour on each side and compare the two distances. Python and JavaScript have no built-in search tree.' },
  ],
  related: ['next-larger-value-in-a-search-tree', 'search-in-a-search-tree', 'where-would-it-be-inserted'],
}
