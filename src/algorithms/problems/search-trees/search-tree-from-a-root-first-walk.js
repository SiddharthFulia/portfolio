// The order root, left, right of a search tree over rising numbers. top(lo, hi) says which place of a part comes on top.
const walkFrom = (sorted, top) => {
  const out = [], waiting = [[0, sorted.length - 1]]
  while (waiting.length) {
    const [lo, hi] = waiting.pop()
    if (lo > hi) continue
    const middle = top(lo, hi)
    out.push(sorted[middle])
    waiting.push([middle + 1, hi], [lo, middle - 1])
  }
  return out
}
// The children of each place of the list, or the first number that fits into no search tree
const treeOf = (values) => {
  const kids = values.map(() => [null, null]), open = []
  let floor = -Infinity
  for (let i = 0; i < values.length; i++) {
    if (values[i] <= floor) return { odd: values[i], floor }
    let last = null
    while (open.length && values[open.at(-1)] < values[i]) { last = open.pop(); floor = values[last] }
    if (last !== null) kids[last][1] = i
    else if (open.length) kids[open.at(-1)][0] = i
    open.push(i)
  }
  return { kids }
}
const height = (kids) => { let level = kids.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// The usual list of a tree, level by level
const listOf = (cells, kids) => {
  const out = [], waiting = [cells.length ? 0 : null]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
const upTo = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 485,
  title: 'Search tree from a root-first walk',
  also: ['construct BST from preorder traversal', 'rebuild a search tree from its preorder list', 'preorder to BST'],
  level: 'medium',
  sections: ['binary-trees'],
  tags: ['tree', 'recursion', 'binary search'],
  topics: ['bst', 'trees'],
  about: 'Somebody reads a search tree aloud: a node, then all on its left, then all on its right. Draw the tree from this list alone.',

  task: [
    'A search tree is drawn on a board in another room. On the left of a node all numbers are smaller, on its right all are larger. A friend reads it aloud to you: first the node on top, then everything on its left in the same way, then everything on its right in the same way.',
    'You get the numbers as the list `values`, in the order in which you heard them. All are different, and your friend made no mistake. Build the tree and return its root. An empty list gives an empty tree. The answers below list the tree level by level, from left to right, and `null` stands for an empty place.',
  ],
  call: {
    name: 'drawTree',
    takes: { values: { type: 'int[]', label: 'Numbers as they were read', min: 0, max: 1000000000, least: 0, upTo: 50000, most: 10 } },
    gives: 'tree',
    valid({ values }) {
      if (new Set(values).size < values.length) return 'Every number may occur only once.'
      const { odd, floor } = treeOf(values)
      return odd === undefined ? undefined : `No search tree is read like this: ${odd} comes after a number on the right of ${floor}, but it is smaller.`
    },
  },
  examples: [
    { in: { values: [40, 22, 9, 31, 27, 55, 48, 70] }, out: [40, 22, 55, 9, 31, 48, 70, null, null, 27], why: '40 is on top. The four numbers after it are smaller and make up its left side, the last three its right side.' },
    { in: { values: [5, 1, 3] }, out: [5, 1, null, null, 3], why: '3 is larger than 1 but smaller than 5, so it hangs on the right of 1.' },
    { in: { values: [2, 6, 4, 9] }, out: [2, null, 6, 4, 9], why: 'Nothing is smaller than 2, so its left side is empty.' },
  ],
  limits: [
    { is: '0 to 50,000 numbers', so: 'Every number has to find its place without a long walk through all that is already drawn.' },
    { is: 'At most 500 levels', so: 'A recursion goes at most 501 calls deep. That is safe in all four languages.', met: ({ values }) => height(treeOf(values).kids) === 500 },
    { is: 'Different numbers between 0 and 1,000,000,000' },
  ],
  hints: [
    'The first number is the root. Which of the others belong on its left, and where do they stand in the list?',
    'Behind the root come first all smaller numbers, then all larger ones. Each of the two pieces is again the list of a search tree.',
    'You need not look for the end of the left piece. If you know which number is the first too large for a place, you can read on and stop there. Which limit holds on the left of a node, and which on its right?',
  ],
  asks: {
    views: { heard: { type: 'row', label: 'numbers as they were read' }, tree: { type: 'tree', label: 'tree on the board' } },
    *steps({ values }) {
      const { kids } = treeOf(values), at = (x) => values.indexOf(x), left = [1, 2, 3, 4], right = [5, 6, 7], none = values.map(() => [null, null])
      yield { say: 'You hear these eight numbers, but you do not see the board.', heard: { cells: values, tone: {} }, tree: { cells: [], kids: [], tone: {} } }
      yield { say: 'The node on top is read first. So 40 is the root.', heard: { cells: values, tone: { now: [0] } }, tree: { cells: values, kids: none, tone: { now: [0] } } }
      yield { say: 'Then everything on its left is read, and after that everything on its right. Each side follows the same rule.', heard: { cells: values, tone: { now: [0], pair: left, good: right } }, tree: { cells: values, kids, tone: { now: [0], pair: left, good: right } } }
      yield { say: 'Two numbers side by side in the list need not hang together: 55 comes right after 27, but it belongs below 40.', heard: { cells: values, tone: { bad: [at(27), at(55)] } }, tree: { cells: values, kids, tone: { bad: [at(27), at(55)] } } }
      yield { say: 'Return this tree. For a search tree the one list is enough, there is no other tree that is read like this.', heard: { cells: values, tone: { good: upTo(8) } }, tree: { cells: values, kids, tone: { good: upTo(8) } } }
    },
  },
  cases: [
    { name: 'Empty list', in: { values: [] } },
    { name: 'One number', in: { values: [0] } },
    { name: 'Rising, all to the right', in: { values: [1, 2, 3, 4, 5, 6] } },
    { name: 'Falling, all to the left', in: { values: [6, 5, 4, 3, 2, 1] } },
    { name: 'From side to side', in: { values: [10, 90, 20, 80, 30, 70, 40] } },
    { name: 'Far down, then up to the root', in: { values: [50, 40, 30, 20, 10, 60] } },
    { name: 'Far down, then up half the way', in: { values: [50, 40, 10, 20, 30, 45, 48] } },
    { name: 'Smallest and largest number', in: { values: [500, 0, 1000000000] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 10)) {
    let x = 0
    return { values: walkFrom(r.list(n, () => { x += r.int(1, 9); return x }), r.int) }
  },
  // The largest numbers form a branch of up to 484 nodes, the rest hangs below it in 16 levels
  worst(n) {
    const long = Math.min(484, n >> 3)
    return { values: walkFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)) }
  },

  approaches: [
    {
      id: 'insert-one-by-one',
      name: 'Insert the numbers one after the other',
      time: 'O(n · h)', space: 'O(1)',
      cost: 'Each of the n numbers begins its search for a free place at the root and passes up to h nodes on the way. Here h is the number of levels. Besides the tree itself only a few variables are needed.',
      idea: [
        'Take the numbers in the order in which you heard them and insert each one into the tree as usual: go left if it is smaller, right if it is larger, until there is a free place.',
        'Not every order of insertion gives the right tree. But here every node was read before all that hang below it, so it is already there when they arrive.',
      ],
      right: 'Look at any part of the tree on the board. Its top node was read before all others of this part. So it is the first of them to be inserted and gets the place on top, and the others are sent below it. That holds for every part, so each number ends where it hangs on the board.',
      use: 'When you have a function for inserting already, and the tree is not too deep.',
      views: { heard: { type: 'row', label: 'numbers as they were read' }, tree: { type: 'tree', label: 'tree so far' } },
      *steps({ values }) {
        const kids = values.map(() => [null, null])
        if (!values.length) yield { at: 'done', say: 'Nothing was read, so the tree is empty.', heard: { cells: [] }, tree: { cells: [], kids: [] } }
        for (const [i, x] of values.entries()) {
          if (!i) { yield { at: 'root', say: `${x} was read first, so it is the root.`, vars: { value: x }, heard: { cells: values, tone: { now: [0] } }, tree: { cells: values, kids, tone: { now: [0] } } }; continue }
          const way = [0], turns = []
          for (;;) {
            const node = way.at(-1), side = x < values[node] ? 0 : 1
            turns.push(side)
            if (kids[node][side] === null) { kids[node][side] = i; break }
            way.push(kids[node][side])
          }
          const told = way.map((node, k) => `${turns[k] ? 'right' : 'left'} at ${values[node]}`), long = told.length > 5
          yield { at: ['walk', turns.at(-1) ? 'hang-right' : 'hang'], say: `${x} goes ${long ? `${told.slice(0, 2).join(', ')} and so on, at last ${told.at(-1)}` : told.join(', ')}. There is a free place.`, vars: { value: x }, heard: { cells: values, tone: { kept: upTo(i), now: [i] } }, tree: { cells: values, kids, tone: { pair: way, now: [i] } } }
        }
        if (values.length) yield { at: 'done', say: 'Every number has found its place. This is the tree on the board.', heard: { cells: values, tone: { good: upTo(values.length) } }, tree: { cells: values, kids, tone: { good: upTo(values.length) } } }
        return listOf(values, kids)
      },
      code: {
        python: `
def draw_tree(values):
    root = None
    for value in values:
        if not root:
            root = TreeNode(value)               #@ root
            continue
        node = root
        while True:
            above = node
            node = node.left if value < node.value else node.right   #@ walk
            if not node:
                break
        if value < above.value:
            above.left = TreeNode(value)         #@ hang
        else:
            above.right = TreeNode(value)        #@ hang-right
    return root                                  #@ done
`,
        js: `
function drawTree(values) {
  let root = null;
  for (const value of values) {
    if (!root) {
      root = new TreeNode(value);                //@ root
      continue;
    }
    let node = root, above = null;
    while (node) {
      above = node;
      node = value < node.value ? node.left : node.right;   //@ walk
    }
    if (value < above.value) above.left = new TreeNode(value);   //@ hang
    else above.right = new TreeNode(value);      //@ hang-right
  }
  return root;                                   //@ done
}
`,
        java: `
class Solution {
  static TreeNode drawTree(int[] values) {
    TreeNode root = null;
    for (int value : values) {
      if (root == null) {
        root = new TreeNode(value);              //@ root
        continue;
      }
      TreeNode node = root, above = null;
      while (node != null) {
        above = node;
        node = value < node.value ? node.left : node.right;   //@ walk
      }
      if (value < above.value) above.left = new TreeNode(value);   //@ hang
      else above.right = new TreeNode(value);    //@ hang-right
    }
    return root;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* drawTree(const vector<int>& values) {
  TreeNode* root = nullptr;
  for (int value : values) {
    if (!root) {
      root = new TreeNode(value);                //@ root
      continue;
    }
    TreeNode *node = root, *above = nullptr;
    while (node) {
      above = node;
      node = value < node->value ? node->left : node->right;   //@ walk
    }
    if (value < above->value) above->left = new TreeNode(value);   //@ hang
    else above->right = new TreeNode(value);     //@ hang-right
  }
  return root;                                   //@ done
}
`,
      },
    },
    {
      id: 'split-the-list',
      name: 'Split the list behind every root',
      time: 'O(n log n)', space: 'O(h)',
      cost: 'For each of the n numbers one binary search finds the end of its left side, in at most log₂ n steps. Only two places are handed on, no piece of the list is copied.',
      idea: [
        'The first number is the root. Behind it stand all numbers of its left side, and these are smaller. Then come all of its right side, and these are larger.',
        'So the list switches once from smaller to larger. This place can be found by halving: look at the middle, and you know on which side of the switch you are.',
        'Each of the two pieces is the list of a search tree again. Treat it in the same way, until a piece is empty.',
      ],
      right: 'The friend reads the whole left side before the first number of the right side. In a search tree the one side is smaller than the root and the other larger. So the switch is exactly the border between them, and each piece holds the numbers of one side in the order in which they were read.',
      use: 'When you want to see how the list is put together. The same cut helps with other questions about such a list.',
      views: { heard: { type: 'row', label: 'numbers as they were read' }, tree: { type: 'tree', label: 'tree so far' } },
      *steps({ values }) {
        const kids = values.map(() => [null, null]), placed = []
        if (!values.length) yield { at: 'empty', say: 'Nothing was read, so the tree is empty.', heard: { cells: [] }, tree: { cells: [], kids: [] } }
        const build = function* (first, last, above, side) {
          if (first > last) return
          if (above !== null) kids[above][side] = first
          let cut = first + 1
          while (cut <= last && values[cut] < values[first]) cut++
          const x = values[first], left = values.slice(first + 1, cut), right = values.slice(cut, last + 1), all = (list) => (list.length > 4 ? `${list.length} numbers` : list.join(', '))
          const place = above === null ? 'is the root' : `is on top of the ${side ? 'right' : 'left'} side of ${values[above]}`
          const rest = first === last ? 'It stands alone, so nothing hangs below it.' : !left.length ? `All behind it are larger, so on its left is nothing and on its right ${all(right)}.` : !right.length ? `All behind it are smaller, so on its left ${left.length > 1 ? 'are' : 'is'} ${all(left)} and on its right is nothing.` : `Behind it the smaller ones come first: ${all(left)} belong${left.length > 1 ? '' : 's'} on its left, ${all(right)} on its right.`
          yield { at: first === last ? 'root' : ['root', 'cut'], say: `${x} ${place}. ${rest}`, vars: { first, last }, heard: { cells: values, tone: { kept: placed, now: [first] }, span: { left: [first + 1, cut - 1, 'pair'], right: [cut, last, 'good'] } }, tree: { cells: values, kids, tone: { kept: placed, now: [first] } } }
          placed.push(first)
          yield* build(first + 1, cut - 1, first, 0)
          yield* build(cut, last, first, 1)
        }
        yield* build(0, values.length - 1, null, 0)
        if (values.length) yield { at: 'done', say: 'All pieces are used up, and the tree is complete.', heard: { cells: values, tone: { good: placed }, span: {} }, tree: { cells: values, kids, tone: { good: placed } } }
        return listOf(values, kids)
      },
      code: {
        python: `
def draw_tree(values):
    def build(first, last):
        if first > last:
            return None                          #@ empty
        node = TreeNode(values[first])           #@ root
        low, high = first + 1, last + 1
        while low < high:
            middle = (low + high) // 2
            if values[middle] < node.value:      #@ cut
                low = middle + 1                 #@ cut
            else:
                high = middle                    #@ cut
        node.left = build(first + 1, low - 1)
        node.right = build(low, last)
        return node                              #@ done

    return build(0, len(values) - 1)
`,
        js: `
function drawTree(values) {
  function build(first, last) {
    if (first > last) return null;               //@ empty
    const node = new TreeNode(values[first]);    //@ root
    let low = first + 1, high = last + 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (values[middle] < node.value) low = middle + 1;   //@ cut
      else high = middle;                        //@ cut
    }
    node.left = build(first + 1, low - 1);
    node.right = build(low, last);
    return node;                                 //@ done
  }

  return build(0, values.length - 1);
}
`,
        java: `
class Solution {
  static TreeNode drawTree(int[] values) {
    return build(values, 0, values.length - 1);
  }

  static TreeNode build(int[] values, int first, int last) {
    if (first > last) return null;               //@ empty
    TreeNode node = new TreeNode(values[first]);   //@ root
    int low = first + 1, high = last + 1;
    while (low < high) {
      int middle = (low + high) / 2;
      if (values[middle] < node.value) low = middle + 1;   //@ cut
      else high = middle;                        //@ cut
    }
    node.left = build(values, first + 1, low - 1);
    node.right = build(values, low, last);
    return node;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* build(const vector<int>& values, int first, int last) {
  if (first > last) return nullptr;              //@ empty
  TreeNode* node = new TreeNode(values[first]);  //@ root
  int low = first + 1, high = last + 1;
  while (low < high) {
    int middle = (low + high) / 2;
    if (values[middle] < node->value) low = middle + 1;   //@ cut
    else high = middle;                          //@ cut
  }
  node->left = build(values, first + 1, low - 1);
  node->right = build(values, low, last);
  return node;                                   //@ done
}

TreeNode* drawTree(const vector<int>& values) {
  return build(values, 0, (int)values.size() - 1);
}
`,
      },
    },
    {
      id: 'read-up-to-a-limit',
      name: 'Read on until a number is too large',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each number is taken once, and each of the n + 1 places that stay empty costs one comparison. So there are 2n + 1 calls. At most h + 1 are open at a time, with h levels.',
      idea: [
        'Go through the tree in the same order as your friend, and ask at each place: does the next number of the list belong here? If so, take it. If not, the place stays empty, and the next place is asked.',
        'The answer needs one `limit`. On the left of a node all must be smaller than the node itself, so its number is the new limit. On its right the limit from above goes on.',
        'A number that is too large for a place is handed on, up the tree, until a place has a limit above it. There it hangs.',
      ],
      right: 'The places have their turn in the order in which your friend passed them, so the next number belongs to this place or to a later one. If it belongs here, it keeps to the limit. If it belongs further on, it is on the right of some node whose left side we are still in, so it is larger than that node and breaks the limit. A lower limit is not needed: nothing too small can come up.',
      use: 'As the usual way for this list, also when the numbers arrive one at a time and you do not know what follows.',
      views: { heard: { type: 'row', label: 'numbers as they were read' }, tree: { type: 'tree', label: 'tree, in blue where the limit comes from' } },
      *steps({ values }) {
        const kids = values.map(() => [null, null])
        let at = 0
        const row = (tone) => ({ cells: values, at: at < values.length ? { at } : {}, tone: { kept: upTo(at), ...tone } }), said = (limit) => (limit === Infinity ? 'no limit' : limit)
        const part = function* (giver, above, side) {
          const limit = giver === null ? Infinity : values[giver], from = giver === null ? [] : [giver]
          const next = values[at], place = above === null ? '' : `the ${side ? 'right' : 'left'} of ${values[above]}`
          if (at === values.length) {
            yield { at: 'stop', say: above === null ? 'Nothing was read, so the tree is empty.' : `The list is at its end, so nothing hangs on ${place}.`, vars: { limit: said(limit) }, heard: { cells: values, at: {}, tone: { kept: upTo(at) } }, tree: { cells: values, kids, tone: above === null ? {} : { now: [above] } } }
            return null
          }
          if (next > limit) {
            yield { at: 'stop', say: `On ${place} only numbers below ${limit} may hang. ${next} is too large, so this place stays empty.`, vars: { limit: said(limit) }, heard: row({ bad: [at] }), tree: { cells: values, kids, tone: { kept: upTo(at), pair: from, now: [above] } } }
            return null
          }
          const i = at++
          if (above !== null) kids[above][side] = i
          yield { at: ['take', side ? 'right' : 'left'].slice(0, above === null ? 1 : 2), say: above === null ? `${next} is the root. There is no limit yet. On its left the limit will be ${next}.` : `${next} ${limit === Infinity ? 'meets no limit here' : `is below the limit ${limit}`}, so it hangs on ${place}.${i + 1 < values.length ? ` On its own left the limit is ${next}.` : ''}`, vars: { limit: said(limit) }, heard: { cells: values, at: i + 1 < values.length ? { at: i + 1 } : {}, tone: { kept: upTo(i), now: [i] } }, tree: { cells: values, kids, tone: { kept: upTo(i), pair: from, now: [i] } } }
          yield* part(i, i, 0)
          yield* part(giver, i, 1)
          return i
        }
        yield* part(null, null, 0)
        return listOf(values, kids)
      },
      code: {
        python: `
def draw_tree(values):
    at = 0

    def part(limit):
        nonlocal at
        if at == len(values) or values[at] > limit:
            return None                          #@ stop
        node = TreeNode(values[at])              #@ take
        at += 1                                  #@ take
        node.left = part(node.value)             #@ left
        node.right = part(limit)                 #@ right
        return node

    return part(float('inf'))
`,
        js: `
function drawTree(values) {
  let at = 0;

  function part(limit) {
    if (at === values.length || values[at] > limit) return null;   //@ stop
    const node = new TreeNode(values[at++]);     //@ take
    node.left = part(node.value);                //@ left
    node.right = part(limit);                    //@ right
    return node;
  }

  return part(Infinity);
}
`,
        java: `
class Solution {
  static int at;

  static TreeNode drawTree(int[] values) {
    at = 0;
    return part(values, Integer.MAX_VALUE);
  }

  static TreeNode part(int[] values, int limit) {
    if (at == values.length || values[at] > limit) return null;   //@ stop
    TreeNode node = new TreeNode(values[at++]);  //@ take
    node.left = part(values, node.value);        //@ left
    node.right = part(values, limit);            //@ right
    return node;
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

TreeNode* part(const vector<int>& values, size_t& at, int limit) {
  if (at == values.size() || values[at] > limit) return nullptr;   //@ stop
  TreeNode* node = new TreeNode(values[at++]);   //@ take
  node->left = part(values, at, node->value);    //@ left
  node->right = part(values, at, limit);         //@ right
  return node;
}

TreeNode* drawTree(const vector<int>& values) {
  size_t at = 0;
  return part(values, at, INT_MAX);
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Hangs each number below the one read directly before it',
      js: `
function drawTree(values) {
  if (!values.length) return null;
  const root = new TreeNode(values[0]);
  let before = root;
  for (const value of values.slice(1)) {
    const node = new TreeNode(value);
    if (value < before.value) before.left = node;
    else before.right = node;
    before = node;
  }
  return root;
}
`,
    },
    {
      name: 'Lets the right side begin with the second number again',
      js: `
function drawTree(values) {
  let made = 0; // it would make more and more nodes
  const part = (at, limit) => {
    if (at === values.length || values[at] > limit || ++made > 20000) return null;
    const node = new TreeNode(values[at]);
    node.left = part(at + 1, node.value);
    node.right = part(at + 1, limit);
    return node;
  };
  return part(0, Infinity);
}
`,
    },
    {
      name: 'Takes the list for one that goes level by level',
      js: `
function drawTree(values) {
  if (!values.length) return null;
  const nodes = values.map((value) => new TreeNode(value));
  nodes.forEach((node, i) => {
    node.left = nodes[2 * i + 1] ?? null;
    node.right = nodes[2 * i + 2] ?? null;
  });
  return nodes[0];
}
`,
    },
    {
      name: 'Sorts the numbers and builds a low tree from them',
      js: `
function drawTree(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const build = (lo, hi) => {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1, node = new TreeNode(sorted[middle]);
    node.left = build(lo, middle - 1);
    node.right = build(middle + 1, hi);
    return node;
  };
  return build(0, sorted.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing only with the number before', text: 'A larger number need not hang on the right of the one before it. It may belong much further up, below a node that was read long ago.', wrong: 'Hangs each number below the one read directly before it', shows: { values: [5, 1, 9] } },
    { title: 'Dropping the limit on the right', text: 'On the right of a node numbers may be larger than the node, but they are still below everything whose left side they are in. The limit from above has to be handed on.' },
    { title: 'Reading the list level by level', text: 'Many tools write trees down floor by floor. Here the whole left side comes before the first number of the right side, so the second child of the root can stand far back in the list.', wrong: 'Takes the list for one that goes level by level', shows: { values: [8, 4, 2, 6] } },
    { title: 'Building any search tree', text: 'A sorted and halved list also gives a search tree with these numbers, but not the one that was read. The order of the list says which number was on top.', wrong: 'Sorts the numbers and builds a low tree from them', shows: { values: [1, 2, 3] } },
    { title: 'Forgetting to move on in the list', text: 'All calls share the place in the list. If each call has its own copy of `at`, the right side begins again with the numbers that the left side has used.', wrong: 'Lets the right side begin with the second number again', shows: { values: [5, 2] } },
  ],
  questions: [
    { q: 'Why is one list enough here, while other trees need two?', a: 'In any binary tree you cannot see from the root-first list where the left side ends. In a search tree the values tell you: the left side ends where the numbers become larger than the root.' },
    { q: 'Would the list from left to right be enough as well?', a: 'No. Every search tree with the same numbers gives the same rising list from left to right. It says nothing about who was on top.' },
    { q: 'What if the list goes left, right, root?', a: 'Then read it from the back. The root stands last, before it the larger numbers and then the smaller ones. The same idea works with a lower limit instead of an upper one.' },
    { q: 'How do I notice that a list is wrong?', a: 'In the last approach no number is ever left over. One that is too small just gets hung into a right side, where it does not belong. It is easier to check before: once a number larger than a node was read after it, no number smaller than that node may follow.' },
    { q: 'Can it be done without recursion?', a: 'Yes, with a pile of the nodes that can still get a right child. A smaller number hangs on the left of the top one. For a larger one, take off all that are smaller, and hang it on the right of the last one taken off.' },
  ],
  related: ['rebuild-a-tree-from-two-walks', 'preorder-walk-of-a-tree', 'insert-into-a-search-tree', 'write-a-tree-as-text-and-back'],
}
