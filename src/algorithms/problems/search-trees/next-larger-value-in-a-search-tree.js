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
  rank: 277,
  title: 'Next larger value in a search tree',
  known: ['inorder successor', 'upper bound'],
  also: ['inorder successor in a BST', 'smallest value greater than x', 'successor in a binary search tree'],
  level: 'medium',
  tags: ['tree', 'binary search', 'depth-first search'],
  topics: ['bst', 'searching', 'trees'],
  about: 'The departures of a bus hang in a search tree. Which is the next one after a given time, if there is one at all?',

  task: [
    'The departures of a bus are stored in a search tree, each as the number of minutes since midnight: earlier ones hang on the left of a node, later ones on the right.',
    'You come to the stop at the minute `now`. Return the next departure, that is the smallest value of the tree that is larger than `now`. A bus that leaves at just this minute is gone. If no later one follows, or the tree is empty, return -1. The minute `now` may be in the tree or not. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'nextDeparture',
    takes: {
      root: { type: 'tree', label: 'Departures as a search tree', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 11 },
      now: { type: 'int', label: 'Minute now', min: 0, max: 1000000000 },
    },
    gives: 'int',
    valid({ root }) {
      const odd = misplaced(root)
      return odd === undefined ? undefined : `Search tree: ${odd} is on the wrong side. Earlier departures belong on the left, later ones on the right.`
    },
  },
  examples: [
    { in: { root: [48, 20, 75, 8, 33, 60, 90, null, null, 27, 41], now: 27 }, out: 33, why: 'The bus at 27 is gone. The departures after that are 33, 41, 48 and so on, and 33 comes first.' },
    { in: { root: [48, 20, 75, 8, 33, 60, 90, null, null, 27, 41], now: 50 }, out: 60, why: 'No bus leaves at 50. The first one after it is at 60.' },
    { in: { root: [48, 20, 75, 8, 33, 60, 90, null, null, 27, 41], now: 41 }, out: 48, why: 'The next departure is the root, far above the 41.' },
    { in: { root: [48, 20, 75], now: 75 }, out: -1, why: 'The last bus of the day leaves at 75, so nothing follows.' },
  ],
  limits: [
    { is: '0 to 100,000 departures', so: 'Reading all of them for a single question takes 100,000 steps, although one way down through the tree is enough.' },
    { is: 'At most 500 levels', so: 'One comparison per level makes 500 at most, and only 17 in a tree that is as flat as possible.', met: ({ root }) => height(root) === 500 },
    { is: 'Different times between 0 and 1,000,000,000' },
  ],
  hints: [
    'Compare `now` with the root. If the root is not larger, which part of the tree can you leave out at once?',
    'If the root is larger, it could be the answer. Where would a departure stand that is even closer to `now`?',
    'So you walk down one way and meet several candidates. How does each new one compare with the one before? Do you need to remember more than one?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'departures' } },
    *steps({ root: cells }) {
      const draw = (say, tone, vars = { now: 27 }) => ({ say, vars, tree: { cells, tone } })
      yield draw('You come to the stop at minute 27. When does the next bus leave?', {})
      yield draw('The bus at 27 is just gone. The next one has to leave later.', { bad: [9] })
      yield draw('These departures are later: 33, 41, 48, 60, 75, 90.', { good: [4, 10, 0, 5, 2, 6], gone: [1, 3, 9] })
      yield draw('The 48 is later too, but it is not the next one. You would wait 21 minutes instead of 6.', { bad: [0], gone: [1, 3, 9] })
      yield draw('33 is the smallest value that is larger than 27. Return 33.', { good: [4], gone: [1, 3, 9] })
    },
  },
  cases: [
    { name: 'No departures', in: { root: [], now: 5 } },
    { name: 'One departure, still to come', in: { root: [5], now: 4 } },
    { name: 'One departure, just gone', in: { root: [5], now: 5 } },
    { name: 'Before the first one', in: { root: [40, 20, 60, 10, 30, 50, 70], now: 1 } },
    { name: 'After the last one', in: { root: [40, 20, 60, 10, 30, 50, 70], now: 99 } },
    { name: 'The next one is further down', in: { root: [40, 20, 60, 10, 30, 50, 70], now: 40 } },
    { name: 'The next one is further up', in: { root: [40, 20, 60, 10, 30, 50, 70], now: 30 } },
    { name: 'A long zigzag', in: { root: [10, null, 90, 20, null, null, 80, 30, null, null, 70], now: 70 } },
    { name: 'Smallest and largest time', in: { root: [6, 0, 1000000000], now: 6 } },
    { name: 'It is time 0', in: { root: [5, 0, 9], now: 0 } },
    { name: 'After the last departure', in: { root: [5, 0, 9], now: 1000000000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 11)) {
    let x = 0
    const sorted = r.list(n, () => { x += r.int(1, 8); return x })
    return { root: treeFrom(sorted, r.int), now: n && r.chance(0.6) ? r.pick(sorted) : r.int(0, x + 2) }
  },
  // The latest departures form a branch of 483 nodes, the rest hangs below it in 17 levels
  worst(n) {
    const long = Math.min(483, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), now: 3 * (n - long - 2) }
  },

  approaches: [
    {
      id: 'read-in-order',
      name: 'List all departures and take the first later one',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every departure is read and written down, also the many that lie before `now` and the many after the answer.',
      idea: [
        'Read from left to right, the tree gives all departures in rising order. Write them into a list.',
        'Go through the list from the front. The first value that is larger than `now` is the next departure. If there is none, return -1.',
      ],
      right: 'The list rises. So all values before the first larger one are not larger than `now`, and all values behind it are larger than this one. So it is the smallest of all that are larger.',
      use: 'When many questions follow and the timetable does not change. Then keep the list and search it by halving.',
      views: { tree: { type: 'tree', label: 'departures' }, times: { type: 'row', label: 'in rising order' } },
      *steps({ root: cells, now }) {
        const kids = kidsOf(cells), order = []
        const read = (i) => { if (i !== null) { read(kids[i][0]); order.push(i); read(kids[i][1]) } }
        const draw = (at, say, tone = {}, row = {}, place) => ({ at, say, vars: { now }, tree: { cells, tone }, times: { cells: order.map((i) => cells[i]), tone: row, at: place === undefined ? {} : { place } } })
        const half = (i, name, tone) => { const from = order.length; read(i); return { from, name, tone } }
        if (cells.length) {
          const [l, r] = kids[0], places = (from) => ({ now: order.slice(from).map((_, i) => from + i) })
          if (l !== null) { const { from } = half(l); yield draw('read', `Wanted is the first departure after ${now}. List them all from left to right. The left part of ${cells[0]} comes first: ${order.map((i) => cells[i]).join(', ')}.`, { now: order.slice(from) }, places(from)) }
          const from = order.length
          order.push(0)
          yield draw('read', `${l === null ? `Wanted is the first departure after ${now}. List them all from left to right. Nothing is on the left of ${cells[0]}, so it` : `Then the root ${cells[0]}. It`} is later than ${from ? 'all of these' : 'none'}.`, { now: [0], kept: order.slice(0, from) }, places(from))
          if (r !== null) { const start = order.length; read(r); yield draw('read', `Last comes the right part: ${order.slice(start).map((i) => cells[i]).join(', ')}. The list rises from the front to the end.`, { now: order.slice(start), kept: order.slice(0, start) }, places(start)) }
        }
        const gone = []
        for (const [place, i] of order.entries()) {
          if (cells[i] > now) {
            yield draw('found', `${cells[i]} is larger than ${now}. It is the first one, and all behind it are later still. The answer is ${cells[i]}.`, { gone, good: [i] }, { gone: gone.map((_, j) => j), good: [place] }, place)
            return cells[i]
          }
          gone.push(i)
          yield draw('look', `${cells[i]} is ${cells[i] === now ? `just this minute. That bus is gone` : `not later than ${now}. That bus is gone`}, go on.`, { gone }, { gone: gone.map((_, j) => j) }, place)
        }
        yield draw('none', cells.length ? `The list is at its end and no departure is later than ${now}. Return -1.` : 'There is no departure at all. Return -1.', { gone }, { gone: gone.map((_, j) => j) })
        return -1
      },
      code: {
        python: `
def next_departure(root, now):
    times = []

    def read(node):
        if node:
            read(node.left)
            times.append(node.value)    #@ read
            read(node.right)

    read(root)
    for time in times:                  #@ look
        if time > now:                  #@ look
            return time                 #@ found
    return -1                           #@ none
`,
        js: `
function nextDeparture(root, now) {
  const times = [];
  read(root, times);
  for (const time of times) {     //@ look
    if (time > now) return time;  //@ found
  }
  return -1;                      //@ none
}

function read(node, times) {
  if (!node) return;
  read(node.left, times);
  times.push(node.value);         //@ read
  read(node.right, times);
}
`,
        java: `
import java.util.*;

class Solution {
  static int nextDeparture(TreeNode root, int now) {
    List<Integer> times = new ArrayList<>();
    read(root, times);
    for (int time : times) {        //@ look
      if (time > now) return time;  //@ found
    }
    return -1;                      //@ none
  }

  static void read(TreeNode node, List<Integer> times) {
    if (node == null) return;
    read(node.left, times);
    times.add(node.value);          //@ read
    read(node.right, times);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void read(TreeNode* node, vector<int>& times) {
  if (!node) return;
  read(node->left, times);
  times.push_back(node->value);   //@ read
  read(node->right, times);
}

int nextDeparture(TreeNode* root, int now) {
  vector<int> times;
  read(root, times);
  for (int time : times) {        //@ look
    if (time > now) return time;  //@ found
  }
  return -1;                      //@ none
}
`,
      },
    },
    {
      id: 'remember-the-last-left-turn',
      name: 'Walk down, remember the last turn to the left',
      time: 'O(h)', space: 'O(1)',
      growth: false,
      cost: 'One comparison per level, h at most. In a flat tree with 100,000 departures that is 17. Two variables are enough.',
      idea: [
        'Start at the root and keep one variable `best` for the best candidate so far. At first there is none, so it is -1.',
        'If the departure at the node is later than `now`, it is a candidate. Note it in `best`. Something even closer to `now` can only stand on its left, so turn left.',
        'If it is not later, neither it nor anything on its left will do. Turn right. When there is no node any more, `best` is the answer.',
      ],
      right: 'Each turn leaves out only what cannot be the answer. Turning right leaves out a node that is too early, and everything on its left is earlier still. Turning left leaves out what stands on the right of a candidate, and all of that is later than the candidate itself. A new candidate always comes from the left part of the one before, so it is closer to `now`, and the last one is the best.',
      use: 'The usual way, whether `now` is in the tree or not. Mirrored it finds the last departure before `now`.',
      views: { tree: { type: 'tree', label: 'departures' } },
      *steps({ root: cells, now }) {
        const kids = kidsOf(cells), out = []
        const part = (i) => (i === null ? [] : [i, ...part(kids[i][0]), ...part(kids[i][1])])
        let node = cells.length ? 0 : null, best = -1, spot = null
        const draw = (at, say, tone = {}) => ({ at, say, vars: { now, best }, tree: { cells, at: node === null ? {} : { node }, tone: { gone: out, good: spot === null ? [] : [spot], ...tone } } })
        yield draw('begin', cells.length ? `Look for the smallest departure after ${now}. In best we keep the closest one seen so far. There is none yet, so best is -1.` : 'There are no departures, so there is nothing to compare. best stays at -1.')
        while (node !== null) {
          const x = cells[node], [l, r] = kids[node], here = node
          if (x > now) {
            const old = best
            best = x; spot = node
            yield draw('candidate', `${x} is later than ${now}, so it is a candidate. ${old < 0 ? '' : `It hangs on the left of ${old}, so it is closer. `}Note it in best.`, { good: [node] })
            const skip = part(r)
            out.push(...skip)
            node = l
            yield draw('left', `${skip.length ? `Everything on the right of ${x} is later still, leave it out. ` : ''}${l === null ? 'On its left is nothing, so nothing is closer.' : `Only on its left can something closer stand. Go to ${cells[l]}.`}`)
          } else {
            const skip = part(l)
            out.push(...skip)
            yield draw('early', `${x} is ${x === now ? 'just this minute, that bus is gone' : `before ${now}, too early`}.${skip.length ? ` What hangs on its left is earlier still, so leave all of it out.` : ''}`, { bad: [here] })
            out.push(here)
            node = r
            yield draw('right', r === null ? `On the right of ${x} is nothing. The walk is over.` : `Later departures than ${x} stand on its right. Go to ${cells[r]}.`)
          }
        }
        yield draw('end', best < 0 ? `No candidate was found: no bus leaves after ${now}. Return -1.` : `Nothing closer is left. The last candidate is the answer: ${best}.`)
        return best
      },
      code: {
        python: `
def next_departure(root, now):
    best = -1                      #@ begin
    node = root
    while node:
        if node.value > now:       #@ early
            best = node.value      #@ candidate
            node = node.left       #@ left
        else:
            node = node.right      #@ right
    return best                    #@ end
`,
        js: `
function nextDeparture(root, now) {
  let best = -1;                   //@ begin
  let node = root;
  while (node) {
    if (node.value > now) {        //@ early
      best = node.value;           //@ candidate
      node = node.left;            //@ left
    } else {
      node = node.right;           //@ right
    }
  }
  return best;                     //@ end
}
`,
        java: `
class Solution {
  static int nextDeparture(TreeNode root, int now) {
    int best = -1;                 //@ begin
    TreeNode node = root;
    while (node != null) {
      if (node.value > now) {      //@ early
        best = node.value;         //@ candidate
        node = node.left;          //@ left
      } else {
        node = node.right;         //@ right
      }
    }
    return best;                   //@ end
  }
}
`,
        cpp: `
int nextDeparture(TreeNode* root, int now) {
  int best = -1;                   //@ begin
  TreeNode* node = root;
  while (node) {
    if (node->value > now) {       //@ early
      best = node->value;          //@ candidate
      node = node->left;           //@ left
    } else {
      node = node->right;          //@ right
    }
  }
  return best;                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only below the node of now and never further up',
      js: `
function nextDeparture(root, now) {
  let node = root;
  while (node && node.value !== now) node = now < node.value ? node.left : node.right;
  if (!node || !node.right) return -1;
  node = node.right;
  while (node.left) node = node.left;
  return node.value;
}
`,
    },
    {
      name: 'Stops at the first later departure on the way down',
      js: `
function nextDeparture(root, now) {
  let node = root;
  while (node) {
    if (node.value > now) return node.value;
    node = node.right;
  }
  return -1;
}
`,
    },
    {
      name: 'Also takes the bus that leaves at this very minute',
      js: `
function nextDeparture(root, now) {
  let best = -1, node = root;
  while (node) {
    if (node.value >= now) { best = node.value; node = node.left; }
    else node = node.right;
  }
  return best;
}
`,
    },
    {
      name: 'Returns the last node of the search, whatever it is',
      js: `
function nextDeparture(root, now) {
  let last = -1, node = root;
  while (node) {
    last = node.value;
    node = node.value > now ? node.left : node.right;
  }
  return last > now ? last : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Searching only below the found node', text: 'If the node has a right part, the next value is its leftmost node. If it has none, the next value stands further up: at the last node where the way turned left.', wrong: 'Looks only below the node of now and never further up', shows: { root: [5, 3], now: 3 } },
    { title: 'Being content with the first candidate', text: 'The first departure that is later than now need not be the next one. Something closer may still hang on its left.', wrong: 'Stops at the first later departure on the way down', shows: { root: [9, 6], now: 2 } },
    { title: 'Comparing with “at least”', text: 'The next value has to be larger, not equal. With an equal sign the function returns the minute you already have.', wrong: 'Also takes the bus that leaves at this very minute', shows: { root: [5, null, 8], now: 5 } },
    { title: 'Forgetting the candidate', text: 'The walk often ends at a node that is too early. The answer is then not the last node but the last one that was larger, and this one has to be remembered.', wrong: 'Returns the last node of the search, whatever it is', shows: { root: [8, 3], now: 5 } },
  ],
  questions: [
    { q: 'How do I find the next smaller value?', a: 'Swap the sides. If a node is smaller, note it and go right, otherwise go left. The last one you noted is the largest value below the given one.' },
    { q: 'Why is one candidate enough?', a: 'Because each new candidate comes from the left part of the last one, so it is smaller. And it is still larger than the given value. So the newest is always the best, and the older ones can be forgotten.' },
    { q: 'What if the nodes also know their parent?', a: 'Then you can start at the node itself. If it has a right part, go there and then left to the end. If not, climb up until you come from a left side for the first time.' },
    { q: 'Is there something like this in the standard libraries?', a: 'Yes. C++ has `upper_bound` for its sets and maps, and Java has `higher` in `TreeSet`. Both walk down a balanced search tree in just this way. Python has no such tree, there you search a sorted list by halving.' },
  ],
  related: ['search-in-a-search-tree', 'k-th-smallest-in-a-search-tree', 'common-ancestor-in-a-search-tree'],
}
