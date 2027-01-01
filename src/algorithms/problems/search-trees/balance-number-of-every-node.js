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
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// A place and everything below it
const below = (kids, i) => (i === null ? [] : [i, ...below(kids, kids[i][0]), ...below(kids, kids[i][1])])
const levels = (n) => (n === 0 ? 'no level' : n === 1 ? '1 level' : `${n} levels`)
// How many levels the part below each place has, by a walk from the last place to the first
const depths = (cells, kids) => { const deep = cells.map(() => 0), of = (i) => (i === null ? 0 : deep[i]); for (let i = cells.length - 1; i >= 0; i--) if (cells[i] !== null) deep[i] = 1 + Math.max(...kids[i].map(of)); return { deep, of } }

export default {
  rank: 487,
  title: 'How far does every node lean',
  known: ['balance factor', 'AVL tree'],
  also: ['balance factor of each node', 'height difference of left and right subtree', 'left height minus right height'],
  level: 'easy',
  sections: ['binary-trees'],
  tags: ['tree', 'recursion', 'depth-first search', 'breadth-first search'],
  topics: ['balanced-trees', 'trees'],
  about: 'Write into every node of a tree by how many levels its left side is deeper than its right one. Balanced trees live on this number.',

  task: [
    'Below each chamber of a cave one passage may lead down to the left and one to the right. The cave is drawn as a binary tree. At every chamber the explorers want a sign: how many levels does it go down on the left, minus how many levels on the right?',
    'So 2 means that the left side is two levels deeper, -1 that the right side is one level deeper, and 0 that both are equally deep. A side without a chamber has 0 levels.',
    'You get the `root` of the tree. Return a tree of the same shape in which each node holds the number of its sign. The old numbers of the chambers play no part, and you may write over them. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'leanOfEachNode',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: 0, max: 1000, least: 0, upTo: 50000, most: 11 } },
    gives: 'tree',
  },
  examples: [
    { in: { root: [50, 20, 70, 10, 40, null, 90, null, null, 30, null, null, null, null, 35] }, out: [2, -2, -1, 0, 2, null, 0, null, null, -1, null, null, null, null, 0], why: 'From 50 it goes 4 levels down on the left, to the 35, and 2 on the right: 4 - 2 = 2. At 20 it is 1 level against 3, which makes -2.' },
    { in: { root: [6, 4, 8, 3, 5, 7, 9] }, out: [0, 0, 0, 0, 0, 0, 0], why: 'Both sides are equally deep everywhere.' },
    { in: { root: [4, null, 7, null, 9] }, out: [-2, null, -1, null, 0], why: 'Nothing hangs on the left, so only the right side counts, with a minus sign.' },
  ],
  limits: [
    { is: '0 to 50,000 nodes', so: 'Whoever measures both sides anew at every node looks at the deep nodes again and again.' },
    { is: 'At most 500 levels', so: 'Every level is one more open call of a recursion. 500 of them are fine in all four languages.', met: ({ root }) => height(root) === 500 },
    { is: 'Numbers of the chambers between 0 and 1,000', so: 'They are only names. Two chambers may have the same number.' },
  ],
  hints: [
    'How many levels does a part of the tree have, if you already know the levels of its left and of its right side?',
    'At which node can you put up the first sign without measuring anything?',
    'If the signs are written from the bottom to the top, each node needs just one number from each child. It is not the number on the sign of the child. Which one is it?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'cave with its chambers' } },
    *steps({ root }) {
      const kids = kidsOf(root), { deep, of } = depths(root, kids), signs = root.map((x, i) => (x === null ? null : of(kids[i][0]) - of(kids[i][1])))
      yield { say: 'Every circle is a chamber of the cave. Each one gets a sign that says to which side it leans.', tree: { cells: root, tone: {} } }
      yield { say: 'From 50 it goes 4 levels down on the left and 2 on the right. The sign is left minus right, so 4 - 2 = 2.', tree: { cells: root, tone: { now: [0], pair: below(kids, 1), good: below(kids, 2) } } }
      yield { say: 'Levels are counted, not chambers. The 5 chambers on the left do not matter, only that the longest way has 4.', tree: { cells: root, tone: { bad: [3], pair: [1, 4, 9, 14] } } }
      yield { say: 'At 70 nothing hangs on the left and 1 level on the right: 0 - 1 = -1. A minus means that the right side is deeper.', tree: { cells: root, tone: { now: [2], good: [6] } } }
      yield { say: 'Return the same tree with the signs in it instead of the old numbers.', tree: { cells: signs, tone: { good: signs.map((_, i) => i).filter((i) => deep[i]) } } }
    },
  },
  cases: [
    { name: 'Empty tree', in: { root: [] } },
    { name: 'One chamber', in: { root: [7] } },
    { name: 'Only a left passage', in: { root: [2, 1] } },
    { name: 'All to the left', in: { root: [5, 4, null, 3, null, 2, null, 1] } },
    { name: 'More chambers, but not deeper', in: { root: [5, 3, 8, 2, 4, 7] } },
    { name: 'A short and a long way on one side', in: { root: [9, 4, 12, 2, 6, null, null, null, null, 5, null, null, 5] } },
    { name: 'The root is even, the nodes below lean', in: { root: [50, 20, 80, 10, null, null, 90] } },
    { name: 'Equal numbers', in: { root: [0, 1000, 1000, 0, null, 0, 0] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(0, 11)) {
    return { root: treeFrom(r.list(n, () => r.int(1, 99)), r.int) }
  },
  // A branch of up to 484 nodes leads down to a part with 16 levels, which holds the rest
  worst(n) {
    const long = Math.min(484, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => i % 1000), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)) }
  },

  approaches: [
    {
      id: 'measure-both-sides',
      name: 'Measure both sides at every node',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'Measuring looks at every node of a side. So each node is looked at once for every node above it, and of those it has up to h.',
      idea: [
        'First write a function that counts the levels of a part: 0 for nothing, otherwise 1 more than the deeper one of its two sides.',
        'Then go to each node, measure its left and its right side with it, and write down the difference.',
      ],
      right: 'The longest way down from a node leads over one of its children. So the part of a node has one level more than the deeper of its two sides, and the function counts rightly. The sign is what the task says: left minus right.',
      use: 'For small trees, or when only a single node is asked about.',
      views: { tree: { type: 'tree', label: 'tree, with the signs written so far' } },
      *steps({ root }) {
        const cells = [...root], kids = kidsOf(root), { of } = depths(root, kids), done = [], often = root.map(() => 0), waiting = root.length ? [0] : []
        if (!root.length) yield { at: 'done', say: 'The cave has no chambers, so there are no signs.', tree: { cells, kids } }
        while (waiting.length) {
          const i = waiting.pop(), [l, r] = kids[i], [a, b] = [of(l), of(r)], left = below(kids, l), right = below(kids, r)
          for (const k of [...left, ...right]) often[k]++
          for (const k of [r, l]) if (k !== null) waiting.push(k)
          cells[i] = a - b
          yield { at: left.length + right.length ? ['sign', 'measure'] : 'sign', say: left.length + right.length ? `At ${root[i]}: walk through all below it. Left ${levels(a)}, right ${levels(b)}. Write ${a} - ${b} = ${a - b}.` : `Nothing hangs below ${root[i]}. Write 0 - 0 = 0.`, vars: { left: a, right: b }, tree: { cells, kids, tone: { kept: done, pair: left, good: right, now: [i] } } }
          done.push(i)
        }
        const most = often.indexOf(Math.max(...often))
        if (root.length) yield { at: 'done', say: often[most] > 1 ? `All signs are up. But the ${root[most]} was measured ${often[most]} times, once for each node above it.` : 'All signs are up.', tree: { cells, kids, tone: { good: done } } }
        return cells
      },
      code: {
        python: `
def lean_of_each_node(root):
    if not root:
        return None
    root.value = levels(root.left) - levels(root.right)   #@ sign
    lean_of_each_node(root.left)
    lean_of_each_node(root.right)
    return root                                  #@ done


def levels(node):
    if not node:
        return 0
    return 1 + max(levels(node.left), levels(node.right))   #@ measure
`,
        js: `
function leanOfEachNode(root) {
  if (!root) return null;
  root.value = levels(root.left) - levels(root.right);   //@ sign
  leanOfEachNode(root.left);
  leanOfEachNode(root.right);
  return root;                                   //@ done
}

function levels(node) {
  if (!node) return 0;
  return 1 + Math.max(levels(node.left), levels(node.right));   //@ measure
}
`,
        java: `
class Solution {
  static TreeNode leanOfEachNode(TreeNode root) {
    if (root == null) return null;
    root.value = levels(root.left) - levels(root.right);   //@ sign
    leanOfEachNode(root.left);
    leanOfEachNode(root.right);
    return root;                                 //@ done
  }

  static int levels(TreeNode node) {
    if (node == null) return 0;
    return 1 + Math.max(levels(node.left), levels(node.right));   //@ measure
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int levels(TreeNode* node) {
  if (!node) return 0;
  return 1 + max(levels(node->left), levels(node->right));   //@ measure
}

TreeNode* leanOfEachNode(TreeNode* root) {
  if (!root) return nullptr;
  root->value = levels(root->left) - levels(root->right);   //@ sign
  leanOfEachNode(root->left);
  leanOfEachNode(root->right);
  return root;                                   //@ done
}
`,
      },
    },
    {
      id: 'tell-the-node-above',
      name: 'Let every node tell its levels to the one above',
      time: 'O(n)', space: 'O(h)',
      cost: 'One call for each node and one for each empty side, with a few steps in each. At most h calls are open at the same time.',
      idea: [
        'Use the same function that counts the levels. On its way it learns the levels of both sides of every node anyway, so it can write down the sign as well.',
        'Each node waits until both sides have answered. Then it writes left minus right into itself and hands up its own levels: 1 more than the deeper side.',
        'Two numbers are at work here. The sign stays in the node, the number of levels goes up.',
      ],
      right: 'An empty side reports 0, which is right. If both sides of a node report rightly, its sign is right, and so is what it reports itself. So the right numbers come up from the leaves, level by level, until the root has its sign.',
      use: 'As the usual way. The same pattern gives sizes, sums or depths of all parts in one walk.',
      views: { tree: { type: 'tree', label: 'signs, and below a node the levels it reports' } },
      *steps({ root }) {
        const cells = [...root], kids = kidsOf(root), done = [], told = {}
        if (!root.length) yield { at: 'empty', say: 'The cave has no chambers, so there are no signs.', tree: { cells, kids, notes: {} } }
        const report = function* (i) {
          if (i === null) return 0
          const [l, r] = kids[i], leaf = l === null && r === null
          if (!leaf) yield { at: l === null ? ['ask', 'other'] : 'ask', say: `${root[i]} asks ${l === null ? 'its right side, on the left there is none' : r === null ? 'its left side' : 'its left side first, then the right one'}. Until then it waits.`, vars: {}, tree: { cells, kids, notes: told, tone: { kept: done, now: [i] } } }
          const a = yield* report(l), b = yield* report(r), mine = 1 + Math.max(a, b)
          cells[i] = a - b
          yield { at: leaf ? ['empty', 'sign', 'report'] : ['sign', 'report'], say: leaf ? `Nothing hangs below ${root[i]}, so it writes 0 and reports 1 level: itself.` : `${root[i]} has heard ${a} from the left and ${b} from the right. It writes ${a} - ${b} = ${a - b} and reports ${levels(mine)}.`, vars: { left: a, right: b }, tree: { cells, kids, notes: { ...told, [i]: mine }, tone: { kept: done, pair: [l, r].filter((k) => k !== null), now: [i] } } }
          for (const k of [l, r]) delete told[k]
          told[i] = mine
          done.push(i)
          return mine
        }
        yield* report(root.length ? 0 : null)
        return cells
      },
      code: {
        python: `
def lean_of_each_node(root):
    def report(node):
        if not node:
            return 0                             #@ empty
        left = report(node.left)                 #@ ask
        right = report(node.right)               #@ other
        node.value = left - right                #@ sign
        return 1 + max(left, right)              #@ report

    report(root)
    return root
`,
        js: `
function leanOfEachNode(root) {
  report(root);
  return root;
}

function report(node) {
  if (!node) return 0;                           //@ empty
  const left = report(node.left);                //@ ask
  const right = report(node.right);              //@ other
  node.value = left - right;                     //@ sign
  return 1 + Math.max(left, right);              //@ report
}
`,
        java: `
class Solution {
  static TreeNode leanOfEachNode(TreeNode root) {
    report(root);
    return root;
  }

  static int report(TreeNode node) {
    if (node == null) return 0;                  //@ empty
    int left = report(node.left);                //@ ask
    int right = report(node.right);              //@ other
    node.value = left - right;                   //@ sign
    return 1 + Math.max(left, right);            //@ report
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int report(TreeNode* node) {
  if (!node) return 0;                           //@ empty
  int left = report(node->left);                 //@ ask
  int right = report(node->right);               //@ other
  node->value = left - right;                    //@ sign
  return 1 + max(left, right);                   //@ report
}

TreeNode* leanOfEachNode(TreeNode* root) {
  report(root);
  return root;
}
`,
      },
    },
    {
      id: 'levels-from-the-back',
      name: 'List the levels and go through them backwards',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each node is put into the list once and taken up once more on the way back. Four lists with one entry for each node are needed.',
      idea: [
        'Write all nodes into a list, level by level: first the root, then its children, then theirs. Note for every node where its children stand in the list.',
        'In this list children always stand behind their parent. So go through it from the back to the front: when a node has its turn, both children already know how many levels they have.',
        'Place 0 of the list stands for “no node” and has 0 levels. Then a missing child needs no extra case.',
      ],
      right: 'A child gets into the list when its parent is taken up, so it stands further back. Going backwards, everything below a node is finished before the node itself. What the recursion does by waiting, the order of the list does here.',
      use: 'When a tree can be so deep that a recursion runs out of room, for example a branch with 50,000 nodes.',
      views: { tree: { type: 'tree', label: 'signs written so far' }, nodes: { type: 'row', label: 'nodes level by level, place 0 is none' }, deep: { type: 'row', label: 'levels of each part', index: false } },
      *steps({ root }) {
        const cells = [...root], kids = kidsOf(root), order = root.map((_, i) => i).filter((i) => root[i] !== null), place = new Map(order.map((i, n) => [i, n + 1])), names = [0, ...order.map((i) => root[i])], deep = names.map((_, n) => (n ? '' : 0)), done = []
        const at = (i) => (i === null ? 0 : place.get(i))
        if (!root.length) { yield { at: 'back', say: 'The cave has no chambers, so there are no signs.', tree: { cells, kids }, nodes: { cells: [0] }, deep: { cells: [0] } }; return cells }
        yield { at: 'list', say: `List the ${order.length} nodes level by level. Place 0 is for “no node”, and that has 0 levels.`, tree: { cells, kids, tone: {} }, nodes: { cells: names, tone: { kept: [0] } }, deep: { cells: deep, tone: { kept: [0] } } }
        for (let n = order.length; n > 0; n--) {
          const i = order[n - 1], [l, r] = kids[i], [a, b] = [deep[at(l)], deep[at(r)]], from = [l, r].filter((k) => k !== null)
          deep[n] = 1 + Math.max(a, b)
          cells[i] = a - b
          yield { at: ['back', 'sign'], say: from.length ? `${root[i]} at place ${n}: left ${l === null ? 'none with 0' : `${root[l]} with ${a}`}, right ${r === null ? 'none with 0' : `${root[r]} with ${b}`}. Write ${a - b}, the part has ${levels(deep[n])}.` : `${root[i]} at place ${n} has no children. Write 0, its part has 1 level.`, vars: { i: n }, tree: { cells, kids, tone: { kept: done, pair: from, now: [i] } }, nodes: { cells: names, tone: { now: [n], pair: from.map(at) } }, deep: { cells: deep, tone: { now: [n], pair: from.map(at) } } }
          done.push(i)
        }
        yield { at: 'done', say: 'The front of the list is reached. The root got its sign last, after all that hangs below it.', tree: { cells, kids, tone: { good: done } }, nodes: { cells: names, tone: {} }, deep: { cells: deep, tone: {} } }
        return cells
      },
      code: {
        python: `
def lean_of_each_node(root):
    nodes, left, right = [None], [0], [0]
    if root:
        nodes.append(root)
    for node in nodes:
        if not node:
            continue
        for side, child in ((left, node.left), (right, node.right)):
            side.append(len(nodes) if child else 0)
            if child:
                nodes.append(child)              #@ list
    deep = [0] * len(nodes)
    for i in range(len(nodes) - 1, 0, -1):
        a, b = deep[left[i]], deep[right[i]]     #@ back
        nodes[i].value = a - b                   #@ sign
        deep[i] = 1 + max(a, b)                  #@ sign
    return root                                  #@ done
`,
        js: `
function leanOfEachNode(root) {
  const nodes = [null], left = [0], right = [0];
  if (root) nodes.push(root);
  for (let i = 1; i < nodes.length; i++) {
    const node = nodes[i];
    left.push(node.left ? nodes.push(node.left) - 1 : 0);     //@ list
    right.push(node.right ? nodes.push(node.right) - 1 : 0);   //@ list
  }
  const deep = new Array(nodes.length).fill(0);
  for (let i = nodes.length - 1; i > 0; i--) {
    const a = deep[left[i]], b = deep[right[i]];   //@ back
    nodes[i].value = a - b;                      //@ sign
    deep[i] = 1 + Math.max(a, b);                //@ sign
  }
  return root;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode leanOfEachNode(TreeNode root) {
    List<TreeNode> nodes = new ArrayList<>();
    List<int[]> kids = new ArrayList<>();
    nodes.add(null);
    kids.add(new int[2]);
    if (root != null) nodes.add(root);
    for (int i = 1; i < nodes.size(); i++) {
      TreeNode node = nodes.get(i);
      kids.add(new int[] {place(nodes, node.left), place(nodes, node.right)});   //@ list
    }
    int[] deep = new int[nodes.size()];
    for (int i = nodes.size() - 1; i > 0; i--) {
      int a = deep[kids.get(i)[0]], b = deep[kids.get(i)[1]];   //@ back
      nodes.get(i).value = a - b;                //@ sign
      deep[i] = 1 + Math.max(a, b);              //@ sign
    }
    return root;                                 //@ done
  }

  static int place(List<TreeNode> nodes, TreeNode child) {
    if (child == null) return 0;
    nodes.add(child);
    return nodes.size() - 1;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int place(vector<TreeNode*>& nodes, TreeNode* child) {
  if (!child) return 0;
  nodes.push_back(child);
  return nodes.size() - 1;
}

TreeNode* leanOfEachNode(TreeNode* root) {
  vector<TreeNode*> nodes = {nullptr};
  vector<int> left = {0}, right = {0};
  if (root) nodes.push_back(root);
  for (size_t i = 1; i < nodes.size(); i++) {
    TreeNode* node = nodes[i];
    left.push_back(place(nodes, node->left));    //@ list
    right.push_back(place(nodes, node->right));  //@ list
  }
  vector<int> deep(nodes.size(), 0);
  for (size_t i = nodes.size() - 1; i > 0; i--) {
    int a = deep[left[i]], b = deep[right[i]];   //@ back
    nodes[i]->value = a - b;                     //@ sign
    deep[i] = 1 + max(a, b);                     //@ sign
  }
  return root;                                   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the chambers of each side instead of its levels',
      js: `
function leanOfEachNode(root) {
  function report(node) {
    if (!node) return 0;
    const left = report(node.left), right = report(node.right);
    node.value = left - right;
    return 1 + left + right;
  }
  report(root);
  return root;
}
`,
    },
    {
      name: 'Subtracts the wrong way round, right minus left',
      js: `
function leanOfEachNode(root) {
  function report(node) {
    if (!node) return 0;
    const left = report(node.left), right = report(node.right);
    node.value = right - left;
    return 1 + Math.max(left, right);
  }
  report(root);
  return root;
}
`,
    },
    {
      name: 'Hands up the sign instead of the number of levels',
      js: `
function leanOfEachNode(root) {
  function report(node) {
    if (!node) return 0;
    const left = report(node.left), right = report(node.right);
    node.value = left - right;
    return 1 + Math.abs(node.value);
  }
  report(root);
  return root;
}
`,
    },
    {
      name: 'Measures the way to the nearest leaf, not to the deepest',
      js: `
function leanOfEachNode(root) {
  function report(node) {
    if (!node) return 0;
    const left = report(node.left), right = report(node.right);
    node.value = left - right;
    return 1 + (left && right ? Math.min(left, right) : left + right);
  }
  report(root);
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting nodes instead of levels', text: 'A side with three chambers can be just as deep as one with two. For a search it matters how long the longest way is, not how much hangs there.', wrong: 'Counts the chambers of each side instead of its levels', shows: { root: [5, 3, 8, 2, 4, 7] } },
    { title: 'Swapping the two sides', text: 'Some books take left minus right, others right minus left. Here it is left minus right. If you mix the two up in a balanced tree, it turns its nodes to the wrong side.', wrong: 'Subtracts the wrong way round, right minus left', shows: { root: [2, 1] } },
    { title: 'Handing up the wrong number', text: 'The sign belongs into the node, the number of levels to the node above. Whoever returns the sign lets the parent work with a number that means something else.', wrong: 'Hands up the sign instead of the number of levels', shows: { root: [3, 2, null, 1, 1] } },
    { title: 'Taking the shorter way', text: 'The depth of a part is its longest way down. One short passage beside it changes nothing about that.', wrong: 'Measures the way to the nearest leaf, not to the deepest', shows: { root: [9, 5, null, 2, 7, 1] } },
  ],
  questions: [
    { q: 'What is this number good for?', a: 'A balanced search tree of the AVL kind keeps it between -1 and 1 at each node. As soon as an insertion makes a 2 or a -2 out of it, the tree turns some nodes there and is low again.' },
    { q: 'Does 0 at the root mean that the tree is balanced?', a: 'No. Both sides can be equally deep and still be long thin branches. All signs have to be between -1 and 1.' },
    { q: 'Why does every node report its levels and not its sign?', a: 'The node above needs to know how deep a side is. From a sign of 0 it could not tell a single leaf from a full side with ten levels.' },
    { q: 'How do real trees keep the number up to date?', a: 'They store it, or the number of levels, in each node. After an insertion only the nodes on the way from the new leaf up to the root can change, so only these are worked out again.' },
    { q: 'Is it the same as the size of every part?', a: 'It is found by the same walk, with other numbers going up. For sizes you add both sides, for levels you take the larger one of the two.' },
  ],
  related: ['is-the-tree-balanced', 'insert-into-a-balanced-tree', 'depth-of-a-binary-tree', 'turn-a-tree-at-a-node'],
}
