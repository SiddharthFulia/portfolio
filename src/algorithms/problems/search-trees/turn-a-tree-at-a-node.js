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

const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// A node and all that hangs below it
const below = (kids, i) => { const out = i === null ? [] : [i]; for (const j of out) out.push(...kids[j].filter((k) => k !== null)); return out }

export default {
  rank: 118,
  title: 'Turn a tree at a node',
  known: ['tree rotation', 'right rotation'],
  also: ['rotate a binary tree right', 'AVL rotation'],
  level: 'easy',
  sections: ['binary-trees'],
  tags: ['tree', 'recursion'],
  topics: ['balanced-trees', 'bst', 'trees'],
  about: 'Bring the left child of a node up into its place without breaking the order. Balanced trees do it all the time.',

  task: [
    'You get the `root` of a search tree and the `value` of one of its nodes. At every node smaller values hang on the left, larger ones on the right.',
    'Turn the tree to the right at this node: its left child takes its place, and the node itself hangs on the right of that child. The result must still be a search tree with the same values, and no other part may change its shape.',
    'If the node has no left child, nothing can come up, so the tree stays as it is. Return the root of the tree after the turn: if the old root was turned, another node stands there now. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'turnRight',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: -1000000000, max: 1000000000, least: 1, upTo: 30000, most: 10 },
      value: { type: 'int', label: 'Value of the node', min: -1000000000, max: 1000000000 },
    },
    gives: 'tree',
    valid({ root, value }) {
      if (!root.includes(value)) return `Value of the node: ${value} is not in the tree.`
      const kids = kidsOf(root), waiting = [[0, -Infinity, Infinity]]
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
    { in: { root: [40, 20, 50, 10, 30, null, null, 5, 15], value: 20 }, out: [40, 10, 50, 5, 20, null, null, null, null, 15, 30], why: '10 comes up and now hangs below 40. 20 goes down to its right. 15 lies between the two, so it changes from 10 to 20.' },
    { in: { root: [8, 6, null, 2], value: 8 }, out: [6, 2, 8], why: 'Turned at the root, so the tree has a new root. The chain of three levels becomes a tree with two.' },
    { in: { root: [7, 4, 9], value: 9 }, out: [7, 4, 9], why: '9 has no left child that could come up.' },
  ],
  limits: [
    { is: '1 to 30,000 nodes', so: 'Two nodes and the one above them get new neighbours. There is no need to visit all the others.' },
    { is: 'At most 500 levels', so: 'Even with one open call for each level the deepest node can be reached.', met: ({ root }) => root.length === 998 && root.filter((x) => x !== null).length === 500 },
    { is: 'Different values from -1,000,000,000 to 1,000,000,000', met: ({ root }) => root.includes(-1000000000) && root.includes(1000000000) },
  ],
  hints: [
    'Draw the tree 20, 10, 30, 5, 15 and put 10 on top. Which nodes can stay below 10, and which have to be below 20?',
    'The node needs the place on the right of its child. What hung there before, and between which two values does it lie?',
    'The node loses its left child because that one goes up. So exactly one place becomes free. And who pointed to the node until now?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root }) {
      const cells = [...root], kids = kidsOf(root), turned = kids.map((k) => [...k])
      turned[0] = [3, 2]; turned[3] = [7, 1]; turned[1] = [8, 4]
      const draw = (say, k, tone = {}) => ({ say, tree: { cells, kids: k, tone } })
      yield draw('A search tree. Read from left to right it gives 5, 10, 15, 20, 30, 40, 50.', kids)
      yield draw('Turn it at 20. The left child of 20 is 10, so 10 is to come up.', kids, { now: [1], pair: [3] })
      yield draw('20 is larger than 10, so it has to go to the right of 10. But 15 is hanging there.', kids, { now: [1], pair: [3], bad: [8] })
      yield draw('This is the answer. 15 lies between 10 and 20, so it fits on the left of 20.', turned, { now: [1], pair: [3], good: [8] })
      yield draw('40 now has 10 below it. From left to right the values read as before.', turned, { good: [0, 3] })
      yield draw('5 is one level higher than before, 30 one level lower. That is what a turn is made for.', turned, { good: [7], kept: [4] })
    },
  },
  cases: [
    { name: 'One node', in: { root: [1], value: 1 } },
    { name: 'Nothing in the middle', in: { root: [8, 4, 9, 2], value: 8 } },
    { name: 'Only a middle part', in: { root: [8, 4, null, null, 6], value: 8 } },
    { name: 'Right child of its parent', in: { root: [10, 5, 40, null, null, 20, 50, 15, 30], value: 40 } },
    { name: 'A right part, but nothing on the left', in: { root: [1, null, 5, 3, 7], value: 1 } },
    { name: 'Two levels below the root', in: { root: [80, 40, 90, 20, 60, null, null, null, null, 50, 70, 45, 55], value: 60 } },
    { name: 'A deep part in the middle', in: { root: [90, 10, 95, null, 80, null, null, 20, null, null, 70, 30], value: 90 } },
    { name: 'Zero and the largest numbers', in: { root: [0, -1000000000, 1000000000, null, -1], value: 0 } },
    { name: '500 levels', in: { root: range(0, 998).map((i) => (i === 0 ? 500 : i % 2 ? 500 - (i + 1) / 2 : null)), value: 2 } },
    { name: 'The smallest number, a leaf', in: { root: [0, -1000000000, 1000000000], value: -1000000000 } },
    { name: 'The root is the largest number', in: { root: [1000000000, 5], value: 1000000000 } },
  ],
  large: [1000, 30000],
  random(r, n = r.int(1, 9)) {
    let x = -10
    const root = treeFrom(r.list(n, () => { x += r.int(1, 6); return x }), r.int), kids = kidsOf(root), nodes = range(0, root.length).filter((i) => root[i] !== null), fit = nodes.filter((i) => kids[i][0] !== null)
    return { root, value: root[r.pick(fit.length && r.chance(0.8) ? fit : nodes)] }
  },
  worst(n) {
    const root = treeFrom(range(0, n), (lo, hi) => (lo < 480 && lo < n - 9 ? lo : (lo + hi + 1) >> 1)), kids = kidsOf(root)
    return { root, value: root[kids.findIndex((k) => k[0] !== null)] }
  },

  approaches: [
    {
      id: 'hand-back-the-branch',
      name: 'Go down by calls and hand the branch back',
      time: 'O(h)', space: 'O(h)',
      growth: false,
      cost: 'h is the number of levels. There is one open call for each level down to the node. The turn itself costs the same for every tree.',
      idea: [
        'Let the function return the top of the branch it was given. If the value is smaller than that of the root, give the left branch to the same function and hang what comes back into the same place. If it is larger, do so on the right.',
        'At the node itself the branch gets a new top: the left child. Its right part goes to the node, the node goes below it, and the child is handed back.',
      ],
      right: 'Whoever made the call hangs up what it gets back. So the parent has the new top without anybody caring about it, and at the root it is the answer itself. Above the node every branch hands back its old top, so nothing changes there.',
      use: 'Insertions into balanced trees are written like this, because on the way back up every node can be checked and turned.',
      views: { tree: { type: 'tree', label: 'tree' }, calls: { type: 'stack', label: 'open calls' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root), open = []
        let roots = [0]
        const draw = (at, say, tone) => ({ at, say, vars: { value }, tree: { cells, kids, root: roots, tone }, calls: { cells: open.map((i) => cells[i]) } })
        function* turn(i) {
          open.push(i)
          let top = i
          if (value !== cells[i]) {
            const s = value < cells[i] ? 0 : 1, next = kids[i][s]
            yield draw(s ? 'right' : 'left', `${value} is ${s ? 'larger' : 'smaller'} than ${cells[i]}. Give the ${s ? 'right' : 'left'} branch, the one below ${cells[next]}, to a new call.`, { now: [i], pair: [next] })
            kids[i][s] = yield* turn(next)
            yield draw(s ? 'right' : 'left', kids[i][s] === next ? `${cells[next]} comes back as before. It stays ${s ? 'right' : 'left'} of ${cells[i]}.` : `${cells[kids[i][s]]} comes back in place of ${cells[next]}. Hang it ${s ? 'right' : 'left'} of ${cells[i]}.`, { now: [i], good: [kids[i][s]] })
          } else if (kids[i][0] === null) yield draw('stay', `Here is ${value}. It has no left child, so hand it back as it is.`, { now: [i] })
          else {
            top = kids[i][0]
            const middle = kids[top][1], up = open.at(-2)
            yield draw('top', `Here is ${value}. Its left child ${cells[top]} will be the top of this branch.`, { now: [i], pair: [top] })
            kids[i][0] = middle; kids[top][1] = i
            if (up === undefined) roots = [top]; else kids[up][kids[up].indexOf(i)] = top
            yield draw(['middle', 'under'], `${middle === null ? `Nothing hung on the right of ${cells[top]}, so the left of ${value} is empty now` : `${cells[middle]} moves from the right of ${cells[top]} to the left of ${value}`}. ${value} goes to the right of ${cells[top]}.`, { now: [i], pair: [top], good: below(kids, middle) })
          }
          open.pop()
          if (!open.length) yield draw(value === cells[0] ? [] : 'back', `${cells[top]} is the top of the whole tree. That is the answer.`, { good: [top] })
          return top
        }
        const top = yield* turn(0)
        return levels(cells, kids, top)
      },
      code: {
        python: `
def turn_right(root, value):
    if value < root.value:
        root.left = turn_right(root.left, value)        #@ left
    elif value > root.value:
        root.right = turn_right(root.right, value)      #@ right
    elif not root.left:
        return root                                     #@ stay
    else:
        top = root.left                                 #@ top
        root.left = top.right                           #@ middle
        top.right = root                                #@ under
        return top
    return root                                         #@ back
`,
        js: `
function turnRight(root, value) {
  if (value < root.value) {
    root.left = turnRight(root.left, value);            //@ left
  } else if (value > root.value) {
    root.right = turnRight(root.right, value);          //@ right
  } else if (!root.left) {
    return root;                                        //@ stay
  } else {
    const top = root.left;                              //@ top
    root.left = top.right;                              //@ middle
    top.right = root;                                   //@ under
    return top;
  }
  return root;                                          //@ back
}
`,
        java: `
class Solution {
  static TreeNode turnRight(TreeNode root, int value) {
    if (value < root.value) {
      root.left = turnRight(root.left, value);              //@ left
    } else if (value > root.value) {
      root.right = turnRight(root.right, value);            //@ right
    } else if (root.left == null) {
      return root;                                          //@ stay
    } else {
      TreeNode top = root.left;                             //@ top
      root.left = top.right;                                //@ middle
      top.right = root;                                     //@ under
      return top;
    }
    return root;                                            //@ back
  }
}
`,
        cpp: `
TreeNode* turnRight(TreeNode* root, int value) {
  if (value < root->value) {
    root->left = turnRight(root->left, value);              //@ left
  } else if (value > root->value) {
    root->right = turnRight(root->right, value);            //@ right
  } else if (!root->left) {
    return root;                                            //@ stay
  } else {
    TreeNode* top = root->left;                             //@ top
    root->left = top->right;                                //@ middle
    top->right = root;                                      //@ under
    return top;
  }
  return root;                                              //@ back
}
`,
      },
    },
    {
      id: 'swap-the-values',
      name: 'Swap two values, so the parent need not know',
      time: 'O(h)', space: 'O(1)',
      growth: false,
      cost: 'h is the number of levels, for the search of the node. After that two values and four arrows are written, however large the tree is.',
      idea: [
        'Find the node. Swap its value with that of its left child. The right value is in the upper place now, but the lower node is on the wrong side.',
        'So bring the lower node over to the right and give it the middle part and the old right part. What was on its left goes directly below the upper node.',
      ],
      right: 'The upper node now holds the smaller of the two values. On its left are the values smaller than that. On its right is the larger value, with the middle part before it and the right part behind it. That is the order from before. The parent still points to the same node, so nothing has to be changed above.',
      use: 'When you hold only the node and do not know who points to it. If each node carries a lot of data, moving arrows is better.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root)
        let node = 0
        const draw = (at, say, tone) => ({ at, say, vars: { value }, tree: { cells, kids, tone } })
        while (cells[node] !== value) {
          const s = value < cells[node] ? 0 : 1
          yield draw('walk', `${value} is ${s ? 'larger' : 'smaller'} than ${cells[node]}. Go ${s ? 'right' : 'left'}.`, { now: [node], pair: [kids[node][s]] })
          node = kids[node][s]
        }
        const [low, right] = kids[node]
        if (low === null) { yield draw('stay', `Here is ${value}. There is no left child to swap with, so nothing changes.`, { now: [node] }); return root }
        const [outer, middle] = kids[low]
        yield draw('low', `Here is ${value}. ${cells[low]} belongs in its place. The two nodes stay, only their values are swapped.`, { now: [node], pair: [low] })
        ;[cells[node], cells[low]] = [cells[low], cells[node]]
        yield draw('swap', `${cells[node]} is in the upper place. But now the larger ${value} hangs on its left, and that is the wrong side.`, { good: [node], bad: [low] })
        kids[node] = [outer, low]; kids[low] = [middle, right]
        const under = [middle, right].filter((i) => i !== null)
        yield draw('hang', `Bring ${value} over to the right. ${under.length ? `Below it ${under.map((i) => cells[i]).join(' and ')} ${under.length === 2 ? 'hang' : 'hangs'} now` : 'Nothing hangs below it'}, and ${outer === null ? `the left of ${cells[node]} is empty` : `${cells[outer]} is directly below ${cells[node]}`}.`, { now: [low], pair: [outer, ...under].filter((i) => i !== null) })
        yield draw('done', `Return the root ${cells[0]}. It is the same node as at the beginning.`, { good: [0] })
        return levels(cells, kids, 0)
      },
      code: {
        python: `
def turn_right(root, value):
    node = root
    while node.value != value:
        node = node.left if value < node.value else node.right   #@ walk
    low = node.left                                     #@ low
    if not low:
        return root                                     #@ stay
    node.value, low.value = low.value, node.value       #@ swap
    node.left, low.left = low.left, low.right           #@ hang
    low.right, node.right = node.right, low             #@ hang
    return root                                         #@ done
`,
        js: `
function turnRight(root, value) {
  let node = root;
  while (node.value !== value) {
    node = value < node.value ? node.left : node.right; //@ walk
  }
  const low = node.left;                                //@ low
  if (!low) return root;                                //@ stay
  [node.value, low.value] = [low.value, node.value];    //@ swap
  [node.left, low.left] = [low.left, low.right];        //@ hang
  [low.right, node.right] = [node.right, low];          //@ hang
  return root;                                          //@ done
}
`,
        java: `
class Solution {
  static TreeNode turnRight(TreeNode root, int value) {
    TreeNode node = root;
    while (node.value != value) {
      node = value < node.value ? node.left : node.right;   //@ walk
    }
    TreeNode low = node.left;                               //@ low
    if (low == null) return root;                           //@ stay
    node.value = low.value;                                 //@ swap
    low.value = value;                                      //@ swap
    node.left = low.left;                                   //@ hang
    low.left = low.right;                                   //@ hang
    low.right = node.right;                                 //@ hang
    node.right = low;                                       //@ hang
    return root;                                            //@ done
  }
}
`,
        cpp: `
#include <utility>
using namespace std;

TreeNode* turnRight(TreeNode* root, int value) {
  TreeNode* node = root;
  while (node->value != value) {
    node = value < node->value ? node->left : node->right;  //@ walk
  }
  TreeNode* low = node->left;                               //@ low
  if (!low) return root;                                    //@ stay
  swap(node->value, low->value);                            //@ swap
  node->left = low->left;                                   //@ hang
  low->left = low->right;                                   //@ hang
  low->right = node->right;                                 //@ hang
  node->right = low;                                        //@ hang
  return root;                                              //@ done
}
`,
      },
    },
    {
      id: 'move-three-arrows',
      name: 'Remember the parent and move three arrows',
      time: 'O(h)', space: 'O(1)',
      growth: false,
      cost: 'h is the number of levels, for the search of the node. The turn itself sets three arrows, and no value is moved.',
      idea: [
        'Walk down to the node and remember who stands above it. Take its left child as the new top. Give the right part of the child to the node, as its new left part.',
        'Now the right side of the child is free, so hang the node there. In the end the parent has to point to the child. If there is no parent, the child is the new root.',
      ],
      right: 'The middle part holds values larger than the child and smaller than the node. Left of the node and right of the child is just the place for them. All other parts keep their neighbours, and for the parent the same values as before hang on that side. So the order holds everywhere.',
      use: 'The usual way when nodes know their parent or a loop is wanted. Two such turns are enough to repair a balanced tree after an insertion.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root, value }) {
        const cells = [...root], kids = kidsOf(root)
        let roots = [0], node = 0, parent = null
        const draw = (at, say, tone, marks = {}) => ({ at, say, vars: { value }, tree: { cells, kids, root: roots, tone, at: { ...(parent === null ? {} : { parent }), node, ...marks } } })
        while (cells[node] !== value) {
          const s = value < cells[node] ? 0 : 1, next = kids[node][s]
          yield draw('walk', `${value} is ${s ? 'larger' : 'smaller'} than ${cells[node]}. Go ${s ? 'right' : 'left'} and remember ${cells[node]} as the parent.`, { now: [node], pair: [next] })
          parent = node; node = next
        }
        const top = kids[node][0]
        if (top === null) { yield draw('stay', `Here is ${value}. It has no left child. Return the tree unchanged.`, { now: [node] }); return root }
        const middle = kids[top][1], part = below(kids, middle)
        yield draw('top', `Here is ${value}. Its left child ${cells[top]} will be the new top.`, { now: [top] }, { top })
        kids[node][0] = middle; kids[top][1] = null; roots = [top, 0]
        yield draw('middle', middle === null ? `Nothing hangs on the right of ${cells[top]}. So the left of ${value} becomes empty, and the two come apart.` : `${part.length === 1 ? `${cells[middle]} lies` : `${cells[middle]} and all below it lie`} between ${cells[top]} and ${value}. Hang ${part.length === 1 ? 'it' : 'this part'} on the left of ${value}. For a moment there are two pieces.`, { pair: part, now: middle === null ? [node] : [] }, { top })
        kids[top][1] = node
        if (parent === null) roots = [top]; else { kids[parent][kids[parent].indexOf(node)] = top; roots = [0] }
        yield draw(['under', parent === null ? 'root' : kids[parent][0] === top ? 'parent-left' : 'parent-right'], `The right side of ${cells[top]} is free now. Hang ${value} there. ${parent === null ? `Nobody stands above, so ${cells[top]} is the new root.` : `Then let ${cells[parent]} point to ${cells[top]}.`}`, { now: [node], good: parent === null ? [top] : [top, parent] }, { top })
        if (parent !== null) yield draw('done', `Return the root ${cells[0]}. Only three arrows are new.`, { good: [0] }, { top })
        return levels(cells, kids, roots[0])
      },
      code: {
        python: `
def turn_right(root, value):
    parent, node = None, root
    while node.value != value:
        parent = node                                   #@ walk
        node = node.left if value < node.value else node.right   #@ walk
    if not node.left:
        return root                                     #@ stay
    top = node.left                                     #@ top
    node.left = top.right                               #@ middle
    top.right = node                                    #@ under
    if not parent:
        return top                                      #@ root
    if value < parent.value:
        parent.left = top                               #@ parent-left
    else:
        parent.right = top                              #@ parent-right
    return root                                         #@ done
`,
        js: `
function turnRight(root, value) {
  let parent = null, node = root;
  while (node.value !== value) {
    parent = node;                                      //@ walk
    node = value < node.value ? node.left : node.right; //@ walk
  }
  if (!node.left) return root;                          //@ stay
  const top = node.left;                                //@ top
  node.left = top.right;                                //@ middle
  top.right = node;                                     //@ under
  if (!parent) return top;                              //@ root
  if (value < parent.value) parent.left = top;          //@ parent-left
  else parent.right = top;                              //@ parent-right
  return root;                                          //@ done
}
`,
        java: `
class Solution {
  static TreeNode turnRight(TreeNode root, int value) {
    TreeNode parent = null, node = root;
    while (node.value != value) {
      parent = node;                                        //@ walk
      node = value < node.value ? node.left : node.right;   //@ walk
    }
    if (node.left == null) return root;                     //@ stay
    TreeNode top = node.left;                               //@ top
    node.left = top.right;                                  //@ middle
    top.right = node;                                       //@ under
    if (parent == null) return top;                         //@ root
    if (value < parent.value) parent.left = top;            //@ parent-left
    else parent.right = top;                                //@ parent-right
    return root;                                            //@ done
  }
}
`,
        cpp: `
TreeNode* turnRight(TreeNode* root, int value) {
  TreeNode *parent = nullptr, *node = root;
  while (node->value != value) {
    parent = node;                                          //@ walk
    node = value < node->value ? node->left : node->right;  //@ walk
  }
  if (!node->left) return root;                             //@ stay
  TreeNode* top = node->left;                               //@ top
  node->left = top->right;                                  //@ middle
  top->right = node;                                        //@ under
  if (!parent) return top;                                  //@ root
  if (value < parent->value) parent->left = top;            //@ parent-left
  else parent->right = top;                                 //@ parent-right
  return root;                                              //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Loses the part between the two nodes',
      js: `
function turnRight(root, value) {
  if (value < root.value) { root.left = turnRight(root.left, value); return root; }
  if (value > root.value) { root.right = turnRight(root.right, value); return root; }
  const top = root.left;
  if (!top) return root;
  root.left = null;
  top.right = root;
  return top;
}
`,
    },
    {
      name: 'Never tells the parent about the new top',
      js: `
function turnRight(root, value) {
  let node = root;
  while (node.value !== value) node = value < node.value ? node.left : node.right;
  const top = node.left;
  if (!top) return root;
  node.left = top.right;
  top.right = node;
  return root;
}
`,
    },
    {
      name: 'Swaps the two values and moves nothing',
      js: `
function turnRight(root, value) {
  let node = root;
  while (node.value !== value) node = value < node.value ? node.left : node.right;
  if (node.left) [node.value, node.left.value] = [node.left.value, node.value];
  return root;
}
`,
    },
    {
      name: 'Expects that there is always a left child',
      js: `
function turnRight(root, value) {
  if (value < root.value) { root.left = turnRight(root.left, value); return root; }
  if (value > root.value) { root.right = turnRight(root.right, value); return root; }
  const top = root.left;
  root.left = top.right;
  top.right = root;
  return top;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the part in the middle', text: 'If the node is hung on the right of its child, whatever hung there before is gone. It has to find its new place first.', wrong: 'Loses the part between the two nodes', shows: { root: [3, 1, null, null, 2], value: 3 } },
    { title: 'Leaving the parent as it was', text: 'The parent still points to the node, which is now below its child. The child and its left part can no longer be reached from the root.', wrong: 'Never tells the parent about the new top', shows: { root: [9, 2, null, 1], value: 2 } },
    { title: 'Only swapping the values', text: 'Then the larger value hangs on the left of the smaller one, and the order is broken. The parts below have to be hung anew as well.', wrong: 'Swaps the two values and moves nothing', shows: { root: [2, 1], value: 2 } },
    { title: 'Not asking for the left child', text: 'Without a left child nothing can come up, and reading its right side fails. Check that first.', wrong: 'Expects that there is always a left child', shows: { root: [1, null, 2], value: 1 } },
    { title: 'Moving the arrows in the wrong order', text: 'If the node is hung below its child first, the middle part can no longer be reached, and the node becomes its own left child. A walk through this tree never ends.' },
  ],
  questions: [
    { q: 'What is a turn good for?', a: 'It lifts the left child and its left part by one level and lowers the node and its right side by one, without breaking the order. The middle part stays on its level. So if the left side is too deep, the tree gets lower only if that left part reaches deeper than the middle part. If the middle part reaches deeper, turn the left child to the left first. Balanced trees need at most two such turns after an insertion.' },
    { q: 'And how do I turn to the left?', a: 'Swap the words left and right everywhere in the code, and also `<` and `>` in every comparison, because smaller values still hang on the left. A turn to the left at the new top undoes a turn to the right.' },
    { q: 'Can the old tree be kept?', a: 'Yes. Make new nodes for the two that turn and for all on the way up to the root, and use everything else in both trees. This is how lists of versions and undo steps are often stored.' },
    { q: 'Does it also work for trees that are not search trees?', a: 'The arrows can be moved in any binary tree, and reading it from left to right gives the same order as before. Only the search for the node needs another way there, and the third solution must not compare values to find the side of the parent. Ask whether `parent.left` is the node instead.' },
  ],
  related: ['insert-into-a-balanced-tree', 'balanced-search-tree-from-a-sorted-list', 'is-it-a-search-tree'],
}
