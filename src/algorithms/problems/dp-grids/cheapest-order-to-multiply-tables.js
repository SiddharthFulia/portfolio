const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const part = (i, j) => NAMES.slice(i, j + 1)
const tables = (sizes) => upTo(sizes.length - 1).map((i) => `${NAMES[i]} ${sizes[i]}×${sizes[i + 1]}`)
// The lowest price for each part of the row, and where it is split last
const solve = (sizes) => {
  const n = sizes.length - 1, best = upTo(n).map(() => Array(n).fill(0)), cut = upTo(n).map(() => Array(n).fill(-1))
  for (let size = 2; size <= n; size++) for (let i = 0; i + size <= n; i++) {
    const j = i + size - 1
    best[i][j] = Infinity
    for (let k = i; k < j; k++) { const price = best[i][k] + best[k + 1][j] + sizes[i] * sizes[k + 1] * sizes[j + 1]; if (price < best[i][j]) { best[i][j] = price; cut[i][j] = k } }
  }
  return { best, cut }
}
const brackets = (cut, i, j, out = true) => (i === j ? NAMES[i] : `${out ? '' : '('}${brackets(cut, i, cut[i][j], false)}${brackets(cut, cut[i][j] + 1, j, false)}${out ? '' : ')'}`)
// One way to split a part: price of the left piece + price of the right piece + the last multiplication
const sum = (sizes, best, i, k, j) => `${best[i][k]} + ${best[k + 1][j]} + ${sizes[i]} · ${sizes[k + 1]} · ${sizes[j + 1]} = ${best[i][k] + best[k + 1][j] + sizes[i] * sizes[k + 1] * sizes[j + 1]}`
const cutAt = (i, k, j) => `${part(i, k)} | ${part(k + 1, j)}`

