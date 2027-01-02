const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => (x === Infinity ? '' : `${x}`.replace('-', '−'))
const FIRST = [[0, 1, 4], [3, 2, 2], [0, 2, 5], [1, 3, 2], [3, 4, -2], [2, 1, -3]]
const spots = (lanes) => (lanes.length === FIRST.length && lanes.every(([a, b], i) => a === FIRST[i][0] && b === FIRST[i][1]) ? { pos: [[0, 0.8], [1.4, 1.7], [1.4, 0], [2.8, 0.8], [4, 0.8]] } : {})
const picture = (n, lanes) => ({ nodes: range(0, n), edges: lanes.map(([a, b, use]) => [a, b, text(use)]), ...spots(lanes) })
// Least energy from one village, in rounds over all lanes. Gives the number of rounds as well
function search(n, lanes, start) {
  const best = Array(n).fill(Infinity)
  let rounds = 0
  best[start] = 0
  for (let changed = true; changed; rounds++) { changed = false; for (const [a, b, use] of lanes) if (best[a] + use < best[b]) { best[b] = best[a] + use; changed = true } }
  return { best, rounds }
}
function circles(n, lanes) {
  const high = Array(n).fill(0)
  for (let round = 0; round <= n; round++) { let changed = false; for (const [a, b, use] of lanes) if (high[a] + use < high[b]) { high[b] = high[a] + use; changed = true } if (!changed) return false }
  return true
}
// Villages at some heights. A lane costs the climb and a little more, so no circle can gain
const uses = (r, high, a, b, extra) => Math.max(-10000, Math.min(10000, high[b] - high[a] + r.int(0, extra)))
function valleys(r, n, m, { high, extra, base = [] }) {
  const lanes = base.map(([a, b]) => [a, b, high[b] - high[a]])
  while (lanes.length < m) { const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n; lanes.push([a, b, uses(r, high, a, b, extra)]) }
  return { n, lanes }
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ rounds = 'n', shift = 'use + high[a] - high[b]', back = 'best[v] - high[start] + high[v]', two = '', arrow = '' }) => `
function sumOfEnergy(n, lanes) {
  const high = Array(n).fill(0);
  for (let round = 0; round < ${rounds}; round++) for (const [a, b, use] of lanes) if (high[a] + use < high[b]) high[b] = high[a] + use;
  const least = Math.min(0, ...lanes.slice(0, 5000).map((x) => x[2])), near = Array.from({ length: n }, () => []);
  for (const [a, b, use] of lanes) { near[a].push([b, ${shift}]); ${two} }
  let total = 0;
  for (let start = 0; start < n; start++) {
    const best = Array(n).fill(Infinity), many = Array(n).fill(0), done = Array(n).fill(false);
    best[start] = 0;
    for (;;) {
      let v = -1;
      for (let w = 0; w < n; w++) if (!done[w] && best[w] < Infinity && (v < 0 || best[w] < best[v])) v = w;
      if (v < 0) break;
      done[v] = true;
      total += ${back};
      for (const [w, x] of near[v]) if (!done[w] && best[v] + x < best[w]) { best[w] = best[v] + x; many[w] = many[v] + 1; }
    }
  }
  return total;
}
`

