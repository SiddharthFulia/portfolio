// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// The way back: a tree as a list, level by level
const levels = (cells, kids, root) => {
  const out = [], waiting = [root]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
// Read from left to right, and whether both sides of every node are about equally deep
const readTree = (cells) => {
  const kids = kidsOf(cells), height = cells.map(() => 0), values = [], open = []
  let node = cells.length ? 0 : null, even = true
  while (node !== null || open.length) {
    while (node !== null) { open.push(node); node = kids[node][0] }
    const i = open.pop()
    values.push(cells[i]); node = kids[i][1]
  }
  for (let i = cells.length - 1; i >= 0; i--) if (cells[i] !== null) {
    const [l, r] = kids[i].map((k) => (k === null ? 0 : height[k]))
    height[i] = 1 + Math.max(l, r)
    if (Math.abs(l - r) > 1) even = false
  }
  return { values, even }
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// The fewest and the most nodes of a balanced tree with h levels
const FEWEST = [0, 1], most = (h) => 2 ** h - 1
for (let h = 2; h < 40; h++) FEWEST[h] = FEWEST[h - 1] + FEWEST[h - 2] + 1
// A balanced search tree out of sorted values. `tall` takes as many levels as possible, pick(a, b) any whole number from a to b.
const balanced = (values, pick, tall = false) => {
  const n = values.length, cells = [], kids = []
  const grow = (from, size, h) => {
    if (!size) return null
    const ways = [[h - 1, h - 1], [h - 1, h - 2], [h - 2, h - 1]].map(([l, r]) => (l < 0 || r < 0 ? [1, 0] : [Math.max(FEWEST[l], size - 1 - most(r)), Math.min(most(l), size - 1 - FEWEST[r]), l, r])).filter(([lo, hi]) => lo <= hi)
    const [lo, hi, l, r] = ways[tall ? Math.min(ways.length - 1, pick(1, 2)) : pick(0, ways.length - 1)], left = pick(lo, hi), i = cells.length
    cells.push(values[from + left]); kids.push([null, null])
    kids[i][0] = grow(from, left, l)
    kids[i][1] = grow(from + left + 1, size - 1 - left, r)
    return i
  }
  let low = 0, high = 0
  while (most(low) < n) low++
  while (FEWEST[high + 1] <= n) high++
  return levels(cells, kids, grow(0, n, tall ? high : pick(low, high)))
}

export default {
  rank: 13011,
  title: 'Delete from a balanced tree',
  known: ['AVL tree', 'self-balancing tree', 'tree rotation'],
  also: ['AVL deletion', 'remove from a height-balanced BST', 'rebalance after delete'],
  level: 'hard',
  sections: ['binary-trees'],
  parts: { 'search-trees': 'balanced-trees' },
  tags: ['tree', 'recursion'],
  topics: ['balanced-trees', 'bst'],
  about: 'A hotel keeps its free rooms in a balanced search tree. Each guest takes one out, and the tree has to stay low all the same.',

  task: [
    'A hotel keeps the numbers of its free rooms in a search tree, smaller ones on the left, larger ones on the right. The tree is balanced: at every node the two sides differ by at most one level. The guests take the rooms of the list `taken`, one after the other. A number that is not in the tree changes nothing.',
    'Take a number out like this. If its node has at most one child, this child moves up into its place. If it has two, the next larger number is written into it, and the node of that number is taken out instead. Then go back up to the root. Where one side is two levels deeper, bring the top of this side up with a turn. Only if the tree would still lean there, turn that top the other way first.',
    'Return the tree after the last guest. It is listed level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'handOutRooms',
    takes: {
      root: { type: 'tree', label: 'Free rooms, level by level', min: 1, max: 1000000, least: 1, upTo: 50000, most: 12 },
      taken: { type: 'int[]', label: 'Rooms the guests take', min: 1, max: 1000000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'tree',
    valid({ root }) {
      const { values, even } = readTree(root)
      if (values.some((x, i) => i && x <= values[i - 1])) return 'This is no search tree. Smaller numbers belong on the left, larger ones on the right, and no number comes twice.'
      return even ? undefined : 'The tree is not balanced. At one node the two sides differ by more than one level.'
    },
  },
  examples: [
    { in: { root: [412, 306, 528, 215, 331, 503, 640, 107], taken: [503, 640, 306] }, out: [331, 215, 412, 107, null, null, 528], why: 'After 503 and 640 the left side of 412 is two levels deeper, so 306 comes up. When 306 is taken as well, the next larger number, 331, is written into its node.' },
    { in: { root: [70, 40, 90, null, 60], taken: [90] }, out: [60, 40, 70], why: 'With 40 on top the right side would be two levels deeper. So 40 turns first, and then 60 comes up.' },
    { in: { root: [70, 40, 90, 20, 60], taken: [90] }, out: [40, 20, 70, null, null, 60], why: 'Here one turn is enough: 40 comes up, and 60 changes over to 70.' },
    { in: { root: [8], taken: [5, 8, 8] }, out: [], why: 'Room 5 is not free. 8 is taken, and for the last guest it is not there any more.' },
  ],
  limits: [
    { is: '1 to 50,000 rooms in the tree', so: 'A balanced tree with so many nodes has at most 22 levels, so recursion is no trouble.' },
    { is: '1 to 50,000 guests', so: 'Each of them may touch a few nodes per level, but not the whole tree.' },
    { is: 'Room numbers from 1 to 1,000,000, each at most once in the tree', met: ({ root }) => root.includes(1) && root.includes(1000000) },
  ],
  hints: [
    'After a node has vanished, at which nodes can the depth of a side have changed? And which depth do you need to know there?',
    'Let each node note how many levels its branch has, and renew the note on the way back up. A turn changes the notes of two nodes, the lower one first.',
    'Say the left side is too deep. Its top has two sides as well, an outer and an inner one. Compare what is left and right after a turn when the outer one is deeper, when the inner one is, and when both are equal.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'free rooms, with the levels of each branch' } },
    *steps({ root }) {
      const kids = kidsOf(root), draw = (say, cells, kids, top, notes, tone = {}) => ({ say, tree: { cells, kids, root: top, notes, tone } })
      const N = null, gone = (list) => kids.map((pair) => pair.map((k) => (list.includes(k) ? N : k)))
      yield draw('Eight rooms are free. Below each node stands how many levels its branch has. No two sides differ by more than one.', root, kids, 0, { 0: '4', 1: '3', 2: '2', 3: '2', 4: '1', 5: '1', 6: '1', 7: '1' })
      yield draw('503 is taken. The node has no child and vanishes. The tree is still balanced.', root, gone([5]), 0, { 0: '4', 1: '3', 2: '2', 3: '2', 4: '1', 6: '1', 7: '1' }, { now: [2] })
      yield draw('640 is taken. Now 412 has three levels on the left and one on the right. That is not allowed.', root, gone([5, 6]), 0, { 0: '4', 1: '3', 2: '1', 3: '2', 4: '1', 7: '1' }, { bad: [0] })
      yield draw('A turn at 412: 306 comes up, 412 goes down to its right, and 331 changes over to 412.', root, [[4, 2], [3, 0], [N, N], [7, N], [N, N], [N, N], [N, N], [N, N]], 1, { 0: '2', 1: '3', 2: '1', 3: '2', 4: '1', 7: '1' }, { good: [1], now: [0], pair: [4] })
      yield draw('306 is taken, and it has two children. The next larger number, 331, is written into it, and the old node of 331 vanishes.', root.map((x, i) => (i === 1 ? 331 : x)), [[N, 2], [3, 0], [N, N], [7, N], [N, N], [N, N], [N, N], [N, N]], 1, { 0: '2', 1: '3', 2: '1', 3: '2', 7: '1' }, { now: [1] })
    },
  },
  hidden: [
    { name: 'A room that was never free', in: { root: [20, 10, 30], taken: [1000000, 30, 30] }, breaks: 'Walking on below an empty place. Room 1,000,000 is not there, and 30 only for the first guest.' },
    { name: 'The deep part lies inside', in: { root: [30, 20, 60, null, null, 45], taken: [20] }, breaks: 'A single turn. It would bring 60 up and leave 30 and 45 in a chain below it.', catches: ['Knows only single turns', 'Takes out as usual and never turns'] },
    { name: 'Both parts equally deep', in: { root: [30, 20, 60, null, null, 45, 80], taken: [20] }, breaks: 'Turning 60 first although it is not needed. One turn brings 60 up and is enough.', catches: ['Turns twice when both parts are equally deep'] },
    { name: 'Two children', in: { root: [40, 20, 60, 10, 30, 50, 70], taken: [40, 20] }, breaks: 'Writing the next smaller number into the node. The task asks for the next larger one: first 50, then 30.', catches: ['Writes in the next smaller number'] },
    { name: 'Turns on two levels', in: { root: [80, 50, 110, 30, 60, 100, 120, 20, 40, null, 70, null, null, null, 130, 10], taken: [100] }, breaks: 'Stopping after the first turn. It brings 120 up, but the whole right side is one level lower now, and 80 leans as well.', catches: ['Stops after the first turn'] },
    { name: 'A turn below the number itself', in: { root: [40, 20, 70, 10, null, 60, 90, null, null, null, null, 80], taken: [40] }, breaks: 'Checking only from the node of 40 on. Its next larger number 60 vanishes further down, and there 70 leans.', catches: ['Checks only above the number that was asked for'] },
    { name: 'A next one with a child', in: { root: [40, 20, 70, 10, 30, 50, 90, null, null, null, null, null, 60], taken: [40] }, breaks: 'Dropping what hangs below the next larger number. 60 has to move up when 50 leaves its node.', catches: ['Loses the child of the next larger number'] },
    { name: 'A next one right below', in: { root: [40, 20, 50, 10, 30, null, 60], taken: [40] }, breaks: 'Cutting off the whole right side with the 50. Its child 60 has to stay and moves up.', catches: ['Loses the child of the next larger number'] },
    { name: 'The next one leaves a gap', in: { root: [30, 10, 70, null, 20, 50, 80, null, null, 40, 60], taken: [80, 30] }, breaks: 'Believing that only nodes above 30 can lean. Its next larger number 40 vanishes below 50, and there a turn is due.', catches: ['Checks only above the number that was asked for'] },
    { name: 'Two with two children', in: { root: [35, 25, 75, 15, null, 55, 85, null, null, 45, 65], taken: [75, 35] }, breaks: 'Checking from the emptied node upwards only. After 35 is gone, the lean is at a node further down on the right.', catches: ['Checks only above the number that was asked for'] },
    { name: 'The other side, twice', in: { root: [50, 20, 80, 10, 30, 70, 100, 5, null, null, null, 60, null, 90, 110, null, null, null, null, null, null, null, 120], taken: [30] }, breaks: 'Stopping after the first turn. With 10 on top the left side is in order, but 50 has two levels more on its right now.', catches: ['Stops after the first turn'] },
    { name: 'All the small ones', in: { root: [4, 2, 6, 1, 3, 5, 7], taken: [1, 2, 3] }, breaks: 'Never turning to the left. Only large numbers stay, so 6 has to come up, and 5 changes over to 4.', catches: ['Takes out as usual and never turns', 'Turns twice when both parts are equally deep'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Measuring whole branches again for each guest. Near the root that is half of the tree each time.', catches: ['measure-anew', 'Stops after the first turn', 'Writes in the next smaller number'] },
    { name: 'Largest size, always the smallest', size: 50000, make: 'worst', breaks: 'Never turning to the left, or measuring everything again. Only 1,000 of 50,000 rooms are left in the end.', catches: ['measure-anew', 'Takes out as usual and never turns'] },
    { name: 'A large one, as tall as allowed', size: 1500, make: (r, n) => {
      const values = range(0, n).map((i) => 1 + Math.floor((i * 999999) / Math.max(1, n - 1)))
      return { root: balanced(values, r.int, true), taken: r.shuffle(values).slice(0, Math.max(1, n >> 1)) }
    }, breaks: 'Stopping after the first turn. In a tree with so few nodes per level a single guest can set off turns up to the root.', catches: ['Stops after the first turn', 'Turns twice when both parts are equally deep'] },
  ],
  random(r, n) {
    if (n !== undefined) {
      const values = range(0, n).map((i) => 1 + Math.floor((i * 999999) / Math.max(1, n - 1)))
      return { root: balanced(values, r.int), taken: r.list(n, () => r.pick(values)) }
    }
    const size = r.int(1, 12), step = r.int(1, 3), values = range(1, size + 1).map((i) => i * step)
    return { root: balanced(values, r.int, r.chance(0.4)), taken: r.list(r.int(1, 5), () => (r.chance(0.9) ? r.pick(values) : r.int(1, 40))) }
  },
  worst: (n) => ({ root: balanced(range(1, n + 1), (a, b) => (a + b) >> 1), taken: range(1, Math.max(2, n - Math.min(1000, n >> 1) + 1)) }),

  approaches: [
    {
      id: 'measure-anew',
      name: 'Measure both sides anew wherever they matter',
      time: 'O(m · n)', space: 'O(log n)', growth: false,
      cost: 'With n rooms and m guests: on the way back up both sides of each node are measured to the bottom. At the root that is the whole tree, one level below about half of it, so about 2n nodes for each guest.',
      idea: [
        'Do just what the rules say. Walk down to the number, take its node out, and on the way back compare the levels of both sides at every node.',
        'How many levels does a side have? One more than the deeper one of its own two sides. That is counted from the bottom up each time somebody asks.',
      ],
      right: 'Only nodes above the vanished one have lost something below them, and all of them are checked from the bottom to the top. When a node has its turn, everything below is in order again. A turn leaves the order from left to right as it is.',
      use: 'For small trees, or to check a quicker way. Without notes in the nodes there is nothing that could be out of date.',
      views: { tree: { type: 'tree', label: 'free rooms, violet is what was measured' } },
      *steps({ root: list, taken }) {
        const cells = [...list], kids = kidsOf(list)
        let root = 0, looks = 0
        const under = (i) => (i === null ? [] : [i, ...kids[i].flatMap(under)]), high = (i) => (i === null ? 0 : 1 + Math.max(...kids[i].map(high)))
        const draw = (at, say, tone = {}) => {
          const all = under(root), place = new Map(all.map((i, k) => [i, k]))
          return { at, say, vars: { looks }, tree: { cells: all.map((i) => cells[i]), kids: all.map((i) => kids[i].map((k) => (k === null ? null : place.get(k)))), root: all.length ? 0 : [], tone: Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.filter((i) => place.has(i)).map((i) => place.get(i))])) } }
        }
        const hang = (from, old, now) => { if (from === null) root = now; else kids[from][kids[from].indexOf(old)] = now }
        const turn = (i, s, from) => { const top = kids[i][s]; kids[i][s] = kids[top][1 - s]; kids[top][1 - s] = i; hang(from, i, top); return top }
        const all = (n) => (n === 0 ? 'nothing' : n === 1 ? 'one level' : `${n} levels`)
        for (const value of taken) {
          const path = [], sides = []
          let node = root
          while (node !== null && cells[node] !== value) { const s = value < cells[node] ? 0 : 1; path.push(node); sides.push(['left', 'right'][s]); node = kids[node][s] }
          if (node === null) { yield draw([...new Set(sides), 'missing'], `${value} is not in the tree. Nothing changes.`, { now: path.slice(-1) }); continue }
          const two = kids[node][0] !== null && kids[node][1] !== null
          let out = node
          if (two) {
            path.push(node)
            for (out = kids[node][1]; kids[out][0] !== null; out = kids[out][0]) path.push(out)
            cells[node] = cells[out]
          }
          const child = kids[out][0] ?? kids[out][1]
          hang(path.at(-1) ?? null, out, child)
          yield draw([...new Set(sides), ...(two ? ['next'] : []), 'lift'], `${value} is taken. ${two ? `It had two children, so ${cells[node]} is written there, and its old node vanishes.` : child === null ? 'The node had no child and vanishes.' : `Its only child ${cells[child]} moves up.`}`, { now: two ? [node] : child === null ? path.slice(-1) : [child] })
          for (let k = path.length - 1; k >= 0; k--) {
            const i = path[k], above = path[k - 1] ?? null, seen = kids[i].flatMap(under), [l, r] = kids[i].map(high), lean = l - r
            looks += seen.length
            yield draw('check', `Measure at ${cells[i]}: ${all(l)} on the left, ${r === l ? 'just as many' : all(r)} on the right. ${Math.abs(lean) < 2 ? 'That is fine.' : 'Too much.'}`, { kept: seen, [Math.abs(lean) < 2 ? 'now' : 'bad']: [i] })
            if (Math.abs(lean) < 2) continue
            const s = lean > 0 ? 0 : 1, top = kids[i][s], word = ['left', 'right'], inner = high(kids[top][1 - s]) > high(kids[top][s])
            if (inner) turn(top, 1 - s, i)
            const up = turn(i, s, above)
            yield draw([...(inner ? [`${word[s]}-inner`] : []), `${word[s]}-outer`], `${inner ? `The inner part is the deeper one, so first ${cells[top]} turns. Then` : 'The outer part is at least as deep, so one turn is enough:'} ${cells[up]} comes up and ${cells[i]} goes down.`, { good: [up], pair: [i] })
          }
        }
        yield draw('done', `All guests have their rooms. Measuring took ${looks === 1 ? 'one look' : `${looks} looks`} at nodes.`)
        return root === null ? [] : levels(cells, kids, root)
      },
      code: {
        python: `
def hand_out_rooms(root, taken):
    for room in taken:
        root = take(root, room)
    return root                                  #@ done


def take(node, room):
    if not node:
        return None                              #@ missing
    if room < node.value:
        node.left = take(node.left, room)        #@ left
    elif room > node.value:
        node.right = take(node.right, room)      #@ right
    elif node.left and node.right:
        following = node.right                   #@ next
        while following.left:
            following = following.left
        node.value = following.value             #@ next
        node.right = take(node.right, node.value)   #@ next
    else:
        return node.left or node.right           #@ lift
    return balance(node)


def balance(node):
    lean = height(node.left) - height(node.right)   #@ check
    if lean > 1:
        if height(node.left.left) < height(node.left.right):
            node.left = turn_left(node.left)     #@ left-inner
        return turn_right(node)                  #@ left-outer
    if lean < -1:
        if height(node.right.right) < height(node.right.left):
            node.right = turn_right(node.right)   #@ right-inner
        return turn_left(node)                   #@ right-outer
    return node


def height(node):
    return 1 + max(height(node.left), height(node.right)) if node else 0


def turn_right(node):
    top = node.left
    node.left, top.right = top.right, node
    return top


def turn_left(node):
    top = node.right
    node.right, top.left = top.left, node
    return top
`,
        js: `
function handOutRooms(root, taken) {
  for (const room of taken) root = take(root, room);
  return root;                                   //@ done
}

function take(node, room) {
  if (!node) return null;                        //@ missing
  if (room < node.value) {
    node.left = take(node.left, room);           //@ left
  } else if (room > node.value) {
    node.right = take(node.right, room);         //@ right
  } else if (node.left && node.right) {
    let following = node.right;                  //@ next
    while (following.left) following = following.left;
    node.value = following.value;                //@ next
    node.right = take(node.right, node.value);   //@ next
  } else {
    return node.left ?? node.right;              //@ lift
  }
  return balance(node);
}

function balance(node) {
  const lean = height(node.left) - height(node.right);   //@ check
  if (lean > 1) {
    if (height(node.left.left) < height(node.left.right)) {
      node.left = turnLeft(node.left);           //@ left-inner
    }
    return turnRight(node);                      //@ left-outer
  }
  if (lean < -1) {
    if (height(node.right.right) < height(node.right.left)) {
      node.right = turnRight(node.right);        //@ right-inner
    }
    return turnLeft(node);                       //@ right-outer
  }
  return node;
}

function height(node) {
  return node ? 1 + Math.max(height(node.left), height(node.right)) : 0;
}

function turnRight(node) {
  const top = node.left;
  node.left = top.right;
  top.right = node;
  return top;
}

function turnLeft(node) {
  const top = node.right;
  node.right = top.left;
  top.left = node;
  return top;
}
`,
        java: `
class Solution {
  static TreeNode handOutRooms(TreeNode root, int[] taken) {
    for (int room : taken) root = take(root, room);
    return root;                                 //@ done
  }

  static TreeNode take(TreeNode node, int room) {
    if (node == null) return null;               //@ missing
    if (room < node.value) {
      node.left = take(node.left, room);         //@ left
    } else if (room > node.value) {
      node.right = take(node.right, room);       //@ right
    } else if (node.left != null && node.right != null) {
      TreeNode following = node.right;           //@ next
      while (following.left != null) following = following.left;
      node.value = following.value;              //@ next
      node.right = take(node.right, node.value);   //@ next
    } else {
      return node.left != null ? node.left : node.right;   //@ lift
    }
    return balance(node);
  }

  static TreeNode balance(TreeNode node) {
    int lean = height(node.left) - height(node.right);   //@ check
    if (lean > 1) {
      if (height(node.left.left) < height(node.left.right)) {
        node.left = turnLeft(node.left);         //@ left-inner
      }
      return turnRight(node);                    //@ left-outer
    }
    if (lean < -1) {
      if (height(node.right.right) < height(node.right.left)) {
        node.right = turnRight(node.right);      //@ right-inner
      }
      return turnLeft(node);                     //@ right-outer
    }
    return node;
  }

  static int height(TreeNode node) {
    return node == null ? 0 : 1 + Math.max(height(node.left), height(node.right));
  }

  static TreeNode turnRight(TreeNode node) {
    TreeNode top = node.left;
    node.left = top.right;
    top.right = node;
    return top;
  }

  static TreeNode turnLeft(TreeNode node) {
    TreeNode top = node.right;
    node.right = top.left;
    top.left = node;
    return top;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int height(TreeNode* node) {
  return node ? 1 + max(height(node->left), height(node->right)) : 0;
}

TreeNode* turnRight(TreeNode* node) {
  TreeNode* top = node->left;
  node->left = top->right;
  top->right = node;
  return top;
}

TreeNode* turnLeft(TreeNode* node) {
  TreeNode* top = node->right;
  node->right = top->left;
  top->left = node;
  return top;
}

TreeNode* balance(TreeNode* node) {
  int lean = height(node->left) - height(node->right);   //@ check
  if (lean > 1) {
    if (height(node->left->left) < height(node->left->right)) {
      node->left = turnLeft(node->left);         //@ left-inner
    }
    return turnRight(node);                      //@ left-outer
  }
  if (lean < -1) {
    if (height(node->right->right) < height(node->right->left)) {
      node->right = turnRight(node->right);      //@ right-inner
    }
    return turnLeft(node);                       //@ right-outer
  }
  return node;
}

TreeNode* take(TreeNode* node, int room) {
  if (!node) return nullptr;                     //@ missing
  if (room < node->value) {
    node->left = take(node->left, room);         //@ left
  } else if (room > node->value) {
    node->right = take(node->right, room);       //@ right
  } else if (node->left && node->right) {
    TreeNode* following = node->right;           //@ next
    while (following->left) following = following->left;
    node->value = following->value;              //@ next
    node->right = take(node->right, node->value);   //@ next
  } else {
    return node->left ? node->left : node->right;   //@ lift
  }
  return balance(node);
}

TreeNode* handOutRooms(TreeNode* root, const vector<int>& taken) {
  for (int room : taken) root = take(root, room);
  return root;                                   //@ done
}
`,
      },
    },
    {
      id: 'note-the-levels',
      name: 'Note the levels in each node and renew them',
      time: 'O(n + m log n)', space: 'O(n)', growth: false,
      cost: 'With n rooms and m guests: all nodes are measured once at the beginning. After that each guest costs one way down and back, at most 22 nodes, and at each of them at most two turns.',
      idea: [
        'Each node notes how many levels its branch has. Then a side need not be measured, one look at its top is enough.',
        'A note can only become wrong where something below has changed. That is the way from the vanished node up to the root. So renew the notes there, from the bottom to the top, and turn where the two sides differ by two.',
        'Which turn? Look at the top of the deeper side. If its inner part is the deeper one, it has to turn first. In all other cases, also when both parts are equal, one turn is enough. And then go on upwards, because a turn can make the branch lower than it was.',
      ],
      right: 'Say the left side has h + 2 levels and the right one h. The outer part of its top has h or h + 1 levels. If it has h + 1, then after one turn the old node has a part with h or h + 1 levels beside its h, which is allowed, and the new top differs by at most one. If it has only h, the inner part has h + 1, and after both turns all four parts below have h or h − 1. In both cases the branch may end up one level lower. So the node above has to be checked too, but everything below is in order.',
      use: 'When values come and go and every search has to be quick, also the slowest one. For rare changes sorted lists are enough.',
      views: { tree: { type: 'tree', label: 'free rooms, with the levels of each branch' } },
      *steps({ root: list, taken }) {
        const cells = [...list], kids = kidsOf(list), height = cells.map(() => 0)
        let root = 0
        const high = (i) => (i === null ? 0 : height[i]), measure = (i) => { height[i] = 1 + Math.max(...kids[i].map(high)) }, under = (i) => (i === null ? [] : [i, ...kids[i].flatMap(under)])
        for (let i = cells.length - 1; i >= 0; i--) if (cells[i] !== null) measure(i)
        const draw = (at, say, tone = {}) => {
          const all = under(root), place = new Map(all.map((i, k) => [i, k]))
          return { at, say, tree: { cells: all.map((i) => cells[i]), kids: all.map((i) => kids[i].map((k) => (k === null ? null : place.get(k)))), root: all.length ? 0 : [], notes: Object.fromEntries(all.map((i, k) => [k, `${height[i]}`])), tone: Object.fromEntries(Object.entries(tone).map(([t, is]) => [t, is.filter((i) => place.has(i)).map((i) => place.get(i))])) } }
        }
        const hang = (from, old, now) => { if (from === null) root = now; else kids[from][kids[from].indexOf(old)] = now }
        const turn = (i, s, from) => { const top = kids[i][s]; kids[i][s] = kids[top][1 - s]; kids[top][1 - s] = i; measure(i); measure(top); hang(from, i, top); return top }
        const words = (is) => listed(is.map((i) => cells[i]))
        yield draw('measure', 'Measure all branches once, from the bottom to the top. Each node notes how many levels its branch has.')
        for (const value of taken) {
          const path = [], sides = []
          let node = root
          while (node !== null && cells[node] !== value) { const s = value < cells[node] ? 0 : 1; path.push(node); sides.push(['left', 'right'][s]); node = kids[node][s] }
          if (node === null) { yield draw([...new Set(sides), 'missing'], `${value} is not in the tree. All notes stay as they are.`, { now: path }); continue }
          const two = kids[node][0] !== null && kids[node][1] !== null
          let out = node
          if (two) {
            path.push(node)
            for (out = kids[node][1]; kids[out][0] !== null; out = kids[out][0]) path.push(out)
            yield draw([...new Set(sides), 'next'], `${value} is taken and has two children. Once to the right and then left to the end: the next larger number is ${cells[out]}.`, { now: [node], good: [out] })
            cells[node] = cells[out]
          }
          const child = kids[out][0] ?? kids[out][1]
          hang(path.at(-1) ?? null, out, child)
          const open = [...path]
          yield draw([...new Set(sides), ...(two ? ['next'] : []), 'lift'], `${two ? `Write ${cells[node]} into it and take out the old node.` : `${value} is taken.`} ${child === null ? 'That node had no child.' : `Its child ${cells[child]} moves up.`} ${open.length ? `The note${open.length === 1 ? '' : 's'} at ${words(open.reverse())} can be wrong now.` : root === null ? 'The tree is empty.' : 'Nothing is above it.'}`, { now: open })
          const fine = []
          let turned = false
          for (let k = path.length - 1; k >= 0; k--) {
            const i = path[k], above = path[k - 1] ?? null
            measure(i)
            const [l, r] = kids[i].map(high), lean = l - r
            if (Math.abs(lean) < 2) { fine.push(i); continue }
            yield draw('check', `${fine.length ? `${words(fine)} ${fine.splice(0).length === 1 ? 'is' : 'are'} fine. ` : ''}At ${cells[i]} the left side has ${l}, the right side ${r}. That is a difference of two.`, { bad: [i], now: kids[i].filter((k) => k !== null) })
            const s = lean > 0 ? 0 : 1, top = kids[i][s], word = ['left', 'right'], [outer, inner] = [kids[top][s], kids[top][1 - s]].map(high)
            if (inner > outer) {
              const grand = kids[top][1 - s]
              turn(top, 1 - s, i)
              yield draw(`${word[s]}-inner`, `Below ${cells[top]} the inner part is deeper, ${inner} against ${outer}. So ${cells[top]} turns first, and ${cells[grand]} comes above it.`, { now: [grand], pair: [top], bad: [i] })
            }
            const up = turn(i, s, above), moved = kids[i][s]
            yield draw(`${word[s]}-outer`, `${inner > outer ? 'Now' : inner === outer ? 'Both parts below it are equally deep, so one turn is enough:' : 'The outer part is the deeper one, so one turn is enough:'} ${cells[up]} comes up, ${cells[i]} goes down${moved === null ? '' : ` and takes over ${cells[moved]}`}.`, { good: [up], pair: [i], ...(moved === null ? {} : { kept: [moved] }) })
            turned = true
          }
          if (fine.length) yield draw('check', `${turned ? 'Further up' : 'On the way up'} the notes at ${words(fine)} are renewed. ${fine.length === 1 ? 'Its two sides differ' : 'Their sides differ'} by at most one.`, { now: fine })
        }
        yield draw('done', root === null ? 'All rooms are taken, and the tree is empty.' : `All guests are served. ${under(root).length === 1 ? 'One room is' : `${under(root).length} rooms are`} still free, on ${height[root] === 1 ? 'one level' : `${height[root]} levels`}.`, { good: under(root) })
        return root === null ? [] : levels(cells, kids, root)
      },
      code: {
        python: `
def hand_out_rooms(root, taken):
    measure_all(root)                            #@ measure
    for room in taken:
        root = take(root, room)
    return root                                  #@ done


def measure_all(node):
    if node:
        measure_all(node.left)
        measure_all(node.right)
        measure(node)


def take(node, room):
    if not node:
        return None                              #@ missing
    if room < node.value:
        node.left = take(node.left, room)        #@ left
    elif room > node.value:
        node.right = take(node.right, room)      #@ right
    elif node.left and node.right:
        following = node.right                   #@ next
        while following.left:
            following = following.left
        node.value = following.value             #@ next
        node.right = take(node.right, node.value)   #@ next
    else:
        return node.left or node.right           #@ lift
    return balance(node)


def balance(node):
    measure(node)                                #@ check
    lean = height(node.left) - height(node.right)   #@ check
    if lean > 1:
        if height(node.left.left) < height(node.left.right):
            node.left = turn_left(node.left)     #@ left-inner
        return turn_right(node)                  #@ left-outer
    if lean < -1:
        if height(node.right.right) < height(node.right.left):
            node.right = turn_right(node.right)   #@ right-inner
        return turn_left(node)                   #@ right-outer
    return node


def height(node):
    return node.height if node else 0


def measure(node):
    node.height = 1 + max(height(node.left), height(node.right))


def turn_right(node):
    top = node.left
    node.left, top.right = top.right, node
    measure(node)
    measure(top)
    return top


def turn_left(node):
    top = node.right
    node.right, top.left = top.left, node
    measure(node)
    measure(top)
    return top
`,
        js: `
function handOutRooms(root, taken) {
  measureAll(root);                              //@ measure
  for (const room of taken) root = take(root, room);
  return root;                                   //@ done
}

function measureAll(node) {
  if (!node) return;
  measureAll(node.left);
  measureAll(node.right);
  measure(node);
}

function take(node, room) {
  if (!node) return null;                        //@ missing
  if (room < node.value) {
    node.left = take(node.left, room);           //@ left
  } else if (room > node.value) {
    node.right = take(node.right, room);         //@ right
  } else if (node.left && node.right) {
    let following = node.right;                  //@ next
    while (following.left) following = following.left;
    node.value = following.value;                //@ next
    node.right = take(node.right, node.value);   //@ next
  } else {
    return node.left ?? node.right;              //@ lift
  }
  return balance(node);
}

function balance(node) {
  measure(node);                                 //@ check
  const lean = height(node.left) - height(node.right);   //@ check
  if (lean > 1) {
    if (height(node.left.left) < height(node.left.right)) {
      node.left = turnLeft(node.left);           //@ left-inner
    }
    return turnRight(node);                      //@ left-outer
  }
  if (lean < -1) {
    if (height(node.right.right) < height(node.right.left)) {
      node.right = turnRight(node.right);        //@ right-inner
    }
    return turnLeft(node);                       //@ right-outer
  }
  return node;
}

function height(node) {
  return node ? node.height : 0;
}

function measure(node) {
  node.height = 1 + Math.max(height(node.left), height(node.right));
}

function turnRight(node) {
  const top = node.left;
  node.left = top.right;
  top.right = node;
  measure(node);
  measure(top);
  return top;
}

function turnLeft(node) {
  const top = node.right;
  node.right = top.left;
  top.left = node;
  measure(node);
  measure(top);
  return top;
}
`,
        java: `
class Solution {
  static class Node extends TreeNode {
    int height;
    Node(int value) { super(value); }
  }

  static TreeNode handOutRooms(TreeNode root, int[] taken) {
    root = measureAll(root);                     //@ measure
    for (int room : taken) root = take(root, room);
    return root;                                 //@ done
  }

  static TreeNode measureAll(TreeNode node) {
    if (node == null) return null;
    Node copy = new Node(node.value);
    copy.left = measureAll(node.left);
    copy.right = measureAll(node.right);
    measure(copy);
    return copy;
  }

  static TreeNode take(TreeNode node, int room) {
    if (node == null) return null;               //@ missing
    if (room < node.value) {
      node.left = take(node.left, room);         //@ left
    } else if (room > node.value) {
      node.right = take(node.right, room);       //@ right
    } else if (node.left != null && node.right != null) {
      TreeNode following = node.right;           //@ next
      while (following.left != null) following = following.left;
      node.value = following.value;              //@ next
      node.right = take(node.right, node.value);   //@ next
    } else {
      return node.left != null ? node.left : node.right;   //@ lift
    }
    return balance(node);
  }

  static TreeNode balance(TreeNode node) {
    measure(node);                               //@ check
    int lean = height(node.left) - height(node.right);   //@ check
    if (lean > 1) {
      if (height(node.left.left) < height(node.left.right)) {
        node.left = turnLeft(node.left);         //@ left-inner
      }
      return turnRight(node);                    //@ left-outer
    }
    if (lean < -1) {
      if (height(node.right.right) < height(node.right.left)) {
        node.right = turnRight(node.right);      //@ right-inner
      }
      return turnLeft(node);                     //@ right-outer
    }
    return node;
  }

  static int height(TreeNode node) {
    return node == null ? 0 : ((Node) node).height;
  }

  static void measure(TreeNode node) {
    ((Node) node).height = 1 + Math.max(height(node.left), height(node.right));
  }

  static TreeNode turnRight(TreeNode node) {
    TreeNode top = node.left;
    node.left = top.right;
    top.right = node;
    measure(node);
    measure(top);
    return top;
  }

  static TreeNode turnLeft(TreeNode node) {
    TreeNode top = node.right;
    node.right = top.left;
    top.left = node;
    measure(node);
    measure(top);
    return top;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Node : TreeNode {
  int height = 0;
  Node(int value) : TreeNode(value) {}
};

int height(TreeNode* node) {
  return node ? static_cast<Node*>(node)->height : 0;
}

void measure(TreeNode* node) {
  static_cast<Node*>(node)->height = 1 + max(height(node->left), height(node->right));
}

TreeNode* measureAll(TreeNode* node) {
  if (!node) return nullptr;
  TreeNode* copy = new Node(node->value);
  copy->left = measureAll(node->left);
  copy->right = measureAll(node->right);
  measure(copy);
  return copy;
}

TreeNode* turnRight(TreeNode* node) {
  TreeNode* top = node->left;
  node->left = top->right;
  top->right = node;
  measure(node);
  measure(top);
  return top;
}

TreeNode* turnLeft(TreeNode* node) {
  TreeNode* top = node->right;
  node->right = top->left;
  top->left = node;
  measure(node);
  measure(top);
  return top;
}

TreeNode* balance(TreeNode* node) {
  measure(node);                                 //@ check
  int lean = height(node->left) - height(node->right);   //@ check
  if (lean > 1) {
    if (height(node->left->left) < height(node->left->right)) {
      node->left = turnLeft(node->left);         //@ left-inner
    }
    return turnRight(node);                      //@ left-outer
  }
  if (lean < -1) {
    if (height(node->right->right) < height(node->right->left)) {
      node->right = turnRight(node->right);      //@ right-inner
    }
    return turnLeft(node);                       //@ right-outer
  }
  return node;
}

TreeNode* take(TreeNode* node, int room) {
  if (!node) return nullptr;                     //@ missing
  if (room < node->value) {
    node->left = take(node->left, room);         //@ left
  } else if (room > node->value) {
    node->right = take(node->right, room);       //@ right
  } else if (node->left && node->right) {
    TreeNode* following = node->right;           //@ next
    while (following->left) following = following->left;
    node->value = following->value;              //@ next
    node->right = take(node->right, node->value);   //@ next
  } else {
    return node->left ? node->left : node->right;   //@ lift
  }
  return balance(node);
}

TreeNode* handOutRooms(TreeNode* root, const vector<int>& taken) {
  root = measureAll(root);                       //@ measure
  for (int room : taken) root = take(root, room);
  return root;                                   //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes out as usual and never turns',
      js: `
function handOutRooms(root, taken) {
  const take = (node, room) => {
    if (!node) return null;
    if (room < node.value) node.left = take(node.left, room);
    else if (room > node.value) node.right = take(node.right, room);
    else if (node.left && node.right) {
      let following = node.right;
      while (following.left) following = following.left;
      node.value = following.value;
      node.right = take(node.right, node.value);
    } else return node.left ?? node.right;
    return node;
  };
  for (const room of taken) root = take(root, room);
  return root;
}
`,
    },
    {
      name: 'Knows only single turns',
      js: `
const height = (node) => (node ? node.height : 0);
const measure = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); return node; };
const right = (node) => { const top = node.left; node.left = top.right; top.right = measure(node); return measure(top); };
const left = (node) => { const top = node.right; node.right = top.left; top.left = measure(node); return measure(top); };
const all = (node) => { if (node) { all(node.left); all(node.right); measure(node); } };
function take(node, room) {
  if (!node) return null;
  if (room < node.value) node.left = take(node.left, room);
  else if (room > node.value) node.right = take(node.right, room);
  else if (node.left && node.right) {
    let following = node.right;
    while (following.left) following = following.left;
    node.value = following.value;
    node.right = take(node.right, node.value);
  } else return node.left ?? node.right;
  measure(node);
  const lean = height(node.left) - height(node.right);
  return lean > 1 ? right(node) : lean < -1 ? left(node) : node;
}
function handOutRooms(root, taken) { all(root); return taken.reduce(take, root); }
`,
    },
    {
      name: 'Turns twice when both parts are equally deep',
      js: `
const height = (node) => (node ? node.height : 0);
const measure = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); return node; };
const right = (node) => { const top = node.left; node.left = top.right; top.right = measure(node); return measure(top); };
const left = (node) => { const top = node.right; node.right = top.left; top.left = measure(node); return measure(top); };
const all = (node) => { if (node) { all(node.left); all(node.right); measure(node); } };
function take(node, room) {
  if (!node) return null;
  if (room < node.value) node.left = take(node.left, room);
  else if (room > node.value) node.right = take(node.right, room);
  else if (node.left && node.right) {
    let following = node.right;
    while (following.left) following = following.left;
    node.value = following.value;
    node.right = take(node.right, node.value);
  } else return node.left ?? node.right;
  measure(node);
  const lean = height(node.left) - height(node.right);
  if (lean > 1) { if (height(node.left.left) <= height(node.left.right)) node.left = left(node.left); return right(node); }
  if (lean < -1) { if (height(node.right.right) <= height(node.right.left)) node.right = right(node.right); return left(node); }
  return node;
}
function handOutRooms(root, taken) { all(root); return taken.reduce(take, root); }
`,
    },
    {
      name: 'Stops after the first turn',
      js: `
const height = (node) => (node ? node.height : 0);
const measure = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); return node; };
const right = (node) => { const top = node.left; node.left = top.right; top.right = measure(node); return measure(top); };
const left = (node) => { const top = node.right; node.right = top.left; top.left = measure(node); return measure(top); };
const all = (node) => { if (node) { all(node.left); all(node.right); measure(node); } };
function handOutRooms(root, taken) {
  let done = false;
  const take = (node, room) => {
    if (!node) return null;
    if (room < node.value) node.left = take(node.left, room);
    else if (room > node.value) node.right = take(node.right, room);
    else if (node.left && node.right) {
      let following = node.right;
      while (following.left) following = following.left;
      node.value = following.value;
      node.right = take(node.right, node.value);
    } else return node.left ?? node.right;
    measure(node);
    const lean = height(node.left) - height(node.right);
    if (done || Math.abs(lean) < 2) return node;
    done = true;
    if (lean > 1) { if (height(node.left.left) < height(node.left.right)) node.left = left(node.left); return right(node); }
    if (height(node.right.right) < height(node.right.left)) node.right = right(node.right);
    return left(node);
  };
  all(root);
  for (const room of taken) { done = false; root = take(root, room); }
  return root;
}
`,
    },
    {
      name: 'Writes in the next smaller number',
      js: `
const height = (node) => (node ? node.height : 0);
const measure = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); return node; };
const right = (node) => { const top = node.left; node.left = top.right; top.right = measure(node); return measure(top); };
const left = (node) => { const top = node.right; node.right = top.left; top.left = measure(node); return measure(top); };
const all = (node) => { if (node) { all(node.left); all(node.right); measure(node); } };
function take(node, room) {
  if (!node) return null;
  if (room < node.value) node.left = take(node.left, room);
  else if (room > node.value) node.right = take(node.right, room);
  else if (node.left && node.right) {
    let before = node.left;
    while (before.right) before = before.right;
    node.value = before.value;
    node.left = take(node.left, node.value);
  } else return node.left ?? node.right;
  measure(node);
  const lean = height(node.left) - height(node.right);
  if (lean > 1) { if (height(node.left.left) < height(node.left.right)) node.left = left(node.left); return right(node); }
  if (lean < -1) { if (height(node.right.right) < height(node.right.left)) node.right = right(node.right); return left(node); }
  return node;
}
function handOutRooms(root, taken) { all(root); return taken.reduce(take, root); }
`,
    },
    {
      name: 'Checks only above the number that was asked for',
      js: `