export default {
  rank: 352,
  title: 'Cheapest order to multiply tables',
  known: ['matrix chain multiplication'],
  also: ['matrix chain ordering'],
  level: 'hard',
  sections: ['dp-advanced'],
  tags: ['dynamic programming', 'memoization', 'recursion', 'matrix'],
  topics: [],
  about: 'Tables of numbers are multiplied in a row. The order of the steps changes the work, not the result. Find the least work.',

  task: [
    'Tables of numbers stand in a row and are to be multiplied with each other. Two neighbours can always be multiplied, because the left one has as many columns as the right one has rows. A table with 2 rows and 3 columns times one with 3 rows and 5 columns gives a table with 2 rows and 5 columns, and that takes 2 · 3 · 5 = 30 small multiplications.',
    'The tables keep their places, but you choose which neighbours come first. `sizes` holds the rows of the first table and then the columns of each one, so table number k has `sizes[k]` rows and `sizes[k + 1]` columns. Return the smallest number of small multiplications with which a single table is left.',
  ],
  call: {
    name: 'leastWork',
    takes: { sizes: { type: 'int[]', label: 'Rows of A, then all columns', min: 1, max: 100, least: 2, upTo: 201, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { sizes: [2, 1, 3, 5, 4] }, out: 43, why: 'Four tables: A 2×1, B 1×3, C 3×5, D 5×4. First B times C for 15, then D to it for 20, and A last for 8.' },
    { in: { sizes: [10, 2, 10, 2] }, out: 80, why: 'B times C first costs 2 · 10 · 2 = 40, then A times that 10 · 2 · 2 = 40. From the left it would be 200 + 200.' },
    { in: { sizes: [7, 9] }, out: 0, why: 'There is only one table, so nothing has to be multiplied.' },
  ],
  limits: [
    { is: '1 to 200 tables', so: 'For 200 tables the number of ways to set the brackets has 117 digits. But there are only 20,100 different parts of the row.', met: ({ sizes }) => sizes.length === 201 },
    { is: '1 to 100 rows and columns', so: 'One step costs a million at most, and 199 steps stay far below the limit of an `int`.' },
  ],
  hints: [
    'Do not ask which two tables come first. Ask which multiplication comes last. What do the tables look like just before it?',
    'Before the last step two tables are left, one made from a left part of the row and one from the right part. Does the order inside the left part matter for the right one?',
    'So every question is about a part of the row, from some table to some other one. Which parts do you need to know before you can answer for a longer one?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'tables, rows × columns', index: false } },
    *steps({ sizes }) {
      const draw = (say, cells, tone = {}) => ({ say, row: { cells, tone } }), all = tables(sizes)
      yield draw('Four tables in a row. Neighbours always fit: the columns of one are the rows of the next.', all)
      yield draw('Say A and B come first. That takes 2 · 1 · 3 = 6 small multiplications and gives a table with 2 rows and 3 columns.', ['AB 2×3', 'C 3×5', 'D 5×4'], { now: [0] })
      yield draw('Going on from the left costs 2 · 3 · 5 = 30 and 2 · 5 · 4 = 40 more. Together that is 76.', ['ABCD 2×4'], { bad: [0] })
      yield draw('Now B and C first: 1 · 3 · 5 = 15. The new table has only one row, and that makes the next step cheap.', ['A 2×1', 'BC 1×5', 'D 5×4'], { now: [1] })
      yield draw('Then BC times D for 1 · 5 · 4 = 20, and A comes last for 2 · 1 · 4 = 8. That is 43 in all.', ['A 2×1', 'BCD 1×4'], { pair: [0, 1] })
      yield draw('The finished table is the same in both cases. No order is cheaper, so return 43.', ['ABCD 2×4'], { good: [0] })
    },
  },
  hidden: [
    { name: 'Two tables, one way', in: { sizes: [3, 4, 5] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All sizes are equal', in: { sizes: [2, 2, 2, 2, 2] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'From the left is right', in: { sizes: [1, 2, 3, 4, 5] }, breaks: 'Code that gets rid of the largest size first.', catches: ['Gets rid of the largest size first'] },
    { name: 'From the right is right', in: { sizes: [6, 5, 4, 3, 1] }, breaks: 'Code that multiplies from left to right.', catches: ['Multiplies from left to right', 'Gets rid of the largest size first'] },
    { name: 'Two pairs, then both together', in: { sizes: [5, 9, 1, 9, 5] }, breaks: 'Code that only splits off the first or the last table.', catches: ['Multiplies from left to right', 'Always takes the cheapest next step', 'Only splits off the first or the last table'] },
    { name: 'Two groups of different length', in: { sizes: [4, 6, 1, 5, 2, 7] }, breaks: 'Code that always takes the cheapest next step.', catches: ['Multiplies from left to right', 'Always takes the cheapest next step', 'Only splits off the first or the last table'] },
    { name: 'One narrow place in the middle', in: { sizes: [9, 8, 1, 8, 9, 9] }, breaks: 'Code that only splits off the first or the last table, or that gets rid of the largest size first.', catches: ['Multiplies from left to right', 'Always takes the cheapest next step', 'Gets rid of the largest size first', 'Only splits off the first or the last table'] },
    { name: 'The cheapest first step is a trap', in: { sizes: [2, 1, 5, 3] }, breaks: 'Code that always takes the cheapest next step, or that multiplies from left to right.', catches: ['Multiplies from left to right', 'Always takes the cheapest next step'] },
    { name: 'The largest size first is a trap', in: { sizes: [3, 9, 8, 1] }, breaks: 'Code that gets rid of the largest size first, or that multiplies from left to right.', catches: ['Multiplies from left to right', 'Gets rid of the largest size first'] },
    { name: 'Narrow at both ends', in: { sizes: [1, 7, 6, 8, 1] }, breaks: 'Code that only splits off the first or the last table, or that always takes the cheapest next step.', catches: ['Multiplies from left to right', 'Always takes the cheapest next step', 'Only splits off the first or the last table'] },
    { name: 'Random, size 200', size: 200, make: 'random', breaks: 'Ways that are right but too slow. “Try every last multiplication” runs out of time here.', catches: ['every-last-step', 'Multiplies from left to right', 'Always takes the cheapest next step', 'Gets rid of the largest size first', 'Only splits off the first or the last table'] },
    { name: 'Hardest, size 200', size: 200, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every last multiplication” runs out of time here.', catches: ['every-last-step', 'Multiplies from left to right', 'Always takes the cheapest next step', 'Gets rid of the largest size first', 'Only splits off the first or the last table'] },
  ],
  random: (r, n) => ({ sizes: r.ints(n ? n + 1 : r.int(3, 6), 1, n ? 100 : 9) }),
  worst: (n) => ({ sizes: upTo(n + 1).map((i) => 10 + ((i * 37) % 91)) }),

  approaches: [
    {
      id: 'every-last-step',
      name: 'Try every last multiplication',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'n is the number of tables. Each table more makes three times as many calls, because every shorter part is asked for again from both sides. 20 tables need over a billion calls, and there are only 210 different parts.',
      idea: [
        'Whatever the order is, at the end two tables are left. One was made from a left part of the row, the other one from the rest. So split the row at one place, ask for the lowest price of both parts, and add the price of this last multiplication.',
        'Do that for every place where the row can be split, and keep the smallest sum. A part with a single table costs nothing.',
      ],
      right: 'The last multiplication splits the row at exactly one place, and all places are tried. The work inside the left part has nothing to do with the work inside the right one, and the two finished tables always have the same sizes. So each part may be done as cheaply as possible on its own.',
      use: 'To understand the rule, up to about 12 tables. In the tree the same parts turn up under different calls, and each time they are worked out from the beginning.',
      views: { row: { type: 'row', label: 'tables, rows × columns', index: false }, calls: { type: 'tree', label: 'part of the row in each call, lowest price below' } },
      *steps({ sizes }) {
        const n = sizes.length - 1, { best } = solve(sizes), row = tables(sizes), nodes = [{ i: 0, j: n - 1, kids: [] }]
        let leaves = 1
        for (let id = 0; id < nodes.length; id++) {
          const { i, j } = nodes[id], next = upTo(j - i).flatMap((d) => [[i, i + d], [i + d + 1, j]]).filter(([a, b]) => a < b)
          if (!next.length) continue
          if (leaves - 1 + next.length > 8) { nodes[id].cut = true; continue }
          leaves += next.length - 1
          for (const [a, b] of next) nodes[id].kids.push(nodes.push({ i: a, j: b, kids: [] }) - 1)
        }
        const cells = nodes.map(() => ''), kids = nodes.map((x) => x.kids), notes = {}, done = [], asked = new Map(), again = []
        const draw = (at, say, i, j, tone = {}) => ({ at, say, vars: {}, row: { cells: row, tone: { now: upTo(j - i + 1).map((d) => i + d) } }, calls: { cells, kids, notes, tone: { kept: [...done], ...tone } } })
        const close = (id) => { notes[id] = best[nodes[id].i][nodes[id].j]; done.push(id) }
        if (n === 1) {
          cells[0] = 'A'; notes[0] = 0
          yield draw(['one', 'end'], 'There is only one table. Nothing has to be multiplied, so the price is 0.', 0, 0, { good: [0] })
          return 0
        }
        function* ask(id) {
          const { i, j, cut } = nodes[id], name = part(i, j), twin = asked.get(name)
          cells[id] = name
          if (twin === undefined) asked.set(name, id); else again.push(twin, id)
          const same = twin === undefined ? '' : ' The marked call has worked that out before.', tone = twin === undefined ? {} : { pair: [twin] }
          if (j === i + 1 || cut) {
            close(id)
            yield draw('split', cut ? `${name}: there is no room to draw the calls below. They find ${best[i][j]} as the lowest price.${same}` : `${name}: two tables, one way. ${sizes[i]} · ${sizes[i + 1]} · ${sizes[j + 1]} = ${best[i][j]}.${same}`, i, j, { now: [id], ...tone })
            return
          }
          yield draw('split', `${name}: which multiplication comes last? The row can be split at ${spoken(upTo(j - i).map((d) => cutAt(i, i + d, j)), 'or at')}. Ask for the parts. Single tables cost nothing.${same}`, i, j, { now: [id], ...tone })
          for (const k of kids[id]) yield* ask(k)
          close(id)
          const prices = upTo(j - i).map((d) => best[i][i + d] + best[i + d + 1][j] + sizes[i] * sizes[i + d + 1] * sizes[j + 1])
          yield draw('least', j - i < 3 ? `${name}: ${upTo(j - i).map((d) => `${cutAt(i, i + d, j)} costs ${sum(sizes, best, i, i + d, j)}`).join(', ')}. The lowest is ${best[i][j]}.` : `${name}: each split with its last multiplication costs ${spoken(prices)}. The lowest is ${best[i][j]}.`, i, j, { good: [id], now: kids[id] })
        }
        yield* ask(0)
        yield draw('end', `The lowest price is ${best[0][n - 1]}. With the single tables that took ${3 ** (n - 1)} calls for only ${n * (n + 1) / 2} different parts of the row.${again.length ? ' The blue ones were asked more than once.' : ''}`, 0, n - 1, { good: [0], pair: [...new Set(again)] })
        return best[0][n - 1]
      },
      code: {
        python: `
def least_work(sizes):
    def best(i, j):
        if i == j:
            return 0                                     #@ one
        least = float("inf")
        for k in range(i, j):
            last = sizes[i] * sizes[k + 1] * sizes[j + 1]
            least = min(least, best(i, k) + best(k + 1, j) + last)   #@ split
        return least                                     #@ least

    return best(0, len(sizes) - 2)                       #@ end
`,
        js: `
function leastWork(sizes) {
  function best(i, j) {
    if (i === j) return 0;                               //@ one
    let least = Infinity;
    for (let k = i; k < j; k++) {
      const last = sizes[i] * sizes[k + 1] * sizes[j + 1];
      least = Math.min(least, best(i, k) + best(k + 1, j) + last);   //@ split
    }
    return least;                                        //@ least
  }
  return best(0, sizes.length - 2);                      //@ end
}
`,
        java: `
class Solution {
  static int leastWork(int[] sizes) {
    return best(sizes, 0, sizes.length - 2);             //@ end
  }

  static int best(int[] sizes, int i, int j) {
    if (i == j) return 0;                                //@ one
    int least = Integer.MAX_VALUE;
    for (int k = i; k < j; k++) {
      int last = sizes[i] * sizes[k + 1] * sizes[j + 1];
      least = Math.min(least, best(sizes, i, k) + best(sizes, k + 1, j) + last);   //@ split
    }
    return least;                                        //@ least
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int best(const vector<int>& sizes, int i, int j) {
  if (i == j) return 0;                                  //@ one
  int least = INT_MAX;
  for (int k = i; k < j; k++) {
    int last = sizes[i] * sizes[k + 1] * sizes[j + 1];
    least = min(least, best(sizes, i, k) + best(sizes, k + 1, j) + last);   //@ split
  }
  return least;                                          //@ least
}

int leastWork(const vector<int>& sizes) {
  return best(sizes, 0, (int) sizes.size() - 2);         //@ end
}
`,
      },
    },
    {
      id: 'write-down-each-part',
      name: 'Write down the price of each part',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the number of tables. There are about n² / 2 parts, each is worked out once, and that takes one look at every place where it can be split.',
      idea: [
        'Keep the function as it is, but give it a sheet of paper with a field for each pair of tables. In the field for i and j it notes the lowest price for everything from i to j.',
        'Before the function works something out, it looks whether the price is on the sheet. If not, it works it out once and writes it down.',
      ],
      right: 'The price of a part depends only on where it begins and where it ends, not on the call that asks for it. So a price that was right once is right each time. The calls end, because every part that is asked for is shorter than the one that asks.',
      use: 'The smallest change that turns the slow way into a fast one. You do not have to think about the order in which the parts are needed.',
      views: { row: { type: 'row', label: 'tables, rows × columns', index: false }, noted: { type: 'grid', label: 'sheet: price from (row) to (column)' } },
      *steps({ sizes }) {
        const n = sizes.length - 1, { best } = solve(sizes), row = tables(sizes), names = [...NAMES.slice(0, n)], sheet = upTo(n).map(() => Array(n).fill('')), tooMany = n > 4
        const draw = (at, say, i, j, tone = {}) => ({ at, say, vars: {}, row: { cells: row, tone: { now: upTo(j - i + 1).map((d) => i + d) } }, noted: { rows: sheet, left: names, top: names, tone } })
        const has = (i, j) => sheet[i][j] !== ''
        for (const i of upTo(n)) sheet[i][i] = 0
        yield draw('one', 'An entry says what it costs at least to make one table out of the tables from this row to this column. A single table costs 0.', 0, n - 1, { good: upTo(n).map((i) => [i, i]) })
        function* ask(i, j, from) {
          if (i === j) return
          if (has(i, j)) {
            if (!tooMany) yield draw('look', `${from} needs ${part(i, j)}. That is on the sheet: ${best[i][j]}. No call goes any deeper here.`, i, j, { pair: [[i, j]] })
            return
          }
          if (j > i + 1 && !tooMany) yield draw('split', `${from ? `${from} needs ${part(i, j)}, and that is not on the sheet` : `Wanted is ${part(i, j)}`}. It can be split at ${spoken(upTo(j - i).map((d) => cutAt(i, i + d, j)), 'or at')}, so ask for these parts.`, i, j, { now: [[i, j]] })
          for (let k = i; k < j; k++) { yield* ask(i, k, part(i, j)); yield* ask(k + 1, j, part(i, j)) }
          sheet[i][j] = best[i][j]
          const at = upTo(j - i).map((d) => i + d), price = (k) => best[i][k] + best[k + 1][j] + sizes[i] * sizes[k + 1] * sizes[j + 1], k = at.find((x) => price(x) === best[i][j])
          yield draw('note', j === i + 1 ? `${part(i, j)} is only two tables: ${sizes[i]} · ${sizes[i + 1]} · ${sizes[j + 1]} = ${best[i][j]}. Write it down.` : `${part(i, j)}: the splits cost ${spoken(at.map(price))}. The cheapest is ${cutAt(i, k, j)} with ${sum(sizes, best, i, k, j)}. Write it down.`, i, j, { good: [[i, j]], pair: j === i + 1 ? [] : [[i, k], [k + 1, j]] })
        }
        yield* ask(0, n - 1, '')
        yield draw('end', `The whole row stands in the upper right corner: ${best[0][n - 1]}. ${n > 2 ? `${n * (n - 1) / 2} parts were worked out, each of them once.` : ''}`.trim(), 0, n - 1, { good: [[0, n - 1]] })
        return best[0][n - 1]
      },
      code: {
        python: `
def least_work(sizes):
    noted = {}

    def best(i, j):
        if i == j:
            return 0                                     #@ one
        if (i, j) in noted:
            return noted[i, j]                           #@ look
        least = float("inf")
        for k in range(i, j):
            last = sizes[i] * sizes[k + 1] * sizes[j + 1]
            least = min(least, best(i, k) + best(k + 1, j) + last)   #@ split
        noted[i, j] = least                              #@ note
        return least

    return best(0, len(sizes) - 2)                       #@ end
`,
        js: `
function leastWork(sizes) {
  const noted = sizes.map(() => []);

  function best(i, j) {
    if (i === j) return 0;                               //@ one
    if (noted[i][j] !== undefined) return noted[i][j];   //@ look
    let least = Infinity;
    for (let k = i; k < j; k++) {
      const last = sizes[i] * sizes[k + 1] * sizes[j + 1];
      least = Math.min(least, best(i, k) + best(k + 1, j) + last);   //@ split
    }
    noted[i][j] = least;                                 //@ note
    return least;
  }
  return best(0, sizes.length - 2);                      //@ end
}
`,
        java: `
class Solution {
  static int leastWork(int[] sizes) {
    int[][] noted = new int[sizes.length][sizes.length];
    return best(sizes, noted, 0, sizes.length - 2);      //@ end
  }

  static int best(int[] sizes, int[][] noted, int i, int j) {
    if (i == j) return 0;                                //@ one
    if (noted[i][j] > 0) return noted[i][j];             //@ look
    int least = Integer.MAX_VALUE;
    for (int k = i; k < j; k++) {
      int last = sizes[i] * sizes[k + 1] * sizes[j + 1];
      int price = best(sizes, noted, i, k) + best(sizes, noted, k + 1, j) + last;   //@ split
      least = Math.min(least, price);
    }
    noted[i][j] = least;                                 //@ note
    return least;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int best(const vector<int>& sizes, vector<vector<int>>& noted, int i, int j) {
  if (i == j) return 0;                                  //@ one
  if (noted[i][j] > 0) return noted[i][j];               //@ look
  int least = INT_MAX;
  for (int k = i; k < j; k++) {
    int last = sizes[i] * sizes[k + 1] * sizes[j + 1];
    least = min(least, best(sizes, noted, i, k) + best(sizes, noted, k + 1, j) + last);   //@ split
  }
  noted[i][j] = least;                                   //@ note
  return least;
}

int leastWork(const vector<int>& sizes) {
  vector<vector<int>> noted(sizes.size(), vector<int>(sizes.size(), 0));
  return best(sizes, noted, 0, (int) sizes.size() - 2);  //@ end
}
`,
      },
    },
    {
      id: 'short-parts-before-long-ones',
      name: 'Short parts before long ones',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the number of tables. All parts of two tables come first, then all of three, and so on. For 200 tables that is about 1.3 million splits to compare.',
      idea: [
        'An entry says how much it costs at least to make one table out of the part from table i to table j. The single tables cost 0 and lie on the slanting line in the middle.',
        'To know a part you need shorter parts only. So fill the table by length: first all parts with two tables, then with three, until the whole row is one part. In the drawing each length is a slanting line, and they move towards the upper right corner.',
        'For each part try every split: the price of the left piece, the price of the right piece, and the last multiplication.',
      ],
      right: 'A split at table k needs the entry from i to k, that is in the same row further left, and the one from k + 1 to j, in the same column further down. Both belong to shorter parts and are finished. Parts that reach beyond i or j cannot matter, for they hold tables that do not belong to this part.',
      use: 'The usual way, without any calls inside of calls. If you also note the cheapest split for each part, the brackets can be read off.',
      views: { row: { type: 'row', label: 'tables, rows × columns', index: false }, best: { type: 'grid', label: 'best: lowest price from (row) to (column)' } },
      *steps({ sizes }) {
        const n = sizes.length - 1, { best: full, cut } = solve(sizes), row = tables(sizes), names = [...NAMES.slice(0, n)], best = upTo(n).map((i) => upTo(n).map((j) => (i === j ? 0 : '')))
        const draw = (at, say, vars, i, j, tone = {}) => ({ at, say, vars, row: { cells: row, tone: { now: upTo(j - i + 1).map((d) => i + d) } }, best: { rows: best, left: names, top: names, tone } })
        yield draw('begin', 'An entry says what the tables from this row to this column cost at least. Single tables cost nothing: 0 on the slanting line.', {}, 0, n - 1, { good: upTo(n).map((i) => [i, i]) })
        for (let size = 2; size <= n; size++) for (let i = 0; i + size <= n; i++) {
          const j = i + size - 1, name = part(i, j)
          if (size === 2) {
            best[i][j] = full[i][j]
            yield draw(['size', 'split'], `${name}: two tables can be multiplied in only one way, ${sizes[i]} · ${sizes[i + 1]} · ${sizes[j + 1]} = ${full[i][j]}.${i ? '' : ' All parts of two tables come first.'}`, { size, i, j }, i, j, { good: [[i, j]], pair: [[i, i], [j, j]] })
            continue
          }
          if (n > 4) {
            const k = cut[i][j]
            best[i][j] = full[i][j]
            yield draw('split', `${name}: ${size - 1} ways to split it. The cheapest is ${cutAt(i, k, j)}: ${sum(sizes, full, i, k, j)}.`, { size, i, j, k }, i, j, { good: [[i, j]], pair: [[i, k], [k + 1, j]] })
            continue
          }
          let least = Infinity
          for (let k = i; k < j; k++) {
            const price = full[i][k] + full[k + 1][j] + sizes[i] * sizes[k + 1] * sizes[j + 1], less = price < least, had = least
            if (less) { least = price; best[i][j] = price }
            yield draw('split', size === 3 && !i && !k ? `ABC as A | BC: ${full[0][0]} for A, ${full[1][2]} for BC, and the last step ${sizes[0]} · ${sizes[1]} · ${sizes[3]}. That is ${price}. Now come the parts of three tables.` : `${name} as ${cutAt(i, k, j)}: ${sum(sizes, full, i, k, j)}.${k === i ? (size === n ? ' This is the last entry, with the whole row.' : '') : less ? ` That is cheaper than ${had}.` : ` ${price === had ? 'Not cheaper' : 'That is more'}, so ${least} stays.`}`, { size, i, j, k }, i, j, { [less ? 'good' : 'now']: [[i, j]], pair: [[i, k], [k + 1, j]] })
          }
        }
        yield draw('end', `The entry in the upper right corner is for the whole row: ${full[0][n - 1]}.`, {}, 0, n - 1, { good: [[0, n - 1]] })
        if (n > 2) {
          const way = [], go = (i, j) => { if (i === j) return; way.push([i, j]); go(i, cut[i][j]); go(cut[i][j] + 1, j) }
          go(0, n - 1)
          yield draw('end', `The brackets: split the whole row at its cheapest place, then both parts in the same way. That gives ${brackets(cut, 0, n - 1)}. What is in the innermost brackets comes first.`, {}, 0, n - 1, { good: way })
        }
        return full[0][n - 1]
      },
      code: {
        python: `
def least_work(sizes):
    n = len(sizes) - 1
    best = [[0] * n for _ in range(n)]           #@ begin
    for size in range(2, n + 1):                 #@ size
        for i in range(n - size + 1):
            j = i + size - 1
            ends = sizes[i] * sizes[j + 1]
            best[i][j] = min(best[i][k] + best[k + 1][j] + ends * sizes[k + 1]   #@ split
                             for k in range(i, j))
    return best[0][n - 1]                        #@ end
`,
        js: `
function leastWork(sizes) {
  const n = sizes.length - 1;
  const best = Array.from({ length: n }, () => new Array(n).fill(0));   //@ begin
  for (let size = 2; size <= n; size++) {        //@ size
    for (let i = 0; i + size <= n; i++) {
      const j = i + size - 1;
      let least = Infinity;
      for (let k = i; k < j; k++) {
        const last = sizes[i] * sizes[k + 1] * sizes[j + 1];
        least = Math.min(least, best[i][k] + best[k + 1][j] + last);   //@ split
      }
      best[i][j] = least;
    }
  }
  return best[0][n - 1];                         //@ end
}
`,
        java: `
class Solution {
  static int leastWork(int[] sizes) {
    int n = sizes.length - 1;
    int[][] best = new int[n][n];                //@ begin
    for (int size = 2; size <= n; size++) {      //@ size
      for (int i = 0; i + size <= n; i++) {
        int j = i + size - 1;
        int least = Integer.MAX_VALUE;
        for (int k = i; k < j; k++) {
          int last = sizes[i] * sizes[k + 1] * sizes[j + 1];
          least = Math.min(least, best[i][k] + best[k + 1][j] + last);   //@ split
        }
        best[i][j] = least;
      }
    }
    return best[0][n - 1];                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int leastWork(const vector<int>& sizes) {
  int n = (int) sizes.size() - 1;
  vector<vector<int>> best(n, vector<int>(n, 0));   //@ begin
  for (int size = 2; size <= n; size++) {        //@ size
    for (int i = 0; i + size <= n; i++) {
      int j = i + size - 1;
      int least = INT_MAX;
      for (int k = i; k < j; k++) {
        int last = sizes[i] * sizes[k + 1] * sizes[j + 1];
        least = min(least, best[i][k] + best[k + 1][j] + last);   //@ split
      }
      best[i][j] = least;
    }
  }
  return best[0][n - 1];                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies from left to right',
      js: `
function leastWork(sizes) {
  let sum = 0;
  for (let k = 2; k < sizes.length; k++) sum += sizes[0] * sizes[k - 1] * sizes[k];
  return sum;
}
`,
    },
    {
      name: 'Always takes the cheapest next step',
      js: `
function leastWork(sizes) {
  const rest = [...sizes];
  let sum = 0;
  while (rest.length > 2) {
    let at = 1;
    const price = (k) => rest[k - 1] * rest[k] * rest[k + 1];
    for (let k = 2; k < rest.length - 1; k++) if (price(k) < price(at)) at = k;
    sum += price(at);
    rest.splice(at, 1);
  }
  return sum;
}
`,
    },
    {
      name: 'Gets rid of the largest size first',
      js: `
function leastWork(sizes) {
  const rest = [...sizes];
  let sum = 0;
  while (rest.length > 2) {
    let at = 1;
    for (let k = 2; k < rest.length - 1; k++) if (rest[k] > rest[at]) at = k;
    sum += rest[at - 1] * rest[at] * rest[at + 1];
    rest.splice(at, 1);
  }
  return sum;
}
`,
    },
    {
      name: 'Only splits off the first or the last table',
      js: `
function leastWork(sizes) {
  const n = sizes.length - 1;
  const best = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let size = 2; size <= n; size++) {
    for (let i = 0; i + size <= n; i++) {
      const j = i + size - 1;
      best[i][j] = Math.min(
        best[i + 1][j] + sizes[i] * sizes[i + 1] * sizes[j + 1],
        best[i][j - 1] + sizes[i] * sizes[j] * sizes[j + 1],
      );
    }
  }
  return best[0][n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Going from left to right', text: 'The result is the same in every order, but the work is not. One narrow table in the middle can make all steps around it cheap, if they are done in the right order.', wrong: 'Multiplies from left to right', shows: { sizes: [5, 1, 4, 3] } },
    { title: 'Taking the cheapest step first', text: 'A cheap step can leave a table with many rows and columns, and every later step pays for that. What a step costs says nothing about what it leaves behind.', wrong: 'Always takes the cheapest next step', shows: { sizes: [2, 1, 5, 3] } },
    { title: 'Removing the largest size first', text: 'The rule: first multiply the two tables that share the largest size, so that it disappears. With three tables this is mostly right, but the longer the row, the more often it fails. No rule that looks only at the next step is known to be right for every row.', wrong: 'Gets rid of the largest size first', shows: { sizes: [3, 9, 8, 1] } },
    { title: 'Adding one table at a time', text: 'The last step may join two parts that both consist of several tables. So every place between i and j has to be tried, not only the first and the last one.', wrong: 'Only splits off the first or the last table', shows: { sizes: [5, 9, 1, 9, 5] } },
  ],
  questions: [
    { q: 'Why ask for the last step and not for the first one?', a: 'After a first step the row has a new table in it, and the question changes its form. Before the last step the row falls into two parts that have nothing to do with each other, and each of them is the same question on a shorter row.' },
    { q: 'Why does the order not change the result?', a: 'Multiplying tables obeys (A · B) · C = A · (B · C). You may set the brackets as you like. You may not swap two tables though, A · B and B · A are different in general.' },
    { q: 'Why is the entry not filled row by row?', a: 'The entry from i to j needs entries further down in its column. Row by row from the top they would still be empty. By length works, and so does going through the rows from the bottom up.' },
    { q: 'How do I get the brackets?', a: 'Note for each part the place k with the lowest price. Split the whole row at its k, then both parts at theirs, until only single tables are left. Each split is one pair of brackets.' },
    { q: 'Is there anything faster than n³?', a: 'Yes, there is a method with about n · log n steps that treats the sizes as the corners of a polygon. It is long and hard to prove. For a few hundred tables the plain way is fast enough.' },
  ],
  related: ['merge-neighbouring-piles', 'cheapest-way-through-a-grid', 'longest-palindrome-inside-a-text'],
}
