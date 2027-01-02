const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const span = (a, b) => (a === b ? `stage ${a}` : `the stages ${a} to ${b}`)
const open = (x) => (x === Infinity ? '' : x)
// Lowest prices in a small case, offer by offer until nothing changes
function slowly(n, start, outward, inward) {
  const cost = Array(n).fill(Infinity)
  cost[start] = 0
  for (let changed = true; changed;) {
    changed = false
    const pay = (a, b, price) => { if (cost[a] + price < cost[b]) { cost[b] = cost[a] + price; changed = true } }
    for (const [v, left, right, price] of outward) for (let x = left; x <= right; x++) pay(v, x, price)
    for (const [v, left, right, price] of inward) for (let x = left; x <= right; x++) pay(x, v, price)
  }
  return cost
}
// Offers by chance: a stage, a range and a price
function anyOffers(r, n, count, most, wide = n) {
  return r.list(count, () => { const a = r.int(0, n - 1), b = Math.min(n - 1, a + r.int(0, wide - 1)); return [r.int(0, n - 1), a, b, r.int(1, most)] })
}
const half = (m) => Math.max(1, Math.floor(m / 2))
// The best solution with some lines changed, for the wrong answers
const changed = ({ up = 'i >= size ? i : i + 2 * size', over = 'right + size + 1', parts = '', more = '', sum = 'paid + price', none = '-1' }) => `
function cheapestRides(n, start, outward, inward) {
  let size = 1;
  while (size < n) size *= 2;
  const near = Array.from({ length: 3 * size }, () => []), up = (i) => (${up});
  for (let i = 1; i < size; i++) for (const kid of [2 * i, 2 * i + 1]) { near[i].push([kid, 0]); near[up(kid)].push([up(i), 0]); }
  const parts = (left, right) => {
    ${parts}
    const found = [];
    for (let lo = left + size, hi = ${over}; lo < hi; lo >>= 1, hi >>= 1) { if (lo & 1) found.push(lo++); if (hi & 1) found.push(--hi); }
    return found;
  };
  const out = (v, left, right, price) => { for (const i of parts(left, right)) near[size + v].push([i, price]); };
  const back = (v, left, right, price) => { for (const i of parts(left, right)) near[up(i)].push([size + v, price]); };
  for (const [v, left, right, price] of outward) out(v, left, right, price);
  for (const [v, left, right, price] of inward) back(v, left, right, price);
  ${more}
  const cost = Array(3 * size).fill(Infinity), heap = [[0, size + start]];
  cost[size + start] = 0;
  while (heap.length) {
    const [paid, a] = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (let kid; (kid = 2 * i + 1) < heap.length; i = kid) {
        if (kid + 1 < heap.length && heap[kid + 1][0] < heap[kid][0]) kid++;
        if (heap[kid][0] >= last[0]) break;
        heap[i] = heap[kid];
      }
      heap[i] = last;
    }
    if (paid > cost[a]) continue;
    for (const [b, price] of near[a]) {
      const total = ${sum};
      if (total >= cost[b]) continue;
      cost[b] = total;
      let i = heap.push(null) - 1;
      for (let top; i && heap[(top = (i - 1) >> 1)][0] > total; i = top) heap[i] = heap[top];
      heap[i] = [total, b];
    }
  }
  return cost.slice(size, size + n).map((x) => (x < Infinity ? x : ${none}));
}
`

