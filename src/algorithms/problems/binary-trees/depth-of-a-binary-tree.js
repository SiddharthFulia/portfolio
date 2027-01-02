// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// One branch that turns left and right in turn, n nodes long.
const zigzag = (n) => { const out = [0]; for (let i = 1; i < n; i++) out.push(...(i % 2 ? [i % 100, null] : [null, i % 100])); while (out.at(-1) === null) out.pop(); return out }
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export default {
  rank: 28,
  title: 'Depth of a binary tree',
  known: ['height of a tree'],
  also: ['maximum depth of a binary tree', 'how many levels a tree has'],
  level: 'easy',
  sections: ['tree-techniques', 'backtracking'],
  tags: ['tree', 'recursion', 'depth-first search', 'breadth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'How many nodes lie on the longest way from the root of a binary tree down to a leaf?',

  task: [
    'You get the `root` of a binary tree. A leaf is a node without children. From the root there is exactly one way down to each leaf.',
    'Return the number of nodes on the longest of these ways, with the root and the leaf included. An empty tree has the depth 0. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'depthOf',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { root: [6, 3, 8, null, 4, 1, null, 7] }, out: 4, why: 'The longest way is 6, 3, 4, 7. It bends to the right at the 3 and to the left at the 4.' },
    { in: { root: [9, null, 2] }, out: 2, why: 'The root has only a right child. It is no leaf itself, so the way ends at the 2.' },
    { in: { root: [] }, out: 0, why: 'There is no node to count.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Every node has to be looked at once, because the deepest leaf can hang anywhere.' },
    { is: 'At most 500 levels', so: 'A call for every level of a branch fits into the 1,000 calls that Python has open at most.', met: ({ root }) => root.length === zigzag(500).length && root.filter((x) => x !== null).length === 500 },
  ],
  hints: [
    'You stand at the root, and two friends have measured the left and the right part for you. What do you do with their numbers?',
    'The same question comes up at every node below. At which place is the answer known without asking anybody?',
    'Or do not follow branches at all: count how many times you can go from one full level to the next.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}, notes) => ({ say, tree: { cells, tone, notes } })
      yield draw('A binary tree with the root 6. Asked is how far down it goes.', { now: [0] })
      yield draw('It has two leaves, 1 and 7. To each of them one way leads down from the root.', { pair: [5, 7] })
      yield draw('The way to the 1 has three nodes: 6, 8, 1. There is a longer one, so it does not count.', { bad: [0, 2, 5] })
      yield draw('The way to the 7 has four nodes: 6, 3, 4, 7.', { good: [0, 1, 4, 7] })
      yield draw('Count the nodes on it, not the three lines between them. The depth is 4.', { good: [0, 1, 4, 7] }, { 0: '1', 1: '2', 4: '3', 7: '4' })
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [5] }, breaks: 'Code that counts the lines between the nodes.', catches: ['Counts the lines between the nodes'] },
    { name: 'Two full levels', in: { root: [2, 1, 3] }, breaks: 'Code that adds both sides together.', catches: ['Counts the lines between the nodes', 'Adds both sides together'] },
    { name: 'One branch to the left', in: { root: [1, 2, null, 3, null, 4] }, breaks: 'Code that counts the lines between the nodes.', catches: ['Counts the lines between the nodes'] },
    { name: 'One branch to the right', in: { root: [1, null, 2, null, 3, null, 4, null, 5] }, breaks: 'Code that follows only the left children.', catches: ['Counts the lines between the nodes', 'Follows only the left children'] },
    { name: 'Short on the left, long on the right', in: { root: [1, 2, 3, null, null, 4, null, 5, null, 6] }, breaks: 'Code that stops at the first leaf.', catches: ['Counts the lines between the nodes', 'Follows only the left children', 'Adds both sides together', 'Stops at the first leaf'] },
    { name: 'Smallest and largest value', in: { root: [0, -1000, 1000] }, breaks: 'Code that adds both sides together, or that counts the lines between the nodes.', catches: ['Counts the lines between the nodes', 'Adds both sides together'] },
    { name: '500 levels', in: { root: zigzag(500) }, breaks: 'Code that follows only the left children, or that counts the lines between the nodes.', catches: ['Counts the lines between the nodes', 'Follows only the left children'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that stops at the first leaf, or that follows only the left children.', catches: ['Counts the lines between the nodes', 'Follows only the left children', 'Adds both sides together', 'Stops at the first leaf'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that stops at the first leaf, or that adds both sides together.', catches: ['Counts the lines between the nodes', 'Adds both sides together', 'Stops at the first leaf'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, 99) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => i % 1000) }),

  approaches: [
    {
      id: 'both-sides',
      name: 'Ask both sides and add one',
      time: 'O(n)', space: 'O(h)',
      cost: 'One call per node. At the same time only the calls of one branch are open, at most h of them, where h is the depth.',
      idea: [
        'The depth of a tree is one more than that of its deeper side. So ask the left child and the right child for their depths, take the larger answer and add 1 for the node itself.',
        'The children answer in the same way. Where no child is, the depth is 0, and that ends the questions.',
      ],
      right: 'Every way down from a node goes on through its left or its right child. The longest one through the left child has as many nodes as the left side is deep, and one more for the node, and likewise on the right. The larger of the two is the longest of all. The empty side with 0 makes a leaf come out as 1.',
      use: 'The first thing to try on almost any question about a tree: what do both sides answer, and how do I join it? Very deep trees need the other way.',
      views: { tree: { type: 'tree', label: 'tree, below each node the depth from there down' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), depth = {}, open = []
        const draw = (at, say, now) => ({ at, say, tree: { cells, notes: depth, tone: { good: Object.keys(depth).map(Number), kept: open.filter((i) => i !== now), now: now === undefined ? [] : [now] } } })
        if (!cells.length) { yield draw('empty', 'There is no root, so the depth is 0.'); return 0 }
        function* walk(i) {
          const [l, r] = kids[i]
          open.push(i)
          if (l === null && r === null) {
            depth[i] = 1
            yield draw(['empty', 'up'], `${cells[i]} is a leaf. Both of its sides are empty and answer 0, so the depth from here down is 1.`, i)
          } else {
            yield draw('down', `${cells[i]} asks ${[l, r].filter((k) => k !== null).map((k) => cells[k]).join(' and then ')} for ${l !== null && r !== null ? 'their depths' : 'its depth'}.`, i)
            for (const k of [l, r]) if (k !== null) yield* walk(k)
            const [x, y] = [depth[l] ?? 0, depth[r] ?? 0]
            depth[i] = Math.max(x, y) + 1
            yield draw('up', `${cells[i]} hears ${x} from the left and ${y} from the right. ${x === y ? 'Both are equal' : `The larger one is ${Math.max(x, y)}`}, and with itself that makes ${depth[i]}.`, i)
          }
          open.pop()
        }
        yield* walk(0)
        return depth[0]
      },
      code: {
        python: `
def depth_of(root):
    if not root:                  #@ empty
        return 0                  #@ empty
    left = depth_of(root.left)    #@ down
    right = depth_of(root.right)  #@ down
    return max(left, right) + 1   #@ up
`,
        js: `
function depthOf(root) {
  if (!root) return 0;                //@ empty
  const left = depthOf(root.left);    //@ down
  const right = depthOf(root.right);  //@ down
  return Math.max(left, right) + 1;   //@ up
}
`,
        java: `
class Solution {
  static int depthOf(TreeNode root) {
    if (root == null) return 0;        //@ empty
    int left = depthOf(root.left);     //@ down
    int right = depthOf(root.right);   //@ down
    return Math.max(left, right) + 1;  //@ up
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int depthOf(TreeNode* root) {
  if (!root) return 0;               //@ empty
  int left = depthOf(root->left);    //@ down
  int right = depthOf(root->right);  //@ down
  return max(left, right) + 1;       //@ up
}
`,
      },
    },
    {
      id: 'levels',
      name: 'Count the levels',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each node stands in the list of its level once. The widest level can hold half of all nodes.',
      idea: [
        'Hold all nodes of one level in a list, at first the root alone. Collect their children: that is the next level.',
        'Each time there is a level, add 1. When a level has no children any more, the last one is reached.',
      ],
      right: 'A node on level d is reached by a way of d nodes, and by no other. So the longest way ends on the last level that has a node, and the number of levels is its number of nodes.',
      use: 'For trees that may be very deep, since no calls pile up. And for the opposite question, the shortest way to a leaf: there you can stop at the first leaf you see.',
      views: { tree: { type: 'tree', label: 'tree' }, level: { type: 'row', label: 'nodes of this level', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = []
        let level = cells.length ? [0] : [], depth = 0
        const draw = (at, say) => ({ at, say, vars: { depth }, tree: { cells, tone: { good: done, now: level } }, level: { cells: level.map((i) => cells[i]), tone: { now: level.map((_, k) => k) } } })
        yield draw('begin', cells.length ? `The first level is the root ${cells[0]} alone. No level is counted yet.` : 'There is no root and so no level.')
        while (level.length) {
          depth++
          yield draw('count', `Here ${level.length === 1 ? 'is' : 'are'} ${count(level.length, 'node')}, so there is a level ${depth}.`)
          done.push(...level)
          const below = level.flatMap((i) => kids[i].filter((k) => k !== null))
          const from = level.map((i) => cells[i]).join(', ')
          level = below
          yield draw(below.length ? ['next', 'child'] : 'next', below.length ? `The children of ${from} are the next level: ${below.map((i) => cells[i]).join(', ')}.` : `Below ${from} hangs nothing more. The next level is empty.`)
        }
        yield draw('end', `${count(depth, 'level')} ${depth === 1 ? 'was' : 'were'} counted. That is the depth.`)
        return depth
      },
      code: {
        python: `
def depth_of(root):
    level = [root] if root else []        #@ begin
    depth = 0                             #@ begin
    while level:
        depth += 1                        #@ count
        below = []
        for node in level:                #@ next
            if node.left:                 #@ next
                below.append(node.left)   #@ child
            if node.right:                #@ next
                below.append(node.right)  #@ child
        level = below                     #@ next
    return depth                          #@ end
`,
        js: `
function depthOf(root) {
  let level = root ? [root] : [];              //@ begin
  let depth = 0;                               //@ begin
  while (level.length > 0) {
    depth++;                                   //@ count
    const below = [];
    for (const node of level) {                //@ next
      if (node.left) below.push(node.left);    //@ next child
      if (node.right) below.push(node.right);  //@ next child
    }
    level = below;                             //@ next
  }
  return depth;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int depthOf(TreeNode root) {
    List<TreeNode> level = new ArrayList<>();           //@ begin
    if (root != null) level.add(root);                  //@ begin
    int depth = 0;                                      //@ begin
    while (!level.isEmpty()) {
      depth++;                                          //@ count
      List<TreeNode> below = new ArrayList<>();
      for (TreeNode node : level) {                     //@ next
        if (node.left != null) below.add(node.left);    //@ next child
        if (node.right != null) below.add(node.right);  //@ next child
      }
      level = below;                                    //@ next
    }
    return depth;                                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int depthOf(TreeNode* root) {
  vector<TreeNode*> level;                            //@ begin
  if (root) level.push_back(root);                    //@ begin
  int depth = 0;                                      //@ begin
  while (!level.empty()) {
    depth++;                                          //@ count
    vector<TreeNode*> below;
    for (TreeNode* node : level) {                    //@ next
      if (node->left) below.push_back(node->left);    //@ next child
      if (node->right) below.push_back(node->right);  //@ next child
    }
    level = below;                                    //@ next
  }
  return depth;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the lines between the nodes',
      js: `
function depthOf(root) {
  if (!root) return 0;
  if (!root.left && !root.right) return 0;
  return Math.max(depthOf(root.left), depthOf(root.right)) + 1;
}
`,
    },
    {
      name: 'Follows only the left children',
      js: `
function depthOf(root) {
  let depth = 0;
  for (let node = root; node; node = node.left) depth++;
  return depth;
}
`,
    },
    {
      name: 'Adds both sides together',
      js: `
function depthOf(root) {
  return root ? depthOf(root.left) + depthOf(root.right) + 1 : 0;
}
`,
    },
    {
      name: 'Stops at the first leaf',
      js: `
function depthOf(root) {
  let level = root ? [root] : [], depth = 0;
  while (level.length) {
    depth++;
    if (level.some((node) => !node.left && !node.right)) return depth;
    level = level.flatMap((node) => [node.left, node.right].filter((child) => child));
  }
  return depth;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting lines in place of nodes', text: 'Some books measure the depth in steps, others in nodes. Here a single node has the depth 1. Read what is asked for, the two differ by one.', wrong: 'Counts the lines between the nodes', shows: { root: [4] } },
    { title: 'Walking down on one side', text: 'The longest way can change sides at every node. It is not enough to follow the left children, or always the side that looks longer from above.', wrong: 'Follows only the left children', shows: { root: [1, null, 2] } },
    { title: 'Adding the two sides', text: 'A way down uses only one of the two children. With the sum of both sides you count all the nodes of the tree.', wrong: 'Adds both sides together', shows: { root: [2, 1, 3] } },
    { title: 'Being content with the first leaf', text: 'Level by level the first leaf you meet ends the shortest way, not the longest. Go on until a level is empty.', wrong: 'Stops at the first leaf', shows: { root: [1, 2, 3, 4] } },
  ],
  questions: [
    { q: 'What is the difference between depth and height?', a: 'The depth of a node is its distance from the root, seen from above. The height of a node is the distance to the deepest leaf below it. The numbers in the drawing of the first solution are heights, counted in nodes: each is the depth of the part that begins there. For the whole tree both give the same number.' },
    { q: 'How deep can a tree with n nodes be?', a: 'At most n levels, when every node has a single child. At least about log₂ n: 20 levels are enough for a million nodes if all levels are full.' },
    { q: 'What if the tree is too deep for recursion?', a: 'Count the levels, or keep a stack of your own with pairs of a node and its depth. Both store the open work in ordinary memory, which has room for millions of nodes.' },
    { q: 'Can I read the depth from the list of the tree?', a: 'The length tells the depth only if there are no gaps: a single branch of four nodes takes up to seven places, as many as three full levels. But you can go through the list level by level. The root is the first level, and each further one has two places for every node of the level before it, where `null` is no node. Count the levels until the list is over.' },
  ],
  related: ['level-order-of-a-tree'],
}
