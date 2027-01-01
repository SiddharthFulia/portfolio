// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// Lengths that never fall as a search tree, level by level. top(lo, hi) says which place of a part comes on top.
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
// The places of a tree from the shortest piece to the longest
const inOrder = (cells, kids = kidsOf(cells)) => {
  const waiting = [], out = []
  for (let i = cells.length ? 0 : null; i !== null || waiting.length;) {
    while (i !== null) { waiting.push(i); i = kids[i][0] }
    i = waiting.pop()
    out.push(i)
    i = kids[i][1]
  }
  return out
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (r, n, most) => r.list(n, () => r.int(1, most)).sort((a, b) => a - b)
const middleOf = (lo, hi) => (lo + hi) >> 1
const misplaced = (cells) => {
  const order = inOrder(cells), odd = order.findIndex((i, n) => n && cells[i] < cells[order[n - 1]])
  return odd < 0 ? null : cells[order[odd]]
}
// Both trees as one drawing: all pieces in one list, with the two below each and the tops
const bothTrees = (ours, theirs) => {
  const cells = [], kids = [], roots = []
  for (const tree of [ours, theirs]) {
    const place = new Map(), own = kidsOf(tree)
    tree.forEach((v, i) => { if (v !== null) { place.set(i, cells.length); cells.push(v); kids.push([null, null]) } })
    for (const [i, at] of place) kids[at] = own[i].map((k) => (k === null ? null : place.get(k)))
    roots.push(place.has(0) ? place.get(0) : null)
  }
  return { cells, kids, roots }
}
// The balanced tree over a row: the two below each place, the place above, and the level
const balanced = (n) => {
  const kids = range(0, n).map(() => [null, null]), above = Array(n).fill(null), level = Array(n).fill(0)
  const build = (lo, hi, up) => {
    if (lo > hi) return null
    const middle = middleOf(lo, hi)
    above[middle] = up
    level[middle] = up === null ? 0 : level[up] + 1
    kids[middle] = [build(lo, middle - 1, middle), build(middle + 1, hi, middle)]
    return middle
  }
  build(0, n - 1, null)
  return { kids, above, level }
}
// What stands of the new tree while only some of its places are there
const standing = (row, { kids, above }, there, tone = {}) => {
  const on = new Set(there)
  return { cells: row, kids: kids.map((two) => two.map((k) => (on.has(k) ? k : null))), root: there.length ? [...there].sort((a, b) => a - b).filter((k) => !on.has(above[k])) : [], tone }
}

export default {
  rank: 13009,
  title: 'Two search trees into one balanced one',
  also: ['merge two binary search trees', 'merge two balanced BSTs', 'combine two search trees'],
  level: 'medium',
  sections: ['linked-lists', 'two-pointers'],
  parts: { 'search-trees': 'build-a-search-tree', 'linked-lists': 'two-lists', 'two-pointers': 'side-by-side' },
  tags: ['tree', 'stack', 'two pointers', 'recursion'],
  topics: ['bst', 'trees'],
  about: 'Two bands join, and each brings its pieces in a search tree by length. Build one tree out of both, with the middle piece on top.',

  task: [
    'Two bands become one. Each keeps its pieces in a search tree by length in seconds: shorter ones on the left, longer ones on the right, and equal ones on either side. Now all pieces of both bands should hang in one new tree.',
    'The new tree should be as flat as possible. So the middle one of all pieces by length goes on top, and with an even number the left one of the two in the middle. All before it go to the left, all behind it to the right, and both sides are built in the same way.',
    'You get the roots `ours` and `theirs`, either of which can be empty. Return the root of the new tree. Pieces of the same length all stay, also when both bands have one. Trees are listed level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'joinBands',
    takes: {
      ours: { type: 'tree', label: 'Our pieces, level by level', min: 1, max: 100000, least: 0, upTo: 100000, most: 7 },
      theirs: { type: 'tree', label: 'Their pieces, level by level', min: 1, max: 100000, least: 0, upTo: 100000, most: 7 },
    },
    gives: 'tree',
    valid({ ours, theirs }) {
      const odd = misplaced(ours) ?? misplaced(theirs)
      return odd === null ? undefined : `${odd} is in the wrong place: a shorter piece belongs on the left, a longer one on the right.`
    },
  },
  examples: [
    { in: { ours: [210, 150, 300, null, 180], theirs: [240, 150] }, out: [180, 150, 240, null, 150, 210, 300], why: 'By length these are 150, 150, 180, 210, 240 and 300. Of six pieces the left middle one is 180.' },
    { in: { ours: [], theirs: [95, 60, null, 45] }, out: [60, 45, 95], why: 'We have nothing, but the other tree is one long branch. Its middle piece goes on top.' },
    { in: { ours: [75], theirs: [75] }, out: [75, null, 75], why: 'Both pieces stay. The left one of the two is on top, so the other one hangs on its right.' },
  ],
  limits: [
    { is: '0 to 100,000 pieces in each tree', so: 'Each can be one branch of 100,000 pieces. Putting the pieces of one into the other then takes billions of steps.' },
    { is: 'Lengths from 1 to 100,000', so: 'With that many pieces a lot of them have the same length.' },
  ],
  hints: [
    'If all pieces stood in a row by length, how would you find the top of the new tree? And the tops of both halves?',
    'Each tree already knows its own order. So you don\'t have to sort. How do two rows that are in order become one?',
    'Do you need new nodes at all? A tree can be unrolled so that everything hangs on the right, and that is a linked list. What is left to do with two such lists?',
  ],
  asks: {
    views: { trees: { type: 'tree', label: 'ours and theirs' }, joined: { type: 'tree', label: 'the new tree' } },
    *steps({ ours, theirs }) {
      const { cells, kids, roots } = bothTrees(ours, theirs), row = [...cells].sort((a, b) => a - b), shape = balanced(row.length), trees = (tone = {}) => ({ cells, kids, root: roots, tone })
      const level = (d) => range(0, row.length).filter((k) => shape.level[k] <= d), at = (x) => cells.indexOf(x)
      yield { say: 'We have four pieces, the others bring two. 150 occurs in both trees.', trees: trees({ now: [at(150), cells.lastIndexOf(150)] }), joined: { cells: [] } }
      yield { say: 'Two of the six are shorter than 180, three are not shorter. So 180 is the left middle one and goes on top.', trees: trees({ now: [at(180)] }), joined: standing(row, shape, level(0), { now: [2] }) }
      yield { say: 'Left of it belong both 150. The first of them goes on top, the other one on its right.', trees: trees({ now: [at(150), cells.lastIndexOf(150)], gone: [at(180)] }), joined: standing(row, shape, [0, 1, 2], { now: [0, 1] }) }
      yield { say: 'On the right are 210, 240 and 300, with 240 in the middle.', trees: trees({ now: [at(210), at(240), at(300)], gone: [at(150), cells.lastIndexOf(150), at(180)] }), joined: standing(row, shape, range(0, 6), { now: [3, 4, 5] }) }
      yield { say: 'All six pieces hang in one tree with three levels. Return its root.', trees: trees({ gone: range(0, 6) }), joined: standing(row, shape, range(0, 6), { good: range(0, 6) }) }
    },
  },
  hidden: [
    { name: 'Two empty trees', in: { ours: [], theirs: [] }, breaks: 'Asking for the middle of an empty row. Without any pieces the new tree is empty too.' },
    { name: 'Only the others have pieces', in: { ours: [], theirs: [10, null, 20, null, 30] }, breaks: 'Returning the other tree as it is. It is a search tree, but not the flat one that is asked for.', catches: ['Inserts one tree into the other'] },
    { name: 'The same lengths in both', in: { ours: [60, 30, 90], theirs: [60, 30, 90] }, breaks: 'Storing the lengths in a set. Three lengths occur twice, and all six pieces have to stay.', catches: ['Keeps equal lengths only once'] },
    { name: 'All of ours are shorter', in: { ours: [2, 1, 3], theirs: [50, 40, 70, null, null, 60] }, breaks: 'Stopping when one row is used up. All of the others still have to come.', catches: ['Forgets the rest of the longer row'] },
    { name: 'An even number', in: { ours: [500], theirs: [800] }, breaks: 'Taking the right one of the two in the middle. Then 800 would be on top.', catches: ['Takes the right middle'] },
    { name: 'Five pieces', in: { ours: [7, 4], theirs: [9, 5, 12] }, breaks: 'Filling the levels from the left. Then 9 would be on top, not the middle one, 7.', catches: ['Fills the levels from the left'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Losing pieces of equal length. With 200,000 pieces and 100,000 lengths most lengths occur more than once.', catches: ['Keeps equal lengths only once'] },
    { name: 'Largest size, two long branches', size: 200000, make: 'worst', breaks: 'A recursion down one branch of 100,000 pieces. Ours goes only to the left, theirs only to the right.', catches: ['Keeps equal lengths only once'] },
    { name: 'Largest size, nothing in common', size: 200000, make: (r, n) => { const half = Math.min(n >> 1, 50000); return { ours: treeFrom(range(1, half + 1), middleOf), theirs: treeFrom(range(half + 1, 2 * half + 1), (lo) => lo) } }, want: ({ ours, theirs }) => treeFrom(range(1, [...ours, ...theirs].filter((v) => v !== null).length + 1), middleOf), breaks: 'Stopping when the shorter row is used up. All pieces of the others are longer than all of ours.', catches: ['Forgets the rest of the longer row', 'Takes the right middle'] },
  ],
  random(r, n = r.int(0, 9)) {
    const a = n > 14 ? n >> 1 : r.int(Math.max(0, n - 7), Math.min(7, n)), most = n > 14 ? 100000 : r.pick([6, 20, 500])
    return { ours: treeFrom(rising(r, a, most), r.int), theirs: treeFrom(rising(r, n - a, most), r.int) }
  },
  worst: (n) => ({ ours: treeFrom(range(1, (n >> 1) + 1), (lo, hi) => hi), theirs: treeFrom(range(1, n - (n >> 1) + 1), (lo) => lo) }),

  approaches: [
    {
      id: 'collect-and-sort',
      name: 'Collect all pieces, sort and build',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'With n pieces in both trees together, collecting and building take n steps each. Sorting costs most, about 18 rounds over 200,000 pieces. The list holds all of them.',
      idea: [
        'Take every length out of both trees, in any order, and put them into one list. Sort it. Now the shape of the old trees no longer matters.',
        'The middle of the list goes on top. Left of it is a shorter list, right of it another one, and both are built in the same way. An empty list is an empty branch.',
      ],
      right: 'In the sorted list all pieces before a place are not longer, all behind it not shorter. So what goes to the left and to the right of the middle is right for a search tree, for each part anew. Every place of the list is the middle of exactly one part, therefore no piece is lost and none occurs twice, equal ones included.',
      use: 'When the trees are of moderate size. It would also work if the two were no search trees at all.',
      views: { trees: { type: 'tree', label: 'ours and theirs' }, row: { type: 'row', label: 'all pieces in one list', index: false }, joined: { type: 'tree', label: 'the new tree' } },
      *steps({ ours, theirs }) {
        const { cells, kids, roots } = bothTrees(ours, theirs), n = cells.length, taken = []
        for (const root of roots) for (const waiting = root === null ? [] : [root]; waiting.length;) {
          const i = waiting.pop()
          taken.push(i)
          for (const k of kids[i]) if (k !== null) waiting.push(k)
        }
        const row = cells.slice().sort((a, b) => a - b), shape = balanced(n), trees = { cells, kids, root: roots.filter((k) => k !== null) }, there = []
        yield { at: n ? 'take' : [], say: n ? `Take all ${n === 1 ? 'pieces, here only one,' : `${n} pieces`} out of the trees. The order does not matter yet.` : 'Both trees are empty, so there is nothing to take.', trees: { ...trees, tone: { now: range(0, n) } }, row: { cells: taken.map((i) => cells[i]) }, joined: { cells: [] } }
        yield { at: 'sort', say: 'Sort the list by length. From now on only this list counts.', trees: { ...trees, tone: { gone: range(0, n) } }, row: { cells: row } }
        const build = function* (lo, hi) {
          if (lo > hi) return
          const middle = middleOf(lo, hi), size = hi - lo + 1
          there.push(middle)
          yield { at: 'middle', say: size === 1 ? `${row[middle]} is alone in its part and has nothing below it.` : `The part from ${row[lo]} to ${row[hi]} has ${size} pieces. ${size % 2 ? 'The middle' : 'The left middle'} one is ${row[middle]}, so it comes on top.`, row: { cells: row, span: { part: [lo, hi] }, tone: { now: [middle], kept: there.filter((k) => k !== middle) } }, joined: standing(row, shape, there, { now: [middle] }) }
          yield* build(lo, middle - 1)
          yield* build(middle + 1, hi)
        }
        yield* build(0, n - 1)
        yield { at: 'done', say: n ? 'Every piece has been the middle of its part once. The tree is ready.' : 'The list is empty, and so is the new tree.', row: { cells: row, span: {}, tone: { good: range(0, n) } }, joined: standing(row, shape, there, { good: there }) }
        return treeFrom(row, middleOf)
      },
      code: {
        python: `
def join_bands(ours, theirs):
    pieces, waiting = [], [ours, theirs]
    while waiting:
        node = waiting.pop()
        if node:
            pieces.append(node.value)              #@ take
            waiting += [node.left, node.right]
    pieces.sort()                                  #@ sort

    def build(lo, hi):
        if lo > hi:
            return None
        middle = (lo + hi) // 2                    #@ middle
        root = TreeNode(pieces[middle])            #@ middle
        root.left = build(lo, middle - 1)
        root.right = build(middle + 1, hi)
        return root

    return build(0, len(pieces) - 1)               #@ done
`,
        js: `
function joinBands(ours, theirs) {
  const pieces = [], waiting = [ours, theirs];
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (node) {
      pieces.push(node.value);                     //@ take
      waiting.push(node.left, node.right);
    }
  }
  pieces.sort((a, b) => a - b);                    //@ sort

  function build(lo, hi) {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1;                 //@ middle
    const root = new TreeNode(pieces[middle]);     //@ middle
    root.left = build(lo, middle - 1);
    root.right = build(middle + 1, hi);
    return root;
  }

  return build(0, pieces.length - 1);              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode joinBands(TreeNode ours, TreeNode theirs) {
    List<Integer> pieces = new ArrayList<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    if (ours != null) waiting.push(ours);
    if (theirs != null) waiting.push(theirs);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      pieces.add(node.value);                      //@ take
      if (node.left != null) waiting.push(node.left);
      if (node.right != null) waiting.push(node.right);
    }
    Collections.sort(pieces);                      //@ sort
    return build(pieces, 0, pieces.size() - 1);    //@ done
  }

  static TreeNode build(List<Integer> pieces, int lo, int hi) {
    if (lo > hi) return null;
    int middle = (lo + hi) / 2;                    //@ middle
    TreeNode root = new TreeNode(pieces.get(middle));   //@ middle
    root.left = build(pieces, lo, middle - 1);
    root.right = build(pieces, middle + 1, hi);
    return root;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

TreeNode* build(vector<int>& pieces, int lo, int hi) {
  if (lo > hi) return nullptr;
  int middle = (lo + hi) / 2;                      //@ middle
  TreeNode* root = new TreeNode(pieces[middle]);   //@ middle
  root->left = build(pieces, lo, middle - 1);
  root->right = build(pieces, middle + 1, hi);
  return root;
}

TreeNode* joinBands(TreeNode* ours, TreeNode* theirs) {
  vector<int> pieces;
  vector<TreeNode*> waiting = {ours, theirs};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (node) {
      pieces.push_back(node->value);               //@ take
      waiting.push_back(node->left);
      waiting.push_back(node->right);
    }
  }
  sort(pieces.begin(), pieces.end());              //@ sort
  return build(pieces, 0, (int)pieces.size() - 1);   //@ done
}
`,
      },
    },
    {
      id: 'two-walks',
      name: 'Walk through both at once, the shorter one first',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the n pieces is put on a pile once, taken off once and built in once. No sorting, but the list of all pieces and the new nodes still need n places.',
      idea: [
        'Both trees are in order already, so sorting throws something away. A walk that always goes left first names the pieces of one tree from the shortest to the longest.',
        'Start such a walk in each tree. Each has a pile of nodes whose left side is open, and its next piece lies on top. Compare the two tops, take the shorter one and let only that walk go on.',
        'If one walk has ended, the other one gives all the rest. The list is in order from the beginning, and the tree is built over it as before, from the middle.',
      ],
      right: 'The top of each pile is the shortest piece of its tree that is still missing. So the shorter one of both tops is the shortest of all that are missing, and the list grows in order. With equal tops it does not matter which comes first, and the other one comes right after it.',
      use: 'When the old trees must stay as they are. The same two walks can also answer questions about both trees without building a new one.',
      views: { trees: { type: 'tree', label: 'ours and theirs, with the two next pieces' }, row: { type: 'row', label: 'all pieces by length', index: false }, joined: { type: 'tree', label: 'the new tree' } },
      *steps({ ours, theirs }) {
        const { cells, kids, roots } = bothTrees(ours, theirs), n = cells.length, piles = [[], []], row = [], taken = []
        const open = (pile, i) => { for (; i !== null; i = kids[i][0]) pile.push(i) }
        const trees = () => { const tops = piles.filter((p) => p.length).map((p) => p.at(-1)); return { cells, kids, root: roots.filter((k) => k !== null), tone: { gone: [...taken], now: tops, pair: piles.flat().filter((i) => !tops.includes(i)) } } }
        roots.forEach((root, p) => open(piles[p], root))
        const tops = piles.map((p) => (p.length ? cells[p.at(-1)] : null))
        yield { at: 'open', say: n ? `Go left in each tree as far as possible. ${tops[0] === null || tops[1] === null ? `One tree is empty, in the other one ${tops[0] ?? tops[1]} is the first piece.` : `The first pieces are ${tops[0]} and ${tops[1]}.`}` : 'Both trees are empty, so no walk begins.', trees: trees(), row: { cells: [] }, joined: { cells: [] } }
        while (piles[0].length || piles[1].length) {
          const [a, b] = piles.map((p) => p.at(-1)), side = a !== undefined && (b === undefined || cells[a] <= cells[b]) ? 0 : 1, i = piles[side].pop(), other = side ? a : b
          row.push(cells[i])
          taken.push(i)
          open(piles[side], kids[i][1])
          yield { at: ['shorter', 'take'], say: other === undefined ? `The other walk has ended, so take ${cells[i]}.` : cells[i] === cells[other] ? `Both next pieces are ${cells[i]}. Take ours first, and theirs follows.` : `${cells[i]} is shorter than ${cells[other]}. Take it from ${side ? 'their' : 'our'} tree, and only this walk goes on.`, trees: trees(), row: { cells: [...row], tone: { now: [row.length - 1] } } }
        }
        const shape = balanced(n), levels = n ? Math.max(...shape.level) : -1
        for (let d = 0; d <= levels; d++) {
          const there = range(0, n).filter((k) => shape.level[k] <= d), fresh = there.filter((k) => shape.level[k] === d)
          yield { at: 'middle', say: d === 0 ? `The list is complete. Its ${n % 2 ? 'middle' : 'left middle'} piece, ${row[fresh[0]]}, goes on top.` : `Level ${d + 1}: ${fresh.length === 1 ? `there is one part left, with ${row[fresh[0]]} in the middle.` : `the middles of the ${fresh.length} parts are ${fresh.map((k) => row[k]).join(', ')}.`}`, row: { cells: [...row], tone: { now: fresh, kept: there.filter((k) => shape.level[k] < d) } }, joined: standing(row, shape, there, { now: fresh }) }
        }
        yield { at: 'done', say: n ? 'All pieces have their place, and nothing had to be sorted.' : 'There are no pieces, so the new tree is empty.', row: { cells: [...row], tone: { good: range(0, n) } }, joined: standing(row, shape, range(0, n), { good: range(0, n) }) }
        return treeFrom(row, middleOf)
      },
      code: {
        python: `
def join_bands(ours, theirs):
    def open_way(pile, node):
        while node:
            pile.append(node)
            node = node.left

    a, b, pieces = [], [], []
    open_way(a, ours)                              #@ open
    open_way(b, theirs)                            #@ open
    while a or b:
        pile = a if not b or a and a[-1].value <= b[-1].value else b   #@ shorter
        node = pile.pop()                          #@ take
        pieces.append(node.value)                  #@ take
        open_way(pile, node.right)                 #@ take

    def build(lo, hi):
        if lo > hi:
            return None
        middle = (lo + hi) // 2                    #@ middle
        root = TreeNode(pieces[middle])            #@ middle
        root.left = build(lo, middle - 1)
        root.right = build(middle + 1, hi)
        return root

    return build(0, len(pieces) - 1)               #@ done
`,
        js: `
function joinBands(ours, theirs) {
  const a = [], b = [], pieces = [];
  const top = pile => pile[pile.length - 1].value;

  function openWay(pile, node) {
    for (; node; node = node.left) pile.push(node);
  }

  function build(lo, hi) {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1;                 //@ middle
    const root = new TreeNode(pieces[middle]);     //@ middle
    root.left = build(lo, middle - 1);
    root.right = build(middle + 1, hi);
    return root;
  }

  openWay(a, ours);                                //@ open
  openWay(b, theirs);                              //@ open
  while (a.length > 0 || b.length > 0) {
    const pile = b.length === 0 || (a.length > 0 && top(a) <= top(b)) ? a : b;   //@ shorter
    const node = pile.pop();                       //@ take
    pieces.push(node.value);                       //@ take
    openWay(pile, node.right);                     //@ take
  }
  return build(0, pieces.length - 1);              //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode joinBands(TreeNode ours, TreeNode theirs) {
    Deque<TreeNode> a = new ArrayDeque<>(), b = new ArrayDeque<>();
    List<Integer> pieces = new ArrayList<>();
    openWay(a, ours);                              //@ open
    openWay(b, theirs);                            //@ open
    while (!a.isEmpty() || !b.isEmpty()) {
      boolean first = b.isEmpty() || !a.isEmpty() && a.peek().value <= b.peek().value;   //@ shorter
      Deque<TreeNode> pile = first ? a : b;        //@ shorter
      TreeNode node = pile.pop();                  //@ take
      pieces.add(node.value);                      //@ take
      openWay(pile, node.right);                   //@ take
    }
    return build(pieces, 0, pieces.size() - 1);    //@ done
  }

  static void openWay(Deque<TreeNode> pile, TreeNode node) {
    for (; node != null; node = node.left) pile.push(node);
  }

  static TreeNode build(List<Integer> pieces, int lo, int hi) {
    if (lo > hi) return null;
    int middle = (lo + hi) / 2;                    //@ middle
    TreeNode root = new TreeNode(pieces.get(middle));   //@ middle
    root.left = build(pieces, lo, middle - 1);
    root.right = build(pieces, middle + 1, hi);
    return root;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void openWay(vector<TreeNode*>& pile, TreeNode* node) {
  for (; node; node = node->left) pile.push_back(node);
}

TreeNode* build(vector<int>& pieces, int lo, int hi) {
  if (lo > hi) return nullptr;
  int middle = (lo + hi) / 2;                      //@ middle
  TreeNode* root = new TreeNode(pieces[middle]);   //@ middle
  root->left = build(pieces, lo, middle - 1);
  root->right = build(pieces, middle + 1, hi);
  return root;
}

TreeNode* joinBands(TreeNode* ours, TreeNode* theirs) {
  vector<TreeNode*> a, b;
  vector<int> pieces;
  openWay(a, ours);                                //@ open
  openWay(b, theirs);                              //@ open
  while (!a.empty() || !b.empty()) {
    bool first = b.empty() || (!a.empty() && a.back()->value <= b.back()->value);   //@ shorter
    vector<TreeNode*>& pile = first ? a : b;       //@ shorter
    TreeNode* node = pile.back();                  //@ take
    pile.pop_back();                               //@ take
    pieces.push_back(node->value);                 //@ take
    openWay(pile, node->right);                    //@ take
  }
  return build(pieces, 0, (int)pieces.size() - 1);   //@ done
}
`,
      },
    },
    {
      id: 'same-nodes-again',
      name: 'Unroll both into chains and use the same nodes',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Each turn brings one more piece into the chain, so there are fewer than n turns. Joining the chains and building take n steps each. No list and no new pieces, only the recursion of about 18 levels.',
      idea: [
        'A tree in which nothing hangs on the left is a linked list, in order. Every tree can be brought into this form: if a piece has a left one below it, turn the two, so that the left one goes up and the other hangs on its right. What was between them goes over.',
        'Two such chains are joined like any two linked lists, the shorter one first. Count the pieces while doing so.',
        'Then build the tree from left to right out of the chain. The number of pieces says how many belong on the left. Build these first, take the next one from the chain as the top, and then build the right side.',
      ],
      right: 'A turn does not change the order from left to right, and it ends with one piece more on the way down to the right. So after fewer than n turns the chain is complete and in order. When a part is built, the chain begins with its first piece. The left side uses up exactly as many as it has, so the next one is the top.',
      use: 'When there is little room and nobody needs the old trees any more. They are gone afterwards.',
      views: { trees: { type: 'tree', label: 'the two trees on their way to chains' }, row: { type: 'row', label: 'the joined chain', index: false }, joined: { type: 'tree', label: 'the new tree' } },
      *steps({ ours, theirs }) {
        const { cells, kids, roots } = bothTrees(ours, theirs), n = cells.length, heads = [...roots], ready = [], gone = []
        const trees = (tone = {}) => ({ cells, kids: kids.map((two) => [...two]), root: heads.filter((k) => k !== null), tone: { kept: [...ready].filter((i) => !(tone.now ?? []).includes(i)), ...tone } })
        if (!n) yield { at: [], say: 'Both trees are empty, so there is nothing to unroll.', trees: { cells: [] }, row: { cells: [] }, joined: { cells: [] } }
        for (const t of [0, 1]) {
          let end = null, root = heads[t]
          while (root !== null) {
            const up = kids[root][0]
            if (up !== null) {
              const between = kids[up][1]
              kids[root][0] = between
              kids[up][1] = root
              if (end === null) heads[t] = up
              else kids[end][1] = up
              yield { at: 'turn', say: `${cells[up]} hangs on the left of ${cells[root]}. Turn them: ${cells[up]} goes up, ${cells[root]} hangs on its right${between === null ? '' : `, and ${cells[between]} changes over to ${cells[root]}`}.`, trees: trees({ now: [up, root], ...(between === null ? {} : { pair: [between] }) }), row: { cells: [] }, joined: { cells: [] } }
              root = up
            } else {
              ready.push(root)
              yield { at: 'hook', say: `${cells[root]} has nothing on its left. So it is the next piece of ${t ? 'their' : 'our'} chain.`, trees: trees({ now: [root] }), row: { cells: [] }, joined: { cells: [] } }
              end = root
              root = kids[root][1]
            }
          }
        }
        const chain = [], row = [], fronts = [...heads]
        while (fronts[0] !== null || fronts[1] !== null) {
          const [a, b] = fronts, side = b === null || (a !== null && cells[a] <= cells[b]) ? 0 : 1, i = fronts[side], other = fronts[1 - side]
          fronts[side] = kids[i][1]
          chain.push(i)
          row.push(cells[i])
          gone.push(i)
          yield { at: [side ? 'theirs' : 'ours', 'count'], say: other === null ? `The other chain has ended, so ${cells[i]} follows.` : cells[i] === cells[other] ? `Both chains begin with ${cells[i]}. Take ours first.` : `${cells[i]} is shorter than ${cells[other]}, so it comes next.`, vars: { count: row.length }, trees: trees({ kept: ready.filter((k) => !gone.includes(k)), gone: [...gone] }), row: { cells: [...row], tone: { now: [row.length - 1] } } }
        }
        const shape = balanced(n), there = []
        const build = function* (size, first) {
          if (!size) return
          const few = (size - 1) >> 1, k = first + few
          yield* build(few, first)
          there.push(k)
          yield { at: 'place', say: size === 1 ? `${row[k]} is next in the chain. It is alone in its part and has nothing below it.` : `${row[k]} is next in the chain. ${few ? `Its left side of ${few} is ready, so it is the top` : 'Nothing belongs on its left, so it is at once the top'} of a part of ${size}.`, vars: { size }, row: { cells: [...row], tone: { gone: there.filter((i) => i !== k), now: [k] } }, joined: standing(row, shape, there, { now: [k] }) }
          yield* build(size - 1 - few, k + 1)
        }
        yield* build(n, 0)
        yield { at: 'done', say: n ? 'The chain is used up, and the top of the whole part is the root.' : 'The new tree is empty as well.', row: { cells: [...row], tone: { good: range(0, n) } }, joined: standing(row, shape, there, { good: there }) }
        return treeFrom(row, middleOf)
      },
      code: {
        python: `
def join_bands(ours, theirs):
    def unroll(root):
        start = end = TreeNode(0)
        while root:
            up = root.left
            if up:
                root.left, up.right = up.right, root   #@ turn
                root = up                          #@ turn
            else:
                end.right = end = root             #@ hook
                root = root.right                  #@ hook
        return start.right

    def build(size):
        nonlocal unread
        if size == 0:
            return None
        few = (size - 1) // 2
        left = build(few)
        root, unread = unread, unread.right        #@ place
        root.left = left                           #@ place
        root.right = build(size - 1 - few)
        return root

    a, b, count = unroll(ours), unroll(theirs), 0
    start = end = TreeNode(0)
    while a or b:
        if not b or a and a.value <= b.value:
            end.right, a = a, a.right              #@ ours
        else:
            end.right, b = b, b.right              #@ theirs
        end = end.right                            #@ count
        count += 1                                 #@ count
    unread = start.right
    return build(count)                            #@ done
`,
        js: `
function unroll(root) {
  const start = new TreeNode(0);
  let end = start;
  while (root) {
    const up = root.left;
    if (up) {
      root.left = up.right;                        //@ turn
      up.right = root;                             //@ turn
      root = up;                                   //@ turn
    } else {
      end.right = root;                            //@ hook
      end = root;                                  //@ hook
      root = root.right;                           //@ hook
    }
  }
  return start.right;
}

function joinBands(ours, theirs) {
  const start = new TreeNode(0);
  let a = unroll(ours), b = unroll(theirs), end = start, count = 0;
  while (a || b) {
    if (!b || (a && a.value <= b.value)) {
      end.right = a;                               //@ ours
      a = a.right;                                 //@ ours
    } else {
      end.right = b;                               //@ theirs
      b = b.right;                                 //@ theirs
    }
    end = end.right;                               //@ count
    count++;                                       //@ count
  }
  let unread = start.right;

  function build(size) {
    if (size === 0) return null;
    const few = (size - 1) >> 1, left = build(few);
    const root = unread;                           //@ place
    unread = unread.right;                         //@ place
    root.left = left;                              //@ place
    root.right = build(size - 1 - few);
    return root;
  }

  return build(count);                             //@ done
}
`,
        java: `
class Solution {
  static TreeNode unread;

  static TreeNode joinBands(TreeNode ours, TreeNode theirs) {
    TreeNode a = unroll(ours), b = unroll(theirs), start = new TreeNode(0), end = start;
    int count = 0;
    while (a != null || b != null) {
      if (b == null || a != null && a.value <= b.value) {
        end.right = a;                             //@ ours
        a = a.right;                               //@ ours
      } else {
        end.right = b;                             //@ theirs
        b = b.right;                               //@ theirs
      }
      end = end.right;                             //@ count
      count++;                                     //@ count
    }
    unread = start.right;
    return build(count);                           //@ done
  }

  static TreeNode unroll(TreeNode root) {
    TreeNode start = new TreeNode(0), end = start;
    while (root != null) {
      TreeNode up = root.left;
      if (up != null) {
        root.left = up.right;                      //@ turn
        up.right = root;                           //@ turn
        root = up;                                 //@ turn
      } else {
        end.right = root;                          //@ hook
        end = root;                                //@ hook
        root = root.right;                         //@ hook
      }
    }
    return start.right;
  }

  static TreeNode build(int size) {
    if (size == 0) return null;
    int few = (size - 1) / 2;
    TreeNode left = build(few);
    TreeNode root = unread;                        //@ place
    unread = unread.right;                         //@ place
    root.left = left;                              //@ place
    root.right = build(size - 1 - few);
    return root;
  }
}
`,
        cpp: `
TreeNode* unroll(TreeNode* root) {
  TreeNode start(0), *end = &start;
  while (root) {
    TreeNode* up = root->left;
    if (up) {
      root->left = up->right;                      //@ turn
      up->right = root;                            //@ turn
      root = up;                                   //@ turn
    } else {
      end->right = root;                           //@ hook
      end = root;                                  //@ hook
      root = root->right;                          //@ hook
    }
  }
  return start.right;
}

TreeNode* build(int size, TreeNode*& unread) {
  if (size == 0) return nullptr;
  int few = (size - 1) / 2;
  TreeNode* left = build(few, unread);
  TreeNode* root = unread;                         //@ place
  unread = unread->right;                          //@ place
  root->left = left;                               //@ place
  root->right = build(size - 1 - few, unread);
  return root;
}

TreeNode* joinBands(TreeNode* ours, TreeNode* theirs) {
  TreeNode *a = unroll(ours), *b = unroll(theirs), start(0), *end = &start;
  int count = 0;
  while (a || b) {
    if (!b || (a && a->value <= b->value)) {
      end->right = a;                              //@ ours
      a = a->right;                                //@ ours
    } else {
      end->right = b;                              //@ theirs
      b = b->right;                                //@ theirs
    }
    end = end->right;                              //@ count
    count++;                                       //@ count
  }
  TreeNode* unread = start.right;
  return build(count, unread);                     //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Inserts one tree into the other',
      js: `
function joinBands(ours, theirs) {
  if (!ours) return theirs;
  const waiting = [theirs];
  while (waiting.length) {
    const node = waiting.pop();
    if (!node) continue;
    waiting.push(node.right, node.left);
    for (let at = ours; ;) {
      const side = node.value < at.value ? 'left' : 'right';
      if (!at[side]) { at[side] = new TreeNode(node.value); break; }
      at = at[side];
    }
  }
  return ours;
}
`,
    },
    {
      name: 'Takes the right middle',
      js: `
function joinBands(ours, theirs) {
  const pieces = [], waiting = [ours, theirs];
  while (waiting.length) {
    const node = waiting.pop();
    if (node) { pieces.push(node.value); waiting.push(node.left, node.right); }
  }
  pieces.sort((a, b) => a - b);
  const build = (lo, hi) => {
    if (lo > hi) return null;
    const middle = (lo + hi + 1) >> 1, root = new TreeNode(pieces[middle]);
    root.left = build(lo, middle - 1);
    root.right = build(middle + 1, hi);
    return root;
  };
  return build(0, pieces.length - 1);
}
`,
    },
    {
      name: 'Keeps equal lengths only once',
      js: `
function joinBands(ours, theirs) {
  const all = new Set(), waiting = [ours, theirs];
  while (waiting.length) {
    const node = waiting.pop();
    if (node) { all.add(node.value); waiting.push(node.left, node.right); }
  }
  const pieces = [...all].sort((a, b) => a - b);
  const build = (lo, hi) => {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1, root = new TreeNode(pieces[middle]);
    root.left = build(lo, middle - 1);
    root.right = build(middle + 1, hi);
    return root;
  };
  return build(0, pieces.length - 1);
}
`,
    },
    {
      name: 'Forgets the rest of the longer row',
      js: `
function joinBands(ours, theirs) {
  const inOrder = root => {
    const row = [], waiting = [];
    for (let node = root; node || waiting.length;) {
      for (; node; node = node.left) waiting.push(node);
      node = waiting.pop();
      row.push(node.value);
      node = node.right;
    }
    return row;
  };
  const a = inOrder(ours), b = inOrder(theirs), pieces = [];
  let i = 0, j = 0;
  if (!a.length || !b.length) pieces.push(...(a.length ? a : b));
  while (i < a.length && j < b.length) pieces.push(a[i] <= b[j] ? a[i++] : b[j++]);
  const build = (lo, hi) => {
    if (lo > hi) return null;
    const middle = (lo + hi) >> 1, root = new TreeNode(pieces[middle]);
    root.left = build(lo, middle - 1);
    root.right = build(middle + 1, hi);
    return root;
  };
  return build(0, pieces.length - 1);
}
`,
    },
    {
      name: 'Fills the levels from the left',
      js: `
function joinBands(ours, theirs) {
  const pieces = [], waiting = [ours, theirs];
  while (waiting.length) {
    const node = waiting.pop();
    if (node) { pieces.push(node.value); waiting.push(node.left, node.right); }
  }
  pieces.sort((a, b) => a - b);
  const build = (lo, hi) => {
    const size = hi - lo + 1;
    if (size < 1) return null;
    let full = 1;
    while (2 * full + 1 <= size) full = 2 * full + 1;
    const half = (full - 1) / 2, last = size - full;
    const middle = lo + half + Math.min(last, half + 1), root = new TreeNode(pieces[middle]);
    root.left = build(lo, middle - 1);
    root.right = build(middle + 1, hi);
    return root;
  };
  return build(0, pieces.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Inserting the pieces of one tree into the other', text: 'The result is a search tree, but its shape depends on the order of inserting. In the worst case it is one branch with 200,000 pieces, and the inserting alone takes billions of steps.', wrong: 'Inserts one tree into the other', shows: { ours: [20, 10], theirs: [40, 30] } },
    { title: 'Rounding the middle up', text: 'With an even number there are two in the middle. The task wants the left one in every part, not only on top. Half of `lo + hi`, rounded down, is always the left one.', wrong: 'Takes the right middle', shows: { ours: [500], theirs: [800] } },
    { title: 'Losing equal pieces', text: 'A set keeps each length once. But two pieces of 75 seconds are still two pieces, in one tree or in both.', wrong: 'Keeps equal lengths only once', shows: { ours: [75, null, 90], theirs: [75] } },
    { title: 'Stopping when one walk has ended', text: 'The loop has to go on while any of the two has something left. The rest of the other tree needs no more comparing, but it still has to be taken.', wrong: 'Forgets the rest of the longer row', shows: { ours: [8, 5], theirs: [30, 25, 35] } },
    { title: 'A recursion through the old trees', text: 'One branch may be 100,000 pieces deep, and many languages stop long before. Use a pile of your own for the walk. Only the building of the flat tree, about 18 levels deep, may call itself.' },
  ],
  questions: [
    { q: 'Why not insert the smaller tree into the larger one?', a: 'If both are balanced and one is tiny, that is a good way: each insert costs only the height. But then the tree needs turns to stay balanced, and its shape is not the one asked for here.' },
    { q: 'Is sorting so much slower than joining two rows?', a: 'For 200,000 numbers the difference is small in practice. It matters when the pieces do not fit into memory or when comparing is expensive, such as for long texts.' },
    { q: 'Why does the left side have (size - 1) / 2 pieces?', a: 'One piece goes on top, the others are shared. If their number is odd, the right side gets one more, because the left middle is on top. Rounding down does exactly that.' },
    { q: 'How often is a piece turned while a tree is unrolled?', a: 'Each turn brings one piece onto the way down to the right, and it never leaves it again. So there are at most n - 1 turns, no matter how the tree looked.' },
    { q: 'How do I join more than two trees?', a: 'Unroll all of them and join the chains in pairs, or keep the first piece of each chain in a heap. With k trees and n pieces that takes about n · log k steps.' },
  ],
  related: ['balanced-search-tree-from-a-sorted-list', 'merge-two-sorted-linked-lists', 'step-through-a-search-tree', 'turn-a-tree-at-a-node'],
}
