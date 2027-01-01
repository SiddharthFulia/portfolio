const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[2, 1, -1], [1, 2, 6], [4, 5, -2], [0, 1, 1], [3, 4, 1], [5, 1, 6], [2, 4, 3], [1, 3, 4]]
const spots = (streets) => (String(streets.map((x) => x.slice(0, 2))) === String(FIRST.map((x) => x.slice(0, 2))) ? { pos: [[0, 0.9], [0.8, 0.9], [2.2, 0.9], [1.7, 1.9], [3.1, 1.7], [2.9, 0]] } : {})
const picture = (n, streets, more = {}) => ({ nodes: range(0, n), edges: streets, ...spots(streets), ...more })
const shared = (a, b) => (b ? shared(b, a % b) : Math.abs(a))
const low = (top, bottom) => { const d = shared(top, bottom); return [top / d, bottom / d] }
const show = (top, bottom) => (bottom === 1 ? `${top}` : `${top}/${bottom}`)
const sum = (xs) => xs.map((x, i) => (i ? `${x < 0 ? '-' : '+'} ${Math.abs(x)}` : String(x))).join(' ')
const pairs = (ring) => ring.map((v, i) => [v, ring[(i + 1) % ring.length]])
const cells = (rows) => rows.map((row) => row.map((x) => x))
// Streets that only lead to higher corners, listed from the far end
const onward = (r, n, m, cost) => range(0, m).map(() => r.int(0, n - 2)).sort((a, b) => b - a).map((a) => [a, Math.min(n - 1, a + r.int(1, 3)), cost()])
// One ring through the corners from..to-1, its costs up and down, with a given total
function ring(r, from, to, total) {
  const size = to - from, costs = range(0, size).map(() => 0)
  for (let i = 1; i < size; i++) { const x = r.int(-400, 400); costs[i] += x; costs[i - 1] -= x }
  costs[0] += total
  return range(0, size).map((i) => [from + i, from + ((i + 1) % size), costs[i]])
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ zero = 'Array(n).fill(0)', pick = '>', none = '[]', value = '[best[0] / d, best[1] / d]', less = 'top * best[1] < best[0] * bottom' }) => `
function cheapestRing(n, streets) {
  const table = [${zero}];
  for (let k = 1; k <= n; k++) {
    const old = table[k - 1], row = Array(n).fill(Infinity);
    for (const [a, b, cost] of streets) if (old[a] + cost < row[b]) row[b] = old[a] + cost;
    table.push(row);
  }
  let best = null;
  for (let v = 0; v < n; v++) {
    if (table[n][v] === Infinity) continue;
    let top = 0, bottom = 0;
    for (let k = 0; k < n; k++) {
      const gain = table[n][v] - table[k][v];
      if (table[k][v] < Infinity && (!bottom || gain * bottom ${pick} top * (n - k))) { top = gain; bottom = n - k; }
    }
    if (!best || ${less}) best = [top, bottom];
  }
  if (!best) return ${none};
  let d = Math.abs(best[0]), e = best[1];
  while (e) [d, e] = [e, d % e];
  return ${value};
}
`
// Finds a ring below a guess, and takes it at once or goes on
const firstRing = `
function cheapestRing(n, streets) {
  const total = Array(n).fill(0), by = Array(n).fill(-1), high = streets.reduce((x, s) => Math.max(x, s[2]), 0) + 1;
  for (;;) {
    let changed = false;
    streets.forEach(([a, b, cost], i) => { if (total[a] + cost - high < total[b]) { total[b] = total[a] + cost - high; by[b] = i; changed = true; } });
    if (!changed) return [];
    const seen = Array(n).fill(-1);
    for (let first = 0; first < n; first++) {
      let v = first;
      while (by[v] >= 0 && seen[v] < 0) { seen[v] = first; v = streets[by[v]][0]; }
      if (by[v] < 0 || seen[v] !== first) continue;
      let sum = 0, count = 0, w = v;
      do { sum += streets[by[w]][2]; count++; w = streets[by[w]][0]; } while (w !== v);
      let d = Math.abs(sum), e = count;
      while (e) [d, e] = [e, d % e];
      return [sum / d, count / d];
    }
  }
}
`

