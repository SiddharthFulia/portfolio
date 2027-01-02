const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
// Every order of joining, as the places of the left pile of each pair
const ordersOf = (n) => (n < 2 ? [[]] : range(0, n - 1).flatMap((i) => ordersOf(n - 1).map((rest) => [i, ...rest])))
// The piles after each joining, as rows that keep the left pile's place, and the seconds at the end
const tableOf = (piles, order) => {
  const n = piles.length, rows = [[...piles, '']], now = [], pair = [], places = range(0, n)
  let cells = [...piles]
  order.forEach((i, r) => {
    const a = places[i], b = places[i + 1], both = cells[a] + cells[b]
    pair.push([r, a], [r, b])
    cells = cells.map((x, c) => (c === a ? both : c === b ? '' : x))
    places.splice(i + 1, 1)
    rows.push([...cells, both])
    now.push([r + 1, a])
  })
  return { rows, tone: { pair: pair.filter(([r, c]) => !now.some(([x, y]) => x === r && y === c)), now } }
}
const secondsOf = (piles, order) => { let list = [...piles], all = 0; for (const i of order) { const both = list[i] + list[i + 1]; all += both; list = [...list.slice(0, i), both, ...list.slice(i + 2)] } return all }
const TABLE = { type: 'grid', label: 'the piles after each joining, and its seconds' }

