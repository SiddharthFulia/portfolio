const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (n) => (n < 0 ? `−${-n}` : `${n}`)
const often = (h) => (h === 0 ? 'Not halved yet' : h === 1 ? 'Halved once' : h === 2 ? 'Halved twice' : `Halved ${['three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][h - 3] ?? h} times`)
// The mine: the two chambers below each place, its level from 0 on, and all places in use from the entrance down.
function mine(cells) {
  const kids = cells.map(() => [null, null]), level = [0], all = []
  let at = 1
  cells.forEach((v, i) => { if (v === null) return; all.push(i); for (const side of [0, 1]) { if (at < cells.length && cells[at] !== null) { kids[i][side] = at; level[at] = level[i] + 1 } at++ } })
  return { kids, level, all, deepest: Math.max(...all.slice(-60).map((i) => level[i])) }
}
// A mine with n chambers, filled level by level. pick(k) says on which sides of chamber k it goes on, ore(k) what lies there.
function shafts(n, pick, ore) {
  const cells = [ore(0)]
  let made = 1
  for (let k = 0; made < n; k++) {
    let pair = pick(k)
    if (made === k + 1 && !pair[0] && !pair[1]) pair = [true, false]
    for (const side of pair) { const there = side && made < n; cells.push(there ? ore(made) : null); made += there ? 1 : 0 }
  }
  while (cells.at(-1) === null) cells.pop()
  return cells
}
// The best total of a large mine, with a memory for the chamber and how often its ore was halved.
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
  title: 'Blast or dig, and halve the ore below',
  also: ['maximum points after collecting coins from all nodes', 'halve the subtree or pay k', 'tree dp with number of halvings'],
  level: 'hard',
  sections: ['dp-advanced', 'bits'],
  parts: { 'binary-trees': 'path-sums' },
  tags: ['tree', 'dynamic programming', 'depth-first search', 'bit tricks'],
  topics: ['trees'],
  about: 'In every chamber of a mine: blast for a price, or dig out half and halve all ore below. What is the best total?',

  task: [
    'A mine goes down from its entrance. Below every chamber hang at most two more, one on the left and one on the right. You work from the entrance, the `root`, downwards, and each node holds how many carts of ore lie in its chamber. In **every** chamber you have to decide on one of two ways.',
    '**Blast:** you get all ore that is in the chamber now, and the powder costs as much as `k` carts. That can be more than you find. **Dig by hand:** it costs nothing, but you get only half of the ore, and the rubble runs down and buries half of the ore in all chambers below this one, however deep. Halves are rounded down, each time.',
    'Return the largest total you can have in the end, in carts, with the price of the powder taken off.',
  ],
  call: {
    name: 'mostOre',
    takes: {
      root: { type: 'tree', label: 'Carts of ore, level by level', min: 0, max: 10000, least: 1, upTo: 50000, most: 9 },
      k: { type: 'int', label: 'Price of one blast', min: 0, max: 10000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { root: [3, 2, 17, 8, 7, 14], k: 6 }, out: 20, why: 'Blast at the entrance, 3 − 6 = −3, so that the right side stays whole: 17 − 6 = 11 and 14 − 6 = 8. Dig by hand in the chamber with 2 for 1, then in those below it for 2 and 1. Together that is 20.' },
    { in: { root: [13], k: 5 }, out: 8, why: 'A blast gives 13 − 5 = 8, digging only 6.' },
    { in: { root: [5, null, 9], k: 6 }, out: 4, why: 'Dig twice: first 2 of the 5, then the 9 has become 4, and half of it is 2. Blasting at the entrance and digging below gives only −1 + 4 = 3.' },
  ],
  limits: [
    { is: '1 to 50,000 chambers', so: 'With two ways in each there are far too many plans to try them all. And they can hang below each other, 50,000 levels deep, too deep for a recursion.' },
    { is: '0 to 10,000 carts in a chamber', so: 'Such a number can be halved only a few times. 10,000 is below 2 to the power of 14, so after 14 halvings nothing is left anywhere.' },
    { is: '`k` from 0 to 10,000', so: 'A blast may cost more than the chamber holds. It can still be worth it, for what lies below.' },
  ],
  hints: [
    'You stand in a chamber. What do you have to know about your decisions further up to see how much ore is there now? Does it matter in which chambers you dug by hand?',
    'Halving three times, rounded down each time, is the same as one division by 8. So one small number says everything about the way to this chamber. How large can it become before all ore is gone?',
    'Work out for each chamber the best total of everything from there on down: once for ore that was not halved, once for ore halved once, and so on. Begin with the lowest chambers.',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the mine, ore that is there now' }, total: { type: 'row', label: 'what the chambers gave', index: false } },
    *steps({ root: cells, k }) {
      const c = [...cells], got = []
      const draw = (say, tone, mark) => ({ say, vars: { total: got.reduce((s, x) => s + x, 0) }, tree: { cells: [...c], tone }, total: { cells: [...got, ...Array(6 - got.length).fill('')].map((x) => (x === '' ? '' : signed(x))), tone: mark ? { now: mark } : {} } })
      yield draw(`Six chambers, and each blast costs as much as ${k} carts of ore.`, {})
      got.push(-3)
      yield draw('Blast at the entrance. 3 carts for a price of 6 is a loss of 3, but below it everything stays whole.', { now: [0] }, [0])
      got.push(1); c[3] = 4; c[4] = 3
      yield draw('Dig by hand in the chamber with 2. That gives 1, and below it 8 becomes 4 and 7 becomes 3.', { now: [1], bad: [3, 4] }, [1])
      got.push(2, 1)
      yield draw('Dig there, too. Half of 4 is 2, half of 3 is 1, rounded down.', { now: [3, 4] }, [2, 3])
      got.push(11, 8)
      yield draw('On the right it pays to blast: 17 − 6 = 11 and 14 − 6 = 8.', { now: [2, 5] }, [4, 5])
      yield draw('In all that is 20. No other plan gives more.', { good: range(0, 6) })
    },
  },
  hidden: [
    { name: 'One empty chamber', in: { root: [0], k: 3 }, breaks: 'Blasting a chamber without ore. Digging by hand gives 0, and that is better than −3.' },
    { name: 'Worth a loss', in: { root: [1, 20, 20], k: 4 }, breaks: 'Deciding for each chamber alone. At the entrance digging gives 0 and a blast −3, but digging costs 20 carts further down.', catches: ['Decides for each chamber alone'] },
    { name: 'Powder dearer than any find', in: { root: [2, 12, 1, 12], k: 13 }, breaks: 'Counting a loss as 0. Nobody would blast here, so all is dug by hand, and only 1 + 3 + 0 + 1 carts come out.', catches: ['Counts a loss as zero'] },
    { name: 'Far below the digging', in: { root: [6, 1, null, 1, null, 40], k: 5 }, breaks: 'Halving only the chambers right below. Digging at the entrance also halves the 40, three chambers further down.', catches: ['Halves only the chambers right below'] },
    { name: 'Rounded down each time', in: { root: [7, 7, 7, 7, 7], k: 10 }, breaks: 'Going on with half carts. 7 becomes 3 and then 1, not 3.5 and 1.75.', catches: ['Goes on with half carts'] },
    { name: 'Powder for nothing', in: { root: [9, 0, 4, null, 5, 8], k: 0 }, breaks: 'Digging by hand out of habit. When the powder is free, a blast is never worse, and all 26 carts are yours.' },
    { name: 'Halved thirteen times', size: 14, make: (r, n) => ({ root: shafts(n, (i) => [i % 2 === 0, i % 2 === 1], () => 10000), k: 10000 }), want: () => 9995, breaks: 'A table that ends too early. Halved ten times, 9 of 10,000 carts are still there, and after thirteen times still 1.', catches: ['Believes that ten halvings leave nothing'] },
    { name: 'Largest size, broad', size: 50000, make: (r, n) => ({ root: shafts(n, () => [true, true], () => r.int(0, 10000)), k: r.int(1500, 2500) }), want: known, breaks: 'Trying both ways in every chamber and asking again for what lies below. Fifteen levels below the entrance each chamber is asked over 30,000 times.', catches: ['try-both-ways', 'Halves only the chambers right below'] },
    { name: 'Largest size, one line', size: 50000, make: (r, n) => ({ root: shafts(n, () => (r.chance(0.5) ? [true, false] : [false, true]), () => r.int(0, 10000)), k: 10000 }), want: known, breaks: 'A table with a place for each number of halvings up to 50,000, and a recursion just as deep.', catches: ['try-both-ways'] },
    { name: 'Largest size, free powder', size: 50000, make: (r, n) => ({ root: shafts(n, () => r.pick([[true, true], [true, false], [false, true], [false, false]]), () => r.int(0, 10000)), k: 0 }), want: ({ root }) => root.reduce((s, x) => s + (x ?? 0), 0), breaks: 'Losing ore somewhere in the sum. Here the answer is all ore of the mine.', catches: ['try-both-ways'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', want: known, breaks: 'Small mistakes with halves and losses. In a large mine they add up.', catches: ['try-both-ways', 'Goes on with half carts', 'Counts a loss as zero', 'Believes that ten halvings leave nothing'] },
  ],
  random(r, n = r.int(1, 9)) {
    if (n <= 9) { const most = r.pick([9, 20, 60]); return { root: r.tree(n).map((v) => (v === null ? null : r.int(0, most))), k: r.int(0, Math.ceil(most / 2)) } }
    return { root: shafts(n, () => r.pick([[true, true], [true, true], [true, false], [false, true], [false, false]]), () => (r.chance(0.3) ? r.int(8000, 10000) : r.int(0, 900))), k: r.int(3000, 4000) }
  },
  worst: (n) => ({ root: range(0, n).map((i) => (i * 7919) % 10001), k: 2000 }),

  approaches: [
    {
      id: 'try-both-ways',
      name: 'Try both ways in every chamber',
      time: 'O(2ⁿ)', space: 'O(h)', growth: false,
      cost: 'Each chamber asks twice for everything below it, once whole and once halved. A chamber 15 levels below the entrance is asked 32,768 times, and one 40 levels below it a trillion times.',
      idea: [
        'Write a function that gets a chamber and the number of chambers above it that were dug by hand. So many times its ore was halved.',
        'It tries both ways: blast, and go on with the same number, or dig, and go on with one more. For both it adds what the chambers below can give, and it returns the larger total.',
      ],
      right: 'For every chamber both decisions are tried, each with the best plans for what lies below. The left and the right side do not influence each other, so their best totals may be added. And nothing else from above matters: whether somebody dug near or far, it halves the ore once.',
      use: 'For mines with few levels, or to check a faster way.',
      views: { tree: { type: 'tree', label: 'ore now, below: best if whole or halved' } },
      *steps({ root: cells, k }) {
        const { kids, all } = mine(cells), found = {}, below = {}
        const under = (i) => [i, ...kids[i].filter((x) => x !== null).flatMap(under)]
        for (const i of all) below[i] = under(i)
        yield { at: 'begin', say: `Begin at the entrance, where nothing was halved yet. A blast costs ${k}.`, vars: {}, tree: { cells, tone: { now: [0] } } }
        function* best(i, halved) {
          if (i === null) return 0
          const here = cells[i] >> halved, half = cells[i] >> (halved + 1), [a, b] = kids[i]
          const blast = here - k + (yield* best(a, halved)) + (yield* best(b, halved))
          const dig = half + (yield* best(a, halved + 1)) + (yield* best(b, halved + 1))
          const more = Math.max(blast, dig), end = a === null && b === null
          found[[i, halved]] = signed(more)
          yield { at: ['blast', 'dig', 'better'], say: `${often(halved)}: ${here === 1 ? '1 cart is' : `${here} carts are`} here. ${end ? `A blast gives ${here} − ${k} = ${signed(blast)}, digging ${half}.` : `With all below it, a blast gives ${signed(blast)} and digging ${signed(dig)}.`} The best is ${signed(more)}.`, vars: { halved, blast, dig }, tree: { cells: cells.map((v, j) => (v !== null && below[i].includes(j) ? v >> halved : v)), tone: { now: [i], kept: below[i].slice(1) }, notes: Object.fromEntries([[i, signed(more)], ...kids[i].filter((j) => j !== null).map((j) => [j, `${found[[j, halved]]} or ${found[[j, halved + 1]]}`])]) } }
          return more
        }
        const answer = yield* best(0, 0)
        yield { at: 'end', say: `The entrance was asked once, with its ore still whole: ${signed(answer)}.`, vars: {}, tree: { cells, tone: { good: [0] }, notes: { 0: signed(answer) } } }
        return answer
      },
      code: {
        python: `
def most_ore(root, k):
    def best(chamber, halved):
        if chamber is None:
            return 0
        blast = (chamber.value >> halved) - k   #@ blast
        blast += best(chamber.left, halved)     #@ blast
        blast += best(chamber.right, halved)    #@ blast
        dig = chamber.value >> (halved + 1)     #@ dig
        dig += best(chamber.left, halved + 1)   #@ dig
        dig += best(chamber.right, halved + 1)  #@ dig
        return max(blast, dig)                  #@ better

    return best(root, 0)                        #@ begin end
`,
        js: `
function mostOre(root, k) {
  function best(chamber, halved) {
    if (!chamber) return 0;
    let blast = Math.floor(chamber.value / 2 ** halved) - k;  //@ blast
    blast += best(chamber.left, halved);                      //@ blast
    blast += best(chamber.right, halved);                     //@ blast
    let dig = Math.floor(chamber.value / 2 ** (halved + 1));  //@ dig
    dig += best(chamber.left, halved + 1);                    //@ dig
    dig += best(chamber.right, halved + 1);                   //@ dig
    return Math.max(blast, dig);                              //@ better
  }
  return best(root, 0);                                       //@ begin end
}
`,
        java: `
class Solution {
  static int mostOre(TreeNode root, int k) {
    return best(root, 0, k);                                  //@ begin end
  }

  static int best(TreeNode chamber, int halved, int k) {
    if (chamber == null) return 0;
    int blast = (chamber.value >> Math.min(halved, 30)) - k;  //@ blast
    blast += best(chamber.left, halved, k);                   //@ blast
    blast += best(chamber.right, halved, k);                  //@ blast
    int dig = chamber.value >> Math.min(halved + 1, 30);      //@ dig
    dig += best(chamber.left, halved + 1, k);                 //@ dig
    dig += best(chamber.right, halved + 1, k);                //@ dig
    return Math.max(blast, dig);                              //@ better
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int best(TreeNode* chamber, int halved, int k) {
  if (!chamber) return 0;
  int blast = (chamber->value >> min(halved, 30)) - k;  //@ blast
  blast += best(chamber->left, halved, k);              //@ blast
  blast += best(chamber->right, halved, k);             //@ blast
  int dig = chamber->value >> min(halved + 1, 30);      //@ dig
  dig += best(chamber->left, halved + 1, k);            //@ dig
  dig += best(chamber->right, halved + 1, k);           //@ dig
  return max(blast, dig);                               //@ better
}

int mostOre(TreeNode* root, int k) {
  return best(root, 0, k);                              //@ begin end
}
`,
      },
    },
    {
      id: 'table-of-halvings',
      name: 'One best total for each number of halvings',
      time: 'O(n · log c)', space: 'O(n · log c)', growth: false,
      cost: 'c is the largest number of carts in a chamber. For each chamber 14 totals are worked out, and each takes a few steps. That is 700,000 totals for 50,000 chambers.',
      idea: [
        'The function of the first way is asked the same things again and again, because only two numbers matter: the chamber, and how often its ore was halved. So write each answer into a table, one row per chamber, one place per number of halvings.',
        'The number of halvings can get large, but after 14 of them each chamber holds 0 carts. From then on digging costs nothing and gives nothing, so the best total is 0. That is the last place of every row, and the table stays narrow.',
        'Fill the rows from the lowest chambers up to the entrance. In a row, a blast reads the same place of the rows below, and digging reads the next one. The answer is the first place in the row of the entrance.',
      ],
      right: 'What the chambers below can give depends on the decisions above only through the number of halvings, since rounding down many times is the same as one division by a power of two. So one place per number is enough. Both ways are compared at every place, with best totals that are finished already. And 0 is right after 14 halvings: digging everywhere gives 0, and a blast would only cost.',
      use: 'When a decision changes everything below by the same rule, and the rule wears off after a few times: halving, rounding roots, lives that run out.',
      views: { tree: { type: 'tree', label: 'below: best if halved 0, 1, 2 … times' }, table: { type: 'grid', label: 'this chamber, halved so many times' } },
      *steps({ root: cells, k }) {
        const { kids, all, level, deepest } = mine(cells), wide = Math.max(2, deepest + 1), row = {}, notes = {}, done = []
        const at = (i, h) => (i === null ? 0 : row[i][h])
        const grid = (rows, tone = {}) => ({ rows, left: ['ore', 'blast', 'dig', 'best'], top: range(0, wide).map((h) => `${h}`), tone })
        for (const i of [...all].reverse()) {
          const [a, b] = kids[i], blast = [], dig = []
          row[i] = Array(20).fill(0)
          for (let h = 18; h >= 0; h--) {
            blast[h] = (cells[i] >> h) - k + at(a, h) + at(b, h)
            dig[h] = (cells[i] >> (h + 1)) + at(a, h + 1) + at(b, h + 1)
            row[i][h] = h >= 14 ? 0 : Math.max(blast[h], dig[h])
          }
          notes[i] = row[i].slice(0, level[i] + 1).map(signed).join(' ')
          const shown = range(0, wide), ends = a === null && b === null, win = shown.map((h) => [blast[h] > dig[h] ? 1 : 2, h])
          yield { at: ['blast', 'dig', 'better'], say: `${i === 0 ? 'The entrance' : `The chamber with ${cells[i]}`}, ${ends ? 'nothing below it' : 'with all below it'}. ${often(0)}: blast ${signed(blast[0])}, dig ${signed(dig[0])}. ${i ? `${often(1)}: blast ${signed(blast[1])}, dig ${signed(dig[1])}.` : `So the best is ${signed(row[i][0])}.`}`, vars: {}, tree: { cells, tone: { now: [i], pair: [a, b].filter((x) => x !== null), kept: done.filter((x) => x !== a && x !== b) }, notes: { ...notes } }, table: grid([shown.map((h) => cells[i] >> h), shown.map((h) => signed(blast[h])), shown.map((h) => signed(dig[h])), shown.map((h) => signed(row[i][h]))], { kept: win, good: shown.map((h) => [3, h]) }) }
          done.push(i)
        }
        yield { at: 'end', say: `Above the entrance nobody dug, so its first place is the answer: ${signed(row[0][0])}.`, vars: {}, tree: { cells, tone: { good: [0] }, notes: { ...notes } } }
        return row[0][0]
      },
      code: {
        python: `
def most_ore(root, k):
    chambers, left, right = [root], [], []
    for chamber in chambers:
        for side, below in ((left, chamber.left), (right, chamber.right)):
            side.append(len(chambers) if below else -1)
            if below:
                chambers.append(below)
    nothing = [0] * 15
    best = [nothing] * len(chambers)
    for i in range(len(chambers) - 1, -1, -1):
        ore = chambers[i].value
        a = best[left[i]] if left[i] > 0 else nothing
        b = best[right[i]] if right[i] > 0 else nothing
        best[i] = [0] * 15
        for h in range(14):
            blast = (ore >> h) - k + a[h] + b[h]          #@ blast
            dig = (ore >> (h + 1)) + a[h + 1] + b[h + 1]  #@ dig
            best[i][h] = max(blast, dig)                  #@ better
    return best[0][0]                                     #@ end
`,
        js: `
function mostOre(root, k) {
  const chambers = [root], left = [], right = [];
  for (const chamber of chambers) {
    for (const [side, below] of [[left, chamber.left], [right, chamber.right]]) {
      side.push(below ? chambers.length : -1);
      if (below) chambers.push(below);
    }
  }
  const nothing = new Array(15).fill(0), best = [];
  for (let i = chambers.length - 1; i >= 0; i--) {
    const ore = chambers[i].value;
    const a = best[left[i]] ?? nothing, b = best[right[i]] ?? nothing;
    best[i] = new Array(15).fill(0);
    for (let h = 0; h < 14; h++) {
      const blast = (ore >> h) - k + a[h] + b[h];          //@ blast
      const dig = (ore >> (h + 1)) + a[h + 1] + b[h + 1];  //@ dig
      best[i][h] = Math.max(blast, dig);                   //@ better
    }
  }
  return best[0][0];                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostOre(TreeNode root, int k) {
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
      int ore = chambers.get(i).value;
      int[] a = left[i] > 0 ? best[left[i]] : nothing;
      int[] b = right[i] > 0 ? best[right[i]] : nothing;
      for (int h = 0; h < 14; h++) {
        int blast = (ore >> h) - k + a[h] + b[h];          //@ blast
        int dig = (ore >> (h + 1)) + a[h + 1] + b[h + 1];  //@ dig
        best[i][h] = Math.max(blast, dig);                 //@ better
      }
    }
    return best[0][0];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

int mostOre(TreeNode* root, int k) {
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
    int ore = chambers[i]->value;
    const auto& a = left[i] ? best[left[i]] : nothing;
    const auto& b = right[i] ? best[right[i]] : nothing;
    for (int h = 0; h < 14; h++) {
      int blast = (ore >> h) - k + a[h] + b[h];          //@ blast
      int dig = (ore >> (h + 1)) + a[h + 1] + b[h + 1];  //@ dig
      best[i][h] = max(blast, dig);                      //@ better
    }
  }
  return best[0][0];                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Decides for each chamber alone',
      js: `
function mostOre(root, k) {
  let total = 0;
  const waiting = [[root, 0]];
  while (waiting.length) {
    const [x, h] = waiting.pop();
    if (!x) continue;
    const ore = Math.floor(x.value / 2 ** h), blast = ore - k, dig = Math.floor(ore / 2);
    total += Math.max(blast, dig);
    const next = blast >= dig ? h : h + 1;
    waiting.push([x.left, next], [x.right, next]);
  }
  return total;
}
`,
    },
    {
      name: 'Counts a loss as zero',
      js: `
function mostOre(root, k) {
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
      name: 'Halves only the chambers right below',
      js: `
function mostOre(root, k) {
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
      name: 'Goes on with half carts',
      js: `
function mostOre(root, k) {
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
      name: 'Believes that ten halvings leave nothing',
      js: `
function mostOre(root, k) {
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
    { title: 'Looking at one chamber only', text: 'Digging seems better as soon as half of the ore is more than a blast leaves. But it also takes half of everything below. Compare the totals of both ways down to the lowest chambers.', wrong: 'Decides for each chamber alone', shows: { root: [1, 20, 20], k: 4 } },
    { title: 'Turning a loss into zero', text: 'A blast where little lies costs real ore. With a `max(0, …)` around it you would save everything below for free.', wrong: 'Counts a loss as zero', shows: { root: [3, 2, 17, 8, 7, 14], k: 6 } },
    { title: 'Remembering only the chamber above', text: 'A table with “dug right above” and “not dug” is too small. Each chamber dug further up has halved the ore once more, near or far.', wrong: 'Halves only the chambers right below', shows: { root: [6, 1, null, 1, null, 40], k: 5 } },
    { title: 'Rounding only in the end', text: 'There are no half carts, so each halving rounds down. Shift by the number of halvings, or divide and round at once, but do not carry fractions along.', wrong: 'Goes on with half carts', shows: { root: [7, 7, 7, 7, 7], k: 10 } },
  ],
  questions: [
    { q: 'Why is halving several times the same as one shift?', a: 'In the binary system a halving drops the last digit. Three halvings drop three digits, and that is a division by 8, rounded down. So `ore >> h` gives what h halvings leave, and no rounding is lost on the way.' },
    { q: 'Can the best total be below 0?', a: 'No. You may dig by hand in every chamber. That costs nothing and gives at least 0 carts each time.' },
    { q: 'What if digging left only a third instead of half?', a: 'Then the ore is divided by 3 each time, and the table gets narrower still: 10,000 is less than 3 to the power of 9. The rest stays the same.' },
    { q: 'Is a place in the table needed for each chamber above?', a: 'No. Only how many of them were dug by hand matters, not which. That is why 15 places are enough, no matter how deep the mine is.' },
  ],
  related: ['best-path-in-a-tree', 'largest-sum-without-neighbours-in-a-tree', 'best-choice-when-parents-come-first'],
}
