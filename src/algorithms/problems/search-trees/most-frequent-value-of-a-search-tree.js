// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// Amounts that never fall as a search tree, level by level. top(lo, hi) proposes the node on top of a part.
// Equal ones have to hang on the left, so the last one of its run is taken.
const treeFrom = (sorted, top) => {
  const out = [], waiting = [[0, sorted.length - 1]], last = sorted.map((_, i) => i)
  for (let i = sorted.length - 2; i >= 0; i--) if (sorted[i] === sorted[i + 1]) last[i] = last[i + 1]
  for (const [lo, hi] of waiting) {
    if (lo > hi) { out.push(null); continue }
    const middle = Math.min(hi, last[top(lo, hi)])
    out.push(sorted[middle])
    waiting.push([lo, middle - 1], [middle + 1, hi])
  }
  while (out.at(-1) === null) out.pop()
  return out
}
// The places of a tree from the smallest amount to the largest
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
// The first amount that hangs on the wrong side of a node above it. Equal ones belong on the left.
const misplaced = (cells) => {
  const kids = kidsOf(cells), waiting = cells.length ? [[0, -Infinity, Infinity]] : []
  for (const [i, low, high] of waiting) {
    if (cells[i] <= low || cells[i] > high) return cells[i]
    const [l, r] = kids[i]
    if (l !== null) waiting.push([l, low, cells[i]])
    if (r !== null) waiting.push([r, cells[i], high])
  }
  return undefined
}
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const rising = (a, b) => a - b
const winnersOf = (sorted) => { const many = new Map(); for (const x of sorted) many.set(x, (many.get(x) ?? 0) + 1); const best = Math.max(...many.values()); return [...many].filter(([, n]) => n === best).map(([x]) => x) }

