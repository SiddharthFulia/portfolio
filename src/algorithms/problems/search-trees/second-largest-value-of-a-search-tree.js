// The two children of each place in the list of a tree, null for none
const kidsOf = (cells) => {
  const kids = cells.map(() => [null, null])
  let at = 1
  cells.forEach((v, i) => { if (v !== null) for (let side = 0; side < 2; side++, at++) if (at < cells.length && cells[at] !== null) kids[i][side] = at })
  return kids
}
// Bids that never fall as a search tree, level by level. top(lo, hi) proposes the node on top of a part.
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
// The first bid that hangs on the wrong side of a node above it. Equal ones belong on the left.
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
// A node and everything that hangs below it
const branch = (kids, top) => { const out = top === null ? [] : [top]; for (const i of out) out.push(...kids[i].filter((k) => k !== null)); return out }
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 13004,
  title: 'Second-largest value of a search tree',
  also: ['second largest element in a BST', 'second highest node of a binary search tree', 'second-price auction'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { 'search-trees': 'search-from-the-root' },
  tags: ['tree', 'binary search'],
  topics: ['bst', 'trees'],
  about: 'In a silent auction the winner pays what the second-highest bid says. All bids hang in a search tree. Where is that one?',

  task: [
    'In a silent auction everybody writes down one bid for a picture, and the bids hang in a search tree. At every node smaller amounts are on the left and larger ones on the right. Equal amounts belong on the left. The highest bid wins, but the winner pays only as much as the second-highest bid says.',
    'You get the `root`. Return the second-highest bid. If two people share the highest one, the price is this very amount. With a single bid nobody else wanted the picture, so return 0. The samples list a tree level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'priceToPay',
    takes: { root: { type: 'tree', label: 'Bids, level by level', min: 1, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int',
    valid({ root }) {
      const odd = misplaced(root)
      return odd === undefined ? undefined : `${odd} is in the wrong place. Smaller and equal bids belong on the left, larger ones on the right.`
    },
  },
  examples: [
    { in: { root: [340, 120, 900, 60, 200, 700, null, null, null, null, null, 520, 860] }, out: 860, why: '900 wins. The next lower bid is 860. It hangs two lines below 900, while 340 directly above 900 is much smaller.' },
    { in: { root: [45, 30, 80, null, 38] }, out: 45, why: 'Nothing hangs below the winner 80. So the bid above it is the second-highest.' },
    { in: { root: [610, 150, null, null, 610] }, out: 610, why: 'Two people bid 610. One of them wins and pays the 610 of the other.' },
    { in: { root: [75] }, out: 0, why: 'There is only one bid, so there is no second one.' },
  ],
  limits: [
    { is: '1 to 100,000 bids', so: 'All of them can hang in one long chain. A recursion would then be 100,000 calls deep, a loop has no trouble.' },
    { is: 'Each bid from 1 to 1,000,000', so: 'No bid is 0. So a 0 can mean that no second one has been seen yet.' },
  ],
  hints: [
    'Where does the largest value of a search tree hang? You can walk there without looking to the left even once.',
    'Once you are there: which nodes are larger than the one directly above it, but not larger than the winner?',
    'Everything between the two hangs in the left branch of the winner. Which node of that branch is the largest, and what if there is no such branch?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'bids in the tree' } },
    *steps({ root }) {
      yield { say: 'Eight bids for a picture hang in a search tree. Smaller ones are on the left, larger ones on the right.', tree: { cells: root } }
      yield { say: '900 is the highest bid. It wins the picture.', tree: { cells: root, tone: { now: [2] } } }
      yield { say: '340 hangs directly above it, but this is not the second-highest. 520, 700 and 860 are larger.', tree: { cells: root, tone: { now: [2], bad: [0] } } }
      yield { say: '860 is the highest of all the others. The winner pays 860.', tree: { cells: root, tone: { now: [2], good: [12] } } }
    },
  },
  hidden: [
    { name: 'The largest possible single bid', in: { root: [1000000] }, breaks: 'Beginning with the root as the second-highest bid. Here it is the only one, so the price is 0.', catches: ['Takes a single bid as its own second'] },
    { name: 'First left, then right', in: { root: [50, null, 90, 60, null, 55, 80] }, breaks: 'Stopping at 60, directly below the winner. On its right hangs 80, and that is more.', catches: ['Takes the left child of the largest', 'Always takes the node above the largest'] },
    { name: 'The winner on top', in: { root: [80, 35, null, 10, 60] }, breaks: 'Expecting a node above the winner. There is none here, and the 35 directly below it is not the second-highest.', catches: ['Always takes the node above the largest', 'Takes the left child of the largest'] },
    { name: 'The same highest bid twice', in: { root: [20, null, 90, 90] }, breaks: 'Looking for an amount that is really smaller than the highest one. Two people bid 90, so 90 is the price.', catches: ['Wants an amount below the highest'] },
    { name: 'Equal, but not next to each other', in: { root: [90, 20, null, null, 90] }, breaks: 'Looking for the twin of the highest bid only directly below it. It hangs on the right of the 20.', catches: ['Wants an amount below the highest', 'Takes the left child of the largest'] },
    { name: 'Nothing below the winner', in: { root: [300, 150, 420] }, breaks: 'Searching only below the winner. Nothing hangs there, and the 300 above it is the answer.', catches: ['Looks only below the largest'] },
    { name: 'Two bids, the smaller one on top', in: { root: [1, null, 2] }, breaks: 'Giving up when the winner has no branch of its own. The price is 1.', catches: ['Looks only below the largest'] },
    { name: 'Always the same bid', in: { root: [7, 7, null, 7] }, breaks: 'Waiting for another amount. All three people bid 7, so the winner pays 7 as well.', catches: ['Wants an amount below the highest'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Adding wrong branches to the search. Of 100,000 bids only those at the right edge can matter.' },
    { name: 'Largest size, higher and higher', size: 100000, make: 'worst', breaks: 'A recursion to the right, 100,000 calls deep. The winner hangs at the very bottom, and nothing below it.', catches: ['Looks only below the largest'] },
    { name: 'Largest size, lower and lower', size: 100000, make: (r, n) => ({ root: treeFrom(range(1, n + 1), (lo, hi) => hi) }), want: ({ root }) => root.length >> 1, breaks: 'Walking down to the end of the chain. The winner is the root here, and the second one is its left child.' },
    { name: 'Largest size, a long way back up', size: 100000, make: (r, n) => ({ root: treeFrom(range(1, n + 1), (lo, hi) => (hi === n - 1 ? hi : lo)) }), breaks: 'Stopping at the left child of the root. From there the amounts rise on the right, and the second-highest is the last of 100,000.', catches: ['Takes the left child of the largest', 'Always takes the node above the largest'] },
  ],
  random(r, n = r.int(1, 9)) {
    const most = n > 20 ? 1000000 : r.pick([4, 9, 30])
    return { root: treeFrom(r.list(n, () => r.int(1, most)).sort((a, b) => a - b), r.int) }
  },
  worst: (n) => ({ root: treeFrom(range(1, n + 1), (lo) => lo) }),

  approaches: [
    {
      id: 'two-best-of-all',
      name: 'Look at every bid and keep the two best',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every bid is put on the pile once and compared at most twice. With 100,000 bids that is quick, but nearly all of this work is for amounts that cannot win.',
      idea: [
        'Forget the order of the tree and walk through all nodes. Keep two numbers, the `best` bid so far and the `second` one.',
        'If a bid is higher than the best, the best moves down to second place, and the new one takes the first. If it is only higher than the second, it takes the second place.',
      ],
      right: 'After each node the two numbers are the two highest of all bids seen so far. A new bid can only take one of these places or none, and the three cases cover that. An equal bid lands in second place, as it should.',
      use: 'When the amounts hang in no order, in any tree or any list.',
      views: { tree: { type: 'tree', label: 'bids' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), waiting = [0], done = []
        let best = 0, second = 0, first = null, next = null
        while (waiting.length) {
          const i = waiting.pop(), bid = cells[i], old = best, was = second, higher = bid > best, between = !higher && bid > second
          if (higher) { second = best; best = bid; next = first; first = i }
          if (between) { second = bid; next = i }
          const say = higher ? (old ? `${bid} beats ${old}. So ${old} moves down to second place.` : `${bid} is the first bid, and the best so far.`) : between ? `${bid} does not beat ${best}, but ${was ? `it is more than ${was}. It` : 'it'} takes second place.` : `${bid} is not above ${was}, so neither place changes.`
          yield { at: higher ? 'best' : between ? 'second' : 'look', say, vars: { best, second }, tree: { cells, kids, tone: { kept: [...done], now: [i], good: [next].filter((k) => k !== null && k !== i), pair: [first].filter((k) => k !== i) } } }
          done.push(i)
          for (const k of kids[i]) if (k !== null) waiting.push(k)
        }
        yield { at: 'done', say: second ? `All bids are seen. ${best} wins and pays ${second}.` : `${best} was the only bid. The price is 0.`, vars: { best, second }, tree: { cells, kids, tone: { kept: done, pair: [first], good: next === null ? [] : [next] } } }
        return second
      },
      code: {
        python: `
def price_to_pay(root):
    best = second = 0
    waiting = [root]
    while waiting:
        node = waiting.pop()
        if node.value > best:                  #@ look
            second = best                      #@ best
            best = node.value                  #@ best
        elif node.value > second:              #@ look
            second = node.value                #@ second
        if node.left:
            waiting.append(node.left)
        if node.right:
            waiting.append(node.right)
    return second                              #@ done
`,
        js: `
function priceToPay(root) {
  let best = 0, second = 0;
  const waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (node.value > best) {                   //@ look
      second = best;                           //@ best
      best = node.value;                       //@ best
    } else if (node.value > second) {          //@ look
      second = node.value;                     //@ second
    }
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  return second;                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int priceToPay(TreeNode root) {
    int best = 0, second = 0;
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    while (!waiting.isEmpty()) {
      TreeNode node = waiting.pop();
      if (node.value > best) {                 //@ look
        second = best;                         //@ best
        best = node.value;                     //@ best
      } else if (node.value > second) {        //@ look
        second = node.value;                   //@ second
      }
      if (node.left != null) waiting.push(node.left);
      if (node.right != null) waiting.push(node.right);
    }
    return second;                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int priceToPay(TreeNode* root) {
  int best = 0, second = 0;
  vector<TreeNode*> waiting = {root};
  while (!waiting.empty()) {
    TreeNode* node = waiting.back();
    waiting.pop_back();
    if (node->value > best) {                  //@ look
      second = best;                           //@ best
      best = node->value;                      //@ best
    } else if (node->value > second) {         //@ look
      second = node->value;                    //@ second
    }
    if (node->left) waiting.push_back(node->left);
    if (node->right) waiting.push_back(node->right);
  }
  return second;                               //@ done
}
`,
      },
    },
    {
      id: 'right-edge-then-one-branch',
      name: 'Down the right edge, then into one branch',
      time: 'O(h)', space: 'O(1)',
      cost: 'At most one node is visited on each level, h in all. In a well-balanced tree with 100,000 bids that is about 17, and in a single long chain it can be all of them.',
      idea: [
        'Go to the right as long as you can. Each step to the right leaves a bid behind that is smaller than all that follow, so remember the last one of them as `second`. Its left branch is smaller still and needs no look.',
        'Where nothing hangs on the right any more, you have found the winner. Only its left branch can hold amounts between `second` and the winner.',
        'So step into this branch and go to the right again until the end. Each node on this way is higher than the one before. Without such a branch the remembered bid stays.',
      ],
      right: 'The last node at the right edge has nothing larger than itself, so it is the winner. All other nodes of the tree are the one above it, things smaller than that one, or nodes in the left branch of the winner. These are larger than the node above, so if there are any, the largest of them is the answer, and it hangs at the right end of the branch. If there are none, the node above is.',
      use: 'The one to take for a search tree. The same two moves find the next smaller value of any node with a left branch.',
      views: { tree: { type: 'tree', label: 'bids' } },
      *steps({ root: cells }) {
        const kids = kidsOf(cells), gone = []
        const all = branch(kids, 0).length
        let second = 0, held = null, node = 0, seen = 1
        const draw = (at, say, tone) => ({ at, say, vars: { second }, tree: { cells, kids, tone: { gone: [...gone], ...tone } } })
        const mark = () => (held === null ? [] : [held])
        yield draw('begin', `No second bid is known yet, so \`second\` is 0. Begin at the top, at ${cells[0]}.`, { now: [0] })
        while (kids[node][1] !== null) {
          const old = held, left = branch(kids, kids[node][0])
          if (old !== null) gone.push(old)
          gone.push(...left)
          second = cells[node]; held = node; node = kids[node][1]; seen++
          yield draw('right', `${cells[node]} on the right is higher, so ${second} can at best be second.${left.length ? ` ${left.length === 1 ? 'The bid' : `All ${left.length} bids`} on its left ${left.length === 1 ? 'is' : 'are'} out.` : ''}`, { kept: mark(), now: [node] })
        }
        const winner = node
        node = kids[node][0]
        yield draw('left', `Nothing hangs on the right of ${cells[winner]}, so it wins. ${node === null ? 'Its left branch is empty too.' : `Only its left branch can hold something ${held === null ? 'close to it' : `between ${second} and ${cells[winner]}`}.`}`, { kept: mark(), pair: [winner], now: node === null ? [] : [node] })
        while (node !== null) {
          const left = branch(kids, kids[node][0]), right = kids[node][1]
          if (held !== null) gone.push(held)
          gone.push(...left)
          second = cells[node]; held = node; node = right; seen++
          yield draw('closer', `${second} is the best second bid so far. ${right === null ? 'Nothing hangs on its right, so nothing comes closer.' : `But ${cells[right]} on its right is higher again.`}`, { kept: mark(), pair: [winner], now: right === null ? [] : [right] })
        }
        yield draw('done', held === null ? `Nobody else made a bid. ${cells[winner]} wins, and the price is 0.` : `${cells[winner]} wins and pays ${second}. ${seen === all ? 'This time every bid lay on the way.' : `Only ${seen} of the ${all} bids were visited.`}`, { pair: [winner], good: mark() })
        return second
      },
      code: {
        python: `
def price_to_pay(root):
    second, node = 0, root                     #@ begin
    while node.right:
        second = node.value                    #@ right
        node = node.right                      #@ right
    node = node.left                           #@ left
    while node:
        second = node.value                    #@ closer
        node = node.right                      #@ closer
    return second                              #@ done
`,
        js: `
function priceToPay(root) {
  let second = 0, node = root;                 //@ begin
  while (node.right) {
    second = node.value;                       //@ right
    node = node.right;                         //@ right
  }
  node = node.left;                            //@ left
  while (node) {
    second = node.value;                       //@ closer
    node = node.right;                         //@ closer
  }
  return second;                               //@ done
}
`,
        java: `
class Solution {
  static int priceToPay(TreeNode root) {
    int second = 0;                            //@ begin
    TreeNode node = root;                      //@ begin
    while (node.right != null) {
      second = node.value;                     //@ right
      node = node.right;                       //@ right
    }
    node = node.left;                          //@ left
    while (node != null) {
      second = node.value;                     //@ closer
      node = node.right;                       //@ closer
    }
    return second;                             //@ done
  }
}
`,
        cpp: `
int priceToPay(TreeNode* root) {
  int second = 0;                              //@ begin
  TreeNode* node = root;                       //@ begin
  while (node->right) {
    second = node->value;                      //@ right
    node = node->right;                        //@ right
  }
  node = node->left;                           //@ left
  while (node) {
    second = node->value;                      //@ closer
    node = node->right;                        //@ closer
  }
  return second;                               //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the node above the largest',
      js: `
function priceToPay(root) {
  let above = null, node = root;
  while (node.right) {
    above = node;
    node = node.right;
  }
  if (above) return above.value;
  return node.left ? node.left.value : 0;
}
`,
    },
    {
      name: 'Takes the left child of the largest',
      js: `
function priceToPay(root) {
  let second = 0, node = root;
  while (node.right) {
    second = node.value;
    node = node.right;
  }
  return node.left ? node.left.value : second;
}
`,
    },
    {
      name: 'Looks only below the largest',
      js: `
function priceToPay(root) {
  let second = 0, node = root;
  while (node.right) node = node.right;
  node = node.left;
  while (node) {
    second = node.value;
    node = node.right;
  }
  return second;
}
`,
    },
    {
      name: 'Wants an amount below the highest',
      js: `
function priceToPay(root) {
  let best = 0, second = 0;
  const waiting = [root];
  while (waiting.length > 0) {
    const node = waiting.pop();
    if (node.value > best) { second = best; best = node.value; }
    else if (node.value > second && node.value < best) second = node.value;
    if (node.left) waiting.push(node.left);
    if (node.right) waiting.push(node.right);
  }
  return second;
}
`,
    },
    {
      name: 'Takes a single bid as its own second',
      js: `
function priceToPay(root) {
  let second = root.value, node = root;
  while (node.right) {
    second = node.value;
    node = node.right;
  }
  node = node.left;
  while (node) {
    second = node.value;
    node = node.right;
  }
  return second;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the branch below the largest', text: 'The largest node has nothing on its right, but it may have a whole branch on its left. All of it is larger than the node above, so the answer hides there.', wrong: 'Always takes the node above the largest', shows: { root: [10, null, 40, 25] } },
    { title: 'Stopping one step too early', text: 'The left child of the largest node is only the top of a branch. The largest value of a branch hangs at its right end, so go on to the right until nothing comes.', wrong: 'Takes the left child of the largest', shows: { root: [64, 12, null, null, 33] } },
    { title: 'Skipping an equal value', text: 'The second-largest entry may be as large as the first. Somebody who asks for a smaller amount answers another question, and the winner pays too little.', wrong: 'Wants an amount below the highest', shows: { root: [55, 55, null, 18] } },
    { title: 'Not thinking of a tree with one node', text: 'Without a second entry no walk can find one. Decide what comes out before the walk begins, then no special case is needed at the end.', wrong: 'Takes a single bid as its own second', shows: { root: [310] } },
  ],
  questions: [
    { q: 'Why can the left branches on the way be skipped?', a: 'None of them is larger than the node they hang on, and on the right of that node hangs something larger still. So two bids are ahead of each of them, and both places are taken.' },
    { q: 'How would I find the third-largest value?', a: 'Walk through the tree backwards: right branch, node, left branch. That gives the values from the largest down, and you stop at the third. With a pile of your own this takes the height of the tree plus three steps.' },
    { q: 'And the second-smallest?', a: 'Everything is mirrored. Go to the left until the end, remembering the last node you left, and then look at the right branch of the smallest one.' },
    { q: 'Why does the second-highest bid set the price at all?', a: 'With this rule nobody gains by writing down less than the picture is worth to them, because their own number only decides whether they win. Auctions of this kind are called second-price auctions.' },
  ],
  related: ['k-th-smallest-in-a-search-tree', 'closest-value-in-a-search-tree', 'next-larger-value-in-a-search-tree', 'most-frequent-value-of-a-search-tree'],
}
