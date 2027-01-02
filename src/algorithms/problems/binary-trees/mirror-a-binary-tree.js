// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// The other way: a tree of places as a list, level by level.
function listOf(cells, kids) {
  if (!cells.length) return []
  const out = [], waiting = [0]
  for (const i of waiting) { out.push(i === null ? null : cells[i]); if (i !== null) waiting.push(...kids[i]) }
  while (out.at(-1) === null) out.pop()
  return out
}
const branch = (n) => { const out = [0]; for (let i = 1; i < n; i++) out.push(i % 100, null); while (out.at(-1) === null) out.pop(); return out }
const named = (cells, kids) => kids.filter((k) => k !== null).map((k) => cells[k])

export default {
  rank: 31,
  title: 'Mirror a binary tree',
  known: ['inverting a binary tree'],
  also: ['invert binary tree', 'flip a tree', 'swap left and right in a tree'],
  level: 'easy',
  tags: ['tree', 'recursion', 'depth-first search', 'breadth-first search', 'queue'],
  topics: ['trees', 'graph-traversal'],
  about: 'Swap left and right at every node of a binary tree, so that it looks as if seen in a mirror.',

  task: [
    'You get the `root` of a binary tree. Put a mirror beside it: what was on the left at any node is on the right now, and the other way round.',
    'Return the root of the mirrored tree. The values stay in their nodes, only the branches change sides. You may change the tree that you were given. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'mirrorTree',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 10000, most: 12 } },
    gives: 'tree',
  },
  examples: [
    { in: { root: [5, 2, 8, 1, 4, null, 9] }, out: [5, 8, 2, 9, null, 4, 1], why: 'The 8 with its 9 goes to the left and the 2 with its two children to the right. The 9 and the pair 1 and 4 change sides too.' },
    { in: { root: [3, 6, null, 7] }, out: [3, null, 6, null, 7], why: 'A branch that only goes left becomes one that only goes right.' },
    { in: { root: [] }, out: [], why: 'An empty tree looks the same in the mirror.' },
  ],
  limits: [
    { is: '0 to 10,000 nodes', so: 'The two sides have to be swapped at every node, so there is no way around looking at all of them.' },
    { is: 'At most 500 levels', so: 'A recursion goes down 500 calls. That is allowed in all four languages.', met: ({ root }) => root.length === branch(500).length && root[1] !== null && root.filter((x) => x !== null).length === 500 },
  ],
  hints: [
    'What has to be done at a single node, if the two trees below it were mirrored already?',
    'Swapping two things needs care: as soon as the left arrow has a new target, the old one is forgotten.',
    'Does it matter whether a node is treated before or after its children? Every node only has to come once.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, mirrored: { type: 'tree', label: 'in the mirror' } },
    *steps({ root: cells }) {
      const kids = kidsOf(cells), other = { cells, kids: kids.map(([l, r]) => [r, l]), root: 0 }
      const draw = (say, tone = {}, more) => ({ say, tree: { cells, tone }, ...(more ? { mirrored: { ...other, ...more } } : {}) })
      yield draw('A tree. The 2 hangs on the left of the root and the 8 on the right.', { now: [1, 2] })
      yield draw('In the mirror the 8 is on the left. It takes the 9 along, and the 2 takes its children along.', { now: [1, 2] }, { tone: { now: [1, 2] } })
      yield draw('Further down it is the same: 1 and 4 have changed sides.', { pair: [3, 4] }, { tone: { pair: [3, 4] } })
      yield draw('If only 2 and 8 changed places, and 1, 4 and 9 stayed on their sides, it would be no mirror.', {}, { kids: [[2, 1], [3, 4], [null, 6], [], [], [], []], tone: { bad: [3, 4, 6] } })
      yield draw('The 9 was a right child and is a left one now. The gap has moved to the other side as well.', { good: [6] }, { tone: { good: [6] } })
      yield draw('Return the root 5. Level by level the answer reads 5, 8, 2, 9, a gap, 4, 1.', {}, { tone: { good: [0, 1, 2, 3, 4, 6] } })
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [4] }, breaks: 'Code that looks for two children to swap and fails when there are none.' },
    { name: 'A single left child', in: { root: [1, 2] }, breaks: 'Code that swaps the values of the children and not the branches.', catches: ['Overwrites the left side before it is used', 'Swaps the values of the children and not the branches', 'Swaps only where both children exist'] },
    { name: 'All levels full', in: { root: [1, 2, 3, 4, 5, 6, 7] }, breaks: 'Code that swaps only the two children of the root.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps the values of the children and not the branches'] },
    { name: 'The same in the mirror', in: { root: [1, 2, 2, 3, null, null, 3] }, breaks: 'Code that swaps only where both children exist.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps only where both children exist'] },
    { name: 'Equal values in another shape', in: { root: [1, 1, 1, 1] }, breaks: 'Code that overwrites the left side before it is used.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps the values of the children and not the branches', 'Swaps only where both children exist'] },
    { name: 'A zigzag', in: { root: [1, 2, null, null, 3, 4, null, null, 5] }, breaks: 'Code that swaps only the two children of the root, or that swaps the values of the children and not the branches.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps the values of the children and not the branches', 'Swaps only where both children exist'] },
    { name: 'Smallest and largest value', in: { root: [0, -1000, 1000] }, breaks: 'Code that overwrites the left side before it is used.', catches: ['Overwrites the left side before it is used'] },
    { name: '500 levels', in: { root: branch(500) }, breaks: 'Code that swaps only where both children exist, or that swaps only the two children of the root.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps the values of the children and not the branches', 'Swaps only where both children exist'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Code that swaps the values of the children and not the branches, or that swaps only where both children exist.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps the values of the children and not the branches', 'Swaps only where both children exist'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Code that overwrites the left side before it is used, or that swaps only the two children of the root.', catches: ['Overwrites the left side before it is used', 'Swaps only the two children of the root', 'Swaps the values of the children and not the branches', 'Swaps only where both children exist'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, 99) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => i % 1000) }),

  approaches: [
    {
      id: 'recursion',
      name: 'Swap, then let both children do the same',
      time: 'O(n)', space: 'O(h)',
      cost: 'One swap for each node. The calls of a single branch are open at the same time, h is the height of the tree.',
      idea: [
        'Swap the two children of the root. With the arrows the whole branches change sides.',
        'Inside these branches nothing has changed yet. So do the same at each child, and below it, until there is no child any more.',
      ],
      right: 'A tree is mirrored when its two sides have changed places and each of them is mirrored in itself. The swap does the first, the two calls do the second for trees that are smaller. An empty tree is its own mirror, and there the calls end.',
      use: 'Four lines that say what is meant. Good as long as the tree is not deeper than the calls a language can keep open.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = []
        const draw = (at, say, tone = {}) => ({ at, say, tree: { cells, kids, root: cells.length ? 0 : null, tone: { good: done, ...tone } } })
        if (!cells.length) { yield draw('empty', 'There is no root. The mirror of an empty tree is empty.'); return [] }
        function* walk(i) {
          const old = kids[i], names = named(cells, old)
          kids[i] = [old[1], old[0]]
          const say = !names.length ? `${cells[i]} has no children, so there is nothing to swap.`
            : names.length === 2 ? `At ${cells[i]} the children change sides: ${names[1]} is on the left now, ${names[0]} on the right.`
              : `${cells[i]} has only one child. The ${names[0]} moves from the ${old[0] === null ? 'right to the left' : 'left to the right'}.`
          yield draw(names.length ? 'swap' : ['swap', 'empty'], say, { now: [i], pair: old.filter((k) => k !== null) })
          done.push(i)
          for (const k of kids[i]) if (k !== null) {
            if (kids[k].some((x) => x !== null)) yield draw('below', `Go down to ${cells[k]}. What hangs below it has come along, but is not swapped yet.`, { now: [k] })
            yield* walk(k)
          }
        }
        yield* walk(0)
        yield draw('end', 'Every node was swapped once. Return the root, it is still the same node.')
        return listOf(cells, kids)
      },
      code: {
        python: `
def mirror_tree(root):
    if not root:                                   #@ empty
        return None                                #@ empty
    root.left, root.right = root.right, root.left  #@ swap
    mirror_tree(root.left)                         #@ below
    mirror_tree(root.right)                        #@ below
    return root                                    #@ end
`,
        js: `
function mirrorTree(root) {
  if (!root) return null;                             //@ empty
  [root.left, root.right] = [root.right, root.left];  //@ swap
  mirrorTree(root.left);                              //@ below
  mirrorTree(root.right);                             //@ below
  return root;                                        //@ end
}
`,
        java: `
class Solution {
  static TreeNode mirrorTree(TreeNode root) {
    if (root == null) return null;  //@ empty
    TreeNode left = root.left;      //@ swap
    root.left = root.right;         //@ swap
    root.right = left;              //@ swap
    mirrorTree(root.left);          //@ below
    mirrorTree(root.right);         //@ below
    return root;                    //@ end
  }
}
`,
        cpp: `
#include <utility>
using namespace std;

TreeNode* mirrorTree(TreeNode* root) {
  if (!root) return nullptr;      //@ empty
  swap(root->left, root->right);  //@ swap
  mirrorTree(root->left);         //@ below
  mirrorTree(root->right);        //@ below
  return root;                    //@ end
}
`,
      },
    },
    {
      id: 'queue',
      name: 'Work through a queue of nodes',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each node goes into the queue and out of it once. In a full tree half of all nodes are in it near the end.',
      idea: [
        'Put the root into a queue. Take a node from the front, swap its two children, and put them at the back. Go on until the queue is empty.',
        'A swap at one node has no influence on the swap at another. So any order will do, and no calls are needed to keep track.',
      ],
      right: 'Each node gets into the queue exactly once, by its parent, and is swapped when it comes out. So in the end every node has its two sides swapped, and that is what the mirror asks for. The swap does not lose a child, it only changes the side on which it hangs.',
      use: 'When the tree can be so deep that a recursion fails. A stack in place of the queue works just as well.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'queue', label: 'still to swap' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = [], waiting = cells.length ? [0] : []
        const draw = (at, say, tone = {}) => ({ at, say, tree: { cells, kids, root: cells.length ? 0 : null, tone: { good: done, kept: waiting, ...tone } }, waiting: { cells: waiting.map((i) => cells[i]) } })
        yield draw('begin', cells.length ? `The queue begins with the root ${cells[0]}.` : 'There is no root, so the queue stays empty.')
        while (waiting.length) {
          const i = waiting.shift(), old = kids[i], names = named(cells, [old[1], old[0]])
          kids[i] = [old[1], old[0]]
          waiting.push(...kids[i].filter((k) => k !== null))
          yield draw(names.length ? ['swap', 'add'] : 'swap', names.length ? `Take ${cells[i]} and swap its two sides. ${names.join(' and ')} ${names.length === 1 ? 'goes' : 'go'} to the back of the queue.` : `Take ${cells[i]}. Both sides are empty, so the swap changes nothing.`, { now: [i] })
          done.push(i)
        }
        yield draw('end', cells.length ? 'Nobody waits any more. All nodes are swapped, return the root.' : 'Return the empty tree.')
        return listOf(cells, kids)
      },
      code: {
        python: `
from collections import deque

def mirror_tree(root):
    waiting = deque([root] if root else [])            #@ begin
    while waiting:
        node = waiting.popleft()                       #@ swap
        node.left, node.right = node.right, node.left  #@ swap
        for child in (node.left, node.right):
            if child:
                waiting.append(child)                  #@ add
    return root                                        #@ end
`,
        js: `
function mirrorTree(root) {
  const waiting = root ? [root] : [];                   //@ begin
  for (let i = 0; i < waiting.length; i++) {
    const node = waiting[i];                            //@ swap
    [node.left, node.right] = [node.right, node.left];  //@ swap
    if (node.left) waiting.push(node.left);             //@ add
    if (node.right) waiting.push(node.right);           //@ add
  }
  return root;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode mirrorTree(TreeNode root) {
    Queue<TreeNode> waiting = new ArrayDeque<>();       //@ begin
    if (root != null) waiting.add(root);                //@ begin
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.remove();                 //@ swap
      TreeNode left = node.left;                        //@ swap
      node.left = node.right;                           //@ swap
      node.right = left;                                //@ swap
      if (node.left != null) waiting.add(node.left);    //@ add
      if (node.right != null) waiting.add(node.right);  //@ add
    }
    return root;                                        //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
using namespace std;

TreeNode* mirrorTree(TreeNode* root) {
  queue<TreeNode*> waiting;                      //@ begin
  if (root) waiting.push(root);                  //@ begin
  while (!waiting.empty()) {
    TreeNode* node = waiting.front();            //@ swap
    waiting.pop();                               //@ swap
    swap(node->left, node->right);               //@ swap
    if (node->left) waiting.push(node->left);    //@ add
    if (node->right) waiting.push(node->right);  //@ add
  }
  return root;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Overwrites the left side before it is used',
      js: `
function mirrorTree(root) {
  if (!root) return null;
  root.left = mirrorTree(root.right);
  root.right = mirrorTree(root.left);
  return root;
}
`,
    },
    {
      name: 'Swaps only the two children of the root',
      js: `
function mirrorTree(root) {
  if (root) [root.left, root.right] = [root.right, root.left];
  return root;
}
`,
    },
    {
      name: 'Swaps the values of the children and not the branches',
      js: `
function mirrorTree(root) {
  if (!root) return null;
  const { left, right } = root;
  if (left && right) [left.value, right.value] = [right.value, left.value];
  mirrorTree(left);
  mirrorTree(right);
  return root;
}
`,
    },
    {
      name: 'Swaps only where both children exist',
      js: `
function mirrorTree(root) {
  if (!root) return null;
  if (root.left && root.right) [root.left, root.right] = [root.right, root.left];
  mirrorTree(root.left);
  mirrorTree(root.right);
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing a side while swapping', text: 'After `root.left = …` the old left branch has no name any more. Keep it in a variable, or swap both in one statement. Otherwise the right branch hangs on both sides.', wrong: 'Overwrites the left side before it is used', shows: { root: [1, 2, 3] } },
    { title: 'Swapping at the root only', text: 'The branches change sides, but inside they look as before. A mirror turns every fork, not only the first.', wrong: 'Swaps only the two children of the root', shows: { root: [1, 2, null, 3] } },
    { title: 'Swapping values', text: 'This looks right for a root with two children and nothing below them. Whatever hangs below a child does not come along and stays on its old side.', wrong: 'Swaps the values of the children and not the branches', shows: { root: [1, 2, 3, 4] } },
    { title: 'Leaving out nodes with one child', text: 'An only child has to change sides as well. The empty side is swapped like any other.', wrong: 'Swaps only where both children exist', shows: { root: [1, 2] } },
  ],
  questions: [
    { q: 'Can I swap after the two calls in place of before?', a: 'Yes. Then both sides are mirrored first and change places afterwards. What does not work is swapping between the calls: the second call would go into the same branch as the first and undo it.' },
    { q: 'How do I build a mirrored copy and keep the tree?', a: 'Make a new node with the same value in every call. Its left child is the mirrored copy of the right side, and its right child that of the left side.' },
    { q: 'How do I find out whether a tree is its own mirror?', a: 'Compare its two sides with each other: the left child of one with the right child of the other, and so on in pairs. The tree does not have to be changed for that.' },
    { q: 'What happens to the order of the values?', a: 'Read from left to right, the values of the mirrored tree come in the opposite order. A search tree with rising values becomes one with falling values.' },
  ],
  related: ['depth-of-a-binary-tree', 'level-order-of-a-tree'],
}
