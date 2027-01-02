const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const grams = (n) => (n === 1 ? '1 gram' : `${n} grams`)
const score = (n) => (n === 1 ? '1 point' : `${n} points`)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
// One column for each experiment: its grams above, its points below
const list = (things, tone = {}) => ({ rows: [0, 1].map((f) => things.map((t) => t[f])), top: upTo(things.length), left: ['grams', 'points'], tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.flatMap((i) => [[0, i], [1, i]])])) })

export default {
  rank: 20015,
  title: 'Heavy things of small value',
  known: ['knapsack with large weights'],
  also: ['knapsack by value', 'minimum weight for each value', '0/1 knapsack with huge capacity'],
  level: 'medium',
  parts: { 'dp-grids': 'knapsack' },
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'A rocket lifts up to a billion grams, and a table with a cell for each gram is far too large. Find the best load all the same.',

  task: [
    'A rocket flies to a space station and can carry at most `limit` grams. Some experiments are waiting for it. Each one is a pair `[grams, points]`: how heavy it is, and how many points a jury gave it.',
    'An experiment flies as a whole or stays on the ground, and each exists only once. Return the most points that one flight can bring. The rocket does not have to be full.',
    'Look at the limits before you begin: the weights are huge, but the points are small.',
  ],
  call: {
    name: 'bestLoad',
    takes: {
      experiments: { type: 'int[][]', label: 'Experiments [grams, points]', min: 1, max: 1000000000, least: 1, upTo: 100, most: 5, width: 2 },
      limit: { type: 'int', label: 'Grams the rocket can lift', min: 0, max: 1000000000, most: 20 },
    },
    gives: 'int',
    valid: ({ experiments }) => (experiments.some((e) => e[1] > 1000) ? 'An experiment has 1 to 1,000 points.' : undefined),
  },
  examples: [
    { in: { experiments: [[7, 3], [5, 2], [4, 2]], limit: 9 }, out: 4, why: 'The second and the third weigh 9 grams together and bring 2 + 2 points. The first has the most points, but after it nothing else fits.' },
    { in: { experiments: [[12, 5], [10, 4], [9, 3]], limit: 20 }, out: 7, why: 'The last two weigh 19 grams, so 1 gram stays free. The first one is too heavy together with any other.' },
    { in: { experiments: [[8, 9]], limit: 7 }, out: 0, why: 'The only experiment is too heavy, so the rocket flies without one.' },
  ],
  limits: [
    { is: '1 to 100 experiments', so: 'There are 2¹⁰⁰ selections, far too many to try.' },
    { is: 'Weights and the limit go up to 1,000,000,000 grams', so: 'A table with one cell for each gram would need some billions of bytes, and 100 rounds through it.' },
    { is: 'Each experiment has 1 to 1,000 points', so: 'All of them together have at most 100,000 points. That is a small number.', met: ({ experiments }) => sumOf(experiments.map((e) => e[1])) === 100000 },
  ],
  hints: [
    'The usual table asks: how many points are possible with this weight? It has a cell for each gram. Which of the two numbers of an experiment is small here?',
    'So ask the other way round: what is the **least** weight that brings exactly 57 points? What does a new experiment with 10 points change about this answer?',
    'Some totals cannot be reached at all. What do you write into their cells, so that they never win? And where in the finished table do you read the answer?',
  ],
  asks: {
    views: { experiments: { type: 'grid', label: 'one column for each experiment' } },
    *steps({ experiments }) {
      const draw = (say, tone = {}) => ({ say, experiments: list(experiments, tone) })
      yield draw('Three experiments. The rocket can lift 9 grams.')
      yield draw('Number 0 has the most points, 3. But then only 2 grams are left, and nothing fits.', { bad: [0] })
      yield draw('Numbers 1 and 2 weigh 5 + 4 = 9 grams. They fit, and they bring 2 + 2 = 4 points.', { good: [1, 2] })
      yield draw('All three would bring 7 points, but they weigh 16 grams. Return 4.', { good: [1, 2] })
    },
  },
  hidden: [
    { name: 'The rocket can lift nothing', in: { experiments: [[1, 5], [2, 8]], limit: 0 }, breaks: 'Cells for unreachable totals that begin with 0. Then every total seems to weigh nothing.', catches: ['Begins with 0 everywhere'] },
    { name: 'Everything fits', in: { experiments: [[2, 3], [4, 1], [1, 2]], limit: 20 }, breaks: 'A table that ends before the sum of all points.' },
    { name: 'It would fit twice', in: { experiments: [[2, 5], [9, 7]], limit: 8 }, breaks: 'Filling the table from the small totals up. The cell for 5 points is new already when the cell for 10 reads it.', catches: ['Fills the table from the front'] },
    { name: 'Equal points, different weight', in: { experiments: [[7, 4], [3, 4], [8, 4]], limit: 3 }, breaks: 'Keeping the first weight that reaches a total. The second experiment reaches it with less.', catches: ['Keeps the first weight it finds'] },
    { name: 'A gap between the totals', in: { experiments: [[3, 6], [9, 2]], limit: 5 }, breaks: 'Going up from 0 points and stopping where it does not fit. 2 points are too heavy, but 6 points are light enough.', catches: ['Stops at the first gap'] },
    { name: 'Exactly as much as it can lift', in: { experiments: [[9, 4], [4, 3], [5, 2]], limit: 9 }, breaks: 'Taking the one with the most points first. And a load of exactly `limit` grams is allowed.', catches: ['Takes the most points first'] },
    { name: 'A few very heavy ones', size: 5, make: (r, n) => ({ experiments: r.list(n, (i) => [r.int(500000001, 600000000), i + 1]), limit: 1000000000 }), want: ({ experiments }) => Math.max(...experiments.map((e) => e[1])), breaks: 'Adding up in 32 bits. No two of them fit together. But all five weigh more than 2.5 billion grams, and that becomes a negative number, which seems to fit.', catches: ['by-weight', 'Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 100, make: 'random', breaks: 'One cell for each gram. A billion cells do not fit into the memory.', catches: ['take-or-leave', 'by-weight', 'Fills the table from the front'] },
    { name: 'Largest size, as many points as possible', size: 100, make: (r, n) => ({ experiments: r.list(n, () => [r.int(1, 100000000), 1000]), limit: 1000000000 }), want: ({ experiments, limit }) => { let left = limit, points = 0; for (const [g] of [...experiments].sort((a, b) => a[0] - b[0])) if (g <= left) { left -= g; points += 1000 } else break; return points }, breaks: 'Each total is a multiple of 1,000 here, so almost all cells of the table stay unreachable.', catches: ['take-or-leave', 'by-weight', 'Stops at the first gap', 'Keeps the first weight it finds'] },
    { name: 'Largest size, all of it fits', size: 100, make: (r, n) => ({ experiments: r.list(n, () => [r.int(1, Math.floor(1000000000 / n)), 1000]), limit: 1000000000 }), want: ({ experiments }) => sumOf(experiments.map((e) => e[1])), breaks: 'A table that ends too early. All experiments fit, and the answer is the largest one there is, 100,000 points. Trying both possibilities each time takes longest here.', catches: ['take-or-leave', 'by-weight', 'Stops at the first gap'] },
    { name: 'Largest size, one point each', size: 100, make: (r, n) => ({ experiments: r.list(n, () => [r.int(900000000, 1000000000), 1]), limit: 1000000000 }), want: () => 1, breaks: 'Adding up in 32 bits. Two experiments are too heavy already, and a hundred weigh about 95 billion grams.', catches: ['by-weight', 'Adds up in 32 bits'] },
    { name: 'Largest size, heavy means many points', size: 100, make: (r, n) => ({ experiments: r.list(n, () => { const p = r.int(200, 1000); return [p * 50000 + r.int(0, 1000000), p] }), limit: 1000000000 }), breaks: 'Going by points alone. All experiments are about equally good here, and the last few grams decide.', catches: ['take-or-leave', 'by-weight', 'Takes the most points first'] },
  ],
  random: (r, n) => (n
    ? { experiments: r.list(n, () => [r.int(1, r.pick([10000000, 100000000, 1000000000])), r.int(1, 1000)]), limit: 1000000000 }
    : { experiments: r.list(r.int(1, 5), () => [r.int(1, 9), r.int(1, 6)]), limit: r.int(0, 20) }),
  worst: (n) => ({ experiments: upTo(n).map((i) => [1 + (i % 7), 1 + ((i * 5) % 9)]), limit: 1000000 }),

  approaches: [
    {
      id: 'take-or-leave',
      name: 'Take it or leave it, for each experiment',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each experiment doubles the number of selections, as long as there is room. 30 light ones make a billion, and there can be 100.',
      idea: [
        'Decide about one experiment after the other. Leave it on the ground, or take it along if it is not too heavy for the room that is left.',
        'Both possibilities go on with the next experiment and come back with the best points they found. Take the larger number.',
      ],
      right: 'Every selection that the rocket can lift is one row of such decisions, and all of them are tried. A selection that is too heavy is never begun. So the largest number that comes back is the best load.',
      use: 'For up to about 25 experiments. The size of the weights does not matter at all.',
      views: { experiments: { type: 'grid', label: 'one column for each experiment' } },
      *steps({ experiments, limit }) {
        const n = experiments.length, out = []
        let top = -1, seen = 0
        const draw = (at, say, vars, tone) => ({ at, say, vars, experiments: list(experiments, tone) })
        yield draw('begin', `${n === 1 ? 'One experiment' : `${n} experiments`}, and room for ${grams(limit)}.`, {}, {})
        const go = (i, room, points, taken) => {
          if (i < n) { go(i + 1, room, points, taken); if (experiments[i][0] <= room) go(i + 1, room - experiments[i][0], points + experiments[i][1], [...taken, i]); return }
          seen++
          const better = points > top
          if (better) top = points
          if (better || seen < 6) out.push(draw('none', `${taken.length ? `Take ${spoken(taken)}` : 'Take nothing'}: ${grams(limit - room)}, ${score(points)}. ${better && points ? 'The best so far.' : better ? '' : 'Not better.'}`.trim(), { room }, { [better ? 'good' : 'kept']: taken, gone: upTo(n).filter((k) => !taken.includes(k)) }))
        }
        go(0, limit, 0, [])
        yield* out
        yield draw('begin', `${seen === 1 ? '1 selection is' : `${seen} selections are`} light enough. The best one has ${score(top)}.`, {}, {})
        return top
      },
      code: {
        python: `
def best_load(experiments, limit):
    def best_from(i, room):
        if i == len(experiments):
            return 0                                       #@ none
        grams, points = experiments[i]
        best = best_from(i + 1, room)
        if grams <= room:
            best = max(best, points + best_from(i + 1, room - grams))
        return best

    return best_from(0, limit)                             #@ begin
`,
        js: `
function bestLoad(experiments, limit) {
  function bestFrom(i, room) {
    if (i === experiments.length) return 0;                //@ none
    const [grams, points] = experiments[i];
    let best = bestFrom(i + 1, room);
    if (grams <= room) best = Math.max(best, points + bestFrom(i + 1, room - grams));
    return best;
  }
  return bestFrom(0, limit);                               //@ begin
}
`,
        java: `
class Solution {
  static int bestLoad(int[][] experiments, int limit) {
    return bestFrom(experiments, 0, limit);                //@ begin
  }

  static int bestFrom(int[][] experiments, int i, int room) {
    if (i == experiments.length) return 0;                 //@ none
    int grams = experiments[i][0], points = experiments[i][1];
    int best = bestFrom(experiments, i + 1, room);
    if (grams <= room) {
      best = Math.max(best, points + bestFrom(experiments, i + 1, room - grams));
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<vector<int>>& experiments, size_t i, int room) {
  if (i == experiments.size()) return 0;                   //@ none
  int grams = experiments[i][0], points = experiments[i][1];
  int best = bestFrom(experiments, i + 1, room);
  if (grams <= room) best = max(best, points + bestFrom(experiments, i + 1, room - grams));
  return best;
}

int bestLoad(const vector<vector<int>>& experiments, int limit) {
  return bestFrom(experiments, 0, limit);                  //@ begin
}
`,
      },
    },
    {
      id: 'by-weight',
      name: 'Most points for each weight',
      time: 'O(n · L)', space: 'O(L)',
      growth: false,
      cost: 'The table has a cell for each gram up to the limit L. With 1,000,000,000 grams it takes at least 4 billion bytes, and 100 rounds would be 100 billion steps.',
      idea: [
        'This is the usual table for a bag: one cell for each number of grams, with the most points for it. In the beginning all cells are 0.',
        'For each experiment go through the cells from the large end. Either the cell stays, or the experiment comes along, and then the cell for the remaining grams is added.',
      ],
      right: 'The best load for some grams either has the new experiment or not. Without it the number stands in the cell already. With it the rest is the best load for fewer grams, and this cell still has its old number, because the cells are filled from the large end.',
      use: 'When the limit is small, up to some millions. Here it is the trap: the way is right, but the table is too large.',
      views: { experiments: { type: 'grid', label: 'one column for each experiment' }, most: { type: 'row', label: 'most points for so many grams' } },
      *steps({ experiments, limit }) {
        const most = Array(limit + 1).fill(0), n = experiments.length
        const draw = (at, say, vars, tone, marks = {}) => ({ at, say, vars, experiments: list(experiments, tone), most: { cells: [...most], tone: marks } })
        yield draw('begin', `A cell for each weight from 0 to ${limit} grams. Nothing is loaded yet.`, {}, {})
        for (let i = 0; i < n; i++) {
          const [g, p] = experiments[i], hit = []
          for (let w = limit; w >= g; w--) if (most[w - g] + p > most[w]) { most[w] = most[w - g] + p; hit.push(w) }
          yield draw(g <= limit ? 'put' : 'next', g > limit ? `Number ${i} weighs ${grams(g)} and never fits.` : `Number ${i}, ${grams(g)} for ${score(p)}: every cell asks the one ${g} places before it. ${hit.length === 1 ? '1 cell gets' : `${hit.length} cells get`} better.`, { grams: g, points: p }, { now: [i], kept: upTo(i) }, { good: hit })
        }
        yield draw('end', `The last cell says ${score(most[limit])} for ${grams(limit)}. It took ${limit + 1} cells. With a billion grams it would take a billion.`, {}, {}, { good: [limit] })
        return most[limit]
      },
      code: {
        python: `
def best_load(experiments, limit):
    most = [0] * (limit + 1)                               #@ begin
    for grams, points in experiments:                      #@ next
        for w in range(limit, grams - 1, -1):
            most[w] = max(most[w], most[w - grams] + points)   #@ put
    return most[limit]                                     #@ end
`,
        js: `
function bestLoad(experiments, limit) {
  const most = new Int32Array(limit + 1);                  //@ begin
  for (const [grams, points] of experiments) {             //@ next
    for (let w = limit; w >= grams; w--) {
      most[w] = Math.max(most[w], most[w - grams] + points);   //@ put
    }
  }
  return most[limit];                                      //@ end
}
`,
        java: `
class Solution {
  static int bestLoad(int[][] experiments, int limit) {
    int[] most = new int[limit + 1];                       //@ begin
    for (int[] experiment : experiments) {                 //@ next
      int grams = experiment[0], points = experiment[1];
      for (int w = limit; w >= grams; w--) {
        most[w] = Math.max(most[w], most[w - grams] + points);   //@ put
      }
    }
    return most[limit];                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestLoad(const vector<vector<int>>& experiments, int limit) {
  vector<int> most(limit + 1, 0);                          //@ begin
  for (const vector<int>& experiment : experiments) {      //@ next
    int grams = experiment[0], points = experiment[1];
    for (int w = limit; w >= grams; w--) {
      most[w] = max(most[w], most[w - grams] + points);    //@ put
    }
  }
  return most[limit];                                      //@ end
}
`,
      },
    },
    {
      id: 'by-points',
      name: 'Least weight for each number of points',
      time: 'O(n · P)', space: 'O(P)',
      growth: false,
      cost: 'P is the sum of all points, at most 100,000 here. 100 experiments make at most 10 million steps, whether they weigh grams or tons.',
      idea: [
        'Turn the table round. Its cells are the **points** from 0 up to the sum of all points, and each cell holds the **least weight** that brings exactly this total. 0 points weigh 0 grams. All other totals are not reachable yet, so they get an endless weight.',
        'A new experiment with p points can complete a total: the cell p places before it plus its own weight. Keep the smaller of the old and the new weight. Go from the large totals to the small ones, so that no experiment is used twice.',
        'At the end look for the largest total whose weight the rocket can lift. Begin at the top and go down until one fits. 0 points always fit.',
      ],
      right: 'The lightest selection for some total either has the new experiment or not. Without it the weight stands in the cell. With it the others must bring exactly p points less, and as lightly as possible, which is the other cell. So each cell is right after every round. If a total is possible within the limit, its lightest selection is, so the largest cell that fits is the answer.',
      use: 'When the values are small and the weights are not. The same table can always be read both ways: take the number with the smaller range for the cells.',
      views: { experiments: { type: 'grid', label: 'one column for each experiment' }, least: { type: 'row', label: 'least grams for so many points' } },
      *steps({ experiments, limit }) {
        const n = experiments.length, total = sumOf(experiments.map((e) => e[1])), least = [0, ...Array(total).fill(Infinity)]
        const draw = (at, say, vars, tone, marks = {}) => ({ at, say, vars, experiments: list(experiments, tone), least: { cells: least.map((g) => (g === Infinity ? '–' : g)), tone: marks } })
        yield draw('begin', `All together have ${score(total)}. 0 points weigh nothing, the other totals are not reachable yet.`, {}, {}, { now: [0] })
        let reach = 0
        for (let i = 0; i < n; i++) {
          const [g, p] = experiments[i], tone = { now: [i], kept: upTo(i) }, vars = { grams: g, points: p }, old = [...least], fresh = [], lighter = [], heavier = []
          reach += p
          for (let t = reach; t >= p; t--) {
            if (old[t - p] === Infinity) continue
            const w = old[t - p] + g
            if (w < least[t]) { (least[t] === Infinity ? fresh : lighter).push(t); least[t] = w } else heavier.push(t)
          }
          const parts = [fresh.length ? `New: ${fresh.length < 5 ? spoken([...fresh].reverse()) : `${fresh.length} totals`}.` : '', lighter.length ? `Lighter now: ${lighter[0]} with ${least[lighter[0]]} and not ${old[lighter[0]]}${lighter.length > 1 ? `, and ${lighter.length - 1} more` : ''}.` : heavier.length ? 'The others stay.' : '']
          yield draw(['next', 'put'], `Number ${i}, ${grams(g)} for ${score(p)}. Each total asks the cell ${p} before it. ${parts.filter(Boolean).join(' ')}`, vars, tone, { good: [...fresh, ...lighter] })
        }
        let t = total
        for (; least[t] > limit; t--) if (least[t] !== Infinity) yield draw('fall', `${score(t)} need at least ${grams(least[t])}. That is more than ${limit}.`, {}, {}, { bad: [t], gone: upTo(total + 1).slice(t + 1) })
        yield draw('end', `${score(t)} need only ${grams(least[t])}, and that fits. All larger totals are too heavy or not possible.`, {}, {}, { good: [t], gone: upTo(total + 1).slice(t + 1) })
        return t
      },
      code: {
        python: `
def best_load(experiments, limit):
    total = sum(points for _, points in experiments)
    least = [0] + [float('inf')] * total                   #@ begin
    reach = 0
    for grams, points in experiments:                      #@ next
        reach += points
        for t in range(reach, points - 1, -1):
            weight = least[t - points] + grams
            if weight < least[t]:
                least[t] = weight                          #@ put
    while least[total] > limit:
        total -= 1                                         #@ fall
    return total                                           #@ end
`,
        js: `
function bestLoad(experiments, limit) {
  let total = 0;
  for (const [, points] of experiments) total += points;
  const least = new Array(total + 1).fill(Infinity);
  least[0] = 0;                                            //@ begin
  let reach = 0;
  for (const [grams, points] of experiments) {             //@ next
    reach += points;
    for (let t = reach; t >= points; t--) {
      const weight = least[t - points] + grams;
      if (weight < least[t]) least[t] = weight;            //@ put
    }
  }
  while (least[total] > limit) total--;                    //@ fall
  return total;                                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int bestLoad(int[][] experiments, int limit) {
    int total = 0;
    for (int[] experiment : experiments) total += experiment[1];
    long[] least = new long[total + 1];
    Arrays.fill(least, Long.MAX_VALUE / 2);
    least[0] = 0;                                          //@ begin
    int reach = 0;
    for (int[] experiment : experiments) {                 //@ next
      int grams = experiment[0], points = experiment[1];
      reach += points;
      for (int t = reach; t >= points; t--) {
        long weight = least[t - points] + grams;
        if (weight < least[t]) least[t] = weight;          //@ put
      }
    }
    while (least[total] > limit) total--;                  //@ fall
    return total;                                          //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int bestLoad(const vector<vector<int>>& experiments, int limit) {
  int total = 0;
  for (const vector<int>& experiment : experiments) total += experiment[1];
  vector<long long> least(total + 1, LLONG_MAX / 2);
  least[0] = 0;                                            //@ begin
  int reach = 0;
  for (const vector<int>& experiment : experiments) {      //@ next
    int grams = experiment[0], points = experiment[1];
    reach += points;
    for (int t = reach; t >= points; t--) {
      long long weight = least[t - points] + grams;
      if (weight < least[t]) least[t] = weight;            //@ put
    }
  }
  while (least[total] > limit) total--;                    //@ fall
  return total;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the most points first',
      js: `
function bestLoad(experiments, limit) {
  let room = limit, sum = 0;
  for (const [grams, points] of [...experiments].sort((a, b) => b[1] - a[1] || a[0] - b[0])) {
    if (grams > room) continue;
    room -= grams;
    sum += points;
  }
  return sum;
}
`,
    },
    { name: 'Begins with 0 everywhere', js: wrongWith({ empty: '0' }) },
    { name: 'Fills the table from the front', js: wrongWith({ loop: 'let t = points; t <= total; t++' }) },
    { name: 'Keeps the first weight it finds', js: wrongWith({ better: 'least[t] === Infinity' }) },
    { name: 'Stops at the first gap', js: wrongWith({ read: 'let t = 0;\n  while (t < total && least[t + 1] <= limit) t++;\n  return t;' }) },
    { name: 'Adds up in 32 bits', js: wrongWith({ empty: '2147483647', sum: 'least[t - points] === 2147483647 ? 2147483647 : (least[t - points] + grams) | 0' }) },
  ],
  mistakes: [
    { title: 'A cell for each gram', text: 'It is the table everybody knows, and it is right. But a billion cells do not fit into the memory. Look at both ranges first and take the smaller one for the cells.' },
    { title: 'Unreachable totals that weigh nothing', text: 'A total that no selection brings must not look light. Give it an endless weight, or one that is larger than any limit. Only 0 points weigh 0 grams.', wrong: 'Begins with 0 everywhere', shows: { experiments: [[9, 2]], limit: 4 } },
    { title: 'Reading the answer from the small end', text: 'The weights do not grow with the points. A small total can be impossible or very heavy, and a larger one still fits. So begin at the largest total and go down.', wrong: 'Stops at the first gap', shows: { experiments: [[4, 3], [2, 5]], limit: 3 } },
    { title: 'Using an experiment twice', text: 'From the small end a cell reads another one that has this experiment already. Go from the large totals to the small ones, as in every bag with single things.', wrong: 'Fills the table from the front', shows: { experiments: [[3, 2], [9, 6]], limit: 8 } },
    { title: 'Weights that do not fit into 32 bits', text: 'The limit fits, but the sum of 100 weights does not: it can be 100 billion. Use 64 bits in Java and C++, or stop adding as soon as the limit is passed.' },
  ],
  questions: [
    { q: 'When do I take which table?', a: 'Compare the limit with the sum of the values. The steps are the number of things times this size. With a limit of 10,000 grams and values up to a million the usual table is the better one.' },
    { q: 'What if weights and points are both huge?', a: 'With up to about 40 things split them into two halves, try all selections of each half, and join them. With more things no fast exact way is known, but rounding the points gives a load that is almost the best.' },
    { q: 'Which experiments fly?', a: 'Keep a table with a row for each experiment, or note for each cell and round whether it changed. Then go back from the answer: if the last experiment changed the cell, it flies, and you go on p points further left.' },
    { q: 'Could the points be fractions?', a: 'Not as cells of a table. Multiply all of them by 10 or 100 first, so that they become whole numbers. The table grows by the same factor.' },
  ],
  related: ['pack-a-bag-with-single-items', 'reach-a-sum-with-forty-numbers'],
}

// The table of the last way, with one mistake in it
function wrongWith({ empty = 'Infinity', loop = 'let t = total; t >= points; t--', sum = 'least[t - points] + grams', better = 'weight < least[t]', read = 'while (least[total] > limit) total--;\n  return total;' }) {
  return `
function bestLoad(experiments, limit) {
  let total = 0;
  for (const [, points] of experiments) total += points;
  const least = new Array(total + 1).fill(${empty});
  least[0] = 0;
  for (const [grams, points] of experiments) {
    for (${loop}) {
      const weight = ${sum};
      if (${better}) least[t] = weight;
    }
  }
  ${read}
}
`
}