export default {
  rank: 16017,
  title: 'All lengths in a thin network with negative arrows',
  known: ["Johnson's algorithm", 'potentials'],
  also: ['all pairs shortest paths in a sparse graph', 'reweighting edges', 'Bellman-Ford then Dijkstra'],
  level: 'hard',
  parts: { 'shortest-paths': 'all-pairs' },
  tags: ['shortest path', 'heap', 'graph'],
  topics: ['dijkstra-bellman', 'floyd-warshall', 'heaps'],
  about: 'Uphill an electric bus uses energy, downhill it gets some back. Add up the least energy between all pairs of villages.',

  task: [
    'Electric buses drive between mountain villages, numbered from 0 to `n - 1`. The roads are narrow, so all lanes are one-way: `[a, b, use]` in `lanes` leads from `a` to `b` and takes `use` units out of the battery. Downhill the bus charges itself, and then `use` is negative.',
    'No round trip ends with more energy than it began. That would be a miracle. Several lanes may lead from one village to the same other one.',
    'For each pair of different villages think of the trip from the first to the second that uses the least energy. This number can be negative, too. Return the sum over all pairs for which there is a trip. The way there and the way back are two pairs.',
  ],
  call: {
    name: 'sumOfEnergy',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 1200, most: 7 },
      lanes: { type: 'int[][]', label: 'Lanes (from, to, energy)', min: -10000, max: 10000, least: 0, upTo: 2500, most: 9 },
    },
    gives: 'long',
    valid({ n, lanes }) {
      for (const lane of lanes) {
        if (lane.length !== 3) return 'Each lane needs two villages and its energy, such as [0, 2, -5].'
        if (lane[0] < 0 || lane[1] < 0) return 'Villages are numbered from 0.'
        if (lane[0] >= n || lane[1] >= n) return `There is no village ${Math.max(lane[0], lane[1])}. With ${n} villages the last one is ${n - 1}.`
        if (lane[0] === lane[1]) return `A lane leads from village ${lane[0]} to itself.`
      }
      if (circles(n, lanes)) return 'One round trip ends with more energy than it began. That is not allowed.'
    },
  },
  examples: [
    { in: { n: 5, lanes: FIRST }, out: 11, why: 'From 0 the trips use 2, 5, 4 and 2, together 13. From 1 it is 4, 2 and 0, from 2 it is −3, −1 and −3, and from 3 it is −1, 2 and −2. From 4 no lane leads away. 13 + 6 − 7 − 1 = 11.' },
    { in: { n: 4, lanes: [[0, 1, -6], [0, 1, -2], [1, 2, 8]] }, out: 4, why: 'From 0 to 1 the better of the two lanes counts, −6. From 1 to 2 it is 8, and from 0 to 2 it is 2. Village 3 has no lane and adds nothing.' },
    { in: { n: 4, lanes: [[0, 1, 3], [1, 2, -8], [2, 3, 3], [0, 3, 1]] }, out: -14, why: 'From 0 to 3 the trip over all villages uses 3 − 8 + 3 = −2, and that is less than the straight lane with 1. The six pairs use 3, −5, −2, −8, −5 and 3.' },
  ],
  limits: [
    { is: '1 to 1,200 villages', so: 'There are up to 1,438,800 pairs, so each of them may cost only a few steps.' },
    { is: '0 to 2,500 lanes', so: 'That is about two for each village. An algorithm should gain from so few lanes.' },
    { is: 'Each lane uses between -10,000 and 10,000', so: 'A sum can go beyond 2,800,000,000,000 in both directions. It needs 64 bits.', met: ({ lanes }) => lanes.some((x) => x[2] === -10000) },
    { is: 'No round trip gains energy', met: ({ lanes }) => lanes.some((x) => x[2] < 0) },
  ],
  hints: [
    'With no negative lane you would search from each village with a heap, always the nearest one first. Why does that fail as soon as a later lane can make a trip cheaper?',
    'Adding the same number to every lane does not help: trips with many lanes suffer more than short ones. What could you add so that every trip between the same two villages changes by the same amount?',
    'Give each village a height. If a lane counts only what it uses beyond the climb, the heights in between cancel on every trip. Which heights leave no lane below 0?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'lanes with the energy they use', directed: true } },
    *steps({ n, lanes }) {
      const draw = (say, tone = {}, paths = {}, vars = {}) => ({ say, vars, map: { ...picture(n, lanes), tone, paths } })
      yield draw('Five villages and six one-way lanes. From 2 to 1 and from 3 to 4 the bus rolls downhill and gains energy.', {}, { now: [[2, 1], [3, 4]] })
      yield draw('From 0 to 1 the straight lane uses 4.', { now: [0], kept: [1] }, { bad: [[0, 1]] }, { energy: 4 })
      yield draw('Over village 2 it is 5 − 3 = 2, which is less. So the pair 0, 1 counts 2.', { now: [0], kept: [1] }, { good: [[0, 2], [2, 1]] }, { energy: 2 })
      yield draw('The way back is a pair of its own. But no lane leads to village 0, so 1, 0 adds nothing.', { now: [1], bad: [0] })
      yield draw('From 2 to 4 it is −3 + 2 − 2 = −3. Negative numbers are added as well.', { now: [2], kept: [4] }, { good: [[2, 1], [1, 3], [3, 4]] }, { energy: -3 })
      yield draw('Over all pairs with a trip the sum is 11.', {}, {}, { total: 11 })
    },
  },
  hidden: [
    { name: 'One village', in: { n: 1, lanes: [] }, breaks: 'Going wrong without any pair. The sum is 0.' },
    { name: 'A late gain', in: { n: 3, lanes: [[0, 1, 2], [0, 2, 6], [2, 1, -5]] }, breaks: 'Closing village 1 with 2, because it is nearest. The trip over village 2 uses only 1.', catches: ['Searches with a heap as if nothing was negative'] },
    { name: 'Three short or one long', in: { n: 4, lanes: [[0, 1, -3], [1, 2, 1], [2, 3, 1], [0, 3, 1]] }, breaks: 'Adding 3 to every lane. Then the trip with three lanes costs 8 and the straight one 4, but in truth it is −1 against 1.', catches: ['Adds the same number to every lane'] },
    { name: 'Down and up again', in: { n: 3, lanes: [[0, 1, -7], [1, 2, 4]] }, breaks: 'Mixing up what is added and what is taken off. The three trips use −7, −3 and 4, so the sum is −6.', catches: ['Does not take the heights off again', 'Takes the heights off the wrong way round'] },
    { name: 'No way back', in: { n: 3, lanes: [[0, 1, 4], [1, 2, 5]] }, breaks: 'Driving against a one-way lane. Only three of the six pairs have a trip: 4 + 5 + 9.', catches: ['Uses each lane in both directions'] },
    { name: 'The list runs uphill', in: { n: 4, lanes: [[2, 3, -4], [1, 2, -4], [0, 1, 3], [3, 1, 9], [0, 2, -3], [0, 3, -6]] }, breaks: 'Going over the lanes once to find the heights. The lane that lowers village 2 comes after the one that leads on from it.', catches: ['Stops after one round for the heights'] },
    { name: 'Listed from the bottom', in: { n: 4, lanes: [[1, 0, -5], [2, 1, -5], [3, 2, -5], [3, 1, -8], [3, 0, -12]] }, breaks: 'Trusting the heights after a single round. Village 0 is closed with −12 then, but over 2 and 1 the bus gets there with −15.', catches: ['Stops after one round for the heights'] },
    { name: 'Nothing leads on', size: 2500, make: (r, m) => { const n = Math.min(1200, Math.max(3, m >> 1)), half = n >> 1, high = r.list(n, () => r.int(-3000, 3000)); return { n, lanes: range(0, m).map(() => { const a = r.int(0, half - 1), b = r.int(half, n - 1); return [a, b, uses(r, high, a, b, 900)] }) } }, breaks: 'Adding something for pairs without a trip. Every lane ends in a village from which none leads away.' },
    { name: 'Many lanes, few villages', size: 2500, make: (r, m) => { const n = Math.max(3, Math.min(100, m >> 2)), high = r.list(n, () => r.int(-4000, 4000)); return valleys(r, n, m, { high, extra: 1500 }) }, breaks: 'Keeping only one of several lanes, whichever comes last. With 100 villages and 2,500 lanes many of them run side by side.' },
    { name: 'Largest size, by chance', size: 2500, make: 'random', breaks: 'The table of all pairs. It looks at 1,200 stops in between for each of 1.4 million pairs, 1.7 billion times in all.', catches: ['table: python'], near: ['table: js, java, cpp', 'rounds'] },
    { name: 'Largest size, one great circle', size: 2500, make: 'worst', breaks: 'Going over all lanes in rounds from every village. The lanes stand in the list against the direction of travel, so a round gets one village further.', catches: ['rounds: python, cpp', 'table: python'], near: ['rounds: js, java', 'table: js, java, cpp'] },
    { name: 'Largest sum', size: 1200, make: (r, n) => ({ n, lanes: range(1, n).map((v) => [v - 1, v, 10000]) }), want: ({ n }) => (10000 * (n * (n * n - 1))) / 6, breaks: 'Adding up in 32 bits. All lanes lead uphill in one row, and the sum is 2,879,998,000,000.', near: ['table', 'rounds'] },
    { name: 'Smallest sum', size: 1200, make: (r, n) => ({ n, lanes: range(1, n).map((v) => [v - 1, v, -10000]).reverse() }), want: ({ n }) => (-10000 * (n * (n * n - 1))) / 6, breaks: 'Taking too small a number for infinity. One trip alone gains 11,990,000, and all together nearly 2,880 billion.', near: ['table', 'rounds'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(1200, Math.max(3, n >> 1)), high = r.list(size, () => r.int(-4000, 4000)); return valleys(r, size, n, { high, extra: 2000 }) }
    const size = r.int(2, 5), high = r.list(size, () => r.int(-6, 6)), all = r.shuffle(range(0, size).flatMap((a) => range(0, size).filter((b) => b !== a).map((b) => [a, b])))
    return { n: size, lanes: all.slice(0, r.int(1, 8)).map(([a, b]) => [a, b, uses(r, high, a, b, 5)]) }
  },
  worst(m) {
    const n = Math.min(1200, Math.max(3, m >> 1)), high = range(0, n).map((v) => ((v * 37) % 101) * 50), lanes = range(0, n).map((v) => [n - 1 - v, (n - v) % n, high[(n - v) % n] - high[n - 1 - v] + 1])
    for (let i = 0; lanes.length < m; i++) { const a = (i * 7) % n, b = (a + 2 + (i % Math.max(1, n - 3))) % n; lanes.push([a, b === a ? (a + 1) % n : b, 4000 + high[b === a ? (a + 1) % n : b] - high[a]]) }
    return { n, lanes }
  },

  approaches: [
    {
      id: 'rounds',
      name: 'Rounds over all lanes, from every village',
      time: 'O(n² · m)', space: 'O(n)',
      cost: 'One search needs up to n rounds over the m lanes, and there is one search for each village. With 1,200 villages and 2,500 lanes that can be 3.6 billion steps.',
      idea: [
        'Begin in one village with 0 and call all others infinitely far away. Go through the lanes: if the best trip to `a` and then the lane uses less than the best trip to `b` so far, write it down. Repeat this until a round changes nothing.',
        'Negative lanes do no harm here, because nothing is ever called finished too early. Do the same from every village and add up what was reached.',
      ],
      right: 'After `k` rounds no trip with up to `k` lanes is better than what is written down. A best trip never needs to visit a village twice, since no circle gains anything, so it has at most `n - 1` lanes. Then the rounds come to an end.',
      use: 'For one start, or for a few hundred villages. It is the shortest to write and never goes wrong with negative lanes.',
      views: { map: { type: 'graph', label: 'lanes, and the least energy from the start', directed: true } },
      *steps({ n, lanes }) {
        let total = 0
        yield { at: 'begin', say: `A search from each of the ${n} villages, and a total that begins with 0.`, vars: { total }, map: picture(n, lanes) }
        for (let start = 0; start < n; start++) {
          const { best, rounds } = search(n, lanes, start), found = best.filter((x, v) => x < Infinity && v !== start), sum = found.reduce((s, x) => s + x, 0)
          total += sum
          yield { at: ['start', 'rounds', 'add'], say: found.length ? `From ${start}: after ${rounds} rounds nothing changes any more. ${found.length === 1 ? 'One village is' : `${found.length} villages are`} reached, with ${text(sum)} in all.` : `From ${start} no lane leads away, so nothing is added.`, vars: { start, total }, map: { ...picture(n, lanes), notes: best.map(text), tone: { now: [start], pair: range(0, n).filter((v) => v !== start && best[v] < Infinity) } } }
        }
        yield { at: 'end', say: `Every village was a start once. The sum is ${text(total)}.`, vars: { total }, map: { ...picture(n, lanes), notes: [], tone: {} } }
        return total
      },
      code: {
        python: `
def sum_of_energy(n, lanes):
    total = 0                                        #@ begin
    for start in range(n):
        best = [float("inf")] * n                    #@ start
        best[start] = 0                              #@ start
        changed = True
        while changed:                               #@ rounds
            changed = False
            for a, b, use in lanes:                  #@ rounds
                if best[a] + use < best[b]:          #@ rounds
                    best[b] = best[a] + use
                    changed = True
        total += sum(x for x in best if x < float("inf"))      #@ add
    return total                                     #@ end
`,
        js: `
function sumOfEnergy(n, lanes) {
  let total = 0;                                     //@ begin
  for (let start = 0; start < n; start++) {
    const best = Array(n).fill(Infinity);            //@ start
    best[start] = 0;                                 //@ start
    let changed = true;
    while (changed) {                                //@ rounds
      changed = false;
      for (const [a, b, use] of lanes) {             //@ rounds
        if (best[a] + use < best[b]) {               //@ rounds
          best[b] = best[a] + use;
          changed = true;
        }
      }
    }
    for (const x of best) if (x < Infinity) total += x;        //@ add
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = Integer.MAX_VALUE;

  static long sumOfEnergy(int n, int[][] lanes) {
    long total = 0;                                  //@ begin
    for (int start = 0; start < n; start++) {
      int[] best = new int[n];                       //@ start
      Arrays.fill(best, FAR);                        //@ start
      best[start] = 0;                               //@ start
      boolean changed = true;
      while (changed) {                              //@ rounds
        changed = false;
        for (int[] lane : lanes) {                   //@ rounds
          int a = lane[0], b = lane[1], use = lane[2];
          if (best[a] < FAR && best[a] + use < best[b]) {      //@ rounds
            best[b] = best[a] + use;
            changed = true;
          }
        }
      }
      for (int x : best) if (x < FAR) total += x;    //@ add
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

long long sumOfEnergy(int n, const vector<vector<int>>& lanes) {
  const int FAR = INT_MAX;
  long long total = 0;                               //@ begin
  for (int start = 0; start < n; start++) {
    vector<int> best(n, FAR);                        //@ start
    best[start] = 0;                                 //@ start
    bool changed = true;
    while (changed) {                                //@ rounds
      changed = false;
      for (const auto& lane : lanes) {               //@ rounds
        int a = lane[0], b = lane[1], use = lane[2];
        if (best[a] < FAR && best[a] + use < best[b]) {        //@ rounds
          best[b] = best[a] + use;
          changed = true;
        }
      }
    }
    for (int x : best) if (x < FAR) total += x;      //@ add
  }
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'table',
      name: 'A table, and one village more in between',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'For each of 1,200 stops in between all pairs are looked at, which makes 1.7 billion looks. It does not matter to the table that there are so few lanes.',
      idea: [
        'Make a table with a row and a column for each village. At first it holds only the lanes, the best one where several lead the same way.',
        'Then allow the villages as stops in between, one after the other. With `stop` allowed, a trip from `a` to `b` may go over it: compare what the table says with the entry from `a` to `stop` plus the one from `stop` to `b`.',
      ],
      right: 'After the first `k` villages each entry is the least energy of all trips that stop only there. A trip over the next one splits at it into two parts that stop only at earlier ones, and both are in the table. Without gaining circles nobody needs the same stop twice.',
      use: 'For up to a few hundred villages, or for networks with very many lanes. Negative lanes are fine.',
      views: { map: { type: 'graph', label: 'lanes with the energy they use', directed: true }, best: { type: 'grid', label: 'least energy: from the row to the column' } },
      *steps({ n, lanes }) {
        const best = range(0, n).map((a) => range(0, n).map((b) => (a === b ? 0 : Infinity)))
        const draw = (at, say, vars, cells = [], tone = {}) => ({ at, say, vars, map: { ...picture(n, lanes), tone }, best: { rows: best.map((row) => row.map(text)), top: range(0, n), left: range(0, n), tone: { now: cells } } })
        for (const [a, b, use] of lanes) if (use < best[a][b]) best[a][b] = use
        yield draw('lanes', 'The table with single lanes only. An empty field means that no trip is known.', {})
        for (let stop = 0; stop < n; stop++) {
          const cells = []
          for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (best[a][stop] + best[stop][b] < best[a][b]) { best[a][b] = best[a][stop] + best[stop][b]; cells.push([a, b]) }
          yield draw(['stop', ...(cells.length ? ['better'] : [])], `Now trips may also go over ${stop}. ${cells.length ? `That makes ${cells.length === 1 ? 'one entry' : `${cells.length} entries`} better: ${cells.slice(0, 4).map(([a, b]) => `${a} to ${b} with ${text(best[a][b])}`).join(', ')}${cells.length > 4 ? ' and more' : ''}.` : 'Nothing gets better.'}`, { stop }, cells, { now: [stop] })
        }
        const total = best.flat().filter((x) => x < Infinity).reduce((s, x) => s + x, 0)
        yield draw('end', `All villages are allowed as stops. The entries add up to ${text(total)}.`, { total })
        return total
      },
      code: {
        python: `
def sum_of_energy(n, lanes):
    best = [[float("inf")] * n for _ in range(n)]    #@ lanes
    for v in range(n):
        best[v][v] = 0                               #@ lanes
    for a, b, use in lanes:
        best[a][b] = min(best[a][b], use)            #@ lanes

    for stop in range(n):
        onward = best[stop]                          #@ stop
        for row in best:                             #@ stop
            first = row[stop]
            if first < float("inf"):
                for b in range(n):
                    if first + onward[b] < row[b]:
                        row[b] = first + onward[b]   #@ better

    total = sum(x for row in best for x in row if x < float("inf"))    #@ end
    return total                                     #@ end
`,
        js: `
function sumOfEnergy(n, lanes) {
  const best = Array.from({ length: n }, () => Array(n).fill(Infinity));         //@ lanes
  for (let v = 0; v < n; v++) best[v][v] = 0;        //@ lanes
  for (const [a, b, use] of lanes) {
    best[a][b] = Math.min(best[a][b], use);          //@ lanes
  }

  for (let stop = 0; stop < n; stop++) {
    const onward = best[stop];                       //@ stop
    for (const row of best) {                        //@ stop
      const first = row[stop];
      if (first === Infinity) continue;
      for (let b = 0; b < n; b++) {
        if (first + onward[b] < row[b]) {
          row[b] = first + onward[b];                //@ better
        }
      }
    }
  }

  let total = 0;                                     //@ end
  for (const row of best) for (const x of row) if (x < Infinity) total += x;     //@ end
  return total;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = 1_000_000_000;

  static long sumOfEnergy(int n, int[][] lanes) {
    int[][] best = new int[n][n];                    //@ lanes
    for (int v = 0; v < n; v++) {
      Arrays.fill(best[v], FAR);                     //@ lanes
      best[v][v] = 0;                                //@ lanes
    }
    for (int[] lane : lanes) {
      best[lane[0]][lane[1]] = Math.min(best[lane[0]][lane[1]], lane[2]);        //@ lanes
    }

    for (int stop = 0; stop < n; stop++) {
      int[] onward = best[stop];                     //@ stop
      for (int[] row : best) {                       //@ stop
        int first = row[stop];
        if (first == FAR) continue;
        for (int b = 0; b < n; b++) {
          if (onward[b] < FAR && first + onward[b] < row[b]) {
            row[b] = first + onward[b];              //@ better
          }
        }
      }
    }

    long total = 0;                                  //@ end
    for (int[] row : best) for (int x : row) if (x < FAR) total += x;  //@ end
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long sumOfEnergy(int n, const vector<vector<int>>& lanes) {
  const int FAR = 1000000000;
  vector<vector<int>> best(n, vector<int>(n, FAR));  //@ lanes
  for (int v = 0; v < n; v++) best[v][v] = 0;        //@ lanes
  for (const auto& lane : lanes) {
    best[lane[0]][lane[1]] = min(best[lane[0]][lane[1]], lane[2]);     //@ lanes
  }

  for (int stop = 0; stop < n; stop++) {
    vector<int> onward = best[stop];                 //@ stop
    for (auto& row : best) {                         //@ stop
      int first = row[stop];
      if (first == FAR) continue;
      for (int b = 0; b < n; b++) {
        if (onward[b] < FAR && first + onward[b] < row[b]) {
          row[b] = first + onward[b];                //@ better
        }
      }
    }
  }

  long long total = 0;                               //@ end
  for (auto& row : best) for (int x : row) if (x < FAR) total += x;    //@ end
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'heights',
      name: 'Heights that leave nothing negative',
      time: 'O(n · m log n)', space: 'O(n + m)',
      cost: 'The heights cost at most n rounds over the lanes, once. After that 1,200 searches with a heap look at 2,500 lanes each: 3 million looks instead of billions.',
      idea: [
        'The quick search with a heap needs lanes that use 0 or more. So measure them differently. Give each village a height, and count for a lane from `a` to `b` only what it uses **beyond** the climb: `use + high[a] - high[b]`.',
        'On a whole trip the heights in between cancel. What is left is the true energy, plus the height of the first village, minus the height of the last one. That is the same for every trip between these two, so the best trip stays the best.',
        'Fitting heights come from the slow method, done once. Begin with 0 everywhere and go over the lanes until nothing changes: `high[b]` may not be larger than `high[a] + use`. Then search from each village and take the heights off again.',
      ],
      right: [
        'When no round changes anything, `high[b] <= high[a] + use` holds for every lane. That is the same as saying that the new number of the lane is at least 0, which is all the search with a heap asks for. The rounds come to an end because no circle gains.',
        'A trip over `a`, `b`, `c` counts `use + high[a] - high[b]` and then `use + high[b] - high[c]`. The height of `b` is added once and taken off once. So the order of all trips between the same two villages does not change.',
      ],
      use: 'For all pairs in a network with few lanes, and whenever many searches run on a map with negative lengths. The heights are needed only once.',
      views: { map: { type: 'graph', label: 'lanes, with a number beside each village', directed: true } },
      *steps({ n, lanes }) {
        const high = Array(n).fill(0)
        let total = 0
        const draw = (at, say, vars, now = [], tone = {}, paths = {}, shown = lanes) => ({ at, say, vars, map: { ...picture(n, shown), notes: now.map(text), tone, paths } })
        yield draw('zero', 'Every village begins with the height 0. The lanes still show the true energy.', {}, high)
        for (let round = 1, more = true; more; round++) {
          const old = [...high]
          more = false
          for (const [a, b, use] of lanes) if (high[a] + use < high[b]) { high[b] = high[a] + use; more = true }
          const lower = range(0, n).filter((v) => high[v] < old[v])
          yield draw(['rounds', ...(more ? ['lower'] : [])], more ? `Round ${round}: a lane may not lead to more than height plus energy. So ${lower.map((v) => `${v} goes down to ${text(high[v])}`).join(', ')}.` : `Round ${round} changes nothing. Now every lane fits the heights.`, {}, high, { now: lower })
        }
        const shifted = lanes.map(([a, b, use]) => [a, b, use + high[a] - high[b]])
        yield draw('shift', 'Count for each lane only what it uses beyond the climb. No number is negative any more.', {}, high, {}, { good: lanes.map((x) => x.slice(0, 2)) }, shifted)
        for (let start = 0; start < n; start++) {
          const { best } = search(n, shifted, start), found = range(0, n).filter((v) => v !== start && best[v] < Infinity), parts = found.map((v) => best[v] - high[start] + high[v]), sum = parts.reduce((s, x) => s + x, 0)
          total += sum
          yield draw(['start', 'take', 'back'], found.length ? `Search from ${start} with the new numbers. With the heights off again ${found.length === 1 ? `village ${found[0]} uses ${text(parts[0])}` : `it is ${parts.map(text).join(', ')} for ${found.join(', ')}`}, in all ${text(sum)}.` : `From ${start} no lane leads away, so nothing is added.`, { start, total }, best, { now: [start], pair: found }, {}, shifted)
        }
        yield draw('end', `All searches are done. The sum of the true energies is ${text(total)}.`, { total }, high)
        return total
      },
      code: {
        python: `
import heapq


def sum_of_energy(n, lanes):
    high = [0] * n                                   #@ zero
    changed = True
    while changed:                                   #@ rounds
        changed = False
        for a, b, use in lanes:                      #@ rounds
            if high[a] + use < high[b]:              #@ rounds
                high[b] = high[a] + use              #@ lower
                changed = True                       #@ lower

    near = [[] for _ in range(n)]
    for a, b, use in lanes:
        near[a].append((b, use + high[a] - high[b])) #@ shift

    total = 0
    for start in range(n):
        best = [float("inf")] * n                    #@ start
        best[start] = 0                              #@ start
        heap = [start]                               # energy * n + village, as one number
        while heap:
            energy, v = divmod(heapq.heappop(heap), n)         #@ take
            if energy > best[v]:
                continue
            total += energy - high[start] + high[v]  #@ back
            for w, more in near[v]:
                if energy + more < best[w]:
                    best[w] = energy + more
                    heapq.heappush(heap, (energy + more) * n + w)
    return total                                     #@ end
`,
        js: `
// A small heap of pairs, the least energy on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function sumOfEnergy(n, lanes) {
  const high = Array(n).fill(0);                     //@ zero
  let changed = true;
  while (changed) {                                  //@ rounds
    changed = false;
    for (const [a, b, use] of lanes) {               //@ rounds
      if (high[a] + use < high[b]) {                 //@ rounds
        high[b] = high[a] + use;                     //@ lower
        changed = true;                              //@ lower
      }
    }
  }

  const near = Array.from({ length: n }, () => []);
  for (const [a, b, use] of lanes) {
    near[a].push([b, use + high[a] - high[b]]);      //@ shift
  }

  let total = 0;
  for (let start = 0; start < n; start++) {
    const best = Array(n).fill(Infinity), heap = [[0, start]]; //@ start
    best[start] = 0;                                 //@ start
    while (heap.length) {
      const [energy, v] = takeLeast(heap);           //@ take
      if (energy > best[v]) continue;
      total += energy - high[start] + high[v];       //@ back
      for (const [w, more] of near[v]) {
        if (energy + more >= best[w]) continue;
        best[w] = energy + more;
        add(heap, [best[w], w]);
      }
    }
  }
  return total;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long sumOfEnergy(int n, int[][] lanes) {
    int[] high = new int[n];                         //@ zero
    boolean changed = true;
    while (changed) {                                //@ rounds
      changed = false;
      for (int[] lane : lanes) {                     //@ rounds
        int a = lane[0], b = lane[1];
        if (high[a] + lane[2] < high[b]) {           //@ rounds
          high[b] = high[a] + lane[2];               //@ lower
          changed = true;                            //@ lower
        }
      }
    }

    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] lane : lanes) {
      int a = lane[0], b = lane[1];
      near.get(a).add(new int[] {b, lane[2] + high[a] - high[b]});     //@ shift
    }

    long total = 0;
    for (int start = 0; start < n; start++) {
      int[] best = new int[n];                       //@ start
      Arrays.fill(best, Integer.MAX_VALUE);          //@ start
      best[start] = 0;                               //@ start
      PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
      heap.add(new int[] {0, start});
      while (!heap.isEmpty()) {
        int[] top = heap.poll();                     //@ take
        int energy = top[0], v = top[1];             //@ take
        if (energy > best[v]) continue;
        total += energy - high[start] + high[v];     //@ back
        for (int[] lane : near.get(v)) {
          if (energy + lane[1] >= best[lane[0]]) continue;
          best[lane[0]] = energy + lane[1];
          heap.add(new int[] {energy + lane[1], lane[0]});
        }
      }
    }
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long sumOfEnergy(int n, const vector<vector<int>>& lanes) {
  vector<int> high(n, 0);                            //@ zero
  bool changed = true;
  while (changed) {                                  //@ rounds
    changed = false;
    for (const auto& lane : lanes) {                 //@ rounds
      int a = lane[0], b = lane[1];
      if (high[a] + lane[2] < high[b]) {             //@ rounds
        high[b] = high[a] + lane[2];                 //@ lower
        changed = true;                              //@ lower
      }
    }
  }

  vector<vector<pair<int, int>>> near(n);
  for (const auto& lane : lanes) {
    int a = lane[0], b = lane[1];
    near[a].push_back({b, lane[2] + high[a] - high[b]});       //@ shift
  }

  long long total = 0;
  for (int start = 0; start < n; start++) {
    vector<int> best(n, INT_MAX);                    //@ start
    best[start] = 0;                                 //@ start
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
    heap.push({0, start});
    while (!heap.empty()) {
      auto [energy, v] = heap.top();                 //@ take
      heap.pop();                                    //@ take
      if (energy > best[v]) continue;
      total += energy - high[start] + high[v];       //@ back
      for (auto [w, more] : near[v]) {
        if (energy + more >= best[w]) continue;
        best[w] = energy + more;
        heap.push({best[w], w});
      }
    }
  }
  return total;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Searches with a heap as if nothing was negative', js: changed({ shift: 'use', back: 'best[v]' }) },
    { name: 'Adds the same number to every lane', js: changed({ shift: 'use - least', back: 'best[v] + least * many[v]' }) },
    { name: 'Does not take the heights off again', js: changed({ back: 'best[v]' }) },
    { name: 'Takes the heights off the wrong way round', js: changed({ back: 'best[v] + high[start] - high[v]' }) },
    { name: 'Stops after one round for the heights', js: changed({ rounds: '1' }) },
    { name: 'Uses each lane in both directions', js: changed({ two: 'near[b].push([a, Math.abs(use + high[a] - high[b])]);' }) },
  ],
  mistakes: [
    { title: 'Trusting the heap with negative lanes', text: 'The search calls a village finished when it comes out of the heap. A negative lane that is found later could still make the trip better, and then it is too late.', wrong: 'Searches with a heap as if nothing was negative', shows: { n: 3, lanes: [[0, 1, 1], [0, 2, 3], [2, 1, -4]] } },
    { title: 'Lifting all lanes by the same number', text: 'If each lane gets 5 more, a trip with four lanes grows by 20 and a straight one by 5. The order of the trips changes. Heights change all trips between two villages alike.', wrong: 'Adds the same number to every lane', shows: { n: 3, lanes: [[0, 1, -2], [1, 2, -2], [0, 2, -3]] } },
    { title: 'Giving back the new numbers', text: 'What the search finds is measured against the heights. The true energy is `best[v] - high[start] + high[v]`. It helps to check it with a single lane.', wrong: 'Does not take the heights off again', shows: { n: 2, lanes: [[0, 1, -4]] } },
    { title: 'Turning the signs round', text: 'The start was added and the goal taken off, so the start goes off and the goal comes back. The other way round the error doubles.', wrong: 'Takes the heights off the wrong way round', shows: { n: 2, lanes: [[1, 0, -3]] } },
  ],
  questions: [
    { q: 'Do I need an extra village that leads to all others?', a: 'Books often add one, with lanes that use 0. Beginning with height 0 everywhere is the same after its first round, and nothing has to be added to the map.' },
    { q: 'When is the table the better choice?', a: 'When there are very many lanes. With close to n² of them the searches with a heap do more work than the table, and the table is three short loops without a heap.' },
    { q: 'What do the heights mean?', a: 'For each village the height is the least energy of any trip that ends there, and 0 if all trips use energy. They are not real metres, but every lane fits to them.' },
    { q: 'My sum is right although I forgot to take the heights off. Why?', a: 'Then every village can be reached from every other one. Each height is added as often as it is taken off, and the sum does not notice. As soon as one pair has no trip, it comes out wrong.' },
    { q: 'How would I notice a round trip that gains?', a: 'The rounds for the heights would never end. If the round number n still changes something, there is such a circle, and then no least energy exists.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'shortest-path-with-negative-lengths', 'times-that-respect-all-distances', 'shortest-path-in-a-weighted-graph'],
}
