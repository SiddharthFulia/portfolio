const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
// In a row that only falls or only rises the order is no hindrance: then the answer is the one for any two piles, and two queues find it
function anyTwoInOrder(piles) {
  const a = [...piles].sort((x, y) => x - y), b = []
  let i = 0, j = 0, fuel = 0
  const least = () => (i < a.length && (j >= b.length || a[i] <= b[j]) ? a[i++] : b[j++])
  for (let k = 1; k < a.length; k++) { const x = least() + least(); b.push(x); fuel += x }
  return fuel
}
const ROW = { type: 'row', label: 'row of piles' }
const MOVED = { type: 'grid', label: 'how often each pile has been moved' }
const movedGrid = (piles, times, tone = {}) => ({ rows: [piles, times], left: ['weight', 'times'], tone })

export default {
  rank: 22007,
  title: 'Join thousands of neighbouring piles',
  known: ['Garsia-Wachs algorithm', 'Optimal alphabetic tree'],
  also: ['stone merging for large n', 'optimal binary tree for leaves in a fixed order', 'Hu-Tucker', 'adjacent merge cost in n log n'],
  level: 'very hard',
  sections: ['binary-trees', 'linked-lists'],
  parts: { greedy: 'best-first', 'binary-trees': 'shapes-of-trees', 'linked-lists': 'neighbours-that-change' },
  tags: ['greedy', 'heap', 'tree', 'dynamic programming'],
  topics: ['heaps'],
  about: 'Only neighbours may be joined, and each time that costs what both weigh. With a hundred thousand piles no table helps, but a strange rule does.',

  task: [
    'After a night of snow, piles of it lie in a row along a runway. `piles` has the weight of each one in tons, in the order of the row.',
    'A loader pushes two neighbouring piles together into one. That takes as many litres of fuel as both weigh together, and the new pile stands in the place of the two. Piles that are not neighbours cannot be joined.',
    'It goes on until only one pile is left. Return the smallest amount of fuel that is enough for that.',
  ],
  call: {
    name: 'leastFuel',
    takes: { piles: { type: 'int[]', label: 'Tons in each pile', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { piles: [9, 5, 8, 10, 3, 7, 11] }, out: 148, why: 'On the left 9 + 5 = 14, 8 + 10 = 18 and 14 + 18 = 32. On the right 3 + 7 = 10 and 10 + 11 = 21. At last 32 + 21 = 53. Together 14 + 18 + 32 + 10 + 21 + 53.' },
    { in: { piles: [4, 6, 1] }, out: 18, why: '6 + 1 = 7, then 4 + 7 = 11. The two lightest piles, 4 and 1, are no neighbours.' },
    { in: { piles: [8] }, out: 0, why: 'There is nothing to join.' },
  ],
  limits: [
    { is: '1 to 100,000 piles', so: 'A table with a cell for each stretch of the row would have 5 billion cells.' },
    { is: '1 to 1,000,000 tons in each pile', so: 'All together weigh up to 10 to the power of 11, and each is moved about 17 times. Add in 64 bits.' },
  ],
  hints: [
    'How much fuel a plan takes depends only on how often each pile is moved: weight times number of moves, added up. So which piles should be moved often?',
    'Look at three piles in a row, a, b and c, where a is not heavier than c. With whom should b be joined first?',
    'Once two piles are joined, only the number of moves counts and no longer the place. What changes if the new pile is carried over lighter ones, to the left?',
  ],
  asks: {
    views: { row: ROW, fuel: { type: 'row', label: 'litres so far' } },
    *steps({ piles }) {
      yield { say: 'Seven piles in a row. Two neighbours can be joined, and that takes as many litres as both weigh.', row: { cells: piles }, fuel: { cells: [] } }
      yield { say: '5 and 3 cannot be joined now. They are light, but they are no neighbours.', row: { cells: piles, tone: { bad: [1, 4] } } }
      yield { say: '3 + 7 = 10 litres, and 5 + 8 = 13 litres. These are the two cheapest pushes, and five piles are left.', row: { cells: [9, 13, 10, 10, 11], tone: { now: [1, 3] } }, fuel: { cells: [10, 13], tone: { now: [0, 1] } } }
      yield { say: 'On like this, always the cheapest push: 10 + 10 = 20, 9 + 13 = 22, 20 + 11 = 31, and 53 at last. In all 149 litres.', row: { cells: [22, 31], tone: { bad: [0, 1] } }, fuel: { cells: [10, 13, 20, 22, 31, 53], tone: { bad: [1, 2, 3, 4] } } }
      yield { say: 'Better: 14 and 18 make the left pile of 32, 10 and 21 the right one. That is 148 litres, and no way needs less.', row: { cells: [32, 21], tone: { good: [0, 1] } }, fuel: { cells: [10, 14, 18, 32, 21, 53], tone: { good: [1, 2, 3, 4] } } }
    },
  },
  hidden: [
    { name: 'The lightest two are far apart', in: { piles: [2, 9, 1, 7] }, breaks: 'Joining the two lightest piles wherever they stand. 2 and 1 have a pile of 9 tons between them.', catches: ['Joins the two lightest piles anywhere'] },
    { name: 'A cheap start that costs later', in: { piles: [6, 6, 5, 6] }, breaks: 'Joining the two neighbours that weigh the least. 6 + 5 in the middle leaves two lonely piles, and each of them is joined with a heavy one.', catches: ['Always the two lightest neighbours'] },
    { name: 'Not in the middle', in: { piles: [7, 3, 3, 5] }, breaks: 'Cutting the row where both sides weigh nearly the same. 10 and 8 look fair, but 7 alone against 11 takes less fuel.', catches: ['Cuts where both sides weigh about the same'] },
    { name: 'It has to hop further', in: { piles: [4, 6, 3, 4] }, breaks: 'Carrying the new pile over one neighbour only. 3 + 4 = 7 has to pass the 6 and the 4 as well.', catches: ['Carries the new pile one place only'] },
    { name: 'Carried, and something changes there', in: { piles: [4, 7, 3, 4] }, breaks: 'Carrying the pile and going on at the end of the row. Where it lands, 4 and 7 stand before it, and now these two are due.', catches: ['Leaves the new pile where it is', 'Does not look at the place where it lands'] },
    { name: 'All of the same weight', in: { piles: [5, 5, 5, 5, 5, 5, 5] }, breaks: 'A comparison that never ends with equal weights, or an uneven tree. Three of the seven are moved one time less than the others at most.' },
    { name: 'From light to heavy', in: { piles: [1, 2, 4, 9, 11, 30] }, breaks: 'A table that begins at the wrong end. Here the piles are joined one after the other, and the first is moved five times.' },
    { name: 'A light one between heavy ones', in: { piles: [1000000, 1, 1000000, 1, 1000000, 1, 1000000] }, breaks: 'A rule that only compares neighbours. Each light pile has two heavy ones beside it, and all heavy ones weigh the same.' },
    { name: 'A hundred piles', size: 100, make: (r, n) => ({ piles: r.ints(n, 1, 60) }), breaks: 'Whatever is right only for short rows. The table, the row and the heap have to agree here.', catches: ['Always the two lightest neighbours', 'Joins the two lightest piles anywhere', 'Leaves the new pile where it is', 'Carries the new pile one place only'] },
    { name: 'Largest size, a few heavy ones between', size: 100000, make: (r, n) => ({ piles: range(0, n).map(() => (r.chance(0.02) ? r.int(500000, 1000000) : r.int(1, 2000))) }), breaks: 'A table with a cell for every stretch of the row. It would need 5 billion cells.', catches: ['every-stretch'] },
    { name: 'Largest size, slowly falling', size: 100000, make: (r, n) => ({ piles: range(0, n).map((i) => 1000000 - Math.floor((i * 499999) / n)) }), want: ({ piles }) => anyTwoInOrder(piles), breaks: 'Carrying each new pile step by step. All weigh between 500,000 and a million, so each new one passes the whole row.', catches: ['every-stretch', 'join-and-carry'] },
    { name: 'Largest size, all equal and heavy', size: 100000, make: (r, n) => ({ piles: Array(n).fill(1000000) }), want: ({ piles }) => { const n = piles.length, k = Math.floor(Math.log2(n)); return 1000000 * (n * k + 2 * (n - 2 ** k)) }, breaks: 'Sums in 32 bits. The fuel is more than 1,600 billion litres.', catches: ['every-stretch'] },
    { name: 'Largest size, slowly rising', size: 100000, make: (r, n) => ({ piles: range(0, n).map((i) => 1 + Math.floor((i * 999999) / n)) }), want: ({ piles }) => anyTwoInOrder(piles), breaks: 'Waiting for the end of the row before anything is joined, or a search that begins at the left each time.', catches: ['every-stretch'], near: ['join-and-carry'] },
  ],
  random(r, n = r.int(1, 8)) { return { piles: r.ints(n, 1, n > 8 ? 1000000 : r.pick([9, 30])) } },
  worst: (n) => ({ piles: range(0, n).map((i) => 1000000 - Math.floor((i * 499999) / n)) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'The cheapest way for every stretch',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are about n²/2 stretches, and each tries all its cuts. For 100 piles that is less than 200,000 steps, for 1,000 already 170 million.',
      idea: [
        'The last push joins two piles, and each of them was a stretch of the row before. So try every cut: the best way for the left part, the best way for the right part, and then the weight of both.',
        'The same stretches come up again and again. So work them out once, the short ones first, and keep them in a table.',
      ],
      right: 'Every plan has a last push, and it cuts the row in two. What happens on one side does not change anything on the other, so each side must be done in its best way. All cuts are tried, so the best one is among them.',
      use: 'For a few hundred piles, and for costs of another kind, which are not the weight.',
      views: { row: ROW, table: { type: 'grid', look: 'table', label: 'litres, from the row to the column' } },
      *steps({ piles }) {
        const n = piles.length, best = range(0, n).map(() => Array(n).fill('')), at = [0]
        for (const p of piles) at.push(at.at(-1) + p)
        const draw = (tone = {}) => ({ rows: best.map((r) => [...r]), top: piles, left: piles.map(String), tone })
        for (let i = 0; i < n; i++) best[i][i] = 0
        yield { at: 'begin', say: 'A single pile needs no push, so the diagonal is 0.', vars: {}, row: { cells: piles }, table: draw({ now: range(0, n).map((i) => [i, i]) }) }
        for (let size = 2; size <= n; size++) {
          let show
          for (let first = 0; first + size <= n; first++) {
            const last = first + size - 1, all = at[last + 1] - at[first]
            let least = Infinity, cut = first
            for (let k = first; k < last; k++) if (best[first][k] + best[k + 1][last] < least) { least = best[first][k] + best[k + 1][last]; cut = k }
            best[first][last] = least + all
            if (first === 0) show = { first, last, cut, all, least }
          }
          const { first, last, cut, all, least } = show, part = (a, b) => `${piles.slice(a, b + 1).join(', ')}`
          yield { at: ['stretch', 'cut'], say: size === 2 ? `Two piles: ${n === 2 ? 'there is' : 'for the first ones there is'} only one cut, ${piles[0]} + ${piles[1]} = ${all}.` : `Stretches of ${size}. The first one is cut best between ${part(first, cut)} and ${part(cut + 1, last)}: ${best[first][cut]} + ${best[cut + 1][last]} + ${all} = ${least + all}.`, vars: { size }, row: { cells: piles, tone: { now: range(first, cut + 1), pair: range(cut + 1, last + 1) } }, table: draw({ now: [[first, last]], pair: [[first, cut], [cut + 1, last]] }) }
        }
        yield { at: 'end', say: `The cell for the whole row says ${best[0][n - 1]}.`, vars: {}, row: { cells: piles }, table: draw({ good: [[0, n - 1]] }) }
        return best[0][n - 1]
      },
      code: {
        python: `
def least_fuel(piles):
    n = len(piles)
    before = [0]                                       #@ begin
    for pile in piles:                                 #@ begin
        before.append(before[-1] + pile)               #@ begin
    best = [[0] * n for _ in range(n)]                 #@ begin
    for size in range(2, n + 1):                       #@ stretch
        for first in range(n - size + 1):              #@ stretch
            last = first + size - 1                    #@ stretch
            least = min(best[first][k] + best[k + 1][last] for k in range(first, last))   #@ cut
            best[first][last] = least + before[last + 1] - before[first]   #@ cut
    return best[0][n - 1]                              #@ end
`,
        js: `
function leastFuel(piles) {
  const n = piles.length, before = [0];                //@ begin
  for (const pile of piles) before.push(before[before.length - 1] + pile);   //@ begin
  const best = piles.map(() => Array(n).fill(0));      //@ begin
  for (let size = 2; size <= n; size++) {              //@ stretch
    for (let first = 0; first + size <= n; first++) {  //@ stretch
      const last = first + size - 1;                   //@ stretch
      let least = Infinity;
      for (let k = first; k < last; k++) {             //@ cut
        const both = best[first][k] + best[k + 1][last];   //@ cut
        if (both < least) least = both;
      }
      best[first][last] = least + before[last + 1] - before[first];   //@ cut
    }
  }
  return best[0][n - 1];                               //@ end
}
`,
        java: `
class Solution {
  static long leastFuel(int[] piles) {
    int n = piles.length;
    long[] before = new long[n + 1];                   //@ begin
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + piles[i];   //@ begin
    long[][] best = new long[n][n];                    //@ begin
    for (int size = 2; size <= n; size++) {            //@ stretch
      for (int first = 0; first + size <= n; first++) {   //@ stretch
        int last = first + size - 1;                   //@ stretch
        long least = Long.MAX_VALUE;
        for (int k = first; k < last; k++) {           //@ cut
          least = Math.min(least, best[first][k] + best[k + 1][last]);   //@ cut
        }
        best[first][last] = least + before[last + 1] - before[first];   //@ cut
      }
    }
    return best[0][n - 1];                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long leastFuel(const vector<int>& piles) {
  const int n = piles.size();
  vector<long long> before(n + 1, 0);                  //@ begin
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + piles[i];   //@ begin
  vector<vector<long long>> best(n, vector<long long>(n, 0));   //@ begin
  for (int size = 2; size <= n; size++) {              //@ stretch
    for (int first = 0; first + size <= n; first++) {  //@ stretch
      int last = first + size - 1;                     //@ stretch
      long long least = LLONG_MAX;
      for (int k = first; k < last; k++) {             //@ cut
        least = min(least, best[first][k] + best[k + 1][last]);   //@ cut
      }
      best[first][last] = least + before[last + 1] - before[first];   //@ cut
    }
  }
  return best[0][n - 1];                               //@ end
}
`,
      },
    },
    {
      id: 'join-and-carry',
      name: 'Join, and carry the new pile to the left',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n − 1 new piles can be carried over the whole row. Even in a row by chance it is nearly a tenth of it. So ten times as many piles take a hundred times as long.',
      idea: [
        'Go through the row from the left until a pile is not heavier than the second one behind it: a, b, c with a at most c. Join a and b. All piles before them fall in steps of two, so there is nothing to do there.',
        'Now the strange part: carry the new pile to the left, over all piles that are lighter than it, until a pile stands before it that is at least as heavy. Then look again from two places before it.',
        'The row is no longer in its old order, so this is not a plan for the loader. But the sum of all joined piles is exactly the fuel of the best plan.',
      ],
      right: [
        'Count for each pile how often it is moved. Say b is joined with the side of c before a comes. Take b out there and join it with a: a is moved once more, but c and all with it once less. Since a is at most c, that costs nothing. On the other side it is the same, because the pile before a is heavier than b. So a and b are moved equally often in some best plan, and count as one pile.',
        'Lighter piles are moved at least as often as the new one, so its place among them makes no difference to these numbers. That a real plan in the old order exists for them is the long part of the proof, by Garsia and Wachs, 1977.',
      ],
      use: 'For up to ten thousand piles, or when a few very heavy piles stop the carrying soon. It is short, needs no table, and is quickly written down.',
      views: { row: ROW, moved: MOVED },
      *steps({ piles }) {
        const row = [], times = Array(piles.length).fill(0)
        let fuel = 0
        const draw = (tone = {}) => ({ cells: row.map((p) => (p.w === Infinity ? 'end' : p.w)), tone })
        yield { at: 'begin', say: 'The row is empty, and the piles come in from the left to the right. Below is counted how often each one is moved.', vars: { fuel }, row: { cells: [] }, moved: movedGrid(piles, [...times]) }
        for (const [i, w] of [...piles, Infinity].entries()) {
          let k = Math.max(row.length - 2, 0), first = true
          row.push({ w, of: w === Infinity ? [] : [i] })
          const name = w === Infinity ? 'The end counts as endlessly heavy' : `${w} comes in`
          while (k + 2 < row.length) {
            if (row[k].w > row[k + 2].w) { k++; continue }
            const [a, b] = [row[k], row[k + 1]], c = row[k + 2].w, joined = { w: a.w + b.w, of: [...a.of, ...b.of] }
            row.splice(k, 2)
            const old = k
            while (k > 0 && row[k - 1].w < joined.w) k--
            row.splice(k, 0, joined)
            fuel += joined.w
            joined.of.forEach((j) => { times[j]++ })
            yield { at: ['join', ...(old > k ? ['carry'] : []), 'back'], say: `${first ? `${name}. ` : ''}${a.w} ${c === Infinity ? 'is less' : `is not heavier than ${c}`}, so ${a.w} + ${b.w} = ${joined.w}. ${old > k ? `It is carried over ${old - k === 1 ? row[k + 1].w : `${old - k} piles`}${k ? ` up to the ${row[k - 1].w}` : ' to the front'}.` : 'It stays there.'}`, vars: { fuel }, row: draw({ now: [k] }), moved: movedGrid(piles, [...times], { now: joined.of.map((j) => [1, j]) }) }
            first = false
            k = Math.max(0, k - 2)
          }
          if (first && w !== Infinity) yield { at: 'come', say: `${name}. ${row.length < 3 ? 'There are no three piles yet, so nothing happens' : `The second pile before it, ${row.at(-3).w}, is heavier. Nothing happens`}.`, vars: { fuel }, row: draw({ now: [row.length - 1] }), moved: movedGrid(piles, [...times]) }
        }
        yield { at: 'end', say: piles.length < 2 ? 'One pile, and nothing was moved.' : `One pile is left. Weight times number of moves makes ${fuel} as well: ${piles.map((p, i) => `${p} · ${times[i]}`).join(' + ')}.`, vars: { fuel }, row: { cells: [sum(piles)], tone: { good: [0] } }, moved: movedGrid(piles, [...times], { good: piles.map((_, i) => [1, i]) }) }
        return fuel
      },
      code: {
        python: `
def least_fuel(piles):
    row, fuel = [], 0                                  #@ begin
    for pile in piles + [float("inf")]:
        k = max(len(row) - 2, 0)                       #@ come
        row.append(pile)                               #@ come
        while k + 2 < len(row):
            if row[k] > row[k + 2]:
                k += 1
                continue
            joined = row[k] + row[k + 1]               #@ join
            fuel += joined                             #@ join
            del row[k:k + 2]                           #@ join
            while k > 0 and row[k - 1] < joined:
                k -= 1                                 #@ carry
            row.insert(k, joined)                      #@ join
            k = max(k - 2, 0)                          #@ back
    return fuel                                        #@ end
`,
        js: `
function leastFuel(piles) {
  const row = [];                                      //@ begin
  let fuel = 0;                                        //@ begin
  for (let i = 0; i <= piles.length; i++) {
    let k = Math.max(row.length - 2, 0);               //@ come
    row.push(i < piles.length ? piles[i] : Infinity);  //@ come
    while (k + 2 < row.length) {
      if (row[k] > row[k + 2]) {
        k++;
        continue;
      }
      const joined = row[k] + row[k + 1];              //@ join
      fuel += joined;                                  //@ join
      row.splice(k, 2);                                //@ join
      while (k > 0 && row[k - 1] < joined) {
        k--;                                           //@ carry
      }
      row.splice(k, 0, joined);                        //@ join
      k = Math.max(k - 2, 0);                          //@ back
    }
  }
  return fuel;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long leastFuel(int[] piles) {
    long[] row = new long[piles.length + 1];           //@ begin
    long fuel = 0;                                     //@ begin
    int size = 0;                                      //@ begin
    for (int i = 0; i <= piles.length; i++) {
      int k = Math.max(size - 2, 0);                   //@ come
      row[size++] = i < piles.length ? piles[i] : Long.MAX_VALUE;   //@ come
      while (k + 2 < size) {
        if (row[k] > row[k + 2]) {
          k++;
          continue;
        }
        long joined = row[k] + row[k + 1];             //@ join
        fuel += joined;                                //@ join
        int place = k;
        while (place > 0 && row[place - 1] < joined) {
          place--;                                     //@ carry
        }
        System.arraycopy(row, place, row, place + 1, k - place);   //@ join
        System.arraycopy(row, k + 2, row, k + 1, size - k - 2);   //@ join
        row[place] = joined;                           //@ join
        size--;
        k = Math.max(place - 2, 0);                    //@ back
      }
    }
    return fuel;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long leastFuel(const vector<int>& piles) {
  vector<long long> row;                               //@ begin
  long long fuel = 0;                                  //@ begin
  for (size_t i = 0; i <= piles.size(); i++) {
    int k = max((int)row.size() - 2, 0);               //@ come
    row.push_back(i < piles.size() ? piles[i] : LLONG_MAX);   //@ come
    while (k + 2 < (int)row.size()) {
      if (row[k] > row[k + 2]) {
        k++;
        continue;
      }
      long long joined = row[k] + row[k + 1];          //@ join
      fuel += joined;                                  //@ join
      row.erase(row.begin() + k, row.begin() + k + 2);   //@ join
      while (k > 0 && row[k - 1] < joined) {
        k--;                                           //@ carry
      }
      row.insert(row.begin() + k, joined);             //@ join
      k = max(k - 2, 0);                               //@ back
    }
  }
  return fuel;                                         //@ end
}
`,
      },
    },
    {
      id: 'heap-for-the-row',
      name: 'A heap instead of the row',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each pile goes into the heap and out of it a few times, and there are never more than 2n − 1 piles in all. With 100,000 of them that is some million steps, in any order of the weights.',
      idea: [
        'Look at the row while the piles come in: it falls in steps of two. So each pile that is heavier than its right neighbour is also heavier than all further to the right. And directly before it stands at most **one** pile that is lighter than it.',
        'So write this lighter one down together with the heavy one behind it. Then the pairs stand in the order of their weight, the heaviest on the left. The place of a pile follows from its weight, and nobody has to carry it: a heap finds the place.',
        'Only the last pile of the row stays outside. When a new one comes, only the last three places can have something to join, and a joined pile just goes into the heap.',
      ],
      right: [
        'The joining is the same as before, only the order of the steps differs. A carried pile may land where a lighter one and a heavy one before it are due. That waits until this heavy pile is the last one in the heap, and then it is joined first. Two pairs that are due do not disturb each other, so it does not matter which comes first.',
        'Of equal weights the newest stands furthest to the right, so the heap gives it out first. In this way heap and row always have the same order.',
      ],
      use: 'For rows of any shape and size. The thought behind it helps elsewhere too: if the order follows from the value, a heap can stand for a list into which things are pushed in the middle.',
      views: { row: { type: 'row', label: 'heap, heaviest first, then the last pile' }, next: { type: 'row', label: 'still to come' } },
      *steps({ piles }) {
        const heap = []
        let weight = piles[0], light = 0, fuel = 0, age = 0
        const order = () => heap.sort((a, b) => b.w - a.w || a.age - b.age)
        const add = (w, l = 0) => { heap.push({ w, l, age: age++ }); order() }
        const draw = (marks = []) => {
          const cells = [], pair = [], now = []
          for (const p of [...heap, { w: weight, l: light, last: true }]) { if (p.l) { pair.push(cells.length); cells.push(p.l) } if (marks.includes(p.last ? 'last' : p.age)) now.push(cells.length); cells.push(p.w) }
          return { cells, tone: { now, pair: pair.filter((i) => !now.includes(i)) }, at: { last: cells.length - 1 } }
        }
        const rest = (i) => ({ cells: piles.slice(i) })
        yield { at: 'begin', say: `${weight} is the first pile, and so also the last one. The last one always stays outside the heap.`, vars: { weight, light, fuel }, row: draw(['last']), next: rest(1) }
        for (let i = 1; i <= piles.length; i++) {
          const pile = i < piles.length ? piles[i] : Infinity, who = pile === Infinity ? 'The row ends' : `${pile} comes`
          let first = true
          const lead = () => { const text = first ? `${who}. ` : ''; first = false; return text }
          for (;;) {
            const r = heap.at(-1)
            let text, mark
            if (light) {
              if (light > pile) break
              const a = light, b = weight
              fuel += a + b; add(a + b); const p = heap.pop(); weight = p.w; light = p.l; mark = 'light'
              text = `${a} is not heavier than ${pile === Infinity ? 'anything' : pile}, so ${a} + ${b} = ${a + b}.`
            } else if (!r) break
            else if (r.l && r.l <= weight) {
              heap.pop(); fuel += r.l + r.w; add(r.l + r.w); mark = 'due'
              text = `Before the last pile, ${r.l} is not heavier than ${weight}. So this one is due first: ${r.l} + ${r.w} = ${r.l + r.w}.`
            } else if (r.w <= pile) {
              const b = weight
              heap.pop(); fuel += r.w + b; add(r.w + b); mark = 'join'
              if (r.l) { weight = r.l; light = 0 } else { const p = heap.pop(); weight = p.w; light = p.l }
              text = `${r.w} is not heavier than ${pile === Infinity ? 'anything' : pile}, so ${r.w} + ${b} = ${r.w + b}.`
            } else break
            const last = heap.length === 0
            yield { at: [mark, 'put'], say: `${lead()}${text} ${last ? 'It is the only pile.' : 'Its weight gives it its place.'}`, vars: { weight, light, fuel }, row: draw([last ? 'last' : age - 1]), next: rest(i) }
          }
          if (pile === Infinity) break
          const old = weight, under = pile >= weight && !light
          if (under) light = weight
          else { add(weight, light); light = 0 }
          weight = pile
          yield { at: under ? 'pair' : 'behind', say: `${lead()}${under ? `The last pile, ${old}, is not heavier. So ${old} is written down as the light one before ${pile}.` : `${old} goes into the heap, and ${pile} is the last pile now.`}`, vars: { weight, light, fuel }, row: draw(['last']), next: rest(i + 1) }
        }
        yield { at: 'end', say: `One pile of ${weight} tons is left, after ${fuel} litres.`, vars: { fuel }, row: { cells: [weight], tone: { good: [0] } }, next: { cells: [] } }
        return fuel
      },
      code: {
        python: `
from heapq import heappush, heappop

def least_fuel(piles):
    heap, fuel, age = [], 0, 0                         #@ begin
    weight, light = piles[0], 0                        #@ begin
    for pile in piles[1:] + [float("inf")]:
        while True:
            stays = False
            if light:
                if light > pile:
                    break
                joined, other = light + weight, 0      #@ light
            elif heap and 0 < heap[0][2] <= weight:
                heavy, _, other = heappop(heap)        #@ due
                joined, stays = heavy + other, True    #@ due
            elif heap and heap[0][0] <= pile:
                heavy, _, other = heappop(heap)        #@ join
                joined = heavy + weight                #@ join
            else:
                break
            fuel += joined                             #@ put
            age -= 1                                   #@ put
            heappush(heap, (joined, age, 0))           #@ put
            if stays:
                continue
            if other:
                weight = other
            else:
                weight, _, light = heappop(heap)
        if not light and pile >= weight:
            weight, light = pile, weight               #@ pair
        else:
            age -= 1                                   #@ behind
            heappush(heap, (weight, age, light))       #@ behind
            weight, light = pile, 0                    #@ behind
    return fuel                                        #@ end
`,
        js: `
function leastFuel(piles) {
  const n = piles.length, heap = [];                   //@ begin
  const weights = new Float64Array(2 * n + 2), lights = new Float64Array(2 * n + 2);   //@ begin
  let fuel = 0, age = 0, weight = piles[0], light = 0;   //@ begin
  for (let i = 1; i <= n; i++) {
    const pile = i < n ? piles[i] : Infinity;
    while (true) {
      const top = heap.length > 0 ? heap[0] : -1;
      let joined, other = 0, stays = false;
      if (light > 0) {
        if (light > pile) break;
        joined = light + weight;                       //@ light
      } else if (top >= 0 && lights[top] > 0 && lights[top] <= weight) {
        take(heap, weights);
        joined = weights[top] + lights[top];           //@ due
        stays = true;                                  //@ due
      } else if (top >= 0 && weights[top] <= pile) {
        take(heap, weights);
        joined = weights[top] + weight;                //@ join
        other = lights[top];                           //@ join
      } else {
        break;
      }
      fuel += joined;                                  //@ put
      weights[++age] = joined;                         //@ put
      add(heap, weights, age);                         //@ put
      if (stays) continue;
      if (other > 0) {
        weight = other;
        light = 0;
      } else {
        const last = take(heap, weights);
        weight = weights[last];
        light = lights[last];
      }
    }
    if (light === 0 && pile >= weight) {
      light = weight;                                  //@ pair
    } else {
      weights[++age] = weight;                         //@ behind
      lights[age] = light;                             //@ behind
      add(heap, weights, age);                         //@ behind
      light = 0;
    }
    weight = pile;
  }
  return fuel;                                         //@ end
}

function add(heap, weights, id) {
  let i = heap.length;
  heap.push(id);
  while (i > 0) {
    const up = (i - 1) >> 1, b = heap[up];
    if (weights[b] < weights[id]) break;
    heap[i] = b;
    i = up;
  }
  heap[i] = id;
}

function take(heap, weights) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  while (2 * i + 1 < n) {
    let kid = 2 * i + 1;
    const a = weights[heap[kid]], b = kid + 1 < n ? weights[heap[kid + 1]] : Infinity;
    if (b < a || (b === a && heap[kid + 1] > heap[kid])) kid++;
    const id = heap[kid], low = weights[last];
    if (weights[id] > low || (weights[id] === low && id < last)) break;
    heap[i] = id;
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long leastFuel(int[] piles) {
    PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) ->   //@ begin
        a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(b[1], a[1]));   //@ begin
    long fuel = 0, age = 0, weight = piles[0], light = 0;   //@ begin
    for (int i = 1; i <= piles.length; i++) {
      long pile = i < piles.length ? piles[i] : Long.MAX_VALUE;
      while (true) {
        long joined, other = 0;
        boolean stays = false;
        long[] top = heap.peek();
        if (light > 0) {
          if (light > pile) break;
          joined = light + weight;                     //@ light
        } else if (top != null && top[2] > 0 && top[2] <= weight) {
          heap.poll();                                 //@ due
          joined = top[0] + top[2];                    //@ due
          stays = true;                                //@ due
        } else if (top != null && top[0] <= pile) {
          heap.poll();                                 //@ join
          joined = top[0] + weight;                    //@ join
          other = top[2];                              //@ join
        } else {
          break;
        }
        fuel += joined;                                //@ put
        heap.add(new long[] {joined, ++age, 0});       //@ put
        if (stays) continue;
        if (other > 0) {
          weight = other;
        } else {
          long[] last = heap.poll();
          weight = last[0];
          light = last[2];
        }
      }
      if (light == 0 && pile >= weight) {
        light = weight;                                //@ pair
      } else {
        heap.add(new long[] {weight, ++age, light});   //@ behind
        light = 0;                                     //@ behind
      }
      weight = pile;
    }
    return fuel;                                       //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <queue>
#include <vector>
using namespace std;

struct Pile {
  long long weight, age, light;
  bool operator<(const Pile& b) const {
    return weight != b.weight ? weight > b.weight : age < b.age;
  }
};

long long leastFuel(const vector<int>& piles) {
  priority_queue<Pile> heap;                           //@ begin
  long long fuel = 0, age = 0, weight = piles[0], light = 0;   //@ begin
  for (size_t i = 1; i <= piles.size(); i++) {
    long long pile = i < piles.size() ? piles[i] : LLONG_MAX;
    while (true) {
      long long joined, other = 0;
      bool stays = false;
      if (light > 0) {
        if (light > pile) break;
        joined = light + weight;                       //@ light
      } else if (!heap.empty() && heap.top().light > 0 && heap.top().light <= weight) {
        joined = heap.top().weight + heap.top().light;   //@ due
        heap.pop();                                    //@ due
        stays = true;                                  //@ due
      } else if (!heap.empty() && heap.top().weight <= pile) {
        joined = heap.top().weight + weight;           //@ join
        other = heap.top().light;                      //@ join
        heap.pop();                                    //@ join
      } else {
        break;
      }
      fuel += joined;                                  //@ put
      heap.push({joined, ++age, 0});                   //@ put
      if (stays) continue;
      if (other > 0) {
        weight = other;
      } else {
        weight = heap.top().weight;
        light = heap.top().light;
        heap.pop();
      }
    }
    if (light == 0 && pile >= weight) {
      light = weight;                                  //@ pair
    } else {
      heap.push({weight, ++age, light});               //@ behind
      light = 0;                                       //@ behind
    }
    weight = pile;
  }
  return fuel;                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always the two lightest neighbours',
      js: `
function leastFuel(piles) {
  const row = [...piles];
  let fuel = 0;
  while (row.length > 1) {
    let best = 0;
    for (let i = 1; i + 1 < row.length; i++) if (row[i] + row[i + 1] < row[best] + row[best + 1]) best = i;
    const joined = row[best] + row[best + 1];
    row.splice(best, 2, joined);
    fuel += joined;
  }
  return fuel;
}
`,
    },
    {
      name: 'Joins the two lightest piles anywhere',
      js: `
function leastFuel(piles) {
  const left = [...piles].sort((a, b) => a - b), made = [];
  let i = 0, j = 0, fuel = 0;
  const lightest = () => (i < left.length && (j >= made.length || left[i] <= made[j]) ? left[i++] : made[j++]);
  for (let k = 1; k < left.length; k++) {
    const joined = lightest() + lightest();
    made.push(joined);
    fuel += joined;
  }
  return fuel;
}
`,
    },
    {
      name: 'Cuts where both sides weigh about the same',
      js: `
function leastFuel(piles) {
  const before = [0];
  for (const pile of piles) before.push(before[before.length - 1] + pile);
  const stack = [[0, piles.length]];
  let fuel = 0;
  while (stack.length > 0) {
    const [a, b] = stack.pop();
    if (b - a < 2) continue;
    let cut = a + 1;
    const off = (k) => Math.abs(before[b] + before[a] - 2 * before[k]);
    for (let k = a + 2; k < b; k++) if (off(k) < off(cut)) cut = k;
    fuel += before[b] - before[a];
    stack.push([a, cut], [cut, b]);
  }
  return fuel;
}
`,
    },
    {
      name: 'Leaves the new pile where it is',
      js: `
function leastFuel(piles) {
  const row = [];
  let fuel = 0;
  const join = () => {
    const joined = row[row.length - 2] + row[row.length - 1];
    row.splice(row.length - 2, 2, joined);
    fuel += joined;
  };
  for (const pile of piles) {
    while (row.length > 1 && row[row.length - 2] <= pile) join();
    row.push(pile);
  }
  while (row.length > 1) join();
  return fuel;
}
`,
    },
    {
      name: 'Does not look at the place where it lands',
      js: `
function leastFuel(piles) {
  const row = [];
  let fuel = 0;
  const join = () => {
    const joined = row.pop() + row.pop();
    fuel += joined;
    let k = row.length;
    while (k > 0 && row[k - 1] < joined) k--;
    row.splice(k, 0, joined);
  };
  for (const pile of piles) {
    while (row.length > 1 && row[row.length - 2] <= pile) join();
    row.push(pile);
  }
  while (row.length > 1) join();
  return fuel;
}
`,
    },
    {
      name: 'Carries the new pile one place only',
      js: `
function leastFuel(piles) {
  const row = [];
  let fuel = 0;
  for (const pile of [...piles, Infinity]) {
    let k = Math.max(row.length - 2, 0);
    row.push(pile);
    while (k + 2 < row.length) {
      if (row[k] > row[k + 2]) {
        k++;
        continue;
      }
      const joined = row[k] + row[k + 1];
      fuel += joined;
      row.splice(k, 2);
      if (k > 0 && row[k - 1] < joined) k--;
      row.splice(k, 0, joined);
      k = Math.max(k - 2, 0);
    }
  }
  return fuel;
}
`,
    },
  ],
  mistakes: [
    { title: 'The two lightest neighbours first', text: 'The cheapest push now can part two piles that belong together. In a row of four it often leaves one alone at each end.', wrong: 'Always the two lightest neighbours', shows: { piles: [6, 6, 5, 6] } },
    { title: 'Forgetting to carry', text: 'To join the right two piles is only half of the rule. If the new one stays among lighter piles, it is joined again too early, and everything in it is moved once too often.', wrong: 'Leaves the new pile where it is', shows: { piles: [4, 7, 3, 4] } },
    { title: 'Going on at the end of the row', text: 'The new pile stands somewhere further left now, and it may be the heavy one behind two others. So go back to two places before it, and only then on.', wrong: 'Does not look at the place where it lands', shows: { piles: [4, 7, 3, 4] } },
    { title: 'Reading the joinings as a plan', text: 'After a pile was carried, neighbours are joined that never stood side by side. The sum is right, but the loader needs the numbers of moves, and from these the real pushes are found.' },
  ],
  questions: [
    { q: 'How do I get the real plan?', a: 'Note for each pile how often it was moved, like the row below the picture. Then go through the old row with a stack: put each number on it, and as long as the two on top are equal, join them into one that is smaller by 1. These are the pushes, in a right order.' },
    { q: 'Why may any two piles be joined in the well-known question, and not here?', a: 'With ropes or codes the order does not matter, so the two lightest are always right. Here the order is fixed, and the answer can only be higher. In a row that falls or rises all the time both answers are the same.' },
    { q: 'Where is this needed outside of a runway?', a: 'For codes that keep the alphabet in order, so that coded words can still be sorted. And for search trees in which all entries lie in the leaves. The weight is how often an entry is asked for.' },
    { q: 'Does the rule work for other costs?', a: 'No. It lives on the cost being weight times number of moves. If a push costs the product of both weights, or has a fixed fee, the table is the way again.' },
  ],
  related: ['merge-neighbouring-piles', 'shortest-code-for-letters', 'search-tree-with-the-fewest-steps', 'join-ropes-at-the-lowest-cost'],
}
