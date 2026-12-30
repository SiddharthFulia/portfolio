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

export default {
  rank: 117,
  title: 'Insert into a balanced tree',
  known: ['AVL tree', 'self-balancing tree', 'tree rotation'],
  also: ['AVL insertion', 'balanced BST insert', 'height-balanced tree'],
  level: 'hard',
  tags: ['tree', 'recursion'],
  topics: ['balanced-trees', 'bst'],
  about: 'Values arrive one after the other, often in rising order. Keep the search tree low all the time by turning nodes.',

  task: [
    'An archive numbers its letters, and the numbers `values` arrive one at a time. Insert each of them into a search tree, in which smaller values hang on the left of a node and larger ones on the right. People search in it all the time, so it has to stay balanced after every single insertion.',
    'Balanced means: at each node, the left and the right side differ by at most one level. Return the root after the last value. Several trees can be right, and each balanced search tree with all values is accepted.',
  ],
  call: {
    name: 'insertAll',
    takes: { values: { type: 'int[]', label: 'Values in the order of arrival', min: -1000000000, max: 1000000000, least: 1, upTo: 10000, most: 10 } },
    gives: 'tree',
    valid({ values }) {
      const twice = values.find((x, i) => values.length < 100 && values.indexOf(x) !== i)
      return twice === undefined ? undefined : `Values: ${twice} arrives twice, but all values have to be different.`
    },
  },
  same(got, want, { values }) {
    const { values: read, even } = readTree(got ?? []), sorted = [...values].sort((a, b) => a - b)
    return even && read.length === sorted.length && read.every((x, i) => x === sorted[i])
  },
  examples: [
    { in: { values: [10, 20, 30, 40, 50, 35] }, out: [30, 20, 40, 10, null, 35, 50], why: 'Without any care everything would hang on the right of 10, in five levels. Here there are three, and no two sides differ by more than one.' },
    { in: { values: [1, 2, 3, 4, 5, 6, 7] }, out: [4, 2, 6, 1, 3, 5, 7], why: 'Values in rising order would give a chain of seven levels. Three are enough here.' },
    { in: { values: [5, 9] }, out: [5, null, 9], why: 'One level against none is allowed. 9 with 5 on its left would be right as well.' },
  ],
  limits: [
    { is: '1 to 10,000 values', so: 'In a chain the insertions alone can take 50 million steps. A balanced tree never has more than 18 levels here.' },
    { is: 'Every value arrives once. The smallest can be -1,000,000,000, the largest 1,000,000,000', met: ({ values }) => values.includes(-1000000000) && values.includes(1000000000) },
  ],
  hints: [
    'After an insertion, at which nodes can the balance have changed at all?',
    'Suppose the left side of a node has become two levels deeper than the right one. Bring its left child up into its place. What happens to the depths?',
    'Try it with 30, 10, 20 as well. If the deep part lies on the inner side, one turn does not help. What has to happen before?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree, with the levels of each branch' } },
    *steps({ values }) {
      const cells = values
      const draw = (say, kids, root, notes, tone = {}) => ({ say, tree: { cells, kids: [...kids, ...Array(cells.length - kids.length).fill([null, null])], root, notes, tone } })
      yield draw('Values arrive one at a time. First 10, then 20, which goes to the right.', [[null, 1], [null, null]], 0, { 0: '2', 1: '1' })
      yield draw('Now 30. In a plain search tree it hangs below 20. Right of 10 are two levels, left of it nothing.', [[null, 1], [null, 2], [null, null]], 0, { 0: '3', 1: '2', 2: '1' }, { bad: [0], now: [2] })
      yield draw('That is one level too many. With 20 on top the order is still right, and both sides are equal.', [[null, null], [0, 2], [null, null]], 1, { 0: '1', 1: '2', 2: '1' }, { good: [1, 2, 0] })
      yield draw('It goes on with 40 and 50, and again one side becomes too deep, this time below 30.', [[null, null], [0, 2], [null, 3], [null, 4], [null, null]], 1, { 0: '1', 1: '4', 2: '3', 3: '2', 4: '1' }, { bad: [2], now: [4] })
      yield draw('At the end all six values are in the tree, and at no node do the two sides differ by more than one level.', [[null, null], [0, null], [1, 3], [5, 4], [null, null], [null, null]], 2, { 0: '1', 1: '2', 2: '3', 3: '2', 4: '1', 5: '1' }, { good: [0, 1, 2, 3, 4, 5] })
    },
  },
  cases: [
    { name: 'One value', in: { values: [8] } },
    { name: 'Three falling values', in: { values: [9, 6, 2] } },
    { name: 'Inner side, left then right', in: { values: [30, 10, 20] } },
    { name: 'Inner side, right then left', in: { values: [10, 30, 20] } },
    { name: 'A part has to change sides', in: { values: [50, 30, 60, 20, 40, 10] } },
    { name: 'Inner side with parts below', in: { values: [50, 20, 60, 10, 40, 70, 30] } },
    { name: 'From both ends to the middle', in: { values: [1, 10, 2, 9, 3, 8, 4, 7, 5, 6] } },
    { name: 'Two double turns, one above the other', in: { values: [1, 8, 7, 5, 4, 3, 6, 2] } },
    { name: 'Balanced without a turn', in: { values: [4, 2, 6, 1, 3, 5, 7] } },
    { name: 'Falling from the largest to the smallest', in: { values: [1000000000, 5, 0, -5, -70, -1000000000] } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(3, 10)) {
    let x = -10
    const sorted = r.list(n, () => { x += r.int(1, 8); return x })
    return { values: r.chance(0.3) ? sorted : r.shuffle(sorted) }
  },
  worst: (n) => ({ values: range(0, n) }),

  approaches: [
    {
      id: 'link-all-nodes-anew',
      name: 'Keep a sorted row and link all nodes anew',
      time: 'O(n²)', space: 'O(n)',
      cost: 'After each arrival all nodes so far get new neighbours, for n values about n²/2 of them. Finding the place in the row costs just as much.',
      idea: [
        'Keep all nodes in a row in rising order. A new value is pushed into its place in the row.',
        'Then build the tree from the row: the middle node goes on top, the left half becomes the left side, the right half the right side, and so on.',
      ],
      right: 'The two halves of a row differ by at most one node, and therefore by at most one level. The same is true for each half and its halves. So the tree is balanced at every node, and the row keeps the order right.',
      use: 'When values arrive rarely, or many at once: insert all of them into the row and link the nodes a single time.',
      views: { row: { type: 'row', label: 'nodes in rising order' }, tree: { type: 'tree', label: 'tree' } },
      *steps({ values }) {
        const kids = values.map(() => [null, null]), row = []
        let root = null, linked = 0
        const draw = (at, say, tone = {}, rowTone = {}) => ({ at, say, vars: { linked }, row: { cells: row.map((i) => values[i]), tone: rowTone }, tree: { cells: values, kids, root: root === null ? [] : [root], tone } })
        const build = (lo, hi) => { if (lo > hi) return null; const middle = (lo + hi) >> 1, i = row[middle]; kids[i][0] = build(lo, middle - 1); kids[i][1] = build(middle + 1, hi); linked++; return i }
        for (const [i, value] of values.entries()) {
          let place = row.length
          while (place > 0 && values[row[place - 1]] > value) place--
          row.splice(place, 0, i)
          yield draw('place', `${value} arrives. ${i === 0 ? 'It is the first in the row.' : `In the row it belongs ${place === 0 ? `before ${values[row[1]]}` : place === i ? `behind ${values[row[place - 1]]}` : `between ${values[row[place - 1]]} and ${values[row[place + 1]]}`}.`}`, {}, { now: [place] })
          root = build(0, i)
          yield draw('build', i === 0 ? 'One node is the whole tree.' : `Link ${i === 1 ? 'both' : `all ${i + 1}`} nodes anew: ${values[root]} is in the middle and goes on top, then the same in both halves.`, { now: [i], ...(root === i ? {} : { pair: [root] }) }, { pair: [i >> 1] })
        }
        yield draw('done', `The last value is in. In all, nodes were linked ${linked} times for ${values.length} ${values.length === 1 ? 'value' : 'values'}.`, { good: row })
        return levels(values, kids, root)
      },
      code: {
        python: `
def insert_all(values):
    row, root = [], None
    for value in values:
        place = len(row)                                #@ place
        while place > 0 and row[place - 1].value > value:   #@ place
            place -= 1                                  #@ place
        row.insert(place, TreeNode(value))              #@ place
        root = link(row, 0, len(row) - 1)               #@ build
    return root                                         #@ done


def link(row, lo, hi):
    if lo > hi:
        return None
    middle = (lo + hi) // 2                             #@ build
    top = row[middle]                                   #@ build
    top.left = link(row, lo, middle - 1)
    top.right = link(row, middle + 1, hi)
    return top
`,
        js: `
function insertAll(values) {
  const row = [];
  let root = null;
  for (const value of values) {
    let place = row.length;                             //@ place
    while (place > 0 && row[place - 1].value > value) place--;   //@ place
    row.splice(place, 0, new TreeNode(value));          //@ place
    root = link(row, 0, row.length - 1);                //@ build
  }
  return root;                                          //@ done
}

function link(row, lo, hi) {
  if (lo > hi) return null;
  const middle = (lo + hi) >> 1, top = row[middle];     //@ build
  top.left = link(row, lo, middle - 1);
  top.right = link(row, middle + 1, hi);
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode insertAll(int[] values) {
    List<TreeNode> row = new ArrayList<>();
    TreeNode root = null;
    for (int value : values) {
      int place = row.size();                               //@ place
      while (place > 0 && row.get(place - 1).value > value) place--;   //@ place
      row.add(place, new TreeNode(value));                  //@ place
      root = link(row, 0, row.size() - 1);                  //@ build
    }
    return root;                                            //@ done
  }

  static TreeNode link(List<TreeNode> row, int lo, int hi) {
    if (lo > hi) return null;
    int middle = (lo + hi) / 2;                             //@ build
    TreeNode top = row.get(middle);                         //@ build
    top.left = link(row, lo, middle - 1);
    top.right = link(row, middle + 1, hi);
    return top;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* link(const vector<TreeNode*>& row, int lo, int hi) {
  if (lo > hi) return nullptr;
  int middle = (lo + hi) / 2;                               //@ build
  TreeNode* top = row[middle];                              //@ build
  top->left = link(row, lo, middle - 1);
  top->right = link(row, middle + 1, hi);
  return top;
}

TreeNode* insertAll(const vector<int>& values) {
  vector<TreeNode*> row;
  TreeNode* root = nullptr;
  for (int value : values) {
    int place = row.size();                                 //@ place
    while (place > 0 && row[place - 1]->value > value) place--;   //@ place
    row.insert(row.begin() + place, new TreeNode(value));   //@ place
    root = link(row, 0, row.size() - 1);                    //@ build
  }
  return root;                                              //@ done
}
`,
      },
    },
    {
      id: 'turn-where-it-leans',
      name: 'Turn a node as soon as one side is too deep',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'A balanced tree of n values has at most about 1.44 · log₂ n levels. An insertion visits one node per level, and at most two turns follow, each with a few steps.',
      idea: [
        'Every node notes how many levels its branch has. Insert the value as in a plain search tree. Only the nodes on the way down got something new below them, so check just these on the way back up: renew the note and compare both sides.',
        'If the left side is two levels deeper, turn the node to the right: its left child comes up into its place, and the node goes down on the other side. For the right side it is the other way round.',
        'One case needs more. If the deep part is on the inner side of the child, a single turn would only carry it over to the other side. Turn the child outwards first, then the node.',
      ],
      right: 'A turn keeps the order from left to right, so it is always a search tree. Before the insertion the sides differed by at most one, so afterwards by at most two. The turns take one level from the deep side and give one to the other. After that the branch is as deep as it was before the insertion, and nothing changes any more for the nodes above.',
      use: 'For sorted data that changes all the time and is searched even more often. Many libraries use relatives of this tree with looser rules.',
      views: { tree: { type: 'tree', label: 'tree, with the levels of each branch' } },
      *steps({ values }) {
        const kids = [], height = []
        let root = null
        const high = (i) => (i === null ? 0 : height[i]), measure = (i) => { height[i] = 1 + Math.max(...kids[i].map(high)) }
        const all = (n) => (n === 0 ? 'nothing' : n === 1 ? 'one level' : `${n} levels`)
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: { cells: values.slice(0, kids.length), kids, root: root === null ? [] : [root], notes: Object.fromEntries(height.map((h, i) => [i, `${h}`])), tone } })
        const hang = (from, old, now) => { if (from === null) root = now; else kids[from][kids[from].indexOf(old)] = now }
        const turn = (i, s, from) => { const top = kids[i][s]; kids[i][s] = kids[top][1 - s]; kids[top][1 - s] = i; measure(i); measure(top); hang(from, i, top); return top }
        for (const [i, value] of values.entries()) {
          const path = []
          let at = root
          while (at !== null) { path.push(at); at = kids[at][value < values[at] ? 0 : 1] }
          kids.push([null, null]); height.push(1)
          const from = path.at(-1) ?? null, side = from !== null && value > values[from] ? 1 : 0
          if (from === null) root = i; else kids[from][side] = i
          yield draw(from === null ? 'new' : [...new Set(path.map((p) => (value < values[p] ? 'left' : 'right'))), 'new'], from === null ? `${value} is the first node, a branch with one level.` : `${value} arrives. Its free place is ${side ? 'right' : 'left'} of ${values[from]}.`, { now: [i], pair: path })
          for (let k = path.length - 1; k >= 0; k--) {
            const node = path[k], above = path[k - 1] ?? null
            measure(node)
            const [l, r] = kids[node].map(high), lean = l - r
            yield draw('check', `Back at ${values[node]}: ${all(l)} on the left, ${r === l ? 'just as many' : all(r)} on the right. ${Math.abs(lean) < 2 ? 'That is allowed.' : 'A difference of two is too much.'}`, Math.abs(lean) < 2 ? { now: [node] } : { bad: [node] }, { left: l, right: r })
            if (Math.abs(lean) < 2) continue
            const s = lean > 0 ? 0 : 1, child = kids[node][s], [outer, inner] = [kids[child][s], kids[child][1 - s]].map(high), word = ['left', 'right']
            if (inner > outer) {
              const grand = kids[child][1 - s]
              turn(child, 1 - s, node)
              yield draw(`${word[s]}-inner`, `The deep part is on the inner side, below ${values[grand]}. So turn ${values[child]} to the ${word[s]} first. Now ${values[grand]} is above ${values[child]}.`, { now: [grand], pair: [child], bad: [node] })
            }
            const top = turn(node, s, above), moved = kids[node][s]
            yield draw(`${word[s]}-outer`, `Turn ${values[node]} to the ${word[1 - s]}: ${values[top]} comes up, ${values[node]} goes down${moved === null ? '' : `, and ${values[moved]} changes over to ${values[node]}`}. Both sides have ${all(high(kids[top][0]))} now.`, { good: [top], pair: [node], ...(moved === null ? {} : { kept: [moved] }) })
          }
        }
        yield draw('done', `All values are in, and the tree has ${all(height[root])}.`, { good: range(0, values.length) })
        return levels(values, kids, root)
      },
      code: {
        python: `
def insert_all(values):
    root = None
    for value in values:
        root = insert(root, value)
    return root                                         #@ done


def insert(node, value):
    if not node:
        node = TreeNode(value)                          #@ new
        node.height = 1                                 #@ new
        return node
    if value < node.value:
        node.left = insert(node.left, value)            #@ left
    else:
        node.right = insert(node.right, value)          #@ right
    measure(node)                                       #@ check
    lean = height(node.left) - height(node.right)       #@ check
    if lean > 1:
        if height(node.left.left) < height(node.left.right):
            node.left = turn_left(node.left)            #@ left-inner
        return turn_right(node)                         #@ left-outer
    if lean < -1:
        if height(node.right.right) < height(node.right.left):
            node.right = turn_right(node.right)         #@ right-inner
        return turn_left(node)                          #@ right-outer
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
function insertAll(values) {
  let root = null;
  for (const value of values) root = insert(root, value);
  return root;                                          //@ done
}

function insert(node, value) {
  if (!node) return measure(new TreeNode(value));       //@ new
  if (value < node.value) {
    node.left = insert(node.left, value);               //@ left
  } else {
    node.right = insert(node.right, value);             //@ right
  }
  measure(node);                                        //@ check
  const lean = height(node.left) - height(node.right);  //@ check
  if (lean > 1) {
    if (height(node.left.left) < height(node.left.right)) {
      node.left = turnLeft(node.left);                  //@ left-inner
    }
    return turnRight(node);                             //@ left-outer
  }
  if (lean < -1) {
    if (height(node.right.right) < height(node.right.left)) {
      node.right = turnRight(node.right);               //@ right-inner
    }
    return turnLeft(node);                              //@ right-outer
  }
  return node;
}

function height(node) {
  return node ? node.height : 0;
}

function measure(node) {
  node.height = 1 + Math.max(height(node.left), height(node.right));
  return node;
}

function turnRight(node) {
  const top = node.left;
  node.left = top.right;
  top.right = measure(node);
  return measure(top);
}

function turnLeft(node) {
  const top = node.right;
  node.right = top.left;
  top.left = measure(node);
  return measure(top);
}
`,
        java: `
class Solution {
  static class Node extends TreeNode {
    int height = 1;
    Node(int value) { super(value); }
  }

  static TreeNode insertAll(int[] values) {
    TreeNode root = null;
    for (int value : values) root = insert(root, value);
    return root;                                            //@ done
  }

  static TreeNode insert(TreeNode node, int value) {
    if (node == null) return new Node(value);               //@ new
    if (value < node.value) {
      node.left = insert(node.left, value);                 //@ left
    } else {
      node.right = insert(node.right, value);               //@ right
    }
    measure(node);                                          //@ check
    int lean = height(node.left) - height(node.right);      //@ check
    if (lean > 1) {
      if (height(node.left.left) < height(node.left.right)) {
        node.left = turnLeft(node.left);                    //@ left-inner
      }
      return turnRight(node);                               //@ left-outer
    }
    if (lean < -1) {
      if (height(node.right.right) < height(node.right.left)) {
        node.right = turnRight(node.right);                 //@ right-inner
      }
      return turnLeft(node);                                //@ right-outer
    }
    return node;
  }

  static int height(TreeNode node) {
    return node == null ? 0 : ((Node) node).height;
  }

  static TreeNode measure(TreeNode node) {
    ((Node) node).height = 1 + Math.max(height(node.left), height(node.right));
    return node;
  }

  static TreeNode turnRight(TreeNode node) {
    TreeNode top = node.left;
    node.left = top.right;
    top.right = measure(node);
    return measure(top);
  }

  static TreeNode turnLeft(TreeNode node) {
    TreeNode top = node.right;
    node.right = top.left;
    top.left = measure(node);
    return measure(top);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Node : TreeNode {
  int height = 1;
  Node(int value) : TreeNode(value) {}
};

int height(TreeNode* node) {
  return node ? static_cast<Node*>(node)->height : 0;
}

TreeNode* measure(TreeNode* node) {
  static_cast<Node*>(node)->height = 1 + max(height(node->left), height(node->right));
  return node;
}

TreeNode* turnRight(TreeNode* node) {
  TreeNode* top = node->left;
  node->left = top->right;
  top->right = measure(node);
  return measure(top);
}

TreeNode* turnLeft(TreeNode* node) {
  TreeNode* top = node->right;
  node->right = top->left;
  top->left = measure(node);
  return measure(top);
}

TreeNode* insert(TreeNode* node, int value) {
  if (!node) return new Node(value);                        //@ new
  if (value < node->value) {
    node->left = insert(node->left, value);                 //@ left
  } else {
    node->right = insert(node->right, value);               //@ right
  }
  measure(node);                                            //@ check
  int lean = height(node->left) - height(node->right);      //@ check
  if (lean > 1) {
    if (height(node->left->left) < height(node->left->right)) {
      node->left = turnLeft(node->left);                    //@ left-inner
    }
    return turnRight(node);                                 //@ left-outer
  }
  if (lean < -1) {
    if (height(node->right->right) < height(node->right->left)) {
      node->right = turnRight(node->right);                 //@ right-inner
    }
    return turnLeft(node);                                  //@ right-outer
  }
  return node;
}

TreeNode* insertAll(const vector<int>& values) {
  TreeNode* root = nullptr;
  for (int value : values) root = insert(root, value);
  return root;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Inserts as usual and never turns',
      js: `
function insertAll(values) {
  let root = null;
  for (const value of values) {
    const fresh = new TreeNode(value);
    if (!root) { root = fresh; continue; }
    for (let node = root; ;) {
      const side = value < node.value ? 'left' : 'right';
      if (!node[side]) { node[side] = fresh; break; }
      node = node[side];
    }
  }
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
function insert(node, value) {
  if (!node) return measure(new TreeNode(value));
  if (value < node.value) node.left = insert(node.left, value); else node.right = insert(node.right, value);
  measure(node);
  const lean = height(node.left) - height(node.right);
  return lean > 1 ? right(node) : lean < -1 ? left(node) : node;
}
function insertAll(values) { return values.reduce(insert, null); }
`,
    },
    {
      name: 'Loses a part when it turns',
      js: `
const height = (node) => (node ? node.height : 0);
const measure = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); return node; };
const right = (node) => { const top = node.left; node.left = null; top.right = measure(node); return measure(top); };
const left = (node) => { const top = node.right; node.right = null; top.left = measure(node); return measure(top); };
function insert(node, value) {
  if (!node) return measure(new TreeNode(value));
  if (value < node.value) node.left = insert(node.left, value); else node.right = insert(node.right, value);
  measure(node);
  const lean = height(node.left) - height(node.right);
  if (lean > 1) { if (height(node.left.left) < height(node.left.right)) node.left = left(node.left); return right(node); }
  if (lean < -1) { if (height(node.right.right) < height(node.right.left)) node.right = right(node.right); return left(node); }
  return node;
}
function insertAll(values) { return values.reduce(insert, null); }
`,
    },
    {
      name: 'Compares the sides only at the root',
      js: `
const height = (node) => (node ? node.height : 0);
const measure = (node) => { node.height = 1 + Math.max(height(node.left), height(node.right)); return node; };
const right = (node) => { const top = node.left; node.left = top.right; top.right = measure(node); return measure(top); };
const left = (node) => { const top = node.right; node.right = top.left; top.left = measure(node); return measure(top); };
function insert(node, value) {
  if (!node) return measure(new TreeNode(value));
  if (value < node.value) node.left = insert(node.left, value); else node.right = insert(node.right, value);
  return measure(node);
}
function insertAll(values) {
  let root = null;
  for (const value of values) {
    root = insert(root, value);
    const lean = height(root.left) - height(root.right);
    if (lean > 1) { if (height(root.left.left) < height(root.left.right)) root.left = left(root.left); root = right(root); }
    if (lean < -1) { if (height(root.right.right) < height(root.right.left)) root.right = right(root.right); root = left(root); }
  }
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting that the values are well mixed', text: 'In random order a plain search tree stays low enough. But dates, numbers and names often arrive sorted, and then it becomes a chain.', wrong: 'Inserts as usual and never turns', shows: { values: [1, 2, 3] } },
    { title: 'One turn for all cases', text: 'If the deep part lies between the node and its child, a single turn only moves it to the other side, and the tree leans the other way. The child has to be turned first.', wrong: 'Knows only single turns', shows: { values: [30, 10, 20] } },
    { title: 'Losing the middle part', text: 'The child that comes up may have a branch on the side where the node goes. That branch changes over to the node. In small examples it is often empty, so the mistake stays hidden.', wrong: 'Loses a part when it turns', shows: { values: [50, 30, 60, 20, 40, 10] } },
    { title: 'Checking only the root', text: 'The root can look balanced while a node below it leans too far. All nodes on the way back up have to be checked, from the bottom to the top.', wrong: 'Compares the sides only at the root', shows: { values: [1, 2, 3, 4, 5, 6] } },
    { title: 'Forgetting the notes after a turn', text: 'Two nodes have other children after a turn, so their levels have to be counted again, the lower one first. With old notes the next decisions are made on wrong numbers.' },
  ],
  questions: [
    { q: 'Why not collect all values, sort them once and build the tree at the end?', a: 'If nobody searches in between, do exactly that. It is shorter and just as fast, and the tests here accept it, because they only see the last tree. The turns are for a tree that is used while it grows.' },
    { q: 'How many turns can one insertion cause?', a: 'At most two, at a single node. After them this branch is as deep as before the insertion, so all nodes above are balanced again. With deletions it is different: there each level may need turns.' },
    { q: 'What is the difference to a red-black tree?', a: 'That one allows a side to be up to twice as deep as the other. It turns less often when values come and go, but searches may take a few more steps. The idea of turning is the same.' },
    { q: 'Do I have to write this myself?', a: 'Rarely. Java has TreeMap and C++ has std::map, both balanced. In Python and JavaScript a sorted list or a sorted list of blocks is usually enough. Turns are worth knowing because they explain what these do.' },
    { q: 'How deep can such a tree get?', a: 'For 10,000 values at most 18 levels, while 14 is the lowest possible. The bound comes from the thinnest balanced trees: each needs the node counts of the two before it plus one, much like the Fibonacci numbers.' },
  ],
  related: ['turn-a-tree-at-a-node', 'balanced-search-tree-from-a-sorted-list', 'insert-into-a-search-tree'],
}
