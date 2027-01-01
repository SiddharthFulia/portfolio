// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// A node and everything below it
const below = (kids, i) => (i === null ? [] : [i, ...below(kids, kids[i][0]), ...below(kids, kids[i][1])])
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
const count = (n) => (n === 1 ? 'one node' : `${n} nodes`)

export default {
  rank: 64,
  title: 'Search in a search tree',
  known: ['binary search tree', 'BST lookup'],
  also: ['search in a BST', 'find a value in a binary search tree'],
  level: 'easy',
  sections: ['binary-search', 'binary-trees'],
  tags: ['tree', 'binary search', 'recursion'],
  topics: ['bst', 'searching', 'trees'],
  about: 'Smaller values hang on the left, larger ones on the right. Say whether a number is in such a tree.',

  task: [
    'You get the `root` of a search tree and a number `target`. Return true if some node holds this number, otherwise false.',
    'In a search tree every value in the left part of a node is smaller than its own, every value in the right part is larger. No value occurs twice. The tree may be empty. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'contains',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 12 },
      target: { type: 'int', label: 'Number to find', min: -1000000000, max: 1000000000 },
    },
    gives: 'bool',
    valid({ root }) {
      const kids = kidsOf(root), waiting = [[0, -Infinity, Infinity]]
      if (!root.length) return undefined
      for (const [i, low, high] of waiting) {
        if (root[i] <= low || root[i] >= high) return `Search tree: ${root[i]} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
        const [l, r] = kids[i]
        if (l !== null) waiting.push([l, low, root[i]])
        if (r !== null) waiting.push([r, root[i], high])
      }
      return undefined
    },
  },
  examples: [
    { in: { root: [20, 9, 31, 4, 15, 26, 40, null, null, 12, 17], target: 26 }, out: true, why: 'The way goes from 20 to the right and from 31 to the left. There it is.' },
    { in: { root: [20, 9, 31, 4, 15, 26, 40, null, null, 12, 17], target: 13 }, out: false, why: 'The only place where 13 could hang is on the right of 12, and that place is empty.' },
    { in: { root: [6], target: 6 }, out: true, why: 'One node without children, and it holds the number.' },
    { in: { root: [], target: 3 }, out: false, why: 'An empty tree holds nothing.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Looking at all of them takes 100,000 steps. In a tree without long branches 17 steps are enough.' },
    { is: 'At most 500 levels', so: 'A recursion may go as deep as the tree. Python allows about 1,000 calls inside each other.', met: ({ root }) => root.length === 999 && root.filter((x) => x !== null).length === 500 },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000' },
  ],
  hints: [
    'Compare the number you look for with the root. It is larger. In which part of the tree can it still be?',
    'After one comparison a whole side of the tree is out. What do you do with the node you come to next?',
    'Walk down node by node. There are two ways to stop: you stand on the number, or you want to go on where there is nothing.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells, target }) {
      const kids = kidsOf(cells), draw = (say, tone = {}, vars = { target }) => ({ say, vars, tree: { cells, tone } })
      yield draw('You get a search tree and a number to look for, here 26.')
      yield draw('Everything in the left part of 20 is smaller than 20.', { now: [0], pair: below(kids, kids[0][0]) })
      yield draw('Everything in its right part is larger. The same is true for every other node.', { now: [0], pair: below(kids, kids[0][1]) })
      yield draw('26 is in the tree, so the answer is true. Its place is not asked for.', { good: [5] }, { target, answer: true })
      yield draw('25 is not there. It is close to 26, but only the number itself counts.', { bad: [5] }, { target: 25, answer: false })
    },
  },
  cases: [
    { name: 'The root itself', in: { root: [20, 9, 31], target: 20 } },
    { name: 'Smallest value, far left', in: { root: [20, 9, 31, 4, 15], target: 4 } },
    { name: 'Smaller than all', in: { root: [20, 9, 31, 4, 15], target: 1 } },
    { name: 'Larger than all', in: { root: [20, 9, 31, 4, 15], target: 99 } },
    { name: 'At the end of a zigzag', in: { root: [10, null, 90, 20, null, null, 80, 30], target: 30 } },
    { name: 'Negative numbers', in: { root: [-5, -9, 0, null, -7], target: -7 } },
    { name: 'Zero, right beside the root value', in: { root: [1, 0, 2], target: 0 } },
    { name: 'Smallest and largest number', in: { root: [0, -1000000000, 1000000000], target: 1000000000 } },
    { name: '500 levels', in: { root: Array.from({ length: 999 }, (_, i) => (i % 2 ? null : i / 2 + 1)), target: 500 } },
    { name: 'The smallest number there can be', in: { root: [0, -1000000000], target: -1000000000 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 11)) {
    let x = -10
    const sorted = r.list(n, () => { x += r.int(1, 6); return x })
    return { root: treeFrom(sorted, r.int), target: n && r.chance(0.55) ? r.pick(sorted) : r.int(-10, Math.max(10, x) + 3) }
  },
  worst: (n) => ({ root: treeFrom(Array.from({ length: n }, (_, i) => i), (lo, hi) => (lo < 480 ? lo : (lo + hi) >> 1)), target: n }),

  approaches: [
    {
      id: 'every-node',
      name: 'Look at every node',
      time: 'O(n)', space: 'O(h)',
      cost: 'If the number is missing, all n nodes were visited. The open calls take as much memory as the tree has levels, called h here.',
      idea: 'Look at the root. If it does not hold the number, search the left part in the same way, and if it is not there, the right part. An empty part holds nothing.',
      right: 'Every node is either the root, or in the left part, or in the right part. All three are searched, so no node is left out. That smaller values hang on the left is not even used.',
      use: 'For a tree without any order. In a search tree you give away what its order tells you.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), seen = []
        const draw = (at, say, tone) => ({ at, say, vars: { target, 'nodes seen': seen.length }, tree: { cells, tone: { gone: seen, ...tone } } })
        function* find(i) {
          const [l, r] = kids[i], hit = cells[i] === target
          seen.push(i)
          yield draw(hit ? 'found' : 'look', hit ? `This node holds ${target}. The answer is true, after ${count(seen.length)}.` : `${cells[i]} is not ${target}. ${l !== null ? 'Search its left part next.' : r !== null ? 'It has nothing on the left, so search its right part.' : 'Nothing hangs below it, so go back up.'}`, { [hit ? 'good' : 'now']: [i] })
          if (hit) return true
          return (l !== null && (yield* find(l))) || (r !== null && (yield* find(r)))
        }
        if (cells.length && (yield* find(0))) return true
        yield draw('empty', cells.length ? `Every part is searched and ${target} was nowhere. The answer is false.` : 'The tree is empty, so the number cannot be in it.', {})
        return false
      },
      code: {
        python: `
def contains(root, target):
    if not root:
        return False                                    #@ empty
    if root.value == target:                            #@ look
        return True                                     #@ found
    return contains(root.left, target) or contains(root.right, target)   #@ look
`,
        js: `
function contains(root, target) {
  if (!root) return false;                              //@ empty
  if (root.value === target) return true;               //@ look found
  return contains(root.left, target) || contains(root.right, target);   //@ look
}
`,
        java: `
class Solution {
  static boolean contains(TreeNode root, int target) {
    if (root == null) return false;                         //@ empty
    if (root.value == target) return true;                  //@ look found
    return contains(root.left, target) || contains(root.right, target);   //@ look
  }
}
`,
        cpp: `
bool contains(TreeNode* root, int target) {
  if (!root) return false;                                  //@ empty
  if (root->value == target) return true;                   //@ look found
  return contains(root->left, target) || contains(root->right, target);   //@ look
}
`,
      },
    },
    {
      id: 'one-side-drops-out',
      name: 'Walk down, one side drops out each time',
      time: 'O(h)', space: 'O(1)',
      growth: false,
      cost: 'One comparison per level, h levels at most. In a balanced tree with 100,000 nodes that is 17. In a tree like a chain it is still every node.',
      idea: [
        'Stand at the root and compare. If the number you look for is smaller than the value there, go to the left child. If it is larger, go to the right one.',
        'Repeat this until you stand on the number or there is no node to go to. In the second case the number is not in the tree.',
      ],
      right: 'If the number is smaller than the value of a node, it cannot be in the right part, because everything there is larger than that value. The other way round it is the same. So only nodes that cannot hold the number are left out, and the walk ends at the one place where it would have to be.',
      use: 'Always, when the tree is a search tree. Every other operation on such a tree, adding, deleting, finding the next larger value, begins with this walk.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, target }) {
        const kids = kidsOf(cells), gone = []
        let node = cells.length ? 0 : null, looks = 0
        const draw = (at, say, tone) => ({ at, say, vars: { target, ...(node === null ? {} : { 'node.value': cells[node] }) }, tree: { cells, tone: { gone, ...tone } } })
        if (node !== null) yield draw('begin', `Look for ${target}. Start at the root ${cells[0]}.`, { now: [0] })
        while (node !== null) {
          const x = cells[node], [l, r] = kids[node]
          looks++
          if (x === target) { yield draw('found', `Here is ${target}, after ${count(looks)}. The answer is true.`, { good: [node] }); return true }
          const small = target < x, out = below(kids, small ? r : l), next = small ? l : r
          yield draw(small ? 'left' : 'right', `${target} is ${small ? 'smaller' : 'larger'} than ${x}, so it can only be on the ${small ? 'left' : 'right'}. ${out.length ? `The ${small ? 'right' : 'left'} part drops out, ${count(out.length)}.` : `On the ${small ? 'right' : 'left'} there is nothing anyway.`}`, { bad: out, now: [node], pair: next === null ? [] : [next] })
          gone.push(node, ...out)
          node = next
        }
        yield draw('missing', looks ? `There is no node here, and this is the only place where ${target} could be. The answer is false.` : 'The tree has no root, so there is nothing to compare. The answer is false.', {})
        return false
      },
      code: {
        python: `
def contains(root, target):
    node = root                                         #@ begin
    while node:
        if node.value == target:
            return True                                 #@ found
        if target < node.value:                         #@ left
            node = node.left                            #@ left
        else:
            node = node.right                           #@ right
    return False                                        #@ missing
`,
        js: `
function contains(root, target) {
  let node = root;                                      //@ begin
  while (node) {
    if (node.value === target) return true;             //@ found
    if (target < node.value) {                          //@ left
      node = node.left;                                 //@ left
    } else {
      node = node.right;                                //@ right
    }
  }
  return false;                                         //@ missing
}
`,
        java: `
class Solution {
  static boolean contains(TreeNode root, int target) {
    TreeNode node = root;                                   //@ begin
    while (node != null) {
      if (node.value == target) return true;                //@ found
      if (target < node.value) {                            //@ left
        node = node.left;                                   //@ left
      } else {
        node = node.right;                                  //@ right
      }
    }
    return false;                                           //@ missing
  }
}
`,
        cpp: `
bool contains(TreeNode* root, int target) {
  TreeNode* node = root;                                    //@ begin
  while (node) {
    if (node->value == target) return true;                 //@ found
    if (target < node->value) {                             //@ left
      node = node->left;                                    //@ left
    } else {
      node = node->right;                                   //@ right
    }
  }
  return false;                                             //@ missing
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks off the tree when the number is missing',
      js: `
function contains(root, target) {
  let node = root;
  while (node.value !== target) node = target < node.value ? node.left : node.right;
  return true;
}
`,
    },
    {
      name: 'Stops at a node without children before looking at it',
      js: `
function contains(root, target) {
  let node = root;
  while (node && (node.left || node.right)) {
    if (node.value === target) return true;
    node = target < node.value ? node.left : node.right;
  }
  return false;
}
`,
    },
    {
      name: 'Mixes up left and right',
      js: `
function contains(root, target) {
  let node = root;
  while (node) {
    if (node.value === target) return true;
    node = target > node.value ? node.left : node.right;
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the number can be missing', text: 'Then the walk goes on where there is no node, and reading its value breaks the program. The loop has to ask for the node first and for its value after that.', wrong: 'Walks off the tree when the number is missing', shows: { root: [8, 5], target: 7 } },
    { title: 'Stopping one node too early', text: 'A node without children can hold the number as well. The walk ends when there is no node, not when there are no children.', wrong: 'Stops at a node without children before looking at it', shows: { root: [8, 5, 11], target: 11 } },
    { title: 'Going to the wrong side', text: 'If the number is smaller than the value of the node, it hangs on the left. Say it aloud once with real numbers, because the sign is quickly the wrong way round.', wrong: 'Mixes up left and right', shows: { root: [8, 5, 11], target: 5 } },
    { title: 'Searching both sides all the same', text: 'The answer is right, but the order of the tree is wasted. Of 100,000 nodes you then see all instead of a few.' },
  ],
  questions: [
    { q: 'Is this the same as binary search in a sorted list?', a: 'It is the same idea. One comparison rules out a part. In a list you choose the middle yourself, so it is always a half. In a tree the node decides, and how much drops out depends on its shape.' },
    { q: 'Why does the height matter and not the number of nodes?', a: 'Because the walk visits one node per level and never goes back. 100,000 nodes fit into 17 levels, but they can also form a chain with a level for each.' },
    { q: 'How do I keep a tree flat?', a: 'If values arrive in rising order, a plain search tree becomes a chain. Balanced trees turn a few nodes after each insert, so that the height stays near the logarithm of their number.' },
    { q: 'Loop or recursion?', a: 'Both visit the same nodes. The loop needs no extra memory. The recursion reads a little more like the rule itself, but it keeps an open call for every level.' },
  ],
  related: ['insert-into-a-search-tree', 'is-it-a-search-tree', 'balanced-search-tree-from-a-sorted-list'],
}
