const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const NAMES = 'ABCDEFGH'
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const part = (i, j) => NAMES.slice(i, j + 1)
// The row after piles k and k + 1 were raked together
const raked = (row, k) => [...row.slice(0, k), { name: row[k].name + row[k + 1].name, kilos: row[k].kilos + row[k + 1].kilos }, ...row.slice(k + 2)]
const cheapest = (row) => (row.length < 2 ? 0 : Math.min(...upTo(row.length - 1).map((k) => row[k].kilos + row[k + 1].kilos + cheapest(raked(row, k)))))
// Every row with two piles, once for each order that leads to it
const pairsAfter = (row) => (row.length < 3 ? [row.map((p) => p.name).join(' + ')] : upTo(row.length - 1).flatMap((k) => pairsAfter(raked(row, k))))
const ROW = { type: 'row', label: 'piles along the path, in kilos', index: false }
const cellsOf = (row) => row.map((p) => `${p.name} ${p.kilos}`)

export default {
  rank: 355,
  title: 'Merge neighbouring piles',
  known: ['stone merging', 'optimal merge of a row'],
  also: ['minimum cost to cut a stick', 'minimum cost to merge stones'],
  level: 'very hard',
  sections: ['dp-grids'],
  tags: ['dynamic programming', 'prefix sums', 'recursion'],
  topics: [],
  about: 'Raking two neighbouring piles together costs as much as both weigh. Make one pile of them all with the least effort.',

  task: [
    'After a storm, piles of leaves lie in a row along a garden path. `piles` holds the weight of each one in kilos. You may rake two piles into one if they are next to each other. That costs as much effort as both weigh together, and the new pile lies in their place.',
    'Go on until there is only one pile. Which two come first is up to you. Return the least effort that is needed in all.',
  ],
  call: {
    name: 'leastEffort',
    takes: { piles: { type: 'int[]', label: 'Kilos in each pile', min: 1, max: 1000, least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { piles: [6, 3, 5, 2, 4] }, out: 46, why: '6 + 3 = 9 on the left. On the right 2 + 4 = 6 and then 5 + 6 = 11. The last rake joins 9 and 11 for 20. That is 9 + 6 + 11 + 20 = 46.' },
    { in: { piles: [1, 2, 3, 4] }, out: 19, why: 'From the left: 1 + 2 = 3, then 3 + 3 = 6, then 6 + 4 = 10. Together 19.' },
    { in: { piles: [7] }, out: 0, why: 'There is only one pile already.' },
  ],
  limits: [
    { is: '1 to 1,000 piles', so: 'Twenty piles can already be raked together in more than 100,000 trillion orders. But a row of 1,000 has only 500,500 different parts.', met: ({ piles }) => piles.length === 1000 },
    { is: '1 to 1,000 kilos in each pile', so: 'Every leaf is moved fewer than 1,000 times, so the effort stays below 1,000 million and fits into an `int`.', met: ({ piles }) => piles.includes(1000) },
  ],
  hints: [
    'What does the last rake cost? Does that depend on the order before it?',
    'Just before the end two piles are left. Each of them was made from piles that lay side by side, and neither had anything to do with the other.',
    'So work out the least effort for every part of the row, short ones first. To save time, compare where neighbouring parts were cut best.',
  ],
  asks: {
    views: { row: ROW },
    *steps({ piles }) {
      const all = piles.map((kilos, k) => ({ name: NAMES[k], kilos })), draw = (say, row, tone = {}) => ({ say, row: { cells: cellsOf(row), tone } })
      const right = raked(all, 3), left = raked(right, 0), two = raked(left, 1)
      yield draw('Five piles in a row. Only neighbours may be raked together, for example A with B, but not A with C.', all, { pair: [0, 1] })
      yield draw('Always the two lightest neighbours? First D and E for 6, then B and C for 8.', raked(right, 1), { now: [1, 2] })
      yield draw('Now the middle pile has to go to one side for 14, and the last rake costs 20. Together that is 6 + 8 + 14 + 20 = 48.', raked(raked(raked(right, 1), 0), 0), { bad: [0] })
      yield draw('Another order: D and E for 6 again, but then A and B for 9.', left, { now: [0, 2] })
      yield draw('C goes to the right pile, 5 + 6 = 11. Two piles are left.', two, { now: [1] })
      yield draw('The last rake costs 20 as before. 6 + 9 + 11 + 20 = 46, and no order needs less. Return 46.', raked(two, 0), { good: [0] })
    },
  },
  hidden: [
    { name: 'Two piles, one rake', in: { piles: [3, 8] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Six equal piles', in: { piles: [2, 2, 2, 2, 2, 2] }, breaks: 'Code that rakes from left to right.', catches: ['Rakes from left to right'] },
    { name: 'Each pile heavier than the last', in: { piles: [1, 2, 4, 8, 16] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Each pile lighter than the last', in: { piles: [9, 7, 4, 2, 1] }, breaks: 'Code that rakes from left to right.', catches: ['Rakes from left to right'] },
    { name: 'One heavy pile in the middle', in: { piles: [2, 1, 20, 1, 3] }, breaks: 'Code that takes the two lightest piles, wherever they lie.', catches: ['Rakes from left to right', 'Takes the two lightest piles, wherever they lie'] },
    { name: 'Heavy at both ends', in: { piles: [9, 1, 1, 1, 9] }, breaks: 'Code that cuts where both sides weigh almost the same.', catches: ['Rakes from left to right', 'Cuts where both sides weigh almost the same'] },
    { name: 'The lightest two are far apart', in: { piles: [1, 8, 7, 2] }, breaks: 'Code that takes the two lightest piles, wherever they lie.', catches: ['Rakes from left to right', 'Takes the two lightest piles, wherever they lie'] },
    { name: 'Fair halves are a trap', in: { piles: [4, 1, 1, 3, 1] }, breaks: 'Code that cuts where both sides weigh almost the same.', catches: ['Rakes from left to right', 'Takes the two lightest piles, wherever they lie', 'Cuts where both sides weigh almost the same'] },
    { name: 'The heaviest piles of all', in: { piles: [1000, 1000, 1, 1000] }, breaks: 'Code that always rakes the two lightest neighbours together.', catches: ['Always rakes the two lightest neighbours together', 'Rakes from left to right'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Try every order of raking” and “The least effort for each part of the row” run out of time here in some languages.', catches: ['every-order', 'least-for-each-part: python', 'Always rakes the two lightest neighbours together', 'Rakes from left to right', 'Takes the two lightest piles, wherever they lie', 'Cuts where both sides weigh almost the same'], near: ['least-for-each-part: js'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: '“Try every order of raking” and “The least effort for each part of the row” run out of time here in some languages.', catches: ['every-order', 'least-for-each-part: python', 'Always rakes the two lightest neighbours together', 'Rakes from left to right', 'Takes the two lightest piles, wherever they lie', 'Cuts where both sides weigh almost the same'], near: ['least-for-each-part: js'] },
  ],
  random: (r, n) => ({ piles: r.ints(n ?? r.int(3, 6), 1, n ? 1000 : r.pick([9, 20])) }),
  worst: (n) => ({ piles: upTo(n).map((i) => 1 + ((i * 377) % 1000)) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Try every order of raking',
      time: 'O(n!)', space: 'O(n²)',
      cost: 'n is the number of piles. There are n − 1 neighbours to begin with, then n − 2, and so on. For 5 piles that makes 24 orders, for 10 piles 362,880, and for 15 already 87,000 million.',
      idea: [
        'Rake any two neighbours together. What is left is a shorter row, and for this row the same question is asked again.',
        'Try each pair as the first one and keep the smallest sum.',
      ],
      right: 'Every order has some first rake, and all of them are tried. After it the row is one pile shorter, so the calls come to an end at a single pile, which costs nothing.',
      use: 'For up to 10 piles, and as a check for the faster ways. Watch the rows with two piles: the same ones come back in many orders.',
      views: { row: ROW, ends: { type: 'map', label: 'last two piles: how often they came up' } },
      *steps({ piles }) {
        const n = piles.length, all = piles.map((kilos, k) => ({ name: NAMES[k], kilos })), seen = new Map(), many = pairsAfter(all).length
        const draw = (at, say, row, tone = {}, vars = {}, marks = {}) => ({ at, say, vars, row: { cells: cellsOf(row), tone }, ...(n > 2 && { ends: { pairs: [...seen], tone: marks } }) })
        yield draw('one', n === 1 ? 'There is only one pile, so nothing has to be raked.' : `${n} piles, so ${n - 1} rakes are needed. ${n > 2 ? `There are ${many} orders. One of them as an example: always the first two.` : 'There is only one way.'}`, all)
        let row = all, spent = 0
        while (row.length > 1) {
          const [a, b] = row, both = a.kilos + b.kilos
          spent += both; row = raked(row, 0)
          yield draw(['rake', ...(row.length < 2 ? ['one'] : [])], `${a.name} and ${b.name}: ${a.kilos} + ${b.kilos} = ${both}.${row.length > 1 ? ` ${row.length} piles are left.` : n > 2 ? ` One pile is left. This order costs ${spent} in all.` : ''}`, row, { now: [0] }, { spent })
        }
        let least = Infinity
        if (n > 2) for (const k of upTo(n - 1)) {
          const next = raked(all, k), both = next[k].kilos, rest = cheapest(next), less = both + rest < least, ways = pairsAfter(next)
          for (const key of ways) seen.set(key, (seen.get(key) ?? 0) + 1)
          least = Math.min(least, both + rest)
          yield draw(['rake', 'least'], `Now all orders that begin with ${NAMES[k]} and ${NAMES[k + 1]}, for ${both}. ${ways.length > 1 ? `There are ${ways.length}, and the best of them needs ${rest} more` : `The other rake costs ${rest}`}: ${both} + ${rest} = ${both + rest}.`, next, { [less ? 'good' : 'pair']: [k] }, { least }, { now: [...new Set(ways)] })
        }
        if (n > 3) yield draw('least', `All ${many} orders end in only ${seen.size} rows with two piles, ${many / seen.size} orders in each. How the two were made does not matter for the last rake. The cheapest way to each is enough.`, all, {}, { least }, { pair: [...seen.keys()] })
        yield draw(n > 1 ? 'end' : 'one', `The least effort is ${n > 2 ? least : spent}.`, [{ name: part(0, n - 1), kilos: total(piles) }], { good: [0] }, { least: n > 2 ? least : spent })
        return n > 2 ? least : spent
      },
      code: {
        python: `
def least_effort(piles):
    if len(piles) == 1:
        return 0                                         #@ one
    least = float("inf")
    for k in range(len(piles) - 1):
        both = piles[k] + piles[k + 1]                   #@ rake
        rest = least_effort(piles[:k] + [both] + piles[k + 2:])
        least = min(least, both + rest)                  #@ least
    return least                                         #@ end
`,
        js: `
function leastEffort(piles) {
  if (piles.length === 1) return 0;                      //@ one
  let least = Infinity;
  for (let k = 0; k + 1 < piles.length; k++) {
    const both = piles[k] + piles[k + 1];                //@ rake
    const rest = leastEffort([...piles.slice(0, k), both, ...piles.slice(k + 2)]);
    least = Math.min(least, both + rest);                //@ least
  }
  return least;                                          //@ end
}
`,
        java: `
class Solution {
  static int leastEffort(int[] piles) {
    int n = piles.length;
    if (n == 1) return 0;                                //@ one
    int least = Integer.MAX_VALUE;
    for (int k = 0; k + 1 < n; k++) {
      int both = piles[k] + piles[k + 1];                //@ rake
      int[] shorter = new int[n - 1];
      for (int i = 0; i < n - 1; i++) shorter[i] = i < k ? piles[i] : piles[i + 1];
      shorter[k] = both;
      least = Math.min(least, both + leastEffort(shorter));   //@ least
    }
    return least;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int leastEffort(const vector<int>& piles) {
  if (piles.size() == 1) return 0;                       //@ one
  int least = INT_MAX;
  for (size_t k = 0; k + 1 < piles.size(); k++) {
    int both = piles[k] + piles[k + 1];                  //@ rake
    vector<int> shorter = piles;
    shorter[k] = both;
    shorter.erase(shorter.begin() + k + 1);
    least = min(least, both + leastEffort(shorter));     //@ least
  }
  return least;                                          //@ end
}
`,
      },
    },
    {
      id: 'least-for-each-part',
      name: 'The least effort for each part of the row',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the number of piles. There are about n² / 2 parts of the row, and for each one up to n − 1 cuts are compared. For 1,000 piles that is 167 million cuts.',
      idea: [
        'Think from the end. The last rake joins two piles, one made from a left part of the row and one from the right part. It always costs the whole weight, no matter where the cut between the two is.',
        'So an entry says: the least effort to rake the piles from i to j into one. Try every cut, add the entries of both sides and take the smallest sum. Then add the weight from i to j for the last rake.',
        'Begin with two piles, then three, and so on. The weight of a part comes from sums that were added up once from the left.',
      ],
      right: 'Until the last rake nobody moves a leaf across the cut. So both sides can be raked in any order you like, each one as cheaply as possible, and their efforts add up. Piles outside the part are not touched at all. As every cut is tried, the best one is among them.',
      use: 'For some hundred piles. The table can also be used if a rake costs something else, for example the square of the weight.',
      views: { row: ROW, best: { type: 'grid', label: 'least effort: first pile (row), last (column)' } },
      *steps({ piles }) {
        const n = piles.length, best = piles.map(() => Array(n).fill('')), cut = piles.map(() => Array(n).fill(-1)), names = [...NAMES.slice(0, n)], all = piles.map((kilos, k) => ({ name: NAMES[k], kilos }))
        const draw = (at, say, tone = {}, rowTone = {}, row = all) => ({ at, say, vars: {}, row: { cells: cellsOf(row), tone: rowTone }, best: { rows: best.map((r) => [...r]), top: names, left: names, tone } })
        for (const i of upTo(n)) best[i][i] = 0
        yield draw('begin', 'An entry says: the least effort to make one pile of all piles from the one of this row to the one of this column. A single pile needs 0.', { good: names.map((_, i) => [i, i]) })
        if (n > 1) {
          for (const i of upTo(n - 1)) { best[i][i + 1] = piles[i] + piles[i + 1]; cut[i][i + 1] = i }
          yield draw(['cut', 'rake'], `Two neighbours need one rake, and it costs what both weigh: ${spoken(upTo(n - 1).map((i) => `${part(i, i + 1)} ${best[i][i + 1]}`))}.`, { good: upTo(n - 1).map((i) => [i, i + 1]) })
        }
        for (let long = 3; long <= n; long++) for (const i of upTo(n - long + 1)) {
          const j = i + long - 1, cuts = upTo(long - 1).map((k) => i + k), sums = cuts.map((k) => best[i][k] + best[k + 1][j]), least = Math.min(...sums), k = cuts[sums.indexOf(least)], kilos = total(piles.slice(i, j + 1))
          best[i][j] = least + kilos; cut[i][j] = k
          const told = cuts.map((c, x) => (long < 5 ? `${part(i, c)} and ${part(c + 1, j)} ${best[i][c]} + ${best[c + 1][j]}` : `${sums[x]}`))
          yield draw(['cut', 'rake'], `${part(i, j)}: ${long < 5 ? `${told.join(', ')}. The least is ${least}` : `the ${long - 1} cuts give ${spoken(told)}. The least is ${least}, ${part(i, k)} and ${part(k + 1, j)}`}. The last rake costs ${kilos}: ${least} + ${kilos} = ${least + kilos}.`, { good: [[i, j]], pair: [[i, k], [k + 1, j]], kept: cuts.filter((c) => c !== k).flatMap((c) => [[i, c], [c + 1, j]]) }, { now: upTo(k - i + 1).map((x) => i + x), pair: upTo(j - k).map((x) => k + 1 + x) })
        }
        if (n > 2) {
          const used = [], costs = []
          const open = (i, j) => { if (i === j) return; used.push([i, j]); open(i, cut[i][j]); open(cut[i][j] + 1, j); costs.push(`${part(i, j)} ${total(piles.slice(i, j + 1))}`) }
          open(0, n - 1)
          const k = cut[0][n - 1]
          yield draw('end', `Read the order backwards: the last rake joins ${part(0, k)} and ${part(k + 1, n - 1)}, then look up both sides in the same way. The rakes are ${costs.join(', ')}.`, { good: used }, { now: [0], pair: [1] }, [{ name: part(0, k), kilos: total(piles.slice(0, k + 1)) }, { name: part(k + 1, n - 1), kilos: total(piles.slice(k + 1)) }])
        }
        yield draw('end', `The entry for the whole row is the answer: ${best[0][n - 1]}.`, { good: [[0, n - 1]] }, { good: upTo(n) })
        return best[0][n - 1]
      },
      code: {
        python: `
def least_effort(piles):
    n = len(piles)
    sums = [0]
    for kilos in piles:
        sums.append(sums[-1] + kilos)
    best = [[0] * n for _ in range(n)]                   #@ begin
    for long in range(2, n + 1):
        for i in range(n - long + 1):
            j = i + long - 1
            least = min(best[i][k] + best[k + 1][j] for k in range(i, j))   #@ cut
            best[i][j] = least + sums[j + 1] - sums[i]   #@ rake
    return best[0][n - 1]                                #@ end
`,
        js: `
function leastEffort(piles) {
  const n = piles.length, sums = [0];
  for (const kilos of piles) sums.push(sums.at(-1) + kilos);
  const best = piles.map(() => new Array(n).fill(0));    //@ begin
  for (let long = 2; long <= n; long++) {
    for (let i = 0; i + long <= n; i++) {
      const j = i + long - 1;
      let least = Infinity;
      for (let k = i; k < j; k++) {
        least = Math.min(least, best[i][k] + best[k + 1][j]);   //@ cut
      }
      best[i][j] = least + sums[j + 1] - sums[i];        //@ rake
    }
  }
  return best[0][n - 1];                                 //@ end
}
`,
        java: `
class Solution {
  static int leastEffort(int[] piles) {
    int n = piles.length;
    int[] sums = new int[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + piles[i];
    int[][] best = new int[n][n];                        //@ begin
    for (int length = 2; length <= n; length++) {
      for (int i = 0; i + length <= n; i++) {
        int j = i + length - 1, least = Integer.MAX_VALUE;
        for (int k = i; k < j; k++) {
          least = Math.min(least, best[i][k] + best[k + 1][j]);   //@ cut
        }
        best[i][j] = least + sums[j + 1] - sums[i];      //@ rake
      }
    }
    return best[0][n - 1];                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int leastEffort(const vector<int>& piles) {
  int n = piles.size();
  vector<int> sums(n + 1, 0);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + piles[i];
  vector<vector<int>> best(n, vector<int>(n, 0));        //@ begin
  for (int length = 2; length <= n; length++) {
    for (int i = 0; i + length <= n; i++) {
      int j = i + length - 1, least = INT_MAX;
      for (int k = i; k < j; k++) {
        least = min(least, best[i][k] + best[k + 1][j]);   //@ cut
      }
      best[i][j] = least + sums[j + 1] - sums[i];        //@ rake
    }
  }
  return best[0][n - 1];                                 //@ end
}
`,
      },
    },
    {
      id: 'the-cut-moves-only-forwards',
      name: 'The best cut moves only forwards',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'n is the number of piles. For all parts of one length together the cuts only walk once along the row, at most 2 · n steps. There are n lengths. For 1,000 piles that is about a million cuts instead of 167 million.',
      idea: [
        'Fill the same table, and note for each part the last pile on the left side of its best cut.',
        'Before you try the cuts for the piles from i to j, look at two parts that are one pile shorter: the one without j and the one without i. The best cut lies between their cuts, so only this stretch has to be tried.',
      ],
      right: [
        'Suppose one more pile comes in on the right. Then the right side gets dearer for every cut. It can be proved that a longer right side gets dearer by at least as much as a shorter one, since the new weight has to be carried along at least as often. So a cut further left loses at least as much as one further right, and the best cut never has to move back to the left.',
        'The same is true the other way round for a new pile on the left. Together the two parts that are one pile shorter shut in the cut from both sides.',
      ],
      use: 'For thousands of piles. It needs costs that grow like weights do. If a rake could cost anything at all, the cut might jump, and every one has to be tried.',
      views: { row: ROW, best: { type: 'grid', label: 'least effort: first pile (row), last (column)' }, cuts: { type: 'grid', label: 'best cut: behind which pile' } },
      *steps({ piles }) {
        const n = piles.length, best = piles.map(() => Array(n).fill('')), cut = piles.map(() => Array(n).fill('')), names = [...NAMES.slice(0, n)], all = piles.map((kilos, k) => ({ name: NAMES[k], kilos }))
        const draw = (at, say, tone = {}, cutTone = {}, rowTone = {}, vars = {}) => ({ at, say, vars, row: { cells: cellsOf(all), tone: rowTone }, best: { rows: best.map((r) => [...r]), top: names, left: names, tone }, cuts: { rows: cut.map((r) => r.map((k) => (k === '' ? '' : NAMES[k]))), top: names, left: names, tone: cutTone } })
        for (const i of upTo(n)) { best[i][i] = 0; cut[i][i] = i }
        yield draw('begin', 'The upper table is the same as before. The lower one notes behind which pile the best cut is. A single pile has none, its own letter only says where to begin.', { good: names.map((_, i) => [i, i]) }, { good: names.map((_, i) => [i, i]) })
        if (n > 1) {
          for (const i of upTo(n - 1)) { best[i][i + 1] = piles[i] + piles[i + 1]; cut[i][i + 1] = i }
          yield draw(['between', 'keep'], `For two piles there is only one place for the cut, behind the first. ${n > 2 ? `So ${part(0, 1)} is cut behind A and ${part(1, 2)} behind B.` : `${piles[0]} + ${piles[1]} = ${best[0][1]}.`}`, { good: upTo(n - 1).map((i) => [i, i + 1]) }, { good: upTo(n - 1).map((i) => [i, i + 1]) })
        }
        let tried = 0, every = 0
        for (let long = 3; long <= n; long++) for (const i of upTo(n - long + 1)) {
          const j = i + long - 1, from = cut[i][j - 1], to = Math.min(cut[i + 1][j], j - 1), cuts = upTo(to - from + 1).map((k) => from + k), sums = cuts.map((k) => best[i][k] + best[k + 1][j]), least = Math.min(...sums), k = cuts[sums.indexOf(least)], kilos = total(piles.slice(i, j + 1)), left = long - 1 - cuts.length
          best[i][j] = least + kilos; cut[i][j] = k; tried += cuts.length; every += long - 1
          const places = spoken(cuts.map((c) => NAMES[c])), adds = cuts.map((c, x) => (cuts.length < 4 ? `${best[i][c]} + ${best[c + 1][j]}` : `${sums[x]}`))
          yield draw(['between', 'keep'], `${part(i, j)}: ${part(i, j - 1)} is cut behind ${NAMES[from]}, ${part(i + 1, j)} behind ${NAMES[cut[i + 1][j]]}. ${left ? `So try only ${places}` : `So try ${places}`}: ${adds.join(', ')}. ${cuts.length > 1 ? `Best is ${NAMES[k]}, ` : ''}${least} + ${kilos} = ${least + kilos}.`, { good: [[i, j]], pair: [[i, k], [k + 1, j]] }, { good: [[i, j]], pair: [[i, j - 1], [i + 1, j]] }, { now: cuts, gone: upTo(long - 1).map((x) => i + x).filter((c) => !cuts.includes(c)) }, { tried })
        }
        yield draw('end', `The answer is ${best[0][n - 1]}.${n > 3 ? ` For the parts with three or more piles ${tried} cuts were tried${tried < every ? ` instead of ${every}. The longer the row, the more is saved` : ', this time all there are'}.` : ''}`, { good: [[0, n - 1]] }, {}, { good: upTo(n) }, { tried })
        return best[0][n - 1]
      },
      code: {
        python: `
def least_effort(piles):
    n = len(piles)
    sums = [0]
    for kilos in piles:
        sums.append(sums[-1] + kilos)
    best = [[0] * n for _ in range(n)]
    cut = [[i] * n for i in range(n)]                    #@ begin
    for long in range(2, n + 1):
        for i in range(n - long + 1):
            j = i + long - 1
            row, least = best[i], float("inf")
            for k in range(cut[i][j - 1], min(cut[i + 1][j], j - 1) + 1):   #@ between
                effort = row[k] + best[k + 1][j]
                if effort < least:
                    least, cut[i][j] = effort, k         #@ keep
            row[j] = least + sums[j + 1] - sums[i]
    return best[0][n - 1]                                #@ end
`,
        js: `
function leastEffort(piles) {
  const n = piles.length, sums = [0];
  for (const kilos of piles) sums.push(sums.at(-1) + kilos);
  const best = piles.map(() => new Array(n).fill(0));
  const cut = piles.map((_, i) => new Array(n).fill(i));   //@ begin
  for (let long = 2; long <= n; long++) {
    for (let i = 0; i + long <= n; i++) {
      const j = i + long - 1, last = Math.min(cut[i + 1][j], j - 1);
      let least = Infinity;
      for (let k = cut[i][j - 1]; k <= last; k++) {      //@ between
        const effort = best[i][k] + best[k + 1][j];
        if (effort >= least) continue;
        least = effort;                                  //@ keep
        cut[i][j] = k;
      }
      best[i][j] = least + sums[j + 1] - sums[i];
    }
  }
  return best[0][n - 1];                                 //@ end
}
`,
        java: `
class Solution {
  static int leastEffort(int[] piles) {
    int n = piles.length;
    int[] sums = new int[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + piles[i];
    int[][] best = new int[n][n], cut = new int[n][n];
    for (int i = 0; i < n; i++) cut[i][i] = i;           //@ begin
    for (int length = 2; length <= n; length++) {
      for (int i = 0; i + length <= n; i++) {
        int j = i + length - 1, last = Math.min(cut[i + 1][j], j - 1);
        int least = Integer.MAX_VALUE;
        for (int k = cut[i][j - 1]; k <= last; k++) {    //@ between
          int effort = best[i][k] + best[k + 1][j];
          if (effort >= least) continue;
          least = effort;                                //@ keep
          cut[i][j] = k;
        }
        best[i][j] = least + sums[j + 1] - sums[i];
      }
    }
    return best[0][n - 1];                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int leastEffort(const vector<int>& piles) {
  int n = piles.size();
  vector<int> sums(n + 1, 0);
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + piles[i];
  vector<vector<int>> best(n, vector<int>(n, 0)), cut = best;
  for (int i = 0; i < n; i++) cut[i][i] = i;             //@ begin
  for (int length = 2; length <= n; length++) {
    for (int i = 0; i + length <= n; i++) {
      int j = i + length - 1, last = min(cut[i + 1][j], j - 1);
      int least = INT_MAX;
      for (int k = cut[i][j - 1]; k <= last; k++) {      //@ between
        int effort = best[i][k] + best[k + 1][j];
        if (effort >= least) continue;
        least = effort;                                  //@ keep
        cut[i][j] = k;
      }
      best[i][j] = least + sums[j + 1] - sums[i];
    }
  }
  return best[0][n - 1];                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always rakes the two lightest neighbours together',
      js: `
function leastEffort(piles) {
  const row = [...piles];
  let sum = 0;
  while (row.length > 1) {
    let at = 0;
    for (let k = 1; k + 1 < row.length; k++) {
      if (row[k] + row[k + 1] < row[at] + row[at + 1]) at = k;
    }
    const both = row[at] + row[at + 1];
    row.splice(at, 2, both);
    sum += both;
  }
  return sum;
}
`,
    },
    {
      name: 'Rakes from left to right',
      js: `
function leastEffort(piles) {
  let pile = piles[0], sum = 0;
  for (const kilos of piles.slice(1)) {
    pile += kilos;
    sum += pile;
  }
  return sum;
}
`,
    },
    {
      name: 'Takes the two lightest piles, wherever they lie',
      js: `
function leastEffort(piles) {
  const left = [...piles].sort((a, b) => a - b);
  let sum = 0;
  while (left.length > 1) {
    const both = left.shift() + left.shift();
    sum += both;
    let at = left.findIndex((kilos) => kilos >= both);
    if (at < 0) at = left.length;
    left.splice(at, 0, both);
  }
  return sum;
}
`,
    },
    {
      name: 'Cuts where both sides weigh almost the same',
      js: `
function leastEffort(piles) {
  if (piles.length < 2) return 0;
  const all = piles.reduce((a, b) => a + b, 0);
  let left = 0, at = 1, gap = Infinity;
  for (let k = 1; k < piles.length; k++) {
    left += piles[k - 1];
    if (Math.abs(all - 2 * left) < gap) {
      gap = Math.abs(all - 2 * left);
      at = k;
    }
  }
  return all + leastEffort(piles.slice(0, at)) + leastEffort(piles.slice(at));
}
`,
    },
  ],
  mistakes: [
    { title: 'Always the two lightest neighbours', text: 'The cheapest rake now can leave a pile alone between two heavier ones. It then has to be joined to one of them for more than was saved.', wrong: 'Always rakes the two lightest neighbours together', shows: { piles: [5, 3, 4, 6] } },
    { title: 'Forgetting that piles have places', text: 'If any two piles could be joined, the two lightest would always be the right choice. Here they may lie far apart, and then nobody may rake them together.', wrong: 'Takes the two lightest piles, wherever they lie', shows: { piles: [1, 5, 1] } },
    { title: 'Cutting in the middle of the weight', text: 'Two sides of equal weight sound fair, but the last rake costs the same for every cut. What counts is how much effort is needed inside the two sides.', wrong: 'Cuts where both sides weigh almost the same', shows: { piles: [3, 1, 1, 4] } },
    { title: 'Adding up each part anew', text: 'The weight of a part is needed for every entry. If you add it up pile by pile each time, the fast way takes as long as the slow one. Two sums from the left and one subtraction are enough.' },
  ],
  questions: [
    { q: 'What has sawing a beam to do with this?', a: 'It is the same thing backwards. If each cut costs as much as the piece is long, then cutting a beam at given marks is raking in reverse: the last rake is the first cut. The pieces between the marks are the piles.' },
    { q: 'Why does the last rake always cost the same?', a: 'It moves all leaves, whatever happened before. So the choice of the cut does not change its price. The choice only decides which piles are moved more often before that.' },
    { q: 'How often is a single pile moved?', a: 'Once for each part in which it is contained on the way to the whole row. The effort is the sum over all piles of weight times number of moves. So heavy piles should be moved seldom and light ones may be moved often.' },
    { q: 'Is there a way that does without the big table?', a: 'Yes, Garsia and Wachs found one for this question. It joins piles according to a clever rule and needs about n · log n steps. The proof is hard, though, and the rule works only for sums of weights.' },
  ],
  related: ['cheapest-order-to-multiply-tables', 'cheapest-way-through-a-grid', 'split-into-two-equal-sums'],
}
