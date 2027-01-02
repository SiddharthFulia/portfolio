// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// A line to the left of up to 480 nodes, and at its end the rest in full levels.
function deep(n) {
  const long = n <= 500 ? n : 480, cells = [0]
  for (let i = 1; i < long; i++) cells.push(i % 100, null)
  if (n === long) cells.pop()
  for (let i = long; i < n; i++) cells.push(i % 100)
  return cells
}
const levels = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// The longest line of nodes from i downwards.
function line(kids, i) {
  if (i === null) return []
  const [l, r] = kids[i].map((k) => line(kids, k))
  return [i, ...(r.length > l.length ? r : l)]
}
const steps = (n) => `${n} ${n === 1 ? 'step' : 'steps'}`

export default {
  rank: 62,
  title: 'Longest way between two nodes of a tree',
  known: ['diameter of a tree'],
  also: ['diameter of binary tree', 'longest path in a binary tree', 'width of a tree'],
  level: 'medium',
  sections: ['tree-techniques'],
  tags: ['tree', 'recursion', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'How many steps apart are the two nodes of a binary tree that lie farthest from each other?',

  task: [
    'In a tree you can walk from any node to any other: up for a while, then down again. One step leads from a node to its parent or to one of its children, and no node is visited twice.',
    'You get the `root` of a binary tree. Find the two nodes with the longest way between them and return its number of steps. A tree with fewer than two nodes gives 0. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'longestWay',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 250000, most: 11 } },
    gives: 'int',
  },
  examples: [
    { in: { root: [7, 4, 9, 2, 6, null, null, 1, null, null, 8, 3, null, null, 5] }, out: 6, why: 'From 3 up over 1 and 2 to the 4, and down over 6 and 8 to the 5. The root is not on this way.' },
    { in: { root: [1, 2, 3, 4] }, out: 3, why: 'From 4 over 2 and 1 to the 3. These are four nodes, but three steps.' },
    { in: { root: [5] }, out: 0, why: 'There is no second node to go to.' },
  ],
  limits: [
    { is: '0 to 250,000 nodes', so: 'There are about 31 billion pairs of nodes, and the way between each two would have to be walked.' },
    { is: 'At most 500 levels', so: 'Measuring from every node anew can cost 500 looks at the same node. A recursion of this depth works in every language here.', met: ({ root }) => levels(root) === 500 },
  ],
  hints: [
    'Every way goes up first and then down. So it has one highest node, where it turns. Can you find the best way for one given turning point?',
    'From the turning point the way goes down on both sides. How far does it get on each of them at most?',
    'The heights that you need at a node are almost the same ones that its parent needs. Who could hand them on?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}, notes) => ({ say, tree: { cells, tone, notes } })
      yield draw('A tree with nine nodes. Which two of them are farthest apart?', {})
      yield draw('From 5 to 9 the way goes over the root: 5, 8, 6, 4, 7, 9. That makes 5 steps.', { pair: [14, 10, 4, 1, 0, 2] })
      yield draw('From 5 to 3 it is farther, although this way turns at the 4 and leaves out the root.', { good: [14, 10, 4, 1, 3, 7, 11] })
      yield draw('Count the steps and not the nodes: 7 nodes with 6 steps between them. Return 6.', { good: [14, 10, 4, 1, 3, 7, 11] })
    },
  },
  hidden: [
    { name: 'Empty tree', in: { root: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Root with one child', in: { root: [1, null, 2] }, breaks: 'Code that counts the nodes on the way.', catches: ['Counts the nodes on the way'] },
    { name: 'One branch', in: { root: [1, 2, null, 3, null, 4, null, 5] }, breaks: 'Code that counts the nodes on the way.', catches: ['Counts the nodes on the way'] },
    { name: 'Through the root', in: { root: [1, 2, 3, 4, null, null, 5, 6, null, null, 7] }, breaks: 'Code that counts the nodes on the way.', catches: ['Counts the nodes on the way'] },
    { name: 'Two long arms below the right child', in: { root: [1, null, 2, 3, 4, 5, null, null, 6, 7, null, null, 8] }, breaks: 'Code that looks only at ways through the root.', catches: ['Looks only at ways through the root', 'Counts the nodes on the way', 'Hands both sides up as one height'] },
    { name: 'Several longest ways', in: { root: [1, 2, 3, 4, 5, 6, 7] }, breaks: 'Code that hands both sides up as one height.', catches: ['Counts the nodes on the way', 'Hands both sides up as one height'] },
    { name: '500 levels', in: { root: deep(500) }, breaks: 'Code that counts the nodes on the way.', catches: ['Counts the nodes on the way'] },
    { name: 'Smallest and largest number', in: { root: [-1000, 1000, 7] }, breaks: 'Code that adds up the numbers on the way instead of counting the steps.', catches: ['Counts the nodes on the way'] },
    { name: 'The bend lies below the left child', in: { root: [5, 9, null, 2, 6, 4, null, null, 1] }, breaks: 'Code that looks only at ways through the root, or that hands both sides up as one height.', catches: ['Looks only at ways through the root', 'Counts the nodes on the way', 'Hands both sides up as one height'] },
    { name: 'Random, size 250,000', size: 250000, make: 'random', breaks: 'Code that hands both sides up as one height, or that counts the nodes on the way.', catches: ['Counts the nodes on the way', 'Hands both sides up as one height'], near: ['every-turn: js'] },
    { name: 'Hardest, size 250,000', size: 250000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every node as the turning point” runs out of time here in Python and JavaScript.', catches: ['every-turn: python, js', 'Counts the nodes on the way', 'Hands both sides up as one height'], near: ['every-turn: java, cpp'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, 99) }),
  worst: (n) => ({ root: deep(n) }),

  approaches: [
    {
      id: 'every-turn',
      name: 'Try every node as the turning point',
      time: 'O(n · h)', space: 'O(n)',
      cost: 'For each node everything below it is measured. So a node is looked at once for each node above it, up to h times, the height of the tree.',
      idea: [
        'A way climbs to a highest node and goes down on the other side. Take each node in turn as this highest one.',
        'The longest way that turns there goes as deep as it can on the left and as deep as it can on the right. So measure the heights of both sides and add them.',
      ],
      right: 'Every way has exactly one highest node, so it is counted when that node has its turn. Below it the two halves do not disturb each other: they run in different parts of the tree, and each may be as long as its side is high. A side with a height of 3 levels is 3 steps deep, seen from the turning point.',
      use: 'To understand the task, and for flat trees, where h is small. The second way needs the same idea and hardly more code.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), waiting = cells.length ? [0] : []
        let best = 0, where = null
        yield { at: 'begin', say: cells.length ? `No way is known yet, so the best is 0. Begin with the root ${cells[0]}.` : 'There is no node, so there is no way. The best stays 0.', vars: { best }, tree: { cells, tone: { now: waiting } } }
        while (waiting.length) {
          const i = waiting.shift(), arms = kids[i].map((k) => line(kids, k)), [left, right] = arms.map((a) => a.length), sum = left + right
          const better = sum > best
          if (better) { best = sum; where = [i, ...arms.flat()] }
          waiting.push(...kids[i].filter((k) => k !== null))
          yield { at: sum ? ['measure', 'best', 'next', 'child'] : ['measure', 'best', 'next'], say: sum ? `Turn at ${cells[i]}: ${left} down on the left, ${right} on the right, together ${steps(sum)}. ${better ? 'That is the best so far.' : `Not better than ${best}.`}` : `${cells[i]} is a leaf. A way that turns here has no steps.`, vars: { left, right, best }, tree: { cells, tone: { now: [i], [better ? 'good' : 'pair']: arms.flat() } } }
        }
        yield { at: 'end', say: `Every node was the turning point once. The longest way has ${steps(best)}.`, vars: { best }, tree: { cells, tone: { good: where ?? [] } } }
        return best
      },
      code: {
        python: `
from collections import deque

def height(node):
    if not node:
        return 0
    return max(height(node.left), height(node.right)) + 1

def longest_way(root):
    best = 0                                                 #@ begin
    waiting = deque([root] if root else [])                  #@ begin
    while waiting:
        node = waiting.popleft()
        left, right = height(node.left), height(node.right)  #@ measure
        best = max(best, left + right)                       #@ best
        for child in (node.left, node.right):                #@ next
            if child:                                        #@ next
                waiting.append(child)                        #@ child
    return best                                              #@ end
`,
        js: `
function height(node) {
  if (!node) return 0;
  return Math.max(height(node.left), height(node.right)) + 1;
}

function longestWay(root) {
  let best = 0;                                                  //@ begin
  const waiting = root ? [root] : [];                            //@ begin
  for (let i = 0; i < waiting.length; i++) {
    const node = waiting[i];
    const left = height(node.left), right = height(node.right);  //@ measure
    best = Math.max(best, left + right);                         //@ best
    if (node.left) waiting.push(node.left);                      //@ next child
    if (node.right) waiting.push(node.right);                    //@ next child
  }
  return best;                                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int height(TreeNode node) {
    if (node == null) return 0;
    return Math.max(height(node.left), height(node.right)) + 1;
  }

  static int longestWay(TreeNode root) {
    int best = 0;                                                //@ begin
    Queue<TreeNode> waiting = new ArrayDeque<>();                //@ begin
    if (root != null) waiting.add(root);                         //@ begin
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.remove();
      int left = height(node.left), right = height(node.right);  //@ measure
      best = Math.max(best, left + right);                       //@ best
      if (node.left != null) waiting.add(node.left);             //@ next child
      if (node.right != null) waiting.add(node.right);           //@ next child
    }
    return best;                                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
using namespace std;

int height(TreeNode* node) {
  if (!node) return 0;
  return max(height(node->left), height(node->right)) + 1;
}

int longestWay(TreeNode* root) {
  int best = 0;                                                  //@ begin
  queue<TreeNode*> waiting;                                      //@ begin
  if (root) waiting.push(root);                                  //@ begin
  while (!waiting.empty()) {
    TreeNode* node = waiting.front();
    waiting.pop();
    int left = height(node->left), right = height(node->right);  //@ measure
    best = max(best, left + right);                              //@ best
    if (node->left) waiting.push(node->left);                    //@ next child
    if (node->right) waiting.push(node->right);                  //@ next child
  }
  return best;                                                   //@ end
}
`,
      },
    },
    {
      id: 'heights-on-the-way',
      name: 'Note the best way while measuring the height',
      time: 'O(n)', space: 'O(h)',
      cost: 'One walk. Every node gets two heights from below, adds them, and hands one number up.',
      idea: [
        'To measure the height of the root, a recursion has to visit every node anyway, and at each one it knows the heights of both sides for a moment. That is all the first way was looking for.',
        'So add the two there and remember the largest sum. Upwards goes only the height: the longer side plus one.',
      ],
      right: 'Two different numbers are at work. The sum of both sides is a finished way that turns here, it is compared and then done with. The height is a way that can still be continued by the parent, so it may use only one side. As each node adds its two sides once, all turning points are covered.',
      use: 'The usual answer. The pattern of returning one thing and noting another comes back in many tasks on trees.',
      views: { tree: { type: 'tree', label: 'tree, below each node its height' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), high = {}
        let best = 0, where = []
        const draw = (at, say, now, vars = {}) => ({ at, say, vars: { ...vars, best }, tree: { cells, notes: high, tone: { kept: Object.keys(high).map(Number).filter((k) => !where.includes(k)), good: where, now: now === undefined ? [] : [now] } } })
        yield draw('begin', cells.length ? `The best is 0 at the start. Then ask the root ${cells[0]} for its height.` : 'The tree is empty. The best is 0, and nothing is measured.')
        function* walk(i) {
          const [l, r] = kids[i]
          if (l !== null || r !== null) yield draw('down', `${cells[i]} needs the heights of its sides first. Go down to ${[l, r].filter((k) => k !== null).map((k) => cells[k]).join(' and ')}.`, i)
          for (const k of [l, r]) if (k !== null) yield* walk(k)
          const left = high[l] ?? 0, right = high[r] ?? 0, better = left + right > best
          if (better) { best = left + right; where = [i, ...line(kids, l), ...line(kids, r)] }
          high[i] = Math.max(left, right) + 1
          yield draw(l === null && r === null ? ['empty', 'best', 'up'] : ['best', 'up'], l === null && r === null ? `${cells[i]} is a leaf: no way turns here. It reports the height 1.` : `At ${cells[i]} it is ${left} + ${right} = ${left + right}${better ? ', the best so far' : `, not better than ${best}`}. It reports the longer side plus one: ${high[i]}.`, i, { left, right })
        }
        if (cells.length) yield* walk(0)
        yield draw('end', `The height of the root is not asked for. The best way that was noted has ${steps(best)}.`)
        return best
      },
      code: {
        python: `
def longest_way(root):
    best = 0                            #@ begin

    def height(node):
        nonlocal best
        if not node:                    #@ empty
            return 0                    #@ empty
        left = height(node.left)        #@ down
        right = height(node.right)      #@ down
        best = max(best, left + right)  #@ best
        return max(left, right) + 1     #@ up

    height(root)
    return best                         #@ end
`,
        js: `
function longestWay(root) {
  let best = 0;                           //@ begin

  function height(node) {
    if (!node) return 0;                  //@ empty
    const left = height(node.left);       //@ down
    const right = height(node.right);     //@ down
    best = Math.max(best, left + right);  //@ best
    return Math.max(left, right) + 1;     //@ up
  }

  height(root);
  return best;                            //@ end
}
`,
        java: `
class Solution {
  static int best;

  static int longestWay(TreeNode root) {
    best = 0;                             //@ begin
    height(root);
    return best;                          //@ end
  }

  static int height(TreeNode node) {
    if (node == null) return 0;           //@ empty
    int left = height(node.left);         //@ down
    int right = height(node.right);       //@ down
    best = Math.max(best, left + right);  //@ best
    return Math.max(left, right) + 1;     //@ up
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int height(TreeNode* node, int& best) {
  if (!node) return 0;                    //@ empty
  int left = height(node->left, best);    //@ down
  int right = height(node->right, best);  //@ down
  best = max(best, left + right);         //@ best
  return max(left, right) + 1;            //@ up
}

int longestWay(TreeNode* root) {
  int best = 0;                           //@ begin
  height(root, best);
  return best;                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at ways through the root',
      js: `
function longestWay(root) {
  const height = (node) => (node ? Math.max(height(node.left), height(node.right)) + 1 : 0);
  return root ? height(root.left) + height(root.right) : 0;
}
`,
    },
    {
      name: 'Counts the nodes on the way',
      js: `
function longestWay(root) {
  let best = 0;
  const height = (node) => {
    if (!node) return 0;
    const left = height(node.left), right = height(node.right);
    best = Math.max(best, left + right + 1);
    return Math.max(left, right) + 1;
  };
  height(root);
  return best;
}
`,
    },
    {
      name: 'Hands both sides up as one height',
      js: `
function longestWay(root) {
  let best = 0;
  const height = (node) => {
    if (!node) return 0;
    const left = height(node.left), right = height(node.right);
    best = Math.max(best, left + right);
    return left + right + 1;
  };
  height(root);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Assuming that the way goes through the root', text: 'If one side of the root is large and forks early, the longest way lies completely inside it. Every node has to be tried as the turning point.', wrong: 'Looks only at ways through the root', shows: { root: [1, 2, null, 3, 4, 5, null, null, 6] } },
    { title: 'Counting nodes', text: 'A way over 4 nodes has 3 steps. If your answer is always one too large, this is the reason. Read the task: some versions do ask for the nodes.', wrong: 'Counts the nodes on the way', shows: { root: [1, 2] } },
    { title: 'Handing the sum upwards', text: 'A way that uses both sides of a node cannot go on to the parent, or it would come through the node twice. Upwards goes only the longer side.', wrong: 'Hands both sides up as one height', shows: { root: [1, 2, null, 3, 4] } },
  ],
  questions: [
    { q: 'Does the longest way always go through the root?', a: 'No. It does so only if the heights of the two sides of the root add up to at least as much as at every other node. In the first sample both ends lie below the left child, and the root has nothing to do with it.' },
    { q: 'How do I get the way itself and not only its length?', a: 'Remember the node at which the best sum was found. From there go down on both sides, each time to the higher child. For that the heights have to be stored.' },
    { q: 'What if a node can have more than two children?', a: 'Then the two highest of all children count. Go through them once, keep the largest and the second largest height, and add these two.' },
    { q: 'Is there a way without heights?', a: 'Yes, for any tree: from some node look for the one farthest away. From that one look again for the farthest. The distance of the second search is the answer. You need to be able to go up as well.' },
    { q: 'What if the steps have different lengths?', a: 'Nothing changes in the plan as long as no length is negative: add the length of the step in place of 1 when a height goes up to the parent.' },
  ],
  related: ['depth-of-a-binary-tree', 'best-path-in-a-tree', 'lowest-common-ancestor'],
}
