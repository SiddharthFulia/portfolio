const list = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const nodes = (n) => (n === 1 ? '1 node is' : `${n} nodes are`)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 5,
  title: 'Read a tree level by level',
  known: ['level order traversal', 'breadth-first traversal'],
  level: 'easy',
  sections: ['graph-search'],
  tags: ['tree', 'breadth-first search', 'depth-first search', 'queue'],
  topics: ['trees', 'queues', 'graph-traversal'],
  about: 'List the values of a binary tree floor by floor, each floor from left to right.',

  task: [
    'A piece of news goes down a tree. The root has it first and tells its children, then they tell theirs. In each round one more level hears it.',
    'You get the `root` of a binary tree. Return its values as a list of levels: first the root alone, then its children, then their children, and so on. Inside a level the values stand from left to right. An empty tree has no levels. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'levels',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 10000, most: 15 } },
    gives: 'int[][]',
  },
  examples: [
    { in: { root: [7, 4, 9, null, 5, 8, 11] }, out: [[7], [4, 9], [5, 8, 11]], why: 'The 4 has no left child, so the lowest level begins with its right child 5.' },
    { in: { root: [3, 2, null, 1] }, out: [[3], [2], [1]], why: 'Every node has only a left child. Each level holds one value.' },
    { in: { root: [] }, out: [], why: 'Without a root there is nothing to list.' },
  ],
  limits: [
    { is: '0 to 10,000 nodes', so: 'Walking down from the root again for each level could take 5 million steps in a deep tree. Once is enough.' },
    { is: 'At most 500 levels', so: 'A recursion goes 500 calls deep. Python allows 1,000.', met: ({ root }) => root.length === 998 && root.filter((x) => x !== null).length === 500 },
    { is: 'Each value between -1,000 and 1,000', so: 'Values may repeat, so they do not name a node.' },
  ],
  hints: [
    'Suppose you hold all nodes of one level, from left to right. How do you get the next level from them?',
    'A queue gives nodes back in the order in which they came. How many of them belong to the current level, and when do you have to count them?',
    'Or walk the tree in any order you like and remember how deep you are. In which list does a value belong?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, answer: { type: 'grid', label: 'answer' } },
    *steps({ root: cells }) {
      const levels = [[7], [4, 9], [5, 8, 11]], draw = (say, tone, n) => ({ say, tree: { cells, tone }, answer: { rows: levels.slice(0, n), left: levels.slice(0, n).map((_, i) => i), tone: { good: n ? levels[n - 1].map((_, c) => [n - 1, c]) : [] } } })
      yield draw('You get a tree. The root 7 has a piece of news. Who hears it in which round?', {}, 0)
      yield draw('At first only the root knows it. So the first level is the 7 alone.', { good: [0] }, 1)
      yield draw('It tells its children, from left to right: 4, then 9. They are the second level.', { kept: [0], good: [1, 2] }, 2)
      yield draw('Then these two tell theirs: 5, 8 and 11. That 4 has no left child is not written down.', { kept: [0, 1, 2], good: [4, 5, 6] }, 3)
      yield draw('Each level is a list of its own. One long list 7, 4, 9, 5, 8, 11 would not count.', { kept: [0, 1, 2, 4, 5, 6] }, 3)
    },
  },
  hidden: [
    { name: 'Only the root', in: { root: [5] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Equal values', in: { root: [1, 1, 1, 1, null, null, 1] }, breaks: 'Code that asks for the size of the queue again.', catches: ['Asks for the size of the queue again', 'Lists the gaps as well'] },
    { name: 'Only right children', in: { root: [1, null, 2, null, 3, null, 4] }, breaks: 'Code that lists the gaps as well.', catches: ['Lists the gaps as well'] },
    { name: 'Smallest and largest', in: { root: [0, -1000, 1000] }, breaks: 'Code that asks for the size of the queue again.', catches: ['Asks for the size of the queue again'] },
    { name: '500 levels', in: { root: [0, ...Array.from({ length: 997 }, (_, i) => (i % 2 ? null : i + 1))] }, breaks: 'Code that lists the gaps as well.', catches: ['Lists the gaps as well'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Code that asks for the size of the queue again, or that lists the gaps as well.', catches: ['Asks for the size of the queue again', 'Lists the gaps as well'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Code that asks for the size of the queue again, or that lists the gaps as well.', catches: ['Asks for the size of the queue again', 'Lists the gaps as well'] },
  ],
  random: (r, n = r.int(0, 12)) => ({ root: r.tree(n, -9, 40) }),
  worst: (n) => ({ root: Array.from({ length: n }, (_, i) => i % 1000) }),

  approaches: [
    {
      id: 'queue',
      name: 'A queue, one level at a time',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each node enters the queue once and leaves it once. The queue holds at most two neighbouring levels, up to half of all nodes.',
      idea: [
        'In a queue wait all who have heard the news and not told it yet. At first that is the root alone: exactly the first level.',
        'Now one round. Count who is waiting **before** the first one leaves, because the queue grows while you work. Take out just that many, write down their values, and put their children at the back. Whoever waits then came in during this round, and that is exactly the next level. Go on until the queue is empty.',
        'In Python, `range(len(waiting))` reads the length only once, before the first one leaves: that is the counting. The JavaScript code does not count. It puts the children into a second list, `next`. That is the same border between this level and the next one.',
      ],
      right: 'Nodes leave the queue in the order in which they came. If a level stands there from left to right, its children are added from left to right as well, all of them behind the current level. So each round sees one complete level in the right order.',
      use: 'The natural choice for anything that is asked per level: the largest value of each, the last one, the average.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'row', label: 'queue, the front is on the left', index: false } },
      *steps({ root: cells }) {
        const kids = [], done = [], result = []
        let at = 1
        cells.forEach((v, i) => { kids[i] = []; if (v !== null) for (let s = 0; s < 2; s++, at++) if (at < cells.length && cells[at] !== null) kids[i].push(at) })
        let waiting = cells.length ? [0] : []
        // `count` of those who wait belong to this level, the others came in during the round
        const draw = (name, say, now = [], count) => ({
          at: name, say, vars: { levels: result.length, ...(count === undefined ? {} : { 'left in level': count }) },
          tree: { cells, tone: { good: done, kept: waiting.slice(0, count), pair: count === undefined ? [] : waiting.slice(count), now } },
          waiting: {
            cells: waiting.map((i) => cells[i]), ids: waiting.map((i) => `n${i}`),
            tone: count === undefined ? {} : { kept: range(0, count), pair: range(count, waiting.length) },
            span: count === undefined ? {} : { ...(count ? { 'this level': [0, count - 1, 'kept'] } : {}), ...(waiting.length > count ? { 'next level': [count, waiting.length - 1, 'pair'] } : {}) },
          },
        })
        if (!cells.length) { yield draw('empty', 'There is no root, so there are no levels.'); return [] }
        yield draw('begin', `The root ${cells[0]} has the news and goes into the queue. That is the first level.`)
        while (waiting.length) {
          const level = []
          let count = waiting.length
          yield draw('level', `${result.length ? 'Count first:' : 'The queue will grow while you work. So count before the first one leaves:'} ${nodes(count)} waiting. That is this level.`, [], count)
          while (count) {
            // Neighbours without children leave in one step
            const out = [waiting.shift()]
            if (!kids[out[0]].length) while (out.length < count && !kids[waiting[0]].length) out.push(waiting.shift())
            count -= out.length
            waiting.push(...kids[out[0]])
            level.push(...out.map((i) => cells[i]))
            const born = kids[out[0]].map((k) => cells[k]), name = cells[out[0]]
            const border = waiting.length === count ? '' : count
              ? ` ${nodes(waiting.length)} waiting, but only ${count > 2 ? `the first ${count} belong` : `the ${list(waiting.slice(0, count).map((i) => cells[i]))} ${count === 1 ? 'belongs' : 'belong'}`} to this level.`
              : ` The count is used up. Stop here, although ${nodes(waiting.length)} waiting.`
            const say = born.length ? `${name} leaves and tells ${list(born)}, who ${born.length === 1 ? 'goes' : 'go'} to the back.${border}`
              : out.length > 1 ? `${list(out.map((i) => cells[i]))} leave, one after the other. None of them has a child, so nobody comes in.` : `${name} leaves. It has no child, so nobody comes in for it.${border}`
            yield draw(born.length ? ['node', 'child'] : 'node', say, out, count)
            done.push(...out)
          }
          result.push(level)
          yield draw('store', `Level ${result.length} is complete: ${level.join(', ')}. ${waiting.length ? 'Whoever waits now came in during this round, so that is the next level.' : 'Nobody came in during this round.'}`)
        }
        yield draw('end', `Everybody has the news. The tree has ${result.length} ${result.length === 1 ? 'level' : 'levels'}.`)
        return result
      },
      code: {
        python: `
from collections import deque

def levels(root):
    if not root:                             #@ empty
        return []                            #@ empty
    result = []
    waiting = deque([root])                  #@ begin
    while waiting:
        level = []
        for _ in range(len(waiting)):        #@ level
            node = waiting.popleft()         #@ node
            level.append(node.value)         #@ node
            if node.left:                    #@ node
                waiting.append(node.left)    #@ child
            if node.right:                   #@ node
                waiting.append(node.right)   #@ child
        result.append(level)                 #@ store
    return result                            #@ end
`,
        js: `
function levels(root) {
  if (!root) return [];                      //@ empty
  const result = [];
  let waiting = [root];                      //@ begin
  while (waiting.length > 0) {
    const level = [], next = [];             //@ level
    for (const node of waiting) {
      level.push(node.value);                //@ node
      if (node.left) next.push(node.left);   //@ node child
      if (node.right) next.push(node.right); //@ node child
    }
    result.push(level);                      //@ store
    waiting = next;
  }
  return result;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> levels(TreeNode root) {
    List<List<Integer>> result = new ArrayList<>();
    if (root == null) return result;                     //@ empty
    Queue<TreeNode> waiting = new ArrayDeque<>();
    waiting.add(root);                                   //@ begin
    while (!waiting.isEmpty()) {
      List<Integer> level = new ArrayList<>();
      for (int count = waiting.size(); count > 0; count--) {   //@ level
        TreeNode node = waiting.remove();                //@ node
        level.add(node.value);                           //@ node
        if (node.left != null) waiting.add(node.left);   //@ node child
        if (node.right != null) waiting.add(node.right); //@ node child
      }
      result.add(level);                                 //@ store
    }
    return result;                                       //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> levels(TreeNode* root) {
  vector<vector<int>> result;
  if (!root) return result;                              //@ empty
  queue<TreeNode*> waiting;
  waiting.push(root);                                    //@ begin
  while (!waiting.empty()) {
    vector<int> level;
    for (int count = waiting.size(); count > 0; count--) {   //@ level
      TreeNode* node = waiting.front();                  //@ node
      waiting.pop();                                     //@ node
      level.push_back(node->value);                      //@ node
      if (node->left) waiting.push(node->left);          //@ node child
      if (node->right) waiting.push(node->right);        //@ node child
    }
    result.push_back(level);                             //@ store
  }
  return result;                                         //@ end
}
`,
      },
    },
    {
      id: 'depth',
      name: 'Go deep and sort by depth',
      time: 'O(n)', space: 'O(h)',
      cost: 'Besides the answer only the open calls are in memory, one per level: h is the height of the tree.',
      idea: [
        'Walk the tree down each branch, left before right, and carry the depth along: how many steps a node is below the root. The root has 0, its children have 1. The value of a node belongs into the list with the number of its depth.',
        'If the list for this depth does not exist yet, the walk is the first to arrive there: add an empty one.',
      ],
      right: 'All nodes of one level have the same depth: 0 on the first level, 1 on the second, and so on. So each value lands in the right list. Of two nodes on the same level the left one is visited first, because the left side of every fork is finished before the right side begins.',
      use: 'Short to write, and it needs little memory for wide trees. Be careful with very deep trees, where the calls pile up.',
      views: { tree: { type: 'tree', label: 'tree' }, lists: { type: 'map', label: 'depth and its values' }, calls: { type: 'stack', label: 'open calls' } },
      *steps({ root: cells }) {
        const kids = [], done = [], open = [], result = []
        let at = 1
        cells.forEach((v, i) => { kids[i] = []; if (v !== null) for (let s = 0; s < 2; s++, at++) if (at < cells.length && cells[at] !== null) kids[i].push(at) })
        const draw = (name, say, depth, tone = 'now') => ({
          at: name, say, vars: depth === undefined ? {} : { depth },
          tree: { cells, tone: { good: done, kept: open, now: open.slice(-1) } },
          lists: { pairs: result.map((list, d) => [d, list]), tone: { [tone]: depth !== undefined && depth < result.length ? [depth] : [] } },
          calls: { cells: open.map((i) => cells[i]) },
        })
        yield draw('begin', cells.length ? `Start at the root ${cells[0]} with depth 0.` : 'There is no root, so there are no levels.')
        function* walk(i, depth) {
          open.push(i)
          const first = depth === result.length, back = !first && result.length > depth + 1
          if (first) result.push([])
          const before = result[depth].at(-1)
          result[depth].push(cells[i])
          yield draw(first ? ['store', 'new'] : 'store', `${cells[i]} has depth ${depth}. ${first ? 'Nobody was here before: begin a new list.' : back ? `Deeper nodes came first, but the depth says where it belongs: behind the ${before}.` : `Add it to the list of this depth, behind the ${before}.`}`, depth, first ? 'good' : 'now')
          for (const [n, k] of kids[i].entries()) {
            if (n) yield draw('deeper', `The left side of ${cells[i]} is done. Back up to ${cells[i]}, and down on the right.`, depth)
            yield* walk(k, depth + 1)
          }
          open.pop()
          done.push(i)
        }
        if (cells.length) yield* walk(0, 0)
        yield draw('end', `Every node is in its list. The tree has ${result.length} ${result.length === 1 ? 'level' : 'levels'}.`)
        return result
      },
      code: {
        python: `
def levels(root):
    result = []

    def walk(node, depth):
        if not node:
            return
        if depth == len(result):             #@ store
            result.append([])                #@ new
        result[depth].append(node.value)     #@ store
        walk(node.left, depth + 1)           #@ deeper
        walk(node.right, depth + 1)          #@ deeper

    walk(root, 0)                            #@ begin
    return result                            #@ end
`,
        js: `
function levels(root) {
  const result = [];

  function walk(node, depth) {
    if (!node) return;
    if (depth === result.length) result.push([]);   //@ store new
    result[depth].push(node.value);                 //@ store
    walk(node.left, depth + 1);                     //@ deeper
    walk(node.right, depth + 1);                    //@ deeper
  }

  walk(root, 0);                                    //@ begin
  return result;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> levels(TreeNode root) {
    List<List<Integer>> result = new ArrayList<>();
    walk(root, 0, result);                                       //@ begin
    return result;                                               //@ end
  }

  static void walk(TreeNode node, int depth, List<List<Integer>> result) {
    if (node == null) return;
    if (depth == result.size()) result.add(new ArrayList<>());   //@ store new
    result.get(depth).add(node.value);                           //@ store
    walk(node.left, depth + 1, result);                          //@ deeper
    walk(node.right, depth + 1, result);                         //@ deeper
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void walk(TreeNode* node, int depth, vector<vector<int>>& result) {
  if (!node) return;
  if (depth == (int)result.size()) result.push_back({});         //@ store new
  result[depth].push_back(node->value);                          //@ store
  walk(node->left, depth + 1, result);                           //@ deeper
  walk(node->right, depth + 1, result);                          //@ deeper
}

vector<vector<int>> levels(TreeNode* root) {
  vector<vector<int>> result;
  walk(root, 0, result);                                         //@ begin
  return result;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks for the size of the queue again',
      js: `
function levels(root) {
  if (!root) return [];
  const result = [], queue = [root];
  while (queue.length) {
    const level = [];
    for (let i = 0; i < queue.length; i++) {
      const node = queue.shift();
      level.push(node.value);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    result.push(level);
  }
  return result;
}
`,
    },
    {
      name: 'Lists the gaps as well',
      js: `
function levels(root) {
  if (!root) return [];
  const result = [];
  let level = [root];
  while (level.some((node) => node)) {
    result.push(level.map((node) => (node ? node.value : null)));
    level = level.flatMap((node) => (node ? [node.left, node.right] : []));
  }
  return result;
}
`,
    },
    {
      name: 'Forgets the empty tree',
      why: 'Only the empty tree shows it, and there is just one.',
      js: `
function levels(root) {
  const result = [];
  let level = [root];
  while (level.length) {
    result.push(level.map((node) => node.value));
    level = level.flatMap((node) => [node.left, node.right].filter((child) => child));
  }
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking for the size of the queue again and again', text: 'The queue grows while its level is read. Note its length once, before the round begins, or two levels run together.', wrong: 'Asks for the size of the queue again', shows: { root: [1, 2, 3, 4] } },
    { title: 'Putting empty children into the queue', text: 'Check a child before it goes in. If you allow empty ones, you have to test for them when they come out.', wrong: 'Lists the gaps as well', shows: { root: [1, null, 2] } },
    { title: 'Forgetting the empty tree', text: 'Without a root the first line that reads `root.value` fails. Return an empty list before anything else.', wrong: 'Forgets the empty tree', shows: { root: [] } },
  ],
  questions: [
    { q: 'How is a tree written as a list?', a: 'Level by level from left to right, with null where a child is missing. Below a missing child nothing is written. So [7, 4, 9, null, 5] means that 4 has no left child and that 5 is its right one.' },
    { q: 'Is this the same as breadth-first search?', a: 'Yes. Breadth-first search on a graph goes outwards in rings around the start. In a tree the rings around the root are the levels, and no node can be reached twice.' },
    { q: 'Which way needs less memory?', a: 'It depends on the shape. A wide, flat tree fills the queue, while the deep walk keeps only one path. In a tree that is one long chain it is the other way round.' },
    { q: 'How do I read the levels from the bottom up?', a: 'Collect them as usual and turn the list of levels around at the end. That costs nothing extra worth counting.' },
  ],
  related: ['count-connected-groups', 'shortest-path-in-a-weighted-graph'],
}