export default {
  rank: 13002,
  title: 'Most frequent value of a search tree',
  also: ['find the mode in a binary search tree', 'mode of a BST', 'most common elements of a search tree'],
  level: 'easy',
  sections: ['hashing', 'binary-trees'],
  parts: { 'search-trees': 'sorted-order', hashing: 'frequency-counting', 'binary-trees': 'traversals' },
  tags: ['tree', 'depth-first search', 'counting', 'stack'],
  topics: ['bst', 'trees'],
  about: 'The bookings of an account hang in a search tree by amount. Which amounts were booked most often, and can you tell without a tally?',

  task: [
    'All bookings of an account hang in a search tree by their amount. What was paid out is negative, what was paid in is positive. At every node smaller amounts are on the left and larger ones on the right. If an amount was booked several times, each booking has a node of its own, and equal amounts belong on the left.',
    'You get the `root`. Return the amounts that were booked most often, from the smallest to the largest. If several share the first place, return all of them, each once. The samples list a tree level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'commonAmounts',
    takes: { root: { type: 'tree', label: 'Bookings, level by level', min: -100000, max: 100000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
    valid({ root }) {
      const odd = misplaced(root)
      return odd === undefined ? undefined : `${odd} is in the wrong place. Smaller and equal amounts belong on the left, larger ones on the right.`
    },
  },
  examples: [
    { in: { root: [18, -35, 60, -50, null, 40, null, null, -35, null, 60] }, out: [-35, 60], why: 'Both -35 and 60 were booked twice, all others once. The two nodes with the same amount do not hang directly below each other.' },
    { in: { root: [12, 12, 30, 12] }, out: [12], why: 'The 12 occurs three times in a row on the left, the 30 only once.' },
    { in: { root: [25, -8, 90] }, out: [-8, 25, 90], why: 'Each amount occurs once. So all three share the first place.' },
  ],
  limits: [
    { is: '1 to 100,000 bookings', so: 'They can hang in a single long branch. Then a recursion is 100,000 calls deep, so keep a pile of your own.' },
    { is: 'Amounts from -100,000 to 100,000', so: 'Below zero as well. So no number is free to mean “nothing seen yet”.' },
  ],
  hints: [
    'With a tally for every amount this can be done for any tree. What do you know about the place of equal amounts when the tree is a search tree?',
    'Read the amounts in rising order: left branch, node, right branch. Equal ones come directly after each other. What do you need to remember to know how long a run is?',
    'Compare after every node and not only when a run ends. What has to happen to the winners so far when a run gets longer than all before?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'bookings in the tree' }, row: { type: 'row', label: 'the same amounts in rising order', index: false } },
    *steps({ root }) {
      const order = inOrder(root), draw = (say, tone = {}, span = {}) => ({ say, tree: { cells: root, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((k) => order[k])])) }, row: { cells: order.map((i) => root[i]), tone, span } })
      yield draw('Seven bookings hang in a search tree. Negative amounts were paid out, positive ones paid in.')
      yield draw('-35 was booked twice. One node is the left child of 18, the other hangs two lines further down.', { now: [1, 2] })
      yield draw('60 was booked twice as well. This is the largest amount, and it counts like any other.', { kept: [1, 2], now: [5, 6] })
      yield draw('-50, 18 and 40 occur only once.', { kept: [1, 2, 5, 6], bad: [0, 3, 4] })
      yield draw('Two amounts share the first place. Return both, the smaller one first: -35 and 60.', { good: [1, 2, 5, 6] })
    },
  },
  hidden: [
    { name: 'One booking', in: { root: [-100000] }, breaks: 'Waiting for a second amount before anything is compared. There is none, and this one was booked most often.', catches: ['Compares only when the amount changes'] },
    { name: 'The largest amount wins', in: { root: [10, 4, 25, null, null, 25] }, breaks: 'Comparing a run only when the next amount comes. After the two 25s nothing comes any more.', catches: ['Compares only when the amount changes'] },
    { name: 'Equal amounts far apart', in: { root: [20, 5, 30, null, 20] }, breaks: 'Looking for equal amounts only between a node and its child. Between the two 20s hangs a 5.', catches: ['Counts only what hangs directly together'] },
    { name: 'Each amount once', in: { root: [0, -7, 3, -9, -2, null, 100000] }, breaks: 'Returning a single winner, or the winners as they stand in the tree. All six belong in the answer, in rising order.', catches: ['Returns only one amount', 'Returns them as they stand in the tree'] },
    { name: 'A better one comes later', in: { root: [9, 3, 14, 3, null, 14, null, null, null, 14] }, breaks: 'Keeping the winners of before. The 3 led with two bookings, but the 14 has three.', catches: ['Keeps the winners of before'] },
    { name: 'Below and above zero', in: { root: [0, -1, 1, -1, null, 1] }, breaks: 'Comparing amounts without their sign. -1 and 1 are different amounts, and each was booked twice.', catches: ['Returns only one amount', 'Compares only when the amount changes'] },
    { name: 'Always the same amount', in: { root: [6, 6, null, 6, null, 6, null, 6] }, breaks: 'Waiting for the amount to change. Here it never does, and the 6 has to be in the answer once.', catches: ['Compares only when the amount changes'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Keeping amounts that led for a while. Runs of many lengths follow each other, and the first place changes again and again.', catches: ['Keeps the winners of before', 'Counts only what hangs directly together'] },
    { name: 'Largest size, each amount once', size: 100000, make: 'worst', breaks: 'A recursion down to the smallest amount, 100,000 calls deep. And all amounts are winners.', catches: ['Returns only one amount'] },
    { name: 'Largest size, one amount only', size: 100000, make: (r, n) => ({ root: treeFrom(Array(n).fill(-5), (lo, hi) => hi) }), want: () => [-5], breaks: 'Comparing a run only when it ends. All 100,000 bookings are one single run, in one branch to the left.', catches: ['Compares only when the amount changes'] },
    { name: 'Largest size, the last one wins', size: 100000, make: (r, n) => { const k = Math.floor((n - 4) / 3); return { root: treeFrom([...range(0, n - 4 - 3 * k).map((i) => i - 2), ...range(0, k).flatMap((i) => [i, i, i]), ...Array(4).fill(70000)], (lo, hi) => (lo + hi) >> 1) } }, want: () => [70000], breaks: 'Forgetting the run at the end, or keeping the 33,332 amounts that led with three bookings before the last one came with four.', catches: ['Compares only when the amount changes', 'Keeps the winners of before'] },
  ],
  random(r, n = r.int(1, 9)) {
    const most = n > 20 ? 100000 : r.pick([2, 4, 9]), some = n > 20 ? r.ints(Math.max(1, n >> 3), -most, most) : null
    return { root: treeFrom(r.list(n, () => (some ? r.pick(some) : r.int(-most, most))).sort(rising), r.int) }
  },
  worst: (n) => ({ root: treeFrom(range(0, n).map((i) => i - (n >> 1)), (lo, hi) => hi) }),

  approaches: [
    {
      id: 'tally',
      name: 'Keep a tally for every amount',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Counting takes one step for each node. In the end the winners are sorted, and that can be all n amounts. The map has an entry for each different amount.',
      idea: [
        'Walk through the tree in any order and count for each amount how often it has come. A map from amount to count does that.',
        'Then look for the largest count, pick all amounts that have it, and put them in order.',
      ],
      right: 'Every node is counted once, so in the end each count is exact. The largest of them belongs to the amounts that were booked most often, and every amount with this count is picked.',
      use: 'When the tree is no search tree, or when you need the counts of all amounts anyway.',
      views: { tree: { type: 'tree', label: 'bookings' }, tally: { type: 'map', label: 'tally: how often each amount came' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), tally = new Map(), waiting = [0], done = []
        while (waiting.length) {
          const i = waiting.pop(), amount = cells[i], n = (tally.get(amount) ?? 0) + 1
          tally.set(amount, n)
          yield { at: 'tally', say: n === 1 ? `${amount} comes for the first time. It gets an entry with a 1.` : `${amount} is in the map already. Now it was booked ${times(n)}.`, tree: { cells, kids, tone: { kept: [...done], now: [i] } }, tally: { pairs: [...tally], tone: { now: [amount] } } }
          done.push(i)
          for (const k of kids[i]) if (k !== null) waiting.push(k)
        }
        const best = Math.max(...tally.values()), first = [...tally.keys()].filter((a) => tally.get(a) === best), winners = first.sort(rising)
        yield { at: 'best', say: `The largest count in the map is ${best}.`, vars: { best }, tree: { cells, kids, tone: { kept: done } }, tally: { pairs: [...tally], tone: { now: first } } }
        yield { at: 'pick', say: winners.length === 1 ? `Only ${winners[0]} has it. That is the answer.` : `${listed(winners)} have it. Put in order, they are the answer.`, vars: { best }, tree: { cells, kids, tone: { good: done.filter((i) => winners.includes(cells[i])) } }, tally: { pairs: [...tally], tone: { good: winners } } }
        return winners
      },
      code: {
        python: `
def common_amounts(root):
    tally, waiting = {}, [root]
    while waiting:
        node = waiting.pop()
        if node:
            tally[node.value] = tally.get(node.value, 0) + 1    #@ tally
            waiting += [node.left, node.right]
    best = max(tally.values())                                  #@ best
    return sorted(a for a in tally if tally[a] == best)         #@ pick
`,
        js: `
function commonAmounts(root) {
  const tally = new Map(), waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    tally.set(node.value, (tally.get(node.value) ?? 0) + 1);    //@ tally
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  let best = 0;
  for (const count of tally.values()) best = Math.max(best, count);   //@ best
  const winners = [...tally.keys()].filter((a) => tally.get(a) === best);   //@ pick
  return winners.sort((a, b) => a - b);                         //@ pick
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] commonAmounts(TreeNode root) {
    Map<Integer, Integer> tally = new HashMap<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      tally.merge(node.value, 1, Integer::sum);                 //@ tally
      if (node.left != null) waiting.push(node.left);
      if (node.right != null) waiting.push(node.right);
    }
    int best = Collections.max(tally.values());                 //@ best
    return tally.keySet().stream().filter(a -> tally.get(a) == best)   //@ pick
        .mapToInt(a -> a).sorted().toArray();                   //@ pick
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> commonAmounts(TreeNode* root) {
  unordered_map<int, int> tally;
  vector<TreeNode*> waiting = {root};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    tally[node->value]++;                                       //@ tally
    if (node->left) waiting.push_back(node->left);
    if (node->right) waiting.push_back(node->right);
  }
  int best = 0;
  for (auto& [amount, count] : tally) best = max(best, count);  //@ best
  vector<int> winners;
  for (auto& [amount, count] : tally) {
    if (count == best) winners.push_back(amount);               //@ pick
  }
  sort(winners.begin(), winners.end());                         //@ pick
  return winners;
}
`,
      },
    },
    {
      id: 'length-of-the-run',
      name: 'Read in rising order and measure each run',
      time: 'O(n)', space: 'O(h)',
      cost: 'Each node is put on the pile once and taken off once, with two comparisons. Besides the answer only the pile takes room, at most one way down of h nodes.',
      idea: [
        'Left branch, node, right branch: read like this, a search tree gives its amounts in rising order. So equal amounts come directly after each other, wherever they hang.',
        'Then one counter is enough. If the amount is the same as the one `before`, `count` goes up by one, otherwise a new run begins with 1.',
        'Compare `count` with `best` at every node. If it is larger, throw away all winners so far. If it is then equal, the amount joins them. So nothing is left to do after the last node.',
      ],
      right: 'In rising order no other amount can stand between two equal ones, so a run holds all bookings of an amount. Its count grows one by one and passes every number up to its full length. So it meets `best` exactly once at the moment that counts, and a run that is longer than all before clears the list first. What is in the list in the end has the full length `best`, in rising order.',
      use: 'The one to take for a search tree: no map, no sorting, and it works for amounts of any size.',
      views: { tree: { type: 'tree', label: 'bookings' }, row: { type: 'row', label: 'read in rising order', index: false }, winners: { type: 'row', label: 'winners so far', index: false } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), order = inOrder(cells, kids), passed = []
        let count = 0, best = 0, winners = [], from = 0
        for (const [k, i] of order.entries()) {
          const amount = cells[i], again = k > 0 && cells[order[k - 1]] === amount, old = best
          if (again) count++
          else { count = 1; from = k }
          const better = count > best, join = count >= best
          if (better) { best = count; winners = [] }
          if (join) winners.push(amount)
          passed.push(amount)
          const what = again ? `${amount} again, so its run has length ${count}.` : k ? `${amount} is new, a run of 1 begins.` : `The smallest amount is ${amount}. Its run has length 1.`
          const then = better ? (old ? `Longer than all before: clear the winners, and ${amount} leads alone.` : 'It is the first winner.') : join ? `That is as long as the best, so it joins the winners.` : `The best has length ${best}, so nothing changes.`
          yield { at: [again ? 'again' : 'new', ...(better ? ['better'] : []), ...(join ? ['join'] : []), 'step'], say: `${what} ${then}`, vars: { count, best }, tree: { cells, kids, tone: { kept: order.slice(0, k), now: [i] } }, row: { cells: [...passed], tone: { now: [k] }, span: { count: [from, k] } }, winners: { cells: [...winners], tone: join ? { good: [winners.length - 1] } : {} } }
        }
        yield { at: 'done', say: `All amounts are read. ${winners.length === 1 ? `Only ${winners[0]} was` : `${listed(winners)} were`} booked ${times(best)}.`, vars: { best }, tree: { cells, kids, tone: { good: order.filter((i) => winners.includes(cells[i])) } }, row: { cells: passed, tone: { good: range(0, passed.length).filter((k) => winners.includes(passed[k])) } }, winners: { cells: winners, tone: { good: range(0, winners.length) } } }
        return winners
      },
      code: {
        python: `
def common_amounts(root):
    waiting, winners = [], []
    node, before = root, None
    count = best = 0
    while node or waiting:
        while node:
            waiting.append(node)
            node = node.left
        node = waiting.pop()
        if node.value == before:
            count += 1                       #@ again
        else:
            count = 1                        #@ new
        if count > best:
            best, winners = count, []        #@ better
        if count == best:
            winners.append(node.value)       #@ join
        before = node.value                  #@ step
        node = node.right                    #@ step
    return winners                           #@ done
`,
        js: `
function commonAmounts(root) {
  const waiting = [];
  let node = root, before = null, count = 0, best = 0, winners = [];
  while (node || waiting.length > 0) {
    while (node) {
      waiting.push(node);
      node = node.left;
    }
    node = waiting.pop();
    if (node.value === before) {
      count++;                               //@ again
    } else {
      count = 1;                             //@ new
    }
    if (count > best) {
      best = count;                          //@ better
      winners = [];                          //@ better
    }
    if (count === best) {
      winners.push(node.value);              //@ join
    }
    before = node.value;                     //@ step
    node = node.right;                       //@ step
  }
  return winners;                            //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] commonAmounts(TreeNode root) {
    Deque<TreeNode> waiting = new ArrayDeque<>();
    List<Integer> winners = new ArrayList<>();
    TreeNode node = root, before = null;
    int count = 0, best = 0;
    while (node != null || !waiting.isEmpty()) {
      while (node != null) {
        waiting.push(node);
        node = node.left;
      }
      node = waiting.pop();
      if (before != null && node.value == before.value) {
        count++;                             //@ again
      } else {
        count = 1;                           //@ new
      }
      if (count > best) {
        best = count;                        //@ better
        winners.clear();                     //@ better
      }
      if (count == best) {
        winners.add(node.value);             //@ join
      }
      before = node;                         //@ step
      node = node.right;                     //@ step
    }
    return winners.stream().mapToInt(a -> a).toArray();   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> commonAmounts(TreeNode* root) {
  vector<TreeNode*> waiting;
  vector<int> winners;
  TreeNode *node = root, *before = nullptr;
  int count = 0, best = 0;
  while (node || !waiting.empty()) {
    while (node) {
      waiting.push_back(node);
      node = node->left;
    }
    node = waiting.back();
    waiting.pop_back();
    if (before && node->value == before->value) {
      count++;                               //@ again
    } else {
      count = 1;                             //@ new
    }
    if (count > best) {
      best = count;                          //@ better
      winners.clear();                       //@ better
    }
    if (count == best) {
      winners.push_back(node->value);        //@ join
    }
    before = node;                           //@ step
    node = node->right;                      //@ step
  }
  return winners;                            //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only when the amount changes',
      js: `
function commonAmounts(root) {
  const waiting = [];
  let node = root, before = null, count = 0, best = 0, winners = [];
  while (node || waiting.length) {
    while (node) { waiting.push(node); node = node.left; }
    node = waiting.pop();
    if (node.value === before) count++;
    else {
      if (count > best) { best = count; winners = []; }
      if (count === best && count) winners.push(before);
      count = 1;
    }
    before = node.value;
    node = node.right;
  }
  return winners;
}
`,
    },
    {
      name: 'Returns only one amount',
      js: `
function commonAmounts(root) {
  const waiting = [];
  let node = root, before = null, count = 0, best = 0, winner = 0;
  while (node || waiting.length) {
    while (node) { waiting.push(node); node = node.left; }
    node = waiting.pop();
    count = node.value === before ? count + 1 : 1;
    if (count > best) { best = count; winner = node.value; }
    before = node.value;
    node = node.right;
  }
  return [winner];
}
`,
    },
    {
      name: 'Keeps the winners of before',
      js: `
function commonAmounts(root) {
  const waiting = [], winners = new Set();
  let node = root, before = null, count = 0, best = 0;
  while (node || waiting.length) {
    while (node) { waiting.push(node); node = node.left; }
    node = waiting.pop();
    count = node.value === before ? count + 1 : 1;
    if (count >= best) { best = count; winners.add(node.value); }
    before = node.value;
    node = node.right;
  }
  return [...winners];
}
`,
    },
    {
      name: 'Counts only what hangs directly together',
      js: `
function commonAmounts(root) {
  const waiting = [[root, 1]], tally = new Map();
  while (waiting.length) {
    const [node, count] = waiting.pop();
    tally.set(node.value, Math.max(count, tally.get(node.value) ?? 0));
    for (const child of [node.left, node.right]) if (child) waiting.push([child, child.value === node.value ? count + 1 : 1]);
  }
  let best = 0;
  for (const count of tally.values()) best = Math.max(best, count);
  return [...tally.keys()].filter((a) => tally.get(a) === best).sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Returns them as they stand in the tree',
      js: `
function commonAmounts(root) {
  const tally = new Map(), waiting = [root];
  for (const node of waiting) {
    tally.set(node.value, (tally.get(node.value) ?? 0) + 1);
    for (const child of [node.left, node.right]) if (child) waiting.push(child);
  }
  let best = 0;
  for (const count of tally.values()) best = Math.max(best, count);
  return [...tally.keys()].filter((a) => tally.get(a) === best);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the last run', text: 'If a run is compared when the next value begins, the run of the largest value never gets its turn. Either repeat the comparison after the walk, or compare at every node, then there is no last case.', wrong: 'Compares only when the amount changes', shows: { root: [10, 4, 25, null, null, 25] } },
    { title: 'Not clearing the list of winners', text: 'Early on every run of length 1 is a winner. As soon as one reaches length 2, all of them are out. A list that only grows keeps them in the answer.', wrong: 'Keeps the winners of before', shows: { root: [5, 5, 8, 2] } },
    { title: 'Searching for equal values only next door', text: 'An equal value need not be the child of its twin. It can hang at the right end of the whole left branch, with smaller values in between. Only the order of reading brings them together.', wrong: 'Counts only what hangs directly together', shows: { root: [20, 5, 30, null, 20] } },
    { title: 'Using a number for “nothing yet”', text: 'If `before` begins with 0 or -1 and the counter with 1, a first value of 0 or -1 is counted once too often. Take an empty mark, or begin the counter with 0.' },
  ],
  questions: [
    { q: 'Why can equal values not be separated in rising order?', a: 'Rising means that nothing smaller comes later. If another value stood between two equal ones, it would have to be at least as large as the first and at most as large as the second, so it would be equal too.' },
    { q: 'Does it matter on which side equal values hang?', a: 'Not for this way. On the left, on the right or on both sides: reading from left to right gives a row that never falls. Only a search for a single value has to know where to go on.' },
    { q: 'Is the map not just as fast?', a: 'About, yes. It needs an entry for each different value and sorts the winners. The walk in order needs only the nodes of one way down, and its answer is in order from the start.' },
    { q: 'How do I find the k most frequent values?', a: 'The runs give each value with its count, one after the other. Keep the k best of them in a small heap, with the smallest count on top, and throw that one out when a better one comes.' },
  ],
  related: ['smallest-difference-in-a-search-tree', 'k-most-frequent-values', 'k-th-smallest-in-a-search-tree'],
}
