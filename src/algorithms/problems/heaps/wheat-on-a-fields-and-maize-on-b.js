const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
const plus = (xs) => (xs.length > 1 ? `${xs.join(' + ')} = ${sum(xs)}` : `${xs[0]}`)
// A heap with the smallest on top
function sink(heap) {
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] < heap[first]) first = kid
    if (first === i) return
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
function add(heap, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && heap[i] < heap[(i - 1) >> 1]; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
  return i
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) { heap[0] = last; sink(heap) }
  return top
}
// Which fields get wheat and which get maize in a best plan, for the pictures of the question
function plan(wheat, maize, a, b) {
  let best = { total: -1 }
  const go = (i, w, m, total) => {
    if (w.length === a && m.length === b && total > best.total) best = { total, w, m }
    if (i === wheat.length) return
    if (w.length < a) go(i + 1, [...w, i], m, total + wheat[i])
    if (m.length < b) go(i + 1, w, [...m, i], total + maize[i])
    go(i + 1, w, m, total)
  }
  go(0, [], [], 0)
  return best
}

export default {
  rank: 11018,
  title: 'Wheat on a fields and maize on b',
  also: ['olympiad in programming and sports', 'choose two disjoint teams', 'greedy with undo', 'regret greedy', 'best split with prefix and suffix heaps'],
  level: 'very hard',
  sections: ['greedy', 'advanced-graphs'],
  parts: { heaps: 'undo-and-combine', greedy: 'sort-and-pair', 'advanced-graphs': 'flow-and-cut' },
  tags: ['heap', 'greedy', 'sorting', 'flow'],
  topics: ['heaps'],
  about: 'Every field would bring a different harvest of wheat and of maize. Choose a fields for one and b others for the other, for the largest harvest in all.',

  task: [
    'A farm has many fields. Field `i` brings `wheat[i]` kilograms if wheat grows on it, and `maize[i]` kilograms if it is maize. A field can carry only one of the two.',
    'The contracts for this year ask for wheat on exactly `a` fields and maize on exactly `b` **other** fields. The rest stays empty. There are always enough fields for that.',
    'Return the largest harvest that is possible, in kilograms, wheat and maize together.',
  ],
  call: {
    name: 'largestHarvest',
    takes: {
      wheat: { type: 'int[]', label: 'Kilograms of wheat', min: 1, max: 1000000, least: 2, upTo: 200000, most: 8 },
      maize: { type: 'int[]', label: 'Kilograms of maize', min: 1, max: 1000000, least: 2, upTo: 200000, most: 8 },
      a: { type: 'int', label: 'Fields with wheat', min: 1, max: 199999 },
      b: { type: 'int', label: 'Fields with maize', min: 1, max: 199999 },
    },
    gives: 'long',
    valid({ wheat, maize, a, b }) {
      if (wheat.length !== maize.length) return 'Each field needs a harvest of wheat and one of maize.'
      return a + b > wheat.length ? 'The contracts need more fields than there are.' : undefined
    },
  },
  examples: [
    { in: { wheat: [28, 24, 1, 29, 10, 3], maize: [14, 1, 7, 29, 6, 5], a: 2, b: 2 }, out: 88, why: 'Wheat on the first two fields brings 28 + 24, and maize on the third and fourth 7 + 29. The fourth field would be the best one for wheat as well, but there it can be replaced with a small loss.' },
    { in: { wheat: [8, 7], maize: [9, 2], a: 1, b: 1 }, out: 16, why: 'The first field is the better one for both. Maize on it and wheat on the other make 9 + 7. The other way round it would be 8 + 2.' },
    { in: { wheat: [11, 3, 4], maize: [6, 6, 2], a: 2, b: 1 }, out: 21, why: 'All three fields are needed. Only the second one gets maize: 11 + 6 + 4.' },
  ],
  limits: [
    { is: '2 to 200,000 fields', so: 'A table with a place for each number of wheat fields and maize fields would have billions of places.' },
    { is: '`a` and `b` at least 1, together at most the number of fields' },
    { is: 'Each harvest 1 to 1,000,000 kilograms', so: 'All together that can be 200 billion, more than 32 bits can hold.' },
  ],
  hints: [
    'Take the `a` best fields for wheat first, and then the `b` best of the rest for maize. Find two fields for which that goes wrong. What would you like to undo?',
    'Look at two planted fields, one with wheat and one with maize. When does it pay to swap the two crops? Which number of a field decides that?',
    'Sort the fields by wheat minus maize. In a best plan, where are the fields with wheat and where are the ones with maize? How many places for a cut between them are there?',
  ],
  asks: {
    views: { fields: { type: 'grid', label: 'harvest of each field' } },
    *steps({ wheat, maize, a, b }) {
      const best = plan(wheat, maize, a, b), draw = (say, tone = {}) => ({ say, fields: { rows: [wheat, maize], left: ['wheat', 'maize'], tone } })
      yield draw(`Six fields, and for each the harvest of wheat and of maize. ${a} get wheat, ${b} others get maize.`)
      yield draw('The largest two numbers for wheat are 28 and 29.', { now: [[0, 0], [0, 3]] })
      yield draw('The largest two for maize are 14 and 29. But these are the same two fields, and a field carries only one crop.', { now: [[0, 0], [0, 3]], bad: [[1, 0], [1, 3]] })
      yield draw('With wheat on the best two, only 7 and 6 are left for maize. That makes 28 + 29 + 7 + 6 = 70.', { now: [[0, 0], [0, 3]], pair: [[1, 2], [1, 4]] })
      yield draw(`This plan is better: wheat brings ${plus(best.w.map((i) => wheat[i]))} and maize ${plus(best.m.map((i) => maize[i]))}. Together that is ${best.total}, and no plan brings more.`, { good: [...best.w.map((i) => [0, i]), ...best.m.map((i) => [1, i])] })
    },
  },
  hidden: [
    { name: 'The best wheat field is needed for maize', in: { wheat: [9, 9], maize: [10, 4], a: 1, b: 1 }, breaks: 'Planting wheat first and taking any of the equal fields. Then only 4 kilograms of maize are left.', catches: ['Wheat first, then maize'] },
    { name: 'The best maize field is needed for wheat', in: { wheat: [10, 1], maize: [3, 3], a: 1, b: 1 }, breaks: 'Planting maize first. Both fields are equal for it, but not for wheat.', catches: ['Maize first, then wheat'] },
    { name: 'Neither order finds it', in: { wheat: [12, 5, 4], maize: [6, 5, 2], a: 2, b: 1 }, breaks: 'Trying both orders and keeping the better one. Wheat first ends with 19 and maize first with 15, in place of 21.', catches: ['The better one of both orders', 'Wheat first, then maize'] },
    { name: 'One field is the best for both', in: { wheat: [6, 12], maize: [1, 7], a: 1, b: 1 }, breaks: 'Adding up the best wheat and the best maize. Both stand on the second field.', catches: ['Uses a field for both crops'] },
    { name: 'A small difference of large numbers', in: { wheat: [3, 12, 9], maize: [8, 4, 10], a: 1, b: 1 }, breaks: 'Going by the difference alone. The third field hardly prefers maize, but it brings more than the first.', catches: ['Goes by the difference alone'] },
    { name: 'Good fields that all want maize', in: { wheat: [3, 7, 2], maize: [8, 4, 9], a: 1, b: 1 }, breaks: 'Choosing the best fields first and the crops afterwards. Both good ones want maize, and one is forced into wheat.', catches: ['Chooses the best fields before the crops'] },
    { name: 'Nothing stays empty', in: { wheat: [20, 31, 17, 25, 8], maize: [19, 24, 3, 30, 9], a: 3, b: 2 }, breaks: 'A cut that forgets its first or its last possible place. With all fields planted there is only one.' },
    { name: 'Middle size, by chance', size: 1200, make: 'random', breaks: 'Whatever is right only for a few fields. Three different ways have to agree here.', catches: ['Wheat first, then maize', 'The better one of both orders', 'Goes by the difference alone', 'Chooses the best fields before the crops', 'Takes the largest number that is left again and again'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going through all fields again for each place of a row. That makes 20 billion steps.', catches: ['row-of-best-sums', 'Uses a field for both crops'] },
    { name: 'Largest size, all fields planted', size: 200000, make: (r, n) => ({ wheat: r.ints(n, 1, 1000000), maize: r.ints(n, 1, 1000000), a: n >> 1, b: n - (n >> 1) }), breaks: 'Too much work for each planted field. There are 200,000 of them, and no field is left over.', catches: ['row-of-best-sums'] },
    { name: 'Largest size, soil that is good for both', size: 200000, make: 'worst', breaks: 'Undoing one step at a time with a search through all fields. Nearly every maize field takes the place of a wheat field here.', catches: ['row-of-best-sums', 'Maize first, then wheat'] },
    { name: 'Largest size, the most there can be', size: 200000, make: (r, n) => ({ wheat: Array(n).fill(1000000), maize: Array(n).fill(1000000), a: n - 1, b: 1 }), want: ({ wheat }) => wheat.length * 1000000, breaks: 'A sum in 32 bits. 200 billion kilograms are far beyond it.', catches: ['row-of-best-sums'] },
  ],
  random(r, n = r.int(2, 7)) {
    const high = n > 8 ? 1000000 : r.pick([6, 30]), a = n > 8 ? n >> 2 : r.int(1, n - 1)
    return { wheat: r.ints(n, 1, high), maize: r.ints(n, 1, high), a, b: n > 8 ? n >> 2 : r.int(1, n - a) }
  },
  worst(n) {
    const soil = range(0, n).map((i) => 100000 + ((i * 7919) % 800011))
    return { wheat: soil.map((s, i) => s + ((i * 31) % 997)), maize: soil.map((s, i) => s + ((i * 17) % 1009)), a: Math.max(1, n >> 2), b: Math.max(1, n >> 2) }
  },

  approaches: [
    {
      id: 'row-of-best-sums',
      name: 'Field by field, a row of best sums',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n fields the row of a + b places is gone through once. With 200,000 fields and 100,000 places that makes 20 billion steps.',
      idea: [
        'If one field carries wheat and another one maize, you can swap the two crops. That pays if wheat minus maize is larger on the second field. So sort the fields by wheat minus maize, the largest first. In a best plan all wheat then stands before all maize.',
        'Now go through the fields and decide for each: plant it or leave it out. If it is the `j`-th planted field, the crop is clear: wheat up to `a`, and maize after that. Keep for each `j` the largest harvest with `j` planted fields so far.',
      ],
      right: 'The swap shows that some best plan has its wheat in front of its maize in the sorted order, so looking at such plans only loses nothing. The row goes through all of them: the best sum with j planted fields either leaves the newest field out, or plants it as number j after the best sum with j − 1.',
      use: 'When the harvests come with more rules than here. As long as the order of the fields is clear, the row takes them in.',
      views: { table: { type: 'grid', label: 'best harvest with so many planted fields' } },
      *steps({ wheat, maize, a, b }) {
        const order = range(0, wheat.length).sort((x, y) => wheat[y] - maize[y] - wheat[x] + maize[x]), rows = [], left = [], total = a + b
        const top = range(0, total + 1).map((j) => (j ? `${j} ${j <= a ? 'W' : 'M'}` : '0')), show = () => rows.map((row) => row.map((v) => (v < 0 ? '' : v)))
        let best = [0, ...Array(total).fill(-1)]
        rows.push([...best]); left.push('start')
        yield { at: ['sort', 'begin'], say: `Sort the fields by wheat minus maize, the largest first. The planted fields 1 to ${a} get wheat (W), the next ${b === 1 ? 'one gets' : `${b} get`} maize (M).`, vars: {}, table: { rows: show(), top, left: [...left] } }
        for (const i of order) {
          const old = best, now = [], from = []
          best = old.map((v, j) => {
            if (!j || old[j - 1] < 0) return v
            const planted = old[j - 1] + (j <= a ? wheat[i] : maize[i])
            if (planted <= v) return v
            now.push([rows.length, j]); from.push([[rows.length - 1, j - 1], [rows.length, j]])
            return planted
          })
          rows.push([...best]); left.push(`${wheat[i]}/${maize[i]}`)
          yield { at: ['field', 'try'], say: now.length ? `Field ${wheat[i]}/${maize[i]}: wheat ${wheat[i]}, maize ${maize[i]}. It makes ${many(now.length, 'place')} better, each from the one before in the row above.` : `Field ${wheat[i]}/${maize[i]} makes no place better, so the row stays the same.`, vars: {}, table: { rows: show(), top, left: [...left], tone: { now }, arrows: from } }
        }
        yield { at: 'end', say: `The last place has ${many(total, 'planted field')}: the largest harvest is ${best[total]}.`, vars: {}, table: { rows: show(), top, left: [...left], tone: { good: [[rows.length - 1, total]] } } }
        return best[total]
      },
      code: {
        python: `
def largest_harvest(wheat, maize, a, b):
    fields = sorted(zip(wheat, maize), key=lambda f: f[1] - f[0])   #@ sort
    best = [0] + [-10**15] * (a + b)                     #@ begin
    for w, m in fields:                                  #@ field
        for j in range(a + b, 0, -1):                    #@ try
            harvest = w if j <= a else m                 #@ try
            if best[j - 1] + harvest > best[j]:          #@ try
                best[j] = best[j - 1] + harvest
    return best[a + b]                                   #@ end
`,
        js: `
function largestHarvest(wheat, maize, a, b) {
  const order = wheat.map((_, i) => i);                  //@ sort
  order.sort((x, y) => (wheat[y] - maize[y]) - (wheat[x] - maize[x]));   //@ sort
  const best = new Array(a + b + 1).fill(-1e15);         //@ begin
  best[0] = 0;                                           //@ begin
  for (const i of order) {                               //@ field
    for (let j = a + b; j >= 1; j--) {                   //@ try
      const harvest = j <= a ? wheat[i] : maize[i];      //@ try
      if (best[j - 1] + harvest > best[j]) {             //@ try
        best[j] = best[j - 1] + harvest;
      }
    }
  }
  return best[a + b];                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long largestHarvest(int[] wheat, int[] maize, int a, int b) {
    Integer[] order = new Integer[wheat.length];         //@ sort
    for (int i = 0; i < order.length; i++) order[i] = i;  //@ sort
    Arrays.sort(order, (x, y) -> (wheat[y] - maize[y]) - (wheat[x] - maize[x]));   //@ sort
    long[] best = new long[a + b + 1];                   //@ begin
    Arrays.fill(best, -1000000000000000L);               //@ begin
    best[0] = 0;                                         //@ begin
    for (int i : order) {                                //@ field
      for (int j = a + b; j >= 1; j--) {                 //@ try
        int harvest = j <= a ? wheat[i] : maize[i];      //@ try
        if (best[j - 1] + harvest > best[j]) {           //@ try
          best[j] = best[j - 1] + harvest;
        }
      }
    }
    return best[a + b];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long largestHarvest(const vector<int>& wheat, const vector<int>& maize, int a, int b) {
  vector<int> order(wheat.size());                       //@ sort
  iota(order.begin(), order.end(), 0);                   //@ sort
  sort(order.begin(), order.end(), [&](int x, int y) {   //@ sort
    return wheat[x] - maize[x] > wheat[y] - maize[y];    //@ sort
  });
  vector<long long> best(a + b + 1, -1000000000000000LL);   //@ begin
  best[0] = 0;                                           //@ begin
  for (int i : order) {                                  //@ field
    for (int j = a + b; j >= 1; j--) {                   //@ try
      int harvest = j <= a ? wheat[i] : maize[i];        //@ try
      if (best[j - 1] + harvest > best[j]) {             //@ try
        best[j] = best[j - 1] + harvest;
      }
    }
  }
  return best[a + b];                                    //@ end
}
`,
      },
    },
    {
      id: 'wheat-first-and-undo',
      name: 'Wheat first, with a way to undo',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two sorted orders of the fields, and a heap of a numbers. Each of the b maize fields costs one step in the heap, through up to 17 levels.',
      idea: [
        'Plant wheat on the `a` best fields. Then add the maize fields one at a time. For each there are two ways. Either take an empty field, the best one for maize. Or turn a wheat field into maize, and plant the lost wheat on the best empty field.',
        'The second way brings the new wheat, minus the loss of the turned field: its wheat minus its maize. So turn the field with the smallest loss. Keep the losses of all wheat fields in a heap with the smallest on top.',
        'Take the way that brings more. A turned field stays maize from then on.',
      ],
      right: 'After each step the plan is the best one for its number of maize fields. A better plan would have to differ from it by a chain of changes: one new maize field, which is empty or has wheat on it, and in the second case one new wheat field for the lost one. Longer chains go round in a circle and bring nothing, because the plan before was already the best. So the better one of the two ways is the best there is.',
      use: 'When fields are added one after the other and you want to know the best harvest after each step. Undoing like this helps in many tasks where the first choice can be wrong.',
      views: { fields: { type: 'grid', label: 'harvest of each field' }, losses: { type: 'heap', label: 'loss if this wheat field turns to maize' } },
      *steps({ wheat, maize, a, b }) {
        const n = wheat.length, byWheat = range(0, n).sort((x, y) => wheat[y] - wheat[x]), byMaize = range(0, n).sort((x, y) => maize[y] - maize[x])
        const crop = Array(n).fill(0), losses = []
        let total = 0
        const draw = (at, say, vars, now = [], heapTone = {}) => {
          const mine = (r, c) => now.some(([x, y]) => x === r && y === c), cells = (k, r) => crop.flatMap((v, i) => (v === k && !mine(r, i) ? [[r, i]] : []))
          return { at, say, vars, fields: { rows: [wheat, maize], left: ['wheat', 'maize'], tone: { now, good: cells(1, 0), pair: cells(2, 1) } }, losses: { cells: [...losses], tone: heapTone } }
        }
        for (const i of byWheat.slice(0, a)) { crop[i] = 1; total += wheat[i]; add(losses, wheat[i] - maize[i]) }
        yield draw('wheat', `Wheat goes on the ${a === 1 ? 'best field' : `${a} best fields`}. That brings ${plus(byWheat.slice(0, a).map((i) => wheat[i]))}. The heap has wheat minus maize of each of them.`, { total }, [], { now: range(0, losses.length) })
        for (let k = 1; k <= b; k++) {
          const w = byWheat.find((i) => !crop[i]), m = byMaize.find((i) => !crop[i]), fresh = maize[m], swap = wheat[w] - losses[0]
          yield draw('look', `Maize field ${k}. An empty field brings ${fresh}. Turning a wheat field loses ${losses[0]}, and new wheat brings ${wheat[w]}: ${swap} in all.`, { total, fresh, swap }, [[1, m], ...(w === m ? [] : [[0, w]])], { now: [0] })
          if (fresh >= swap) {
            crop[m] = 2
            total += fresh
            yield draw('fresh', `The empty field is ${fresh === swap ? 'just as good, so take it' : 'better'}. Plant maize on it. The harvest is ${total} now.`, { total, fresh, swap }, [[1, m]])
          } else {
            const turned = crop.findIndex((v, i) => v === 1 && wheat[i] - maize[i] === losses[0])
            crop[turned] = 2
            crop[w] = 1
            takeTop(losses)
            const place = add(losses, wheat[w] - maize[w])
            total += swap
            yield draw('swap', `Turning is better. The field ${wheat[turned]}/${maize[turned]} gets maize, and wheat goes on ${wheat[w]}/${maize[w]}. The harvest is ${total} now.`, { total, fresh, swap }, [[1, turned], [0, w]], { now: [place] })
          }
        }
        yield draw('end', `All ${a + b} fields are planted. The largest harvest is ${total}.`, { total })
        return total
      },
      code: {
        python: `
from heapq import heappush, heapreplace

def largest_harvest(wheat, maize, a, b):
    n = len(wheat)
    by_wheat = sorted(range(n), key=lambda i: -wheat[i])
    by_maize = sorted(range(n), key=lambda i: -maize[i])
    used, losses, total = [False] * n, [], 0
    for i in by_wheat[:a]:                               #@ wheat
        used[i] = True                                   #@ wheat
        total += wheat[i]                                #@ wheat
        heappush(losses, wheat[i] - maize[i])            #@ wheat
    w = m = 0
    for _ in range(b):
        while used[by_wheat[w]]: w += 1                  #@ look
        while used[by_maize[m]]: m += 1                  #@ look
        fresh = maize[by_maize[m]]                       #@ look
        swap = wheat[by_wheat[w]] - losses[0]            #@ look
        if fresh >= swap:                                #@ look
            used[by_maize[m]] = True                     #@ fresh
            total += fresh                               #@ fresh
        else:
            i = by_wheat[w]                              #@ swap
            used[i] = True                               #@ swap
            heapreplace(losses, wheat[i] - maize[i])     #@ swap
            total += swap                                #@ swap
    return total                                         #@ end
`,
        js: `
function largestHarvest(wheat, maize, a, b) {
  const byWheat = wheat.map((_, i) => i).sort((x, y) => wheat[y] - wheat[x]);
  const byMaize = maize.map((_, i) => i).sort((x, y) => maize[y] - maize[x]);
  const used = wheat.map(() => false), losses = [];
  let total = 0, w = 0, m = 0;
  for (const i of byWheat.slice(0, a)) {                 //@ wheat
    used[i] = true;                                      //@ wheat
    total += wheat[i];                                   //@ wheat
    add(losses, wheat[i] - maize[i]);                    //@ wheat
  }
  for (let k = 0; k < b; k++) {
    while (used[byWheat[w]]) w++;                        //@ look
    while (used[byMaize[m]]) m++;                        //@ look
    const fresh = maize[byMaize[m]];                     //@ look
    const swap = wheat[byWheat[w]] - losses[0];          //@ look
    if (fresh >= swap) {                                 //@ look
      used[byMaize[m]] = true;                           //@ fresh
      total += fresh;                                    //@ fresh
    } else {
      const i = byWheat[w];                              //@ swap
      used[i] = true;                                    //@ swap
      takeTop(losses);                                   //@ swap
      add(losses, wheat[i] - maize[i]);                  //@ swap
      total += swap;                                     //@ swap
    }
  }
  return total;                                          //@ end
}

function add(heap, x) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] > x) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (heap[child] >= last) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long largestHarvest(int[] wheat, int[] maize, int a, int b) {
    int[] byWheat = largestFirst(wheat), byMaize = largestFirst(maize);
    boolean[] used = new boolean[wheat.length];
    PriorityQueue<Integer> losses = new PriorityQueue<>();
    long total = 0;
    for (int k = 0; k < a; k++) {                        //@ wheat
      int i = byWheat[k];                                //@ wheat
      used[i] = true;                                    //@ wheat
      total += wheat[i];                                 //@ wheat
      losses.add(wheat[i] - maize[i]);                   //@ wheat
    }
    int w = 0, m = 0;
    for (int k = 0; k < b; k++) {
      while (used[byWheat[w]]) w++;                      //@ look
      while (used[byMaize[m]]) m++;                      //@ look
      int fresh = maize[byMaize[m]];                     //@ look
      int swap = wheat[byWheat[w]] - losses.peek();      //@ look
      if (fresh >= swap) {                               //@ look
        used[byMaize[m]] = true;                         //@ fresh
        total += fresh;                                  //@ fresh
      } else {
        int i = byWheat[w];                              //@ swap
        used[i] = true;                                  //@ swap
        losses.poll();                                   //@ swap
        losses.add(wheat[i] - maize[i]);                 //@ swap
        total += swap;                                   //@ swap
      }
    }
    return total;                                        //@ end
  }

  // Harvest and field in one number: sorting those is much faster than sorting objects
  static int[] largestFirst(int[] harvests) {
    int n = harvests.length;
    long[] keys = new long[n];
    for (int i = 0; i < n; i++) keys[i] = (1000000L - harvests[i]) * n + i;
    Arrays.sort(keys);
    int[] order = new int[n];
    for (int i = 0; i < n; i++) order[i] = (int) (keys[i] % n);
    return order;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

long long largestHarvest(const vector<int>& wheat, const vector<int>& maize, int a, int b) {
  int n = wheat.size();
  vector<int> byWheat(n), byMaize(n);
  iota(byWheat.begin(), byWheat.end(), 0);
  iota(byMaize.begin(), byMaize.end(), 0);
  sort(byWheat.begin(), byWheat.end(), [&](int x, int y) { return wheat[x] > wheat[y]; });
  sort(byMaize.begin(), byMaize.end(), [&](int x, int y) { return maize[x] > maize[y]; });
  vector<bool> used(n, false);
  priority_queue<int, vector<int>, greater<int>> losses;
  long long total = 0;
  for (int k = 0; k < a; k++) {                          //@ wheat
    int i = byWheat[k];                                  //@ wheat
    used[i] = true;                                      //@ wheat
    total += wheat[i];                                   //@ wheat
    losses.push(wheat[i] - maize[i]);                    //@ wheat
  }
  int w = 0, m = 0;
  for (int k = 0; k < b; k++) {
    while (used[byWheat[w]]) w++;                        //@ look
    while (used[byMaize[m]]) m++;                        //@ look
    int fresh = maize[byMaize[m]];                       //@ look
    int swap = wheat[byWheat[w]] - losses.top();         //@ look
    if (fresh >= swap) {                                 //@ look
      used[byMaize[m]] = true;                           //@ fresh
      total += fresh;                                    //@ fresh
    } else {
      int i = byWheat[w];                                //@ swap
      used[i] = true;                                    //@ swap
      losses.pop();                                      //@ swap
      losses.push(wheat[i] - maize[i]);                  //@ swap
      total += swap;                                     //@ swap
    }
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'sort-and-cut',
      name: 'Sort by the difference and try every cut',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort, then two walks with a heap of at most a or b numbers. With 200,000 fields that is about 400,000 steps through up to 17 levels each.',
      idea: [
        'Sort the fields by wheat minus maize, the largest first. Some best plan has all its wheat before all its maize, as otherwise swapping two crops would make it better or leave it the same. So there is a cut: wheat only on the left of it, maize only on the right.',
        'On the left of a cut you want the `a` best fields for wheat. Walk from the left and keep the best `a` in a heap with the smallest on top. If there is one too many, the smallest leaves. Write down the sum after each field.',
        'Do the same for maize from the right. Then add up both sums at each possible cut, and take the largest.',
      ],
      right: 'A plan with all wheat on the left of a cut and all maize on the right can be made better on each side without touching the other. So for a fixed cut the two best sums together are the best. And as some best plan belongs to one of the cuts, the largest over all cuts is the answer. No field is used twice, because it lies on one side only.',
      use: 'Whenever things are split into two groups and each group wants its own best ones. Find the order in which the groups do not mix, and the two sides become independent.',
      views: { fields: { type: 'grid', label: 'fields by wheat minus maize, with the best sums' }, heap: { type: 'heap', label: 'the best ones so far, smallest on top' } },
      *steps({ wheat, maize, a, b }) {
        const n = wheat.length, order = range(0, n).sort((x, y) => wheat[y] - maize[y] - wheat[x] + maize[x]), W = order.map((i) => wheat[i]), M = order.map((i) => maize[i])
        const lefts = Array(n).fill(''), rights = Array(n).fill(''), heap = [], names = ['wheat', 'maize', 'from left', 'from right']
        const draw = (at, say, vars, tone = {}, heapTone = {}) => ({ at, say, vars, fields: { rows: [W, M, [...lefts], [...rights]], left: names, tone }, heap: { cells: [...heap], tone: heapTone } })
        yield draw('sort', 'Sort the fields by wheat minus maize. On the left are those that prefer wheat, on the right those that prefer maize.', {})
        for (const [values, sums, k, places, row, what] of [[W, lefts, a, range(0, n), 0, 'wheat'], [M, rights, b, range(0, n).reverse(), 1, 'maize']]) {
          let total = 0
          heap.length = 0
          for (const [seen, c] of places.entries()) {
            const x = values[c], full = heap.length === k
            add(heap, x)
            total += x
            const out = full ? takeTop(heap) : 0
            total -= out
            if (seen + 1 >= k) sums[c] = total
            yield draw(['add', ...(full ? ['drop'] : []), 'note'], `${seen ? '' : `Now ${what}, from the ${row ? 'right' : 'left'}. `}${!full ? `${x} joins the best ${what}. ${seen + 1 < k ? `${many(seen + 1, 'field')} of ${k} so far.` : `The sum is ${total}.`}` : out === x ? `${x} is not among the best ${k === 1 ? 'one' : k}, so it leaves at once. The sum stays ${total}.` : `${x} joins and ${out} leaves. The sum is ${total}.`}`, { total }, { now: [[row, c]], ...(seen + 1 >= k ? { good: [[row + 2, c]] } : {}) }, heap.includes(x) && out !== x ? { now: [heap.lastIndexOf(x)] } : {})
          }
        }
        heap.length = 0
        let best = 0
        for (let cut = a; cut <= n - b; cut++) {
          const now = lefts[cut - 1] + rights[cut], better = now > best
          best = Math.max(best, now)
          yield draw('cut', `Cut after ${many(cut, 'field')}: ${lefts[cut - 1]} on the left and ${rights[cut]} on the right make ${now}.${better ? (cut === a ? '' : ' That is the best so far.') : ` The best is still ${best}.`}`, { best }, { now: [[2, cut - 1], [3, cut]], good: range(0, cut).map((c) => [0, c]), pair: range(cut, n).map((c) => [1, c]) })
        }
        yield draw('cut', `All cuts are tried. The largest harvest is ${best}.`, { best })
        return best
      },
      code: {
        python: `
from heapq import heappop, heappush

def largest_harvest(wheat, maize, a, b):
    n = len(wheat)
    fields = sorted(zip(wheat, maize), key=lambda f: f[1] - f[0])   #@ sort
    left = best_sums([w for w, m in fields], a)
    right = best_sums([m for w, m in reversed(fields)], b)
    return max(left[i] + right[n - i] for i in range(a, n - b + 1))   #@ cut

def best_sums(harvests, k):
    sums, heap, total = [0], [], 0
    for x in harvests:
        heappush(heap, x)                                #@ add
        total += x                                       #@ add
        if len(heap) > k:
            total -= heappop(heap)                       #@ drop
        sums.append(total)                               #@ note
    return sums
`,
        js: `
function largestHarvest(wheat, maize, a, b) {
  const n = wheat.length, order = wheat.map((_, i) => i);   //@ sort
  order.sort((x, y) => (wheat[y] - maize[y]) - (wheat[x] - maize[x]));   //@ sort
  const left = bestSums(order.map((i) => wheat[i]), a);
  const right = bestSums(order.map((i) => maize[i]).reverse(), b);
  let best = 0;                                          //@ cut
  for (let i = a; i <= n - b; i++) {                     //@ cut
    best = Math.max(best, left[i] + right[n - i]);       //@ cut
  }
  return best;                                           //@ cut
}

function bestSums(harvests, k) {
  const sums = [0], heap = [];
  let total = 0;
  for (const x of harvests) {
    add(heap, x);                                        //@ add
    total += x;                                          //@ add
    if (heap.length > k) total -= takeTop(heap);         //@ drop
    sums.push(total);                                    //@ note
  }
  return sums;
}

function add(heap, x) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] > x) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (heap[child] >= last) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long largestHarvest(int[] wheat, int[] maize, int a, int b) {
    int n = wheat.length;                                //@ sort
    // Difference and field in one number: sorting those is much faster than sorting objects
    long[] keys = new long[n];                           //@ sort
    for (int i = 0; i < n; i++) keys[i] = (1000000L - wheat[i] + maize[i]) * n + i;   //@ sort
    Arrays.sort(keys);                                   //@ sort
    int[] forWheat = new int[n], forMaize = new int[n];
    for (int i = 0; i < n; i++) {
      forWheat[i] = wheat[(int) (keys[i] % n)];
      forMaize[i] = maize[(int) (keys[n - 1 - i] % n)];
    }
    long[] left = bestSums(forWheat, a), right = bestSums(forMaize, b);
    long best = 0;                                       //@ cut
    for (int i = a; i <= n - b; i++) {                   //@ cut
      best = Math.max(best, left[i] + right[n - i]);     //@ cut
    }
    return best;                                         //@ cut
  }

  static long[] bestSums(int[] harvests, int k) {
    long[] sums = new long[harvests.length + 1];
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    long total = 0;
    for (int i = 0; i < harvests.length; i++) {
      heap.add(harvests[i]);                             //@ add
      total += harvests[i];                              //@ add
      if (heap.size() > k) total -= heap.poll();         //@ drop
      sums[i + 1] = total;                               //@ note
    }
    return sums;
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

vector<long long> bestSums(const vector<int>& harvests, int k) {
  vector<long long> sums = {0};
  priority_queue<int, vector<int>, greater<int>> heap;
  long long total = 0;
  for (int x : harvests) {
    heap.push(x);                                        //@ add
    total += x;                                          //@ add
    if ((int)heap.size() > k) {
      total -= heap.top();                               //@ drop
      heap.pop();                                        //@ drop
    }
    sums.push_back(total);                               //@ note
  }
  return sums;
}

long long largestHarvest(const vector<int>& wheat, const vector<int>& maize, int a, int b) {
  int n = wheat.size();                                  //@ sort
  vector<int> order(n), forWheat, forMaize;              //@ sort
  iota(order.begin(), order.end(), 0);                   //@ sort
  sort(order.begin(), order.end(), [&](int x, int y) {   //@ sort
    return wheat[x] - maize[x] > wheat[y] - maize[y];    //@ sort
  });
  for (int i : order) forWheat.push_back(wheat[i]);
  for (int i = n - 1; i >= 0; i--) forMaize.push_back(maize[order[i]]);
  vector<long long> left = bestSums(forWheat, a), right = bestSums(forMaize, b);
  long long best = 0;                                    //@ cut
  for (int i = a; i <= n - b; i++) {                     //@ cut
    best = max(best, left[i] + right[n - i]);            //@ cut
  }
  return best;                                           //@ cut
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Wheat first, then maize',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const byWheat = wheat.map((_, i) => i).sort((x, y) => wheat[y] - wheat[x]);
  const rest = byWheat.slice(a).sort((x, y) => maize[y] - maize[x]);
  let total = 0;
  for (const i of byWheat.slice(0, a)) total += wheat[i];
  for (const i of rest.slice(0, b)) total += maize[i];
  return total;
}
`,
    },
    {
      name: 'Maize first, then wheat',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const byMaize = maize.map((_, i) => i).sort((x, y) => maize[y] - maize[x]);
  const rest = byMaize.slice(b).sort((x, y) => wheat[y] - wheat[x]);
  let total = 0;
  for (const i of byMaize.slice(0, b)) total += maize[i];
  for (const i of rest.slice(0, a)) total += wheat[i];
  return total;
}
`,
    },
    {
      name: 'The better one of both orders',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const inOrder = (first, second, k, l) => {
    const order = first.map((_, i) => i).sort((x, y) => first[y] - first[x]);
    const rest = order.slice(k).sort((x, y) => second[y] - second[x]);
    let total = 0;
    for (const i of order.slice(0, k)) total += first[i];
    for (const i of rest.slice(0, l)) total += second[i];
    return total;
  };
  return Math.max(inOrder(wheat, maize, a, b), inOrder(maize, wheat, b, a));
}
`,
    },
    {
      name: 'Goes by the difference alone',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const n = wheat.length, order = wheat.map((_, i) => i);
  order.sort((x, y) => (wheat[y] - maize[y]) - (wheat[x] - maize[x]));
  let total = 0;
  for (const i of order.slice(0, a)) total += wheat[i];
  for (const i of order.slice(n - b)) total += maize[i];
  return total;
}
`,
    },
    {
      name: 'Chooses the best fields before the crops',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const better = wheat.map((w, i) => Math.max(w, maize[i]));
  const fields = wheat.map((_, i) => i).sort((x, y) => better[y] - better[x]).slice(0, a + b);
  fields.sort((x, y) => (wheat[y] - maize[y]) - (wheat[x] - maize[x]));
  let total = 0;
  fields.forEach((i, place) => { total += place < a ? wheat[i] : maize[i]; });
  return total;
}
`,
    },
    {
      name: 'Takes the largest number that is left again and again',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const all = [];
  for (let i = 0; i < wheat.length; i++) all.push([wheat[i], i, 0], [maize[i], i, 1]);
  all.sort((x, y) => y[0] - x[0]);
  const used = wheat.map(() => false), left = [a, b];
  let total = 0;
  for (const [harvest, i, crop] of all) {
    if (used[i] || left[crop] === 0) continue;
    used[i] = true;
    left[crop]--;
    total += harvest;
  }
  return total;
}
`,
    },
    {
      name: 'Uses a field for both crops',
      js: `
function largestHarvest(wheat, maize, a, b) {
  const best = (harvests, k) => [...harvests].sort((x, y) => y - x).slice(0, k).reduce((sum, x) => sum + x, 0);
  return best(wheat, a) + best(maize, b);
}
`,
    },
  ],
  mistakes: [
    { title: 'One crop after the other', text: 'The best wheat fields may be the best maize fields as well. If wheat takes them all, the loss with maize can be larger than the gain. Trying the other order too does not help in every case.', wrong: 'The better one of both orders', shows: { wheat: [7, 7, 2], maize: [11, 7, 7], a: 1, b: 2 } },
    { title: 'Only the difference counts, but not alone', text: 'The difference says which of two **planted** fields should carry wheat. It does not say whether a field should be planted at all. 1 and 9 differ more than 30 and 31, and still the second field is worth much more.', wrong: 'Goes by the difference alone', shows: { wheat: [20, 1, 30], maize: [5, 9, 31], a: 1, b: 1 } },
    { title: 'Choosing the fields first', text: 'Taking the `a + b` fields with the largest numbers sounds safe. But if most of them prefer the same crop, some are forced into the other one, where a field that looked worse would be better.', wrong: 'Chooses the best fields before the crops', shows: { wheat: [1, 3, 1], maize: [12, 1, 8], a: 1, b: 1 } },
    { title: 'Cuts that leave too few fields', text: 'A cut needs at least `a` fields on its left and `b` on its right. So it lies between `a` and `n - b`, both included. If one of these two ends is missing, the case with all fields planted has no cut at all.' },
  ],
  questions: [
    { q: 'What has this to do with flows in a network?', a: 'Send `a + b` units from a source: `a` of them through wheat, `b` through maize, each to a field of its own. The largest harvest is the cheapest flow with the harvests as negative costs. The way with undoing is what such a flow does here, only that the heap replaces the search for a path.' },
    { q: 'Would it also work to start with maize?', a: 'Yes, everything is the same with the two crops changed round. If `b` is much larger than `a`, it even saves a little work, because then fewer fields are added one at a time.' },
    { q: 'What if there were three crops?', a: 'Then one number per field no longer puts them in order, and the cut is gone. Undoing still works, with a heap for each pair of crops and chains that go over up to three fields. For many crops use a flow.' },
    { q: 'How do I find out which fields to plant?', a: 'Remember the best cut. Then sort the fields on its left by wheat and take the first `a`, and those on its right by maize and take the first `b`. That is done once at the end.' },
    { q: 'What if the contracts said "at most" and some fields cost more than they bring?', a: 'Then a harvest can be negative, and planting less can be better. Going on with maize stops as soon as both ways bring less than 0. For the cut, leave every negative number out of the two heaps.' },
  ],
  related: ['grow-the-budget-with-the-best-projects', 'rent-k-fields-at-one-price-per-metre', 'courses-before-their-deadline', 'fewest-stops-for-fuel', 'how-much-flows-through'],
}
