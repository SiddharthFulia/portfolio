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

export default {
  rank: 276,
  title: 'Common ancestor in a search tree',
  known: ['lowest common ancestor', 'LCA'],
  also: ['lowest common ancestor of a binary search tree', 'LCA in a BST', 'where two ways part'],
  level: 'easy',
  sections: ['tree-techniques'],
  tags: ['tree', 'lowest common ancestor', 'binary search'],
  topics: ['bst', 'trees'],
  about: 'Two hikers walk down through a search tree, each to a hut of their own. At which hut do their ways part?',

  task: [
    'Mountain huts are linked like a search tree. At the top hut and at every other one a path may lead down to the left and one to the right. All huts further down on the left have smaller numbers than this hut, all on the right have larger ones.',
    'Two hikers start together at the `root`. One wants to go to hut `a`, the other to hut `b`. Return the number of the last hut that both come to. If one of them has arrived and the other has to go on from there, this is the hut. Both huts exist, and they are not the same. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'lastSharedHut',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 2, upTo: 100000, most: 11 },
      a: { type: 'int', label: 'Hut of the first hiker, a', min: 0, max: 1000000000 },
      b: { type: 'int', label: 'Hut of the second hiker, b', min: 0, max: 1000000000 },
    },
    gives: 'int',
    valid({ root, a, b }) {
      const odd = misplaced(root)
      if (odd !== undefined) return `Search tree: hut ${odd} is in the wrong place. Smaller numbers belong on the left, larger ones on the right.`
      const missing = [a, b].find((x) => !root.includes(x))
      if (missing !== undefined) return `There is no hut ${missing} in the tree.`
      return a === b ? 'The two hikers need different huts.' : undefined
    },
  },
  examples: [
    { in: { root: [50, 20, 70, 10, 36, 60, 90, null, null, 28, 44], a: 44, b: 28 }, out: 36, why: 'Both come past 50, 20 and 36. There the way to 28 goes left and the way to 44 goes right.' },
    { in: { root: [50, 20, 70, 10, 36, 60, 90, null, null, 28, 44], a: 20, b: 44 }, out: 20, why: 'The first hiker has arrived at 20. The second one has to pass it, so 20 is the last hut they share.' },
    { in: { root: [50, 20, 70, 10, 36, 60, 90, null, null, 28, 44], a: 10, b: 60 }, out: 50, why: 'One goes left and the other right as soon as they start.' },
  ],
  limits: [
    { is: '2 to 100,000 nodes', so: 'Searching through the whole tree would take 100,000 steps, although only one way down matters.' },
    { is: 'At most 500 levels', so: 'A way from the top to the lowest hut has at most 500 huts. More need not be looked at.', met: ({ root }) => height(root) === 500 },
    { is: 'Different numbers between 0 and 1,000,000,000' },
  ],
  hints: [
    'How does a hiker know at a hut whether to go left or right? The number of the hut and the number of the goal are enough.',
    'As long as both take the same path, they are together. What must be true of `a` and `b` for that?',
    'There are three ways in which a common walk can end: they take different paths, the first one has arrived, or the second one has. What do you return in each case?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'huts, the start is at the top' } },
    *steps({ root: cells }) {
      const draw = (say, tone, vars = { a: 44, b: 28 }) => ({ say, vars, tree: { cells, tone } })
      yield draw('Two hikers start at hut 50. One goes to hut 44, the other to hut 28.', { now: [0], pair: [9, 10] })
      yield draw('Both come past 50, 20 and 36.', { good: [0, 1, 4], pair: [9, 10] })
      yield draw('After 50 and after 20 they are still together. So these are shared huts, but not the last one.', { bad: [0, 1], good: [4], pair: [9, 10] })
      yield draw('At 36 their ways part. It is the last hut they share, so return 36.', { kept: [0, 1], good: [4], pair: [9, 10] })
      yield draw('With 20 and 44 as goals the answer would be 20: one has arrived there, the other passes by.', { good: [1], kept: [0], pair: [10] }, { a: 20, b: 44 })
    },
  },
  cases: [
    { name: 'Two nodes', in: { root: [5, 3], a: 3, b: 5 } },
    { name: 'One hut right below the other', in: { root: [40, 20, 60, 10, 30, 50, 70], a: 70, b: 60 } },
    { name: 'The top hut is a goal', in: { root: [40, 20, 60, 10, 30, 50, 70], a: 40, b: 30 } },
    { name: 'Two neighbours in the order', in: { root: [40, 20, 60, 10, 30, 50, 70], a: 50, b: 40 } },
    { name: 'Smallest and largest', in: { root: [40, 20, 60, 10, 30, 50, 70], a: 70, b: 10 } },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3, null, 4], a: 4, b: 2 } },
    { name: 'They part far down', in: { root: [90, 10, null, null, 80, 20, null, null, 70, 60, 75], a: 60, b: 75 } },
    { name: 'Smallest and largest number', in: { root: [7, 0, 1000000000], a: 1000000000, b: 0 } },
    { name: 'Hut 0 and the highest hut', in: { root: [5, 0, 1000000000], a: 0, b: 1000000000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(2, 11)) {
    let x = 0
    const sorted = r.list(n, () => { x += r.int(1, 8); return x }), [a, b] = r.shuffle([...sorted])
    return { root: treeFrom(sorted, r.int), a, b }
  },
  // The largest numbers form a branch of 483 nodes, the rest hangs below it in 17 levels. The two goals are down there.
  worst(n) {
    const long = Math.min(483, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), a: 0, b: 3 }
  },

  approaches: [
    {
      id: 'write-both-ways-down',
      name: 'Write down both ways and compare them',
      time: 'O(h)', space: 'O(h)',
      growth: false,
      cost: 'h is the number of levels. Each hiker makes at most one step per level, and the two lists are compared once.',
      idea: [
        'Send the first hiker to hut `a` and write down every hut on the way. Send the second one to hut `b` and do the same.',
        'Both lists begin with the root. Go along them side by side. The last place at which they still agree is the hut you look for.',
      ],
      right: 'In a search tree there is only one way from the root to a hut, because at each hut the number tells the direction. Two ways that have parted never meet again, since the left part and the right part share no hut. So the lists agree at the beginning and never later, and the last common entry is the last common hut.',
      use: 'When you need the two ways anyway, for example to give the distance between the two huts.',
      views: { tree: { type: 'tree', label: 'huts' }, first: { type: 'row', label: 'way to a' }, second: { type: 'row', label: 'way to b' } },
      *steps({ root: cells, a, b }) {
        const kids = kidsOf(cells), ways = [[], []], goals = [cells.indexOf(a), cells.indexOf(b)]
        const draw = (at, say, tone, row = {}) => ({ at, say, vars: { a, b }, tree: { cells, tone: { pair: goals, ...tone } }, first: { cells: ways[0].map((i) => cells[i]), tone: row }, second: { cells: ways[1].map((i) => cells[i]), tone: row } })
        for (const [n, goal] of [a, b].entries()) {
          const way = ways[n]
          let node = 0
          while (cells[node] !== goal) {
            way.push(node)
            const s = goal < cells[node] ? 0 : 1, start = way.length === 1 ? `${n ? 'Now the way' : 'Where do the two ways part? First write down the way'} to ${goal}. ` : ''
            yield draw(['note', s ? 'right' : 'left'], `${start}Hut ${cells[node]}: ${goal} is ${s ? 'larger' : 'smaller'}, so go ${s ? 'right' : 'left'}.`, { kept: way.slice(0, -1), now: [node] })
            node = kids[node][s]
          }
          way.push(node)
          yield draw('note', `Hut ${goal} is reached. The way is ${way.length > 8 ? `${way.length} huts long` : way.map((i) => cells[i]).join(', ')}.`, { kept: way, now: [node] })
        }
        const [first, second] = ways
        let shared = 0
        while (shared < first.length && shared < second.length && first[shared] === second[shared]) shared++
        const same = Array.from({ length: shared }, (_, i) => i), last = first[shared - 1]
        yield draw('compare', `Lay the lists side by side. ${shared === 1 ? 'Only the first hut is the same' : `The first ${shared} huts are the same`}: ${shared > 8 ? 'a long common way' : same.map((i) => cells[first[i]]).join(', ')}.`, { kept: first.slice(0, shared) }, { kept: same })
        const [x, y] = [first[shared], second[shared]]
        yield draw('answer', x === undefined || y === undefined ? `After that one list is over: that hiker has arrived at ${cells[last]}. The other one goes on. The answer is ${cells[last]}.` : `Then one goes to ${cells[x]} and the other to ${cells[y]}. Ways that part never meet again, so the answer is ${cells[last]}.`, { kept: first.slice(0, shared - 1), good: [last] }, { good: [shared - 1] })
        return cells[last]
      },
      code: {
        python: `
def last_shared_hut(root, a, b):
    first = way_to(root, a)
    second = way_to(root, b)
    last = root
    for x, y in zip(first, second):
        if x is y:                   #@ compare
            last = x                 #@ compare
    return last.value                #@ answer


def way_to(root, goal):
    way = []
    node = root
    while node.value != goal:
        way.append(node)             #@ note
        if goal < node.value:
            node = node.left         #@ left
        else:
            node = node.right        #@ right
    way.append(node)                 #@ note
    return way
`,
        js: `
function lastSharedHut(root, a, b) {
  const first = wayTo(root, a), second = wayTo(root, b);
  let last = root;
  for (let i = 0; i < first.length && i < second.length; i++) {
    if (first[i] === second[i]) last = first[i];   //@ compare
  }
  return last.value;                               //@ answer
}

function wayTo(root, goal) {
  const way = [];
  let node = root;
  while (node.value !== goal) {
    way.push(node);                                //@ note
    if (goal < node.value) node = node.left;       //@ left
    else node = node.right;                        //@ right
  }
  way.push(node);                                  //@ note
  return way;
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastSharedHut(TreeNode root, int a, int b) {
    List<TreeNode> first = wayTo(root, a), second = wayTo(root, b);
    TreeNode last = root;
    for (int i = 0; i < Math.min(first.size(), second.size()); i++) {
      if (first.get(i) == second.get(i)) last = first.get(i);   //@ compare
    }
    return last.value;                                          //@ answer
  }

  static List<TreeNode> wayTo(TreeNode root, int goal) {
    List<TreeNode> way = new ArrayList<>();
    TreeNode node = root;
    while (node.value != goal) {
      way.add(node);                                            //@ note
      if (goal < node.value) node = node.left;                  //@ left
      else node = node.right;                                   //@ right
    }
    way.add(node);                                              //@ note
    return way;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<TreeNode*> wayTo(TreeNode* root, int goal) {
  vector<TreeNode*> way;
  TreeNode* node = root;
  while (node->value != goal) {
    way.push_back(node);                           //@ note
    if (goal < node->value) node = node->left;     //@ left
    else node = node->right;                       //@ right
  }
  way.push_back(node);                             //@ note
  return way;
}

int lastSharedHut(TreeNode* root, int a, int b) {
  vector<TreeNode*> first = wayTo(root, a), second = wayTo(root, b);
  TreeNode* last = root;
  for (size_t i = 0; i < first.size() && i < second.size(); i++) {
    if (first[i] == second[i]) last = first[i];    //@ compare
  }
  return last->value;                              //@ answer
}
`,
      },
    },
    {
      id: 'walk-down-together',
      name: 'Walk down together until the ways part',
      time: 'O(h)', space: 'O(1)',
      growth: false,
      cost: 'One step per level, h at most, with two comparisons each. Nothing is written down, and the walk ends where the ways part, often far above the two goals.',
      idea: [
        'Stand at the root with both hikers and compare the number of the hut with both goals.',
        'If both goals are smaller, both go left. If both are larger, both go right. In these two cases the hut is not the last one they share, so go on together.',
        'In every other case stop: one goal is smaller and the other larger, or one of them is this very hut.',
      ],
      right: 'If both goals are smaller than the hut, both lie in its left part, and the next hut on the left is on both ways too. So the answer is further down, and the whole right part can be forgotten. If the goals are not on the same side, no hut further down can be on both ways, because the two parts have none in common. So the first hut at which you stop is the last one they share.',
      use: 'Always, if the tree is a search tree. In a tree without order you do not know which side a node is on, and have to look through both.',
      views: { tree: { type: 'tree', label: 'huts' } },
      *steps({ root: cells, a, b }) {
        const kids = kidsOf(cells), goals = [cells.indexOf(a), cells.indexOf(b)], way = [], out = []
        const part = (i) => (i === null ? [] : [i, ...part(kids[i][0]), ...part(kids[i][1])])
        const draw = (at, say, tone) => ({ at, say, vars: { a, b, 'node.value': cells[node] }, tree: { cells, tone: { pair: goals, gone: out, kept: way, ...tone } } })
        let node = 0
        yield draw('begin', `Where do the ways to ${a} and ${b} part? Both hikers start at hut ${cells[0]} and stay together as long as they take the same path.`, { now: [0] })
        for (;;) {
          const x = cells[node], low = Math.min(a, b), high = Math.max(a, b)
          if (low < x && high > x) {
            yield draw('part', `${low} is smaller than ${x} and ${high} is larger. One goes left, the other goes right. So ${x} is the last hut they share.`, { good: [node] })
            return x
          }
          if (low === x || high === x) {
            yield draw('part', `One hiker has arrived: ${x} is a goal itself. The other one goes on alone, to ${low === x ? high : low}. So the answer is ${x}.`, { good: [node] })
            return x
          }
          const s = high < x ? 0 : 1, other = kids[node][1 - s], next = kids[node][s]
          out.push(...part(other))
          way.push(node)
          node = next
          yield draw(s ? 'right' : 'left', `${a} and ${b} are both ${s ? 'larger' : 'smaller'} than ${x}: both go ${s ? 'right' : 'left'}, to ${cells[next]}. ${other === null ? `So ${x} is not the last one they share.` : `Neither can be on the ${s ? 'left' : 'right'}, so leave that side out.`}`, { now: [next] })
        }
      },
      code: {
        python: `
def last_shared_hut(root, a, b):
    node = root                            #@ begin
    while True:
        if a < node.value and b < node.value:
            node = node.left               #@ left
        elif a > node.value and b > node.value:
            node = node.right              #@ right
        else:
            return node.value              #@ part
`,
        js: `
function lastSharedHut(root, a, b) {
  let node = root;                         //@ begin
  while (true) {
    if (a < node.value && b < node.value) {
      node = node.left;                    //@ left
    } else if (a > node.value && b > node.value) {
      node = node.right;                   //@ right
    } else {
      return node.value;                   //@ part
    }
  }
}
`,
        java: `
class Solution {
  static int lastSharedHut(TreeNode root, int a, int b) {
    TreeNode node = root;                  //@ begin
    while (true) {
      if (a < node.value && b < node.value) {
        node = node.left;                  //@ left
      } else if (a > node.value && b > node.value) {
        node = node.right;                 //@ right
      } else {
        return node.value;                 //@ part
      }
    }
  }
}
`,
        cpp: `
int lastSharedHut(TreeNode* root, int a, int b) {
  TreeNode* node = root;                   //@ begin
  while (true) {
    if (a < node->value && b < node->value) {
      node = node->left;                   //@ left
    } else if (a > node->value && b > node->value) {
      node = node->right;                  //@ right
    } else {
      return node->value;                  //@ part
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes it for granted that a is the smaller number',
      js: `
function lastSharedHut(root, a, b) {
  let node = root;
  while (node) {
    if (node.value < a) node = node.right;
    else if (node.value > b) node = node.left;
    else return node.value;
  }
  return root.value;
}
`,
    },
    {
      name: 'Does not stop when one hiker has arrived, returns the hut above',
      js: `
function lastSharedHut(root, a, b) {
  let node = root, above = root;
  while (node) {
    if (node.value === a || node.value === b) return above.value;
    if (Math.min(a, b) < node.value && Math.max(a, b) > node.value) return node.value;
    above = node;
    node = a < node.value ? node.left : node.right;
  }
}
`,
    },
    {
      name: 'Follows only the way to a until one of the goals is reached',
      js: `
function lastSharedHut(root, a, b) {
  let node = root;
  while (node.value !== a && node.value !== b) node = a < node.value ? node.left : node.right;
  return node.value;
}
`,
    },
    {
      name: 'Returns the hut whose number lies closest to the middle of both',
      js: `
function lastSharedHut(root, a, b) {
  let best = root.value;
  const middle = (a + b) / 2, waiting = [root];
  for (const node of waiting) {
    if (Math.abs(node.value - middle) < Math.abs(best - middle)) best = node.value;
    for (const child of [node.left, node.right]) if (child) waiting.push(child);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Assuming that a is smaller than b', text: 'The task does not say which of the two is smaller. Compare the hut with both numbers, or put them in order first.', wrong: 'Takes it for granted that a is the smaller number', shows: { root: [4, 2, 6, 1, 3], a: 3, b: 1 } },
    { title: 'Forgetting that a goal counts too', text: 'If one hiker is already at the goal, this hut is still one they both came to. So the answer is this hut and not the one above it.', wrong: 'Does not stop when one hiker has arrived, returns the hut above', shows: { root: [4, 2, 6, 1, 3], a: 2, b: 3 } },
    { title: 'Looking at one goal only', text: 'Whoever follows only the way to `a` does not notice that `b` went the other way long ago.', wrong: 'Follows only the way to a until one of the goals is reached', shows: { root: [4, 2, 6], a: 2, b: 6 } },
    { title: 'Searching between the numbers', text: 'Every hut that they share last has a number from `a` to `b`, but many others do as well. Only the first one of them on the way down is right.', wrong: 'Returns the hut whose number lies closest to the middle of both', shows: { root: [9, 5, null, 3, 7], a: 3, b: 9 } },
  ],
  questions: [
    { q: 'What is different in a tree without order?', a: 'There a number does not tell the direction. So both sides have to be searched, and every node reports what was found below it. That takes n steps instead of h.' },
    { q: 'How far apart are the two huts?', a: 'Take the last hut they share and add up the steps from there to `a` and from there to `b`. No shorter way exists in a tree.' },
    { q: 'What if one of the huts does not exist?', a: 'The walk would still give an answer, but it would mean nothing. Search for both numbers first, that costs two more walks down.' },
    { q: 'Do I need recursion for this?', a: 'No. After each comparison only one way remains, and nothing has to be done on the way back. A loop with one variable is enough.' },
  ],
  related: ['lowest-common-ancestor', 'search-in-a-search-tree', 'is-it-a-search-tree'],
}
