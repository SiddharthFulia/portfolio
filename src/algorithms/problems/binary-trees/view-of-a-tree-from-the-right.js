// The left and right child of each place in the list, null for none.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// The places of each level, from left to right
function levelsOf(cells) {
  const kids = kidsOf(cells), out = []
  let level = cells.length ? [0] : []
  for (; level.length; level = level.flatMap((i) => kids[i].filter((k) => k !== null))) out.push(level)
  return out
}
// A branch to the left of n / 8 nodes, 484 at most, below its end the rest in full levels: 500 levels with 100,000 nodes
function deep(n) {
  const long = Math.min(Math.ceil(n / 8), 484), cells = [0]
  for (let i = 1; i < long; i++) cells.push(i, null)
  if (n === long && n > 1) cells.pop()
  for (let i = long; i < n; i++) cells.push((i * 7) % 1000)
  return cells
}
const nodes = (n) => (n === 1 ? 'one node' : `${n} nodes`)

export default {
  rank: 269,
  title: 'View of a tree from the right',
  known: ['right view of a tree'],
  also: ['binary tree right side view', 'last node of each level', 'rightmost node per level'],
  level: 'medium',
  tags: ['tree', 'breadth-first search', 'depth-first search', 'queue'],
  topics: ['trees', 'queues', 'graph-traversal'],
  about: 'You stand on the right of a binary tree. List the one node of each level that you can see, from top to bottom.',

  task: [
    'Think of a binary tree as a scaffold with lamps, and of yourself standing on its right. All lamps of one level hang at the same height, so the last one hides the others behind it.',
    'You get the `root`. Return the values of the nodes you can see, one for each level, from the top down. An empty tree shows nothing. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'seenFromRight',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 100000, most: 11 } },
    gives: 'int[]',
  },
  examples: [
    { in: { root: [6, 2, 9, 4, 7, null, null, null, null, 5] }, out: [6, 9, 7, 5], why: 'The right part ends with the 9. Below it nothing stands in the way, so you see the 7 and the 5 of the left part.' },
    { in: { root: [3, 1, 8, null, 4, null, 2] }, out: [3, 8, 2], why: 'Here the right part reaches down to the last level and hides everything on the left.' },
    { in: { root: [5, 1] }, out: [5, 1], why: 'The 1 is a left child, but it is alone on its level.' },
    { in: { root: [] }, out: [], why: 'There is no level, so there is nothing to see.' },
  ],
  limits: [
    { is: '0 to 100,000 nodes', so: 'Any node may turn out to be the last one of its level, so you cannot stop early. One look at each has to do.' },
    { is: 'At most 500 levels', so: 'The answer has one value per level, 500 at most. A recursion stays below the 1,000 calls of Python.', met: ({ root }) => levelsOf(root).length === 500 },
    { is: 'Each value between -1,000 and 1,000', so: 'Values may repeat. The place in the tree decides, not the size of the value.' },
  ],
  hints: [
    'How many values does the answer have? What do you have to know about a node to tell which of them it could be?',
    'If you read a level from left to right, the node you want is the last one. How do you notice that a level is over?',
    'Or look at the right side of each node first. Then the first node you meet on a new level is the one you want. How do you recognise a new level?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, answer: { type: 'row', label: 'answer, one value per level' } },
    *steps({ root: cells }) {
      const draw = (say, tone, answer) => ({ say, tree: { cells, tone }, answer: { cells: answer, tone: { good: answer.map((_, i) => i) } } })
      yield draw('You stand on the right of this tree. Which node do you see on each level?', {}, [])
      yield draw('At the top there is only the 6.', { good: [0] }, [6])
      yield draw('On the next level the 9 hides the 2.', { good: [0, 2], gone: [1] }, [6, 9])
      yield draw('The right part is over with the 9. But the tree goes on, so what stands further left is in view: the 7.', { good: [0, 2, 4], gone: [1, 3] }, [6, 9, 7])
      yield draw('Only walking down on the right, 6 and 9, would miss these levels.', { good: [0, 2], bad: [4, 9] }, [6, 9, 7])
      yield draw('The 5 is a left child and still the last one of its level. The answer is 6, 9, 7, 5.', { good: [0, 2, 4, 9], gone: [1, 3] }, [6, 9, 7, 5])
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A branch to the left', in: { root: [1, 2, null, 3, null, 4] }, breaks: 'Code that only walks down on the right.', catches: ['Only walks down on the right'] },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3, null, 4] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The left part goes deeper', in: { root: [10, 20, 30, 40, null, null, null, 50, 60, null, null, 70] }, breaks: 'Code that takes the left child only where there is no right one.', catches: ['Only walks down on the right', 'Takes the left child only where there is no right one', 'Goes to the left first and gives the view from the left'] },
    { name: 'The right part turns to the left', in: { root: [1, 2, 3, null, 4, 5, null, 6] }, breaks: 'Code that counts every node without a right neighbour below the same parent.', catches: ['Only walks down on the right', 'Takes the left child only where there is no right one', 'Goes to the left first and gives the view from the left', 'Counts every node without a right neighbour below the same parent'] },
    { name: 'Only equal values', in: { root: [2, 2, 2, 2, null, null, 2] }, breaks: 'Code that counts every node without a right neighbour below the same parent.', catches: ['Counts every node without a right neighbour below the same parent'] },
    { name: 'Smallest and largest value', in: { root: [0, 1000, -1000] }, breaks: 'Code that goes to the left first and gives the view from the left.', catches: ['Goes to the left first and gives the view from the left'] },
    { name: 'All places taken', in: { root: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] }, breaks: 'Code that goes to the left first and gives the view from the left, or that counts every node without a right neighbour below the same parent.', catches: ['Goes to the left first and gives the view from the left', 'Counts every node without a right neighbour below the same parent'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that takes the left child only where there is no right one, or that only walks down on the right.', catches: ['Only walks down on the right', 'Takes the left child only where there is no right one', 'Goes to the left first and gives the view from the left', 'Counts every node without a right neighbour below the same parent'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that takes the left child only where there is no right one, or that only walks down on the right.', catches: ['Only walks down on the right', 'Takes the left child only where there is no right one', 'Goes to the left first and gives the view from the left', 'Counts every node without a right neighbour below the same parent'] },
  ],
  random: (r, n = r.int(0, 11)) => ({ root: r.tree(n, 0, n > 11 ? 999 : 30) }),
  worst: (n) => ({ root: deep(n) }),

  approaches: [
    {
      id: 'last-of-each-level',
      name: 'Go through the levels, keep the last node',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every node goes into the queue once and comes out once. The queue holds at most two neighbouring levels, and the lowest level alone can be half of all nodes.',
      idea: [
        'A queue is a waiting line: new nodes go to the back, and the next one is taken from the front. Put the root in. Now the line holds exactly the first level.',
        'Count how many nodes wait, take out just that many, and put their children at the back, left child first. The last one you take out is the one you see. What is in the line now is the next level.',
      ],
      right: 'If a level waits in the order from left to right, its children come into the line from left to right as well. So this holds for every level, one after the other. The last node of a level in this order is the one farthest to the right, and nothing stands between it and you.',
      use: 'The first choice when something is asked for each level: the last node, the largest value, the number of nodes.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'queue', label: 'waiting line' }, seen: { type: 'row', label: 'seen, one value per level' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), seen = [], shown = [], past = []
        if (!cells.length) { yield { at: 'empty', say: 'The tree is empty. No level, nothing to see.', tree: { cells }, waiting: { cells: [] }, seen: { cells: [] } }; return [] }
        let waiting = [0]
        const draw = (at, say, now = [], count) => ({ at, say, vars: count === undefined ? {} : { count }, tree: { cells, tone: { gone: past, good: shown, pair: waiting, now } }, waiting: { cells: waiting.map((i) => cells[i]) }, seen: { cells: seen, tone: { good: seen.map((_, i) => i) } } })
        yield draw('begin', `On each level the last node is the one you see. To find it, read level by level. The first level is the root ${cells[0]}.`)
        while (waiting.length) {
          const level = waiting, last = level.at(-1), hidden = level.slice(0, -1), born = level.flatMap((i) => kids[i].filter((k) => k !== null))
          if (level.length > 1) yield draw('level', `Level ${seen.length} has ${nodes(level.length)}: ${level.map((i) => cells[i]).join(', ')}. Only the last one is in view, so take the others out first.`, [], level.length)
          for (const i of hidden) {
            const mine = kids[i].filter((k) => k !== null)
            waiting = [...waiting.slice(1), ...mine]
            past.push(i)
            yield draw('node', `${cells[i]} is not the last of its level, it is hidden. ${mine.length ? `But its ${mine.length === 1 ? 'child' : 'children'} ${mine.map((k) => cells[k]).join(' and ')} may be seen further down, so ${mine.length === 1 ? 'it gets' : 'they get'} in line.` : 'It has no children.'}`, [i], level.length)
          }
          waiting = born
          seen.push(cells[last]); shown.push(last)
          const mine = kids[last].filter((k) => k !== null)
          yield draw('seen', `${cells[last]} is the last one on level ${seen.length - 1}, so you see it. ${mine.length ? `${mine.map((k) => cells[k]).join(' and ')} ${mine.length === 1 ? 'gets' : 'get'} in line.` : born.length ? 'It has no children, but others still wait.' : 'Nobody waits any more.'}`, [last], level.length)
        }
        yield draw('end', `The line is empty: ${seen.length === 1 ? 'one level, one value' : `${seen.length} levels, ${seen.length} values`}.`)
        return seen
      },
      code: {
        python: `
from collections import deque

def seen_from_right(root):
    if not root:
        return []                           #@ empty
    seen = []
    waiting = deque([root])                 #@ begin
    while waiting:
        count = len(waiting)                #@ level
        for i in range(count):
            node = waiting.popleft()        #@ node
            if node.left:                   #@ node
                waiting.append(node.left)   #@ node
            if node.right:                  #@ node
                waiting.append(node.right)  #@ node
            if i == count - 1:
                seen.append(node.value)     #@ seen
    return seen                             #@ end
`,
        js: `
function seenFromRight(root) {
  if (!root) return [];                            //@ empty
  const seen = [];
  let waiting = [root];                            //@ begin
  while (waiting.length > 0) {
    const count = waiting.length, next = [];       //@ level
    for (let i = 0; i < count; i++) {
      const node = waiting[i];                     //@ node
      if (node.left) next.push(node.left);         //@ node
      if (node.right) next.push(node.right);       //@ node
      if (i === count - 1) seen.push(node.value);  //@ seen
    }
    waiting = next;
  }
  return seen;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] seenFromRight(TreeNode root) {
    if (root == null) return new int[0];                 //@ empty
    List<Integer> seen = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.add(root);                                   //@ begin
    while (!waiting.isEmpty()) {
      int count = waiting.size();                        //@ level
      for (int i = 0; i < count; i++) {
        TreeNode node = waiting.poll();                  //@ node
        if (node.left != null) waiting.add(node.left);   //@ node
        if (node.right != null) waiting.add(node.right); //@ node
        if (i == count - 1) seen.add(node.value);        //@ seen
      }
    }
    return seen.stream().mapToInt(x -> x).toArray();     //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> seenFromRight(TreeNode* root) {
  if (!root) return {};                           //@ empty
  vector<int> seen;
  queue<TreeNode*> waiting;
  waiting.push(root);                             //@ begin
  while (!waiting.empty()) {
    int count = waiting.size();                   //@ level
    for (int i = 0; i < count; i++) {
      TreeNode* node = waiting.front();           //@ node
      waiting.pop();
      if (node->left) waiting.push(node->left);   //@ node
      if (node->right) waiting.push(node->right); //@ node
      if (i == count - 1) seen.push_back(node->value);   //@ seen
    }
  }
  return seen;                                    //@ end
}
`,
      },
    },
    {
      id: 'right-side-first',
      name: 'Right side first, one value for each new depth',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is entered once. Besides the answer only the open calls need room, one for each of the h levels. In a flat, wide tree that is far less than a whole level.',
      idea: [
        'The depth of a node says how many steps it is below the root. The root has depth 0, its children have depth 1.',
        'Walk down the tree and always take the right side before the left. Then on every level you come to the node farthest to the right first.',
        'So write a value down only if its depth is new. If `seen` holds as many values as the depth says, this level has none yet.',
      ],
      right: 'Take two nodes of the same level. Somewhere above them their ways part, one goes left and the other right, and the walk does the right one completely before the left one. So the nodes of a level are reached from right to left, and the first one is the one you see. Levels cannot be skipped, because the way to a node at depth 3 leads through depths 0, 1 and 2.',
      use: 'Short, and no line of nodes is needed. Take the left side first, and you get the view from the left.',
      views: { tree: { type: 'tree', label: 'tree' }, seen: { type: 'row', label: 'seen, the place is the depth' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), seen = [], shown = [], past = [], open = []
        const draw = (at, say, now, depth, place) => ({ at, say, vars: depth === undefined ? {} : { depth, 'seen.length': seen.length - (at === 'new' ? 1 : 0) }, tree: { cells, tone: { gone: past, kept: open, good: shown, now: now === undefined ? [] : [now] } }, seen: { cells: seen, tone: { good: at === 'new' ? [seen.length - 1] : [], bad: place === undefined ? [] : [place] } } })
        function* walk(i, depth) {
          const [l, r] = kids[i], fresh = depth === seen.length
          if (fresh) {
            seen.push(cells[i]); shown.push(i)
            yield draw('new', depth === 0 ? `Look for the first node on each level, coming from the right. The root ${cells[i]} has depth 0, and nothing is written down yet. So write it.` : `${cells[i]} has depth ${depth}, and that place is still free: nobody further right is on this level. You see ${cells[i]}.`, i, depth)
          } else {
            past.push(i)
            yield draw('known', `${cells[i]} has depth ${depth}. There the ${seen[depth]} came first, so it stands further right and hides the ${cells[i]}.`, i, depth, depth)
          }
          open.push(i)
          if (r !== null) { yield draw('right', `The right side of ${cells[i]} comes before the left one. ${cells[r]} is there.`, r, depth + 1); yield* walk(r, depth + 1) }
          if (l !== null) { yield draw('left', r === null ? `${cells[i]} has nothing on its right. So what is on its left could be in view: ${cells[l]}.` : `The right side of ${cells[i]} is done. The left side may still reach deeper, from ${cells[l]} on.`, l, depth + 1); yield* walk(l, depth + 1) }
          open.pop()
        }
        if (cells.length) yield* walk(0, 0)
        yield draw('end', cells.length ? `Every node was visited. ${seen.length === 1 ? 'One level gave one value' : `${seen.length} levels gave ${seen.length} values`}: ${seen.length > 9 ? 'the list is complete' : seen.join(', ')}.` : 'The tree is empty, so nothing is in view.')
        return seen
      },
      code: {
        python: `
def seen_from_right(root):
    seen = []

    def walk(node, depth):
        if not node:
            return
        if depth == len(seen):         #@ known
            seen.append(node.value)    #@ new
        walk(node.right, depth + 1)    #@ right
        walk(node.left, depth + 1)     #@ left

    walk(root, 0)
    return seen                        #@ end
`,
        js: `
function seenFromRight(root) {
  const seen = [];

  function walk(node, depth) {
    if (!node) return;
    if (depth === seen.length) {   //@ known
      seen.push(node.value);       //@ new
    }
    walk(node.right, depth + 1);   //@ right
    walk(node.left, depth + 1);    //@ left
  }

  walk(root, 0);
  return seen;                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] seenFromRight(TreeNode root) {
    List<Integer> seen = new ArrayList<>();
    walk(root, 0, seen);
    return seen.stream().mapToInt(x -> x).toArray();   //@ end
  }

  static void walk(TreeNode node, int depth, List<Integer> seen) {
    if (node == null) return;
    if (depth == seen.size()) {       //@ known
      seen.add(node.value);           //@ new
    }
    walk(node.right, depth + 1, seen);   //@ right
    walk(node.left, depth + 1, seen);    //@ left
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* node, int depth, vector<int>& seen) {
  if (!node) return;
  if (depth == (int)seen.size()) {     //@ known
    seen.push_back(node->value);       //@ new
  }
  walk(node->right, depth + 1, seen);  //@ right
  walk(node->left, depth + 1, seen);   //@ left
}

vector<int> seenFromRight(TreeNode* root) {
  vector<int> seen;
  walk(root, 0, seen);
  return seen;                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only walks down on the right',
      js: `
function seenFromRight(root) {
  const seen = [];
  for (let node = root; node; node = node.right) seen.push(node.value);
  return seen;
}
`,
    },
    {
      name: 'Takes the left child only where there is no right one',
      js: `
function seenFromRight(root) {
  const seen = [];
  for (let node = root; node; node = node.right || node.left) seen.push(node.value);
  return seen;
}
`,
    },
    {
      name: 'Goes to the left first and gives the view from the left',
      js: `
function seenFromRight(root) {
  const seen = [];
  const walk = (node, depth) => {
    if (!node) return;
    if (depth === seen.length) seen.push(node.value);
    walk(node.left, depth + 1);
    walk(node.right, depth + 1);
  };
  walk(root, 0);
  return seen;
}
`,
    },
    {
      name: 'Counts every node without a right neighbour below the same parent',
      js: `
function seenFromRight(root) {
  const seen = [], waiting = root ? [root] : [];
  if (root) seen.push(root.value);
  for (const node of waiting) {
    if (node.right) seen.push(node.right.value);
    else if (node.left) seen.push(node.left.value);
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  return seen;
}
`,
    },
  ],
  mistakes: [
    { title: 'Following the right children only', text: 'That way ends where the right part ends. If the left part reaches deeper, its lower levels are in view as well, and they are missing.', wrong: 'Only walks down on the right', shows: { root: [1, 2] } },
    { title: 'Following a single way down', text: 'To take the left child where there is no right one sounds better, but it is still one way. It ends at some leaf, and a longer branch elsewhere is forgotten.', wrong: 'Takes the left child only where there is no right one', shows: { root: [1, 2, 3, 4] } },
    { title: 'Writing down the first one with the left side first', text: 'The rule “first node of each new depth” is right only if the right side comes first. Otherwise you get what somebody on the left sees.', wrong: 'Goes to the left first and gives the view from the left', shows: { root: [1, 2, 3] } },
    { title: 'Asking each parent for its last child', text: 'Being the last child of a parent is not enough. The node has to be the last one of its whole level, and other parents stand further right.', wrong: 'Counts every node without a right neighbour below the same parent', shows: { root: [1, 2, 3, 4, null, 5] } },
  ],
  questions: [
    { q: 'How do I get the view from the left?', a: 'Swap the two sides. In the walk by levels keep the first node instead of the last. In the walk by depth go to the left before you go to the right.' },
    { q: 'And the view from above or from below?', a: 'Then the columns count, not the levels: the root has column 0, a left child one less, a right child one more. For each column you keep the highest node, or the lowest one.' },
    { q: 'Why is it not enough to stop once the right part is finished?', a: 'Because nobody can know how deep the left part goes without walking through it. A single node far down on the left adds a level, and it is alone there.' },
    { q: 'Which of the two ways needs less memory?', a: 'It depends on the shape. A wide, flat tree fills the waiting line with thousands of nodes, but only a few calls are open. In a long thin branch it is the other way round.' },
  ],
  related: ['level-order-of-a-tree', 'depth-of-a-binary-tree', 'levels-in-zigzag'],
}
