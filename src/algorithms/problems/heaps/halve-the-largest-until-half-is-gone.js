const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
// The largest stands on top. Returns the place at which the new value of the top ends.
function sink(heap, i = 0) {
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] > heap[first]) first = kid
    if (first === i) return i
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
// In a picture of 296 points a number has room for five signs
const short = (x) => +x.toFixed(x < 10 ? 3 : x < 100 ? 2 : 1)
const flow = (sum, all) => ({ from: 0, to: all, points: [...new Set([all / 2, sum])], at: { half: all / 2, now: sum }, tone: { good: [all / 2], now: [sum] } })
// The wrong answers are the best way with one place changed
const turning = ({ sum = 'sum', goal = 'sum / 2', until = 'flowing > goal', saved = 'heap[0] / 2', rest = 'heap[0] / 2', drop = false, start = '[...litres]' }) => `
function turnsToHalf(litres) {
  const heap = ${start}.sort((a, b) => b - a);
  let sum = 0;
  for (const amount of heap) sum = ${sum} + amount;
  let flowing = ${sum}, turns = 0;
  const goal = ${goal};
  while (${until} && heap.length > 0) {
    const saved = ${saved}, rest = ${rest};
    flowing -= saved;
    turns++;
    ${drop ? 'const last = heap.pop();\n    if (heap.length > 0) sink(last);' : 'sink(rest);'}
  }
  return turns;

  function sink(x) {
    let i = 0;
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
      if (heap[child] <= x) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = x;
  }
}
`

