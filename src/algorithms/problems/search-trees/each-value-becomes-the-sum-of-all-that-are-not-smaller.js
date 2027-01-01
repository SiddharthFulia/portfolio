// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// Weights that never fall as a search tree, level by level. top(lo, hi) says which place of a part comes on top.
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
// The places of a tree from the lightest crate to the heaviest
const inOrder = (cells) => {
  const kids = kidsOf(cells), waiting = [], out = []
  for (let i = cells.length ? 0 : null; i !== null || waiting.length;) {
    while (i !== null) { waiting.push(i); i = kids[i][0] }
    i = waiting.pop()
    out.push(i)
    i = kids[i][1]
  }
  return out
}
const rising = (r, n, most) => r.list(n, () => r.int(1, most)).sort((a, b) => a - b)
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const same = (cells, i, j) => cells[i] === cells[j]

export default {
  rank: 13007,
  title: 'Each value becomes the sum of all that are not smaller',
  also: ['greater sum tree', 'convert a search tree to a greater tree', 'suffix sums in a binary search tree'],
  level: 'medium',
  sections: ['binary-trees'],
  parts: { 'search-trees': 'sorted-order' },
  tags: ['tree', 'depth-first search', 'prefix sums', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Crates hang in a search tree by weight and are loaded from the heaviest on. Write at each one how much the ship carries by then.',

  task: [
    'A harbour keeps the crates for a ship in a search tree by weight. At every node the lighter crates hang on the left, the heavier ones on the right. Crates of equal weight can hang on either side.',
    'The crane loads the heaviest crates first. Crates of equal weight come on board in one go. Replace the weight in each node by what the ship carries as soon as this crate is on board: the sum of all crates that are not lighter, this one included.',
    'You get the `root`. Return the root of the tree with the new numbers. Its shape stays as it is. The samples list a tree level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'weightOnBoard',
    takes: { root: { type: 'tree', label: 'Crates, level by level', min: 1, max: 20000, least: 1, upTo: 100000, most: 10 } },
    gives: 'tree',
    valid({ root }) {
      const order = inOrder(root), odd = order.findIndex((i, n) => n && root[i] < root[order[n - 1]])
      return odd < 0 ? undefined : `${root[order[odd]]} is in the wrong place: a lighter crate belongs on the left, a heavier one on the right.`
    },
  },
  examples: [
    { in: { root: [30, 12, 45, 5, 20, 45, null, null, 12] }, out: [120, 164, 90, 169, 140, 90, null, null, 164], why: 'Both crates of 45 come first, in one go: 90. Then 30 makes 120, 20 makes 140, both 12s make 164, and the 5 makes 169.' },
    { in: { root: [8, null, 21, 13] }, out: [42, null, 21, 34], why: 'The 21 is loaded first. With the 13 the ship carries 34, and with the 8 it is 42.' },
    { in: { root: [6, 6, 6, 6] }, out: [24, 24, 24, 24], why: 'All four weigh the same and come on board together. So each node gets the whole load.' },
  ],
  limits: [
    { is: '1 to 100,000 crates', so: 'If each crate asks all others, that makes 10 billion questions.' },
    { is: 'Up to 100,000 crates can hang one below the other', so: 'A recursion that goes down crate by crate is too deep. Keep the open nodes on a pile of your own.', met: ({ root }) => root.length >= 199998 },
    { is: 'Each weighs 1 to 20,000', so: 'All together weigh at most 2,000,000,000. That just fits into 32 bits.' },
  ],
  hints: [
    'Write the weights in a row, from the lightest to the heaviest. Which part of the row does one crate have to add up, and how much of it is the same for its neighbour?',
    'Left, node, right reads a search tree from light to heavy, and right, node, left the other way round. One running total is enough on such a walk.',
    'Crates of equal weight follow each other on the walk, but they all need the same number. When do you know it, and how does the next one of the same weight get it?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'crates, below: what the ship carries' }, row: { type: 'row', label: 'the same crates, light to heavy', index: false } },
    *steps({ root }) {
      const order = inOrder(root), notes = {}
      const draw = (say, loaded, now, tone = 'now') => {
        const here = range(now[0], now[1] + 1), before = range(now[1] + 1, order.length)
        return { say, tree: { cells: root, notes: { ...notes }, tone: { kept: before.map((n) => order[n]), [tone]: here.map((n) => order[n]) } }, row: { cells: order.map((i) => root[i]), tone: { kept: before, [tone]: here }, span: loaded ? { [`${loaded}`]: [now[0], order.length - 1] } : {} } }
      }
      yield { say: 'Seven crates hang in a search tree. Below they stand in a row, from light to heavy.', tree: { cells: root, notes: {} }, row: { cells: order.map((i) => root[i]) } }
      for (const n of [5, 6]) notes[order[n]] = 90
      yield draw('The crane begins with the heaviest. Two crates weigh 45 and are loaded in one go, so both get 90.', 90, [5, 6])
      notes[order[4]] = 120
      yield draw('Next comes the 30. Now the ship carries 120.', 120, [4, 4])
      notes[order[3]] = 140
      yield draw('The 20 makes 140. It hangs in another branch than the 45s, but they are on board all the same.', 140, [3, 3])
      for (const n of [1, 2]) notes[order[n]] = 164
      yield draw('Both 12s come together again. Each of them gets 164, and not one 152 and the other 164.', 164, [1, 2])
      notes[order[0]] = 169
      yield draw('The 5 is last, and the ship carries all 169. These numbers go into the tree, and its shape stays.', 169, [0, 0], 'good')
    },
  },
  hidden: [
    { name: 'One crate', in: { root: [20000] }, breaks: 'Code that leaves out the crate itself. It is on board too, so the number stays 20,000.' },
    { name: 'The same weight below', in: { root: [7, 7] }, breaks: 'Giving the first 7 a 7 and the second one 14. They are loaded in one go, so both get 14.', catches: ['Loads equal crates one by one', 'Adds each weight only once'] },
    { name: 'Equal, but far apart', in: { root: [50, 20, 90, 3, 50, 70] }, breaks: 'Looking for equal weights only between a node and its children. The two 50s are two lines apart.', catches: ['Loads equal crates one by one', 'Adds only its right branch'] },
    { name: 'The lightest ones are equal', in: { root: [4, 2, 9, 2] }, breaks: 'Writing a number only when a lighter crate comes. After the 2s there is none, and they keep their weight.', catches: ['Forgets the lightest crates at the end', 'Loads equal crates one by one'] },
    { name: 'A branch to the left', in: { root: [60, 40, null, 25, null, 1] }, breaks: 'Adding up only what hangs on the right. Here nothing does, and the heavier crates are all above.', catches: ['Adds only its right branch', 'Overwrites weights it still needs'] },
    { name: 'The heavy ones hang beside it', in: { root: [10, 4, 30, null, null, 20, 40] }, breaks: 'Handing only the weights above down to the 4. The whole right branch of the 10 is heavier too.', catches: ['Hands down only what hangs above', 'Adds only its right branch'] },
    { name: 'A branch to the right', in: { root: [3, null, 11, null, 26, null, 58] }, breaks: 'Replacing a weight and then adding it up as if it were still the old one. Here the 3 is replaced first.', catches: ['Overwrites weights it still needs'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Asking all crates again for each crate. That makes 10 billion additions.', catches: ['ask-all-crates', 'Loads equal crates one by one'] },
    { name: 'Largest size, lighter and lighter', size: 100000, make: 'worst', breaks: 'A recursion down to the lightest crate. There are 100,000 calls open at the same time.', catches: ['ask-all-crates', 'Adds only its right branch'] },
    { name: 'Largest size, heavier and heavier', size: 100000, make: (r, n) => ({ root: treeFrom(rising(r, n, 20000), (lo) => lo) }), breaks: 'A walk that begins on the right with a recursion. The heaviest crate is 100,000 nodes below the root.', catches: ['ask-all-crates'] },
    { name: 'The heaviest load', size: 100000, make: (r, n) => ({ root: treeFrom(Array(n).fill(20000), (lo, hi) => (lo + hi) >> 1) }), want: ({ root }) => { const n = root.filter((v) => v !== null).length; return root.map((v) => (v === null ? null : 20000 * n)) }, breaks: 'Loading equal crates one by one. All weigh 20,000, and each has to get the full 2,000,000,000.', catches: ['ask-all-crates', 'Loads equal crates one by one', 'Adds each weight only once'] },
  ],
  random(r, n = r.int(1, 8)) {
    return { root: treeFrom(rising(r, n, n > 20 ? 20000 : r.pick([6, 12, 30])), r.int) }
  },
  worst: (n) => ({ root: treeFrom(Array.from({ length: n }, (_, i) => 1 + (i * 19999 / Math.max(1, n - 1) | 0)), (lo, hi) => hi) }),

  approaches: [
    {
      id: 'ask-all-crates',
      name: 'Ask all crates for every crate',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n crates is compared with all n weights. With 100,000 crates that is 10 billion comparisons. The list of weights takes n places.',
      idea: [
        'Write down all weights once, before any of them is replaced. The order in the list does not matter.',
        'Then go to every crate and walk through the whole list. Add up each weight that is not lighter than this crate, and write the sum into its node.',
      ],
      right: 'The sum is exactly what the task asks for: every crate that is not lighter is in the list once, and the crate itself is among them. Because the list keeps the old weights, it does not matter that nodes already hold new numbers.',
      use: 'For a few hundred crates, and to check a quicker way. It does not even need a search tree.',
      views: { tree: { type: 'tree', label: 'crates, below: what is written in' }, row: { type: 'row', label: 'the list of all weights', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), crates = cells.map((_, i) => i).filter((i) => cells[i] !== null), weights = crates.map((i) => cells[i]), notes = {}, out = [...cells]
        yield { at: 'collect', say: `Write down ${weights.length === 1 ? 'the only weight' : `all ${weights.length} weights`}, so that the old numbers are still there later.`, tree: { cells, kids, notes: {} }, row: { cells: weights } }
        for (const [n, i] of crates.entries()) {
          const heavy = range(0, weights.length).filter((k) => weights[k] >= cells[i]), total = sum(heavy.map((k) => weights[k]))
          notes[i] = out[i] = total
          yield { at: ['crate', 'add', 'write'], say: `Not lighter than ${cells[i]}: ${heavy.length === 1 ? 'only the crate itself. Write' : `${listed(heavy.map((k) => weights[k]))}. Together that is`} ${total}.`, vars: { total }, tree: { cells, kids, notes: { ...notes }, tone: { kept: crates.slice(0, n), now: [i], pair: heavy.map((k) => crates[k]).filter((k) => k !== i) } }, row: { cells: weights, tone: { now: [n], pair: heavy.filter((k) => k !== n) } } }
        }
        yield { at: 'done', say: 'Every crate has asked the whole list. The numbers below the nodes are the new tree.', tree: { cells, kids, notes: { ...notes }, tone: { good: crates } }, row: { cells: weights } }
        return out
      },
      code: {
        python: `
def weight_on_board(root):
    crates = [root]
    for crate in crates:
        if crate.left:
            crates.append(crate.left)
        if crate.right:
            crates.append(crate.right)
    weights = [crate.value for crate in crates]    #@ collect
    for crate in crates:
        total = 0                                  #@ crate
        for weight in weights:
            if weight >= crate.value:              #@ add
                total += weight                    #@ add
        crate.value = total                        #@ write
    return root                                    #@ done
`,
        js: `
function weightOnBoard(root) {
  const crates = [root];
  for (const crate of crates) {
    if (crate.left) crates.push(crate.left);
    if (crate.right) crates.push(crate.right);
  }
  const weights = crates.map((crate) => crate.value);   //@ collect
  for (const crate of crates) {
    let total = 0;                                 //@ crate
    for (const weight of weights) {
      if (weight >= crate.value) total += weight;  //@ add
    }
    crate.value = total;                           //@ write
  }
  return root;                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode weightOnBoard(TreeNode root) {
    List<TreeNode> crates = new ArrayList<>();
    crates.add(root);
    for (int i = 0; i < crates.size(); i++) {
      TreeNode crate = crates.get(i);
      if (crate.left != null) crates.add(crate.left);
      if (crate.right != null) crates.add(crate.right);
    }
    int[] weights = new int[crates.size()];
    for (int i = 0; i < weights.length; i++) weights[i] = crates.get(i).value;   //@ collect
    for (TreeNode crate : crates) {
      int total = 0;                               //@ crate
      for (int weight : weights) {
        if (weight >= crate.value) total += weight;   //@ add
      }
      crate.value = total;                         //@ write
    }
    return root;                                   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* weightOnBoard(TreeNode* root) {
  vector<TreeNode*> crates = {root};
  for (size_t i = 0; i < crates.size(); i++) {
    TreeNode* crate = crates[i];
    if (crate->left) crates.push_back(crate->left);
    if (crate->right) crates.push_back(crate->right);
  }
  vector<int> weights;
  for (TreeNode* crate : crates) weights.push_back(crate->value);   //@ collect
  for (TreeNode* crate : crates) {
    int total = 0;                                 //@ crate
    for (int weight : weights) {
      if (weight >= crate->value) total += weight;   //@ add
    }
    crate->value = total;                          //@ write
  }
  return root;                                     //@ done
}
`,
      },
    },
    {
      id: 'from-the-heaviest',
      name: 'Walk from the heaviest, equal ones wait',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each crate is put on a pile once, taken off once, and gets its number once. The pile holds at most one way down, but the group of equal crates can hold all n.',
      idea: [
        'Do what the crane does. Right branch, node, left branch: that order reads a search tree from heavy to light. Keep the `total` of all that is on board.',
        'After the last crate of a weight the total is right for all crates of this weight, and not before. So a loaded crate waits in a `group` at first.',
        'When a lighter crate comes, the group is complete. All in it get the total. At the end the last group is still waiting and gets it too.',
      ],
      right: 'Everything in the right branch of a node weighs at least as much as the node, everything in the left one at most as much. So the walk meets the crates in an order that never rises. When a lighter crate comes, all that weigh as much as the group or more have been added, and nothing else has.',
      use: 'When you see the crates only once and do not know the sum of all in advance.',
      views: { tree: { type: 'tree', label: 'crates, below: what is written in' }, row: { type: 'row', label: 'light to heavy, loaded from the right', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), order = inOrder(cells), notes = {}, out = [...cells], n = order.length
        let total = 0, group = []
        const draw = (from, now, tone = 'now') => {
          const done = range(from, n).filter((k) => !group.includes(k) && k !== now), wait = group.filter((k) => k !== now), on = { kept: done, pair: wait, ...(now === null ? {} : { [tone]: [now] }) }
          return { tree: { cells, kids, notes: { ...notes }, tone: Object.fromEntries(Object.entries(on).map(([t, ks]) => [t, ks.map((k) => order[k])])) }, row: { cells: order.map((i) => cells[i]), tone: on, span: from < n ? { total: [from, n - 1] } : {} } }
        }
        const write = () => { for (const k of group) notes[order[k]] = out[order[k]] = total }
        for (let k = n - 1; k >= 0; k--) {
          const weight = cells[order[k]]
          if (group.length && !same(cells, order[k], order[group[0]])) {
            write()
            const old = cells[order[group[0]]], many = group.length
            yield { at: 'write', say: `The next crate weighs only ${weight}, so ${many === 1 ? `no other ${old} can come. It gets` : `the ${many} crates of ${old} are complete. Each gets`} ${total}.`, vars: { total }, ...draw(k + 1, null) }
            group = []
          }
          total += weight
          group.push(k)
          yield { at: 'load', say: group.length > 1 ? `Another ${weight}: it joins the one that waits. The ship carries ${total}.` : k === n - 1 ? `Far right hangs the heaviest crate. Load it: ${total}. Perhaps there is another ${weight}, so it waits.` : `Load the ${weight}: ${total} are on board. It waits until the next crate is known.`, vars: { total }, ...draw(k, k) }
        }
        write()
        yield { at: 'last', say: `No crate is left. ${group.length === 1 ? 'The last one gets' : `The last ${group.length} get`} the whole load, ${total}.`, vars: { total }, ...draw(0, null) }
        return out
      },
      code: {
        python: `
def weight_on_board(root):
    waiting, group = [], []
    node, total = root, 0
    while node or waiting:
        while node:
            waiting.append(node)
            node = node.right
        node = waiting.pop()
        if group and group[0].value != node.value:
            for crate in group:
                crate.value = total                #@ write
            group = []
        total += node.value                        #@ load
        group.append(node)                         #@ load
        node = node.left
    for crate in group:
        crate.value = total                        #@ last
    return root
`,
        js: `
function weightOnBoard(root) {
  const waiting = [];
  let group = [], node = root, total = 0;
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);
      node = node.right;
    }
    node = waiting.pop();
    if (group.length > 0 && group[0].value !== node.value) {
      for (const crate of group) crate.value = total;   //@ write
      group = [];
    }
    total += node.value;                           //@ load
    group.push(node);                              //@ load
    node = node.left;
  }
  for (const crate of group) crate.value = total;  //@ last
  return root;
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode weightOnBoard(TreeNode root) {
    Deque<TreeNode> waiting = new ArrayDeque<>();
    List<TreeNode> group = new ArrayList<>();
    TreeNode node = root;
    int total = 0;
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);
        node = node.right;
      }
      node = waiting.pop();
      if (!group.isEmpty() && group.get(0).value != node.value) {
        for (TreeNode crate : group) crate.value = total;   //@ write
        group.clear();
      }
      total += node.value;                         //@ load
      group.add(node);                             //@ load
      node = node.left;
    }
    for (TreeNode crate : group) crate.value = total;   //@ last
    return root;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* weightOnBoard(TreeNode* root) {
  vector<TreeNode*> waiting, group;
  TreeNode* node = root;
  int total = 0;
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);
      node = node->right;
    }
    node = waiting.back();
    waiting.pop_back();
    if (!group.empty() && group[0]->value != node->value) {
      for (TreeNode* crate : group) crate->value = total;   //@ write
      group.clear();
    }
    total += node->value;                          //@ load
    group.push_back(node);                         //@ load
    node = node->left;
  }
  for (TreeNode* crate : group) crate->value = total;   //@ last
  return root;
}
`,
      },
    },
    {
      id: 'take-the-lighter-ones-away',
      name: 'Walk from the lightest and take away',
      time: 'O(n)', space: 'O(h)',
      cost: 'One walk adds up all weights, a second one writes the numbers. Each visits every node once. Only the pile of open nodes takes room, at most one way down of h nodes.',
      idea: [
        'The same number can be read from the other end: all crates together, without those that are lighter. So add up everything first and call it `rest`.',
        'Now walk from light to heavy and take each crate away from the rest when you leave it. Whoever comes first of its weight finds only lighter ones gone. So the rest is its number.',
        'The next crates of the same weight need the same number. Keep it in `load`, and only take a new one when the weight changes. No crate has to wait.',
      ],
      right: 'Left branch, node, right branch meets the weights in an order that never falls. So when a weight shows up for the first time, all lighter crates have been taken away and none that is equal or heavier. What is left is the sum of all crates that are not lighter. For equal crates this number is the same, and it is kept until the weight changes.',
      use: 'The one to take here: no list of waiting crates, and each node is written the moment it is reached.',
      views: { tree: { type: 'tree', label: 'crates, below: what is written in' }, row: { type: 'row', label: 'the crates, light to heavy', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), order = inOrder(cells), notes = {}, out = [...cells], n = order.length, weights = order.map((i) => cells[i])
        let rest = sum(weights), load = 0
        const draw = (k) => ({ tree: { cells, kids, notes: { ...notes }, tone: { gone: order.slice(0, k), now: [order[k]] } }, row: { cells: weights, tone: { gone: range(0, k), now: [k] }, span: { load: [weights.indexOf(weights[k]), n - 1] } } })
        yield { at: 'all', say: `All crates together weigh ${rest}. From this, take away what is lighter.`, vars: { rest }, tree: { cells, kids, notes: {} }, row: { cells: weights, span: { rest: [0, n - 1] } } }
        for (const [k, i] of order.entries()) {
          const weight = weights[k], fresh = !k || weight !== weights[k - 1]
          if (fresh) load = rest
          notes[i] = out[i] = load
          const before = rest
          rest -= weight
          yield { at: [...(fresh ? ['fresh'] : []), 'write', 'take'], say: fresh ? `${k ? `All lighter ones are gone, and ${before} are left: the number for ${weight}` : `Nothing is lighter than the ${weight}, so it gets all ${before}`}. ${k === n - 1 ? 'It was the last.' : `Then take ${weight} away.`}` : `${weight} once more. Its twin is gone already, but it gets the same number, ${load}. ${k === n - 1 ? 'It was the last.' : `Take ${weight} away.`}`, vars: { rest, load }, ...draw(k) }
        }
        yield { at: 'done', say: 'Nothing is left. Every node holds what the ship carries when its crate is on board.', vars: { rest }, tree: { cells, kids, notes: { ...notes }, tone: { good: order } }, row: { cells: weights, tone: { good: range(0, n) } } }
        return out
      },
      code: {
        python: `
def weight_on_board(root):
    rest, waiting = 0, [root]
    while waiting:
        node = waiting.pop()
        if node:
            rest += node.value                     #@ all
            waiting += [node.left, node.right]
    node, before, load = root, None, 0
    while node or waiting:
        while node:
            waiting.append(node)
            node = node.left
        node = waiting.pop()
        weight = node.value
        if weight != before:
            load, before = rest, weight            #@ fresh
        node.value = load                          #@ write
        rest -= weight                             #@ take
        node = node.right
    return root                                    #@ done
`,
        js: `
function weightOnBoard(root) {
  const waiting = [root];
  let rest = 0;
  while (waiting.length > 0) {
    const node = waiting.pop();
    rest += node.value;                            //@ all
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  let node = root, before = null, load = 0;
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);
      node = node.left;
    }
    node = waiting.pop();
    const weight = node.value;
    if (weight !== before) {
      load = rest;                                 //@ fresh
      before = weight;                             //@ fresh
    }
    node.value = load;                             //@ write
    rest -= weight;                                //@ take
    node = node.right;
  }
  return root;                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static TreeNode weightOnBoard(TreeNode root) {
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    int rest = 0;
    while (!waiting.isEmpty()) {
      TreeNode crate = waiting.pop();
      rest += crate.value;                         //@ all
      if (crate.left != null) waiting.push(crate.left);
      if (crate.right != null) waiting.push(crate.right);
    }
    TreeNode node = root;
    int before = 0, load = 0;
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);
        node = node.left;
      }
      node = waiting.pop();
      int weight = node.value;
      if (weight != before) {
        load = rest;                               //@ fresh
        before = weight;                           //@ fresh
      }
      node.value = load;                           //@ write
      rest -= weight;                              //@ take
      node = node.right;
    }
    return root;                                   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

TreeNode* weightOnBoard(TreeNode* root) {
  vector<TreeNode*> waiting = {root};
  int rest = 0;
  while (!waiting.empty()) {
    TreeNode* crate = waiting.back();
    waiting.pop_back();
    rest += crate->value;                          //@ all
    if (crate->left) waiting.push_back(crate->left);
    if (crate->right) waiting.push_back(crate->right);
  }
  TreeNode* node = root;
  int before = 0, load = 0;
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);
      node = node->left;
    }
    node = waiting.back();
    waiting.pop_back();
    int weight = node->value;
    if (weight != before) {
      load = rest;                                 //@ fresh
      before = weight;                             //@ fresh
    }
    node->value = load;                            //@ write
    rest -= weight;                                //@ take
    node = node->right;
  }
  return root;                                     //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Loads equal crates one by one',
      js: `
function weightOnBoard(root) {
  const waiting = [];
  let node = root, total = 0;
  while (node || waiting.length) {
    while (node) { waiting.push(node); node = node.right; }
    node = waiting.pop();
    total += node.value;
    node.value = total;
    node = node.left;
  }
  return root;
}
`,
    },
    {
      name: 'Adds only its right branch',
      js: `
function weightOnBoard(root) {
  const nodes = [root], all = new Map();
  for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
  for (const node of nodes.reverse()) {
    const right = all.get(node.right) ?? 0;
    all.set(node, node.value + right + (all.get(node.left) ?? 0));
    node.value += right;
  }
  return root;
}
`,
    },
    {
      name: 'Hands down only what hangs above',
      js: `
function weightOnBoard(root) {
  function load(node, above) {
    if (!node) return 0;
    const weight = node.value, right = load(node.right, above);
    const left = load(node.left, above + weight);
    node.value = weight + right + above;
    return weight + right + left;
  }
  load(root, 0);
  return root;
}
`,
    },
    {
      name: 'Adds each weight only once',
      js: `
function weightOnBoard(root) {
  const nodes = [root];
  for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
  nodes.sort((a, b) => b.value - a.value);
  let total = 0, before = null;
  for (const node of nodes) {
    if (node.value !== before) total += node.value;
    before = node.value;
    node.value = total;
  }
  return root;
}
`,
    },
    {
      name: 'Forgets the lightest crates at the end',
      js: `
function weightOnBoard(root) {
  const waiting = [];
  let node = root, total = 0, group = [];
  while (node || waiting.length) {
    while (node) { waiting.push(node); node = node.right; }
    node = waiting.pop();
    if (group.length && group[0].value !== node.value) {
      for (const crate of group) crate.value = total;
      group = [];
    }
    total += node.value;
    group.push(node);
    node = node.left;
  }
  return root;
}
`,
    },
    {
      name: 'Overwrites weights it still needs',
      js: `
function weightOnBoard(root) {
  const nodes = [root];
  for (const node of nodes) for (const child of [node.left, node.right]) if (child) nodes.push(child);
  for (const node of nodes) {
    let total = 0;
    for (const other of nodes) if (other.value >= node.value) total += other.value;
    node.value = total;
  }
  return root;
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing the running total at once', text: 'With different values that is right. But the first of two equal values does not know yet that another one follows, and its sum is too small. Let equal ones wait, or go from the small end, where the first one already has the full number.', wrong: 'Loads equal crates one by one', shows: { root: [9, 9, 14] } },
    { title: 'Looking only into the right branch', text: 'In a node\'s own right branch hang larger values, but not all of them. If the node is on the left of its parent, the parent and everything on the right of it are larger too.', wrong: 'Adds only its right branch', shows: { root: [15, 6, 22] } },
    { title: 'Handing down too little', text: 'If you go down with the sum of what lies above, the left child also needs the whole right branch of its parent. The value of the parent alone is not enough.', wrong: 'Hands down only what hangs above', shows: { root: [15, 6, 22] } },
    { title: 'Reading a value that is replaced already', text: 'After a node has its new number, the old one is gone. Every later sum that reads this node is wrong. Copy the values first, or walk so that no node is read again.', wrong: 'Overwrites weights it still needs', shows: { root: [5, 2, 7] } },
    { title: 'Forgetting the last group', text: 'If a group gets its number when a smaller value comes, nobody gives one to the group of the smallest value. After the loop the same lines are needed once more.', wrong: 'Forgets the lightest crates at the end', shows: { root: [12, 4] } },
  ],
  questions: [
    { q: 'Is the result still a search tree?', a: 'No, it is in order the other way round: the larger a value was, the smaller its new number. So on the left of a node now stand numbers that are at least as large, on the right smaller or equal ones.' },
    { q: 'What changes when only strictly larger values count?', a: 'Then a value needs the rest after all equal ones were taken away as well. Walk from the large end and write down the total before the first value of each group is added.' },
    { q: 'Can it be done without a pile or recursion?', a: 'Yes. A walk can borrow empty arrows: the last node before a node points back to it for a while, and the arrow is removed on the way back. That takes O(1) room, but the tree is changed while you walk.' },
    { q: 'What if the tree is not a search tree?', a: 'Collect all nodes, sort them by value and walk through the sorted list with a running total. That costs O(n log n). In a search tree the sorting is done already.' },
  ],
  related: ['inorder-walk-of-a-tree', 'sum-of-a-range-in-a-search-tree', 'smallest-difference-in-a-search-tree'],
}
