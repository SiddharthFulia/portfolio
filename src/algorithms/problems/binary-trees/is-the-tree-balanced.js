// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
const chain = (n) => { const out = [0]; for (let i = 1; i < n; i++) out.push(null, i % 100); return out }
const tall = (kids, i) => (i === null ? 0 : Math.max(...kids[i].map((k) => tall(kids, k))) + 1)
const below = (kids, i) => (i === null ? [] : [i, ...kids[i].flatMap((k) => below(kids, k))])

export default {
  rank: 63,
  title: 'Check a binary tree for balance',
  known: ['height-balanced tree'],
  also: ['balanced binary tree', 'check a tree for balance', 'AVL condition'],
  level: 'easy',
  tags: ['tree', 'recursion', 'depth-first search'],
  topics: ['trees', 'balanced-trees'],
  about: 'Check whether the left and right side differ by at most one level at every node of a binary tree.',

  task: [
    'The height of a tree is its number of levels, and an empty tree has the height 0. A node is in balance if the heights of its left and its right side differ by 1 at most.',
    'You get the `root` of a binary tree. Return `true` if every single node is in balance, otherwise `false`. An empty tree is balanced. The values of the nodes play no part. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'isBalanced',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 12 } },
    gives: 'bool',
  },
  examples: [
    { in: { root: [5, 3, 8, 1, null, 6, 9, 2, null, null, 7] }, out: false, why: 'Both sides of the root have 3 levels. But at the 3 there are 2 levels on the left and none on the right.' },
    { in: { root: [4, 2, 6, 1, 3] }, out: true, why: 'At the root it is 2 levels against 1, which is allowed. All other nodes have equal sides.' },
    { in: { root: [1, null, 2, null, 3] }, out: false, why: 'The root has nothing on the left and 2 levels on the right.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'A balanced tree of this size has at most 23 levels, a crooked one can have hundreds.' },
    { is: 'At most 500 levels', so: 'So a recursion is safe, even in a tree that is one long line.', met: ({ root }) => root.length === chain(500).length && root.filter((x) => x !== null).length === 500 },
  ],
  hints: [
    'The rule holds for every node, not only for the root. What has to be true of the two sides themselves?',
    'You need the height of a side and also whether that side is in balance. Can one walk find out both?',
    'A height is never negative. That leaves room for a special value that means: something is wrong down here.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}, notes) => ({ say, tree: { cells, tone, notes } })
      yield draw('A binary tree. Is it in balance at each of its nodes?')
      yield draw('Look at the root 5: three levels on the left, three on the right. That is fine.', { now: [0], good: [1, 3, 7], pair: [2, 5, 6, 10] }, { 1: '3', 2: '3' })
      yield draw('At the 8 it is 2 levels against 1. A difference of 1 is allowed.', { now: [2], good: [5, 10], pair: [6] }, { 5: '2', 6: '1' })
      yield draw('At the 3 it is 2 levels against 0. That is too much.', { bad: [1], pair: [3, 7] }, { 3: '2' })
      yield draw('One node out of balance is enough. The answer is false, although the root itself looks good.', { bad: [1] })
    },
  },
  hidden: [
    { name: 'Empty tree', in: { root: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Only the root', in: { root: [1] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All levels full', in: { root: [1, 2, 3, 4, 5, 6, 7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Leaves on very different levels', in: { root: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, null, 11, null, null, null, 12] }, breaks: 'Code that compares the numbers of nodes.', catches: ['Compares the nearest and the farthest leaf', 'Compares the numbers of nodes'] },
    { name: 'Fault deep on the right', in: { root: [1, 2, 3, 4, 5, 6, 7, 8, null, null, null, null, null, null, 9, null, null, null, 10] }, breaks: 'Code that compares the two sides of the root only.', catches: ['Compares the two sides of the root only'] },
    { name: 'A line of four', in: { root: [1, 2, null, 3, null, 4] }, breaks: 'Code that compares the nearest and the farthest leaf.', catches: ['Compares the nearest and the farthest leaf', 'Goes on counting with the -1'] },
    { name: 'Two lines of three', in: { root: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] }, breaks: 'Code that goes on counting with the -1.', catches: ['Compares the two sides of the root only', 'Compares the nearest and the farthest leaf', 'Goes on counting with the -1'] },
    { name: '500 levels', in: { root: chain(500) }, breaks: 'Code that compares the nearest and the farthest leaf, or that goes on counting with the -1.', catches: ['Compares the nearest and the farthest leaf', 'Goes on counting with the -1'] },
    { name: 'Smallest and largest number', in: { root: [0, -1000, 1000, null, null, null, 5] }, breaks: 'Code that compares the numbers instead of the heights.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that goes on counting with the -1.', catches: ['Goes on counting with the -1'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that compares the numbers of nodes.', catches: ['Compares the numbers of nodes'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: n > 11 || r.chance(0.6) ? r.tree(n, 0, 99) : Array.from({ length: n }, () => r.int(0, 99)) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => i % 1000) }),

  approaches: [
    {
      id: 'measure-again',
      name: 'Check both sides, then measure their heights',
      time: 'O(n log n)', space: 'O(h)',
      cost: 'Heights are measured only above sides that are balanced, and those have few levels. So a node is measured at most about 1.44 · log₂ n times.',
      idea: [
        'Write the rule down as it stands. A tree is balanced if its left side is, if its right side is, and if their heights differ by 1 at most.',
        'For the heights take the function that counts levels: the higher side plus one.',
      ],
      right: 'The rule speaks of every node. The call for a node checks that node, and the calls for its two sides check all the others. If one of them says false, the whole answer is false, and no height is needed any more.',
      use: 'Clear, and quick enough for most trees. But the order counts: sides first, heights afterwards. The other way round it takes far longer in an unlucky tree.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), fine = []
        let broken = null
        const draw = (at, say, tone = {}, notes = {}, vars = {}) => ({ at, say, vars, tree: { cells, notes, tone: { good: fine, bad: broken === null ? [] : [broken], ...tone } } })
        if (!cells.length) { yield draw('empty', 'An empty tree is balanced.'); return true }
        function* check(i) {
          const [l, r] = kids[i]
          if (l === null && r === null) {
            fine.push(i)
            yield draw(['empty', 'compare'], `${cells[i]} is a leaf. Both sides are empty, with the height 0. It is in balance.`, { now: [i] })
            return true
          }
          yield draw('sides', `First check what is below ${cells[i]}, from ${[l, r].filter((k) => k !== null).map((k) => cells[k]).join(' and ')} on.`, { now: [i] })
          for (const k of [l, r]) if (k !== null && !(yield* check(k))) {
            yield draw(['sides', 'no'], `A side of ${cells[i]} is out of balance. So it is false here too, without measuring.`, { now: [i] })
            return false
          }
          const left = tall(kids, l), right = tall(kids, r), ok = Math.abs(left - right) <= 1
          if (ok) fine.push(i); else broken = i
          yield draw('compare', `Count the levels below ${cells[i]} again: ${left} on the left, ${right} on the right. ${ok ? 'That is in balance.' : 'They differ by more than 1.'}`, { [ok ? 'now' : 'bad']: [i], pair: [...below(kids, l), ...below(kids, r)] }, Object.fromEntries([[l, left], [r, right]].filter(([k]) => k !== null)), { left, right })
          return ok
        }
        const answer = yield* check(0)
        yield draw(answer || broken === 0 ? 'compare' : ['sides', 'no'], answer ? 'Every node is in balance. The answer is true.' : `The node ${cells[broken]} is out of balance. The answer is false.`)
        return answer
      },
      code: {
        python: `
def height(node):
    if not node:
        return 0
    return max(height(node.left), height(node.right)) + 1

def is_balanced(root):
    if not root:                                                   #@ empty
        return True                                                #@ empty
    if not is_balanced(root.left) or not is_balanced(root.right):  #@ sides
        return False                                               #@ no
    return abs(height(root.left) - height(root.right)) <= 1        #@ compare
`,
        js: `
function height(node) {
  if (!node) return 0;
  return Math.max(height(node.left), height(node.right)) + 1;
}

function isBalanced(root) {
  if (!root) return true;                                               //@ empty
  if (!isBalanced(root.left) || !isBalanced(root.right)) return false;  //@ sides no
  return Math.abs(height(root.left) - height(root.right)) <= 1;         //@ compare
}
`,
        java: `
class Solution {
  static int height(TreeNode node) {
    if (node == null) return 0;
    return Math.max(height(node.left), height(node.right)) + 1;
  }

  static boolean isBalanced(TreeNode root) {
    if (root == null) return true;                                        //@ empty
    if (!isBalanced(root.left) || !isBalanced(root.right)) return false;  //@ sides no
    return Math.abs(height(root.left) - height(root.right)) <= 1;         //@ compare
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
using namespace std;

int height(TreeNode* node) {
  if (!node) return 0;
  return max(height(node->left), height(node->right)) + 1;
}

bool isBalanced(TreeNode* root) {
  if (!root) return true;                                                 //@ empty
  if (!isBalanced(root->left) || !isBalanced(root->right)) return false;  //@ sides no
  return abs(height(root->left) - height(root->right)) <= 1;              //@ compare
}
`,
      },
    },
    {
      id: 'signal',
      name: 'Report the height, or -1 for a fault',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is visited once at most and has two numbers to compare. After the first fault nothing more is looked at.',
      idea: [
        'Whoever measures a height passes all nodes below it. On that walk each of them can check itself, for it hears the heights of both sides.',
        'So let every node report its height if all is well, and -1 if it or anything below it is out of balance. Who hears a -1 passes it on at once.',
      ],
      right: 'A report of 0 or more is given only by a node whose two sides reported no fault and differ by 1 at most. So everything below it is in balance, and the number is its true height. One fault anywhere turns into a -1 that nobody on the way up changes. The root therefore reports -1 exactly when there is a fault.',
      use: 'The better of the two whenever the tree is large. It answers two questions, how high and whether all is well, with one number.',
      views: { tree: { type: 'tree', label: 'tree, below each node its report' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), report = {}
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, tree: { cells, notes: { ...report }, tone: { good: Object.keys(report).filter((k) => report[k] >= 0).map(Number), bad: Object.keys(report).filter((k) => report[k] < 0).map(Number), ...tone } } })
        function* height(i) {
          const [l, r] = kids[i], found = [0, 0]
          if (l === null && r === null) {
            report[i] = 1
            yield draw(['empty', 'up'], `${cells[i]} is a leaf. It hears 0 from both sides and reports its height 1.`)
            return 1
          }
          yield draw('down', `${cells[i]} ${l !== null && r !== null ? 'first ' : ''}asks ${cells[l ?? r]} for its height.`, { now: [i] })
          for (const side of [0, 1]) if (kids[i][side] !== null) {
            found[side] = yield* height(kids[i][side])
            if (found[side] < 0) {
              report[i] = -1
              yield draw(side === 0 ? 'stop' : 'apart', `${cells[i]} hears -1 from ${cells[kids[i][side]]}. It passes this on${side === 0 && r !== null ? ` and does not ask ${cells[r]} any more` : ''}.`)
              return -1
            }
          }
          const [left, right] = found, ok = Math.abs(left - right) <= 1
          report[i] = ok ? Math.max(left, right) + 1 : -1
          yield draw(ok ? 'up' : 'apart', `${cells[i]} hears ${left} from the left and ${right} from the right. ${ok ? `In balance, so it reports its height ${report[i]}.` : 'The difference is too large, so it reports -1.'}`, {}, { left, right })
          return report[i]
        }
        if (!cells.length) { yield draw(['empty', 'end'], 'An empty tree has the height 0. That is no fault, so the answer is true.'); return true }
        const high = yield* height(0)
        yield draw('end', high < 0 ? 'The root reports -1, so there is a fault somewhere. The answer is false.' : `The root reports ${high}, a real height. The answer is true.`)
        return high >= 0
      },
      code: {
        python: `
def is_balanced(root):
    def height(node):
        if not node:                            #@ empty
            return 0                            #@ empty
        left = height(node.left)                #@ down
        if left < 0:                            #@ stop
            return -1                           #@ stop
        right = height(node.right)              #@ down
        if right < 0 or abs(left - right) > 1:  #@ apart
            return -1                           #@ apart
        return max(left, right) + 1             #@ up

    return height(root) >= 0                    #@ end
`,
        js: `
function isBalanced(root) {
  function height(node) {
    if (!node) return 0;                                     //@ empty
    const left = height(node.left);                          //@ down
    if (left < 0) return -1;                                 //@ stop
    const right = height(node.right);                        //@ down
    if (right < 0 || Math.abs(left - right) > 1) return -1;  //@ apart
    return Math.max(left, right) + 1;                        //@ up
  }

  return height(root) >= 0;                                  //@ end
}
`,
        java: `
class Solution {
  static boolean isBalanced(TreeNode root) {
    return height(root) >= 0;                                //@ end
  }

  static int height(TreeNode node) {
    if (node == null) return 0;                              //@ empty
    int left = height(node.left);                            //@ down
    if (left < 0) return -1;                                 //@ stop
    int right = height(node.right);                          //@ down
    if (right < 0 || Math.abs(left - right) > 1) return -1;  //@ apart
    return Math.max(left, right) + 1;                        //@ up
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
using namespace std;

int height(TreeNode* node) {
  if (!node) return 0;                                //@ empty
  int left = height(node->left);                      //@ down
  if (left < 0) return -1;                            //@ stop
  int right = height(node->right);                    //@ down
  if (right < 0 || abs(left - right) > 1) return -1;  //@ apart
  return max(left, right) + 1;                        //@ up
}

bool isBalanced(TreeNode* root) {
  return height(root) >= 0;                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares the two sides of the root only',
      js: `
function isBalanced(root) {
  const height = (node) => (node ? Math.max(height(node.left), height(node.right)) + 1 : 0);
  return !root || Math.abs(height(root.left) - height(root.right)) <= 1;
}
`,
    },
    {
      name: 'Compares the nearest and the farthest leaf',
      js: `
function isBalanced(root) {
  const depths = [];
  const walk = (node, depth) => {
    if (!node) return;
    if (!node.left && !node.right) depths.push(depth);
    walk(node.left, depth + 1);
    walk(node.right, depth + 1);
  };
  walk(root, 1);
  if (!depths.length) return true;
  return depths.reduce((a, b) => Math.max(a, b)) - depths.reduce((a, b) => Math.min(a, b)) <= 1;
}
`,
    },
    {
      name: 'Compares the numbers of nodes',
      js: `
function isBalanced(root) {
  const size = (node) => (node ? size(node.left) + size(node.right) + 1 : 0);
  if (!root) return true;
  return Math.abs(size(root.left) - size(root.right)) <= 1 && isBalanced(root.left) && isBalanced(root.right);
}
`,
    },
    {
      name: 'Goes on counting with the -1',
      js: `
function isBalanced(root) {
  const height = (node) => {
    if (!node) return 0;
    const left = height(node.left), right = height(node.right);
    if (Math.abs(left - right) > 1) return -1;
    return Math.max(left, right) + 1;
  };
  return height(root) !== -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the root only', text: 'Two equally high sides can be crooked in themselves, one leaning to the left and one to the right. Each node has to pass the check.', wrong: 'Compares the two sides of the root only', shows: { root: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] } },
    { title: 'Comparing leaves', text: 'A tree that is a single line has only one leaf, so nothing differs, and yet it is as crooked as can be. The rule is about the heights of two sides, not about leaves.', wrong: 'Compares the nearest and the farthest leaf', shows: { root: [1, 2, null, 3] } },
    { title: 'Counting nodes in place of levels', text: 'Here the left side has 3 nodes and the right side 1, but the heights are 2 and 1. That is in balance.', wrong: 'Compares the numbers of nodes', shows: { root: [1, 2, 3, 4, 5] } },
    { title: 'Treating the signal as a height', text: 'A -1 beside an empty side with 0 looks like a difference of 1. The next node up then reports 1, and the fault is forgotten. Test for the -1 before you compare.', wrong: 'Goes on counting with the -1', shows: { root: [1, 2, null, 3, null, 4] } },
  ],
  questions: [
    { q: 'What is a balanced tree good for?', a: 'In a search tree every search goes down one branch. If the tree is balanced, 100,000 nodes have 23 levels at most, and a search is over after 23 comparisons. In a crooked tree it can take thousands.' },
    { q: 'Is a balanced tree the same as a full or a complete one?', a: 'No, the rule here is weaker. In a complete tree all levels are full except the last one. A balanced tree may have gaps on several levels, as long as no node has sides that differ by more than 1.' },
    { q: 'How does a tree become balanced again?', a: 'With rotations: a child takes the place of its parent, and the parent moves down on the other side. AVL trees and red-black trees do this after inserting and deleting.' },
    { q: 'What happens if I measure first and check the sides afterwards?', a: 'The answers stay right, but it can get slow. Take a line to the left where at each node another line of the same height hangs on the right. The top looks fine, so everything is measured over and over: with 97,020 nodes that is 14 million looks.' },
  ],
  related: ['depth-of-a-binary-tree', 'longest-way-between-two-nodes', 'level-order-of-a-tree'],
}