const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
const right = (node) => { const top = node.left; node.left = top.right; top.right = node; return top; };
const left = (node) => { const top = node.right; node.right = top.left; top.left = node; return top; };
function take(node, room) {
  if (!node) return null;
  if (room < node.value) node.left = take(node.left, room);
  else if (room > node.value) node.right = take(node.right, room);
  else if (node.left && node.right) {
    let above = node, following = node.right;
    while (following.left) { above = following; following = following.left; }
    node.value = following.value;
    if (above === node) above.right = following.right; else above.left = following.right;
  } else return node.left ?? node.right;
  const lean = height(node.left) - height(node.right);
  if (lean > 1) { if (height(node.left.left) < height(node.left.right)) node.left = left(node.left); return right(node); }
  if (lean < -1) { if (height(node.right.right) < height(node.right.left)) node.right = right(node.right); return left(node); }
  return node;
}
function handOutRooms(root, taken) { return taken.reduce(take, root); }
`,
    },
    {
      name: 'Loses the child of the next larger number',
      js: `
const height = (node) => (node ? 1 + Math.max(height(node.left), height(node.right)) : 0);
const right = (node) => { const top = node.left; node.left = top.right; top.right = node; return top; };
const left = (node) => { const top = node.right; node.right = top.left; top.left = node; return top; };
const balance = (node) => {
  const lean = height(node.left) - height(node.right);
  if (lean > 1) { if (height(node.left.left) < height(node.left.right)) node.left = left(node.left); return right(node); }
  if (lean < -1) { if (height(node.right.right) < height(node.right.left)) node.right = right(node.right); return left(node); }
  return node;
};
const cutFirst = (node) => { if (!node.left) return null; node.left = cutFirst(node.left); return balance(node); };
function take(node, room) {
  if (!node) return null;
  if (room < node.value) node.left = take(node.left, room);
  else if (room > node.value) node.right = take(node.right, room);
  else if (node.left && node.right) {
    let following = node.right;
    while (following.left) following = following.left;
    node.value = following.value;
    node.right = cutFirst(node.right);
  } else return node.left ?? node.right;
  return balance(node);
}
function handOutRooms(root, taken) { return taken.reduce(take, root); }
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after one turn', text: 'When something is inserted, one repair is always enough, because the branch is then as deep as before. When something is taken out, the repaired branch can be one level lower. Then the node above may lean, and so on up to the root.', wrong: 'Stops after the first turn', shows: { root: [88, 55, 110, 33, 66, 104, 120, 22, 44, null, 77, 95, null, null, null, 11], taken: [120] } },
    { title: 'Overlooking the case of equal parts', text: 'After an insertion the two parts below the deep side are never equally deep, after a deletion they can be. Then a single turn is right. Code that was copied from inserting often turns twice here.', wrong: 'Turns twice when both parts are equally deep', shows: { root: [25, 15, 35, 10, 20], taken: [35] } },
    { title: 'Starting the check at the wrong node', text: 'A number with two children stays in the tree as a node. What vanishes is the node of the next larger number, often much further down. The check has to begin right above that one.', wrong: 'Checks only above the number that was asked for', shows: { root: [44, 22, 77, 11, null, 66, 99, null, null, null, null, 88], taken: [44] } },
    { title: 'Renewing the notes in the wrong order', text: 'After a turn the old node hangs below the new top. Its note has to be renewed first, then the one of the top. The other way round the top adds up a number that is out of date.' },
  ],
  questions: [
    { q: 'How many turns can one deletion need?', a: 'At each level of the way up at most two. In a tree with 50,000 nodes that could be about 40, but on average it is less than one, because most nodes have some room to spare.' },
    { q: 'May I take the next smaller number instead?', a: 'In real life yes, the tree stays balanced in the same way. Here the rule is fixed so that everybody gets the same tree. Some libraries take it from the deeper side and save a few turns.' },
    { q: 'Why does one repair do when inserting, but not when deleting?', a: 'An insertion makes one side too deep, and the repair takes this extra level away again, so above everything is as before. A deletion makes the other side too low, and the repair may shorten the deep side as well. Then the whole branch has lost a level.' },
    { q: 'How do red-black trees do this?', a: 'They allow one side to be up to twice as deep and mark the nodes with two colours instead of a number. In return a deletion needs at most three turns, the rest is changing colours. Many standard libraries use them.' },
  ],
  related: ['insert-into-a-balanced-tree', 'delete-from-a-search-tree', 'turn-a-tree-at-a-node', 'balance-number-of-every-node'],
}
