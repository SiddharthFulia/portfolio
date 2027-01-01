// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// The places of a tree from left to right
const orderOf = (cells) => {
  const kids = kidsOf(cells), order = [], open = []
  let node = cells.length ? 0 : null
  while (node !== null || open.length) {
    while (node !== null) { open.push(node); node = kids[node][0] }
    node = open.pop()
    order.push(node)
    node = kids[node][1]
  }
  return order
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
const swapped = (cells, x, y) => cells.map((v) => (v === x ? y : v === y ? x : v))
const height = (cells) => { const kids = kidsOf(cells); let level = cells.length ? [0] : [], h = 0; for (; level.length; h++) level = level.flatMap((i) => kids[i].filter((k) => k !== null)); return h }

export default {
  rank: 279,
  title: 'Two values in the wrong place',
  known: ['Morris traversal'],
  also: ['recover binary search tree', 'fix a BST with two swapped nodes', 'repair a search tree'],
  level: 'hard',
  sections: ['binary-trees'],
  tags: ['tree', 'depth-first search', 'stack', 'sorting'],
  topics: ['bst', 'trees', 'stacks'],
  about: 'Two numbers of a search tree have changed places. Find out which two, and put them back without touching the shape.',

  task: [
    'In a cloakroom the coats hang in a search tree by their numbers: smaller numbers on the left of a hook, larger ones on the right. Somebody took down two coats and hung each on the hook of the other. All the rest is as it was.',
    'You get the `root` of this tree. Put the two numbers back, so that it is a search tree again, and return the `root`. The nodes stay where they are, only two values change. There are at least two nodes, all numbers are different, and always exactly two are in the wrong place. The examples list the tree level by level, from left to right. `null` is an empty place, and below it nothing is listed.',
  ],
  call: {
    name: 'repairTree',
    takes: { root: { type: 'tree', label: 'Tree with two swapped values', min: 0, max: 1000000000, least: 2, upTo: 50000, most: 11 } },
    gives: 'tree',
    valid({ root }) {
      const order = orderOf(root).map((i) => root[i]), sorted = [...order].sort((a, b) => a - b)
      if (sorted.some((x, i) => i && x === sorted[i - 1])) return 'Tree: every number may occur only once.'
      const wrong = order.filter((x, i) => x !== sorted[i]).length
      return wrong === 2 ? undefined : wrong ? `Tree: exactly two numbers may be in the wrong place, here it is ${wrong}.` : 'Tree: this is a search tree already. Swap two of its numbers.'
    },
  },
  examples: [
    { in: { root: [30, 12, 50, 5, 55, 40, 60, null, null, null, null, null, null, 18] }, out: [30, 12, 50, 5, 18, 40, 60, null, null, null, null, null, null, 55], why: 'The 55 hangs in the left part of 30 and the 18 in the right one. Each of them looks right next to its own parent.' },
    { in: { root: [8, 4, 12, 2, 9, null, 15, null, null, 6] }, out: [9, 4, 12, 2, 8, null, 15, null, null, 6], why: 'From left to right you read 2, 4, 6, 9, 8, 12, 15. The two that were swapped stand side by side in this order.' },
    { in: { root: [1, 2] }, out: [2, 1], why: 'With two nodes only one order is possible: the 1 belongs on the left.' },
  ],
  limits: [
    { is: '2 to 50,000 nodes', so: 'Trying each pair of values would mean more than a billion pairs, and each would need a check of the whole tree.' },
    { is: 'At most 500 levels', so: 'A pile with the nodes of one way down holds up to 500. The last approach does without it.', met: ({ root }) => height(root) === 500 },
    { is: 'Different numbers between 0 and 1,000,000,000' },
  ],
  hints: [
    'Compare a node only with its children, and you may find nothing wrong at all. In which order must you read the tree to see that something is out of place?',
    'Read from left to right, the values of a search tree rise. Take the row 1, 2, 3, 4, 5, 6 and swap two of the numbers. At how many places does the row fall now?',
    'If the row falls twice, one of the wrong numbers stands at the first fall and the other at the second. Which side of the fall is it each time? And if it falls only once?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'tree' }, row: { type: 'row', label: 'read from left to right', index: false, bars: true } },
    *steps({ root }) {
      const right = swapped(root, 18, 55), order = orderOf(root), draw = (say, cells, tone, row) => ({ say, tree: { cells, tone }, row: { cells: order.map((i) => cells[i]), tone: row } })
      const [a, b] = [root.indexOf(55), root.indexOf(18)], [p, q] = [order.indexOf(a), order.indexOf(b)]
      yield draw('In this tree two numbers have changed places. Which two?', root, {}, {})
      yield draw('Next to their parents all look right: 55 is larger than 12, and 18 is smaller than 60.', root, { pair: [1, a, 6, b] }, {})
      yield draw('But 55 hangs in the left part of 30, where everything has to be smaller than 30.', root, { bad: [a], now: [0] }, { bad: [p], now: [order.indexOf(0)] })
      yield draw('And 18 hangs in the right part of 30, where everything has to be larger.', root, { bad: [b], now: [0] }, { bad: [q], now: [order.indexOf(0)] })
      yield draw('Swap the two values, and the numbers rise from left to right again. Hooks and arrows stay as they are.', right, { good: [a, b] }, { good: [p, q] })
    },
  },
  cases: [
    { name: 'Two nodes, right child', in: { root: [7, null, 3] } },
    { name: 'Root and left child', in: { root: [20, 40, 60, 10, 30, 50, 70] } },
    { name: 'Smallest and largest', in: { root: [40, 20, 60, 70, 30, 50, 10] } },
    { name: 'Two neighbours at the end', in: { root: [40, 20, 70, 10, 30, 50, 60] } },
    { name: 'Two neighbours at the beginning', in: { root: [40, 10, 60, 20, 30, 50, 70] } },
    { name: 'A branch to the right', in: { root: [1, null, 4, null, 3, null, 2, null, 5] } },
    { name: 'A branch to the left', in: { root: [9, 3, null, 5, null, 7, null, 1] } },
    { name: 'One value between the two', in: { root: [40, 20, 60, 10, 50, 30, 70] } },
    { name: 'Smallest and largest number', in: { root: [1000000000, 0, 5] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(2, 11)) {
    let x = 0
    const sorted = r.list(n, () => { x += r.int(1, 8); return x }), [a, b] = r.shuffle([...sorted])
    return { root: swapped(treeFrom(sorted, r.int), a, b) }
  },
  // The largest values form a branch of up to 484 nodes, the rest hangs below it in 16 levels
  worst(n) {
    const long = Math.min(484, n >> 3)
    return { root: swapped(treeFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (hi > n - 1 - long ? hi : (lo + hi) >> 1)), 0, 3 * (n - 1)) }
  },

  approaches: [
    {
      id: 'sort-and-write-back',
      name: 'Sort the values and write them back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Reading and writing back take one step per node. Sorting all n values takes about n · log₂ n comparisons, although only two of them stand wrong.',
      idea: [
        'Read the nodes from left to right into a list. In a search tree their values would rise.',
        'Sort the values. Then go through the nodes once more in the same order and give each one the value that belongs there: the first node gets the smallest, the next one the second smallest, and so on.',
      ],
      right: 'The shape of the tree fixes the order in which its nodes are read from left to right. A tree is a search tree exactly when the values rise in this order. So for these nodes and these values there is one right way to place them, and that is what is written.',
      use: 'When any number of values may be in the wrong place. It does not care how many, so it also repairs a tree in full disorder.',
      views: { tree: { type: 'tree', label: 'tree' }, read: { type: 'row', label: 'values as they hang' }, sorted: { type: 'row', label: 'values as they should hang' } },
      *steps({ root }) {
        const cells = [...root], order = orderOf(root), values = order.map((i) => cells[i]), kids = kidsOf(root), all = values.map((_, i) => i)
        yield { at: 'read', say: `The numbers should rise from left to right. Read the ${cells.filter((x) => x !== null).length} nodes in this order.`, tree: { cells, kids, tone: { kept: order } }, read: { cells: values, tone: {} }, sorted: { cells: [] } }
        const sorted = [...values].sort((a, b) => a - b)
        yield { at: 'sort', say: 'Sort a copy of the values. It shows which number belongs to which node.', tree: { cells, kids, tone: {} }, sorted: { cells: sorted, tone: {} } }
        const odd = all.filter((i) => values[i] !== sorted[i])
        yield { at: [], say: `Lay both rows side by side. They differ at places ${odd.join(' and ')}: ${odd.map((i) => `${values[i]} stands where ${sorted[i]} belongs`).join(', ')}.`, tree: { cells, kids, tone: { bad: odd.map((i) => order[i]) } }, read: { cells: values, tone: { bad: odd } }, sorted: { cells: sorted, tone: { good: odd } } }
        order.forEach((i, n) => { cells[i] = sorted[n] })
        yield { at: 'write', say: 'Write the sorted values into the nodes, from left to right. All but two get the number they already have.', tree: { cells, kids, tone: { good: odd.map((i) => order[i]) } }, read: { cells: sorted, tone: { good: odd } } }
        yield { at: 'done', say: 'Now the values rise from left to right, so this is a search tree again. No arrow was changed.', tree: { cells, kids, tone: { kept: order } } }
        return cells
      },
      code: {
        python: `
def repair_tree(root):
    nodes = []

    def read(node):
        if node:
            read(node.left)
            nodes.append(node)                       #@ read
            read(node.right)

    read(root)
    values = sorted(node.value for node in nodes)    #@ sort
    for node, value in zip(nodes, values):           #@ write
        node.value = value                           #@ write
    return root                                      #@ done
`,
        js: `
function repairTree(root) {
  const nodes = [];
  read(root, nodes);
  const values = nodes.map((node) => node.value).sort((a, b) => a - b);   //@ sort
  nodes.forEach((node, i) => {
    node.value = values[i];                          //@ write
  });
  return root;                                       //@ done
}

function read(node, nodes) {
  if (!node) return;
  read(node.left, nodes);
  nodes.push(node);                                  //@ read
  read(node.right, nodes);
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode repairTree(TreeNode root) {
    List<TreeNode> nodes = new ArrayList<>();
    read(root, nodes);
    int[] values = nodes.stream().mapToInt(node -> node.value).sorted().toArray();   //@ sort
    for (int i = 0; i < values.length; i++) {
      nodes.get(i).value = values[i];                //@ write
    }
    return root;                                     //@ done
  }

  static void read(TreeNode node, List<TreeNode> nodes) {
    if (node == null) return;
    read(node.left, nodes);
    nodes.add(node);                                 //@ read
    read(node.right, nodes);
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void read(TreeNode* node, vector<TreeNode*>& nodes) {
  if (!node) return;
  read(node->left, nodes);
  nodes.push_back(node);                             //@ read
  read(node->right, nodes);
}

TreeNode* repairTree(TreeNode* root) {
  vector<TreeNode*> nodes;
  read(root, nodes);
  vector<int> values;
  for (TreeNode* node : nodes) values.push_back(node->value);
  sort(values.begin(), values.end());                //@ sort
  for (size_t i = 0; i < nodes.size(); i++) {
    nodes[i]->value = values[i];                     //@ write
  }
  return root;                                       //@ done
}
`,
      },
    },
    {
      id: 'find-the-falls',
      name: 'Find the places where the row falls',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every node goes onto the pile once and comes off once, and is compared with the one before. The pile holds at most one way from the root down, h nodes.',
      idea: [
        'Read the nodes from left to right and compare each with the one `before`. In a search tree the values rise all the time. Where a value is smaller than the one before, the row falls.',
        'Two swapped numbers make at most two falls. At the first fall the larger number is wrong: it came too early. Note its node as `first`. At the last fall the smaller number is wrong: it came too late. Note its node as `second`.',
        'If the two are neighbours in the row, there is only one fall, and it gives both of them. At the end swap the values of `first` and `second`.',
      ],
      right: 'Call the two numbers small and large. Large now stands at the front place, small at the back one. Large is larger than all between the two places, so the row falls right after it. Small is smaller than all of these, so the row falls right before it. Everywhere else the neighbours are as they were, and the row rises. So the first fall begins with large, and the last one ends with small.',
      use: 'When exactly two values were swapped. The same look at the neighbours tells you in one walk whether a tree is a search tree at all.',
      views: { row: { type: 'row', label: 'read so far, as heights', bars: true, index: false }, tree: { type: 'tree', label: 'tree' }, waiting: { type: 'stack', label: 'pile of waiting nodes' } },
      *steps({ root }) {
        const cells = [...root], kids = kidsOf(root), waiting = [], order = []
        let node = 0, before = null, first = null, second = null
        const marks = () => [first, second].filter((i) => i !== null)
        const vars = () => ({ ...(first === null ? {} : { first: cells[first] }), ...(second === null ? {} : { second: cells[second] }) })
        const draw = (at, say, tone = {}) => ({
          at, say, vars: vars(),
          tree: { cells, kids, tone: { kept: order, bad: marks(), ...tone } }, waiting: { cells: waiting.map((i) => cells[i]) },
          row: { cells: order.map((i) => cells[i]), tone: Object.fromEntries(Object.entries({ bad: marks(), ...tone }).map(([k, list]) => [k, list.map((i) => order.indexOf(i)).filter((p) => p >= 0)])) },
        })
        while (node !== null || waiting.length) {
          const from = waiting.length
          for (; node !== null; node = kids[node][0]) waiting.push(node)
          const fresh = waiting.slice(from)
          if (fresh.length) yield draw('left', `${order.length ? '' : 'Read the tree from left to right and look for places where the values fall. '}Go left as far as possible, ${fresh.map((i) => cells[i]).join(', ')} ${fresh.length === 1 ? 'waits' : 'wait'} on the pile.`, { now: fresh })
          node = waiting.pop()
          order.push(node)
          const x = cells[node]
          if (before === null) yield draw('take', `${x} is the first one. There is nothing to compare it with yet.`, { now: [node] })
          else if (cells[before] < x) yield draw('take', `${x} comes after ${cells[before]}: the row rises here, as it should.`, { now: [node] })
          else {
            const again = first !== null
            if (!again) first = before
            second = node
            yield draw(['take', 'fall', ...(again ? [] : ['first'])], again ? `It falls again, from ${cells[before]} to ${x}. This time the smaller one is wrong: ${x} came too late. So ${x} is second now.` : `Here it falls, from ${cells[before]} to ${x}. The larger one came too early, so ${cells[first]} is first. Note ${x} as second for now.`, { now: [], bad: marks() })
          }
          before = node
          node = kids[node][1]
        }
        yield draw([], `The walk is over. The larger number of the first fall is ${cells[first]}, the smaller one of the last fall is ${cells[second]}.`)
        const [a, b] = [cells[first], cells[second]]
        cells[first] = b; cells[second] = a
        yield draw('swap', `Swap the two values. ${b} and ${a} are back in their places, and the row rises from the front to the end.`, { bad: [], good: marks() })
        return cells
      },
      code: {
        python: `
def repair_tree(root):
    waiting = []
    node = root
    before = first = second = None
    while node or waiting:
        while node:
            waiting.append(node)                #@ left
            node = node.left                    #@ left
        node = waiting.pop()                    #@ take
        if before and before.value > node.value:
            if not first:
                first = before                  #@ first
            second = node                       #@ fall
        before = node                           #@ take
        node = node.right
    first.value, second.value = second.value, first.value   #@ swap
    return root
`,
        js: `
function repairTree(root) {
  const waiting = [];
  let node = root, before = null, first = null, second = null;
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);                              //@ left
      node = node.left;                                //@ left
    }
    node = waiting.pop();                              //@ take
    if (before && before.value > node.value) {
      if (!first) first = before;                      //@ fall first
      second = node;                                   //@ fall
    }
    before = node;                                     //@ take
    node = node.right;
  }
  [first.value, second.value] = [second.value, first.value];   //@ swap
  return root;
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode repairTree(TreeNode root) {
    Deque<TreeNode> waiting = new ArrayDeque<>();
    TreeNode node = root, before = null, first = null, second = null;
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);                            //@ left
        node = node.left;                              //@ left
      }
      node = waiting.pop();                            //@ take
      if (before != null && before.value > node.value) {
        if (first == null) first = before;             //@ fall first
        second = node;                                 //@ fall
      }
      before = node;                                   //@ take
      node = node.right;
    }
    int held = first.value;                            //@ swap
    first.value = second.value;                        //@ swap
    second.value = held;                               //@ swap
    return root;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

TreeNode* repairTree(TreeNode* root) {
  vector<TreeNode*> waiting;
  TreeNode *node = root, *before = nullptr, *first = nullptr, *second = nullptr;
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);                         //@ left
      node = node->left;                               //@ left
    }
    node = waiting.back();                             //@ take
    waiting.pop_back();
    if (before && before->value > node->value) {
      if (!first) first = before;                      //@ fall first
      second = node;                                   //@ fall
    }
    before = node;                                     //@ take
    node = node->right;
  }
  swap(first->value, second->value);                   //@ swap
  return root;
}
`,
      },
    },
    {
      id: 'falls-with-borrowed-arrows',
      name: 'The same walk with borrowed arrows',
      time: 'O(n)', space: 'O(1)',
      cost: 'Looking for the last node of a left part follows each right arrow twice at most: to lend an arrow and to take it back. Besides the tree there are only five variables.',
      idea: [
        'The falls are found as before. Only the pile has to go. It served to come back from a left part to the node above it.',
        'The last node of a left part, the one farthest to the right in it, has a free right arrow. Before you go left, let this arrow lead back to the node you stand on, call it `node`.',
        'When you come to a node whose left part already has such an arrow leading back to it, the left part is through. Take the arrow away, and the node is due.',
      ],
      right: 'The last node of the left part is read directly before `node`. So a borrowed arrow leads from each of them to just the one that comes next, and the nodes are read in the same order as with a pile. The walk must go to its end, also after the second fall, because only then all borrowed arrows are taken away again.',
      use: 'When there is no memory for a pile, or when an answer with constant extra memory is asked for. Nobody else may read the tree during the walk.',
      views: { row: { type: 'row', label: 'read so far, as heights', bars: true, index: false }, tree: { type: 'tree', label: 'tree, below a node its borrowed arrow' } },
      *steps({ root }) {
        const cells = [...root], kids = kidsOf(root), order = [], lent = {}
        let node = 0, before = null, first = null, second = null
        const marks = () => [first, second].filter((i) => i !== null)
        const draw = (at, say, tone = {}) => ({
          at, say, vars: { ...(first === null ? {} : { first: cells[first] }), ...(second === null ? {} : { second: cells[second] }) },
          tree: { cells, kids, notes: Object.fromEntries(Object.entries(lent).map(([i, to]) => [i, `→ ${cells[to]}`])), tone: { kept: order, bad: marks(), ...tone } },
          row: { cells: order.map((i) => cells[i]), tone: Object.fromEntries(Object.entries({ bad: marks(), ...tone }).map(([k, list]) => [k, list.map((i) => order.indexOf(i)).filter((p) => p >= 0)])) },
        })
        // Reads a node: compares it with the one before and says what it sees
        const visit = (i) => {
          const x = cells[i], old = before
          order.push(i)
          before = i
          if (old === null) return [[], `${x} is the first one.`]
          if (cells[old] < x) return [[], `${x} comes after ${cells[old]}, the row rises.`]
          const again = first !== null
          if (!again) first = old
          second = i
          return [again ? ['fall'] : ['fall', 'first'], again ? `It falls again, from ${cells[old]} to ${x}, so ${x} is second now.` : `It falls from ${cells[old]} to ${x}: ${cells[first]} is first, and ${x} is second for now.`]
        }
        while (node !== null) {
          const [l, r] = kids[node], here = node
          if (l === null) {
            const [marksOf, text] = visit(node), home = lent[node]
            yield draw(['free', ...marksOf], `Nothing is on the left of ${cells[here]}, so read it. ${text}${home === undefined ? '' : ` Its borrowed arrow leads back to ${cells[home]}.`}`, { now: marksOf.length ? [] : [here] })
            node = home ?? r
            continue
          }
          let end = l
          while (kids[end][1] !== null) end = kids[end][1]
          if (lent[end] === undefined) {
            lent[end] = node
            yield draw('lend', `${order.length || node ? '' : 'Look for the falls, but without a pile. '}Before going left from ${cells[here]}: the last node there is ${cells[end]}. Its free right arrow is to lead back to ${cells[here]}.`, { now: [here], pair: [end] })
            node = l
          } else {
            delete lent[end]
            const [marksOf, text] = visit(node), home = lent[node]
            yield draw(['back', ...marksOf], `The arrow of ${cells[end]} led back here, take it away. The left part is through. ${text}${home === undefined ? '' : ` On to ${cells[home]}.`}`, { now: marksOf.length ? [] : [here] })
            node = home ?? r
          }
        }
        const [a, b] = [cells[first], cells[second]]
        cells[first] = b; cells[second] = a
        yield draw('swap', `All arrows are as they were. Swap ${a} and ${b}, and the row rises from the front to the end.`, { bad: [], good: marks() })
        return cells
      },
      code: {
        python: `
def repair_tree(root):
    before = first = second = None
    node = root
    while node:
        if node.left:
            end = node.left                           #@ lend
            while end.right and end.right is not node:   #@ lend
                end = end.right                       #@ lend
            if not end.right:
                end.right = node                      #@ lend
                node = node.left                      #@ lend
                continue
            end.right = None                          #@ back
        if before and before.value > node.value:      #@ free
            if not first:
                first = before                        #@ first
            second = node                             #@ fall
        before = node                                 #@ free
        node = node.right                             #@ back free
    first.value, second.value = second.value, first.value   #@ swap
    return root
`,
        js: `
function repairTree(root) {
  let node = root, before = null, first = null, second = null;
  while (node) {
    if (node.left) {
      let end = node.left;                                     //@ lend
      while (end.right && end.right !== node) end = end.right; //@ lend
      if (!end.right) {
        end.right = node;                                      //@ lend
        node = node.left;                                      //@ lend
        continue;
      }
      end.right = null;                                        //@ back
    }
    if (before && before.value > node.value) {                 //@ free
      if (!first) first = before;                              //@ fall first
      second = node;                                           //@ fall
    }
    before = node;                                             //@ free
    node = node.right;                                         //@ back free
  }
  [first.value, second.value] = [second.value, first.value];   //@ swap
  return root;
}
`,
        java: `
class Solution {
  static TreeNode repairTree(TreeNode root) {
    TreeNode node = root, before = null, first = null, second = null;
    while (node != null) {
      if (node.left != null) {
        TreeNode end = node.left;                                          //@ lend
        while (end.right != null && end.right != node) end = end.right;    //@ lend
        if (end.right == null) {
          end.right = node;                                                //@ lend
          node = node.left;                                                //@ lend
          continue;
        }
        end.right = null;                                                  //@ back
      }
      if (before != null && before.value > node.value) {                   //@ free
        if (first == null) first = before;                                 //@ fall first
        second = node;                                                     //@ fall
      }
      before = node;                                                       //@ free
      node = node.right;                                                   //@ back free
    }
    int held = first.value;                                                //@ swap
    first.value = second.value;                                            //@ swap
    second.value = held;                                                   //@ swap
    return root;
  }
}
`,
        cpp: `
#include <utility>
using namespace std;

TreeNode* repairTree(TreeNode* root) {
  TreeNode *node = root, *before = nullptr, *first = nullptr, *second = nullptr;
  while (node) {
    if (node->left) {
      TreeNode* end = node->left;                                 //@ lend
      while (end->right && end->right != node) end = end->right;  //@ lend
      if (!end->right) {
        end->right = node;                                        //@ lend
        node = node->left;                                        //@ lend
        continue;
      }
      end->right = nullptr;                                       //@ back
    }
    if (before && before->value > node->value) {                  //@ free
      if (!first) first = before;                                 //@ fall first
      second = node;                                              //@ fall
    }
    before = node;                                                //@ free
    node = node->right;                                           //@ back free
  }
  swap(first->value, second->value);                              //@ swap
  return root;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each node only with its two children',
      js: `
function repairTree(root) {
  const waiting = [root];
  for (const node of waiting) {
    for (const [child, bad] of [[node.left, (a, b) => a > b], [node.right, (a, b) => a < b]]) {
      if (!child) continue;
      if (bad(child.value, node.value)) {
        [child.value, node.value] = [node.value, child.value];
        return root;
      }
      waiting.push(child);
    }
  }
  return root;
}
`,
    },
    {
      name: 'Swaps the two numbers of the first fall and stops',
      js: `
function repairTree(root) {
  const row = [];
  const read = (node) => { if (node) { read(node.left); row.push(node); read(node.right); } };
  read(root);
  const i = row.findIndex((node, k) => k > 0 && row[k - 1].value > node.value);
  [row[i - 1].value, row[i].value] = [row[i].value, row[i - 1].value];
  return root;
}
`,
    },
    {
      name: 'Forgets the first fall when a second one comes',
      js: `
function repairTree(root) {
  let before = null, first = null, second = null;
  const read = (node) => {
    if (!node) return;
    read(node.left);
    if (before && before.value > node.value) { first = before; second = node; }
    before = node;
    read(node.right);
  };
  read(root);
  [first.value, second.value] = [second.value, first.value];
  return root;
}
`,
    },
    {
      name: 'Waits for a second fall and does nothing if there is only one',
      js: `
function repairTree(root) {
  let before = null, first = null, second = null;
  const read = (node) => {
    if (!node) return;
    read(node.left);
    if (before && before.value > node.value) { if (!first) first = before; else second = node; }
    before = node;
    read(node.right);
  };
  read(root);
  if (first && second) [first.value, second.value] = [second.value, first.value];
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at parent and child', text: 'A number can fit its parent and still hang in the wrong half of the tree. Only the row from left to right shows every mistake.', wrong: 'Compares each node only with its two children', shows: { root: [5, 2, 8, null, 7, 4] } },
    { title: 'Swapping at the first fall', text: 'At the first fall only the larger number is wrong for certain. Its partner may come much later, so read on to the end.', wrong: 'Swaps the two numbers of the first fall and stops', shows: { root: [2, 3, 1] } },
    { title: 'Replacing the first find', text: '`first` is set once, at the first fall, and never again. Only `second` may be replaced by a later fall.', wrong: 'Forgets the first fall when a second one comes', shows: { root: [2, 3, 1] } },
    { title: 'Counting on two falls', text: 'If the swapped numbers stand side by side in the row, it falls only once. That is why the smaller number of the first fall is noted as well.', wrong: 'Waits for a second fall and does nothing if there is only one', shows: { root: [1, 2] } },
    { title: 'Stopping the walk early with borrowed arrows', text: 'After the second fall both numbers are known. But arrows are still lent out, and a tree with such an arrow has a circle in it. Finish the walk first.' },
  ],
  questions: [
    { q: 'Why can there not be three falls?', a: 'Only the neighbours of the two wrong places can be out of order. In front of the larger number the row still rises, since it is larger than what stood there before. The same holds behind the smaller one. So two places are left.' },
    { q: 'Would it not be simpler to swap the nodes?', a: 'No. Then up to six arrows have to be changed, and there are special cases when one of the nodes hangs below the other. Swapping the values leaves the tree as it is.' },
    { q: 'What if more than two values are in the wrong place?', a: 'Then the falls do not tell enough. Read all values, sort them and write them back in order. That works for any number of mistakes and takes O(n log n).' },
    { q: 'What do the borrowed arrows gain?', a: 'The memory for the pile. In a flat tree with 50,000 nodes that is only 16 entries, in a single long branch to the left it would be all of them. The price is that the tree is changed for a while.' },
  ],
  related: ['is-it-a-search-tree', 'inorder-walk-of-a-tree', 'delete-from-a-search-tree'],
}
