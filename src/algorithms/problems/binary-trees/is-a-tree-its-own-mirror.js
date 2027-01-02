// The left and right child of each place in the list, null for a gap.
function kidsOf(cells) {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) kids[i][side] = at; at++ } })
  return kids
}
// A tree as nested nodes { v, l, r }, and back to the list level by level.
function nest(cells) {
  const kids = kidsOf(cells), nodes = cells.map((v) => (v === null ? null : { v, l: null, r: null }))
  kids.forEach(([l, r], i) => { if (nodes[i]) { nodes[i].l = l === null ? null : nodes[l]; nodes[i].r = r === null ? null : nodes[r] } })
  return nodes[0] ?? null
}
function level(root) {
  const out = [], waiting = root ? [root] : []
  for (const node of waiting) { out.push(node ? node.v : null); if (node) waiting.push(node.l, node.r) }
  while (out.at(-1) === null) out.pop()
  return out
}
const flip = (node) => node && { v: node.v, l: flip(node.r), r: flip(node.l) }
const depth = (node) => (node ? 1 + Math.max(depth(node.l), depth(node.r)) : 0)
// Two branches that go straight down on both sides.
const legs = (n) => { const out = [0]; for (let i = 1; i < n; i++) out.push(...(i === 1 ? [i, i] : [i, null, null, i])); return out }
// The last floor of a tree with n nodes is filled from both ends.
function even(n) {
  const out = []
  for (let w = 1, left = n, d = 0; left > 0; left -= w, w *= 2, d++) {
    const m = Math.min(left, w)
    for (let k = 0; k < w; k++) out.push(k < Math.ceil(m / 2) || k >= w - Math.floor(m / 2) ? (Math.min(k, w - 1 - k) * 7 + d) % 1000 : null)
  }
  while (out.at(-1) === null) out.pop()
  return out
}

