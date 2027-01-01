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
// The places of a tree from the shortest board to the longest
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
const middle = (lo, hi) => (lo + hi) >> 1

export default {
  rank: 13003,
  title: 'Two values of a search tree with a given sum',
  also: ['pair with a given sum in a BST', 'two sum in a binary search tree', 'two nodes that add up to a target'],
  level: 'easy',
  sections: ['two-pointers', 'hashing'],
  parts: { 'search-trees': 'sorted-order', 'two-pointers': 'from-both-ends', hashing: 'two-sum' },
  tags: ['tree', 'two pointers', 'hash set', 'stack'],
  topics: ['bst', 'trees'],
  about: 'Two boards out of a search tree, glued end to end, should have an exact length, with the joint as near to the middle as possible.',

  task: [
    'A joiner keeps the lengths of all boards in a search tree. At every node shorter boards hang on the left and longer ones on the right. Boards of equal length can hang on either side.',
    'Two boards are glued end to end and have to be exactly `goal` long together. If several pairs fit, the joiner takes the one whose joint is nearest to the middle, so the two lengths should differ as little as possible.',
    'You get the `root` and `goal`. Return both lengths, the shorter one first, or an empty list if no pair fits. A board can be used only once, but there may be two of the same length. The samples list a tree level by level, and `null` is an empty place.',
  ],
  call: {
    name: 'twoBoards',
    takes: {
      root: { type: 'tree', label: 'Boards, level by level', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 10 },
      goal: { type: 'int', label: 'Length of both together', min: 2, max: 2000000000, most: 9999 },
    },
    gives: 'int[]',
    valid({ root }) {
      const order = inOrder(root), odd = order.findIndex((i, n) => n && root[i] < root[order[n - 1]])
      return odd < 0 ? undefined : `${root[order[odd]]} is in the wrong place: a shorter board belongs on the left, a longer one on the right.`
    },
  },
  examples: [
    { in: { root: [30, 15, 70, 10, null, 40, 80, null, null, null, 55], goal: 85 }, out: [30, 55], why: 'Both 15 + 70 and 30 + 55 make 85. The second pair differs by 25 only, the first one by 55.' },
    { in: { root: [24, 12, 50, 12], goal: 24 }, out: [12, 12], why: 'There are two boards of 12. The board of 24 alone is no pair.' },
    { in: { root: [20, 9, 33], goal: 40 }, out: [], why: '20 + 20 would fit, but there is only one board of 20. 9 + 33 is 42.' },
  ],
  limits: [
    { is: '1 to 200,000 boards', so: 'That makes up to 20 billion pairs. And they can all hang in one long branch, too deep for a recursion.' },
    { is: 'Lengths from 1 to 1,000,000,000', so: 'Two of them make 2,000,000,000 at most, which still fits into 32 bits.' },
  ],
  hints: [
    'For one board you know how long its partner has to be. How can you find out quickly whether you have already met a board of that length?',
    'Imagine the boards in a row by length, one finger at the shortest and one at the longest. If both together are too short, which finger has to move, and why is its board out for good?',
    'You need no list for the row. A pile of open nodes gives the next longer board, and a second pile, filled from the right, the next shorter one. When do the two walks end?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the boards by length' }, row: { type: 'row', label: 'two boards glued end to end', index: false } },
    *steps({ root }) {
      const at = (x) => root.indexOf(x), draw = (say, pair, tone) => ({ say, tree: { cells: root, tone: tone ? { [tone]: pair.map(at) } : {} }, row: { cells: pair, tone: tone ? { [tone]: range(0, pair.length) } : {} } })
      yield draw('Seven boards hang in a search tree by length. Two of them have to make 85 together.', [])
      yield draw('70 and 15 fit: that is 85.', [15, 70], 'now')
      yield draw('40 and 55 make 95. Too long.', [40, 55], 'bad')
      yield draw('30 and 55 make 85 as well. Here the joint is closer to the middle than with 15 and 70.', [30, 55], 'now')
      yield draw('No other pair fits. So return the more even one, the shorter board first: 30 and 55.', [30, 55], 'good')
    },
  },
  hidden: [
    { name: 'A single board', in: { root: [1], goal: 2 }, breaks: 'Gluing a board to itself. 1 + 1 makes 2, but there is only one board.', catches: ['Takes the same board twice'] },
    { name: 'Half of the goal, but only one', in: { root: [30, 10, 50], goal: 60 }, breaks: 'Taking the 30 twice. Only 10 + 50 works, although that pair is less even.', catches: ['Takes the same board twice', 'Searches the partner only below'] },
    { name: 'Half of the goal, and two of them', in: { root: [30, 30, 50, 10], goal: 60 }, breaks: 'Storing each length only once. There are two boards of 30, and they are more even than 10 + 50.', catches: ['Keeps each length only once'] },
    { name: 'Partners in different branches', in: { root: [500, 200, 900], goal: 1100 }, breaks: 'Looking for the partner of a board only below it. 200 and 900 hang side by side.', catches: ['Searches the partner only below'] },
    { name: 'The longer one is met first', in: { root: [60, 25], goal: 85 }, breaks: 'Returning the two in the order in which they are found. The shorter board comes first in the answer.', catches: ['Returns them in the order of finding'] },
    { name: 'Three pairs fit', in: { root: [40, 20, 60, 10, 30, 50], goal: 70 }, breaks: 'Stopping at the first pair, or keeping it. 10 + 60 and 20 + 50 fit, but 30 + 40 is the most even.', catches: ['Stops at the first pair'] },
    { name: 'The longest that is possible', in: { root: [1000000000, 1000000000, null, 3], goal: 2000000000 }, breaks: 'Storing each length only once. Both boards are 1,000,000,000 long, and only together they reach the goal.', catches: ['Keeps each length only once'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every pair. With 200,000 boards that is 20 billion of them.', catches: ['every-pair'] },
    { name: 'Largest size, no pair fits', size: 200000, make: 'worst', want: () => [], breaks: 'Trying every pair, or a recursion down the single branch to the left. All lengths are even and the goal is odd.', catches: ['every-pair'] },
    { name: 'Largest size, pairs without end', size: 200000, make: (r, n) => ({ root: treeFrom(range(1, n + 1), (lo) => lo), goal: n + 1 }), want: ({ goal }) => [goal >> 1, goal - (goal >> 1)], breaks: 'Keeping the first pair. All boards find a partner, and the most even pair is met last, in the very middle.', catches: ['every-pair', 'Stops at the first pair'] },
    { name: 'Largest size, all alike', size: 200000, make: (r, n) => ({ root: treeFrom(Array(n).fill(7), middle), goal: 14 }), want: () => [7, 7], breaks: 'Storing each length only once. There are 200,000 boards of 7, and two of them make 14.', catches: ['every-pair', 'Keeps each length only once'] },
  ],
  random(r, n = r.int(1, 9)) {
    const most = n > 20 ? 1000000000 : r.pick([8, 15, 40]), sorted = rising(r, n, most)
    const goal = r.chance(0.8) ? r.pick(sorted) + r.pick(sorted) : r.int(2, 2 * most)
    return { root: treeFrom(sorted, r.int), goal }
  },
  worst: (n) => ({ root: treeFrom(range(1, n + 1).map((i) => 2 * i), (lo, hi) => hi), goal: 2 * n + 1 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Try every pair of boards',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The first board is tried with n - 1 others, the next with n - 2, and so on. For 200,000 boards that is 20 billion pairs. The list of lengths takes n places.',
      idea: [
        'Write all lengths into a list. Take each one and add it to every length behind it in the list.',
        'If the sum is `goal`, the pair fits. Of two pairs with the same sum the more even one has the longer short board. So keep a new pair only if its shorter board is longer than that of the pair before.',
      ],
      right: 'Of any two boards one comes first in the list, and when its turn comes it is tried with the other one. So no pair is left out, and no board meets itself. Because the sum is fixed, one side can only gain what the other one loses. So the pair with the longest short board has the smallest difference.',
      use: 'For a handful of boards, or to check a quicker way.',
      views: { tree: { type: 'tree', label: 'the boards' }, row: { type: 'row', label: 'the list of lengths', index: false } },
      *steps({ root: cells, goal }) {
        const kids = kidsOf(cells), places = cells.map((_, i) => i).filter((i) => cells[i] !== null), list = places.map((i) => cells[i]), n = list.length
        let pair = []
        const draw = (tone) => ({ tree: { cells, kids, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((k) => places[k])])) }, row: { cells: list, tone } })
        yield { at: 'list', say: `Write down ${n === 1 ? 'the only length' : `all ${n} lengths`}. Two of them should make ${goal}.`, vars: { goal }, ...draw({}) }
        for (let i = 0; i < n - 1; i++) {
          const fits = range(i + 1, n).filter((j) => list[i] + list[j] === goal), j = fits[0], low = Math.min(list[i], list[j] ?? 0), better = fits.length > 0 && (!pair.length || low > pair[0])
          if (better) pair = [low, goal - low]
          yield { at: fits.length ? ['pair', 'fit', ...(better ? ['better'] : [])] : 'pair', say: fits.length ? `${list[i]} + ${list[j]} = ${goal}. ${better ? 'This is the best pair so far.' : `It is not more even than ${pair[0]} + ${pair[1]}.`}` : `${list[i]} needs ${goal - list[i]}. No board behind it in the list has that length.`, vars: { pair: [...pair] }, ...draw({ gone: range(0, i), now: [i], [better ? 'good' : 'pair']: fits.slice(0, 1) }) }
        }
        yield { at: 'done', say: pair.length ? `All pairs were tried. ${pair[0]} and ${pair[1]} are the most even pair.` : `${n === 1 ? 'There is no second board' : 'All pairs were tried and none fits'}, so the list stays empty.`, vars: { pair: [...pair] }, ...draw(pair.length ? { good: [list.indexOf(pair[0]), list.lastIndexOf(pair[1])] } : {}) }
        return pair
      },
      code: {
        python: `
def two_boards(root, goal):
    boards, lengths, pair = [root], [], []
    for board in boards:
        lengths.append(board.value)                #@ list
        if board.left:
            boards.append(board.left)
        if board.right:
            boards.append(board.right)
    for i in range(len(lengths)):
        for j in range(i + 1, len(lengths)):
            if lengths[i] + lengths[j] == goal:    #@ pair
                low = min(lengths[i], lengths[j])  #@ fit
                if not pair or low > pair[0]:      #@ fit
                    pair = [low, goal - low]       #@ better
    return pair                                    #@ done
`,
        js: `
function twoBoards(root, goal) {
  const boards = [root], lengths = [];
  for (const board of boards) {
    lengths.push(board.value);                     //@ list
    if (board.left) boards.push(board.left);
    if (board.right) boards.push(board.right);
  }
  let pair = [];
  for (let i = 0; i < lengths.length; i++) {
    for (let j = i + 1; j < lengths.length; j++) {
      if (lengths[i] + lengths[j] === goal) {      //@ pair
        const low = Math.min(lengths[i], lengths[j]);   //@ fit
        if (pair.length === 0 || low > pair[0]) {  //@ fit
          pair = [low, goal - low];                //@ better
        }
      }
    }
  }
  return pair;                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] twoBoards(TreeNode root, int goal) {
    List<TreeNode> boards = new ArrayList<>();
    boards.add(root);
    for (int i = 0; i < boards.size(); i++) {
      TreeNode board = boards.get(i);
      if (board.left != null) boards.add(board.left);
      if (board.right != null) boards.add(board.right);
    }
    int n = boards.size();
    int[] lengths = new int[n], pair = {};
    for (int i = 0; i < n; i++) lengths[i] = boards.get(i).value;   //@ list
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        if (lengths[i] + lengths[j] == goal) {     //@ pair
          int low = Math.min(lengths[i], lengths[j]);   //@ fit
          if (pair.length == 0 || low > pair[0]) {   //@ fit
            pair = new int[] {low, goal - low};    //@ better
          }
        }
      }
    }
    return pair;                                   //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> twoBoards(TreeNode* root, int goal) {
  vector<TreeNode*> boards = {root};
  vector<int> lengths, pair;
  for (size_t i = 0; i < boards.size(); i++) {
    TreeNode* board = boards[i];
    lengths.push_back(board->value);               //@ list
    if (board->left) boards.push_back(board->left);
    if (board->right) boards.push_back(board->right);
  }
  for (size_t i = 0; i < lengths.size(); i++) {
    for (size_t j = i + 1; j < lengths.size(); j++) {
      if (lengths[i] + lengths[j] == goal) {       //@ pair
        int low = min(lengths[i], lengths[j]);     //@ fit
        if (pair.empty() || low > pair[0]) {       //@ fit
          pair = {low, goal - low};                //@ better
        }
      }
    }
  }
  return pair;                                     //@ done
}
`,
      },
    },
    {
      id: 'seen-before',
      name: 'Remember all lengths seen so far',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each board asks the set once and is added once, both in about one step. The set can hold up to n lengths.',
      idea: [
        'A board of length 30 only fits to one of 55 when the goal is 85. So there is no need to try others: work out the partner and ask whether it has been there.',
        'Keep all lengths that were met in a set. Ask first and add the board afterwards, then it cannot find itself. A second board of the same length does find the first one.',
      ],
      right: 'Of two boards that fit together one is met later. At that moment the other one is in the set, so the pair is found. A pair of two equal boards is found when the second one comes. Of all pairs the one with the longest short board is kept, and with a fixed sum that is the most even one.',
      use: 'When the boards come without any order. It does not need the search tree at all.',
      views: { tree: { type: 'tree', label: 'the boards' }, seen: { type: 'set', label: 'lengths seen so far' } },
      *steps({ root: cells, goal }) {
        const kids = kidsOf(cells), seen = new Set(), waiting = [0], done = []
        let pair = []
        while (waiting.length) {
          const i = waiting.pop(), x = cells[i], partner = goal - x, hit = seen.has(partner), low = Math.min(x, partner), better = hit && (!pair.length || low > pair[0])
          if (better) pair = [low, goal - low]
          const before = new Set(seen)
          seen.add(x)
          const say = partner <= 0 ? `${x} alone is ${partner ? 'longer than' : 'as long as'} ${goal}, so it has no partner. It is stored all the same.` : hit ? `${x} needs ${partner}, and that one was there. ${better ? 'The best pair so far.' : `But ${pair[0]} + ${pair[1]} is at least as even.`}` : `${x} needs ${partner}. Not seen yet, so store the ${x} and go on.`
          yield { at: ['look', ...(hit ? ['fit'] : []), ...(better ? ['better'] : []), 'keep'], say, vars: { ...(done.length ? {} : { goal }), partner, pair: [...pair] }, tree: { cells, kids, tone: { kept: [...done], now: [i] } }, seen: { cells: new Set(seen), tone: hit ? { [better ? 'good' : 'pair']: [partner], ...(before.has(x) || partner === x ? {} : { now: [x] }) } : { now: [x] } } }
          done.push(i)
          for (const k of kids[i]) if (k !== null) waiting.push(k)
        }
        const good = pair.length ? [cells.indexOf(pair[0]), cells.lastIndexOf(pair[1])] : []
        yield { at: 'done', say: pair.length ? `Every board has asked. The most even pair is ${pair[0]} and ${pair[1]}.` : 'Every board has asked, and no partner was there. The list stays empty.', vars: { pair: [...pair] }, tree: { cells, kids, tone: { good } }, seen: { cells: seen, tone: { good: [...new Set(pair)] } } }
        return pair
      },
      code: {
        python: `
def two_boards(root, goal):
    seen, waiting, pair = set(), [root], []
    while waiting:
        board = waiting.pop()
        if board:
            partner = goal - board.value           #@ look
            if partner in seen:                    #@ look
                low = min(partner, board.value)    #@ fit
                if not pair or low > pair[0]:      #@ fit
                    pair = [low, goal - low]       #@ better
            seen.add(board.value)                  #@ keep
            waiting += [board.left, board.right]
    return pair                                    #@ done
`,
        js: `
function twoBoards(root, goal) {
  const seen = new Set(), waiting = [root];
  let pair = [];
  while (waiting.length > 0) {
    const board = waiting.pop();
    const partner = goal - board.value;            //@ look
    if (seen.has(partner)) {                       //@ look
      const low = Math.min(partner, board.value);  //@ fit
      if (pair.length === 0 || low > pair[0]) {    //@ fit
        pair = [low, goal - low];                  //@ better
      }
    }
    seen.add(board.value);                         //@ keep
    if (board.left) waiting.push(board.left);
    if (board.right) waiting.push(board.right);
  }
  return pair;                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] twoBoards(TreeNode root, int goal) {
    Set<Integer> seen = new HashSet<>();
    Deque<TreeNode> waiting = new ArrayDeque<>();
    waiting.push(root);
    int[] pair = {};
    while (!waiting.isEmpty()) {
      TreeNode board = waiting.pop();
      int partner = goal - board.value;            //@ look
      if (seen.contains(partner)) {                //@ look
        int low = Math.min(partner, board.value);  //@ fit
        if (pair.length == 0 || low > pair[0]) {   //@ fit
          pair = new int[] {low, goal - low};      //@ better
        }
      }
      seen.add(board.value);                       //@ keep
      if (board.left != null) waiting.push(board.left);
      if (board.right != null) waiting.push(board.right);
    }
    return pair;                                   //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> twoBoards(TreeNode* root, int goal) {
  unordered_set<int> seen;
  vector<TreeNode*> waiting = {root};
  vector<int> pair;
  while (!waiting.empty()) {
    TreeNode* board = waiting.back();
    waiting.pop_back();
    int partner = goal - board->value;             //@ look
    if (seen.count(partner)) {                     //@ look
      int low = min(partner, board->value);        //@ fit
      if (pair.empty() || low > pair[0]) {         //@ fit
        pair = {low, goal - low};                  //@ better
      }
    }
    seen.insert(board->value);                     //@ keep
    if (board->left) waiting.push_back(board->left);
    if (board->right) waiting.push_back(board->right);
  }
  return pair;                                     //@ done
}
`,
      },
    },
    {
      id: 'two-walkers',
      name: 'Two walks, from the shortest and the longest',
      time: 'O(n)', space: 'O(h)',
      cost: 'Every step moves one of the walks by one board, so after n - 1 steps they have met. Each pile holds at most one way down of h nodes.',
      idea: [
        'One walk names the boards from the shortest on, the other from the longest on. Each keeps a pile of open nodes, and its current board lies on top. So no list of all boards is needed.',
        'Look at the two current boards. Together too short: the shorter one has no hope, because its partner would have to be longer than the longest that is left. So the first walk moves on. Too long: the second one moves.',
        'If the sum fits, note the pair and go on. Every later pair lies further inside, so it is at least as even. The last one that is noted is the answer.',
      ],
      right: 'A board is only left behind when it fits to nothing that is still open. If the sum is too small, even the longest open board is too short for it, and if it is too large, even the shortest one is too long. After a fit only an equal length could fit to the board left behind, and that pair is found again with the next one. So no better pair gets lost, and they are met from the outside to the inside.',
      use: 'The one to take for a search tree. It uses the order and needs no memory for all n boards.',
      views: { tree: { type: 'tree', label: 'the boards' }, row: { type: 'row', label: 'the boards by length, as the walks meet them', index: false } },
      *steps({ root: cells, goal }) {
        const kids = kidsOf(cells), order = inOrder(cells, kids), row = order.map((i) => cells[i]), n = row.length
        let low = 0, high = n - 1, pair = [], best = []
        const draw = (tone = {}) => {
          const on = { gone: [...range(0, low), ...range(high + 1, n)].filter((k) => !best.includes(k)), good: best, now: [low, high].filter((k, i, all) => !best.includes(k) && all.indexOf(k) === i), ...tone }
          return { tree: { cells, kids, tone: Object.fromEntries(Object.entries(on).map(([t, ks]) => [t, ks.map((k) => order[k])])) }, row: { cells: row, at: { low, high }, tone: on } }
        }
        yield { at: 'begin', say: n === 1 ? `There is only the ${row[0]}. Both walks stand at it at once.` : `One walk stands at the shortest board, ${row[0]}, the other at the longest, ${row[n - 1]}. Goal: ${goal}.`, vars: { goal }, ...draw() }
        while (low !== high) {
          const total = row[low] + row[high], fit = total === goal
          if (fit) { pair = [row[low], row[high]]; best = [low, high] }
          yield { at: ['total', ...(fit ? ['fit'] : []), total <= goal ? 'longer' : 'shorter'], say: fit ? `${row[low]} + ${row[high]} = ${goal}. Note the pair. A more even one can only lie between them, so move on.` : total < goal ? `${row[low]} + ${row[high]} = ${total}, too short. Even the longest left is not enough for the ${row[low]}, so leave it.` : `${row[low]} + ${row[high]} = ${total}, too long. Even the shortest left is too much for the ${row[high]}, so leave it.`, vars: { total, pair: [...pair] }, ...draw() }
          if (total <= goal) low++
          else high--
        }
        yield { at: 'done', say: `Both walks have met at the ${row[low]}. ${pair.length ? `The last pair noted is the most even one: ${pair[0]} and ${pair[1]}.` : 'No pair was noted, so the list stays empty.'}`, vars: { pair: [...pair] }, ...draw() }
        return pair
      },
      code: {
        python: `
def two_boards(root, goal):
    def open_way(pile, board, left):
        while board:
            pile.append(board)
            board = board.left if left else board.right

    shorts, longs, pair = [], [], []
    open_way(shorts, root, True)                   #@ begin
    open_way(longs, root, False)                   #@ begin
    while shorts[-1] is not longs[-1]:
        low, high = shorts[-1], longs[-1]
        total = low.value + high.value             #@ total
        if total == goal:
            pair = [low.value, high.value]         #@ fit
        if total <= goal:
            shorts.pop()                           #@ longer
            open_way(shorts, low.right, True)      #@ longer
        else:
            longs.pop()                            #@ shorter
            open_way(longs, high.left, False)      #@ shorter
    return pair                                    #@ done
`,
        js: `
function openWay(pile, board, left) {
  while (board) {
    pile.push(board);
    board = left ? board.left : board.right;
  }
}

function twoBoards(root, goal) {
  const shorts = [], longs = [];
  let pair = [];
  openWay(shorts, root, true);                     //@ begin
  openWay(longs, root, false);                     //@ begin
  while (shorts[shorts.length - 1] !== longs[longs.length - 1]) {
    const low = shorts[shorts.length - 1], high = longs[longs.length - 1];
    const total = low.value + high.value;          //@ total
    if (total === goal) pair = [low.value, high.value];   //@ fit
    if (total <= goal) {
      shorts.pop();                                //@ longer
      openWay(shorts, low.right, true);            //@ longer
    } else {
      longs.pop();                                 //@ shorter
      openWay(longs, high.left, false);            //@ shorter
    }
  }
  return pair;                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] twoBoards(TreeNode root, int goal) {
    Deque<TreeNode> shorts = new ArrayDeque<>(), longs = new ArrayDeque<>();
    int[] pair = {};
    openWay(shorts, root, true);                   //@ begin
    openWay(longs, root, false);                   //@ begin
    while (shorts.peek() != longs.peek()) {
      TreeNode low = shorts.peek(), high = longs.peek();
      int total = low.value + high.value;          //@ total
      if (total == goal) pair = new int[] {low.value, high.value};   //@ fit
      if (total <= goal) {
        shorts.pop();                              //@ longer
        openWay(shorts, low.right, true);          //@ longer
      } else {
        longs.pop();                               //@ shorter
        openWay(longs, high.left, false);          //@ shorter
      }
    }
    return pair;                                   //@ done
  }

  static void openWay(Deque<TreeNode> pile, TreeNode board, boolean left) {
    while (board != null) {
      pile.push(board);
      board = left ? board.left : board.right;
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void openWay(vector<TreeNode*>& pile, TreeNode* board, bool left) {
  while (board) {
    pile.push_back(board);
    board = left ? board->left : board->right;
  }
}

vector<int> twoBoards(TreeNode* root, int goal) {
  vector<TreeNode*> shorts, longs;
  vector<int> pair;
  openWay(shorts, root, true);                     //@ begin
  openWay(longs, root, false);                     //@ begin
  while (shorts.back() != longs.back()) {
    TreeNode *low = shorts.back(), *high = longs.back();
    int total = low->value + high->value;          //@ total
    if (total == goal) pair = {low->value, high->value};   //@ fit
    if (total <= goal) {
      shorts.pop_back();                           //@ longer
      openWay(shorts, low->right, true);           //@ longer
    } else {
      longs.pop_back();                            //@ shorter
      openWay(longs, high->left, false);           //@ shorter
    }
  }
  return pair;                                     //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the first pair',
      js: `
function twoBoards(root, goal) {
  const list = [];
  const waiting = [];
  let node = root;
  while (node || waiting.length) {
    while (node) { waiting.push(node); node = node.left; }
    node = waiting.pop();
    list.push(node.value);
    node = node.right;
  }
  let low = 0, high = list.length - 1;
  while (low < high) {
    const total = list[low] + list[high];
    if (total === goal) return [list[low], list[high]];
    if (total < goal) low++;
    else high--;
  }
  return [];
}
`,
    },
    {
      name: 'Takes the same board twice',
      js: `
function twoBoards(root, goal) {
  const seen = new Set(), waiting = [root];
  let pair = [];
  while (waiting.length) {
    const board = waiting.pop(), partner = goal - board.value;
    seen.add(board.value);
    if (seen.has(partner)) {
      const low = Math.min(partner, board.value);
      if (!pair.length || low > pair[0]) pair = [low, goal - low];
    }
    for (const child of [board.left, board.right]) if (child) waiting.push(child);
  }
  return pair;
}
`,
    },
    {
      name: 'Keeps each length only once',
      js: `
function twoBoards(root, goal) {
  const all = new Set(), waiting = [root];
  for (const board of waiting) {
    all.add(board.value);
    for (const child of [board.left, board.right]) if (child) waiting.push(child);
  }
  let pair = [];
  for (const low of all) {
    if (2 * low < goal && all.has(goal - low) && (!pair.length || low > pair[0])) pair = [low, goal - low];
  }
  return pair;
}
`,
    },
    {
      name: 'Searches the partner only below',
      js: `
function twoBoards(root, goal) {
  let pair = [];
  for (const waiting = [root]; waiting.length;) {
    const board = waiting.pop(), partner = goal - board.value;
    for (let node = partner <= board.value && board.left ? board.left : board.right; node;) {
      if (node.value === partner) {
        const low = Math.min(partner, board.value);
        if (!pair.length || low > pair[0]) pair = [low, goal - low];
        break;
      }
      node = partner < node.value ? node.left : node.right;
    }
    for (const child of [board.left, board.right]) if (child) waiting.push(child);
  }
  return pair;
}
`,
    },
    {
      name: 'Returns them in the order of finding',
      js: `
function twoBoards(root, goal) {
  const seen = new Set(), waiting = [root];
  let pair = [];
  while (waiting.length) {
    const board = waiting.pop(), partner = goal - board.value;
    if (seen.has(partner) && (!pair.length || Math.min(partner, board.value) > Math.min(...pair))) pair = [partner, board.value];
    seen.add(board.value);
    for (const child of [board.left, board.right]) if (child) waiting.push(child);
  }
  return pair;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ending the search with the first pair', text: 'The walks from both ends find the most uneven pair first. That one is enough when you only ask whether a pair exists. Here go on until the walks meet, and keep the last one.', wrong: 'Stops at the first pair', shows: { root: [4, 1, 9, null, 3, 6], goal: 10 } },
    { title: 'Letting a value find itself', text: 'If you add a value to the set before you ask for its partner, exactly half of the goal always finds itself. Ask first, add afterwards.', wrong: 'Takes the same board twice', shows: { root: [30, 10, 50], goal: 60 } },
    { title: 'Throwing equal values together', text: 'A set of all lengths does not know that there were two boards of 30. If you fill it first and search later, count how often each length occurs.', wrong: 'Keeps each length only once', shows: { root: [30, 30, 50, 10], goal: 60 } },
    { title: 'Searching only below a node', text: 'The partner can hang anywhere: above, below, or in a branch of its own. If you search for it in the tree, begin at the root every time, and take care that you do not end at the same node.', wrong: 'Searches the partner only below', shows: { root: [50, 20, 90], goal: 110 } },
  ],
  questions: [
    { q: 'Why may a board be left behind for good?', a: 'If the shortest open board and the longest open board are too short together, the short one has just been tried with the best partner it can get. All others that are still open are shorter still, so it cannot be part of any pair.' },
    { q: 'How can two walks run through one tree at the same time?', a: 'Each has its own pile of open nodes and never changes the tree. One goes left first, the other goes right first. Apart from that they are the same.' },
    { q: 'What if the goal is a difference and not a sum?', a: 'Then both walks start at the small end. If the difference is too small, the front one moves, and if it is too large, the one behind moves. Here too each step leaves one board behind for good.' },
    { q: 'How do I find three boards with a given sum?', a: 'Take each board once as the first one and search the other two with the walks from both ends, with a goal that is smaller by its length. That takes about n² steps in all.' },
  ],
  related: ['step-through-a-search-tree', 'pairs-with-the-smallest-difference', 'smallest-difference-in-a-search-tree'],
}