export default {
  rank: 16019,
  title: 'Ring with the smallest average',
  known: ['minimum mean cycle', 'Karp\'s algorithm for the minimum mean cycle'],
  also: ['minimum mean weight cycle', 'Karp minimum mean cycle', 'minimum cycle mean', 'Howard\'s algorithm'],
  level: 'very hard',
  sections: ['binary-search', 'dp-advanced'],
  parts: { 'shortest-paths': 'negative-edges' },
  tags: ['shortest path', 'dynamic programming', 'binary search', 'cycle finding'],
  topics: ['dijkstra-bellman', 'graphs'],
  about: 'A bus with advertisements goes round and round all day. Some streets cost a toll, others pay for the show. Which ring is the cheapest per minute?',

  task: [
    'A bus is painted with advertisements and drives through one-way streets all day long. The town has `n` corners, numbered from 0. An entry `[a, b, cost]` of `streets` leads from corner `a` to corner `b`, takes **one minute** and costs `cost` cents of toll. Where shops pay for the show, `cost` is negative.',
    'The bus picks one ring, a round trip that comes back to its first corner, and drives it again and again. A ring of 4 streets that costs 9 cents in all costs 9/4 cents per minute on the average. The ring may lie anywhere in the town.',
    'Return the smallest average of all rings as a fraction `[top, bottom]` in lowest terms, with `bottom` at least 1. An average of 0 is `[0, 1]`. If the town has no ring at all, return an empty list.',
  ],
  call: {
    name: 'cheapestRing',
    takes: {
      n: { type: 'int', label: 'Corners', min: 1, max: 1000, most: 7 },
      streets: { type: 'int[][]', label: 'Streets (from, to, cost)', min: -1000000, max: 1000000, least: 0, upTo: 5000, most: 9 },
    },
    gives: 'int[]',
    valid({ n, streets }) {
      for (const street of streets) {
        if (street.length !== 3) return 'Each street needs two corners and its cost, such as [0, 2, -5].'
        const far = street.slice(0, 2).find((v) => v < 0 || v >= n)
        if (far !== undefined) return `There is no corner ${far}. With ${n} corners the last one is ${n - 1}.`
        if (street[0] === street[1]) return 'A street leads to another corner, not back to its own.'
      }
    },
  },
  examples: [
    { in: { n: 6, streets: FIRST }, out: [9, 4], why: 'The ring 1, 3, 4, 5 costs 4 + 1 - 2 + 6 = 9 in 4 minutes. The ring 1, 2 costs only 5 in all, but in 2 minutes, and 5/2 is more than 9/4.' },
    { in: { n: 3, streets: [[0, 1, 4], [1, 0, -9], [1, 2, 1], [2, 0, -3]] }, out: [-5, 2], why: 'Going to and fro between 0 and 1 brings 5 cents every 2 minutes. The ring over all three corners costs 2 in 3 minutes.' },
    { in: { n: 4, streets: [[0, 2, 1], [0, 3, 2], [2, 1, 5], [3, 1, -8]] }, out: [], why: 'All streets lead towards corner 1, and none leads away from it.' },
  ],
  limits: [
    { is: '1 to 1,000 corners' },
    { is: '0 to 5,000 streets', so: 'Starting 1,000 rounds over all streets anew from each corner would be 5 billion steps. Once from all corners together is 5 million.' },
    { is: 'A street costs -1,000,000 to 1,000,000 cents', met: ({ streets }) => streets.some((x) => x[2] === -1000000) && streets.some((x) => x[2] === 1000000), so: 'A drive of 1,000 streets costs up to 1,000,000,000. To compare two fractions this is multiplied by up to 1,000 again, which needs 64 bits.' },
  ],
  hints: [
    'If you take the same number away from the cost of every street, what happens to the average of each ring? And which ring is then the best?',
    'Somebody claims that the smallest average is 5/2. Take 5/2 away from each street. What kind of ring would prove the claim wrong?',
    'Write down for each corner what the cheapest drive with exactly k streets costs, for all k from 0 to n. A drive with n streets comes by some corner twice.',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'corners and one-way streets with their cost', directed: true } },
    *steps({ n, streets }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, town: picture(n, streets, { tone, paths }) })
      yield draw('The number on each arrow is the toll in cents. From 4 to 5 the bus earns 2.')
      yield draw('The ring 1, 2 costs 6 - 1 = 5 in two minutes. That is 5/2 per minute.', { now: [1, 2] }, { now: pairs([1, 2]) })
      yield draw('The ring 1, 2, 4, 5 costs 6 + 3 - 2 + 6 = 13 in four minutes: 13/4.', { now: [1, 2, 4, 5] }, { now: pairs([1, 2, 4, 5]) })
      yield draw('The ring 1, 3, 4, 5 costs 4 + 1 - 2 + 6 = 9. More than 5 in all, but 9/4 per minute is less.', { good: [1, 3, 4, 5] }, { good: pairs([1, 3, 4, 5]) })
      yield draw('The street from 0 to 1 is cheap, but it lies on no ring. It does not count.', { bad: [0] }, { bad: [[0, 1]] })
      yield draw('There are no other rings, so the answer is [9, 4].', { good: [1, 3, 4, 5] }, { good: pairs([1, 3, 4, 5]) })
    },
  },
  hidden: [
    { name: 'A single corner', in: { n: 1, streets: [] }, breaks: 'Giving back a number although there is no street and no ring.', catches: ['Says 0 if there is no ring'] },
    { name: 'The ring is far from corner 0', in: { n: 5, streets: [[0, 1, 1], [1, 0, 8], [3, 4, 2], [4, 3, 3]] }, breaks: 'Starting at corner 0 only. The better ring lies in another part of the town, and no street leads there.', catches: ['Starts at corner 0 only'] },
    { name: 'Costs and pay are equal', in: { n: 3, streets: [[0, 2, -6], [2, 1, 2], [1, 0, 4]] }, breaks: 'Mixing up an average of 0 with no ring, or giving back 0/3. The right answer is [0, 1].', catches: ['Leaves the fraction as it is'] },
    { name: 'Each round brings money', in: { n: 3, streets: [[2, 0, -5], [0, 1, 2], [1, 2, -4]] }, breaks: 'Rounding. The ring brings 7 cents in 3 minutes, and -7/3 is no whole number.', catches: ['Rounds the average down'] },
    { name: 'Streets side by side', in: { n: 4, streets: [[0, 1, 7], [0, 1, 2], [1, 0, 4], [0, 1, 5], [1, 2, 3], [2, 1, 4]] }, breaks: 'Keeping only the last of several streets between two corners. The cheapest of the three counts.' },
    { name: 'A very cheap street in front', in: { n: 4, streets: [[0, 1, -60], [1, 2, 3], [2, 3, 5], [3, 1, 2], [2, 1, 4]] }, breaks: 'Counting what lies before the ring. The bus drives the first street once, and the ring all day.', catches: ['Takes the smallest difference'] },
    { name: 'Six streets or two', in: { n: 6, streets: [[0, 1, 2], [1, 2, 1], [2, 3, 2], [3, 4, 1], [4, 5, 2], [5, 0, 1], [3, 2, 2]] }, breaks: 'Choosing the ring with the smallest total. Two streets for 4 cents are worse than six streets for 9.', catches: ['Takes the smallest total'] },
    { name: 'Largest size, by chance', size: 5000, make: 'random', breaks: 'Starting from each corner alone. And the first ring one comes across is hardly ever the best of so many.', catches: ['each-alone', 'Takes the first ring it finds'] },
    { name: 'Largest size, one ring through all', size: 5000, make: (r, m) => { const n = Math.min(1000, Math.max(3, Math.floor(m / 5))); return { n, streets: [...range(0, n).map((i) => [n - 1 - i, (n - i) % n, r.int(-1000000, -900000)]), ...range(0, m - n).map((i) => { const a = r.int(0, n - 1); return [a, (a + 1 + (i % Math.min(5, n - 1))) % n, r.int(-100000, 1000000)] })] } }, breaks: 'Looking for short rings only. The best ring leads through every corner of the town.', catches: ['each-alone', 'Takes the smallest difference'] },
    { name: 'Largest size, no ring', size: 5000, make: (r, m) => { const n = Math.min(1000, Math.max(3, Math.floor(m / 5))); return { n, streets: onward(r, n, m, () => r.int(-1000000, 1000000)) } }, want: () => [], breaks: 'Believing that so many streets must close a ring somewhere. Here all of them lead to a higher corner.', catches: ['each-alone', 'Says 0 if there is no ring'] },
    { name: 'Largest size, two rings nearly alike', size: 5000, make: (r, m) => { const k = Math.min(499, Math.max(2, Math.floor(m / 10) - 1)), n = 2 * k + 1, streets = [...ring(r, 0, k, 1), ...ring(r, k, n, 1)]; while (streets.length < m) streets.push([r.int(0, k - 1), r.int(k, n - 1), r.int(-1000, 1000)]); return { n, streets } }, want: ({ n }) => [1, (n + 1) / 2], breaks: 'Rounding while comparing. One ring costs 1/499 cents per minute, the other 1/500.', catches: ['each-alone', 'Compares with three decimal places'] },
    { name: 'Largest costs', size: 5000, make: (r, m) => { const n = Math.min(1000, Math.max(3, Math.floor(m / 5))); return { n, streets: [...range(0, m - 1).map((i) => [n - 2 - Math.floor((i * (n - 1)) / (m - 1)), n - 1 - Math.floor((i * (n - 1)) / (m - 1)), 1000000]), [n - 1, 0, -1000000]] } }, breaks: 'Sums and products that do not fit into 32 bits. The only kind of ring costs 998,000,000 in 1,000 minutes.', catches: ['each-alone'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(1000, Math.max(3, Math.floor(n / 5))); return { n: size, streets: r.list(n, () => { const a = r.int(0, size - 1); return [a, (a + r.int(1, size - 1)) % size, r.int(-100000, 1000000)] }) } }
    const few = r.int(3, 6), all = r.shuffle(range(0, few).flatMap((a) => range(0, few).filter((b) => b !== a).map((b) => [a, b])))
    return { n: few, streets: all.slice(0, Math.min(all.length, r.int(few, 9))).map(([a, b]) => [a, b, r.int(-5, 9)]) }
  },
  worst: (n) => ({ n, streets: [...range(0, n).map((i) => [n - 1 - i, (n - i) % n, 3]), ...range(0, n - 1).map((i) => [n - 2 - i, n - 1 - i, 5])] }),

  approaches: [
    {
      id: 'each-alone',
      name: 'From each corner, back to itself',
      time: 'O(n² · m)', space: 'O(n)',
      cost: 'For each of the n corners there are n rounds over all m streets. With 1,000 corners and 5,000 streets that is 5 billion steps.',
      idea: [
        'Take one corner as the start and ask for the cheapest drive with exactly 1 street, with exactly 2, and so on up to n. A drive with one street more is a drive that ends at `a`, and then the street from `a` to `b`. So each list follows from the one before.',
        'Whenever the start itself has an entry after k streets, the bus is back. The entry divided by k is an average. Do this for every start and keep the smallest.',
      ],
      right: 'Every ring has at most n streets, and it is seen from each of its own corners. But a drive that comes back may also be made of several rings. That does no harm: its average lies between the averages of these rings, so it is never below the smallest of them.',
      use: 'For small towns, and as a check for the faster ways.',
      views: { town: { type: 'graph', label: 'corners and one-way streets with their cost', directed: true }, table: { type: 'grid', label: 'cost: row is the streets, column the end' } },
      *steps({ n, streets }) {
        let best = null
        const draw = (at, say, vars, rows, tone = {}, more = {}) => ({ at, say, vars, town: picture(n, streets, more), table: { rows: cells(rows), left: range(0, rows.length), top: range(0, n), tone } })
        yield draw('begin', 'No ring is known yet. Every corner takes its turn as the start.', {}, [range(0, n).map(() => Infinity)])
        for (let start = 0; start < n; start++) {
          const rows = [range(0, n).map((v) => (v === start ? 0 : Infinity))], back = []
          let gained = false
          for (let k = 1; k <= n; k++) {
            const row = range(0, n).map(() => Infinity)
            for (const [a, b, cost] of streets) row[b] = Math.min(row[b], rows[k - 1][a] + cost)
            rows.push(row)
            if (row[start] === Infinity) continue
            back.push([k, row[start]])
            if (!best || row[start] * best[1] < best[0] * k) { best = [row[start], k]; gained = true }
          }
          const news = back.slice(0, 3).map(([k, x]) => `${x} with ${k}`).join(', ')
          yield draw(['start', 'drive', ...(gained ? ['better'] : [])], !back.length ? `Start at ${start}: no drive of 1 to ${n} streets comes back.` : `Start at ${start}: back for ${news} streets${back.length > 3 ? ' and so on' : ''}. ${gained ? 'Smallest average now' : 'The smallest average stays'} ${show(...low(...best))}.`, { start }, rows, { now: back.map(([k]) => [k, start]), ...(back.length ? {} : { bad: [[0, start]] }) }, { tone: { [back.length ? 'now' : 'bad']: [start] } })
        }
        yield draw(best ? 'end' : 'none', best ? `The smallest average of all is ${best[0]} in ${best[1]} minutes, in lowest terms [${low(...best).join(', ')}].` : 'No corner has a way back to itself. The answer is an empty list.', {}, [range(0, n).map(() => Infinity)])
        return best ? low(...best) : []
      },
      code: {
        python: `
from math import gcd


def cheapest_ring(n, streets):
    far = float("inf")
    best = []                                        #@ begin
    for start in range(n):                           #@ start
        drive = [far] * n                            #@ start
        drive[start] = 0                             #@ start
        for k in range(1, n + 1):
            longer = [far] * n                       #@ drive
            for a, b, cost in streets:               #@ drive
                if drive[a] + cost < longer[b]:
                    longer[b] = drive[a] + cost
            drive = longer                           #@ drive
            back = drive[start]
            if back < far and (not best or back * best[1] < best[0] * k):
                best = [back, k]                     #@ better

    if not best:
        return []                                    #@ none
    shared = gcd(*best)                              #@ end
    return [best[0] // shared, best[1] // shared]    #@ end
`,
        js: `
function gcd(a, b) {
  return b ? gcd(b, a % b) : Math.abs(a);
}

function cheapestRing(n, streets) {
  let best = null;                                   //@ begin
  for (let start = 0; start < n; start++) {          //@ start
    let drive = Array(n).fill(Infinity);             //@ start
    drive[start] = 0;                                //@ start
    for (let k = 1; k <= n; k++) {
      const longer = Array(n).fill(Infinity);        //@ drive
      for (const [a, b, cost] of streets) {          //@ drive
        if (drive[a] + cost < longer[b]) longer[b] = drive[a] + cost;
      }
      drive = longer;                                //@ drive
      const back = drive[start];
      if (back < Infinity && (!best || back * best[1] < best[0] * k)) {
        best = [back, k];                            //@ better
      }
    }
  }

  if (!best) return [];                              //@ none
  const shared = gcd(best[0], best[1]);              //@ end
  return [best[0] / shared, best[1] / shared];       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static int[] cheapestRing(int n, int[][] streets) {
    final long FAR = Long.MAX_VALUE / 4;
    long top = 0, bottom = 0;                        //@ begin
    for (int start = 0; start < n; start++) {        //@ start
      long[] drive = new long[n];                    //@ start
      Arrays.fill(drive, FAR);                       //@ start
      drive[start] = 0;                              //@ start
      for (int k = 1; k <= n; k++) {
        long[] longer = new long[n];                 //@ drive
        Arrays.fill(longer, FAR);                    //@ drive
        for (int[] street : streets) {               //@ drive
          if (drive[street[0]] == FAR) continue;
          long cost = drive[street[0]] + street[2];
          longer[street[1]] = Math.min(longer[street[1]], cost);
        }
        drive = longer;                              //@ drive
        long back = drive[start];
        if (back < FAR && (bottom == 0 || back * bottom < top * k)) {
          top = back;                                //@ better
          bottom = k;                                //@ better
        }
      }
    }

    if (bottom == 0) return new int[0];              //@ none
    long shared = gcd(top, bottom);                  //@ end
    return new int[] {(int) (top / shared), (int) (bottom / shared)};    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> cheapestRing(int n, const vector<vector<int>>& streets) {
  const long long FAR = 4e18;
  long long top = 0, bottom = 0;                     //@ begin
  for (int start = 0; start < n; start++) {          //@ start
    vector<long long> drive(n, FAR);                 //@ start
    drive[start] = 0;                                //@ start
    for (int k = 1; k <= n; k++) {
      vector<long long> longer(n, FAR);              //@ drive
      for (const auto& street : streets) {           //@ drive
        if (drive[street[0]] == FAR) continue;
        long long cost = drive[street[0]] + street[2];
        longer[street[1]] = min(longer[street[1]], cost);
      }
      drive = longer;                                //@ drive
      long long back = drive[start];
      if (back < FAR && (bottom == 0 || back * bottom < top * k)) {
        top = back;                                  //@ better
        bottom = k;                                  //@ better
      }
    }
  }

  if (bottom == 0) return {};                        //@ none
  long long shared = gcd(top, bottom);               //@ end
  return {int(top / shared), int(bottom / shared)};  //@ end
}
`,
      },
    },
    {
      id: 'better-rings',
      name: 'Guess an average, look for a better ring',
      time: 'O(g · n · m)', space: 'O(n + m)', growth: false,
      cost: 'Here g is the number of guesses, and each takes at most n rounds over the m streets. There is no good bound for g, but every guess comes from a real ring. In the largest tests here 7 guesses are the most.',
      idea: [
        'Guess an average and take it away from the cost of every street. A ring with just this average now costs 0 in all. A ring is better than the guess exactly if it costs less than 0.',
        'So search for a ring below 0: write 0 at all corners and let the streets improve these numbers in rounds. Remember for each corner the last street that improved it. If these streets close a ring, it is below 0.',
        'Its average is the next guess. When the numbers come to rest, there is no better ring, and the last guess is the answer. To stay with whole numbers, multiply all costs by the bottom of the fraction first.',
      ],
      right: [
        'With `t` taken away from each street, a ring of k streets costs its total minus k · t. That is below 0 exactly if the average is below `t`. So every new guess is smaller than the one before, and as there are only so many rings, this comes to an end.',
        'The remembered streets do close a ring if there is one below 0: then the numbers never come to rest. And a corner that is still improved in round n has a chain of at least n remembered streets behind it, which must pass some corner twice.',
      ],
      use: 'The way to go in practice. It also works for other fractions, such as toll per kilometre: take `t` times the kilometres away from each street.',
      views: { town: { type: 'graph', label: 'costs after the guess is taken away', directed: true }, guess: { type: 'map', label: 'guesses so far' } },
      *steps({ n, streets }) {
        let top = Math.max(0, ...streets.map((x) => x[2])) + 1, bottom = 1, best = []
        const guesses = [[1, `${top}`]]
        for (;;) {
          const total = range(0, n).map(() => 0), by = range(0, n).map(() => -1), cheap = streets.map(([a, b, cost]) => [a, b, cost * bottom - top])
          const draw = (at, say, vars, tone = {}, paths = {}) => ({ at, say, vars, town: picture(n, cheap, { notes: [...total], tone, paths }), guess: { pairs: guesses.map((x) => [...x]), tone: { now: [guesses.length] } } })
          yield draw(best.length ? 'start' : ['guess', 'start'], `${best.length ? 'Next guess' : 'Begin above all costs'}: ${show(top, bottom)}. ${bottom > 1 ? `Every cost is taken ${bottom} times, minus ${top}.` : `Take ${top} away from every cost.`} All corners begin at 0.`, { top, bottom })
          let found = null
          for (let round = 1; !found; round++) {
            const better = new Set()
            cheap.forEach(([a, b, cost], i) => { if (total[a] + cost < total[b]) { total[b] = total[a] + cost; by[b] = i; better.add(b) } })
            if (!better.size) { yield draw(['round', 'rest', 'end'], best.length ? `Round ${round} improves nothing. No ring is below 0, so ${show(top, bottom)} is the smallest average.` : `Round ${round} improves nothing. There is no ring at all.`, {}, best.length ? { good: range(0, n) } : { bad: range(0, n) }); return best }
            const seen = range(0, n).map(() => -1)
            for (let first = 0; first < n && !found; first++) {
              let v = first
              while (by[v] >= 0 && seen[v] < 0) { seen[v] = first; v = streets[by[v]][0] }
              if (by[v] < 0 || seen[v] !== first) continue
              found = [by[v]]
              while (streets[found.at(-1)][0] !== v) found.push(by[streets[found.at(-1)][0]])
            }
            if (!found) { yield draw(['round', 'chains'], `Round ${round} improves ${better.size === 1 ? 'corner' : 'the corners'} ${[...better].sort((a, b) => a - b).join(', ')}. The last streets close no ring yet.`, {}, { now: [...better] }, { now: by.filter((i) => i >= 0).map((i) => streets[i].slice(0, 2)) }); continue }
            const costs = found.map((i) => streets[i][2]).reverse(), corners = found.map((i) => streets[i][0]).reverse()
            ;[top, bottom] = low(costs.reduce((a, b) => a + b, 0), costs.length)
            best = [top, bottom]
            yield draw(['round', 'ring', 'better'], `Round ${round}: the last streets close the ring ${corners.join(', ')}. By the tolls it costs ${sum(costs)}, so ${show(top, bottom)} per minute.`, { top, bottom }, { pair: corners }, { pair: found.map((i) => streets[i].slice(0, 2)) })
            guesses.push([guesses.length + 1, show(top, bottom)])
          }
        }
      },
      code: {
        python: `
from math import gcd


def ring_below(n, streets, top, bottom):
    total, by = [0] * n, [-1] * n                    #@ start
    while True:
        changed = False                              #@ round
        for i, (a, b, cost) in enumerate(streets):   #@ round
            new = total[a] + cost * bottom - top     #@ round
            if new < total[b]:
                total[b], by[b], changed = new, i, True
        if not changed:
            return []                                #@ rest
        seen = [-1] * n                              #@ chains ring
        for first in range(n):                       #@ chains ring
            v = first
            while by[v] >= 0 and seen[v] < 0:
                seen[v] = first
                v = streets[by[v]][0]
            if by[v] >= 0 and seen[v] == first:
                ring = [by[v]]                       #@ ring
                while streets[ring[-1]][0] != v:     #@ ring
                    ring.append(by[streets[ring[-1]][0]])
                return ring                          #@ ring


def cheapest_ring(n, streets):
    top, bottom = max((cost for _, _, cost in streets), default=0), 1
    top, best = max(top, 0) + 1, []                  #@ guess
    while True:
        ring = ring_below(n, streets, top, bottom)
        if not ring:
            return best                              #@ end
        total = sum(streets[i][2] for i in ring)     #@ better
        shared = gcd(total, len(ring))               #@ better
        top, bottom = total // shared, len(ring) // shared    #@ better
        best = [top, bottom]                         #@ better
`,
        js: `
function gcd(a, b) {
  return b ? gcd(b, a % b) : Math.abs(a);
}

function ringBelow(n, streets, top, bottom) {
  const total = Array(n).fill(0), by = Array(n).fill(-1);      //@ start
  while (true) {
    let changed = false;                             //@ round
    for (let i = 0; i < streets.length; i++) {       //@ round
      const [a, b, cost] = streets[i];               //@ round
      const now = total[a] + cost * bottom - top;    //@ round
      if (now >= total[b]) continue;
      total[b] = now;
      by[b] = i;
      changed = true;
    }
    if (!changed) return [];                         //@ rest
    const seen = Array(n).fill(-1);                  //@ chains ring
    for (let first = 0; first < n; first++) {        //@ chains ring
      let v = first;
      while (by[v] >= 0 && seen[v] < 0) {
        seen[v] = first;
        v = streets[by[v]][0];
      }
      if (by[v] < 0 || seen[v] !== first) continue;
      const ring = [by[v]];                          //@ ring
      while (streets[ring.at(-1)][0] !== v) {        //@ ring
        ring.push(by[streets[ring.at(-1)][0]]);
      }
      return ring;                                   //@ ring
    }
  }
}

function cheapestRing(n, streets) {
  let top = streets.reduce((most, [, , cost]) => Math.max(most, cost), 0) + 1;     //@ guess
  let bottom = 1, best = [];                         //@ guess
  while (true) {
    const ring = ringBelow(n, streets, top, bottom);
    if (!ring.length) return best;                   //@ end
    const total = ring.reduce((sum, i) => sum + streets[i][2], 0);       //@ better
    const shared = gcd(total, ring.length);          //@ better
    top = total / shared;                            //@ better
    bottom = ring.length / shared;                   //@ better
    best = [top, bottom];                            //@ better
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static List<Integer> ringBelow(int n, int[][] streets, long top, long bottom) {
    long[] total = new long[n];                      //@ start
    int[] by = new int[n];                           //@ start
    Arrays.fill(by, -1);                             //@ start
    while (true) {
      boolean changed = false;                       //@ round
      for (int i = 0; i < streets.length; i++) {     //@ round
        int a = streets[i][0], b = streets[i][1];    //@ round
        long now = total[a] + streets[i][2] * bottom - top;    //@ round
        if (now >= total[b]) continue;
        total[b] = now;
        by[b] = i;
        changed = true;
      }
      if (!changed) return List.of();                //@ rest
      int[] seen = new int[n];                       //@ chains ring
      for (int first = 1; first <= n; first++) {     //@ chains ring
        int v = first - 1;
        while (by[v] >= 0 && seen[v] == 0) {
          seen[v] = first;
          v = streets[by[v]][0];
        }
        if (by[v] < 0 || seen[v] != first) continue;
        List<Integer> ring = new ArrayList<>();      //@ ring
        int at = v;                                  //@ ring
        do {
          ring.add(by[at]);                          //@ ring
          at = streets[by[at]][0];                   //@ ring
        } while (at != v);
        return ring;                                 //@ ring
      }
    }
  }

  static int[] cheapestRing(int n, int[][] streets) {
    long top = 0, bottom = 1;                        //@ guess
    for (int[] street : streets) top = Math.max(top, street[2]);
    top++;                                           //@ guess
    int[] best = {};                                 //@ guess
    while (true) {
      List<Integer> ring = ringBelow(n, streets, top, bottom);
      if (ring.isEmpty()) return best;               //@ end
      long total = 0;                                //@ better
      for (int i : ring) total += streets[i][2];     //@ better
      long shared = gcd(total, ring.size());         //@ better
      top = total / shared;                          //@ better
      bottom = ring.size() / shared;                 //@ better
      best = new int[] {(int) top, (int) bottom};    //@ better
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> ringBelow(int n, const vector<vector<int>>& streets, long long top,
                      long long bottom) {
  vector<long long> total(n, 0);                     //@ start
  vector<int> by(n, -1);                             //@ start
  while (true) {
    bool changed = false;                            //@ round
    for (int i = 0; i < (int)streets.size(); i++) {  //@ round
      int a = streets[i][0], b = streets[i][1];      //@ round
      long long now = total[a] + streets[i][2] * bottom - top;           //@ round
      if (now >= total[b]) continue;
      total[b] = now;
      by[b] = i;
      changed = true;
    }
    if (!changed) return {};                         //@ rest
    vector<int> seen(n, -1);                         //@ chains ring
    for (int first = 0; first < n; first++) {        //@ chains ring
      int v = first;
      while (by[v] >= 0 && seen[v] < 0) {
        seen[v] = first;
        v = streets[by[v]][0];
      }
      if (by[v] < 0 || seen[v] != first) continue;
      vector<int> ring = {by[v]};                    //@ ring
      while (streets[ring.back()][0] != v) {         //@ ring
        ring.push_back(by[streets[ring.back()][0]]);
      }
      return ring;                                   //@ ring
    }
  }
}

vector<int> cheapestRing(int n, const vector<vector<int>>& streets) {
  long long top = 0, bottom = 1;                     //@ guess
  for (const auto& street : streets) top = max(top, (long long)street[2]);
  top++;                                             //@ guess
  vector<int> best;                                  //@ guess
  while (true) {
    vector<int> ring = ringBelow(n, streets, top, bottom);
    if (ring.empty()) return best;                   //@ end
    long long total = 0;                             //@ better
    for (int i : ring) total += streets[i][2];       //@ better
    long long shared = gcd(total, (long long)ring.size());     //@ better
    top = total / shared;                            //@ better
    bottom = (long long)ring.size() / shared;        //@ better
    best = {(int)top, (int)bottom};                  //@ better
  }
}
`,
      },
    },
    {
      id: 'exactly-k',
      name: 'Cheapest drives with exactly k streets',
      time: 'O(n · m)', space: 'O(n²)',
      cost: 'The table has n + 1 rows, and each row takes one look at every street, 5 million steps. Reading the answer off the table is another 1 million. No number of guesses is hidden in it.',
      idea: [
        'Let `table[k][v]` be the cost of the cheapest drive with exactly `k` streets that ends at corner `v`. It may begin anywhere, so row 0 is all 0. Each row follows from the one before with one look at every street. Fill the rows up to `n`.',
        'A drive with `n` streets must contain a ring. For each corner `v` in the last row compare it with the rows above: `(table[n][v] - table[k][v]) / (n - k)` is what the last streets cost on the average. Keep the **largest** of these numbers for `v`. The **smallest** of all these over the corners is the answer.',
      ],
      right: [
        'If you take a number `t` away from each street, all averages fall by `t`, and so do all the numbers that are compared. So think of the case in which the smallest average is 0. No ring is below 0, and some ring is exactly 0.',
        'No corner gives less than 0: a drive with n streets to `v` passes some corner twice. Cut out the ring in between. What is left has k streets and costs no more, so `table[k][v]` is at most `table[n][v]`, and the largest number is at least 0.',
        'One corner gives exactly 0: take the cheapest drive of all to a corner `w` on the ring that costs 0, and go on round this ring until n streets are used. You stop at some `v`. No drive to `v` is cheaper, as going on to `w` would make that one cheaper, too. So no `table[k][v]` is below `table[n][v]`, and no number is above 0.',
      ],
      use: 'When you need a fixed bound for the time, or an exact fraction without any guess.',
      views: { town: { type: 'graph', label: 'corners and one-way streets with their cost', directed: true }, table: { type: 'grid', label: 'cost: row is the streets, column the end' } },
      *steps({ n, streets }) {
        const table = [range(0, n).map(() => 0)], found = range(0, n).map(() => null)
        const draw = (at, say, vars, tone = {}, more = {}) => ({ at, say, vars, town: picture(n, streets, { notes: found.map((x) => (x ? show(...low(...x)) : '')), ...more }), table: { rows: cells(table), left: range(0, table.length), top: range(0, n), tone } })
        yield draw('begin', 'Row 0: a drive without any street costs 0, wherever it is.', {}, { now: range(0, n).map((v) => [0, v]) })
        for (let k = 1; k <= n; k++) {
          const row = range(0, n).map(() => Infinity)
          for (const [a, b, cost] of streets) row[b] = Math.min(row[b], table[k - 1][a] + cost)
          table.push(row)
          const ends = range(0, n).filter((v) => row[v] < Infinity), v = ends[(k - 1) % ends.length], by = streets.find(([a, b, cost]) => b === v && table[k - 1][a] + cost === row[v])
          yield draw('row', `Row ${k}: one street more than in the row above. ${by ? `Corner ${v}, for one, gets ${sum([table[k - 1][by[0]], by[2]])} = ${row[v]} over the street from ${by[0]}.` : 'No corner is the end of such a drive.'}`, {}, { now: ends.map((x) => [k, x]), ...(by ? { pair: [[k - 1, by[0]]], good: [[k, v]] } : {}) }, by ? { paths: { pair: [by.slice(0, 2)] } } : {})
        }
        let best = null
        for (let v = 0; v < n; v++) {
          if (table[n][v] === Infinity) { yield draw('never', `No drive with ${n} streets ends at corner ${v}. It is left out.`, { v }, { bad: [[n, v]] }, { tone: { bad: [v] } }); continue }
          let top = table[n][v], bottom = n, at = 0
          for (let k = 1; k < n; k++) if ((table[n][v] - table[k][v]) * bottom > top * (n - k)) { top = table[n][v] - table[k][v]; bottom = n - k; at = k }
          found[v] = [top, bottom]
          const gained = !best || top * best[1] < best[0] * bottom
          if (gained) best = [top, bottom]
          const from = table[at][v]
          yield draw(['corner', ...(at ? ['larger'] : []), ...(gained ? ['best'] : [])], `Corner ${v}: the largest comes from row ${at}, (${table[n][v]} ${from < 0 ? '+' : '-'} ${Math.abs(from)}) / ${bottom} = ${show(...low(top, bottom))}. ${gained ? 'The smallest so far.' : 'Not smaller than the best.'}`, { v, top, bottom }, { now: [[n, v]], pair: [[at, v]] }, { tone: { now: [v] } })
        }
        yield draw(best ? 'end' : 'none', best ? `The smallest of these numbers is ${show(...low(...best))}. That is the average of the best ring.` : `No drive has ${n} streets, so there is no ring. The answer is an empty list.`, {}, {}, { tone: best ? { good: range(0, n).filter((v) => found[v] && found[v][0] * best[1] === best[0] * found[v][1]) } : {} })
        return best ? low(...best) : []
      },
      code: {
        python: `
from math import gcd


def cheapest_ring(n, streets):
    far = float("inf")
    table = [[0] * n]                                #@ begin
    for _ in range(n):
        above, row = table[-1], [far] * n            #@ row
        for a, b, cost in streets:                   #@ row
            if above[a] + cost < row[b]:
                row[b] = above[a] + cost
        table.append(row)                            #@ row

    best, last = [], table[n]
    for v in range(n):
        if last[v] == far:
            continue                                 #@ never
        top, bottom = last[v], n                     #@ corner
        for k in range(1, n):                        #@ corner
            more = last[v] - table[k][v]             #@ corner
            if more * bottom > top * (n - k):        #@ corner
                top, bottom = more, n - k            #@ larger
        if not best or top * best[1] < best[0] * bottom:
            best = [top, bottom]                     #@ best

    if not best:
        return []                                    #@ none
    shared = gcd(*best)                              #@ end
    return [best[0] // shared, best[1] // shared]    #@ end
`,
        js: `
function gcd(a, b) {
  return b ? gcd(b, a % b) : Math.abs(a);
}

function cheapestRing(n, streets) {
  const table = [Array(n).fill(0)];                  //@ begin
  for (let k = 1; k <= n; k++) {
    const above = table[k - 1], row = Array(n).fill(Infinity);           //@ row
    for (const [a, b, cost] of streets) {            //@ row
      if (above[a] + cost < row[b]) row[b] = above[a] + cost;
    }
    table.push(row);                                 //@ row
  }

  const last = table[n];
  let best = null;
  for (let v = 0; v < n; v++) {
    if (last[v] === Infinity) continue;              //@ never
    let top = last[v], bottom = n;                   //@ corner
    for (let k = 1; k < n; k++) {                    //@ corner
      const more = last[v] - table[k][v];            //@ corner
      if (more * bottom <= top * (n - k)) continue;  //@ corner
      top = more;                                    //@ larger
      bottom = n - k;                                //@ larger
    }
    if (!best || top * best[1] < best[0] * bottom) {
      best = [top, bottom];                          //@ best
    }
  }

  if (!best) return [];                              //@ none
  const shared = gcd(best[0], best[1]);              //@ end
  return [best[0] / shared, best[1] / shared];       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? Math.abs(a) : gcd(b, a % b);
  }

  static int[] cheapestRing(int n, int[][] streets) {
    final long FAR = Long.MAX_VALUE / 4;
    long[][] table = new long[n + 1][n];             //@ begin
    for (int k = 1; k <= n; k++) {
      Arrays.fill(table[k], FAR);                    //@ row
      for (int[] street : streets) {                 //@ row
        long before = table[k - 1][street[0]];       //@ row
        if (before == FAR) continue;
        table[k][street[1]] = Math.min(table[k][street[1]], before + street[2]);
      }
    }

    long bestTop = 0, bestBottom = 0;
    for (int v = 0; v < n; v++) {
      if (table[n][v] == FAR) continue;              //@ never
      long top = table[n][v], bottom = n;            //@ corner
      for (int k = 1; k < n; k++) {                  //@ corner
        long more = table[n][v] - table[k][v];       //@ corner
        if (more * bottom <= top * (n - k)) continue;          //@ corner
        top = more;                                  //@ larger
        bottom = n - k;                              //@ larger
      }
      if (bestBottom == 0 || top * bestBottom < bestTop * bottom) {
        bestTop = top;                               //@ best
        bestBottom = bottom;                         //@ best
      }
    }

    if (bestBottom == 0) return new int[0];          //@ none
    long shared = gcd(bestTop, bestBottom);          //@ end
    return new int[] {(int) (bestTop / shared), (int) (bestBottom / shared)};      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> cheapestRing(int n, const vector<vector<int>>& streets) {
  const long long FAR = 4e18;
  vector<vector<long long>> table(n + 1, vector<long long>(n, 0));       //@ begin
  for (int k = 1; k <= n; k++) {
    table[k].assign(n, FAR);                         //@ row
    for (const auto& street : streets) {             //@ row
      long long before = table[k - 1][street[0]];    //@ row
      if (before == FAR) continue;
      table[k][street[1]] = min(table[k][street[1]], before + street[2]);
    }
  }

  long long bestTop = 0, bestBottom = 0;
  for (int v = 0; v < n; v++) {
    if (table[n][v] == FAR) continue;                //@ never
    long long top = table[n][v], bottom = n;         //@ corner
    for (int k = 1; k < n; k++) {                    //@ corner
      long long more = table[n][v] - table[k][v];    //@ corner
      if (more * bottom <= top * (n - k)) continue;  //@ corner
      top = more;                                    //@ larger
      bottom = n - k;                                //@ larger
    }
    if (bestBottom == 0 || top * bestBottom < bestTop * bottom) {
      bestTop = top;                                 //@ best
      bestBottom = bottom;                           //@ best
    }
  }

  if (bestBottom == 0) return {};                    //@ none
  long long shared = gcd(bestTop, bestBottom);       //@ end
  return {int(bestTop / shared), int(bestBottom / shared)};    //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes the smallest total', js: `
function cheapestRing(n, streets) {
  let best = null;
  for (let start = 0; start < n; start++) {
    let drive = Array(n).fill(Infinity), home = null;
    drive[start] = 0;
    for (let k = 1; k <= n && !home; k++) {
      const longer = Array(n).fill(Infinity);
      for (const [a, b, cost] of streets) if (drive[a] + cost < longer[b]) longer[b] = drive[a] + cost;
      drive = longer;
      if (drive[start] < Infinity && (!best || drive[start] < best[0])) best = [drive[start], k];
    }
  }
  if (!best) return [];
  let d = Math.abs(best[0]), e = best[1];
  while (e) [d, e] = [e, d % e];
  return [best[0] / d, best[1] / d];
}
` },
    { name: 'Takes the first ring it finds', js: firstRing },
    { name: 'Starts at corner 0 only', js: changed({ zero: 'Array(n).fill(0).map((_, v) => (v ? Infinity : 0))' }) },
    { name: 'Takes the smallest difference', js: changed({ pick: '<' }) },
    { name: 'Rounds the average down', js: changed({ value: '[Math.floor(best[0] / best[1]), 1]' }) },
    { name: 'Leaves the fraction as it is', js: changed({ value: 'best' }) },
    { name: 'Says 0 if there is no ring', js: changed({ none: '[0, 1]' }) },
    { name: 'Compares with three decimal places', js: changed({ less: 'Math.round((1000 * top) / bottom) < Math.round((1000 * best[0]) / best[1])' }), why: 'Averages that differ by less than a thousandth need rings of more than thirty streets, so no small test can show this.' },
  ],
  mistakes: [
    { title: 'Choosing by the total', text: 'The ring with the smallest total is not the one with the smallest average. A long ring may cost more in all and still less per minute. And once some ring is below 0, the cheapest total does not even exist, as each further round makes it smaller.', wrong: 'Takes the smallest total', shows: { n: 4, streets: [[0, 1, 2], [1, 0, 3], [1, 2, 1], [2, 3, 2], [3, 0, 2]] } },
    { title: 'Starting at corner 0', text: 'No corner need have a way to all the others. Begin with 0 at every corner, as if a free street led to each of them. This adds no ring.', wrong: 'Starts at corner 0 only', shows: { n: 4, streets: [[0, 1, 2], [2, 3, 1], [3, 2, 6]] } },
    { title: 'Mixing up largest and smallest', text: 'For one corner the largest number counts, over the corners the smallest. With the smallest for both, a cheap street in front of the ring gets into the answer.', wrong: 'Takes the smallest difference', shows: { n: 3, streets: [[0, 1, -7], [1, 2, 2], [2, 1, 1]] } },
    { title: 'Halving with decimal numbers', text: 'One can also halve the range in which the average lies. But two averages can differ by as little as one millionth, and in the end a fraction is asked for. Compare by multiplying crosswise, or go from ring to ring.' },
  ],
  questions: [
    { q: 'How do I find the ring itself?', a: 'Take the smallest average away from every street. Then no ring is below 0, and the numbers of the rounds come to rest. Streets whose end is exactly their beginning plus their cost are left, and any ring made of them is a best one.' },
    { q: 'Why may the drive begin anywhere?', a: 'Because the best ring may lie where no single corner leads to. Starting with 0 everywhere is like a new corner with a free street to each other one. Nothing leads back to it, so it adds no ring.' },
    { q: 'What if the streets take different times?', a: 'Then the average is the total cost divided by the total time. The second way still works: take `t` times the minutes of a street away from its cost. The table with exactly k streets does not, as it counts streets.' },
    { q: 'Could the table be kept in two rows?', a: 'Not as it is, since the last row is compared with all rows above. You can fill the table twice, though: first to get the last row, then again row by row while you compare. This needs O(n) memory and twice the time.' },
  ],
  related: ['find-a-negative-circle', 'shortest-path-with-negative-lengths', 'cheapest-way-with-few-stops'],
}
