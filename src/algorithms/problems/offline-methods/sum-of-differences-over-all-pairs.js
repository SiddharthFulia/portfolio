const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const rising = (list) => [...list].sort((a, b) => a - b)
const metres = (n) => (n === 1 ? '1 metre' : `${n} metres`)
// Every cable as a bar: [left end, right end, first station, second station], laid into as few lines as possible
function cablesOf(places, pairs) {
  const wide = Math.max(1, Math.max(...places) - Math.min(...places)), bars = pairs.map(([i, j]) => [Math.min(places[i], places[j]), Math.max(places[i], places[j])])
  const ends = [], row = Array(bars.length).fill(0)
  for (const b of range(0, bars.length).sort((p, q) => bars[p][0] - bars[q][0] || bars[q][1] - bars[p][1])) {
    const [from, to] = bars[b], free = ends.findIndex((end) => end <= from), line = free < 0 ? ends.length : free
    ends[line] = Math.max(to, from + wide / 20)
    row[b] = line
  }
  const named = bars.map(([from, to]) => [from, to, (to - from) / wide < 0.1 ? '' : String(to - from)])
  return (count = bars.length, tone = {}, at = {}) => ({ bars: named.slice(0, count), row: row.slice(0, count), tone, at })
}
const allPairs = (n) => range(0, n).flatMap((i) => range(i + 1, n).map((j) => [i, j]))
const pairsByEnd = (n) => range(0, n).flatMap((j) => range(0, j).map((i) => [i, j]))