export default {
  rank: 265,
  title: 'Is a tree its own mirror image',
  known: ['mirror symmetry'],
  also: ['symmetric tree', 'check if a binary tree is symmetric', 'palindrome tree'],
  level: 'easy',
  tags: ['tree', 'recursion', 'depth-first search', 'breadth-first search', 'queue'],
  topics: ['trees', 'graph-traversal'],
  about: 'Do the left and the right side of a binary tree match like two wings, in their shape and in their values?',

  task: [
    'A binary tree is drawn on a sheet of paper. Fold the sheet along a line that runs from top to bottom through the root, the node on top. Does every node of the left side come to lie on a node of the right side with the same value, with none left over?',
    'You get the `root`. Return `true` if it is so, else `false`. An empty tree and a tree with only a root count as `true`. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'isOwnMirror',
    takes: { root: { type: 'tree', label: 'Tree, level by level', min: -1000, max: 1000, least: 0, upTo: 20000, most: 11 } },
    gives: 'bool',
  },
  examples: [
    { in: { root: [5, 3, 3, 8, 1, 1, 8] }, out: true, why: 'When folded, 3 lies on 3, the outer 8 on the outer 8 and the inner 1 on the inner 1.' },
    { in: { root: [4, 6, 6, null, 2, null, 2] }, out: false, why: 'The values fit, the shape does not. On the left the 2 hangs on the inner side, on the right on the outer side.' },
    { in: { root: [2, 7, 7, 7, null, 7] }, out: false, why: 'All below the root are 7, but both lower ones hang on the left.' },
    { in: { root: [9] }, out: true, why: 'A root alone has nothing that could differ.' },
  ],
  limits: [
    { is: '0 to 20,000 nodes', so: 'Each node has one partner, so 10,000 comparisons are enough.' },
    { is: 'At most 300 levels', so: 'A recursion, a function that calls itself, goes down 300 calls. All four languages allow that.', met: ({ root }) => root.length > 1000 && root.length < 2000 && depth(nest(root)) === 300 },
  ],
  hints: [
    'Which node has to lie on the left child of the root? And which one on the left child of that child?',
    'Looking at one node alone does not help. What do you have to know about two nodes at the same time?',
    'If two nodes are partners, their four children form two pairs. The outer ones belong together, and so do the inner ones.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' } },
    *steps({ root: cells }) {
      const draw = (say, tone = {}, more) => ({ say, tree: { cells, tone, ...more } })
      yield draw('A binary tree. The fold runs from top to bottom through the root 5.', { now: [0] })
      yield draw('When folded, the left 3 lies on the right 3. That fits.', { pair: [1, 2] })
      yield draw('The 8 far on the left meets the 8 far on the right.', { kept: [1, 2], pair: [3, 6] })
      yield draw('The two inner ones, 1 and 1, meet as well. Every node has a partner, so the answer is true.', { good: [0, 1, 2, 3, 4, 5, 6] })
      yield draw('This tree has the same values on both sides, but both in the same order. Now 8 would lie on 1: false.', { bad: [3, 6] }, { cells: [5, 3, 3, 8, 1, 8, 1] })
      yield draw('Here one 1 is missing. The other 1 would lie on a gap, so this is false too.', { bad: [4] }, { cells: [5, 3, 3, 8, 1, null, 8] })
    },
  },
  hidden: [
    { name: 'Empty tree', in: { root: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Only a left child', in: { root: [2, 2] }, breaks: 'Code that checks only that the values from left to right read the same both ways.', catches: ['Reads each floor from both ends and leaves out the gaps', 'Checks only that the values from left to right read the same both ways'] },
    { name: 'Two different children', in: { root: [1, 2, 3] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The same side twice', in: { root: [1, 2, 2, 3, 4, 3, 4] }, breaks: 'Code that asks whether both sides are the same instead of mirrored.', catches: ['Asks whether both sides are the same instead of mirrored'] },
    { name: 'Only the inner pair differs', in: { root: [1, 2, 2, 3, 4, 5, 3] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'A gap in the middle', in: { root: [1, 2, 2, 3, null, null, 3] }, breaks: 'Code that wants the two children of every node to be equal.', catches: ['Asks whether both sides are the same instead of mirrored', 'Wants the two children of every node to be equal'] },
    { name: 'All values equal, one gap', in: { root: [6, 6, 6, 6, 6, 6] }, breaks: 'Code that reads each floor from both ends and leaves out the gaps, or that checks only that the values from left to right read the same both ways.', catches: ['Reads each floor from both ends and leaves out the gaps', 'Checks only that the values from left to right read the same both ways'] },
    { name: 'Different only on the lowest floor', in: { root: [1, 2, 2, 3, 4, 4, 3, 5, null, null, 6, 6, null, null, 7] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Smallest and largest value', in: { root: [0, 1000, 1000, -1000, null, null, -1000] }, breaks: 'Code that wants the two children of every node to be equal, or that asks whether both sides are the same instead of mirrored.', catches: ['Asks whether both sides are the same instead of mirrored', 'Wants the two children of every node to be equal'] },
    { name: 'Two legs, 300 levels', in: { root: legs(300) }, breaks: 'Code that wants the two children of every node to be equal, or that asks whether both sides are the same instead of mirrored.', catches: ['Asks whether both sides are the same instead of mirrored', 'Wants the two children of every node to be equal'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that reads each floor from both ends and leaves out the gaps.', catches: ['Reads each floor from both ends and leaves out the gaps'] },
  ],
  random(r, n = r.int(0, 11)) {
    if (!n) return { root: [] }
    const big = n > 11, side = nest(r.tree((n - 1) >> 1, big ? -1000 : 1, big ? 1000 : 3)), tree = { v: r.int(1, 9), l: side, r: flip(side) }
    if (n % 2 === 0) { let at = tree; while (at.l) at = at.l; at.l = { v: 1, l: null, r: null } }
    if (!big && r.chance(0.5)) {
      const all = [tree]
      for (const x of all) all.push(...[x.l, x.r].filter(Boolean))
      const x = r.pick(all)
      if (r.chance(0.5)) x.v = r.int(1, 3); else [x.l, x.r] = [x.r, x.l]
    }
    return { root: level(tree) }
  },
  worst: (n) => ({ root: even(n) }),

  approaches: [
    {
      id: 'copy',
      name: 'Mirror a copy and compare the two trees',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to make the copy and one to compare. The copy has as many nodes as the tree.',
      idea: [
        'Take the question at its word. Make a second tree in which left and right are swapped at every node. That is what a mirror shows.',
        'Then compare the tree with its mirror image, node by node in the same places. If both are equal in shape and values, the tree is its own mirror image.',
      ],
      right: 'In the copy each node stands where its partner has to be in the original. If the two trees agree at every place, each node has a partner with its value, and no gap meets a node. If they differ somewhere, the node at that place has no partner that fits.',
      use: 'As a first answer, put together from two known tasks. It shows what the question means, but it builds a tree nobody needs.',
      views: { tree: { type: 'tree', label: 'tree' }, copy: { type: 'tree', label: 'in the mirror' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), turned = kids.map(([l, r]) => [r, l]), done = [], met = []
        const draw = (at, say, tone = {}, mark, some) => ({ at, say, tree: { cells, kids, root: cells.length ? 0 : null, tone: { kept: done, ...tone } }, ...(mark ? { copy: { cells, kids: some ?? turned, root: cells.length ? 0 : null, tone: { kept: met, ...mark } } } : {}) })
        if (!cells.length) { yield draw('gap', 'The tree is empty, and so is its mirror image. They are equal: true.', {}, {}); return true }
        yield draw('copy', `What would a mirror show? Make a copy with left and right swapped at every node. At the root ${cells[0]} the right child comes to the left.`, { now: [0] }, { now: [0] }, kids.map((k, i) => (i ? [null, null] : turned[0])))
        const under = (i) => (i === null ? [] : [i, ...under(kids[i][0]), ...under(kids[i][1])]), sides = { pair: under(kids[0][0]), kept: under(kids[0][1]) }
        if (kids.slice(1).some((k) => k.some((x) => x !== null))) yield draw('copy', 'Do the same at every node below it. In the mirror the left side stands on the right. Is it still the same picture?', sides, sides)
        function* equal(i, j) {
          if (i === null && j === null) return true
          if (i === null || j === null) {
            const x = i ?? j
            yield draw('gap', `${i === null ? 'The tree has a gap where the mirror image has' : 'The mirror image has a gap where the tree has'} the ${cells[x]}. So they are not equal: false.`, i === null ? {} : { bad: [i] }, j === null ? {} : { bad: [j] })
            return false
          }
          if (cells[i] !== cells[j]) { yield draw(['value', 'unlike'], `The tree has ${cells[i]} here, the mirror image ${cells[j]}. One difference is enough: false.`, { bad: [i] }, { bad: [j] }); return false }
          const leaf = kids[i].every((x) => x === null) && turned[j].every((x) => x === null)
          yield draw(leaf ? ['value', 'gap'] : 'value', `Both have ${cells[i]} at this place.${leaf ? ' Below it both have nothing.' : i ? ' Look at what hangs below.' : ' Go on with the left side, then the right one.'}`, { now: [i] }, { now: [j] })
          done.push(i); met.push(j)
          return (yield* equal(kids[i][0], turned[j][0])) && (yield* equal(kids[i][1], turned[j][1]))
        }
        const same = yield* equal(0, 0)
        if (same) yield draw('end', `All ${done.length === 1 ? 'there is agrees' : `${done.length} places agree`}. The tree looks the same in the mirror: true.`, { good: done }, { good: met })
        return same
      },
      code: {
        python: `
def mirrored(node):
    if not node:
        return None
    copy = TreeNode(node.value)         #@ copy
    copy.left = mirrored(node.right)    #@ copy
    copy.right = mirrored(node.left)    #@ copy
    return copy


def equal(a, b):
    if not a or not b:                  #@ gap
        return a is b                   #@ gap
    if a.value != b.value:              #@ value
        return False                    #@ unlike
    return equal(a.left, b.left) and equal(a.right, b.right)


def is_own_mirror(root):
    return equal(root, mirrored(root))  #@ end
`,
        js: `
function mirrored(node) {
  if (!node) return null;
  const copy = new TreeNode(node.value);  //@ copy
  copy.left = mirrored(node.right);       //@ copy
  copy.right = mirrored(node.left);       //@ copy
  return copy;
}

function equal(a, b) {
  if (!a || !b) return a === b;           //@ gap
  if (a.value !== b.value) return false;  //@ value unlike
  return equal(a.left, b.left) && equal(a.right, b.right);
}

function isOwnMirror(root) {
  return equal(root, mirrored(root));     //@ end
}
`,
        java: `
class Solution {
  static TreeNode mirrored(TreeNode node) {
    if (node == null) return null;
    TreeNode copy = new TreeNode(node.value);   //@ copy
    copy.left = mirrored(node.right);           //@ copy
    copy.right = mirrored(node.left);           //@ copy
    return copy;
  }

  static boolean equal(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;  //@ gap
    if (a.value != b.value) return false;       //@ value unlike
    return equal(a.left, b.left) && equal(a.right, b.right);
  }

  static boolean isOwnMirror(TreeNode root) {
    return equal(root, mirrored(root));         //@ end
  }
}
`,
        cpp: `
TreeNode* mirrored(TreeNode* node) {
  if (!node) return nullptr;
  TreeNode* copy = new TreeNode(node->value);  //@ copy
  copy->left = mirrored(node->right);          //@ copy
  copy->right = mirrored(node->left);          //@ copy
  return copy;
}

bool equal(TreeNode* a, TreeNode* b) {
  if (!a || !b) return a == b;                 //@ gap
  if (a->value != b->value) return false;      //@ value unlike
  return equal(a->left, b->left) && equal(a->right, b->right);
}

bool isOwnMirror(TreeNode* root) {
  return equal(root, mirrored(root));          //@ end
}
`,
      },
    },
    {
      id: 'two-at-a-time',
      name: 'Go down both sides at the same time',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each pair of partners is compared once, so n / 2 comparisons. One call is open for each of the h levels.',
      idea: [
        'The mirror image is in the tree already: the right side has to be the mirror image of the left one. So walk down both sides at once with two names.',
        'When `a` goes to the left, `b` goes to the right, and the other way round. Then both always stand at places that meet when the sheet is folded. Compare the two and go on with the outer pair and the inner pair.',
      ],
      right: 'Two branches mirror each other when their top nodes have the same value, the outer branches below them mirror each other, and the inner ones do. The call checks exactly these three things, and each branch below is smaller. Two gaps fit, a gap and a node do not.',
      use: 'The short way that people have in mind for this task. It needs no copy and stops at the first pair that does not fit.',
      views: { tree: { type: 'tree', label: 'tree' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = []
        const draw = (at, say, a, b, tone = {}) => ({ at, say, tree: { cells, at: { a, b }, tone: { kept: done, ...tone } } })
        if (!cells.length) { yield draw('begin', 'The tree is empty, so there is nothing to compare: true.'); return true }
        yield draw('begin', `The root ${cells[0]} lies on the fold. Its left and its right side have to mirror each other.`, null, null, { now: [0] })
        done.push(0)
        function* fits(a, b, where) {
          if (a === null && b === null) { if (where === 'root') yield draw('gap', 'Both sides are empty. Two gaps fit.', null, null); return true }
          if (a === null || b === null) { yield draw('gap', `${where === 'root' ? 'Below the root' : `In the ${where} pair`} the ${cells[a ?? b]} lies on a gap. It has no partner: false.`, a, b, { bad: [a ?? b] }); return false }
          if (cells[a] !== cells[b]) { yield draw(['value', 'unlike'], `Here ${cells[a]} lies on ${cells[b]}. These two are not equal: false.`, a, b, { bad: [a, b] }); return false }
          const leaf = [...kids[a], ...kids[b]].every((x) => x === null)
          yield draw(leaf ? ['value', 'gap'] : 'value', `${where === 'root' ? 'The two children of the root are' : `The ${where} pair is`} ${cells[a]} and ${cells[b]}. They are equal${leaf ? ', and below them only gaps meet.' : '. Now their children: the outer pair, then the inner one.'}`, a, b, { pair: [a, b] })
          done.push(a, b)
          return (yield* fits(kids[a][0], kids[b][1], 'outer')) && (yield* fits(kids[a][1], kids[b][0], 'inner'))
        }
        const same = yield* fits(kids[0][0], kids[0][1], 'root')
        if (same) yield draw(cells.length > 1 ? 'end' : 'gap', 'No pair was different. Both sides mirror each other: true.', null, null, { good: done })
        return same
      },
      code: {
        python: `
def fits(a, b):
    if not a or not b:                                      #@ gap
        return a is b                                       #@ gap
    if a.value != b.value:                                  #@ value
        return False                                        #@ unlike
    return fits(a.left, b.right) and fits(a.right, b.left)  #@ end


def is_own_mirror(root):
    return not root or fits(root.left, root.right)          #@ begin
`,
        js: `
function fits(a, b) {
  if (!a || !b) return a === b;                           //@ gap
  if (a.value !== b.value) return false;                  //@ value unlike
  return fits(a.left, b.right) && fits(a.right, b.left);  //@ end
}

function isOwnMirror(root) {
  return !root || fits(root.left, root.right);            //@ begin
}
`,
        java: `
class Solution {
  static boolean fits(TreeNode a, TreeNode b) {
    if (a == null || b == null) return a == b;              //@ gap
    if (a.value != b.value) return false;                   //@ value unlike
    return fits(a.left, b.right) && fits(a.right, b.left);  //@ end
  }

  static boolean isOwnMirror(TreeNode root) {
    return root == null || fits(root.left, root.right);     //@ begin
  }
}
`,
        cpp: `
bool fits(TreeNode* a, TreeNode* b) {
  if (!a || !b) return a == b;                                //@ gap
  if (a->value != b->value) return false;                     //@ value unlike
  return fits(a->left, b->right) && fits(a->right, b->left);  //@ end
}

bool isOwnMirror(TreeNode* root) {
  return !root || fits(root->left, root->right);              //@ begin
}
`,
      },
    },
    {
      id: 'queue',
      name: 'Keep the pairs to compare in a queue',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every pair goes into the queue once and has its turn once. In Java and C++ the queue can hold as many pairs as there are on one floor. The list in Python and JavaScript keeps all pairs, up to n.',
      idea: [
        'The recursion only has to remember which pairs are still to be compared. A queue can do that too, a line in which whoever came first has his turn first.',
        'Put in the two children of the root. As long as the queue is not empty, take out a pair and compare it. If it fits, put in the outer pair and the inner pair of its children.',
      ],
      right: 'A pair only gets into the queue if its two places meet when the sheet is folded. Starting from the root all such pairs get in, floor after floor. So when the queue is empty and no pair was different, every node has a partner that fits.',
      use: 'For trees that may be very deep, because no call waits for another one. It also finds a difference near the root before it looks at the lower floors.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'queue', label: 'pairs to compare, _ is a gap' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), done = [], waiting = []
        const name = (i) => (i === null ? '_' : cells[i])
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, tree: { cells, tone: { kept: done, ...tone } }, waiting: { cells: waiting.map(([a, b]) => `${name(a)} ${name(b)}`), tone: mark } })
        if (!cells.length) { yield draw('begin', 'The tree is empty, so there is no pair to compare: true.'); return true }
        done.push(0)
        waiting.push(kids[0])
        yield draw('begin', `Wanted is a pair that does not match. The first pair to look at are the children of the root ${cells[0]}. Put them into the queue.`, { pair: kids[0].filter((x) => x !== null) }, { now: [0] })
        while (waiting.length) {
          const [a, b] = waiting[0]
          if (a === null && b === null) { yield draw('gap', 'Two gaps come out. They fit, and nothing hangs below them.', {}, { now: [0] }); waiting.shift(); continue }
          if (a === null || b === null) { yield draw(['value', 'unlike'], `A gap and the ${cells[a ?? b]} come out. A node without a partner: false.`, { bad: [a ?? b] }, { bad: [0] }); return false }
          if (cells[a] !== cells[b]) { yield draw(['value', 'unlike'], `${cells[a]} and ${cells[b]} come out. They are not equal: false.`, { bad: [a, b] }, { bad: [0] }); return false }
          yield draw('value', `${cells[a]} and ${cells[b]} come out. They are equal.`, { pair: [a, b] }, { now: [0] })
          waiting.shift()
          done.push(a, b)
          waiting.push([kids[a][0], kids[b][1]], [kids[a][1], kids[b][0]])
          yield draw('add', `Put in their outer pair, ${name(kids[a][0])} and ${name(kids[b][1])}, and their inner pair, ${name(kids[a][1])} and ${name(kids[b][0])}.`, { now: [a, b], pair: [...kids[a], ...kids[b]].filter((x) => x !== null) }, { now: [waiting.length - 2, waiting.length - 1] })
        }
        yield draw('end', 'The queue is empty and no pair was different: true.', { good: done })
        return true
      },
      code: {
        python: `
def is_own_mirror(root):
    waiting = [(root.left, root.right)] if root else []  #@ begin
    for a, b in waiting:
        if not a and not b:                              #@ gap
            continue                                     #@ gap
        if not a or not b or a.value != b.value:         #@ value
            return False                                 #@ unlike
        waiting.append((a.left, b.right))                #@ add
        waiting.append((a.right, b.left))                #@ add
    return True                                          #@ end
`,
        js: `
function isOwnMirror(root) {
  const waiting = root ? [[root.left, root.right]] : [];  //@ begin
  for (const [a, b] of waiting) {
    if (!a && !b) continue;                               //@ gap
    if (!a || !b || a.value !== b.value) return false;    //@ value unlike
    waiting.push([a.left, b.right]);                      //@ add
    waiting.push([a.right, b.left]);                      //@ add
  }
  return true;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isOwnMirror(TreeNode root) {
    Queue<TreeNode[]> waiting = new ArrayDeque<>();
    if (root != null) waiting.add(new TreeNode[]{root.left, root.right});  //@ begin
    while (!waiting.isEmpty()) {
      TreeNode[] pair = waiting.remove();
      TreeNode a = pair[0], b = pair[1];
      if (a == null && b == null) continue;                                //@ gap
      if (a == null || b == null || a.value != b.value) return false;      //@ value unlike
      waiting.add(new TreeNode[]{a.left, b.right});                        //@ add
      waiting.add(new TreeNode[]{a.right, b.left});                        //@ add
    }
    return true;                                                           //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
using namespace std;

bool isOwnMirror(TreeNode* root) {
  queue<pair<TreeNode*, TreeNode*>> waiting;
  if (root) waiting.push({root->left, root->right});     //@ begin
  while (!waiting.empty()) {
    auto [a, b] = waiting.front();
    waiting.pop();
    if (!a && !b) continue;                              //@ gap
    if (!a || !b || a->value != b->value) return false;  //@ value unlike
    waiting.push({a->left, b->right});                   //@ add
    waiting.push({a->right, b->left});                   //@ add
  }
  return true;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Asks whether both sides are the same instead of mirrored',
      js: `
function isOwnMirror(root) {
  const same = (a, b) => (!a || !b ? a === b : a.value === b.value && same(a.left, b.left) && same(a.right, b.right));
  return !root || same(root.left, root.right);
}
`,
    },
    {
      name: 'Reads each floor from both ends and leaves out the gaps',
      js: `
function isOwnMirror(root) {
  let floor = root ? [root] : [];
  while (floor.length) {
    for (let i = 0, j = floor.length - 1; i < j; i++, j--) if (floor[i].value !== floor[j].value) return false;
    floor = floor.flatMap((node) => [node.left, node.right]).filter(Boolean);
  }
  return true;
}
`,
    },
    {
      name: 'Wants the two children of every node to be equal',
      js: `
function isOwnMirror(root) {
  if (!root) return true;
  const { left, right } = root;
  if (!left || !right) return left === right;
  return left.value === right.value && isOwnMirror(left) && isOwnMirror(right);
}
`,
    },
    {
      name: 'Checks only that the values from left to right read the same both ways',
      js: `
function isOwnMirror(root) {
  const values = [];
  const walk = (node) => {
    if (!node) return;
    walk(node.left);
    values.push(node.value);
    walk(node.right);
  };
  walk(root);
  return values.every((x, i) => x === values[values.length - 1 - i]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing left with left', text: 'Then both sides have to be copies of each other. In a mirror the sides are exchanged: what hangs on the left of `a` belongs to what hangs on the right of `b`.', wrong: 'Asks whether both sides are the same instead of mirrored', shows: { root: [1, 2, 2, 3, null, null, 3] } },
    { title: 'Leaving out the gaps', text: 'A floor without its gaps tells the values but not where they hang. Two nodes that both hang on the left then look like a pair. Write down the gaps as well, or compare node with node.', wrong: 'Reads each floor from both ends and leaves out the gaps', shows: { root: [1, 2, 2, 3, null, 3] } },
    { title: 'Looking at brothers instead of partners', text: 'Below the root the two children of one node do not meet when the sheet is folded. The partner of a node is on the other side of the tree, not beside it.', wrong: 'Wants the two children of every node to be equal', shows: { root: [1, 2, 2, 3, 4, 4, 3] } },
    { title: 'Trusting the list from left to right', text: 'The order left, root, right of a symmetric tree reads the same both ways. The other direction is not true: with equal values the shape can still be crooked.', wrong: 'Checks only that the values from left to right read the same both ways', shows: { root: [5, 5, 5, 5, null, 5] } },
  ],
  questions: [
    { q: 'Why does the function need two nodes?', a: 'Because symmetry is a matter between two places. A single node cannot say whether it is symmetric, it has to know its partner on the other side. That is why there is a second function that takes `a` and `b`.' },
    { q: 'What is the difference to asking whether two trees are the same?', a: 'Only the crossing. For equal trees left goes with left and right with right. Here left goes with right. All the rest, the two gaps, the one gap, the values, is alike.' },
    { q: 'Do all branches of a symmetric tree have to be symmetric themselves?', a: 'No. In the first sample the left 3 has the children 8 and 1, so its branch is crooked. It only has to be the mirror image of the branch on the other side.' },
    { q: 'Recursion or queue?', a: 'Both compare the same pairs. The recursion is shorter and needs memory for the height, the queue for the widest floor. The list in Python and JavaScript keeps all pairs, also those that had their turn. For a tree with thousands of levels the queue is safer, because deep calls can break off.' },
  ],
  related: ['mirror-a-binary-tree', 'depth-of-a-binary-tree'],
}
