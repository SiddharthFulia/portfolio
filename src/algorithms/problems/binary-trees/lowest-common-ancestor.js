// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// A branch to the left of up to 480 nodes, below its end the rest in full levels.
function deep(n) {
  const long = n <= 500 ? n : 480, cells = [0]
  for (let i = 1; i < long; i++) cells.push(i, null)
  if (n === long) cells.pop()
  for (let i = long; i < n; i++) cells.push(i)
  return cells
}
// The node that a search from left to right finds last. In full levels it ends the last one that is complete.
const lastFound = (n) => (n <= 500 ? n - 1 : 477 + 2 ** Math.floor(Math.log2(n - 478)))
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }

export default {
  rank: 30,
  title: 'Lowest common ancestor in a binary tree',
  known: ['nearest common ancestor', 'LCA'],
  also: ['lowest common ancestor of a binary tree', 'first common boss', 'where two branches meet'],
  level: 'medium',
  sections: ['tree-techniques'],
  tags: ['tree', 'lowest common ancestor', 'recursion', 'depth-first search'],
  topics: ['trees', 'graph-traversal'],
  about: 'Find the lowest node of a binary tree that has both given nodes below it, or is one of them.',

  task: [
    'A company has a boss at the top, and everybody leads at most two others. This is a binary tree with the `root` at the top, in which every person has a number of their own.',
    'You get the numbers `a` and `b` of two people. Return the number of the lowest person in the tree who stands above both of them. A person counts as standing above themselves: if `a` leads to `b`, the answer is `a`. Both numbers are in the tree. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'commonAncestor',
    takes: {
      root: { type: 'tree', label: 'Tree, level by level', min: 0, max: 199999, least: 1, upTo: 200000, most: 11 },
      a: { type: 'int', label: 'First number, a', min: 0, max: 199999 },
      b: { type: 'int', label: 'Second number, b', min: 0, max: 199999 },
    },
    gives: 'int',
    valid: ({ root, a, b }) => {
      const seen = new Set(root.filter((x) => x !== null))
      if (seen.size < root.filter((x) => x !== null).length) return 'Tree: every number may occur only once.'
      return seen.has(a) && seen.has(b) ? undefined : 'Both numbers have to be in the tree.'
    },
  },
  examples: [
    { in: { root: [6, 2, 9, 8, 1, null, 4, null, null, 7, 3], a: 8, b: 3 }, out: 2, why: 'The 8 hangs on the left below 2, the 3 on the right. The 6 is above both as well, but it is higher up.' },
    { in: { root: [6, 2, 9, 8, 1, null, 4, null, null, 7, 3], a: 1, b: 7 }, out: 1, why: 'The 7 is directly below the 1. A node counts for itself, so the answer is 1 and not 2.' },
    { in: { root: [5, 9, 3], a: 3, b: 9 }, out: 5, why: 'The two hang on different sides of the root. In which order they are given does not matter.' },
  ],
  limits: [
    { is: '1 to 200,000 nodes', so: 'Searching the whole tree again at each level would take 100 million looks for each number in a deep tree.' },
    { is: 'At most 500 levels', so: 'A walk that calls itself once per level stays below the 1,000 open calls of Python.', met: ({ root }) => height(root) === 500 },
    { is: 'All numbers are different', so: 'So a number names exactly one node.', met: ({ root }) => root.length > 1 },
  ],
  hints: [
    'Write down the way from the root to each of the two. What do both ways look like at the beginning?',
    'Suppose you are at a node and know what lies below it on the left and on the right. When is this node the answer?',
    'Let every node report to its parent what it has found below itself: nothing, one of the two, or already the answer.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}, at) => ({ say, tree: { cells, tone, at } })
      yield draw('A tree with nine nodes. The two in question are a = 8 and b = 3.', { now: [3, 10] }, { a: 3, b: 10 })
      yield draw('Above the 8 stand 2 and 6.', { now: [3, 10], pair: [1, 0] }, { a: 3 })
      yield draw('Above the 3 stand 1, 2 and 6.', { now: [3, 10], pair: [4, 1, 0] }, { b: 10 })
      yield draw('The 1 does not count: it has only the 3 below it, and not the 8.', { now: [3, 10], bad: [4] })
      yield draw('6 and 2 are above both. The lower one is asked for, so return 2.', { now: [3, 10], kept: [0], good: [1] })
    },
  },
  hidden: [
    { name: 'A single node, asked twice', in: { root: [4], a: 4, b: 4 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The root is one of them', in: { root: [1, 2, 3], a: 3, b: 1 }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Brother and sister', in: { root: [9, 5, 0, 7, 8], a: 8, b: 7 }, breaks: 'Code that passes up the first of the two that it finds.', catches: ['Goes left or right by size, as in a search tree', 'Passes up the first of the two that it finds'] },
    { name: 'One far below the other', in: { root: [1, 2, null, 3, null, 4, null, 5], a: 2, b: 5 }, breaks: 'Code that does not let a node stand above itself.', catches: ['Does not let a node stand above itself', 'Goes left or right by size, as in a search tree'] },
    { name: 'Different sides, different depths', in: { root: [10, 20, 30, 40, null, null, 50, 60, null, null, 70], a: 60, b: 50 }, breaks: 'Code that goes left or right by size, as in a search tree.', catches: ['Goes left or right by size, as in a search tree', 'Passes up the first of the two that it finds'] },
    { name: 'The same node twice, deep down', in: { root: [3, 1, 2, null, null, 5, 6], a: 5, b: 5 }, breaks: 'Code that does not let a node stand above itself.', catches: ['Does not let a node stand above itself', 'Goes left or right by size, as in a search tree'] },
    { name: '500 levels', in: { root: deep(500), a: 499, b: 250 }, breaks: 'Code that goes left or right by size, as in a search tree.', catches: ['Does not let a node stand above itself', 'Goes left or right by size, as in a search tree'] },
    { name: 'Values as in a search tree', in: { root: [50, 30, 70, 20, 40, 60, 80], a: 20, b: 40 }, breaks: 'Code that passes up the first of the two that it finds.', catches: ['Passes up the first of the two that it finds'] },
    { name: 'Twice the same number, 0', in: { root: [4, 0, 7], a: 0, b: 0 }, breaks: 'Code that takes the number 0 for “not found”, or that needs two different nodes.', catches: ['Does not let a node stand above itself'] },
    { name: 'Random, size 200,000', size: 200000, make: 'random', breaks: 'Code that passes up the first of the two that it finds.', catches: ['Goes left or right by size, as in a search tree', 'Passes up the first of the two that it finds'] },
    { name: 'Hardest, size 200,000', size: 200000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Go down while both are on the same side” runs out of time here in some languages.', catches: ['go-down: js, python', 'Goes left or right by size, as in a search tree', 'Passes up the first of the two that it finds'], near: ['go-down: java, cpp'] },
  ],
  random(r, n = r.int(1, 10)) {
    const shape = r.tree(n), names = r.shuffle(r.list(n, (i) => i))
    let k = 0
    return { root: shape.map((x) => (x === null ? null : names[k++])), a: r.int(0, n - 1), b: r.int(0, n - 1) }
  },
  worst: (n) => ({ root: deep(n), a: lastFound(n), b: Math.max(0, lastFound(n) - 1) }),

  approaches: [
    {
      id: 'go-down',
      name: 'Go down while both are on the same side',
      time: 'O(n · h)', space: 'O(h)',
      cost: 'On each level the search looks through the part below again. h is the number of levels, and in a deep tree it can come close to n.',
      idea: [
        'Begin at the root, which is above everybody. Search the left part for both numbers, then the right part.',
        'If both are on the same side, somebody lower down is above both too: go to that child and ask again. If they are not, stay.',
      ],
      right: 'The current node is above both at all times. When both are below the same child, that child is above both and lower. When they are not, each child has at most one of them below it, or one of them is the node itself. Then nobody further down is above both.',
      use: 'As a first solution that is easy to check. On a flat tree it is hardly slower than the others.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells, a, b }) {
        const kids = kidsOf(cells), below = (i) => (i === null ? [] : [i, ...below(kids[i][0]), ...below(kids[i][1])]), goal = [cells.indexOf(a), cells.indexOf(b)]
        let node = 0
        const draw = (at, say, tone = {}) => ({ at, say, tree: { cells, at: { node }, tone: { now: goal, ...tone } } })
        yield draw('begin', `Begin at the root ${cells[0]}. It stands above everybody.`)
        for (;;) {
          const side = [0, 1].find((s) => goal.every((g) => below(kids[node][s]).includes(g)))
          if (side === undefined) break
          const child = kids[node][side], part = below(child)
          yield draw(side ? 'right' : 'left', `Search the ${side ? 'right' : 'left'} part below ${cells[node]}: ${a === b ? `${a} is` : `${a} and ${b} are both`} there.`, { pair: part.filter((i) => !goal.includes(i)) })
          node = child
          yield draw(side ? 'right' : 'left', `So ${cells[node]} is above ${a === b ? 'it' : 'both'} as well, and it is lower. Go there.`)
        }
        const self = goal.includes(node)
        yield draw('end', self ? `${cells[node]} is ${a === b ? 'the one' : 'one of the two'} itself. Nobody below it can be above it, so the answer is ${cells[node]}.` : `Below ${cells[node]} they are on different sides: ${a} and ${b} part here. The answer is ${cells[node]}.`, { good: [node] })
        return cells[node]
      },
      code: {
        python: `
def holds(node, x):
    if not node:
        return False
    return node.value == x or holds(node.left, x) or holds(node.right, x)

def common_ancestor(root, a, b):
    node = root                                              #@ begin
    while True:
        if holds(node.left, a) and holds(node.left, b):      #@ left
            node = node.left                                 #@ left
        elif holds(node.right, a) and holds(node.right, b):  #@ right
            node = node.right                                #@ right
        else:
            return node.value                                #@ end
`,
        js: `
function holds(node, x) {
  if (!node) return false;
  return node.value === x || holds(node.left, x) || holds(node.right, x);
}

function commonAncestor(root, a, b) {
  let node = root;                                                             //@ begin
  while (true) {
    if (holds(node.left, a) && holds(node.left, b)) node = node.left;          //@ left
    else if (holds(node.right, a) && holds(node.right, b)) node = node.right;  //@ right
    else return node.value;                                                    //@ end
  }
}
`,
        java: `
class Solution {
  static boolean holds(TreeNode node, int x) {
    if (node == null) return false;
    return node.value == x || holds(node.left, x) || holds(node.right, x);
  }

  static int commonAncestor(TreeNode root, int a, int b) {
    TreeNode node = root;                                                        //@ begin
    while (true) {
      if (holds(node.left, a) && holds(node.left, b)) node = node.left;          //@ left
      else if (holds(node.right, a) && holds(node.right, b)) node = node.right;  //@ right
      else return node.value;                                                    //@ end
    }
  }
}
`,
        cpp: `
bool holds(TreeNode* node, int x) {
  if (!node) return false;
  return node->value == x || holds(node->left, x) || holds(node->right, x);
}

int commonAncestor(TreeNode* root, int a, int b) {
  TreeNode* node = root;                                                          //@ begin
  while (true) {
    if (holds(node->left, a) && holds(node->left, b)) node = node->left;          //@ left
    else if (holds(node->right, a) && holds(node->right, b)) node = node->right;  //@ right
    else return node->value;                                                      //@ end
  }
}
`,
      },
    },
    {
      id: 'two-ways',
      name: 'Write down both ways from the root',
      time: 'O(n)', space: 'O(h)',
      cost: 'Two searches through the tree and one comparison of the ways, which are at most h nodes long.',
      idea: [
        'Search for `a` and note the nodes on the way there. When a branch turns out to be a dead end, take its node off the list again. Do the same for `b`.',
        'Both ways begin at the root. Go along them side by side as long as they agree. The last node they share is the answer.',
      ],
      right: 'The way from the root to a node lists exactly those who stand above it, and the node itself. So whoever is above both is on both ways. The ways are the same up to the point where they part and never meet again, because every node has only one parent. The last common entry is the lowest of all.',
      use: 'When you need the ways themselves, for example to count the steps between the two nodes. The same comparison works on two paths of folders.',
      views: { tree: { type: 'tree', label: 'tree' }, first: { type: 'row', label: 'way to a', index: false }, second: { type: 'row', label: 'way to b', index: false } },
      *steps({ root: cells, a, b }) {
        const kids = kidsOf(cells), goal = [cells.indexOf(a), cells.indexOf(b)], ways = [[], []]
        const rows = (tone) => Object.fromEntries(['first', 'second'].map((name, k) => [name, { cells: ways[k].map((i) => cells[i]), tone }]))
        function* find(i, k) {
          const way = ways[k], x = [a, b][k], draw = (at, say, tone) => ({ at, say, tree: { cells, tone: { kept: [...way], ...tone } }, ...rows({}) })
          way.push(i)
          if (cells[i] === x) { yield draw('found', `This is ${x}. The way to ${'ab'[k]} is ${way.map((j) => cells[j]).join(', ')}.`, { good: [i] }); return true }
          yield draw('go', `Search ${x}: write down ${cells[i]}${kids[i].every((j) => j === null) ? ', which has nobody below it' : ' and look below it'}.`, { now: [i] })
          for (const j of kids[i]) if (j !== null && (yield* find(j, k))) return true
          way.pop()
          yield draw('back', `${x} is not at ${cells[i]} nor below it. Take ${cells[i]} off the way again.`, { gone: [i] })
          return false
        }
        yield* find(0, 0)
        yield* find(0, 1)
        let last = 0, same = 0
        for (let i = 0; i < Math.min(...ways.map((w) => w.length)) && ways[0][i] === ways[1][i]; i++) {
          last = ways[0][i]; same = i + 1
          yield { at: 'same', say: `Both ways have ${cells[last]} at place ${i + 1}. So ${cells[last]} is above ${a === b ? 'it' : 'both'}.`, tree: { cells, tone: { now: goal, good: [last] } }, ...rows({ good: Array.from({ length: same }, (_, n) => n) }) }
        }
        const parts = ways[0].length > same && ways[1].length > same
        yield { at: 'end', say: parts ? `Then the ways part, to ${cells[ways[0][same]]} and to ${cells[ways[1][same]]}. The last node in common was ${cells[last]}.` : `One way ends here. The last node in common is ${cells[last]}.`, tree: { cells, tone: { now: goal, good: [last] } }, ...rows({ good: [same - 1] }) }
        return cells[last]
      },
      code: {
        python: `
def way_to(node, x, way):
    if not node:
        return False
    way.append(node)     #@ go
    if node.value == x:  #@ found
        return True      #@ found
    if way_to(node.left, x, way) or way_to(node.right, x, way):
        return True
    way.pop()            #@ back
    return False         #@ back

def common_ancestor(root, a, b):
    first, second = [], []
    way_to(root, a, first)
    way_to(root, b, second)
    last = root
    for p, q in zip(first, second):
        if p is not q:
            break
        last = p         #@ same
    return last.value    #@ end
`,
        js: `
function wayTo(node, x, way) {
  if (!node) return false;
  way.push(node);                     //@ go
  if (node.value === x) return true;  //@ found
  if (wayTo(node.left, x, way) || wayTo(node.right, x, way)) return true;
  way.pop();                          //@ back
  return false;                       //@ back
}

function commonAncestor(root, a, b) {
  const first = [], second = [];
  wayTo(root, a, first);
  wayTo(root, b, second);
  let last = root;
  for (let i = 0; i < first.length && first[i] === second[i]; i++) {
    last = first[i];                  //@ same
  }
  return last.value;                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean wayTo(TreeNode node, int x, List<TreeNode> way) {
    if (node == null) return false;
    way.add(node);                     //@ go
    if (node.value == x) return true;  //@ found
    if (wayTo(node.left, x, way) || wayTo(node.right, x, way)) return true;
    way.remove(way.size() - 1);        //@ back
    return false;                      //@ back
  }

  static int commonAncestor(TreeNode root, int a, int b) {
    List<TreeNode> first = new ArrayList<>(), second = new ArrayList<>();
    wayTo(root, a, first);
    wayTo(root, b, second);
    TreeNode last = root;
    int shorter = Math.min(first.size(), second.size());
    for (int i = 0; i < shorter && first.get(i) == second.get(i); i++) {
      last = first.get(i);             //@ same
    }
    return last.value;                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool wayTo(TreeNode* node, int x, vector<TreeNode*>& way) {
  if (!node) return false;
  way.push_back(node);                //@ go
  if (node->value == x) return true;  //@ found
  if (wayTo(node->left, x, way) || wayTo(node->right, x, way)) return true;
  way.pop_back();                     //@ back
  return false;                       //@ back
}

int commonAncestor(TreeNode* root, int a, int b) {
  vector<TreeNode*> first, second;
  wayTo(root, a, first);
  wayTo(root, b, second);
  TreeNode* last = root;
  for (size_t i = 0; i < first.size() && i < second.size() && first[i] == second[i]; i++) {
    last = first[i];                  //@ same
  }
  return last->value;                 //@ end
}
`,
      },
    },
    {
      id: 'report',
      name: 'Let every node report what it found',
      time: 'O(n)', space: 'O(h)',
      cost: 'A single walk that comes to each node at most once. Only the calls of one branch are open at a time.',
      idea: [
        'Every node tells its parent what it has found: nothing, one of the two people, or the answer. A node that is `a` or `b` reports itself at once.',
        'If something comes from the left and from the right, the two are on different sides, and the node reports itself: it is the answer. If something comes from one side only, the node passes it on.',
      ],
      right: [
        'If `a` and `b` are on different sides of some node, each side reports one of them. This node is the answer, and everybody above gets it from one side only and passes it on unchanged.',
        'If `a` stands above `b`, the search stops at `a` and never sees `b`. Nothing else is found in the whole tree, so `a` arrives at the root, and that is right. It relies on both being in the tree.',
      ],
      use: 'The shortest way for a single question. For very many questions about the same tree, prepare jumps of doubling length first.',
      views: { tree: { type: 'tree', label: 'tree, below each node its report' } },
      *steps({ root: cells, a, b }) {
        const kids = kidsOf(cells), notes = {}, open = []
        const draw = (at, say, i, tone = 'now') => ({ at, say, tree: { cells, notes, tone: { gone: Object.keys(notes).filter((k) => notes[k] === '–').map(Number), kept: open.filter((k) => k !== i), pair: Object.keys(notes).filter((k) => notes[k] !== '–').map(Number), [tone]: [i] } } })
        function* search(i) {
          if (cells[i] === a || cells[i] === b) {
            notes[i] = cells[i]
            yield draw('found', `${cells[i]} is one we look for. It reports itself, and nobody has to look below it.`, i)
            return i
          }
          open.push(i)
          const found = []
          if (kids[i].some((k) => k !== null)) yield draw('down', `${cells[i]} is neither ${a}${a === b ? '' : ` nor ${b}`}. Ask what is below it.`, i)
          for (const k of kids[i]) found.push(k === null ? null : yield* search(k))
          open.pop()
          const [l, r] = found
          const got = l !== null && r !== null ? i : l ?? r
          notes[i] = got === null ? '–' : cells[got]
          if (got === i) yield draw('both', `${cells[i]} hears ${cells[l]} from the left and ${cells[r]} from the right. So it is above both, and reports itself.`, i, 'good')
          else yield draw('pass', got !== null ? `${cells[i]} hears of ${cells[got]} from one side only, and passes it on.` : kids[i].some((k) => k !== null) ? `Below ${cells[i]} nothing was found. It reports nothing.` : `${cells[i]} is not wanted and has nobody below it. It reports nothing.`, i)
          return got
        }
        const got = yield* search(0)
        yield draw('end', `What the root ${cells[0]} reports is the answer: ${cells[got]}.`, got, 'good')
        return cells[got]
      },
      code: {
        python: `
def common_ancestor(root, a, b):
    def search(node):
        if not node or node.value == a or node.value == b:  #@ found
            return node                                     #@ found
        left = search(node.left)                            #@ down
        right = search(node.right)                          #@ down
        if left and right:                                  #@ both
            return node                                     #@ both
        return left or right                                #@ pass

    return search(root).value                               #@ end
`,
        js: `
function commonAncestor(root, a, b) {
  function search(node) {
    if (!node || node.value === a || node.value === b) return node;  //@ found
    const left = search(node.left);                                  //@ down
    const right = search(node.right);                                //@ down
    if (left && right) return node;                                  //@ both
    return left || right;                                            //@ pass
  }

  return search(root).value;                                         //@ end
}
`,
        java: `
class Solution {
  static int commonAncestor(TreeNode root, int a, int b) {
    return search(root, a, b).value;                                      //@ end
  }

  static TreeNode search(TreeNode node, int a, int b) {
    if (node == null || node.value == a || node.value == b) return node;  //@ found
    TreeNode left = search(node.left, a, b);                              //@ down
    TreeNode right = search(node.right, a, b);                            //@ down
    if (left != null && right != null) return node;                       //@ both
    return left != null ? left : right;                                   //@ pass
  }
}
`,
        cpp: `
TreeNode* search(TreeNode* node, int a, int b) {
  if (!node || node->value == a || node->value == b) return node;  //@ found
  TreeNode* left = search(node->left, a, b);                       //@ down
  TreeNode* right = search(node->right, a, b);                     //@ down
  if (left && right) return node;                                  //@ both
  return left ? left : right;                                      //@ pass
}

int commonAncestor(TreeNode* root, int a, int b) {
  return search(root, a, b)->value;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not let a node stand above itself',
      js: `
function commonAncestor(root, a, b) {
  const holds = (node, x) => !!node && (node.value === x || holds(node.left, x) || holds(node.right, x));
  let node = root;
  while (true) {
    const next = [node.left, node.right].find((child) => holds(child, a) && holds(child, b));
    if (!next || next.value === a || next.value === b) return node.value;
    node = next;
  }
}
`,
    },
    {
      name: 'Goes left or right by size, as in a search tree',
      js: `
function commonAncestor(root, a, b) {
  let node = root;
  while (node) {
    if (a < node.value && b < node.value && node.left) node = node.left;
    else if (a > node.value && b > node.value && node.right) node = node.right;
    else return node.value;
  }
  return -1;
}
`,
    },
    {
      name: 'Passes up the first of the two that it finds',
      js: `
function commonAncestor(root, a, b) {
  const search = (node) => {
    if (!node || node.value === a || node.value === b) return node;
    return search(node.left) || search(node.right);
  };
  return search(root).value;
}
`,
    },
  ],
  mistakes: [
    { title: 'Always looking for somebody above both', text: 'When one of the two leads to the other, the answer is that one itself, not its parent. Check the node before you look at its children.', wrong: 'Does not let a node stand above itself', shows: { root: [1, 2, null, 3], a: 2, b: 3 } },
    { title: 'Comparing sizes', text: 'In a search tree smaller numbers hang on the left, and you can walk down by comparing. In an ordinary tree the numbers say nothing about the side.', wrong: 'Goes left or right by size, as in a search tree', shows: { root: [1, 5, 3, 0, 4], a: 0, b: 4 } },
    { title: 'Stopping when one side has found something', text: 'Something on the left alone does not decide it. Only the right side can tell whether the node is the place where the two part.', wrong: 'Passes up the first of the two that it finds', shows: { root: [2, 1, 3], a: 1, b: 3 } },
  ],
  questions: [
    { q: 'What if one of the two is not in the tree?', a: 'Then the walk with reports returns the one it has found, which is wrong. Count how many of the two were seen during the walk, without stopping at the first, and accept the answer only if it was both.' },
    { q: 'Is it easier in a search tree?', a: 'Yes. Start at the root and go left while both values are smaller, right while both are larger. The first node between them is the answer, and only one branch is walked.' },
    { q: 'How do I answer many questions about one tree?', a: 'Prepare the tree once: for every node its depth and the ancestors 1, 2, 4, 8 steps above it. Then each question takes about log n jumps. This is called binary lifting.' },
    { q: 'How far apart are the two nodes?', a: 'Add the depth of both and take away twice the depth of their lowest common ancestor. That is the number of steps up from one and down to the other.' },
    { q: 'What if nodes know their parent?', a: 'Then the tree is not needed at all. Walk up from both and look for the first node in common, just as with two linked lists that run together.' },
  ],
  related: ['depth-of-a-binary-tree', 'longest-way-between-two-nodes'],
}