export default {
  rank: 416,
  title: 'Sum of differences over all pairs',
  known: ['contribution technique', 'mean absolute difference'],
  also: ['sum of absolute differences of all pairs', 'sum of distances between all points on a line', 'Gini mean difference'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['sorting', 'prefix sums', 'maths'],
  topics: ['sorting', 'arrays'],
  about: 'Every two numbers of a list have a difference. Add up all of them, without looking at five billion pairs.',

  task: [
    'Along a straight coast stand some lighthouses. The list `places` says at which metre of the coast each one stands, in no special order, and several can stand at the same metre.',
    'Every two lighthouses get a cable of their own, which runs along the coast from one to the other. Return the length of all cables together, in metres.',
  ],
  call: {
    name: 'cableLength',
    takes: { places: { type: 'int[]', label: 'Places in metres', min: 0, max: 1000000, least: 1, upTo: 100000, most: 5 } },
    gives: 'long',
  },
  examples: [
    { in: { places: [7, 2, 10, 4, 7] }, out: 38, why: 'Five lighthouses have ten pairs. The cables are 5, 3, 3, 0, 8, 2, 5, 6, 3 and 3 metres long. The two at metre 7 need no cable between them, but each has one to all others.' },
    { in: { places: [20, 50, 20] }, out: 60, why: 'Two cables of 30 metres go to the one at 50. They run side by side, and both count.' },
    { in: { places: [15] }, out: 0, why: 'A single lighthouse has no partner.' },
  ],
  limits: [
    { is: '1 to 100,000 lighthouses', so: 'They have almost 5 billion pairs, too many to look at each.' },
    { is: 'Places from 0 to 1,000,000', so: 'All cables together can be 2,500,000,000,000,000 metres long. Add up in 64 bits.' },
  ],
  hints: [
    'Does the order of the list matter for the answer? If not, which order would you like to have?',
    'Take a short piece of the coast between two neighbouring lighthouses. Which cables run through it, and how can you count them without listing them?',
    'With 2 lighthouses on the left of the piece and 3 on the right, every cable through it joins one of the 2 with one of the 3.',
  ],
  asks: {
    views: { cables: { type: 'intervals', label: 'one cable for every two lighthouses' }, places: { type: 'row', label: 'places', index: false } },
    *steps({ places }) {
      const pairs = allPairs(5), draw = cablesOf(places, pairs), total = pairs.reduce((s, [i, j]) => s + Math.abs(places[i] - places[j]), 0)
      const of = (i) => pairs.flatMap((p, k) => (p.includes(i) ? [k] : []))
      yield { say: 'Five lighthouses stand at the metres 7, 2, 10, 4 and 7 of a coast.', vars: {}, cables: draw(0), places: { cells: places } }
      yield { say: 'The one at 2 gets four cables, one to each of the others. They are 5, 8, 2 and 5 metres long.', vars: {}, cables: draw(10, { good: of(1), gone: range(0, 10).filter((k) => !of(1).includes(k)) }), places: { cells: places, tone: { now: [1] } } }
      yield { say: 'So do all others. That makes ten cables. Those that run side by side are not shared, each one counts in full.', vars: {}, cables: draw(10, { pair: range(0, 10) }), places: { cells: places } }
      yield { say: 'Joining only neighbours is not enough. That would be 8 metres, from 2 to 10.', vars: {}, cables: draw(10, { bad: [1, 3, 5, 9], gone: [0, 2, 4, 6, 7, 8] }), places: { cells: places } }
      yield { say: 'The two at 7 stand together, so their cable has length 0. It adds nothing.', vars: {}, cables: draw(10, { now: [3] }), places: { cells: places, tone: { now: [0, 4] } } }
      yield { say: `Asked for is the length of all ten together: ${total} metres.`, vars: { answer: total }, cables: draw(10, { good: range(0, 10) }), places: { cells: places } }
    },
  },
  cases: [
    { name: 'Two lighthouses', in: { places: [90, 25] } },
    { name: 'All at the same place', in: { places: [6, 6, 6, 6] } },
    { name: 'Same distance everywhere', in: { places: [0, 10, 20, 30, 40] } },
    { name: 'From right to left', in: { places: [31, 18, 9, 5, 2] } },
    { name: 'Two groups far apart', in: { places: [1, 2, 900, 1, 901] } },
    { name: 'One, two and three digits', in: { places: [100, 9, 20, 3, 11] } },
    { name: 'Both ends of the coast', in: { places: [1000000, 0, 1000000, 0] } },
  ],
  large: [1000, 100000],
  random(r, n) { const top = n === undefined ? r.pick([6, 30, 400]) : 1000000; return { places: r.ints(n ?? r.int(1, 5), 0, top) } },
  worst: (n) => ({ places: range(0, n).map((i) => (i % 2 ? 1000000 - (i % 1000) : i % 1000)) }),

  approaches: [
    {
      id: 'measure-every-cable',
      name: 'Measure every cable',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n lighthouses have n · (n − 1) / 2 pairs. For 100,000 that is almost 5 billion subtractions.',
      idea: ['Go through all pairs. To meet each pair once only, join every lighthouse with those that come after it in the list. Take the larger place minus the smaller one and add it up.'],
      right: 'Of two lighthouses one comes earlier in the list, so their cable is measured there and not a second time. The length does not depend on which one is named first.',
      use: 'Up to a few thousand numbers, or to check a faster solution on small inputs.',
      views: { cables: { type: 'intervals', label: 'the cables so far' }, places: { type: 'row', label: 'places', index: false } },
      *steps({ places }) {
        const n = places.length, pairs = allPairs(n), draw = cablesOf(places, pairs)
        let total = 0
        yield { at: 'begin', say: `Looked for: the length of all cables together. ${n === 1 ? 'With one lighthouse there is none.' : `${n} lighthouses make ${pairs.length} ${pairs.length === 1 ? 'pair' : 'pairs'}, so measure ${pairs.length === 1 ? 'one cable' : `${pairs.length} cables`}.`}`, vars: { total }, cables: draw(0), places: { cells: places } }
        for (const [k, [i, j]] of pairs.entries()) {
          const a = places[i], b = places[j], d = Math.abs(a - b)
          total += d
          yield { at: 'add', say: a === b ? `Both stand at ${a}. Their cable has no length, still ${total}.` : `From ${a} to ${b}: ${Math.max(a, b)} − ${Math.min(a, b)} = ${d}. Together ${total}.`, vars: { total }, cables: draw(k + 1, { now: [k] }), places: { cells: places, tone: { now: [i, j], gone: range(0, i) } } }
        }
        yield { at: 'end', say: n === 1 ? 'The answer is 0.' : `Every pair was measured once. The answer is ${total}.`, vars: { total }, cables: draw(pairs.length, { good: range(0, pairs.length) }), places: { cells: places } }
        return total
      },
      code: {
        python: `
def cable_length(places):
    total = 0                                    #@ begin
    for i in range(len(places)):
        for j in range(i + 1, len(places)):
            total += abs(places[i] - places[j])  #@ add
    return total                                 #@ end
`,
        js: `
function cableLength(places) {
  let total = 0;                                 //@ begin
  for (let i = 0; i < places.length; i++) {
    for (let j = i + 1; j < places.length; j++) {
      total += Math.abs(places[i] - places[j]);  //@ add
    }
  }
  return total;                                  //@ end
}
`,
        java: `
class Solution {
  static long cableLength(int[] places) {
    long total = 0;                              //@ begin
    for (int i = 0; i < places.length; i++) {
      for (int j = i + 1; j < places.length; j++) {
        total += Math.abs(places[i] - places[j]);   //@ add
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long cableLength(const vector<int>& places) {
  long long total = 0;                           //@ begin
  for (size_t i = 0; i < places.size(); i++) {
    for (size_t j = i + 1; j < places.size(); j++) {
      total += abs(places[i] - places[j]);       //@ add
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'add-one-lighthouse',
      name: 'Sort, then add one lighthouse after the other',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort. In the walk after it every lighthouse takes one multiplication and two additions, however many cables it gets.',
      idea: [
        'Sort the places and add the lighthouses from left to right. Each new one gets a cable to all that stand already, and it is the larger end of every one of them.',
        'So its cables need not be measured one by one. If `i` lighthouses stand before it at places that add up to `before`, the new cables are `i · x − before` long together. Then add `x` to `before` and go on.',
      ],
      right: 'The cables to the places `p`, `q` and `r` have the lengths `x − p`, `x − q` and `x − r`. In the sum `x` is there three times, and `p + q + r` is taken away. That is true for any number of places. Every cable is counted at its right end, so exactly once.',
      use: 'When the numbers come in sorted order, one after the other. For any order keep two Fenwick trees, for the number and the sum of the places. The smaller places count as above, the larger ones add their sum minus their number times `x`.',
      views: { cables: { type: 'intervals', label: 'the cables so far' }, places: { type: 'row', label: 'places, sorted', index: false } },
      *steps({ places }) {
        const sorted = rising(places), n = sorted.length, draw = cablesOf(sorted, pairsByEnd(n))
        let total = 0, before = 0, count = 0
        yield { at: 'sort', say: `Looked for: the length of all cables. ${n === 1 ? 'One lighthouse has none.' : 'Sort the places. From left to right, each new lighthouse gets a cable to all that stand already.'}`, vars: { total, before }, cables: draw(0), places: { cells: sorted } }
        for (const [i, x] of sorted.entries()) {
          const add = i * x - before
          total += add
          yield { at: ['add', 'keep'], say: !i ? `The first one stands at ${x}. There is nothing to join it with.` : `${x} gets ${i === 1 ? `one cable, to ${sorted[0]}` : `${i} cables, to ${words(sorted.slice(0, i))}`}. ${i} × ${x} minus ${before}, the sum of ${i === 1 ? 'that place' : 'these places'}, is ${add}. Together ${total}.`, vars: { x, before, total }, cables: draw(count + i, { now: range(count, count + i) }), places: { cells: sorted, tone: { now: [i], pair: range(0, i), gone: range(i + 1, n) } } }
          count += i
          before += x
        }
        yield { at: 'end', say: count ? `All ${count === 1 ? 'cables are' : `${count} cables are`} in, after ${n} steps. The answer is ${total}.` : 'The answer is 0.', vars: { total }, cables: draw(count, { good: range(0, count) }), places: { cells: sorted } }
        return total
      },
      code: {
        python: `
def cable_length(places):
    total, before = 0, 0
    for i, x in enumerate(sorted(places)):       #@ sort
        total += i * x - before                  #@ add
        before += x                              #@ keep
    return total                                 #@ end
`,
        js: `
function cableLength(places) {
  const sorted = [...places].sort((a, b) => a - b);   //@ sort
  let total = 0, before = 0;
  for (let i = 0; i < sorted.length; i++) {
    total += i * sorted[i] - before;             //@ add
    before += sorted[i];                         //@ keep
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long cableLength(int[] places) {
    int[] sorted = places.clone();
    Arrays.sort(sorted);                         //@ sort
    long total = 0, before = 0;
    for (int i = 0; i < sorted.length; i++) {
      total += (long) i * sorted[i] - before;    //@ add
      before += sorted[i];                       //@ keep
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long cableLength(vector<int> places) {
  sort(places.begin(), places.end());            //@ sort
  long long total = 0, before = 0;
  for (size_t i = 0; i < places.size(); i++) {
    total += (long long)i * places[i] - before;  //@ add
    before += places[i];                         //@ keep
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'count-cables-per-gap',
      name: 'Count how many cables run through each gap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'One sort, and then a multiplication for each of the n − 1 gaps between neighbours.',
      idea: [
        'Do not ask how long each cable is. Ask how many cables lie on each piece of the coast. Between two neighbouring lighthouses no cable begins or ends, so their number stays the same all along this gap.',
        'A cable runs through the gap if it joins one from the left side with one from the right side. With `i` on the left and `n − i` on the right these are `i · (n − i)` cables. Multiply by the width of the gap and add up all gaps.',
      ],
      right: 'A cable is as long as all the gaps it runs through together. So counting each gap once for every cable on it gives the same total as measuring every cable. And each lighthouse on the left has exactly one cable to each one on the right, which makes the product.',
      use: 'The picture to remember for all sums over pairs or over ranges: do not add up the pairs, ask in how many of them each piece takes part. In a tree the same counting works for every edge.',
      views: { cables: { type: 'intervals', label: 'all cables' }, places: { type: 'row', label: 'places, sorted', index: false } },
      *steps({ places }) {
        const sorted = rising(places), n = sorted.length, pairs = pairsByEnd(n), draw = cablesOf(sorted, pairs)
        let total = 0
        yield { at: 'sort', say: n === 1 ? 'One lighthouse has no cable, so there is nothing to count.' : 'Looked for: the length of all cables. Sort the places and look at one gap between neighbours at a time. How many cables run through it?', vars: { total }, cables: draw(), places: { cells: sorted } }
        for (let i = 1; i < n; i++) {
          const a = sorted[i - 1], b = sorted[i], gap = b - a, through = i * (n - i)
          total += gap * through
          yield { at: ['gap', 'add'], say: gap ? `From ${a} to ${b}: ${i} on the left, ${n - i} on the right, so ${i} × ${n - i} = ${through} ${through === 1 ? 'cable runs' : 'cables run'} through. ${through} × ${metres(gap)} = ${gap * through}. Together ${total}.` : `Two stand at ${a}. The gap between them has no width, so it adds nothing. Still ${total}.`, vars: { gap, through, total }, cables: draw(pairs.length, gap ? { now: pairs.flatMap(([p, q], k) => (p < i && q >= i ? [k] : [])), gone: pairs.flatMap(([p, q], k) => (p < i && q >= i ? [] : [k])) } : { gone: range(0, pairs.length) }, gap ? { from: a, to: b } : { here: a }), places: { cells: sorted, span: { left: [0, i - 1], right: [i, n - 1] }, tone: { now: [i - 1, i] } } }
        }
        yield { at: 'end', say: n === 1 ? 'The answer is 0.' : `${n === 2 ? 'The gap was' : `All ${n - 1} gaps were`} counted, and no cable was measured. The answer is ${total}.`, vars: { total }, cables: draw(pairs.length, { good: range(0, pairs.length) }), places: { cells: sorted } }
        return total
      },
      code: {
        python: `
def cable_length(places):
    ordered = sorted(places)                     #@ sort
    n, total = len(ordered), 0
    for i in range(1, n):
        gap = ordered[i] - ordered[i - 1]        #@ gap
        total += gap * i * (n - i)               #@ add
    return total                                 #@ end
`,
        js: `
function cableLength(places) {
  const sorted = [...places].sort((a, b) => a - b), n = sorted.length;   //@ sort
  let total = 0;
  for (let i = 1; i < n; i++) {
    const gap = sorted[i] - sorted[i - 1];       //@ gap
    total += gap * i * (n - i);                  //@ add
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long cableLength(int[] places) {
    int[] sorted = places.clone();
    Arrays.sort(sorted);                         //@ sort
    int n = sorted.length;
    long total = 0;
    for (int i = 1; i < n; i++) {
      long gap = sorted[i] - sorted[i - 1];      //@ gap
      total += gap * i * (n - i);                //@ add
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long cableLength(vector<int> places) {
  sort(places.begin(), places.end());            //@ sort
  int n = places.size();
  long long total = 0;
  for (int i = 1; i < n; i++) {
    long long gap = places[i] - places[i - 1];   //@ gap
    total += gap * i * (n - i);                  //@ add
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Joins only neighbours',
      js: `
function cableLength(places) {
  const sorted = [...places].sort((a, b) => a - b);
  return sorted[sorted.length - 1] - sorted[0];
}
`,
    },
    {
      name: 'Counts every cable from both ends',
      js: `
function cableLength(places) {
  const sorted = [...places].sort((a, b) => a - b), n = sorted.length;
  let total = 0;
  for (let i = 1; i < n; i++) total += 2 * (sorted[i] - sorted[i - 1]) * i * (n - i);
  return total;
}
`,
    },
    {
      name: 'Keeps only one lighthouse for each place',
      js: `
function cableLength(places) {
  const sorted = [...new Set(places)].sort((a, b) => a - b), n = sorted.length;
  let total = 0;
  for (let i = 1; i < n; i++) total += (sorted[i] - sorted[i - 1]) * i * (n - i);
  return total;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function cableLength(places) {
  const sorted = [...places].sort((a, b) => a - b), n = sorted.length;
  let total = 0;
  for (let i = 1; i < n; i++) total = (total + (sorted[i] - sorted[i - 1]) * i * (n - i)) | 0;
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining only neighbours', text: 'After sorting it is tempting to add up the gaps alone. That gives the way from the first to the last lighthouse. The cables in between lie on the same gaps again, and they are what the counting is about.', wrong: 'Joins only neighbours', shows: { places: [1, 2, 3] } },
    { title: 'Meeting every pair twice', text: 'Two loops over the whole list see the pair 4 and 9 and later the pair 9 and 4. Begin the inner loop behind the outer one, or halve the result.', wrong: 'Counts every cable from both ends', shows: { places: [4, 9] } },
    { title: 'Removing equal places', text: 'Two lighthouses at one metre have no cable between them, but both have cables to all others. Without repeats some of these are missing.', wrong: 'Keeps only one lighthouse for each place', shows: { places: [3, 3, 8] } },
    { title: 'Multiplying in 32 bits', text: 'With 50,000 lighthouses on each side 2.5 billion cables run through one gap. That alone is too much for an `int`. In Java and C++ one factor has to be a 64-bit number before the multiplication, not after it.' },
  ],
  questions: [
    { q: 'Why may the list be sorted at all?', a: 'Because the total does not depend on the order in which the lighthouses are named. Sorting changes who comes first in a pair, but not how far the two are apart.' },
    { q: 'Can it be done without sorting?', a: 'Yes, because the places end at 1,000,000. Count how many lighthouses stand at each metre and walk along the coast once. On every metre the number on the left times the number on the right tells how many cables lie there. That is n steps for counting and one for each metre.' },
    { q: 'How do I get the average distance?', a: 'Divide the total by the number of pairs, n · (n − 1) / 2. This average is used to say how unequal numbers are, for example incomes.' },
    { q: 'Does it work for points on a map?', a: 'If the way follows streets that run at right angles, yes: do it once for the first coordinates and once for the second ones, and add both. For the straight distance there is no such split, because of the square root.' },
    { q: 'What if the squares of the differences are asked for?', a: 'That is even shorter and needs no order. n times the sum of all squares minus the square of the sum gives the total over all pairs. With the limits here it can be too large for 64 bits.' },
  ],
}
