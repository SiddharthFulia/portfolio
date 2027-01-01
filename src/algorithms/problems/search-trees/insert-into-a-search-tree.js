// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// The way back: a tree as a list, level by level
const levels = (cells, kids) => {
  const out = [], waiting = [0]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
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
  rank: 65,
  title: 'Insert into a search tree',
  known: ['BST insertion'],
  also: ['insert into a binary search tree', 'add a node to a BST'],
  level: 'medium',
  tags: ['tree', 'recursion', 'binary search'],
  topics: ['bst', 'trees'],
  about: 'Add a number to a search tree as a new leaf, so that the order stays right and no other node has to move.',

  task: [
    'You get the `root` of a search tree and a number `value` that is not in it yet. In a search tree smaller values hang on the left of a node, larger ones on the right.',
    'Add the number as a new node without children. All other nodes stay exactly where they are. Return the root of the tree. If the tree is empty, the new node is the root. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'insertValue',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: -1000000000, max: 1000000000, least: 0, upTo: 30000, most: 10 },
      value: { type: 'int', label: 'New number', min: -1000000000, max: 1000000000 },
    },
    gives: 'tree',
    valid({ root, value }) {
      if (root.includes(value)) return `New number: ${value} is in the tree already.`
      const kids = kidsOf(root), waiting = root.length ? [[0, -Infinity, Infinity]] : []
      for (const [i, low, high] of waiting) {
        if (root[i] <= low || root[i] >= high) return `Search tree: ${root[i]} does not fit where it stands. Smaller values belong on the left, larger ones on the right.`
        const [l, r] = kids[i]
        if (l !== null) waiting.push([l, low, root[i]])
        if (r !== null) waiting.push([r, root[i], high])
      }
      return undefined
    },
  },
  examples: [
    { in: { root: [14, 6, 22, 3, 9, null, 30], value: 11 }, out: [14, 6, 22, 3, 9, null, 30, null, null, null, 11], why: '11 is smaller than 14, larger than 6 and larger than 9. The free place left of 22 would be wrong, because everything there is larger than 14.' },
    { in: { root: [5, 2], value: 8 }, out: [5, 2, 8], why: '8 is larger than 5, and the right side of the root is free.' },
    { in: { root: [], value: 7 }, out: [7], why: 'The tree was empty. Now it is this one node.' },
  ],
  limits: [
    { is: '0 to 30,000 nodes', so: 'Sorting all values and building a new tree would work on 30,000 nodes for one new number.' },
    { is: 'At most 500 levels', so: 'The way from the root to the new leaf has at most 500 steps, so a recursion is fine.', met: ({ root }) => root.length === 999 && root.filter((x) => x !== null).length === 500 },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000' },
  ],
  hints: [
    'Suppose the number were already in the tree and you had to find it. Which way would you go?',
    'That way ends where there is no node. Why is this the only place where a new leaf can hang?',
    'While you walk, do not only look at the next node. You need the last one that exists, because the new node is hung onto it.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root, value }) {
      const cells = [...root, value], kids = [...kidsOf(root), [null, null]], leaf = root.length
      const draw = (say, tone = {}, hang) => ({ say, vars: { value }, tree: { cells, kids: kids.map((k, i) => (i === hang?.[0] ? k.map((x, s) => (s === hang[1] ? leaf : x)) : k)), tone } })
      yield draw('You get a search tree and a number that is missing in it, here 11.')
      yield draw('It has to become a leaf. Not everywhere is right: left of 22 there is a free place.', { bad: [leaf], now: [2] }, [2, 0])
      yield draw('But then 11 would hang in the right part of 14, where all values are larger than 14.', { bad: [leaf], now: [0] }, [2, 0])
      yield draw('Here the order stays right: 11 is smaller than 14 and larger than 6 and 9.', { good: [leaf], pair: [0, 1, 4] }, [4, 1])
      yield draw('All other nodes stay where they are. The answer is the root of the whole tree, not the new node.', { good: [leaf], now: [0] }, [4, 1])
    },
  },
  cases: [
    { name: 'One node, new one on the left', in: { root: [5], value: 1 } },
    { name: 'Smaller than all', in: { root: [40, 20, 60, 10, 30], value: 2 } },
    { name: 'Larger than all', in: { root: [40, 20, 60, 10, 30], value: 99 } },
    { name: 'Between a node and its child', in: { root: [40, 20, 60, 10, 30], value: 35 } },
    { name: 'Just below the root value', in: { root: [40, 20, 60, 10, 30, 50, 70], value: 39 } },
    { name: 'Just above the root value', in: { root: [40, 20, 60, 10, 30, 50, 70], value: 41 } },
    { name: 'At the end of a zigzag', in: { root: [10, null, 90, 20, null, null, 80, 30], value: 25 } },
    { name: 'Zero between negative and positive', in: { root: [-3, -8, 4], value: 0 } },
    { name: 'Smallest and largest number', in: { root: [0, -1000000000], value: 1000000000 } },
    { name: '500 levels', in: { root: Array.from({ length: 999 }, (_, i) => (i % 2 ? null : i / 2 + 1)), value: 501 } },
    { name: 'An empty tree and the smallest number', in: { root: [], value: -1000000000 } },
    { name: 'The root is the largest number', in: { root: [1000000000], value: 5 } },
  ],
  large: [1000, 30000],
  random(r, n = r.int(0, 9)) {
    let x = -10
    const sorted = r.list(n + 1, () => { x += r.int(1, 6); return x }), [value] = sorted.splice(r.int(0, n), 1)
    return { root: treeFrom(sorted, r.int), value }
  },
  worst: (n) => ({ root: treeFrom(Array.from({ length: n }, (_, i) => i), (lo, hi) => (lo < 480 ? lo : (lo + hi) >> 1)), value: n }),

  approaches: [
    {
      id: 'between-two-neighbours',
      name: 'Read all in order, hang it between two neighbours',
      time: 'O(n)', space: 'O(n)',
      cost: 'All n nodes are read and put into a row, although only two of them are needed in the end.',
      idea: [
        'Read the tree from left to right. That gives the values in rising order, so you see between which two neighbours the new one belongs.',
        'If the smaller neighbour has nothing on its right, hang the new node there. Otherwise the larger neighbour has nothing on its left, and it goes there.',
      ],
      right: 'Suppose the smaller neighbour has a right part. All values in it are larger than the neighbour, so the next larger value of the whole tree is the leftmost node in there, and leftmost means that nothing hangs on its left. So one of the two places is always free, and at each of them the new value is read exactly between its neighbours.',
      use: 'When you have the nodes in a row anyway. It also explains why there is always exactly one free place.',
      views: { tree: { type: 'tree', label: 'tree' }, row: { type: 'row', label: 'nodes in rising order' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root), row = []
        const draw = (at, say, vars, tone, rowTone) => ({ at, say, vars: { value, ...vars }, tree: { cells, kids, tone }, row: { cells: row.map((i) => cells[i]), tone: rowTone } })
        const read = (i) => { if (i !== null) { read(kids[i][0]); row.push(i); read(kids[i][1]) } }
        if (root.length) { read(0); yield draw('read', `Read all nodes from left to right: ${row.length === 1 ? 'there is only one' : 'the values rise'}.`, {}, { kept: row }, {}) }
        const hang = (from, side) => { cells.push(value); kids.push([null, null]); if (from !== null) kids[from][side] = cells.length - 1; return cells.length - 1 }
        if (!root.length) {
          const leaf = hang(null)
          yield draw('empty', `There is no node to hang it on. ${value} is the whole tree.`, {}, { good: [leaf] }, {})
          return [value]
        }
        let place = 0
        while (place < row.length && cells[row[place]] < value) {
          yield draw(['look', 'on'], `${cells[row[place]]} is smaller than ${value}, so ${value} comes later.`, { place }, { pair: [row[place]] }, { now: [place] })
          place++
        }
        const smaller = place ? row[place - 1] : null, larger = place < row.length ? row[place] : null
        yield draw('look', larger === null ? `${value} is larger than all. Its only neighbour is ${cells[smaller]}.` : smaller === null ? `${cells[larger]} is larger already. ${value} comes before all others.` : `${cells[larger]} is larger. So ${value} belongs between ${cells[smaller]} and ${cells[larger]}.`, { place }, { pair: [smaller, larger].filter((i) => i !== null) }, { pair: [place - 1, place].filter((i) => i >= 0 && i < row.length) })
        const free = smaller !== null && kids[smaller][1] === null, from = free ? smaller : larger
        const leaf = hang(from, free ? 1 : 0)
        yield draw(free ? 'before' : 'after', free ? `The right side of ${cells[smaller]} is free. Hang ${value} there.` : `${smaller === null ? 'There is no smaller neighbour' : `The right side of ${cells[smaller]} is taken`}, so the left side of ${cells[larger]} is free. Hang ${value} there.`, { place }, { good: [leaf], pair: [from] }, {})
        return levels(cells, kids)
      },
      code: {
        python: `
def insert_value(root, value):
    fresh = TreeNode(value)
    row = []
    read(root, row)                                     #@ read
    if not row:
        return fresh                                    #@ empty
    place = 0
    while place < len(row) and row[place].value < value:   #@ look
        place += 1                                      #@ on
    if place > 0 and not row[place - 1].right:
        row[place - 1].right = fresh                    #@ before
    else:
        row[place].left = fresh                         #@ after
    return root


def read(node, row):
    if node:
        read(node.left, row)
        row.append(node)                                #@ read
        read(node.right, row)
`,
        js: `
function insertValue(root, value) {
  const fresh = new TreeNode(value), row = [];
  read(root, row);                                      //@ read
  if (row.length === 0) return fresh;                   //@ empty
  let place = 0;
  while (place < row.length && row[place].value < value) place++;   //@ look on
  if (place > 0 && !row[place - 1].right) {
    row[place - 1].right = fresh;                       //@ before
  } else {
    row[place].left = fresh;                            //@ after
  }
  return root;
}

function read(node, row) {
  if (!node) return;
  read(node.left, row);
  row.push(node);                                       //@ read
  read(node.right, row);
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode insertValue(TreeNode root, int value) {
    TreeNode fresh = new TreeNode(value);
    List<TreeNode> row = new ArrayList<>();
    read(root, row);                                        //@ read
    if (row.isEmpty()) return fresh;                        //@ empty
    int place = 0;
    while (place < row.size() && row.get(place).value < value) place++;   //@ look on
    if (place > 0 && row.get(place - 1).right == null) {
      row.get(place - 1).right = fresh;                     //@ before
    } else {
      row.get(place).left = fresh;                          //@ after
    }
    return root;
  }

  static void read(TreeNode node, List<TreeNode> row) {
    if (node == null) return;
    read(node.left, row);
    row.add(node);                                          //@ read
    read(node.right, row);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void read(TreeNode* node, vector<TreeNode*>& row) {
  if (!node) return;
  read(node->left, row);
  row.push_back(node);                                      //@ read
  read(node->right, row);
}

TreeNode* insertValue(TreeNode* root, int value) {
  TreeNode* fresh = new TreeNode(value);
  vector<TreeNode*> row;
  read(root, row);                                          //@ read
  if (row.empty()) return fresh;                            //@ empty
  size_t place = 0;
  while (place < row.size() && row[place]->value < value) place++;   //@ look on
  if (place > 0 && !row[place - 1]->right) {
    row[place - 1]->right = fresh;                          //@ before
  } else {
    row[place]->left = fresh;                               //@ after
  }
  return root;
}
`,
      },
    },
    {
      id: 'hand-back-the-branch',
      name: 'Insert into a branch and hand it back',
      time: 'O(h)', space: 'O(h)',
      growth: false,
      cost: 'h is the number of levels. One call per level on the way down, and each of them waits until the one below is done.',
      idea: [
        'Think of a helper that inserts the number into any branch and returns the branch. For an empty branch this is short: the new node is the branch.',
        'For any other branch, compare with its top node. Give the job to the left or to the right part and hang what comes back into the same place. Then return the top node, which did not change.',
      ],
      right: 'If the part below is handled correctly, the whole branch is correct: the new number went to the side where it belongs, the other side was not touched. The empty branch at the end is certainly correct. So the same holds for each branch on the way up, and in the end for the root.',
      use: 'When something has to be done on the way back up, such as noting heights or turning nodes. Balanced trees insert in exactly this form.',
      views: { tree: { type: 'tree', label: 'tree' }, calls: { type: 'stack', label: 'open calls' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root), open = []
        const draw = (at, say, tone) => ({ at, say, vars: { value }, tree: { cells, kids, tone: { kept: open, ...tone } }, calls: { cells: open.map((i) => cells[i]) } })
        function* insert(i, from, side) {
          if (i === null) {
            cells.push(value); kids.push([null, null])
            if (from === undefined) yield draw('fresh', `The tree is empty. The new node ${value} is all there is.`, { good: [cells.length - 1] })
            return cells.length - 1
          }
          const small = value < cells[i], s = small ? 0 : 1, below = kids[i][s]
          open.push(i)
          yield draw(small ? 'left' : 'right', `${value} is ${small ? 'smaller' : 'larger'} than ${cells[i]}. Let the ${small ? 'left' : 'right'} part do it${below === null ? ', which is empty.' : `, the branch below ${cells[below]}.`}`, { now: [i], pair: below === null ? [] : [below] })
          const back = yield* insert(below, i, s)
          kids[i][s] = back
          if (below === null) yield draw('fresh', `An empty branch becomes the new node ${value}. It comes back and is hung ${small ? 'left' : 'right'} of ${cells[i]}.`, { good: [back], now: [i] })
          open.pop()
          const up = open.at(-1)
          yield draw('back', up === undefined ? `${cells[i]} is the root again. It is the answer.` : `Hand back ${cells[i]}. It hangs below ${cells[up]} as before.`, { good: [i], ...(up === undefined ? {} : { now: [up] }) })
          return i
        }
        yield* insert(root.length ? 0 : null)
        return levels(cells, kids)
      },
      code: {
        python: `
def insert_value(root, value):
    if not root:
        return TreeNode(value)                          #@ fresh
    if value < root.value:                              #@ left
        root.left = insert_value(root.left, value)      #@ left
    else:                                               #@ right
        root.right = insert_value(root.right, value)    #@ right
    return root                                         #@ back
`,
        js: `
function insertValue(root, value) {
  if (!root) return new TreeNode(value);                //@ fresh
  if (value < root.value) {                             //@ left
    root.left = insertValue(root.left, value);          //@ left
  } else {                                              //@ right
    root.right = insertValue(root.right, value);        //@ right
  }
  return root;                                          //@ back
}
`,
        java: `
class Solution {
  static TreeNode insertValue(TreeNode root, int value) {
    if (root == null) return new TreeNode(value);           //@ fresh
    if (value < root.value) {                               //@ left
      root.left = insertValue(root.left, value);            //@ left
    } else {                                                //@ right
      root.right = insertValue(root.right, value);          //@ right
    }
    return root;                                            //@ back
  }
}
`,
        cpp: `
TreeNode* insertValue(TreeNode* root, int value) {
  if (!root) return new TreeNode(value);                    //@ fresh
  if (value < root->value) {                                //@ left
    root->left = insertValue(root->left, value);            //@ left
  } else {                                                  //@ right
    root->right = insertValue(root->right, value);          //@ right
  }
  return root;                                              //@ back
}
`,
      },
    },
    {
      id: 'walk-to-the-free-place',
      name: 'Walk down to the free place',
      time: 'O(h)', space: 'O(1)',
      growth: false,
      cost: 'One comparison per level and two variables. At the end a single arrow is set.',
      idea: [
        'Look for the number as if it were in the tree: go left where it is smaller, go right where it is larger. Since it is missing, you come to a side where nothing hangs.',
        'Look before you step. If the side you want to go to is empty, stay at the node and hang the new one there.',
      ],
      right: 'At every node the comparison leaves only one side where the number may hang. So there is a single way down, and it ends at the one free place that breaks no rule. Nothing else in the tree is touched, so the order of all others stays as it was.',
      use: 'The best choice for a plain search tree. No open calls, so it works for trees of any depth.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root), path = []
        const draw = (at, say, tone, node) => ({ at, say, vars: { value, ...(node === undefined ? {} : { 'node.value': cells[node] }) }, tree: { cells, kids, tone: { kept: path, ...tone } } })
        const leaf = () => { cells.push(value); kids.push([null, null]); return cells.length - 1 }
        if (!root.length) { const i = leaf(); yield draw('empty', `There is no root yet. The new node ${value} becomes the root.`, { good: [i] }); return [value] }
        let node = 0
        yield draw('begin', `Start at the root ${cells[0]} and look for ${value}.`, { now: [0] }, 0)
        for (;;) {
          const small = value < cells[node], s = small ? 0 : 1, next = kids[node][s], side = small ? 'left' : 'right'
          const sign = `${value} is ${small ? 'smaller' : 'larger'} than ${cells[node]}`
          if (next === null) {
            yield draw(small ? 'free-left' : 'free-right', `${sign}, and on the ${side} there is nothing. This is the free place.`, { now: [node] }, node)
            const i = kids[node][s] = leaf()
            yield draw(small ? 'hang-left' : 'hang-right', `Hang ${value} ${side} of ${cells[node]}. One arrow is new, all others are as before.`, { good: [i], now: [node] }, node)
            yield draw(small ? 'done-left' : 'done-right', `Return the root ${cells[0]}. Whoever holds it can reach every node.`, { good: [i, 0] })
            return levels(cells, kids)
          }
          path.push(node)
          yield draw(small ? 'left' : 'right', `${sign}. On the ${side} is ${cells[next]}, so go there.`, { now: [next] }, node)
          node = next
        }
      },
      code: {
        python: `
def insert_value(root, value):
    if not root:
        return TreeNode(value)                          #@ empty
    node = root                                         #@ begin
    while True:
        if value < node.value:
            if not node.left:                           #@ free-left
                node.left = TreeNode(value)             #@ hang-left
                return root                             #@ done-left
            node = node.left                            #@ left
        else:
            if not node.right:                          #@ free-right
                node.right = TreeNode(value)            #@ hang-right
                return root                             #@ done-right
            node = node.right                           #@ right
`,
        js: `
function insertValue(root, value) {
  if (!root) return new TreeNode(value);                //@ empty
  let node = root;                                      //@ begin
  while (true) {
    if (value < node.value) {
      if (!node.left) {                                 //@ free-left
        node.left = new TreeNode(value);                //@ hang-left
        return root;                                    //@ done-left
      }
      node = node.left;                                 //@ left
    } else {
      if (!node.right) {                                //@ free-right
        node.right = new TreeNode(value);               //@ hang-right
        return root;                                    //@ done-right
      }
      node = node.right;                                //@ right
    }
  }
}
`,
        java: `
class Solution {
  static TreeNode insertValue(TreeNode root, int value) {
    if (root == null) return new TreeNode(value);           //@ empty
    TreeNode node = root;                                   //@ begin
    while (true) {
      if (value < node.value) {
        if (node.left == null) {                            //@ free-left
          node.left = new TreeNode(value);                  //@ hang-left
          return root;                                      //@ done-left
        }
        node = node.left;                                   //@ left
      } else {
        if (node.right == null) {                           //@ free-right
          node.right = new TreeNode(value);                 //@ hang-right
          return root;                                      //@ done-right
        }
        node = node.right;                                  //@ right
      }
    }
  }
}
`,
        cpp: `
TreeNode* insertValue(TreeNode* root, int value) {
  if (!root) return new TreeNode(value);                    //@ empty
  TreeNode* node = root;                                    //@ begin
  while (true) {
    if (value < node->value) {
      if (!node->left) {                                    //@ free-left
        node->left = new TreeNode(value);                   //@ hang-left
        return root;                                        //@ done-left
      }
      node = node->left;                                    //@ left
    } else {
      if (!node->right) {                                   //@ free-right
        node->right = new TreeNode(value);                  //@ hang-right
        return root;                                        //@ done-right
      }
      node = node->right;                                   //@ right
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills the first gap from the top',
      js: `
function insertValue(root, value) {
  const fresh = new TreeNode(value);
  if (!root) return fresh;
  const waiting = [root];
  for (const node of waiting) {
    if (!node.left) { node.left = fresh; return root; }
    if (!node.right) { node.right = fresh; return root; }
    waiting.push(node.left, node.right);
  }
}
`,
    },
    {
      name: 'Returns the last node of the walk instead of the root',
      js: `
function insertValue(root, value) {
  if (!root) return new TreeNode(value);
  let node = root, last = null;
  while (node) { last = node; node = value < node.value ? node.left : node.right; }
  if (value < last.value) last.left = new TreeNode(value); else last.right = new TreeNode(value);
  return last;
}
`,
    },
    {
      name: 'Squeezes the number in between a node and its child',
      js: `
function insertValue(root, value) {
  if (!root) return new TreeNode(value);
  if (value < root.value) {
    if (root.left && root.left.value < value) { root.left = new TreeNode(value, root.left); return root; }
    root.left = insertValue(root.left, value);
  } else {
    if (root.right && root.right.value > value) { root.right = new TreeNode(value, null, root.right); return root; }
    root.right = insertValue(root.right, value);
  }
  return root;
}
`,
    },
    {
      name: 'Forgets the empty tree',
      js: `
function insertValue(root, value) {
  let node = root;
  while (true) {
    const side = value < node.value ? 'left' : 'right';
    if (!node[side]) { node[side] = new TreeNode(value); return root; }
    node = node[side];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the first free place', text: 'In a plain binary tree any gap will do. In a search tree the new value has to fit all nodes above it, and only one gap does.', wrong: 'Fills the first gap from the top', shows: { root: [10, 5], value: 3 } },
    { title: 'Losing the root', text: 'After the walk your variable stands far down in the tree. If you return it, everything above is gone for the caller. Keep the root in a variable of its own.', wrong: 'Returns the last node of the walk instead of the root', shows: { root: [10, 5], value: 3 } },
    { title: 'Pushing in between two nodes', text: 'It looks tempting to put 8 between 10 and its left child 5. But the right part of 5 may hold a 9, and that would then hang on the left of 8. A new leaf never causes such trouble.', wrong: 'Squeezes the number in between a node and its child', shows: { root: [10, 5, null, null, 9], value: 8 } },
    { title: 'Forgetting the empty tree', text: 'Without a root there is no first node to compare with. Return the new node at once.', wrong: 'Forgets the empty tree', shows: { root: [], value: 1 } },
    { title: 'Going one step too far', text: 'If you walk until the variable is empty, you no longer know which node to hang the new one on. Look at the child first, or remember the node before.' },
  ],
  questions: [
    { q: 'Why is there exactly one place for the new leaf?', a: 'Because each node on the way forbids one of its two sides. If a second free place were allowed, there would be a node above both that sends the number to two sides at once.' },
    { q: 'Does the shape depend on the order in which values are added?', a: 'Yes, very much. Adding 1, 2, 3, 4 gives a chain to the right. Adding 2, 1, 3, 4 gives a flatter tree with the same values.' },
    { q: 'What about a number that is there already?', a: 'Here that is ruled out. In practice you either leave the tree as it is, or count in each node how often its value was added.' },
    { q: 'How do I keep the tree from growing into a chain?', a: 'Use a tree that balances itself. It inserts in the same way, then notes the heights on the way back up and turns nodes where one side got too deep.' },
  ],
  related: ['search-in-a-search-tree', 'insert-into-a-balanced-tree', 'turn-a-tree-at-a-node'],
}
