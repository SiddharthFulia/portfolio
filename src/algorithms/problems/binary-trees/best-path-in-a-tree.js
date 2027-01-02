// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// A line to the left of up to 480 nodes, and at its end the rest in full levels. Losses in between.
function deep(n) {
  const long = n <= 500 ? n : 480, value = (i) => (i % 5 === 3 ? -(i % 40) : (i * 7) % 100), cells = [value(0)]
  for (let i = 1; i < long; i++) cells.push(value(i), null)
  if (n === long) cells.pop()
  for (let i = long; i < n; i++) cells.push(value(i))
  return cells
}
const levels = (cells) => { const kids = kidsOf(cells); let level = [0], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
// The best line of nodes from i downwards, empty if every one of them makes a loss.
function arm(cells, kids, i) {
  if (i === null) return { sum: 0, nodes: [] }
  const [l, r] = kids[i].map((k) => arm(cells, kids, k)), more = r.sum > l.sum ? r : l, sum = cells[i] + more.sum
  return sum > 0 ? { sum, nodes: [i, ...more.nodes] } : { sum: 0, nodes: [] }
}

export default {
  rank: 115,
  title: 'Best path in a tree',
  known: ['dynamic programming on a tree'],
  also: ['binary tree maximum path sum', 'maximum path sum', 'path with the largest sum'],
  level: 'hard',
  sections: ['tree-techniques'],
  tags: ['tree', 'dynamic programming', 'recursion', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Find the path in a binary tree whose values add up to the largest sum, with gains and losses on the way.',

  task: [
    'A treasure hunt runs through a park whose places are connected like a binary tree. Each place has a value: you win that many points there, or lose them if it is negative.',
    'You may begin at any place and stop at any place, and you walk along the connections, up or down, without coming to a place twice. Return the largest number of points that a path can bring. It has at least one place, so you cannot stay away. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'bestPath',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 1, upTo: 20000, most: 11 } },
    gives: 'int',
  },
  examples: [
    { in: { root: [-8, 5, 6, 3, -4, null, null, -2, -6, 9] }, out: 13, why: 'The path 3, 5, -4, 9. It accepts the loss of 4 because the 9 behind it is worth more, and it stays away from the root.' },
    { in: { root: [-3, -7, -2] }, out: -2, why: 'Every place costs points. The path has to have one place, so take the cheapest.' },
    { in: { root: [1, 4, null, 7, 6] }, out: 17, why: 'The path 7, 4, 6. The 1 cannot be added: a path that comes from the 7 and goes on to the 1 has to leave out the 6.' },
  ],
  limits: [
    { is: '1 to 20,000 places', so: 'Two ends can be chosen in about 200 million ways, and each of these paths would have to be added up.' },
    { is: 'Values from -1,000 to 1,000', so: 'With 500 levels a path has fewer than 1,000 places, so its sum stays below 1 million. All values may be negative.' },
    { is: 'At most 500 levels', so: 'There is room for one open call per level, also in Python.', met: ({ root }) => levels(root) === 500 },
  ],
  hints: [
    'Each path has one highest place. From there it goes down on the left, on the right, on both sides or not at all.',
    'What is the most that a walk straight down from a given child can bring? And what do you do if that is less than nothing?',
    'A place can answer two questions: what is the best path that turns here, and what can I offer to a path that comes from above? The answers are not the same.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'places and points' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}) => ({ say, tree: { cells, tone } })
      yield draw('Eight places. The numbers are the points you win or lose there.')
      yield draw('One possible path: 3, 5, -8, 6. It is connected and brings 3 + 5 - 8 + 6 = 6 points.', { pair: [3, 1, 0, 2] })
      yield draw('3, 5, -4 and -8 together are no path. From the 5 it goes on in two directions at most.', { bad: [3, 1, 4, 0] })
      yield draw('The best one is 3, 5, -4, 9 with 3 + 5 - 4 + 9 = 13. The loss of 4 is the price for the 9.', { good: [3, 1, 4, 9] })
      yield draw('Only the sum is asked for, not the path. Return 13.', { good: [3, 1, 4, 9] })
    },
  },
  hidden: [
    { name: 'A single loss', in: { root: [-5] }, breaks: 'Code that lets the best path begin with 0 points.', catches: ['Lets the best path begin with 0 points'] },
    { name: 'Only losses', in: { root: [-9, -4, -6, -8, -3] }, breaks: 'Code that looks only at paths through the root, or that lets the best path begin with 0 points.', catches: ['Lets the best path begin with 0 points', 'Looks only at paths through the root'] },
    { name: 'All zeros', in: { root: [0, 0, 0] }, breaks: 'Code that uses 0 as a sign for “nothing found yet”.' },
    { name: 'A fork below a gain', in: { root: [2, 3, null, 4, 5] }, breaks: 'Code that hands both arms up to the parent.', catches: ['Hands both arms up to the parent', 'Looks only at paths through the root'] },
    { name: 'Through the root', in: { root: [2, 3, 4, 5, -1, -1, 6] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'One place is better than any longer path', in: { root: [-5, 20, -1, -3, -8, 4, 2] }, breaks: 'Code that keeps an arm that makes a loss.', catches: ['Keeps an arm that makes a loss', 'Looks only at paths through the root'] },
    { name: 'A gain behind two losses', in: { root: [10, -2, null, -3, null, 8] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'A gain that is not worth the way', in: { root: [10, -6, null, -3, null, 8] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Smallest and largest value', in: { root: [-1000, 1000, 1000] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: '500 levels', in: { root: deep(500) }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that hands both arms up to the parent.', catches: ['Hands both arms up to the parent'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that hands both arms up to the parent.', catches: ['Hands both arms up to the parent'], near: ['every-top: js'] },
  ],
  random: (r, n = r.int(1, 11)) => ({ root: n > 11 ? r.tree(n, -1000, 1000) : r.tree(n, r.pick([-20, -20, -9, -30]), r.pick([20, 9, 20, -1])) }),
  worst: (n) => ({ root: deep(n) }),

  approaches: [
    {
      id: 'every-top',
      name: 'Take every place as the highest point',
      time: 'O(n · h)', space: 'O(n)',
      cost: 'The arms below each place are worked out anew. So a place is visited once for every place above it, up to h times, the number of levels.',
      idea: [
        'Fix the highest place of the path. From there the path can hang down on the left and on the right. Call such a piece an arm.',
        'The best arm from a child is the value of the child plus the better arm below it. If that comes out negative, take no arm at all and count 0.',
        'So for each highest place: its value, plus the best arm on the left, plus the best arm on the right. The largest of these sums wins.',
      ],
      right: 'No path is left out, because each has a highest place, and there its two halves are arms. For a fixed top the arms can be chosen separately, since they lie in different parts of the tree. The top itself always counts, even if it is a loss, so the path is never empty.',
      use: 'As the step in between that explains the fast way. With few levels it is quick enough as well.',
      views: { tree: { type: 'tree', label: 'places and points' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), tops = [0]
        let best = cells[0], path = [0]
        yield { at: 'begin', say: `A path needs one place at least. So begin with the root alone: ${cells[0]}.`, vars: { best }, tree: { cells, tone: { now: [0] } } }
        while (tops.length) {
          const i = tops.shift(), [left, right] = kids[i].map((k) => arm(cells, kids, k)), sum = cells[i] + left.sum + right.sum, better = sum > best
          if (better) { best = sum; path = [i, ...left.nodes, ...right.nodes] }
          tops.push(...kids[i].filter((k) => k !== null))
          const arms = [...left.nodes, ...right.nodes], lost = kids[i].filter((k, side) => k !== null && ![left, right][side].nodes.length)
          yield { at: kids[i].every((k) => k === null) ? ['arms', 'best', 'next'] : ['arms', 'best', 'next', 'child'], say: kids[i].every((k) => k === null) ? `Top ${cells[i]}: a leaf has no arms. Alone it brings ${sum}${better ? ', the best so far' : `, not better than ${best}`}.` : `Top ${cells[i]}: the left arm brings ${left.sum}, the right one ${right.sum}${lost.length ? `, because going to ${lost.map((k) => cells[k]).join(' or ')} would be a loss` : ''}. Together ${sum}${better ? ', the best so far' : `, not better than ${best}`}.`, vars: { left: left.sum, right: right.sum, best }, tree: { cells, tone: { now: [i], [better ? 'good' : 'pair']: arms, gone: lost } } }
        }
        yield { at: 'end', say: `Every place was the top once. The best path brings ${best}.`, vars: { best }, tree: { cells, tone: { good: path } } }
        return best
      },
      code: {
        python: `
from collections import deque

def arm(node):
    if not node:
        return 0
    return max(0, node.value + max(arm(node.left), arm(node.right)))

def best_path(root):
    best = root.value                                #@ begin
    tops = deque([root])                             #@ begin
    while tops:
        top = tops.popleft()
        left, right = arm(top.left), arm(top.right)  #@ arms
        best = max(best, top.value + left + right)   #@ best
        for child in (top.left, top.right):          #@ next
            if child:                                #@ next
                tops.append(child)                   #@ child
    return best                                      #@ end
`,
        js: `
function arm(node) {
  if (!node) return 0;
  return Math.max(0, node.value + Math.max(arm(node.left), arm(node.right)));
}

function bestPath(root) {
  let best = root.value;                                 //@ begin
  const tops = [root];                                   //@ begin
  for (let i = 0; i < tops.length; i++) {
    const top = tops[i];
    const left = arm(top.left), right = arm(top.right);  //@ arms
    best = Math.max(best, top.value + left + right);     //@ best
    if (top.left) tops.push(top.left);                   //@ next child
    if (top.right) tops.push(top.right);                 //@ next child
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int arm(TreeNode node) {
    if (node == null) return 0;
    return Math.max(0, node.value + Math.max(arm(node.left), arm(node.right)));
  }

  static int bestPath(TreeNode root) {
    int best = root.value;                               //@ begin
    Queue<TreeNode> tops = new ArrayDeque<>();           //@ begin
    tops.add(root);                                      //@ begin
    while (!tops.isEmpty()) {
      TreeNode top = tops.remove();
      int left = arm(top.left), right = arm(top.right);  //@ arms
      best = Math.max(best, top.value + left + right);   //@ best
      if (top.left != null) tops.add(top.left);          //@ next child
      if (top.right != null) tops.add(top.right);        //@ next child
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
using namespace std;

int arm(TreeNode* node) {
  if (!node) return 0;
  return max(0, node->value + max(arm(node->left), arm(node->right)));
}

int bestPath(TreeNode* root) {
  int best = root->value;                                //@ begin
  queue<TreeNode*> tops;                                 //@ begin
  tops.push(root);                                       //@ begin
  while (!tops.empty()) {
    TreeNode* top = tops.front();
    tops.pop();
    int left = arm(top->left), right = arm(top->right);  //@ arms
    best = max(best, top->value + left + right);         //@ best
    if (top->left) tops.push(top->left);                 //@ next child
    if (top->right) tops.push(top->right);               //@ next child
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'arms-from-below',
      name: 'Hand up the best arm, note the best path',
      time: 'O(n)', space: 'O(h)',
      cost: 'One walk with a few additions and comparisons at each place. The open calls reach as deep as the tree.',
      idea: [
        'Work from the leaves upwards. When a place has its turn, its children have already said what their best arms bring. An offer below 0 is replaced by 0: nobody has to go there.',
        'With these two numbers the place does two things. It adds both to its own value: that is the best path with its top here, and the largest such sum is noted.',
        'To its parent it hands up its value plus only the better of the two. A path that comes from above can go down on one side, not on both.',
      ],
      right: 'The number handed up is the best walk straight down from this place: it must begin here, and then the better offer follows, or nothing. By going from the leaves upwards, every offer is final when it is used. The noted sum looks at each place as the top exactly once, and every path has one top.',
      use: 'For paths in trees of all kinds: the longest, the heaviest, the one with the most equal values. Only what is added and what is dropped changes.',
      views: { tree: { type: 'tree', label: 'points, below each place its arm' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), gain = {}, chain = {}
        let best = cells[0], path = [0], known = false
        const draw = (at, say, now, vars = {}, gone = []) => ({ at, say, vars: { ...vars, best }, tree: { cells, notes: { ...gain }, tone: { good: known ? path : [], kept: Object.keys(gain).map(Number).filter((k) => !(known && path.includes(k)) && !gone.includes(k)), gone, now: now === undefined ? [] : [now] } } })
        yield draw('begin', `Any single place is a path. So the best is at least the root alone: ${cells[0]}.`, 0)
        function* walk(i) {
          const [l, r] = kids[i]
          if (l !== null || r !== null) yield draw('down', `${cells[i]} first hears what ${[l, r].filter((k) => k !== null).map((k) => cells[k]).join(' and ')} can offer.`, i)
          for (const k of [l, r]) if (k !== null) yield* walk(k)
          const left = Math.max(0, gain[l] ?? 0), right = Math.max(0, gain[r] ?? 0), sum = cells[i] + left + right
          const lost = [l, r].filter((k) => k !== null && gain[k] < 0)
          if (lost.length) yield draw('drop', `${lost.map((k) => gain[k]).join(' and ')} would be a loss. ${cells[i]} does not go there and counts 0 for it.`, i, { left, right }, lost)
          const better = sum > best
          chain[i] = [i, ...(left || right ? chain[right > left ? r : l] : [])]
          if (better) { best = sum; path = [i, ...(left ? chain[l] : []), ...(right ? chain[r] : [])]; known = true }
          gain[i] = cells[i] + Math.max(left, right)
          const leaf = l === null && r === null
          yield draw(leaf ? ['empty', 'best', 'up'] : ['best', 'up'], leaf ? `${cells[i]} is a leaf. Alone it brings ${sum}${better ? ', the best so far' : ''}. It offers ${gain[i]} to the place above.` : `With its top at ${cells[i]} a path brings ${sum}${better ? ', the best so far' : `, not more than ${best}`}. Upwards it offers one side only: ${gain[i]}.`, i, { left, right }, lost)
          return gain[i]
        }
        yield* walk(0)
        known = true
        yield draw('end', `What the root offers goes to nobody. The best path that was noted brings ${best}.`)
        return best
      },
      code: {
        python: `
def best_path(root):
    best = root.value                                #@ begin

    def arm(node):
        nonlocal best
        if not node:                                 #@ empty
            return 0                                 #@ empty
        left = max(0, arm(node.left))                #@ down drop
        right = max(0, arm(node.right))              #@ down drop
        best = max(best, node.value + left + right)  #@ best
        return node.value + max(left, right)         #@ up

    arm(root)
    return best                                      #@ end
`,
        js: `
function bestPath(root) {
  let best = root.value;                               //@ begin

  function arm(node) {
    if (!node) return 0;                               //@ empty
    const left = Math.max(0, arm(node.left));          //@ down drop
    const right = Math.max(0, arm(node.right));        //@ down drop
    best = Math.max(best, node.value + left + right);  //@ best
    return node.value + Math.max(left, right);         //@ up
  }

  arm(root);
  return best;                                         //@ end
}
`,
        java: `
class Solution {
  static int best;

  static int bestPath(TreeNode root) {
    best = root.value;                                 //@ begin
    arm(root);
    return best;                                       //@ end
  }

  static int arm(TreeNode node) {
    if (node == null) return 0;                        //@ empty
    int left = Math.max(0, arm(node.left));            //@ down drop
    int right = Math.max(0, arm(node.right));          //@ down drop
    best = Math.max(best, node.value + left + right);  //@ best
    return node.value + Math.max(left, right);         //@ up
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int arm(TreeNode* node, int& best) {
  if (!node) return 0;                           //@ empty
  int left = max(0, arm(node->left, best));      //@ down drop
  int right = max(0, arm(node->right, best));    //@ down drop
  best = max(best, node->value + left + right);  //@ best
  return node->value + max(left, right);         //@ up
}

int bestPath(TreeNode* root) {
  int best = root->value;                        //@ begin
  arm(root, best);
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps an arm that makes a loss',
      js: `
function bestPath(root) {
  let best = root.value;
  const arm = (node) => {
    if (!node) return 0;
    const left = arm(node.left), right = arm(node.right);
    best = Math.max(best, node.value + left + right);
    return node.value + Math.max(left, right);
  };
  arm(root);
  return best;
}
`,
    },
    {
      name: 'Lets the best path begin with 0 points',
      js: `
function bestPath(root) {
  let best = 0;
  const arm = (node) => {
    if (!node) return 0;
    const left = Math.max(0, arm(node.left)), right = Math.max(0, arm(node.right));
    best = Math.max(best, node.value + left + right);
    return node.value + Math.max(left, right);
  };
  arm(root);
  return best;
}
`,
    },
    {
      name: 'Hands both arms up to the parent',
      js: `
function bestPath(root) {
  let best = root.value;
  const arm = (node) => {
    if (!node) return 0;
    const both = node.value + Math.max(0, arm(node.left)) + Math.max(0, arm(node.right));
    best = Math.max(best, both);
    return both;
  };
  arm(root);
  return best;
}
`,
    },
    {
      name: 'Looks only at paths through the root',
      js: `
function bestPath(root) {
  const arm = (node) => (node ? Math.max(0, node.value + Math.max(arm(node.left), arm(node.right))) : 0);
  return root.value + arm(root.left) + arm(root.right);
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking an arm along that costs points', text: 'Nobody has to walk down a side. If the best arm there is negative, the path ends before it, and the arm counts 0.', wrong: 'Keeps an arm that makes a loss', shows: { root: [1, 5, null, -2, -3] } },
    { title: 'Beginning with 0', text: 'If all values are negative, a best sum that starts at 0 stays there, and no path brings 0. Start with the value of a real place, such as the root.', wrong: 'Lets the best path begin with 0 points', shows: { root: [-4, -1] } },
    { title: 'Handing up both sides', text: 'The sum with both arms is a finished path. If the parent goes on with it, the path forks, and that is no walk any more. Upwards goes the better arm alone.', wrong: 'Hands both arms up to the parent', shows: { root: [1, 2, null, 3, 4] } },
    { title: 'Expecting the root on the path', text: 'The root may cost more than it connects. Note the best sum at every place, not only at the top of the tree.', wrong: 'Looks only at paths through the root', shows: { root: [-9, 5, 3] } },
  ],
  questions: [
    { q: 'Why is 0 right for an arm but wrong for the start?', a: 'An arm may be left out, and leaving it out brings exactly 0. The path itself may not be left out, it has at least one place. So its sum can be negative, and 0 would be a sum that no path has.' },
    { q: 'How do I get the places of the best path?', a: 'Note the top at which the best sum was found, and for each place which side it handed up. From the top follow these notes down on both sides, as long as the offers are above 0.' },
    { q: 'What does this have to do with the best stretch of an array?', a: 'A tree in which each node has one child is an array. There the arm from below is the best sum that ends at this place, and dropping a negative one is the rule known as Kadane\'s algorithm.' },
    { q: 'What if a path has to run from a leaf to a leaf?', a: 'Then no arm may be left out, not even a losing one, and only a node with two children can be the top. A leaf hands up its value, and a missing side is no offer, not 0.' },
    { q: 'Does it work with more than two children?', a: 'Yes. Among the offers above 0 take the two largest for the path with its top here, and hand up the value plus the largest alone.' },
  ],
  related: ['longest-way-between-two-nodes', 'depth-of-a-binary-tree', 'is-the-tree-balanced'],
}