export default {
  rank: 16020,
  title: 'Arrows to whole ranges',
  also: ['segment tree graph', 'shortest path with edges to an interval', 'Dijkstra on a segment tree'],
  level: 'very hard',
  sections: ['range-queries', 'graph-search'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['shortest path', 'segment tree', 'heap', 'graph'],
  topics: ['dijkstra-bellman', 'segment-trees', 'graphs'],
  about: 'Boat tickets on a river: one price takes you from a stage to any stage of a whole stretch, or from a whole stretch to one stage. How cheap is each trip?',

  task: [
    'Along a river lie `n` landing stages in a row, numbered from 0. The boats sell two kinds of tickets, and each ticket can be bought as often as you like. An entry `[v, left, right, price]` of `outward` takes you from stage `v` to **any one** stage from `left` to `right`, both included.',
    'An entry `[v, left, right, price]` of `inward` is the other way round: with it you ride from any one stage from `left` to `right` to stage `v`. You may board on the way up or down the river, and `v` may lie inside the stretch itself.',
    'You stand at stage `start` and have paid nothing. Return for every stage the lowest sum of prices that brings you there, and -1 for a stage that no tickets lead to. For `start` itself this is 0.',
  ],
  call: {
    name: 'cheapestRides',
    takes: {
      n: { type: 'int', label: 'Landing stages', min: 1, max: 40000, most: 8 },
      start: { type: 'int', label: 'You start at', min: 0, max: 39999, most: 7 },
      outward: { type: 'int[][]', label: 'From one to a stretch', min: 0, max: 1000000000, least: 0, upTo: 20000, most: 4 },
      inward: { type: 'int[][]', label: 'From a stretch to one', min: 0, max: 1000000000, least: 0, upTo: 20000, most: 4 },
    },
    gives: 'long[]',
    valid({ n, start, outward, inward }) {
      if (start >= n) return `There is no stage ${start}. With ${n} stages the last one is ${n - 1}.`
      for (const ticket of [...outward, ...inward]) {
        if (ticket.length !== 4) return 'Each ticket needs a stage, the two ends of the stretch and a price, such as [2, 0, 4, 15].'
        const [v, left, right, price] = ticket
        if (v >= n || right >= n) return `There is no stage ${Math.max(v, right)}. With ${n} stages the last one is ${n - 1}.`
        if (left > right) return `The stretch from ${left} to ${right} runs backwards. Name its lower end first.`
        if (price < 1) return 'Each ticket costs at least 1.'
      }
    },
  },
  examples: [
    { in: { n: 8, start: 3, outward: [[3, 4, 7, 9], [5, 0, 2, 1]], inward: [[5, 2, 6, 2], [7, 0, 1, 3]] }, out: [3, 3, 3, 0, 9, 2, 9, 6], why: 'Stage 3 lies in the stretch from 2 to 6, so stage 5 costs 2. From there 0, 1 and 2 cost 1 more. From 0 or 1 you reach stage 7 for 3 more, 6 in all. The ticket for 9 is the best one only for 4 and 6.' },
    { in: { n: 5, start: 1, outward: [[1, 0, 1, 9]], inward: [[3, 0, 3, 2], [2, 4, 4, 1]] }, out: [9, 0, -1, 2, -1], why: 'Stage 2 can only be reached from stage 4, and no ticket leads to 4.' },
    { in: { n: 4, start: 0, outward: [[0, 1, 3, 6]], inward: [[2, 0, 1, 4], [3, 2, 2, 1]] }, out: [0, 6, 4, 5], why: 'The ticket for 6 leads to 1, 2 and 3. But stage 2 is cheaper for 4, and from there stage 3 costs 1 more.' },
  ],
  limits: [
    { is: '1 to 40,000 stages' },
    { is: '0 to 20,000 tickets of each kind', so: 'A ticket can stand for 40,000 arrows. Written out, that is up to 1.6 billion arrows, too many for the memory.' },
    { is: 'A ticket costs 1 to 1,000,000,000', met: ({ outward, inward }) => [...outward, ...inward].some((x) => x[3] === 1000000000), so: 'Three dear tickets are more than fits into 32 bits. Count with 64 bits.' },
  ],
  hints: [
    'A stretch of 30,000 stages is long, but it can be put together from a few ready-made pieces. Which pieces would you prepare?',
    'Think of a branch of a tree as a place of its own, from which you get to each stage below it for free. Where does an outward ticket lead then?',
    'For an inward ticket it is the other way: from a stage you have to get to the branches above it for free. What goes wrong if one tree has free arrows in both directions?',
  ],
  asks: {
    views: { river: { type: 'row', label: 'lowest price for each stage so far' }, tickets: { type: 'map', label: 'tickets' } },
    *steps({ n, start, outward, inward }) {
      const cost = Array(n).fill(Infinity), names = [...outward.map(([v, l, r, p]) => [`${v} to ${l}-${r}`, p]), ...inward.map(([v, l, r, p]) => [`${l}-${r} to ${v}`, p])]
      const draw = (say, tone = {}, used) => ({ say, river: { cells: cost.map(open), tone }, tickets: { pairs: names, tone: used === undefined ? {} : { now: [names[used][0]] } } })
      cost[start] = 0
      yield draw('You stand at stage 3. The first two tickets lead from one stage to a stretch, the other two from a stretch to one stage.', { now: [3] })
      cost[5] = 2
      yield draw('Stage 3 lies between 2 and 6, so you may use this ticket. It brings you to stage 5 for 2.', { pair: range(2, 7).filter((x) => x !== 5), now: [5] }, 2)
      for (const x of [0, 1, 2]) cost[x] = 3
      yield draw('From stage 5 you can ride to any one of 0, 1 and 2 for 1 more.', { pair: [5], now: [0, 1, 2] }, 1)
      cost[7] = 6
      yield draw('From 0 or 1 to stage 7 it is 3 more, 6 in all.', { pair: [0, 1], now: [7] }, 3)
      for (const x of [4, 6]) cost[x] = 9
      yield draw('For 9 you can also ride straight from 3 to any stage from 4 to 7. That is good for 4 and 6 only.', { pair: [3], now: [4, 6] }, 0)
      yield draw('These are the lowest prices, and the row is the answer.', { good: range(0, 8) })
    },
  },
  hidden: [
    { name: 'A single stage', in: { n: 1, start: 0, outward: [], inward: [] }, breaks: 'Building a tree for one stage. The answer is a list with one 0.' },
    { name: 'A ticket to the own stretch', in: { n: 3, start: 1, outward: [[1, 0, 2, 5]], inward: [[1, 0, 2, 4]] }, breaks: 'Paying for the start. You are there already, although two tickets lead back to it.' },
    { name: 'The last stage of the stretch', in: { n: 6, start: 0, outward: [[0, 2, 4, 3]], inward: [[5, 1, 4, 2]] }, breaks: 'Leaving out the right end. Stage 4 belongs to both stretches.', catches: ['Leaves out the right end'] },
    { name: 'The middle of the stretch', in: { n: 7, start: 6, outward: [[6, 1, 5, 2]], inward: [[0, 2, 4, 1]] }, breaks: 'Looking at the two ends only. The stages 2, 3 and 4 in the middle can be reached and used as well.', catches: ['Uses the ends of a stretch only'] },
    { name: 'No way back', in: { n: 4, start: 2, outward: [[0, 1, 2, 1]], inward: [[3, 0, 1, 1]] }, breaks: 'Using a ticket against its direction. Both lead somewhere, but none can be boarded at stage 2.', catches: ['Uses tickets in both directions'] },
    { name: 'Dear tickets', in: { n: 4, start: 0, outward: [[0, 1, 1, 1000000000], [2, 3, 3, 1000000000]], inward: [[2, 1, 1, 1000000000]] }, breaks: 'Sums in 32 bits. Stage 3 costs 3,000,000,000.', catches: ['Counts in 32 bits'] },
    { name: 'The first ticket comes last', in: { n: 4, start: 0, outward: [[1, 2, 3, 1]], inward: [[1, 0, 0, 2]] }, breaks: 'Going through the tickets only once. The outward ticket is of use only after the inward one.', catches: ['Goes over the tickets once'] },
    { name: 'A branch is no gift', in: { n: 8, start: 4, outward: [[4, 0, 0, 8]], inward: [[7, 6, 6, 1]] }, breaks: 'Free arrows up and down in the same tree. Then every stage would be free from everywhere.', catches: ['One tree for both directions'] },
    { name: 'Largest size, by chance', size: 40000, make: 'random', breaks: 'Going over each stretch stage by stage. A stretch has more than 10,000 stages on the average.', catches: ['rounds: js, python, java', 'Uses the ends of a stretch only'], near: ['rounds: cpp'] },
    { name: 'Largest size, the whole river', size: 40000, make: (r, m) => { const n = Math.min(40000, Math.max(2, m)); return { n, start: r.int(0, n - 1), outward: r.list(half(m), () => [r.int(0, n - 1), 0, n - 1, r.int(1, 1000000000)]), inward: r.list(half(m), () => [r.int(0, n - 1), 0, n - 1, r.int(1, 1000000000)]) } }, breaks: 'Writing out the arrows. Each ticket is good for all stages, so there are 1.6 billion of them.', catches: ['rounds'] },
    { name: 'Largest size, step by step', size: 40000, make: (r, m) => { const n = Math.min(40000, Math.max(3, m)), price = () => r.int(1, 1000); return { n, start: 0, outward: range(0, half(m)).map((i) => n - 2 - 2 * i).filter((a) => a >= 0).map((a) => [a, a + 1, Math.min(n - 1, a + 3), price()]), inward: range(0, half(m)).map((i) => n - 1 - 2 * i).filter((a) => a >= 1).map((a) => [a, Math.max(0, a - 3), a - 1, price()]) } }, breaks: 'Going over all tickets in rounds. They are listed from the far end, and each stretch is short, so thousands of rounds are needed.', catches: ['rounds'] },
    { name: 'Largest size, half is cut off', size: 40000, make: (r, m) => { const n = Math.min(40000, Math.max(4, m)), cut = Math.floor(n / 2); return { n, start: 0, outward: range(0, half(m)).map((i) => cut - 2 - (i % (cut - 1))).map((a) => [a, a + 1, Math.min(cut - 1, a + 3), r.int(1, 1000000000)]), inward: anyOffers(r, n - cut, half(m), 1000000000).map(([v, a, b, p]) => [v + cut, a + cut, b + cut, p]) } }, breaks: 'Giving back 0 or a large number for stages out of reach. The upper half of the river has tickets only within itself.', catches: ['rounds', 'Says 0 for stages out of reach'] },
    { name: 'Largest cost', size: 40000, make: (r, m) => { const n = Math.min(40000, Math.max(3, m)); return { n, start: 0, outward: range(0, n - 1).filter((a) => a % 2 === 0).map((a) => [a, a + 1, a + 1, 1000000000]), inward: range(1, n).filter((a) => a % 2 === 0).map((a) => [a, a - 1, a - 1, 1000000000]) } }, want: ({ n }) => range(0, n).map((v) => v * 1000000000), breaks: 'Sums in 32 bits. Each stage can only be reached over the one before, and the last costs 39,999,000,000,000.', catches: ['rounds: js, python', 'Counts in 32 bits'], near: ['rounds: java, cpp'] },
  ],
  random(r, n) {
    if (n) { const m = half(n), outward = anyOffers(r, n, m, 1000000000), start = r.int(0, n - 1); outward[0] = [start, 0, n - 1, 1000000000]; return { n, start, outward, inward: anyOffers(r, n, m, 1000000000) } }
    const few = r.int(4, 8), start = r.int(0, few - 1), outward = anyOffers(r, few, r.int(1, 4), 9), inward = anyOffers(r, few, r.int(1, 4), 9)
    if (r.chance(0.6)) outward[0][0] = start
    return { n: few, start, outward, inward }
  },
  worst: (n) => ({ n, start: 0, outward: range(0, half(n)).map((i) => [(i * 7) % n, Math.floor((i * n) / (2 * half(n))), n - 1 - (i % Math.max(1, Math.floor(n / 3))), 1 + (i % 50)]).map(([v, a, b, p]) => [v, Math.min(a, b), Math.max(a, b), p]), inward: range(0, half(n)).map((i) => [(i * 5) % n, 1 + (i % Math.max(1, Math.floor(n / 3))), n - 1, 1 + (i % 30)]).map(([v, a, b, p]) => [v, Math.min(a, b), b, p]) }),

  approaches: [
    {
      id: 'rounds',
      name: 'Every ticket, every stage, in rounds',
      time: 'O(r · q · n)', space: 'O(n)', growth: false,
      cost: 'Here q is the number of tickets and r the number of rounds. One round looks at up to 40,000 stages for each of 40,000 tickets, 1.6 billion looks. In bad cases thousands of rounds are needed.',
      idea: [
        'Keep the lowest price found so far for each stage. Take a ticket and go through its stretch: an outward ticket may make each stage of it cheaper, an inward ticket may make its one stage cheaper.',
        'Go through all tickets again and again. When a whole round changes nothing, the prices are final.',
      ],
      right: 'A cheapest trip never comes to the same stage twice, so it uses less than n tickets. After round k the prices are at least as low as those of the best trip with k tickets. So the rounds come to an end, and in the end no ticket makes anything cheaper.',
      use: 'For short rivers, or to check the faster way.',
      views: { river: { type: 'row', label: 'lowest price for each stage so far' } },
      *steps({ n, start, outward, inward }) {
        const cost = Array(n).fill(Infinity), draw = (at, say, vars, tone = {}) => ({ at, say, vars, river: { cells: cost.map(open), tone } })
        cost[start] = 0
        yield draw('begin', `Stage ${start} costs nothing. All others are open.`, {}, { now: [start] })
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          for (const [v, left, right, price] of outward) {
            const better = cost[v] < Infinity ? range(left, right + 1).filter((x) => cost[v] + price < cost[x]) : []
            for (const x of better) cost[x] = cost[v] + price
            if (better.length) changed = true
            yield draw(['out', ...(better.length ? ['cheaper'] : [])], `Round ${round}: from ${v} to ${span(left, right)} for ${price}. ${better.length ? `Cheaper now, at ${cost[v] + price}: ${better.join(', ')}.` : cost[v] === Infinity ? `Nobody has come to ${v} yet.` : 'Nothing gets cheaper.'}`, { v, left, right, price }, { now: better, pair: better.includes(v) ? [] : [v], kept: range(left, right + 1).filter((x) => x !== v && !better.includes(x)) })
          }
          for (const [v, left, right, price] of inward) {
            let from = -1
            for (let x = left; x <= right; x++) if (cost[x] + price < cost[v]) { cost[v] = cost[x] + price; from = x }
            if (from >= 0) changed = true
            yield draw(['in', ...(from >= 0 ? ['less'] : [])], `Round ${round}: from ${span(left, right)} to ${v} for ${price}. ${from >= 0 ? `From ${from} it costs ${cost[v]} now.` : 'Nothing gets cheaper.'}`, { v, left, right, price }, { now: [v], pair: from >= 0 && from !== v ? [from] : [], kept: range(left, right + 1).filter((x) => x !== v && x !== from) })
          }
        }
        yield draw('end', `The last round changed nothing.${cost.includes(Infinity) ? ' What is still open gets -1.' : ' These prices are the answer.'}`, {}, { good: range(0, n).filter((v) => cost[v] < Infinity), bad: range(0, n).filter((v) => cost[v] === Infinity) })
        return cost.map((x) => (x < Infinity ? x : -1))
      },
      code: {
        python: `
def cheapest_rides(n, start, outward, inward):
    far = float("inf")
    cost = [far] * n                                 #@ begin
    cost[start] = 0                                  #@ begin
    changed = True
    while changed:
        changed = False
        for v, left, right, price in outward:        #@ out
            for x in range(left, right + 1):         #@ out
                if cost[v] + price < cost[x]:
                    cost[x] = cost[v] + price        #@ cheaper
                    changed = True                   #@ cheaper
        for v, left, right, price in inward:         #@ in
            for x in range(left, right + 1):         #@ in
                if cost[x] + price < cost[v]:
                    cost[v] = cost[x] + price        #@ less
                    changed = True                   #@ less
    return [x if x < far else -1 for x in cost]      #@ end
`,
        js: `
function cheapestRides(n, start, outward, inward) {
  const cost = Array(n).fill(Infinity);              //@ begin
  cost[start] = 0;                                   //@ begin
  let changed = true;
  while (changed) {
    changed = false;
    for (const [v, left, right, price] of outward) { //@ out
      for (let x = left; x <= right; x++) {          //@ out
        if (cost[v] + price >= cost[x]) continue;
        cost[x] = cost[v] + price;                   //@ cheaper
        changed = true;                              //@ cheaper
      }
    }
    for (const [v, left, right, price] of inward) {  //@ in
      for (let x = left; x <= right; x++) {          //@ in
        if (cost[x] + price >= cost[v]) continue;
        cost[v] = cost[x] + price;                   //@ less
        changed = true;                              //@ less
      }
    }
  }
  return cost.map((x) => (x < Infinity ? x : -1));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] cheapestRides(int n, int start, int[][] outward, int[][] inward) {
    final long FAR = Long.MAX_VALUE / 2;
    long[] cost = new long[n];                       //@ begin
    Arrays.fill(cost, FAR);                          //@ begin
    cost[start] = 0;                                 //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;
      for (int[] t : outward) {                      //@ out
        for (int x = t[1]; x <= t[2]; x++) {         //@ out
          if (cost[t[0]] + t[3] >= cost[x]) continue;
          cost[x] = cost[t[0]] + t[3];               //@ cheaper
          changed = true;                            //@ cheaper
        }
      }
      for (int[] t : inward) {                       //@ in
        for (int x = t[1]; x <= t[2]; x++) {         //@ in
          if (cost[x] + t[3] >= cost[t[0]]) continue;
          cost[t[0]] = cost[x] + t[3];               //@ less
          changed = true;                            //@ less
        }
      }
    }
    for (int v = 0; v < n; v++) if (cost[v] == FAR) cost[v] = -1;        //@ end
    return cost;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> cheapestRides(int n, int start, const vector<vector<int>>& outward,
                                const vector<vector<int>>& inward) {
  const long long FAR = 4e18;
  vector<long long> cost(n, FAR);                    //@ begin
  cost[start] = 0;                                   //@ begin
  bool changed = true;
  while (changed) {
    changed = false;
    for (const auto& t : outward) {                  //@ out
      for (int x = t[1]; x <= t[2]; x++) {           //@ out
        if (cost[t[0]] + t[3] >= cost[x]) continue;
        cost[x] = cost[t[0]] + t[3];                 //@ cheaper
        changed = true;                              //@ cheaper
      }
    }
    for (const auto& t : inward) {                   //@ in
      for (int x = t[1]; x <= t[2]; x++) {           //@ in
        if (cost[x] + t[3] >= cost[t[0]]) continue;
        cost[t[0]] = cost[x] + t[3];                 //@ less
        changed = true;                              //@ less
      }
    }
  }
  for (long long& x : cost) if (x == FAR) x = -1;    //@ end
  return cost;                                       //@ end
}
`,
      },
    },
    {
      id: 'two-trees',
      name: 'Two trees over the river',
      time: 'O((n + q · log n) · log n)', space: 'O(n + q · log n)',
      cost: 'The trees have fewer than 3 places for each leaf. A stretch falls apart into at most 2 · log n branches, about 30, so all tickets together give at most 1.2 million arrows, and mostly far fewer.',
      idea: [
        'Put a tree over the row of stages. Each branch stands for the stretch of stages below it, and it becomes a place of its own. Free arrows lead from each branch down to its two halves, and at last to the stages. Whoever is at a branch can get to any stage below it for nothing.',
        'An outward ticket now needs only a few arrows: from `v` to those branches that make up its stretch. Each of these arrows costs the price of the ticket.',
        'For inward tickets there is a second tree with free arrows **upwards**: whoever is at a stage is also at all branches over it. The ticket leads from the branches of its stretch to `v`. Both trees share the stages. In the end look for the shortest ways from the start with a heap, as always.',
      ],
      right: [
        'In the tree that leads down, a branch is only reached by a ticket for a stretch that contains it, or from a larger branch above. So you come to exactly those stages that the ticket allows, for its price. In the tree that leads up, you come to a branch only from a stage below it, so you may use the ticket.',
        'The two trees meet only at the stages. One single tree with free arrows both ways would be wrong: from any stage up to the top and down to any other one, all for nothing.',
      ],
      use: 'Whenever edges go to or from whole ranges, also for other searches than shortest ways: for groups that reach each other, or for an order in which a range has to come first.',
      views: { down: { type: 'tree', label: 'upper tree: free ways down to the stages' }, up: { type: 'tree', label: 'lower tree: free ways up from the stages' }, tickets: { type: 'map', label: 'ticket arrows' } },
      *steps({ n, start, outward, inward }) {
        let size = 1
        while (size < n) size *= 2
        const up = (i) => (i >= size ? i : i + 2 * size), name = Array(3 * size).fill(null), cost = Array(3 * size).fill(Infinity), near = Array.from({ length: 3 * size }, () => []), done = [], tickets = []
        for (let i = 1; i < 2 * size; i++) {
          let a = i, b = i
          while (a < size) { a = 2 * a; b = 2 * b + 1 }
          a -= size
          b = Math.min(n - 1, b - size)
          if (a < n) name[i] = name[up(i)] = a === b ? `${a}` : `${a}-${b}`
        }
        for (let i = 1; i < size; i++) for (const kid of [2 * i, 2 * i + 1]) { near[i].push([kid, 0]); near[up(kid)].push([up(i), 0]) }
        // Each tree shows its own branches and the stages
        const tree = (place, tone) => {
          const all = range(1, 2 * size).map(place), spot = new Map(all.map((i, k) => [i, k])), used = Object.values(tone).flat()
          const marks = Object.entries({ kept: done.filter((i) => !used.includes(i)), ...tone }).map(([k, list]) => [k, list.filter((i) => spot.has(i) && name[i] !== null).map((i) => spot.get(i))])
          return { cells: all.map((i) => name[i]), notes: Object.fromEntries(all.flatMap((i, k) => (cost[i] < Infinity && name[i] !== null ? [[k, `${cost[i]}`]] : []))), tone: Object.fromEntries(marks) }
        }
        const draw = (mark, say, vars, tone = {}, used = []) => ({ at: mark, say, vars, down: tree((i) => i, tone), up: tree(up, tone), tickets: { pairs: tickets.map((x) => x.slice(0, 2)), tone: { now: used } } })
        const call = (i) => (i >= 2 * size ? `Branch ${name[i]} of the lower tree` : i >= size ? `Stage ${name[i]}` : `Branch ${name[i]} of the upper tree`)
        const parts = (left, right) => { const found = []; for (let lo = left + size, hi = right + size + 1; lo < hi; lo >>= 1, hi >>= 1) { if (lo & 1) found.push(lo++); if (hi & 1) found.push(--hi) } return found }
        const list = (xs) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`), arrows = (k) => (k === 1 ? 'one arrow' : `${k} arrows`), letter = () => String.fromCharCode(65 + tickets.length)
        yield draw('build', size > 1 ? 'Both trees have the stages as their leaves. In the upper one free arrows lead down, in the lower one they lead up.' : 'With a single stage both trees are only this stage.', { size })
        for (const [v, left, right, price] of outward) {
          const found = parts(left, right), id = letter()
          for (const i of found) near[size + v].push([i, price, id])
          tickets.push([id, `${v} to ${found.map((i) => name[i]).join(', ')}: ${price}`])
          yield draw('fan', `Ticket ${id}, from ${v} to ${span(left, right)}: ${arrows(found.length)} for ${price}, into the upper tree at ${list(found.map((i) => name[i]))}.`, { v, left, right, price }, { now: found, pair: found.includes(size + v) ? [] : [size + v] }, [id])
        }
        for (const [v, left, right, price] of inward) {
          const found = parts(left, right), id = letter()
          for (const i of found) near[up(i)].push([size + v, price, id])
          tickets.push([id, `${found.map((i) => name[i]).join(', ')} to ${v}: ${price}`])
          yield draw('funnel', `Ticket ${id}, from ${span(left, right)} to ${v}: ${arrows(found.length)} for ${price}, out of the lower tree at ${list(found.map((i) => name[i]))}.`, { v, left, right, price }, { now: found.map(up), pair: found.includes(size + v) ? [] : [size + v] }, [id])
        }
        cost[size + start] = 0
        const heap = [[0, size + start]]
        yield draw('start', `The search begins at stage ${start}, a leaf of both trees, with a price of 0.`, {}, { now: [size + start] })
        while (heap.length) {
          heap.sort((x, y) => x[0] - y[0] || x[1] - y[1])
          const [paid, a] = heap.shift()
          if (paid > cost[a]) { yield draw(['take', 'old'], `An old entry: ${call(a)[0].toLowerCase()}${call(a).slice(1)} for ${paid}. It was reached for ${cost[a]} already.`, { paid }, { bad: [a] }); continue }
          done.push(a)
          const better = [], used = []
          let any = false
          for (const [b, price, id] of near[a]) if (paid + price < cost[b]) { cost[b] = paid + price; heap.push([paid + price, b]); any = true; if (name[b] !== null) better.push(b); if (id) used.push(id) }
          if (name[a] === null) continue
          yield draw(['take', ...(any ? ['better'] : [])], `${call(a)} is reached for ${paid}. ${better.length ? `From here: ${better.map((b) => `${name[b]} for ${cost[b]}`).join(', ')}.` : 'Nothing gets cheaper from here.'}`, { paid }, { now: [a], pair: better }, [...new Set(used)])
        }
        const answer = range(0, n).map((v) => (cost[size + v] < Infinity ? cost[size + v] : -1))
        yield draw('end', `The prices of the leaves are the answer.${answer.includes(-1) ? ' A stage without a price gets -1.' : ''}`, {}, { good: range(0, n).filter((v) => answer[v] >= 0).map((v) => size + v), bad: range(0, n).filter((v) => answer[v] < 0).map((v) => size + v) })
        return answer
      },
      code: {
        python: `
import heapq


def cheapest_rides(n, start, outward, inward):
    size = 1                                         #@ build
    while size < n:                                  #@ build
        size *= 2
    near = [[] for _ in range(3 * size)]             #@ build

    def up(i):  # the same branch in the other tree, the stages are shared
        return i if i >= size else i + 2 * size

    for i in range(1, size):                         #@ build
        for kid in 2 * i, 2 * i + 1:
            near[i].append((kid, 0))
            near[up(kid)].append((up(i), 0))

    def parts(left, right):  # the fewest branches that make up the stretch
        lo, hi, found = left + size, right + size + 1, []
        while lo < hi:
            if lo % 2:
                found.append(lo)
                lo += 1
            if hi % 2:
                hi -= 1
                found.append(hi)
            lo //= 2
            hi //= 2
        return found

    for v, left, right, price in outward:            #@ fan
        for i in parts(left, right):                 #@ fan
            near[size + v].append((i, price))        #@ fan
    for v, left, right, price in inward:             #@ funnel
        for i in parts(left, right):                 #@ funnel
            near[up(i)].append((size + v, price))    #@ funnel

    far = float("inf")
    cost = [far] * (3 * size)                        #@ start
    cost[size + start] = 0                           #@ start
    heap = [(0, size + start)]                       #@ start
    while heap:
        paid, a = heapq.heappop(heap)                #@ take
        if paid > cost[a]:
            continue                                 #@ old
        for b, price in near[a]:
            if paid + price < cost[b]:
                cost[b] = paid + price               #@ better
                heapq.heappush(heap, (paid + price, b))        #@ better
    return [x if x < far else -1 for x in cost[size:size + n]]           #@ end
`,
        js: `
// A small heap of pairs, the lowest price on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeCheapest(heap) {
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

function cheapestRides(n, start, outward, inward) {
  let size = 1;                                      //@ build
  while (size < n) size *= 2;                        //@ build
  // For each place where its arrows lead, and behind each one its price
  const near = Array.from({ length: 3 * size }, () => []);     //@ build
  // The same branch in the other tree, the stages are shared
  const up = (i) => (i >= size ? i : i + 2 * size);

  for (let i = 1; i < size; i++) {                   //@ build
    for (const kid of [2 * i, 2 * i + 1]) {
      near[i].push(kid, 0);
      near[up(kid)].push(up(i), 0);
    }
  }
  // The fewest branches that make up the stretch
  const parts = (left, right) => {
    const found = [];
    for (let lo = left + size, hi = right + size + 1; lo < hi; lo >>= 1, hi >>= 1) {
      if (lo & 1) found.push(lo++);
      if (hi & 1) found.push(--hi);
    }
    return found;
  };

  for (const [v, left, right, price] of outward) {   //@ fan
    for (const i of parts(left, right)) near[size + v].push(i, price);             //@ fan
  }
  for (const [v, left, right, price] of inward) {    //@ funnel
    for (const i of parts(left, right)) near[up(i)].push(size + v, price);         //@ funnel
  }

  const cost = Array(3 * size).fill(Infinity);       //@ start
  cost[size + start] = 0;                            //@ start
  const heap = [[0, size + start]];                  //@ start
  while (heap.length) {
    const [paid, a] = takeCheapest(heap);            //@ take
    if (paid > cost[a]) continue;                    //@ old
    const ways = near[a];
    for (let k = 0; k < ways.length; k += 2) {
      const b = ways[k], total = paid + ways[k + 1];
      if (total >= cost[b]) continue;
      cost[b] = total;                               //@ better
      add(heap, [total, b]);                         //@ better
    }
  }
  return cost.slice(size, size + n).map((x) => (x < Infinity ? x : -1));           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int size;

  // The same branch in the other tree, the stages are shared
  static int up(int i) {
    return i >= size ? i : i + 2 * size;
  }

  // The fewest branches that make up the stretch
  static List<Integer> parts(int left, int right) {
    List<Integer> found = new ArrayList<>();
    for (int lo = left + size, hi = right + size + 1; lo < hi; lo /= 2, hi /= 2) {
      if (lo % 2 == 1) found.add(lo++);
      if (hi % 2 == 1) found.add(--hi);
    }
    return found;
  }

  static long[] cheapestRides(int n, int start, int[][] outward, int[][] inward) {
    size = 1;                                        //@ build
    while (size < n) size *= 2;                      //@ build
    List<List<int[]>> near = new ArrayList<>();      //@ build
    for (int i = 0; i < 3 * size; i++) near.add(new ArrayList<>());      //@ build
    for (int i = 1; i < size; i++) {                 //@ build
      for (int kid = 2 * i; kid <= 2 * i + 1; kid++) {
        near.get(i).add(new int[] {kid, 0});
        near.get(up(kid)).add(new int[] {up(i), 0});
      }
    }

    for (int[] t : outward) {                        //@ fan
      for (int i : parts(t[1], t[2])) near.get(size + t[0]).add(new int[] {i, t[3]});        //@ fan
    }
    for (int[] t : inward) {                         //@ funnel
      for (int i : parts(t[1], t[2])) near.get(up(i)).add(new int[] {size + t[0], t[3]});    //@ funnel
    }

    final long FAR = Long.MAX_VALUE;
    long[] cost = new long[3 * size];                //@ start
    Arrays.fill(cost, FAR);                          //@ start
    cost[size + start] = 0;                          //@ start
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, size + start});          //@ start
    while (!heap.isEmpty()) {
      long[] top = heap.poll();                      //@ take
      long paid = top[0];                            //@ take
      int a = (int) top[1];                          //@ take
      if (paid > cost[a]) continue;                  //@ old
      for (int[] arrow : near.get(a)) {
        int b = arrow[0];
        if (paid + arrow[1] >= cost[b]) continue;
        cost[b] = paid + arrow[1];                   //@ better
        heap.add(new long[] {cost[b], b});           //@ better
      }
    }

    long[] answer = new long[n];                     //@ end
    for (int v = 0; v < n; v++) answer[v] = cost[size + v] < FAR ? cost[size + v] : -1;      //@ end
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<long long> cheapestRides(int n, int start, const vector<vector<int>>& outward,
                                const vector<vector<int>>& inward) {
  int size = 1;                                      //@ build
  while (size < n) size *= 2;                        //@ build
  vector<vector<pair<int, int>>> near(3 * size);     //@ build
  // The same branch in the other tree, the stages are shared
  auto up = [&](int i) { return i >= size ? i : i + 2 * size; };

  for (int i = 1; i < size; i++) {                   //@ build
    for (int kid : {2 * i, 2 * i + 1}) {
      near[i].push_back({kid, 0});
      near[up(kid)].push_back({up(i), 0});
    }
  }
  // The fewest branches that make up the stretch
  auto parts = [&](int left, int right) {
    vector<int> found;
    for (int lo = left + size, hi = right + size + 1; lo < hi; lo /= 2, hi /= 2) {
      if (lo % 2) found.push_back(lo++);
      if (hi % 2) found.push_back(--hi);
    }
    return found;
  };

  for (const auto& t : outward) {                    //@ fan
    for (int i : parts(t[1], t[2])) near[size + t[0]].push_back({i, t[3]});        //@ fan
  }
  for (const auto& t : inward) {                     //@ funnel
    for (int i : parts(t[1], t[2])) near[up(i)].push_back({size + t[0], t[3]});    //@ funnel
  }

  const long long FAR = 4e18;
  vector<long long> cost(3 * size, FAR);             //@ start
  cost[size + start] = 0;                            //@ start
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  heap.push({0, size + start});                      //@ start
  while (!heap.empty()) {
    auto [paid, a] = heap.top();                     //@ take
    heap.pop();                                      //@ take
    if (paid > cost[a]) continue;                    //@ old
    for (auto [b, price] : near[a]) {
      if (paid + price >= cost[b]) continue;
      cost[b] = paid + price;                        //@ better
      heap.push({paid + price, b});                  //@ better
    }
  }

  vector<long long> answer(cost.begin() + size, cost.begin() + size + n);          //@ end
  for (long long& x : answer) if (x == FAR) x = -1;  //@ end
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'One tree for both directions', js: changed({ up: 'i' }) },
    { name: 'Uses tickets in both directions', js: changed({ more: 'for (const [v, left, right, price] of outward) back(v, left, right, price);\n  for (const [v, left, right, price] of inward) out(v, left, right, price);' }) },
    { name: 'Leaves out the right end', js: changed({ over: 'right + size' }) },
    { name: 'Uses the ends of a stretch only', js: changed({ parts: 'return left < right ? [left + size, right + size] : [left + size];' }) },
    { name: 'Goes over the tickets once', js: `
function cheapestRides(n, start, outward, inward) {
  const cost = Array(n).fill(Infinity);
  cost[start] = 0;
  for (const [v, left, right, price] of outward) for (let x = left; x <= right; x++) cost[x] = Math.min(cost[x], cost[v] + price);
  for (const [v, left, right, price] of inward) for (let x = left; x <= right; x++) cost[v] = Math.min(cost[v], cost[x] + price);
  return cost.map((x) => (x < Infinity ? x : -1));
}
` },
    { name: 'Counts in 32 bits', js: changed({ sum: '(paid + price) | 0' }) },
    { name: 'Says 0 for stages out of reach', js: changed({ none: '0' }) },
  ],
  mistakes: [
    { title: 'One tree with arrows both ways', text: 'It looks like a saving, but from any stage you could go up to the top for nothing and down to any other stage. All answers would be 0. The way down and the way up need a tree each, and they meet at the stages only.', wrong: 'One tree for both directions', shows: { n: 4, start: 1, outward: [[1, 2, 3, 5]], inward: [] } },
    { title: 'Turning the inward tickets round', text: 'An inward ticket starts at the branches of the tree that leads **up**, and ends at its stage. Put at the branches of the other tree, nobody ever gets to board there, except by a ticket for the whole branch.', wrong: 'Uses tickets in both directions', shows: { n: 5, start: 4, outward: [], inward: [[4, 1, 3, 2]] } },
    { title: 'Losing the right end', text: 'The loop that collects the branches works with the end that does not belong to the stretch any more. So add 1 to `right` first.', wrong: 'Leaves out the right end', shows: { n: 4, start: 0, outward: [[0, 1, 3, 7]], inward: [] } },
  ],
  questions: [
    { q: 'How many branches does a stretch need?', a: 'At most two on each level of the tree, so about 2 · log n. Whenever three branches stand side by side on one level, two of them have the same parent, and that one can be taken instead.' },
    { q: 'What if both ends of a ticket are stretches?', a: 'Put a new place in between. From the branches of the first stretch, in the tree that leads up, free arrows go to this place. From there arrows with the price go to the branches of the second stretch. So it is still only a few arrows for each ticket.' },
    { q: 'Is there a way without trees of arrows?', a: 'Yes. In the order of rising prices each stage is settled only once. So an outward ticket can go into the heap as a whole, and when it comes out, you skip the settled stages with a structure for groups. An inward ticket is used only once, at the first settled stage of its stretch.' },
    { q: 'Are the free arrows a problem for the heap?', a: 'No. The method needs prices that are not negative, and 0 is allowed. A place reached for free comes out of the heap a little later with the same price.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'add-to-a-range-ask-for-one-place', 'nearest-of-many-starts'],
}
