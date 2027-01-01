const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (n) => (n < 0 ? `−${-n}` : `${n}`)
const before = (h) => (h === 0 ? 'Without a blast' : h === 1 ? 'After one blast' : `After ${['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][h] ?? h} blasts`)
// The mine: the two chambers behind each place, its level from 0 on, and all places in use from the entrance down.
function mine(cells) {
  const kids = cells.map(() => [null, null]), level = [0], all = []
  let at = 1
  cells.forEach((v, i) => { if (v === null) return; all.push(i); for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) { kids[i][side] = at; level[at] = level[i] + 1 } at++ } })
  return { kids, level, all, deepest: Math.max(...all.slice(-60).map((i) => level[i])) }
}
// A mine with n chambers, filled level by level. pick(k) says on which sides of chamber k it goes on, gold(k) what lies there.
function dug(n, pick, gold) {
  const cells = [gold(0)]
  let made = 1
  for (let k = 0; made < n; k++) {
    let pair = pick(k)
    if (made === k + 1 && !pair[0] && !pair[1]) pair = [true, false]
    for (const side of pair) { const there = side && made < n; cells.push(there ? gold(made) : null); made += there ? 1 : 0 }
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// The best total of a large mine, asked from the entrance with a memory for chamber and number of blasts.
function known({ root: cells, k }) {
  const { kids, all } = mine(cells), seen = all.map(() => null), place = [], memory = new Map()
  all.forEach((i, n) => { place[i] = n })
  for (let n = seen.length - 1; n >= 0; n--) {
    const i = all[n], [a, b] = kids[i], ask = (x, h) => (x === null || h > 14 ? 0 : memory.get(place[x] * 16 + h))
    for (let h = 0; h < 15; h++) memory.set(n * 16 + h, Math.max(Math.floor(cells[i] / 2 ** h) - k + ask(a, h) + ask(b, h), Math.floor(cells[i] / 2 ** (h + 1)) + ask(a, h + 1) + ask(b, h + 1)))
  }
  return memory.get(0)
}

export default {
  rank: 12013,
  title: 'Collect coins, halving what lies below',
  also: ['maximum points after collecting coins from all nodes', 'halve the subtree or pay k', 'tree dp with number of halvings'],
  level: 'hard',
  sections: ['dp-advanced', 'bits'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'dynamic programming', 'depth-first search', 'bit tricks'],
  topics: ['trees'],
  about: 'Pay in every chamber of a mine, or take half and halve everything behind it. What is the best total?',

  task: [
    'In an old mine lie gold coins. Behind every chamber the mine goes on into at most two more, on the left and on the right. You work from the entrance, the `root`, downwards, and each node holds the number of coins in its chamber. In **every** chamber you have to decide on one of two ways.',
    '**Dig by hand:** you get all coins that are in the chamber now, and the diggers want `k` coins for it. That can be more than you find. **Blast:** it costs nothing, but you get only half of the coins, and the shock also destroys half of the coins in all chambers behind this one, however deep. Halves are rounded down, each time.',
    'Return the largest total you can have in the end, with the pay of the diggers taken off.',
  ],
  call: {
    name: 'mostCoins',
    takes: {
      root: { type: 'tree', label: 'Coins, level by level', min: 0, max: 10000, least: 1, upTo: 50000, most: 9 },
      k: { type: 'int', label: 'Pay for one chamber', min: 0, max: 10000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { root: [3, 2, 17, 8, 7, 14], k: 6 }, out: 20, why: 'Dig at the entrance, 3 − 6 = −3, so that the right side stays whole: 17 − 6 = 11 and 14 − 6 = 8. Blast in the chamber with 2 for 1, then in those behind it for 2 and 1. Together that is 20.' },
    { in: { root: [10], k: 4 }, out: 6, why: 'Digging gives 10 − 4 = 6, blasting only 5.' },
    { in: { root: [5, null, 9], k: 6 }, out: 4, why: 'Blast twice: first 2 of the 5, then the 9 has become 4, and half of it is 2. Digging at the entrance and blasting behind gives only −1 + 4 = 3.' },
  ],
  limits: [
    { is: '1 to 50,000 chambers', so: 'With two ways in each there are far too many plans to try them all. And they can lie behind each other, 50,000 levels deep, too deep for a recursion.' },
    { is: '0 to 10,000 coins in a chamber', so: 'Such a number can be halved only a few times. 10,000 is below 2 to the power of 14, so after 14 blasts nothing is left anywhere.' },
    { is: '`k` from 0 to 10,000', so: 'Digging may cost more than the chamber holds. It can still be worth it, for what lies behind.' },
  ],
  hints: [
    'You stand in a chamber. What do you have to know about your decisions further up to see how many coins are there now? Does it matter in which chambers you blasted?',
    'Halving three times, rounded down each time, is the same as one division by 8. So one small number says everything about the way to this chamber. How large can it become before all coins are gone?',
    'Work out for each chamber the best total of everything from there on: once for no blast before, once for one blast, and so on. Begin with the chambers at the ends.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the mine, coins that are there now' }, total: { type: 'row', label: 'what the chambers gave', index: false } },
    *steps({ root: cells, k }) {
      const c = [...cells], got = []
      const draw = (say, tone, mark) => ({ say, vars: { total: got.reduce((s, x) => s + x, 0) }, tree: { cells: [...c], tone }, total: { cells: [...got, ...Array(6 - got.length).fill('')].map((x) => (x === '' ? '' : signed(x))), tone: mark ? { now: mark } : {} } })
      yield draw(`Six chambers, and digging by hand costs ${k} coins each time.`, {})
      got.push(-3)
      yield draw('Dig at the entrance. 3 coins for a pay of 6 is a loss of 3, but behind it everything stays whole.', { now: [0] }, [0])
      got.push(1); c[3] = 4; c[4] = 3
      yield draw('Blast in the chamber with 2. That gives 1, and behind it 8 becomes 4 and 7 becomes 3.', { now: [1], bad: [3, 4] }, [1])
      got.push(2, 1)
      yield draw('Blast there, too. Half of 4 is 2, half of 3 is 1, rounded down.', { now: [3, 4] }, [2, 3])
      got.push(11, 8)
      yield draw('On the right it pays to dig: 17 − 6 = 11 and 14 − 6 = 8.', { now: [2, 5] }, [4, 5])
      yield draw('In all that is 20. No other plan gives more.', { good: range(0, 6) })
    },
  },
  hidden: [
    { name: 'One empty chamber', in: { root: [0], k: 3 }, breaks: 'Forcing the diggers into a chamber without coins. A blast gives 0, and that is better than −3.' },
    { name: 'Worth a loss', in: { root: [1, 20, 20], k: 4 }, breaks: 'Deciding for each chamber alone. At the entrance a blast gives 0 and digging −3, but the blast costs 20 coins further back.', catches: ['Decides for each chamber alone'] },
    { name: 'Pay higher than any find', in: { root: [2, 12, 1, 12], k: 13 }, breaks: 'Counting a loss as 0. Nobody would dig here, so there are blasts everywhere, and only 1 + 3 + 1 + 0 coins come out.', catches: ['Counts a loss as zero'] },
    { name: 'Far behind the blast', in: { root: [6, 1, null, 1, null, 40], k: 5 }, breaks: 'Halving only the chambers right behind. The blast at the entrance also reaches the 40, three chambers further.', catches: ['Halves only the chambers right behind'] },
    { name: 'Rounded down each time', in: { root: [7, 7, 7, 7, 7], k: 10 }, breaks: 'Going on with half coins. 7 becomes 3 and then 1, not 3.5 and 1.75.', catches: ['Goes on with half coins'] },
    { name: 'Digging is free', in: { root: [9, 0, 4, null, 5, 8], k: 0 }, breaks: 'Blasting out of habit. Without pay digging is never worse, and all 26 coins are yours.' },
    { name: 'Thirteen blasts in a row', size: 14, make: (r, n) => ({ root: dug(n, (i) => [i % 2 === 0, i % 2 === 1], () => 10000), k: 10000 }), want: () => 9995, breaks: 'A table that ends too early. After ten blasts 9 of 10,000 coins are still there, and after thirteen still 1.', catches: ['Believes that ten blasts leave nothing'] },
    { name: 'Largest size, broad', size: 50000, make: (r, n) => ({ root: dug(n, () => [true, true], () => r.int(0, 10000)), k: r.int(1500, 2500) }), want: known, breaks: 'Trying both ways in every chamber and asking again for what lies behind. Fifteen levels below the entrance each chamber is asked over 30,000 times.', catches: ['try-both-ways', 'Halves only the chambers right behind'] },
    { name: 'Largest size, one line', size: 50000, make: (r, n) => ({ root: dug(n, () => (r.chance(0.5) ? [true, false] : [false, true]), () => r.int(0, 10000)), k: 10000 }), want: known, breaks: 'A table with a place for each number of blasts up to 50,000, and a recursion just as deep.', catches: ['try-both-ways'] },
    { name: 'Largest size, all free', size: 50000, make: (r, n) => ({ root: dug(n, () => r.pick([[true, true], [true, false], [false, true], [false, false]]), () => r.int(0, 10000)), k: 0 }), want: ({ root }) => root.reduce((s, x) => s + (x ?? 0), 0), breaks: 'Losing coins somewhere in the sum. Here the answer is all coins of the mine.', catches: ['try-both-ways'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', want: known, breaks: 'Small mistakes with halves and losses. In a large mine they add up.', catches: ['try-both-ways', 'Goes on with half coins', 'Counts a loss as zero', 'Believes that ten blasts leave nothing'] },
  ],
  random(r, n = r.int(1, 9)) {
    if (n <= 9) { const most = r.pick([9, 20, 60]); return { root: r.tree(n).map((v) => (v === null ? null : r.int(0, most))), k: r.int(0, Math.ceil(most / 2)) } }
    return { root: dug(n, () => r.pick([[true, true], [true, true], [true, false], [false, true], [false, false]]), () => (r.chance(0.3) ? r.int(8000, 10000) : r.int(0, 900))), k: r.int(3000, 4000) }
  },
  worst: (n) => ({ root: range(0, n).map((i) => (i * 7919) % 10001), k: 2000 }),

  approaches: [
    {
      id: 'try-both-ways',
      name: 'Try both ways in every chamber',
      time: 'O(2ⁿ)', space: 'O(h)', growth: false,
      cost: 'Each chamber asks twice for everything behind it, once whole and once halved. A chamber 15 levels below the entrance is asked 32,768 times, and one 40 levels below it a trillion times.',
      idea: [
        'Write a function that gets a chamber and the number of blasts before it. So many times its coins were halved.',
        'It tries both ways: dig, and go on with the same number of blasts, or blast, and go on with one more. For both it adds what the chambers behind can give, and it returns the larger total.',
      ],
      right: 'For every chamber both decisions are tried, each with the best plans for what lies behind. The left and the right side do not influence each other, so their best totals may be added. And nothing else from above matters: whether a blast was near or far, it halves once.',
      use: 'For mines with few levels, or to check a faster way.',
      views: { tree: { type: 'tree', label: 'coins now, below: best if whole or halved' } },
      *steps({ root: cells, k }) {
        const { kids, all } = mine(cells), found = {}
        const behind = (i) => [i, ...kids[i].filter((x) => x !== null).flatMap(behind)]
        const below = {}
        for (const i of all) below[i] = behind(i)
        yield { at: 'begin', say: `Begin at the entrance, where nothing was blasted yet. Digging costs ${k}.`, vars: {}, tree: { cells, tone: { now: [0] } } }
        function* best(i, blasts) {
          if (i === null) return 0
          const here = cells[i] >> blasts, half = cells[i] >> (blasts + 1), [a, b] = kids[i]
          const dig = here - k + (yield* best(a, blasts)) + (yield* best(b, blasts))
          const blast = half + (yield* best(a, blasts + 1)) + (yield* best(b, blasts + 1))
          const more = Math.max(dig, blast), end = a === null && b === null
          found[[i, blasts]] = signed(more)
          yield { at: ['dig', 'blast', 'better'], say: `${before(blasts)} ${here === 1 ? '1 coin is' : `${here} coins are`} here. ${end ? `Digging gives ${here} − ${k} = ${signed(dig)}, a blast ${half}.` : `With all behind it, digging gives ${signed(dig)} and a blast ${signed(blast)}.`} The best is ${signed(more)}.`, vars: { blasts, dig, blast }, tree: { cells: cells.map((v, j) => (v !== null && below[i].includes(j) ? v >> blasts : v)), tone: { now: [i], kept: below[i].slice(1) }, notes: Object.fromEntries([[i, signed(more)], ...kids[i].filter((j) => j !== null).map((j) => [j, `${found[[j, blasts]]} or ${found[[j, blasts + 1]]}`])]) } }
          return more
        }
        const answer = yield* best(0, 0)
        yield { at: 'end', say: `The entrance was asked once, without a blast before it: ${signed(answer)}.`, vars: {}, tree: { cells, tone: { good: [0] }, notes: { 0: signed(answer) } } }
        return answer
      },
      code: {
        python: `
def most_coins(root, k):
    def best(chamber, blasts):
        if chamber is None:
            return 0
        dig = (chamber.value >> blasts) - k                      #@ dig
        dig += best(chamber.left, blasts)                        #@ dig
        dig += best(chamber.right, blasts)                       #@ dig
        blast = chamber.value >> (blasts + 1)                    #@ blast
        blast += best(chamber.left, blasts + 1)                  #@ blast
        blast += best(chamber.right, blasts + 1)                 #@ blast
        return max(dig, blast)                                   #@ better

    return best(root, 0)                                         #@ begin end
`,
        js: `
function mostCoins(root, k) {
  function best(chamber, blasts) {
    if (!chamber) return 0;
    let dig = Math.floor(chamber.value / 2 ** blasts) - k;       //@ dig
    dig += best(chamber.left, blasts);                           //@ dig
    dig += best(chamber.right, blasts);                          //@ dig
    let blast = Math.floor(chamber.value / 2 ** (blasts + 1));   //@ blast
    blast += best(chamber.left, blasts + 1);                     //@ blast
    blast += best(chamber.right, blasts + 1);                    //@ blast
    return Math.max(dig, blast);                                 //@ better
  }
  return best(root, 0);                                          //@ begin end
}
`,
        java: `
class Solution {
  static int mostCoins(TreeNode root, int k) {
    return best(root, 0, k);                                     //@ begin end
  }

  static int best(TreeNode chamber, int blasts, int k) {
    if (chamber == null) return 0;
    int dig = (chamber.value >> Math.min(blasts, 30)) - k;       //@ dig
    dig += best(chamber.left, blasts, k);                        //@ dig
    dig += best(chamber.right, blasts, k);                       //@ dig
    int blast = chamber.value >> Math.min(blasts + 1, 30);       //@ blast
    blast += best(chamber.left, blasts + 1, k);                  //@ blast
    blast += best(chamber.right, blasts + 1, k);                 //@ blast
    return Math.max(dig, blast);                                 //@ better
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int best(TreeNode* chamber, int blasts, int k) {
  if (!chamber) return 0;
  int dig = (chamber->value >> min(blasts, 30)) - k;             //@ dig
  dig += best(chamber->left, blasts, k);                         //@ dig
  dig += best(chamber->right, blasts, k);                        //@ dig
  int blast = chamber->value >> min(blasts + 1, 30);             //@ blast
  blast += best(chamber->left, blasts + 1, k);                   //@ blast
  blast += best(chamber->right, blasts + 1, k);                  //@ blast
  return max(dig, blast);                                        //@ better
}

int mostCoins(TreeNode* root, int k) {
  return best(root, 0, k);                                       //@ begin end
}
`,
      },
    },
    {
      id: 'table-of-blasts',
      name: 'One best total for each number of blasts',
      time: 'O(n · log c)', space: 'O(n · log c)', growth: false,
      cost: 'c is the largest number of coins. For each chamber 14 totals are worked out, and each takes a few steps. That is 700,000 totals for 50,000 chambers.',
      idea: [
        'The function of the first way is asked the same things again and again, because only two numbers matter: the chamber, and how many blasts came before it. So write each answer into a table, one row per chamber, one place per number of blasts.',
        'The number of blasts can get large, but after 14 of them each chamber holds 0 coins. From then on a blast costs nothing and gives nothing, so the best total is 0. That is the last place of every row, and the table stays narrow.',
        'Fill the rows from the ends of the mine towards the entrance. In a row, digging reads the same place of the rows behind, and a blast reads the next one. The answer is the first place in the row of the entrance.',
      ],
      right: 'What the chambers behind can give depends on the decisions above only through the number of blasts, since rounding down many times is the same as one division by a power of two. So one place per number is enough. Both ways are compared at every place, with best totals that are finished already. And 0 is right after 14 blasts: blasting everything gives 0, and digging would only cost.',
      use: 'When a decision changes everything below by the same rule, and the rule wears off after a few times: halving, rounding roots, lives that run out.',
      views: { tree: { type: 'tree', label: 'the mine, below: best after 0, 1, 2 … blasts' }, table: { type: 'grid', label: 'this chamber, after so many blasts' } },
      *steps({ root: cells, k }) {
        const { kids, all, level, deepest } = mine(cells), wide = Math.max(2, deepest + 1), row = {}, notes = {}, done = []
        const at = (i, h) => (i === null ? 0 : row[i][h])
        const grid = (rows, tone = {}) => ({ rows, left: ['coins', 'dig', 'blast', 'best'], top: range(0, wide).map((h) => `${h}`), tone })
        for (const i of [...all].reverse()) {
          const [a, b] = kids[i], dig = [], blast = []
          row[i] = Array(20).fill(0)
          for (let h = 18; h >= 0; h--) {
            dig[h] = (cells[i] >> h) - k + at(a, h) + at(b, h)
            blast[h] = (cells[i] >> (h + 1)) + at(a, h + 1) + at(b, h + 1)
            row[i][h] = h >= 14 ? 0 : Math.max(dig[h], blast[h])
          }
          notes[i] = row[i].slice(0, level[i] + 1).map(signed).join(' ')
          const shown = range(0, wide), ends = a === null && b === null, win = shown.map((h) => [dig[h] > blast[h] ? 1 : 2, h])
          yield { at: ['dig', 'blast', 'better'], say: `${i === 0 ? 'The entrance' : `The chamber with ${cells[i]}`}, ${ends ? 'nothing behind it' : 'with all behind it'}. ${before(0)}: dig ${signed(dig[0])}, blast ${signed(blast[0])}. ${i ? `${before(1)}: dig ${signed(dig[1])}, blast ${signed(blast[1])}.` : `So the best is ${signed(row[i][0])}.`}`, vars: {}, tree: { cells, tone: { now: [i], pair: [a, b].filter((x) => x !== null), kept: done.filter((x) => x !== a && x !== b) }, notes: { ...notes } }, table: grid([shown.map((h) => cells[i] >> h), shown.map((h) => signed(dig[h])), shown.map((h) => signed(blast[h])), shown.map((h) => signed(row[i][h]))], { kept: win, good: shown.map((h) => [3, h]) }) }
          done.push(i)
        }
        yield { at: 'end', say: `Before the entrance nothing was blasted, so its first place is the answer: ${signed(row[0][0])}.`, vars: {}, tree: { cells, tone: { good: [0] }, notes: { ...notes } } }
        return row[0][0]
      },
      code: {
        python: `
def most_coins(root, k):
    chambers, left, right = [root], [], []
    for chamber in chambers:
        for side, behind in ((left, chamber.left), (right, chamber.right)):
            side.append(len(chambers) if behind else -1)
            if behind:
                chambers.append(behind)
    nothing = [0] * 15
    best = [nothing] * len(chambers)
    for i in range(len(chambers) - 1, -1, -1):
        coins = chambers[i].value
        a = best[left[i]] if left[i] > 0 else nothing
        b = best[right[i]] if right[i] > 0 else nothing
        best[i] = [0] * 15
        for h in range(14):
            dig = (coins >> h) - k + a[h] + b[h]                 #@ dig
            blast = (coins >> (h + 1)) + a[h + 1] + b[h + 1]     #@ blast
            best[i][h] = max(dig, blast)                         #@ better
    return best[0][0]                                            #@ end
`,
        js: `
function mostCoins(root, k) {
  const chambers = [root], left = [], right = [];
  for (const chamber of chambers) {
    for (const [side, behind] of [[left, chamber.left], [right, chamber.right]]) {
      side.push(behind ? chambers.length : -1);
      if (behind) chambers.push(behind);
    }
  }
  const nothing = new Array(15).fill(0), best = [];
  for (let i = chambers.length - 1; i >= 0; i--) {
    const coins = chambers[i].value;
    const a = best[left[i]] ?? nothing, b = best[right[i]] ?? nothing;
    best[i] = new Array(15).fill(0);
    for (let h = 0; h < 14; h++) {
      const dig = (coins >> h) - k + a[h] + b[h];                //@ dig
      const blast = (coins >> (h + 1)) + a[h + 1] + b[h + 1];    //@ blast
      best[i][h] = Math.max(dig, blast);                         //@ better
    }
  }
  return best[0][0];                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostCoins(TreeNode root, int k) {
    List<TreeNode> chambers = new ArrayList<>(List.of(root));
    int[] left = new int[50001], right = new int[50001];
    for (int i = 0; i < chambers.size(); i++) {
      TreeNode chamber = chambers.get(i);
      if (chamber.left != null) { left[i] = chambers.size(); chambers.add(chamber.left); }
      if (chamber.right == null) continue;
      right[i] = chambers.size();
      chambers.add(chamber.right);
    }
    int[] nothing = new int[15];
    int[][] best = new int[chambers.size()][15];
    for (int i = chambers.size() - 1; i >= 0; i--) {
      int coins = chambers.get(i).value;
      int[] a = left[i] > 0 ? best[left[i]] : nothing;
      int[] b = right[i] > 0 ? best[right[i]] : nothing;
      for (int h = 0; h < 14; h++) {
        int dig = (coins >> h) - k + a[h] + b[h];                //@ dig
        int blast = (coins >> (h + 1)) + a[h + 1] + b[h + 1];    //@ blast
        best[i][h] = Math.max(dig, blast);                       //@ better
      }
    }
    return best[0][0];                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

int mostCoins(TreeNode* root, int k) {
  vector<TreeNode*> chambers = {root};
  vector<int> left, right;
  for (size_t i = 0; i < chambers.size(); i++) {
    TreeNode* chamber = chambers[i];
    left.push_back(chamber->left ? chambers.size() : 0);
    if (chamber->left) chambers.push_back(chamber->left);
    right.push_back(chamber->right ? chambers.size() : 0);
    if (chamber->right) chambers.push_back(chamber->right);
  }
  const array<int, 15> nothing = {};
  vector<array<int, 15>> best(chambers.size(), nothing);
  for (int i = chambers.size() - 1; i >= 0; i--) {
    int coins = chambers[i]->value;
    const auto& a = left[i] ? best[left[i]] : nothing;
    const auto& b = right[i] ? best[right[i]] : nothing;
    for (int h = 0; h < 14; h++) {
      int dig = (coins >> h) - k + a[h] + b[h];                  //@ dig
      int blast = (coins >> (h + 1)) + a[h + 1] + b[h + 1];      //@ blast
      best[i][h] = max(dig, blast);                              //@ better
    }
  }
  return best[0][0];                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Decides for each chamber alone',
      js: `
function mostCoins(root, k) {
  let total = 0;
  const waiting = [[root, 0]];
  while (waiting.length) {
    const [x, h] = waiting.pop();
    if (!x) continue;
    const coins = Math.floor(x.value / 2 ** h), dig = coins - k, blast = Math.floor(coins / 2);
    total += Math.max(dig, blast);
    const next = dig >= blast ? h : h + 1;
    waiting.push([x.left, next], [x.right, next]);
  }
  return total;
}
`,
    },
    {
      name: 'Counts a loss as zero',
      js: `
function mostCoins(root, k) {
  const all = [root], best = new Map(), none = new Array(16).fill(0);
  for (const x of all) { if (x.left) all.push(x.left); if (x.right) all.push(x.right); }
  for (const x of all.reverse()) {
    const a = best.get(x.left) ?? none, b = best.get(x.right) ?? none, row = new Array(16).fill(0);
    for (let h = 0; h < 15; h++) row[h] = Math.max(Math.max(0, (x.value >> h) - k) + a[h] + b[h], (x.value >> (h + 1)) + a[h + 1] + b[h + 1]);
    best.set(x, row);
  }
  return best.get(root)[0];
}
`,
    },
    {
      name: 'Halves only the chambers right behind',
      js: `
function mostCoins(root, k) {
  const all = [root], best = new Map(), none = [0, 0];
  for (const x of all) { if (x.left) all.push(x.left); if (x.right) all.push(x.right); }
  for (const x of all.reverse()) {
    const a = best.get(x.left) ?? none, b = best.get(x.right) ?? none;
    best.set(x, [0, 1].map((h) => Math.max((x.value >> h) - k + a[0] + b[0], (x.value >> (h + 1)) + a[1] + b[1])));
  }
  return best.get(root)[0];
}
`,
    },
    {
      name: 'Goes on with half coins',
      js: `
function mostCoins(root, k) {
  const all = [root], best = new Map(), none = new Array(21).fill(0);
  for (const x of all) { if (x.left) all.push(x.left); if (x.right) all.push(x.right); }
  for (const x of all.reverse()) {
    const a = best.get(x.left) ?? none, b = best.get(x.right) ?? none, row = new Array(21).fill(0);
    for (let h = 0; h < 20; h++) row[h] = Math.max(x.value / 2 ** h - k + a[h] + b[h], x.value / 2 ** (h + 1) + a[h + 1] + b[h + 1]);
    best.set(x, row);
  }
  return Math.floor(best.get(root)[0]);
}
`,
    },
    {
      name: 'Believes that ten blasts leave nothing',
      js: `
function mostCoins(root, k) {
  const all = [root], best = new Map(), none = new Array(11).fill(0);
  for (const x of all) { if (x.left) all.push(x.left); if (x.right) all.push(x.right); }
  for (const x of all.reverse()) {
    const a = best.get(x.left) ?? none, b = best.get(x.right) ?? none, row = new Array(11).fill(0);
    for (let h = 0; h < 10; h++) row[h] = Math.max((x.value >> h) - k + a[h] + b[h], (x.value >> (h + 1)) + a[h + 1] + b[h + 1]);
    best.set(x, row);
  }
  return best.get(root)[0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at one chamber only', text: 'A blast seems better as soon as half of the coins is more than digging leaves. But it also takes half of everything behind. Compare the totals of both ways down to the ends of the mine.', wrong: 'Decides for each chamber alone', shows: { root: [1, 20, 20], k: 4 } },
    { title: 'Turning a loss into zero', text: 'Digging where little lies costs real coins. With a `max(0, …)` around it you would save everything behind for free.', wrong: 'Counts a loss as zero', shows: { root: [3, 2, 17, 8, 7, 14], k: 6 } },
    { title: 'Remembering only the last blast', text: 'A table with “blasted right before” and “not blasted” is too small. Each blast above has halved the coins once more, near or far.', wrong: 'Halves only the chambers right behind', shows: { root: [6, 1, null, 1, null, 40], k: 5 } },
    { title: 'Rounding only in the end', text: 'There are no half coins, so each blast rounds down. Shift by the number of blasts, or divide and round at once, but do not carry fractions along.', wrong: 'Goes on with half coins', shows: { root: [7, 7, 7, 7, 7], k: 10 } },
  ],
  questions: [
    { q: 'Why is halving several times the same as one shift?', a: 'In the binary system a halving drops the last digit. Three halvings drop three digits, and that is a division by 8, rounded down. So `coins >> h` gives what h blasts leave, and no rounding is lost on the way.' },
    { q: 'Can the best total be below 0?', a: 'No. You may blast in every chamber. That costs nothing and gives at least 0 coins each time.' },
    { q: 'What if a blast left a third instead of half?', a: 'Then `coins` is divided by 3 for each blast, and the table gets narrower still: 10,000 is less than 3 to the power of 9. The rest stays the same.' },
    { q: 'Is a place in the table needed for each chamber above?', a: 'No. Only how many of them were blasted matters, not which. That is why 15 places are enough, no matter how deep the mine is.' },
  ],
  related: ['best-path-in-a-tree', 'largest-sum-without-neighbours-in-a-tree', 'best-choice-when-parents-come-first'],
}