export default {
  rank: 11014,
  title: 'Halve the largest until half is gone',
  also: ['minimum operations to halve the array sum', 'greedy with a max heap', 'two queues in place of a heap', 'halve the maximum repeatedly'],
  level: 'medium',
  sections: ['greedy'],
  parts: { heaps: 'top-k', greedy: 'best-first' },
  tags: ['heap', 'greedy', 'queue'],
  topics: ['heaps'],
  about: 'Each turn of a valve halves what flows through one fountain. How few turns are enough until at most half of all the water still flows?',

  task: [
    'In a dry summer a town wants its fountains to use at most half of the water they use now. Through fountain `i` flow `litres[i]` litres in an hour. Each fountain has a valve, and one turn of it **halves exactly** what flows there at that moment. The same valve may be turned several times: 10 litres become 5, then 2.5, then 1.25.',
    'Return the fewest turns after which all fountains together use at most half of what they used at the beginning.',
  ],
  call: {
    name: 'turnsToHalf',
    takes: { litres: { type: 'int[]', label: 'Litres in an hour', min: 1, max: 10000000, least: 1, upTo: 200000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { litres: [12, 40, 6, 3, 19] }, out: 4, why: 'All together use 80 litres, so at most 40 may be left. Turn the 40 twice, then the 19 and the 12 once: 60, 50, 40.5, 34.5. After three turns half a litre is still too much.' },
    { in: { litres: [7, 7] }, out: 2, why: 'After one turn 10.5 litres flow. After the second it is exactly half of 14, and that is enough.' },
    { in: { litres: [50, 1, 2] }, out: 2, why: 'The first turn saves 25 of 53 litres, a little less than half. The best next one is the same valve again.' },
  ],
  limits: [
    { is: '1 to 200,000 fountains', so: 'There can be as many turns as fountains. Looking for the largest among all of them each time makes 40 billion looks.' },
    { is: '1 to 10,000,000 litres for each', so: 'The sum reaches 2,000,000,000,000. And the halves have digits behind the point that must not get lost.' },
  ],
  hints: [
    'Which valve saves the most water with a single turn? And is it ever better to begin with another one?',
    'After the turn this fountain has a new, smaller number, and it may still be the largest. Which structure gives you the largest again and again while its numbers change?',
    'The sum does not have to be added up anew. What does one turn take away from it?',
  ],
  asks: {
    views: { litres: { type: 'row', label: 'litres in an hour', bars: true, index: false }, sum: { type: 'line', label: 'all together, and the goal' } },
    *steps({ litres }) {
      const all = add(litres), now = [...litres]
      yield { say: `Five fountains use ${all} litres together. At most half of it, ${all / 2}, may be left.`, litres: { cells: [...now] }, sum: flow(all, all) }
      for (const [i, again] of [[1, false], [1, true], [4, false], [0, false]]) {
        const old = now[i]
        now[i] /= 2
        yield { say: `One turn ${again ? 'of the same valve' : `for the ${old}`}: ${old} becomes ${now[i]}. Now ${add(now)} litres flow${add(now) > all / 2 ? ', still too much' : ', less than half'}.`, litres: { cells: now.map(short), tone: { now: [i] } }, sum: flow(add(now), all) }
      }
      yield { say: 'Four turns were enough, and there is no way with three. So the answer is 4.', litres: { cells: now.map(short), tone: { good: [0, 1, 4] } }, sum: flow(add(now), all) }
    },
  },
  hidden: [
    { name: 'One fountain', in: { litres: [1] }, breaks: 'Going on until less than half is left. One turn leaves exactly half, and that is allowed.', catches: ['Goes on until less than half is left'] },
    { name: 'All the same', in: { litres: [4, 4, 4, 4] }, breaks: 'Turning a valve a second time too early. Each one has to be turned once, and then exactly half is left.', catches: ['Goes on until less than half is left', 'Counts a turn as closing the valve'] },
    { name: 'Again and again the same valve', in: { litres: [64, 1, 1, 1] }, breaks: 'Turning each valve only once. The 32 that is left is still the largest by far.', catches: ['Turns each valve only once'] },
    { name: 'Odd numbers', in: { litres: [9, 9, 5, 5, 3] }, breaks: 'Whole-number division. Every 9 that becomes 4 in place of 4.5 saves half a litre that is not there.', catches: ['Rounds the halves down'] },
    { name: 'An odd sum', in: { litres: [3, 2] }, breaks: 'Rounding the goal. Half of 5 is 2.5, and after two turns exactly 2.5 litres flow.', catches: ['Rounds the goal down', 'Goes on until less than half is left'] },
    { name: 'One huge fountain', in: { litres: [10000000, 1, 1, 1, 1] }, breaks: 'Believing that one turn of the huge one is half of everything. Two litres are missing, and the 5,000,000 still saves the most.', catches: ['Turns each valve only once', 'Counts a turn as closing the valve'] },
    { name: 'Halves of halves', in: { litres: [6, 1, 1, 1, 1] }, breaks: 'Taking 1 for the half of 3. The 6 becomes 3 and then 1.5, so 5.5 litres flow after two turns, and 5 are allowed.', catches: ['Rounds the halves down', 'Turns each valve only once'] },
    { name: 'Half a litre too much', in: { litres: [11, 9, 7, 5, 3, 1] }, breaks: 'Losing the digits behind the point. With exact halves the sum reaches the goal only with the last turn.', catches: ['Rounds the halves down'] },
    { name: 'Less than a hundredth too much', in: { litres: [65, ...Array(64).fill(1)] }, breaks: 'Keeping only two digits behind the point. After seven turns 64.5078125 litres flow, and only 64.5 are allowed.', catches: ['Counts in whole hundredths'] },
    { name: 'A thousandth too much', in: { litres: [513, ...Array(512).fill(1)] }, breaks: 'Comparing with a small tolerance. After ten turns the sum is above the goal by less than a thousandth, so one more turn is needed.', catches: ['Counts in whole hundredths'] },
    { name: 'Largest size, all the same', size: 200000, make: (r, n) => ({ litres: Array(n).fill(9999999) }), want: ({ litres }) => litres.length, breaks: 'Looking through all fountains for each of the 200,000 turns. Adding up in 32 bits fails here as well.', catches: ['search-the-largest', 'Adds up in 32 bits', 'Goes on until less than half is left'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sorting once and turning each valve once in this order. Large fountains need a second turn before small ones get their first.', catches: ['search-the-largest', 'Turns each valve only once', 'Counts a turn as closing the valve'] },
    { name: 'Largest size, a few huge ones', size: 200000, make: (r, n) => ({ litres: range(0, n).map((i) => (i % Math.max(1, n >> 5) ? 1 : 10000000)) }), breaks: 'Turning the tiny fountains before the halves of the huge ones come first again.', catches: ['Turns each valve only once'] },
    { name: 'Largest size, from small to large', size: 200000, make: (r, n) => ({ litres: range(0, n).map((i) => 1 + Math.floor((i * 9999999) / (n - 1))) }), breaks: 'Searching from the front each time. The largest stands at the very end, and its half goes far back into the crowd.', catches: ['search-the-largest', 'Turns each valve only once'] },
    { name: 'Largest size, next to nothing too much', size: 200000, make: (r, n) => { const ones = 2 ** Math.floor(Math.log2(n - 1)); return { litres: [ones + 1, ...Array(ones).fill(1)] } }, breaks: 'Rounding anything at all. After 18 turns the sum is above the goal by four millionths of a litre.', catches: ['Counts in whole hundredths'] },
  ],
  random: (r, n = r.int(1, 7)) => ({ litres: r.ints(n, 1, n > 7 ? 10000000 : r.pick([6, 20, 99])) }),
  worst: (n) => ({ litres: range(0, n).map((i) => 1000000 + ((i * 7919) % 99991)) }),

  approaches: [
    {
      id: 'search-the-largest',
      name: 'Search the largest before each turn',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are up to n turns, because one turn of each valve is always enough. For each of them all n fountains are looked at: 40 billion looks for 200,000.',
      idea: [
        'A turn saves half of what flows through the fountain. So the largest fountain saves the most, and you turn its valve.',
        'Walk through all fountains, remember the largest, halve it and take the same amount off the sum. Do this again until the sum is at most half of what it was.',
      ],
      right: 'One fountain with 40 litres can save 20, then 10, then 5 and so on. Write down these savings for all fountains. With k turns you can never save more than the k largest of them together. Always taking the largest fountain collects just these, because in each row the larger saving comes before the smaller one. So no other way needs fewer turns.',
      use: 'For a few hundred fountains, or to see the idea without any structure around it.',
      views: { litres: { type: 'row', label: 'litres', bars: true, index: false }, sum: { type: 'line', label: 'all together, and the goal' } },
      *steps({ litres }) {
        const now = [...litres], all = add(litres)
        let sum = all, turns = 0
        yield { at: 'begin', say: `All together use ${all} litres, so the goal is ${short(all / 2)}.`, vars: { turns }, litres: { cells: now.map(short) }, sum: flow(sum, all) }
        while (sum > all / 2) {
          const i = now.indexOf(Math.max(...now)), old = now[i]
          now[i] /= 2
          sum -= now[i]
          turns++
          yield { at: ['search', 'turn'], say: `The largest is ${short(old)}, so its valve saves the most. ${short(old)} becomes ${short(now[i])}, and ${short(sum)} is left.`, vars: { turns }, litres: { cells: now.map(short), tone: { now: [i] } }, sum: flow(sum, all) }
        }
        yield { at: 'end', say: `${short(sum)} is not more than ${short(all / 2)}. ${turns === 1 ? 'One turn was' : `${turns} turns were`} enough.`, vars: { turns }, litres: { cells: now.map(short) }, sum: flow(sum, all) }
        return turns
      },
      code: {
        python: `
def turns_to_half(litres):
    flowing = sum(litres)                                #@ begin
    goal, turns = flowing / 2, 0                         #@ begin
    while flowing > goal:
        largest = litres.index(max(litres))              #@ search
        litres[largest] /= 2                             #@ turn
        flowing -= litres[largest]                       #@ turn
        turns += 1                                       #@ turn
    return turns                                         #@ end
`,
        js: `
function turnsToHalf(litres) {
  let flowing = 0, turns = 0;                            //@ begin
  for (const amount of litres) flowing += amount;        //@ begin
  const goal = flowing / 2;                              //@ begin
  while (flowing > goal) {
    let largest = 0;                                     //@ search
    for (let i = 1; i < litres.length; i++) {            //@ search
      if (litres[i] > litres[largest]) largest = i;      //@ search
    }
    litres[largest] /= 2;                                //@ turn
    flowing -= litres[largest];                          //@ turn
    turns++;                                             //@ turn
  }
  return turns;                                          //@ end
}
`,
        java: `
class Solution {
  static int turnsToHalf(int[] litres) {
    int n = litres.length, turns = 0;                    //@ begin
    double[] now = new double[n];                        //@ begin
    double flowing = 0;                                  //@ begin
    for (int i = 0; i < n; i++) {                        //@ begin
      now[i] = litres[i];                                //@ begin
      flowing += now[i];                                 //@ begin
    }
    double goal = flowing / 2;                           //@ begin
    while (flowing > goal) {
      int largest = 0;                                   //@ search
      for (int i = 1; i < n; i++) {                      //@ search
        if (now[i] > now[largest]) largest = i;          //@ search
      }
      now[largest] /= 2;                                 //@ turn
      flowing -= now[largest];                           //@ turn
      turns++;                                           //@ turn
    }
    return turns;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int turnsToHalf(const vector<int>& litres) {
  vector<double> now(litres.begin(), litres.end());      //@ begin
  double flowing = 0;                                    //@ begin
  for (double amount : now) flowing += amount;           //@ begin
  double goal = flowing / 2;                             //@ begin
  int turns = 0;                                         //@ begin
  while (flowing > goal) {
    int largest = 0;                                     //@ search
    for (int i = 1; i < (int)now.size(); i++) {          //@ search
      if (now[i] > now[largest]) largest = i;            //@ search
    }
    now[largest] /= 2;                                   //@ turn
    flowing -= now[largest];                             //@ turn
    turns++;                                             //@ turn
  }
  return turns;                                          //@ end
}
`,
      },
    },
    {
      id: 'largest-on-top',
      name: 'Keep the fountains in a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each of up to n turns lets one number sink through at most 17 levels. That makes a few million steps for 200,000 fountains.',
      idea: [
        'Put all numbers into a heap with the largest on top. Then nobody has to search.',
        'Halve the top where it lies. The half may be smaller than others below, so let it sink to its place. The next largest comes up by that.',
        'Take the same half off the sum, and stop as soon as the goal is reached.',
      ],
      right: 'The heap holds exactly what flows through the fountains at the moment, halves included. So its top is the largest fountain, and the turns are the same as with searching. They are the best ones, since each of them saves the most that any turn can still save.',
      use: 'The usual way when the largest value is changed again and again. It also works if new fountains are added on the way.',
      views: { heap: { type: 'heap', label: 'litres, the largest on top' }, sum: { type: 'line', label: 'all together, and the goal' } },
      *steps({ litres }) {
        const heap = [...litres], all = add(litres)
        let sum = all, turns = 0
        for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i)
        yield { at: 'begin', say: `All numbers go into a heap, and ${heap[0]} is on top. The goal is half of ${all}, that is ${short(all / 2)}.`, vars: { turns }, heap: { cells: heap.map(short), tone: { now: [0] } }, sum: flow(sum, all) }
        while (sum > all / 2) {
          const old = heap[0], half = old / 2
          heap[0] = half
          const i = sink(heap)
          sum -= half
          turns++
          yield { at: ['half', 'sink', 'turn'], say: `${short(old)} on top becomes ${short(half)} ${i ? 'and sinks' : 'and is still the largest, so it stays'}. ${short(sum)} ${sum > all / 2 ? 'is too much yet' : 'is at most the goal'}.`, vars: { turns }, heap: { cells: heap.map(short), tone: { now: [i] } }, sum: flow(sum, all) }
        }
        yield { at: 'end', say: `The goal is reached after ${turns === 1 ? '1 turn' : `${turns} turns`}. ${heap.length > 1 ? 'Nobody had to look through the whole list.' : ''}`.trim(), vars: { turns }, heap: { cells: heap.map(short) }, sum: flow(sum, all) }
        return turns
      },
      code: {
        python: `
from heapq import heapify, heapreplace

def turns_to_half(litres):
    heap = [-amount for amount in litres]                #@ begin
    heapify(heap)                                        #@ begin
    flowing = sum(litres)                                #@ begin
    goal, turns = flowing / 2, 0                         #@ begin
    while flowing > goal:
        half = -heap[0] / 2                              #@ half
        heapreplace(heap, -half)                         #@ sink
        flowing -= half                                  #@ turn
        turns += 1                                       #@ turn
    return turns                                         #@ end
`,
        js: `
function turnsToHalf(litres) {
  const heap = [...litres];                              //@ begin
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i);   //@ begin
  let flowing = 0, turns = 0;                            //@ begin
  for (const amount of litres) flowing += amount;        //@ begin
  const goal = flowing / 2;                              //@ begin
  while (flowing > goal) {
    const half = heap[0] / 2;                            //@ half
    heap[0] = half;                                      //@ sink
    sink(heap, 0);                                       //@ sink
    flowing -= half;                                     //@ turn
    turns++;                                             //@ turn
  }
  return turns;                                          //@ end
}

function sink(heap, i) {
  const x = heap[i];
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= x) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
}
`,
        java: `
import java.util.*;

class Solution {
  static int turnsToHalf(int[] litres) {
    PriorityQueue<Double> heap = new PriorityQueue<>(Collections.reverseOrder());   //@ begin
    double flowing = 0;                                  //@ begin
    for (int amount : litres) {                          //@ begin
      heap.add((double) amount);                         //@ begin
      flowing += amount;                                 //@ begin
    }
    double goal = flowing / 2;                           //@ begin
    int turns = 0;                                       //@ begin
    while (flowing > goal) {
      double half = heap.poll() / 2;                     //@ half
      heap.add(half);                                    //@ sink
      flowing -= half;                                   //@ turn
      turns++;                                           //@ turn
    }
    return turns;                                        //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int turnsToHalf(const vector<int>& litres) {
  priority_queue<double> heap(litres.begin(), litres.end());   //@ begin
  double flowing = 0;                                    //@ begin
  for (int amount : litres) flowing += amount;           //@ begin
  double goal = flowing / 2;                             //@ begin
  int turns = 0;                                         //@ begin
  while (flowing > goal) {
    double half = heap.top() / 2;                        //@ half
    heap.pop();                                          //@ sink
    heap.push(half);                                     //@ sink
    flowing -= half;                                     //@ turn
    turns++;                                             //@ turn
  }
  return turns;                                          //@ end
}
`,
      },
    },
    {
      id: 'two-lines-in-falling-order',
      name: 'A sorted line and a line of halves',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The numbers are sorted once. After that each turn compares two front values and writes one half at the end, a handful of steps.',
      idea: [
        'The numbers that are taken get smaller and smaller, because each time it is the largest of what is left. So their halves get smaller and smaller too.',
        'That means the halves need no heap. Write them down one behind the other, and this line is in falling order by itself.',
        'Sort the fountains once from large to small. The largest is always at the front of one of the two lines: the untouched fountains, or the halves. Compare the two fronts, and take the larger one.',
      ],
      right: 'Both lines are in falling order, the first by sorting, the second because each new half comes from a number that is not larger than the one before. So the largest of all stands at one of the two fronts. Taking the larger front is therefore the same choice as in the other ways.',
      use: 'When whatever goes back in never overtakes what went back before. The same picture joins ropes or builds short codes without a heap.',
      views: { sorted: { type: 'row', label: 'fountains, sorted', index: false }, halves: { type: 'row', label: 'halves, in the order they were made', index: false }, sum: { type: 'line', label: 'all together, and the goal' } },
      *steps({ litres }) {
        const sorted = [...litres].sort((a, b) => b - a), halves = [], all = add(litres)
        let sum = all, turns = 0, i = 0, j = 0
        const draw = (fresh) => ({ sorted: { cells: sorted, at: i < sorted.length ? { i } : {}, tone: { gone: range(0, i) } }, halves: { cells: halves.map(short), at: j < halves.length ? { j } : {}, tone: { gone: range(0, j), now: fresh ? [halves.length - 1] : [] } }, sum: flow(sum, all) })
        yield { at: 'begin', say: `Sort the fountains from large to small. The line of halves is empty, and the goal is ${short(all / 2)}.`, vars: { turns }, ...draw(false) }
        while (sum > all / 2) {
          const first = j === halves.length || (i < sorted.length && sorted[i] >= halves[j])
          const other = first ? halves[j] : sorted[i], x = first ? sorted[i++] : halves[j++]
          halves.push(x / 2)
          sum -= x / 2
          turns++
          yield { at: ['choose', 'turn'], say: `${other === undefined ? `${short(x)} is the only front value` : `The fronts are ${short(x)} and ${short(other)}, so take ${x === other ? 'the one that is not turned yet' : short(x)}`}. Its half ${short(x / 2)} goes to the end of the halves. ${short(sum)} is left.`, vars: { turns }, ...draw(true) }
        }
        yield { at: 'end', say: `That is at most ${short(all / 2)}, after ${turns === 1 ? '1 turn' : `${turns} turns`}. The halves stand in falling order without any sorting.`, vars: { turns }, ...draw(false) }
        return turns
      },
      code: {
        python: `
def turns_to_half(litres):
    litres.sort(reverse=True)                            #@ begin
    halves, i, j = [], 0, 0                              #@ begin
    flowing = sum(litres)                                #@ begin
    goal = flowing / 2                                   #@ begin
    while flowing > goal:
        if j == len(halves) or (i < len(litres) and litres[i] >= halves[j]):   #@ choose
            half = litres[i] / 2
            i += 1
        else:
            half = halves[j] / 2
            j += 1
        halves.append(half)                              #@ turn
        flowing -= half                                  #@ turn
    return len(halves)                                   #@ end
`,
        js: `
function turnsToHalf(litres) {
  litres.sort((a, b) => b - a);                          //@ begin
  const halves = [];                                     //@ begin
  let i = 0, j = 0, flowing = 0;                         //@ begin
  for (const amount of litres) flowing += amount;        //@ begin
  const goal = flowing / 2;                              //@ begin
  while (flowing > goal) {
    const first = j === halves.length || (i < litres.length && litres[i] >= halves[j]);   //@ choose
    const half = (first ? litres[i++] : halves[j++]) / 2;   //@ turn
    halves.push(half);                                   //@ turn
    flowing -= half;                                     //@ turn
  }
  return halves.length;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int turnsToHalf(int[] litres) {
    int n = litres.length;
    Arrays.sort(litres);                                 //@ begin
    double flowing = 0;                                  //@ begin
    for (int amount : litres) flowing += amount;         //@ begin
    double goal = flowing / 2;                           //@ begin
    double[] halves = new double[n];                     //@ begin
    int i = n - 1, j = 0, turns = 0;                     //@ begin
    while (flowing > goal) {
      boolean first = j == turns || (i >= 0 && litres[i] >= halves[j]);   //@ choose
      double half = (first ? litres[i--] : halves[j++]) / 2;   //@ turn
      halves[turns++] = half;                            //@ turn
      flowing -= half;                                   //@ turn
    }
    return turns;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

int turnsToHalf(vector<int> litres) {
  sort(litres.begin(), litres.end(), greater<int>());    //@ begin
  vector<double> halves;                                 //@ begin
  size_t i = 0, j = 0;                                   //@ begin
  double flowing = 0;                                    //@ begin
  for (int amount : litres) flowing += amount;           //@ begin
  double goal = flowing / 2;                             //@ begin
  while (flowing > goal) {
    bool first = j == halves.size() || (i < litres.size() && litres[i] >= halves[j]);   //@ choose
    double half = (first ? litres[i++] : halves[j++]) / 2;   //@ turn
    halves.push_back(half);                              //@ turn
    flowing -= half;                                     //@ turn
  }
  return halves.size();                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Turns each valve only once', js: turning({ drop: true }) },
    { name: 'Rounds the halves down', js: turning({ saved: 'heap[0] - Math.floor(heap[0] / 2)', rest: 'Math.floor(heap[0] / 2)' }) },
    { name: 'Goes on until less than half is left', js: turning({ until: 'flowing >= goal' }) },
    { name: 'Rounds the goal down', js: turning({ goal: 'Math.floor(sum / 2)' }) },
    { name: 'Counts a turn as closing the valve', js: turning({ saved: 'heap[0]', drop: true }) },
    { name: 'Adds up in 32 bits', js: turning({ sum: '(sum | 0)' }) },
    { name: 'Counts in whole hundredths', js: turning({ start: 'litres.map((amount) => amount * 100)', saved: 'heap[0] - Math.floor(heap[0] / 2)', rest: 'Math.floor(heap[0] / 2)' }) },
  ],
  mistakes: [
    { title: 'Forgetting the half', text: 'Whoever takes the largest off the heap has to put its half back. A half of 20 is still larger than a fountain with 19.', wrong: 'Turns each valve only once', shows: { litres: [64, 1, 1, 1] } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ 19 / 2 is 9. Then the sum sinks faster than the water does, and a turn is missing in the end. Keep the halves as `double`.', wrong: 'Rounds the halves down', shows: { litres: [11, 9, 7, 5, 3, 1] } },
    { title: 'Waiting for less than half', text: 'The town is content with exactly half. So the loop runs while the sum is **larger** than the goal.', wrong: 'Goes on until less than half is left', shows: { litres: [4, 4, 4, 4] } },
    { title: 'Rounding, or comparing with a tolerance', text: 'With 513 litres in one fountain and 1 litre in each of 512 others, ten turns leave less than a thousandth too much. That is still too much. Keep every digit and compare exactly, a `double` can do it here.' },
    { title: 'Adding up again after each turn', text: 'A new sum over all fountains costs as much as searching the largest. One turn changes the sum by exactly the half that was saved, so a single subtraction does it.' },
  ],
  questions: [
    { q: 'Can I trust a double in the comparison?', a: 'Here yes. Halving changes only the exponent of a double, so no half is ever rounded. With these limits a sum needs at most 43 binary digits from the first to the last, and a double keeps 53. So every sum is exact, and so is the comparison.' },
    { q: 'How would I do it with whole numbers only?', a: 'Multiply every number by 2 to the power of 20 at the start. No valve is turned more often than 20 times here, so all halves stay whole, and the largest sum still fits into 64 bits.' },
    { q: 'How many turns can there be at most?', a: 'As many as there are fountains. If every valve is turned once, exactly half is left. Choosing the largest each time never needs more than that.' },
    { q: 'Why not turn the valve that is closest to what is still missing?', a: 'It can save a little waste in the last turn, but never a turn. The number of turns is what counts, and for that only the largest savings matter.' },
  ],
  related: ['take-the-root-of-the-largest-pile', 'double-the-smallest-k-times', 'smash-the-two-heaviest', 'join-ropes-at-the-lowest-cost'],
}
