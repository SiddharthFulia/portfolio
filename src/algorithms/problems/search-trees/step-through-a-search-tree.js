// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// Rising numbers as a search tree, level by level. top(lo, hi) says which place of a part comes on top.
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
// The first value that stands on the wrong side of a node above it
const misplaced = (cells) => {
  const kids = kidsOf(cells), waiting = cells.length ? [[0, -Infinity, Infinity]] : []
  for (const [i, low, high] of waiting) {
    if (cells[i] <= low || cells[i] >= high) return cells[i]
    const [l, r] = kids[i]
    if (l !== null) waiting.push([l, low, cells[i]])
    if (r !== null) waiting.push([r, cells[i], high])
  }
  return undefined
}
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }
const nodesOf = (cells) => cells.filter((x) => x !== null).length

export default {
  rank: 278,
  title: 'Step through a search tree in order',
  known: ['tree iterator', 'lazy traversal'],
  also: ['binary search tree iterator', 'BST iterator', 'next smallest value one at a time'],
  level: 'medium',
  sections: ['design'],
  tags: ['tree', 'stack', 'design', 'depth-first search'],
  topics: ['bst', 'stacks', 'trees'],
  about: 'Build a walker that names the values of a search tree one at a time, from the smallest on, and stops whenever you like.',

  task: [
    'At a prize-giving the results are read out one by one, the lowest first. They are kept in a search tree, with smaller results on the left of a node and larger ones on the right. The speaker may stop after any of them.',
    'Build the class `TreeWalker`. It gets the `root` of the tree. `next()` returns the lowest result that was not read out yet. `hasMore()` returns true if there is still one, and changes nothing. `next` is only called while there are results left. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    kind: 'class',
    name: 'TreeWalker',
    takes: {
      root: { type: 'tree', label: 'Search tree, level by level', min: 0, max: 1000000000, least: 0, upTo: 50000, most: 9 },
      calls: { type: 'calls', label: 'Calls, one after the other', least: 1, upTo: 50000, most: 12 },
    },
    does: { next: { gives: 'int' }, hasMore: { gives: 'bool' } },
    valid({ root, calls }) {
      const odd = misplaced(root), n = nodesOf(root)
      if (odd !== undefined) return `Search tree: ${odd} is in the wrong place. Smaller values belong on the left, larger ones on the right.`
      return calls.filter(([verb]) => verb === 'next').length > n ? `The tree has only ${n} values, so next cannot be called more often than that.` : undefined
    },
  },
  examples: [
    { in: { root: [25, 11, 40, 6, 18, 33, null, null, null, 14], calls: [['next'], ['next'], ['next'], ['hasMore'], ['next'], ['next']] }, out: [6, 11, 14, true, 18, 25], why: 'In rising order the results are 6, 11, 14, 18, 25, 33, 40. After 25 the speaker stops, so 33 and 40 are never needed.' },
    { in: { root: [7], calls: [['hasMore'], ['next'], ['hasMore']] }, out: [true, 7, false], why: 'After the only result there is nothing more.' },
    { in: { root: [], calls: [['hasMore']] }, out: [false], why: 'An empty tree has no results at all.' },
  ],
  limits: [
    { is: '0 to 50,000 nodes', so: 'Holding a second copy of all values costs memory for 50,000 numbers, even if the speaker stops after three.' },
    { is: '1 to 50,000 calls', so: 'If every call searched all nodes for the next value, that could be 2.5 billion steps.' },
    { is: 'At most 500 levels', so: 'One way from the root to a leaf has 500 nodes at most. To remember such a way takes little room.', met: ({ root }) => height(root) === 500 },
  ],
  hints: [
    'If you read the tree from left to right in one go, the values come in the right order. What has to be remembered so that you can stop in the middle and go on later?',
    'Before the first call you walk down to the smallest value. Which nodes do you pass on the way, and when is each of them due?',
    'After a value was read out, the next one is either in the right part of its node or it is a node that already waits. When is it which?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'results' }, said: { type: 'row', label: 'read out so far', index: false } },
    *steps({ root: cells }) {
      const order = [6, 11, 14, 18, 25, 33, 40], places = (list) => list.map((x) => cells.indexOf(x))
      const draw = (say, n, tone = {}, vars = {}) => ({ say, vars, tree: { cells, tone: { kept: places(order.slice(0, n)), ...tone } }, said: { cells: order.slice(0, n), tone: { good: n ? [n - 1] : [] } } })
      yield draw('The results hang in a search tree. The speaker wants them one at a time, the lowest first.', 0)
      yield draw('The first next() has to return 6, the lowest of all.', 1, { good: places([6]) }, { answer: 6 })
      yield draw('Two more calls return 11 and 14. Each call goes on where the last one stopped.', 3, { good: places([14]) }, { answer: 14 })
      yield draw('hasMore() says true, because results are left. It must not use one up: the next value is still 18.', 3, { pair: places([18]) }, { answer: true })
      yield draw('Returning 25 now because it is the root would be wrong. The 18 is lower and was not read out yet.', 3, { bad: places([25]), pair: places([18]) })
      yield draw('After 18 and 25 the speaker stops. Best would be a walker that has not touched 33 and 40 at all.', 5, { good: places([25]), gone: places([33, 40]) }, { answer: 25 })
    },
  },
  cases: [
    { name: 'All results, then nothing more', in: { root: [4, 2, 6, 1, 3, 5, 7], calls: [...Array(7).fill(['next']), ['hasMore']] } },
    { name: 'Asking twice changes nothing', in: { root: [4, 2, 6], calls: [['hasMore'], ['hasMore'], ['next'], ['hasMore'], ['hasMore'], ['next']] } },
    { name: 'A branch to the right', in: { root: [1, null, 2, null, 3], calls: [['next'], ['hasMore'], ['next'], ['next'], ['hasMore']] } },
    { name: 'A branch to the left', in: { root: [3, 2, null, 1], calls: [['next'], ['next'], ['hasMore'], ['next'], ['hasMore']] } },
    { name: 'A left branch below a right child', in: { root: [2, null, 9, 7, null, 5], calls: [['next'], ['next'], ['next'], ['hasMore'], ['next'], ['hasMore']] } },
    { name: 'A zigzag', in: { root: [10, 1, null, null, 8, 3, null, null, 6], calls: [['next'], ['next'], ['next'], ['next'], ['next'], ['hasMore']] } },
    { name: 'Smallest and largest value', in: { root: [5, 0, 1000000000], calls: [['next'], ['next'], ['next']] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 12)) {
    let x = 0, left = n > 12 ? n : r.int(0, 9)
    const sorted = r.list(left, () => { x += r.int(1, 8); return x })
    return { root: treeFrom(sorted, r.int), calls: r.list(n, () => (left && r.chance(0.8) ? (left--, ['next']) : ['hasMore'])) }
  },
  // The largest values form a branch of up to 484 nodes, the rest hangs below it in 16 levels
  worst(n) {
    const long = Math.min(484, n >> 3)
    return { root: treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), calls: Array(n).fill(['next']) }
  },

  approaches: [
    {
      id: 'write-all-down-first',
      name: 'Write all values down before the first call',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n nodes and n calls. All the work is done at the start, and after that a call takes one step. The list holds every value a second time, also those that nobody asks for.',
      idea: [
        'When the walker is made, read the tree from left to right and write all values into a list. In a search tree they come out in rising order.',
        'Keep the place of the next value. `next` returns the value at this place and moves on by one. `hasMore` asks whether the place is still inside the list.',
      ],
      right: 'The list holds every value once and rises from the front to the end. The place moves by one with each `next` and only with that. So each call gives the lowest value that was not given yet.',
      use: 'When the tree is small, or when it is certain that all values will be read. It also protects you if the tree changes in the meantime.',
      views: { tree: { type: 'tree', label: 'tree' }, values: { type: 'row', label: 'all values, written down at the start' } },
      *steps({ root: cells, calls }) {
        const kids = kidsOf(cells), order = [], out = []
        const read = (i) => { if (i !== null) { read(kids[i][0]); order.push(i); read(kids[i][1]) } }
        read(cells.length ? 0 : null)
        let place = 0
        const range = (n) => Array.from({ length: n }, (_, i) => i)
        const draw = (at, say, vars, tone, row) => ({ at, say, vars, tree: { cells, tone }, values: { cells: order.map((i) => cells[i]), at: { place }, tone: row } })
        yield draw('begin', order.length ? `The values are to be named from the smallest on. Read the whole tree from left to right first: ${order.length} ${order.length === 1 ? 'value' : 'values'}. The next one stands at place 0.` : 'The tree is empty, so the list is empty as well.', { place }, { now: order }, {})
        for (const [verb] of calls) {
          if (verb === 'next') {
            const i = order[place]
            out.push(cells[i])
            place++
            yield draw('next', `next: at place ${place - 1} stands ${cells[i]}. Return it and move on to place ${place}.`, { place, answer: cells[i] }, { kept: order.slice(0, place - 1), good: [i] }, { gone: range(place - 1), good: [place - 1] })
          } else {
            const more = place < order.length
            out.push(more)
            yield draw('more', more ? `hasMore: place ${place} is still inside the list, so the answer is true. The place stays where it is.` : `hasMore: place ${place} is behind the end of the list, so the answer is false.`, { place, answer: more }, { kept: order.slice(0, place) }, { gone: range(place), pair: more ? [place] : [] })
          }
        }
        const unused = order.length - place
        yield draw([], unused ? `No more calls. ${unused} of the ${order.length} values ${unused === 1 ? 'was' : 'were'} written down for nothing.` : 'No more calls. Every value was used.', { place }, { kept: order.slice(0, place), gone: order.slice(place) }, { gone: range(order.length) })
        return out
      },
      code: {
        python: `
class TreeWalker:
    def __init__(self, root):
        self.values = []                       #@ begin
        self.place = 0                         #@ begin
        self.read(root)                        #@ begin

    def next(self):
        value = self.values[self.place]        #@ next
        self.place += 1                        #@ next
        return value

    def has_more(self):
        return self.place < len(self.values)   #@ more

    def read(self, node):
        if node:
            self.read(node.left)
            self.values.append(node.value)
            self.read(node.right)
`,
        js: `
class TreeWalker {
  constructor(root) {
    this.values = [];                        //@ begin
    this.place = 0;                          //@ begin
    this.read(root);                         //@ begin
  }
  next() {
    return this.values[this.place++];        //@ next
  }
  hasMore() {
    return this.place < this.values.length;  //@ more
  }
  read(node) {
    if (!node) return;
    this.read(node.left);
    this.values.push(node.value);
    this.read(node.right);
  }
}
`,
        java: `
import java.util.*;

class TreeWalker {
  private final List<Integer> values = new ArrayList<>();   //@ begin
  private int place = 0;                                    //@ begin

  TreeWalker(TreeNode root) {
    read(root);                                             //@ begin
  }

  int next() {
    return values.get(place++);                             //@ next
  }

  boolean hasMore() {
    return place < values.size();                           //@ more
  }

  private void read(TreeNode node) {
    if (node == null) return;
    read(node.left);
    values.add(node.value);
    read(node.right);
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class TreeWalker {
  vector<int> values;                      //@ begin
  int place = 0;                           //@ begin

  void read(TreeNode* node) {
    if (!node) return;
    read(node->left);
    values.push_back(node->value);
    read(node->right);
  }

 public:
  TreeWalker(TreeNode* root) {
    read(root);                            //@ begin
  }

  int next() {
    return values[place++];                //@ next
  }

  bool hasMore() {
    return place < (int)values.size();     //@ more
  }
};
`,
      },
    },
    {
      id: 'search-from-the-root',
      name: 'Remember only the last value, search the next',
      time: 'O(n · h)', space: 'O(1)',
      growth: false,
      cost: 'For n calls in a tree with h levels. Each call walks down from the root again, one comparison per level. Only one number is remembered between the calls.',
      idea: [
        'The tree itself knows the order. It is enough to remember the last value, call it `last`. The next one is the smallest value that is larger than `last`.',
        'To find it, walk down from the root. If a node is larger than `last`, it is a candidate, and something closer can only be on its left. If it is not larger, go to the right.',
        'No value is below 0. So before the first call `last` is -1, which is smaller than all of them.',
      ],
      right: 'All values up to `last` were named already, all larger ones were not. So the smallest of the larger ones is the next in the order. The walk finds it, because each turn leaves out only values that are not larger than `last` or are further away than the candidate.',
      use: 'When no memory is to spare, or when the tree changes between the calls. A walker that holds nodes would get into trouble then, this one would not.',
      views: { tree: { type: 'tree', label: 'tree' }, said: { type: 'row', label: 'named so far', index: false } },
      *steps({ root: cells, calls }) {
        const kids = kidsOf(cells), out = [], said = [], done = []
        let last = -1
        const draw = (at, say, vars, tone) => ({ at, say, vars: { last, ...vars }, tree: { cells, tone: { kept: done, ...tone } }, said: { cells: said, tone: { good: at === 'next' ? [said.length - 1] : [] } } })
        const after = () => { const way = []; let node = cells.length ? 0 : null, best = null; while (node !== null) { way.push(node); if (cells[node] > last) { best = node; node = kids[node][0] } else node = kids[node][1] } return { way, best } }
        yield draw('begin', 'Name the values from the smallest on, but note only the last one that was named. None was yet, so last is -1, smaller than all.', {}, {})
        for (const [verb] of calls) {
          const { way, best } = after(), list = way.map((i) => cells[i]).join(', ')
          if (verb === 'next') {
            const skip = cells.flatMap((x, i) => (x === null || way.includes(i) || done.includes(i) ? [] : [i]))
            yield draw('walk', `next: from the root ${last < 0 ? 'down' : 'again'}, look for the smallest value above ${last}. The way is ${list}.${skip.length ? ' On the right of a larger value all is larger still.' : ''}`, {}, { now: way, gone: skip })
            const old = last
            last = cells[best]
            out.push(last); said.push(last)
            yield draw('next', `Of these, ${last} is the last one that is larger than ${old}, so it is the closest. Return it and note it as last.`, { answer: last }, { good: [best] })
            done.push(best)
          } else {
            out.push(best !== null)
            yield draw('more', best === null ? `hasMore: no value is larger than ${last}. The answer is false.` : `hasMore: a value above ${last} exists, ${cells[best]}. The answer is true, and last stays ${last}.`, { answer: best !== null }, { pair: best === null ? [] : [best] })
          }
        }
        return out
      },
      code: {
        python: `
class TreeWalker:
    def __init__(self, root):
        self.root = root
        self.last = -1                         #@ begin

    def next(self):
        self.last = self.after(self.last)      #@ next
        return self.last                       #@ next

    def has_more(self):
        return self.after(self.last) != -1     #@ more

    def after(self, x):
        best = -1
        node = self.root                       #@ walk
        while node:
            if node.value > x:                 #@ walk
                best = node.value
                node = node.left
            else:
                node = node.right
        return best
`,
        js: `
class TreeWalker {
  constructor(root) {
    this.root = root;
    this.last = -1;                      //@ begin
  }
  next() {
    this.last = this.after(this.last);   //@ next
    return this.last;                    //@ next
  }
  hasMore() {
    return this.after(this.last) !== -1; //@ more
  }
  after(x) {
    let best = -1, node = this.root;     //@ walk
    while (node) {
      if (node.value > x) {              //@ walk
        best = node.value;
        node = node.left;
      } else {
        node = node.right;
      }
    }
    return best;
  }
}
`,
        java: `
class TreeWalker {
  private final TreeNode root;
  private int last = -1;               //@ begin

  TreeWalker(TreeNode root) {
    this.root = root;
  }

  int next() {
    last = after(last);                //@ next
    return last;                       //@ next
  }

  boolean hasMore() {
    return after(last) != -1;          //@ more
  }

  private int after(int x) {
    int best = -1;
    TreeNode node = root;              //@ walk
    while (node != null) {
      if (node.value > x) {            //@ walk
        best = node.value;
        node = node.left;
      } else {
        node = node.right;
      }
    }
    return best;
  }
}
`,
        cpp: `
class TreeWalker {
  TreeNode* root;
  int last = -1;                       //@ begin

  int after(int x) {
    int best = -1;
    TreeNode* node = root;             //@ walk
    while (node) {
      if (node->value > x) {           //@ walk
        best = node->value;
        node = node->left;
      } else {
        node = node->right;
      }
    }
    return best;
  }

 public:
  TreeWalker(TreeNode* root) : root(root) {}

  int next() {
    last = after(last);                //@ next
    return last;                       //@ next
  }

  bool hasMore() {
    return after(last) != -1;          //@ more
  }
};
`,
      },
    },
    {
      id: 'pile-of-waiting-nodes',
      name: 'A pile of the nodes that still wait',
      time: 'O(n)', space: 'O(h)',
      cost: 'For n nodes and n calls. A single call may put several nodes on the pile, but each node goes on once and comes off once, so on average a call has two of these moves. The pile holds at most one way down.',
      idea: [
        'The smallest value stands at the end of the way that always goes left. The nodes passed on the way are not due yet. Put them onto a stack, a pile whose top one comes off first.',
        '`next` takes the top node off. Before the others have their turn, everything in its right part is due: from its right child go left as far as you can, and put these nodes on top.',
        '`hasMore` only asks whether the pile is empty.',
      ],
      right: 'On the pile lie the nodes whose left part is done or is lying above them, the smallest on top. When a node comes off, the values in its right part are larger than its own, but smaller than all that still wait below: they belong to the left part of those. So they go on top, and the one farthest to the left is on top of all. The pile is empty only when no value is left.',
      use: 'The usual way when a node does not know its parent. It does only as much work as you ask for. The sorted sets of C++ and Java need no pile, because their nodes keep an arrow to the parent.',
      views: { tree: { type: 'tree', label: 'tree' }, waiting: { type: 'stack', label: 'pile of waiting nodes' }, said: { type: 'row', label: 'named so far', index: false } },
      *steps({ root: cells, calls }) {
        const kids = kidsOf(cells), waiting = [], out = [], said = [], done = []
        const goLeft = (i) => { const from = waiting.length; for (; i !== null; i = kids[i][0]) waiting.push(i); return waiting.slice(from) }
        const names = (list) => list.map((i) => cells[i]).join(', ').replace(/, (?=[^,]*$)/, ' and ')
        const draw = (at, say, vars, tone, fresh = []) => ({ at, say, vars, tree: { cells, tone: { kept: done, pair: [...waiting], ...tone } }, waiting: { cells: waiting.map((i) => cells[i]), tone: { now: fresh.map((i) => waiting.indexOf(i)) } }, said: { cells: said, tone: { good: at === 'take' ? [said.length - 1] : [] } } })
        const first = goLeft(cells.length ? 0 : null)
        yield draw(first.length ? ['begin', 'left'] : 'begin', first.length ? `The smallest value comes first, and it stands on the far left. Go there from the root and pile up what you pass: ${names(first)}.` : 'The tree is empty, so nothing gets onto the pile.', {}, { now: first }, first)
        for (const [verb] of calls) {
          if (verb === 'hasMore') {
            const more = waiting.length > 0
            out.push(more)
            yield draw('more', more ? `hasMore: ${waiting.length === 1 ? 'one node still waits' : `${waiting.length} nodes still wait`}, so the answer is true. The pile is not touched.` : 'hasMore: the pile is empty, nothing is left. The answer is false.', { answer: more }, {})
            continue
          }
          const node = waiting.pop(), r = kids[node][1]
          out.push(cells[node]); said.push(cells[node])
          yield draw('take', `next: ${cells[node]} lies on top, everything smaller was named already. Take it off, it is the answer.`, { answer: cells[node] }, { good: [node] })
          done.push(node)
          const old = waiting.at(-1), fresh = goLeft(r)
          yield draw(fresh.length ? ['right', 'left'] : 'right', r === null ? `Nothing hangs on the right of ${cells[node]}. ${old === undefined ? 'The pile is empty now.' : `So ${cells[old]} is on top, and it is the next one.`}` : `On its right all is larger than ${cells[node]}${old === undefined ? '' : `, but smaller than the waiting ${cells[old]}`}. So from ${cells[r]} go left and pile up ${names(fresh)}.`, {}, { now: fresh }, fresh)
        }
        return out
      },
      code: {
        python: `
class TreeWalker:
    def __init__(self, root):
        self.waiting = []                #@ begin
        self.go_left(root)               #@ begin

    def next(self):
        node = self.waiting.pop()        #@ take
        self.go_left(node.right)         #@ right
        return node.value                #@ take

    def has_more(self):
        return len(self.waiting) > 0     #@ more

    def go_left(self, node):
        while node:
            self.waiting.append(node)    #@ left
            node = node.left             #@ left
`,
        js: `
class TreeWalker {
  constructor(root) {
    this.waiting = [];               //@ begin
    this.goLeft(root);               //@ begin
  }
  next() {
    const node = this.waiting.pop(); //@ take
    this.goLeft(node.right);         //@ right
    return node.value;               //@ take
  }
  hasMore() {
    return this.waiting.length > 0;  //@ more
  }
  goLeft(node) {
    while (node) {
      this.waiting.push(node);       //@ left
      node = node.left;              //@ left
    }
  }
}
`,
        java: `
import java.util.*;

class TreeWalker {
  private final Deque<TreeNode> waiting = new ArrayDeque<>();   //@ begin

  TreeWalker(TreeNode root) {
    goLeft(root);                    //@ begin
  }

  int next() {
    TreeNode node = waiting.pop();   //@ take
    goLeft(node.right);              //@ right
    return node.value;               //@ take
  }

  boolean hasMore() {
    return !waiting.isEmpty();       //@ more
  }

  private void goLeft(TreeNode node) {
    while (node != null) {
      waiting.push(node);            //@ left
      node = node.left;              //@ left
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class TreeWalker {
  vector<TreeNode*> waiting;         //@ begin

  void goLeft(TreeNode* node) {
    while (node) {
      waiting.push_back(node);       //@ left
      node = node->left;             //@ left
    }
  }

 public:
  TreeWalker(TreeNode* root) {
    goLeft(root);                    //@ begin
  }

  int next() {
    TreeNode* node = waiting.back(); //@ take
    waiting.pop_back();
    goLeft(node->right);             //@ right
    return node->value;              //@ take
  }

  bool hasMore() {
    return !waiting.empty();         //@ more
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts only the right child on the pile, not the way left from there',
      js: `
class TreeWalker {
  constructor(root) {
    this.waiting = [];
    for (let node = root; node; node = node.left) this.waiting.push(node);
  }
  next() {
    const node = this.waiting.pop();
    if (node.right) this.waiting.push(node.right);
    return node.value;
  }
  hasMore() { return this.waiting.length > 0; }
}
`,
    },
    {
      name: 'Uses up a value when it is only asked whether there is more',
      js: `
class TreeWalker {
  constructor(root) {
    this.waiting = [];
    this.goLeft(root);
  }
  goLeft(node) { for (; node; node = node.left) this.waiting.push(node); }
  next() {
    if (!this.waiting.length) return -1;
    const node = this.waiting.pop();
    this.goLeft(node.right);
    return node.value;
  }
  hasMore() { return this.next() !== -1; }
}
`,
    },
    {
      name: 'Names a node before its left part',
      js: `
class TreeWalker {
  constructor(root) { this.waiting = root ? [root] : []; }
  next() {
    const node = this.waiting.pop();
    if (node.right) this.waiting.push(node.right);
    if (node.left) this.waiting.push(node.left);
    return node.value;
  }
  hasMore() { return this.waiting.length > 0; }
}
`,
    },
    {
      name: 'Still says true when the last value is gone',
      js: `
class TreeWalker {
  constructor(root) {
    this.values = [];
    this.place = 0;
    const read = (node) => { if (node) { read(node.left); this.values.push(node.value); read(node.right); } };
    read(root);
  }
  next() { return this.values[this.place++]; }
  hasMore() { return this.place <= this.values.length; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Stepping to the right child and stopping there', text: 'The right child itself may not be due yet. Everything on its left is smaller, so from there you have to go left again to the end.', wrong: 'Puts only the right child on the pile, not the way left from there', shows: { root: [1, null, 5, 3], calls: [['next'], ['next']] } },
    { title: 'Letting the question change something', text: 'A question must not move the walker. Whoever asks `hasMore` twice has to get the same answer twice and must not lose a value.', wrong: 'Uses up a value when it is only asked whether there is more', shows: { root: [2, 1, 3], calls: [['hasMore'], ['next']] } },
    { title: 'Reading nodes on the way down', text: 'The root is the first node you meet, but not the smallest value. It is due only after its whole left part.', wrong: 'Names a node before its left part', shows: { root: [2, 1, 3], calls: [['next']] } },
    { title: 'Being off by one at the end', text: 'If the place is as large as the length of the list, it already lies behind the last value. So the comparison has to be “smaller than”.', wrong: 'Still says true when the last value is gone', shows: { root: [4], calls: [['next'], ['hasMore']] } },
  ],
  questions: [
    { q: 'How can a call take one step on average if it may put many nodes on the pile?', a: 'Because no node is put there twice. Over a whole walk n nodes go on and n come off, so n calls share 2n moves. A long call is always paid for by many short ones.' },
    { q: 'What if the tree is changed while the walker is on its way?', a: 'Then the nodes on the pile may be out of date. Either forbid changes during a walk, as most libraries do, or remember only the last value and search the next one from the root.' },
    { q: 'How do I walk backwards?', a: 'Mirror everything: go to the right as far as you can, pile up what you pass, and after each value go to its left child and from there to the right.' },
    { q: 'What is such a walker good for?', a: 'You can look at two trees at the same time and merge them, find two values with a given sum with one walker from each end, or stop after the first few values without paying for the rest.' },
  ],
  related: ['inorder-walk-of-a-tree', 'next-larger-value-in-a-search-tree', 'k-th-smallest-in-a-search-tree'],
}