export default {
  rank: 21011,
  title: 'Cheapest way to join a few piles',
  known: ['interval DP'],
  also: ['merge adjacent stones', 'try every last joining', 'minimum cost to merge neighbours'],
  level: 'easy',
  sections: ['dp-grids'],
  parts: { 'dp-advanced': 'dp-optimisation', 'dp-grids': 'matrix-chain-and-egg-drop' },
  tags: ['recursion', 'memoization', 'dynamic programming'],
  topics: [],
  about: 'The pages of a novel lie in a few piles side by side. In which order do you put them together to spend the least time at the machine?',

  task: [
    'The pages of a novel lie on a table in a few piles, side by side and in the right order. `piles` tells how many sheets each has. To make one pile out of two neighbours, all sheets of both are run through a counting machine, which takes one second for each sheet.',
    'You go on until only one pile is left. Only neighbours can be joined, or the pages would get mixed up. Return how many seconds the machine has to run at least.',
  ],
  call: {
    name: 'fewestSeconds',
    takes: { piles: { type: 'int[]', label: 'Sheets in each pile', min: 1, max: 1000, least: 1, upTo: 9, most: 5 } },
    gives: 'int',
  },
  examples: [
    { in: { piles: [3, 4, 2, 5] }, out: 28, why: '3 and 4 take 7 seconds, 2 and 5 take 7 more, and the two new piles take 14. To begin with 4 and 2, the smallest pair, ends at 29.' },
    { in: { piles: [2, 3, 5, 9] }, out: 34, why: 'From the left: 5, then 10, then 19 seconds.' },
    { in: { piles: [8, 1, 1, 8, 1] }, out: 40, why: '1 and 1 take 2 seconds, 8 and 1 at the end take 9. Then 8 and 2 take 10, and the last two piles 19. No other order takes less.' },
    { in: { piles: [7] }, out: 0, why: 'There is one pile already, so the machine stays off.' },
  ],
  limits: [
    { is: '1 to 9 piles', so: 'With 9 piles there are 8 joinings and 8 · 7 · 6 · 5 · 4 · 3 · 2 · 1 = 40,320 orders. Even trying all of them is fast enough.' },
    { is: '1 to 1,000 sheets in a pile', so: 'All numbers stay far below what an int holds.' },
  ],
  hints: [
    'Every order begins with one pair of neighbours. Join it, and you have the same question with one pile less.',
    'Or look at the end. The last joining always takes as many seconds as there are sheets, whatever you did before. What is on its left and on its right was made without any contact between the two.',
  ],
  asks: {
    views: { steps: TABLE },
    *steps({ piles }) {
      const good = [0, 1, 0], left = [0, 0, 0]
      yield { say: `Four piles with ${piles.join(', ')} sheets, in the right order. Only neighbours can be joined.`, steps: { rows: [[...piles, '']] } }
      yield { say: 'The first two: 3 + 4 = 7 sheets run through the machine, so 7 seconds. Three piles are left.', steps: tableOf(piles, good.slice(0, 1)) }
      yield { say: 'The other two take 7 seconds as well, the two new piles 14. Together 7 + 7 + 14 = 28.', steps: tableOf(piles, good) }
      yield { say: `Always from the left: 7 + 9 + 14 = ${secondsOf(piles, left)}. The same piles, but the first sheets are counted three times.`, steps: { ...tableOf(piles, left), tone: { bad: [[1, 4], [2, 4], [3, 4]] } } }
      yield { say: 'No order takes less than 28 seconds. Return 28.', steps: { ...tableOf(piles, good), tone: { good: [[1, 4], [2, 4], [3, 4]] } } }
    },
  },
  hidden: [
    { name: 'Two piles', in: { piles: [5, 6] }, breaks: 'Counting only what happens before the last joining. It has to be paid too.', catches: ['Leaves out the last joining'] },
    { name: 'A small pile between large ones', in: { piles: [9, 2, 8, 1, 7] }, breaks: 'Putting the two smallest piles together. 2 and 1 are no neighbours, and the pages would be in the wrong order.', catches: ['Joins the two smallest piles, wherever they lie'] },
    { name: 'The smallest pair is a trap', in: { piles: [5, 3, 4, 6] }, breaks: 'Always taking the smallest pair of neighbours. After 3 and 4 the 5 has to go with 7.', catches: ['Always joins the smallest pair of neighbours'] },
    { name: 'The heavy pile on the left', in: { piles: [50, 1, 1, 1, 1, 1] }, breaks: 'Beginning on the left. The 50 sheets would be counted five times.', catches: ['Goes from left to right', 'Cuts in the middle'] },
    { name: 'The heavy pile on the right', in: { piles: [1, 1, 1, 1, 1, 50] }, breaks: 'Cutting in the middle of the row. Here the last joining belongs in front of the last pile.', catches: ['Cuts in the middle'] },
    { name: 'Nine piles, all equal', in: { piles: [1, 1, 1, 1, 1, 1, 1, 1, 1] }, breaks: 'An even row is best joined in pairs, and with nine piles one is always left over.', catches: ['Goes from left to right'] },
    { name: 'Nine piles, large ones', in: { piles: [1000, 999, 1000, 998, 1000, 997, 1000, 996, 1000] }, breaks: 'A table or a start value that is too small for the largest numbers.', catches: ['Goes from left to right', 'Leaves out the last joining'] },
    { name: 'Nine piles, up and down', in: { piles: [13, 2, 11, 24, 9, 6, 7, 8, 5] }, breaks: 'Any rule that looks only at the next joining. Here none of them comes to the best sum.', catches: ['Goes from left to right', 'Cuts in the middle', 'Joins the two smallest piles, wherever they lie'] },
    { name: 'Most piles, by chance', size: 9, make: 'random', breaks: 'Nine piles of up to 1,000 sheets.', catches: ['Goes from left to right'] },
  ],
  random: (r, n) => (n ? { piles: r.ints(Math.min(9, n), 1, 1000) } : { piles: r.ints(r.int(1, 5), 1, r.pick([4, 9, 30])) }),
  worst: (n) => ({ piles: range(0, Math.min(9, n)).map((i) => 1 + ((i * 7) % 10)) }),

  approaches: [
    {
      id: 'try-every-pair-next',
      name: 'Try every pair as the next one',
      time: 'O(p!)', space: 'O(p²)',
      growth: false,
      cost: 'p is the number of piles. There are p − 1 pairs for the first joining, p − 2 for the second, and so on. For 9 piles that makes 40,320 orders, for 15 already 87 billion.',
      idea: [
        'Take any pair of neighbours and join it. What is left is the same question with one pile less, so let the function answer it itself.',
        'Do that with every pair and keep the smallest total. With one pile there is nothing left to do.',
      ],
      right: 'Each order begins with some pair, and all pairs are tried. For what comes after it, the function gives the best, because there is one pile less and it tries everything again.',
      use: 'For a handful of piles, and to check a cleverer solution.',
      views: { steps: TABLE, best: { type: 'row', label: 'fewest seconds so far', index: false } },
      *steps({ piles }) {
        if (piles.length === 1) {
          yield { at: 'one', say: 'There is only one pile. Nothing has to run through the machine. Return 0.', vars: {}, steps: { rows: [[...piles, '']] }, best: { cells: [0] } }
          return 0
        }
        yield { at: [], say: `${piles.length} piles, so ${piles.length - 1} ${piles.length === 2 ? 'joining' : 'joinings'}. Every pair is tried as the first one, then every pair of what is left.`, vars: {}, steps: { rows: [[...piles, '']] }, best: { cells: ['-'] } }
        let best = Infinity
        for (const order of ordersOf(piles.length)) {
          const all = secondsOf(piles, order), table = tableOf(piles, order), less = all < best, costs = table.rows.slice(1).map((row) => row.at(-1))
          best = Math.min(best, all)
          yield { at: ['join', 'one', ...(less ? ['best'] : [])], say: `${costs.join(' + ')}${costs.length > 1 ? ` = ${all}` : ''} seconds. ${less ? 'That is the best so far.' : all === best ? 'As good as the best.' : `Not less than ${best}.`}`, vars: {}, steps: table, best: { cells: [best], tone: less ? { now: [0] } : {} } }
        }
        yield { at: 'end', say: `All orders have been tried. Return ${best}.`, vars: {}, best: { cells: [best], tone: { good: [0] } } }
        return best
      },
      code: {
        python: `
def fewest_seconds(piles):
    if len(piles) == 1:
        return 0                               #@ one
    best = float("inf")
    for i in range(len(piles) - 1):
        both = piles[i] + piles[i + 1]
        rest = fewest_seconds(piles[:i] + [both] + piles[i + 2:])   #@ join
        if both + rest < best:
            best = both + rest                 #@ best
    return best                                #@ end
`,
        js: `
function fewestSeconds(piles) {
  if (piles.length === 1) return 0;            //@ one
  let best = Infinity;
  for (let i = 0; i + 1 < piles.length; i++) {
    const both = piles[i] + piles[i + 1];
    const rest = fewestSeconds([...piles.slice(0, i), both, ...piles.slice(i + 2)]);   //@ join
    if (both + rest < best) {
      best = both + rest;                      //@ best
    }
  }
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static int fewestSeconds(int[] piles) {
    int n = piles.length;
    if (n == 1) return 0;                      //@ one
    int best = Integer.MAX_VALUE;
    for (int i = 0; i + 1 < n; i++) {
      int both = piles[i] + piles[i + 1];
      int[] next = new int[n - 1];
      for (int j = 0; j < n - 1; j++) next[j] = j < i ? piles[j] : piles[j + 1];
      next[i] = both;
      int rest = fewestSeconds(next);          //@ join
      if (both + rest < best) {
        best = both + rest;                    //@ best
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int fewestSeconds(vector<int>& piles) {
  if (piles.size() == 1) return 0;             //@ one
  int best = INT_MAX;
  for (size_t i = 0; i + 1 < piles.size(); i++) {
    int both = piles[i] + piles[i + 1];
    vector<int> next = piles;
    next[i] = both;
    next.erase(next.begin() + i + 1);
    int rest = fewestSeconds(next);            //@ join
    if (both + rest < best) {
      best = both + rest;                      //@ best
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'ask-for-the-last-joining',
      name: 'Ask where the last joining happens',
      time: 'O(p³)', space: 'O(p²)',
      growth: false,
      cost: 'p is the number of piles. A stretch of the row is given by its first and last pile, so there are at most p · p / 2 of them, and each has fewer than p cuts. For 9 piles that is 36 stretches instead of 40,320 orders.',
      idea: [
        'Just before the end two piles are left. One was made of the piles on the left of some gap, the other of those on the right. So try each gap as the place of the last joining.',
        'The last joining runs all sheets through the machine, wherever the gap is. Before it, the left part and the right part each had to be made into one pile, and that is the same question for a shorter stretch.',
        'The same stretch comes up under many cuts. Write its answer down the first time and look it up after that.',
      ],
      right: 'What happens on the left of the last gap never touches what is on the right, so each side can be done in its own best way. All gaps are tried, so the best one is among them.',
      use: 'This is one step of a larger method: with hundreds of piles the same table is filled from short stretches to long ones. It fits whenever neighbours are joined, or something is cut in two.',
      views: { piles: { type: 'row', label: 'the stretch in question', index: false }, known: { type: 'grid', label: 'seconds from a first pile, down, to a last one' } },
      *steps({ piles }) {
        const n = piles.length, known = piles.map(() => Array(n).fill('')), fresh = []
        const grid = (tone = {}) => ({ rows: known.map((row) => [...row]), left: piles.map((_, i) => `${i + 1}.`), top: piles.map((_, i) => `${i + 1}.`), tone })
        for (const i of range(0, n)) known[i][i] = 0
        yield { at: ['one'], say: n === 1 ? 'There is only one pile, and a single pile costs nothing. Return 0.' : 'A single pile costs nothing. For a longer stretch, try each gap as the place of its last joining.', vars: {}, piles: { cells: piles }, known: grid({ kept: range(0, n).map((i) => [i, i]) }) }
        if (n === 1) return 0
        const cost = (a, b) => {
          if (known[a][b] === '') {
            const sheets = sum(piles.slice(a, b + 1)), cuts = range(a, b).map((c) => [cost(a, c), cost(c + 1, b)]), least = Math.min(...cuts.map(sum)), at = a + cuts.findIndex((c) => sum(c) === least)
            known[a][b] = sheets + least
            fresh.push({ a, b, sheets, cuts, least, at, known: grid({ now: [[a, b]], pair: [[a, at], [at + 1, b]] }) })
          }
          return known[a][b]
        }
        const answer = cost(0, n - 1)
        for (const { a, b, sheets, cuts, least, at, known: table } of fresh) {
          yield {
            at: ['cuts', 'best'],
            say: b === a + 1 ? `${piles[a]} and ${piles[b]}: there is only one gap. ${sheets} seconds.` : `${piles.slice(a, b + 1).join(', ')}: the last joining takes ${sheets}. Before it, gap by gap: ${cuts.map((c) => c.join(' + ')).join(', ')}. ${sheets} + ${least} = ${sheets + least}.`,
            vars: { sheets }, piles: { cells: piles, tone: { pair: range(a, at + 1), now: range(at + 1, b + 1), gone: [...range(0, a), ...range(b + 1, n)] } }, known: table,
          }
        }
        yield { at: 'end', say: `The top right corner is the whole row, from the first pile to the last. Return ${answer}.`, vars: {}, piles: { cells: piles }, known: grid({ good: [[0, n - 1]] }) }
        return answer
      },
      code: {
        python: `
def fewest_seconds(piles):
    known = {}

    def cost(a, b):
        if a == b:
            return 0                           #@ one
        if (a, b) not in known:
            sheets = sum(piles[a:b + 1])
            cuts = [cost(a, c) + cost(c + 1, b) for c in range(a, b)]   #@ cuts
            known[a, b] = sheets + min(cuts)   #@ best
        return known[a, b]

    return cost(0, len(piles) - 1)             #@ end
`,
        js: `
function fewestSeconds(piles) {
  const known = piles.map(() => []);
  function cost(a, b) {
    if (a === b) return 0;                     //@ one
    if (known[a][b] === undefined) {
      let sheets = 0, least = Infinity;
      for (let i = a; i <= b; i++) sheets += piles[i];
      for (let c = a; c < b; c++) {
        least = Math.min(least, cost(a, c) + cost(c + 1, b));   //@ cuts
      }
      known[a][b] = sheets + least;            //@ best
    }
    return known[a][b];
  }
  return cost(0, piles.length - 1);            //@ end
}
`,
        java: `
class Solution {
  static int fewestSeconds(int[] piles) {
    int n = piles.length;
    return cost(piles, new int[n][n], 0, n - 1);   //@ end
  }

  static int cost(int[] piles, int[][] known, int a, int b) {
    if (a == b) return 0;                      //@ one
    if (known[a][b] == 0) {
      int sheets = 0, least = Integer.MAX_VALUE;
      for (int i = a; i <= b; i++) sheets += piles[i];
      for (int c = a; c < b; c++) {
        int before = cost(piles, known, a, c) + cost(piles, known, c + 1, b);   //@ cuts
        least = Math.min(least, before);
      }
      known[a][b] = sheets + least;            //@ best
    }
    return known[a][b];
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int cost(vector<int>& piles, vector<vector<int>>& known, int a, int b) {
  if (a == b) return 0;                        //@ one
  if (known[a][b] == 0) {
    int sheets = 0, least = INT_MAX;
    for (int i = a; i <= b; i++) sheets += piles[i];
    for (int c = a; c < b; c++) {
      least = min(least, cost(piles, known, a, c) + cost(piles, known, c + 1, b));   //@ cuts
    }
    known[a][b] = sheets + least;              //@ best
  }
  return known[a][b];
}

int fewestSeconds(vector<int>& piles) {
  int n = piles.size();
  vector<vector<int>> known(n, vector<int>(n, 0));
  return cost(piles, known, 0, n - 1);         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always joins the smallest pair of neighbours',
      js: `
function fewestSeconds(piles) {
  const list = piles.slice();
  let all = 0;
  while (list.length > 1) {
    let at = 0;
    for (let i = 1; i + 1 < list.length; i++) if (list[i] + list[i + 1] < list[at] + list[at + 1]) at = i;
    const both = list[at] + list[at + 1];
    all += both;
    list.splice(at, 2, both);
  }
  return all;
}
`,
    },
    {
      name: 'Goes from left to right',
      js: `
function fewestSeconds(piles) {
  let pile = piles[0], all = 0;
  for (let i = 1; i < piles.length; i++) {
    pile += piles[i];
    all += pile;
  }
  return all;
}
`,
    },
    {
      name: 'Cuts in the middle',
      js: `
function fewestSeconds(piles) {
  if (piles.length === 1) return 0;
  const half = piles.length >> 1;
  return piles.reduce((a, b) => a + b) + fewestSeconds(piles.slice(0, half)) + fewestSeconds(piles.slice(half));
}
`,
    },
    {
      name: 'Joins the two smallest piles, wherever they lie',
      js: `
function fewestSeconds(piles) {
  const list = piles.slice();
  let all = 0;
  while (list.length > 1) {
    list.sort((a, b) => a - b);
    const both = list.shift() + list.shift();
    all += both;
    list.push(both);
  }
  return all;
}
`,
    },
    {
      name: 'Leaves out the last joining',
      js: `
function fewestSeconds(piles) {
  function cost(a, b) {
    if (a === b) return 0;
    let least = Infinity;
    for (let c = a; c < b; c++) least = Math.min(least, cost(a, c) + cost(c + 1, b));
    return least + (b - a === piles.length - 1 ? 0 : piles.slice(a, b + 1).reduce((x, y) => x + y));
  }
  return cost(0, piles.length - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'The smallest pair first', text: 'It looks sensible to begin with the cheapest joining. But it makes a middle pile, and the piles next to it may have been better partners for the two you took.', wrong: 'Always joins the smallest pair of neighbours', shows: { piles: [6, 4, 5, 7] } },
    { title: 'Taking any two piles', text: 'If the piles could be joined in any order, the two smallest would always be right. Here they have to be neighbours, and that changes the question completely.', wrong: 'Joins the two smallest piles, wherever they lie', shows: { piles: [1, 9, 1] } },
    { title: 'Halving the row', text: 'Equal numbers of piles on both sides say nothing about the sheets. A heavy pile should be counted as few times as possible, so it is joined late.', wrong: 'Cuts in the middle', shows: { piles: [1, 1, 1, 20] } },
  ],
  questions: [
    { q: 'Why does the last joining cost the same for each cut?', a: 'Because then all sheets run through the machine once, whatever the two piles are made of. Only what comes before it depends on the cut.' },
    { q: 'How many seconds does a single sheet cost?', a: 'One for each joining its pile takes part in. So the total is each pile times the number of its joinings, and a good order lets the heavy piles join late.' },
    { q: 'What if there are 500 piles?', a: 'Then the orders are hopeless, but the stretches are not: 125,000 of them with up to 499 cuts each are about 20 million steps. Fill the table from short stretches to long ones, so that no function has to call itself.' },
  ],
  related: ['merge-neighbouring-piles', 'join-ropes-at-the-lowest-cost', 'cut-into-k-pieces-with-the-fewest-equal-pairs'],
}
