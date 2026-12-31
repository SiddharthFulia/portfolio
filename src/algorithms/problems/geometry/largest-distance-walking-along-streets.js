const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = (p) => `(${p[0]}, ${p[1]})`
const walk = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])
const turned = ([x, y]) => [x + y, y - x || 0]
const blocks = (n) => `${n} ${n === 1 ? 'block' : 'blocks'}`
const put = (v) => (v < 0 ? `(${v})` : `${v}`)
const least = (list) => list.reduce((a, b) => Math.min(a, b)), most = (list) => list.reduce((a, b) => Math.max(a, b))
// The way from one kiosk to another: first along the level street, then along the upright one
function streets(kiosks, way, look = 'now', tone = {}) {
  if (!way) return { points: kiosks, tone }
  const [i, j] = way, p = kiosks[i], q = kiosks[j], corner = [q[0], p[1]], straight = p[0] === q[0] || p[1] === q[1]
  return straight ? { points: kiosks, lines: [[i, j, look]], tone } : { points: [...kiosks, corner], lines: [[i, kiosks.length, look], [kiosks.length, j, look]], tone: { ...tone, gone: [...(tone.gone ?? []), kiosks.length] } }
}
// Lines around a list of places, over helper points at the end
const ring = (points, corners, look, tone) => { const all = [...points], at = corners.map((c) => { const i = all.findIndex((p) => p[0] === c[0] && p[1] === c[1]); return i < 0 ? all.push(c) - 1 : i }); return { points: all, lines: at.map((a, k) => [a, at[(k + 1) % at.length], look]).filter(([a, b], k, list) => a !== b && !list.slice(0, k).some(([c, d]) => (a === c && b === d) || (a === d && b === c))), tone: { ...tone, gone: [...(tone.gone ?? []), ...range(points.length, all.length)] } } }
const CITY = { type: 'plane', label: 'the kiosks in the city' }

export default {
  rank: 666,
  title: 'Largest distance walking along streets',
  known: ['Manhattan distance', 'rotation by 45 degrees'],
  also: ['maximum Manhattan distance', 'taxicab distance', 'farthest pair in L1', 'Chebyshev distance'],
  level: 'medium',
  tags: ['geometry', 'maths', 'sorting'],
  topics: [],
  about: 'Every walk follows level and upright streets. Turn the map by 45 degrees, and the farthest two points show themselves.',

  task: [
    'In a city all streets run exactly from west to east or from south to north, one block apart. `kiosks` holds the places of the kiosks as `[x, y]`, each at a crossing. Whoever walks from one kiosk to another has to stay on the streets. From (2, 2) to (9, 7) that is 7 blocks across and 5 up, so 12 blocks.',
    'Return how many blocks the walk between the two kiosks takes that are farthest apart in this way. Several kiosks may stand at the same crossing. If there is only one kiosk, return 0.',
  ],
  call: {
    name: 'longestWalk',
    takes: { kiosks: { type: 'int[][]', label: 'Places of the kiosks', min: -1000000000, max: 1000000000, least: 1, upTo: 50000, wide: 2, most: 7 } },
    gives: 'long',
    valid({ kiosks }) { if (kiosks.some((p) => p.length !== 2)) return 'Every kiosk needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { kiosks: [[4, 4], [0, 8], [2, 2], [9, 7], [5, 6]] }, out: 12, why: 'From (2, 2) to (9, 7). As the crow flies (0, 8) and (9, 7) are farther apart, but there the walk has only 10 blocks.' },
    { in: { kiosks: [[7, 2], [0, 9], [3, 3], [6, 5]] }, out: 14, why: 'From (0, 9) down to (7, 2): 7 blocks across and 7 down.' },
    { in: { kiosks: [[5, 5], [5, 5]] }, out: 0, why: 'Both kiosks stand at the same crossing.' },
  ],
  limits: [
    { is: '1 to 50,000 kiosks', so: 'There are 1.25 billion pairs. One walk along the list is enough, if you know which numbers to keep.' },
    { is: 'x and y from -1,000,000,000 to 1,000,000,000', so: 'The longest walk can have 4 billion blocks. The answer needs 64 bits, also while you work it out.' },
  ],
  hints: [
    'The walk is the difference across plus the difference up, both without sign. If both signs were known, the sum could be sorted into one part for each kiosk.',
    'Suppose one kiosk is further right **and** further up than the other. Then the walk is `(x2 + y2) - (x1 + y1)`. What is it if the other one is further right but further down?',
    'So each kiosk needs only the two numbers x + y and y - x. Mark the places with these two numbers on a new map. What has happened to the city?',
  ],
  asks: {
    views: { city: CITY },
    *steps({ kiosks }) {
      yield { say: 'Five kiosks in a city. All ways run along level and upright streets.', city: streets(kiosks) }
      yield { say: 'From (4, 4) to (5, 6) you go 1 block across and 2 up. That is a walk of 3 blocks.', city: streets(kiosks, [0, 4], 'now', { now: [0, 4] }) }
      yield { say: '(0, 8) and (9, 7) are the two with the longest straight line between them. But the walk has only 9 + 1 = 10 blocks.', city: streets(kiosks, [1, 3], 'bad', { bad: [1, 3] }) }
      yield { say: 'From (2, 2) to (9, 7) it is 7 + 5 = 12 blocks. No other two are farther apart on foot, so the answer is 12.', city: streets(kiosks, [2, 3], 'good', { good: [2, 3] }) }
    },
  },
  cases: [
    { name: 'A single kiosk', in: { kiosks: [[-3, 8]] } },
    { name: 'All along one street', in: { kiosks: [[14, 2], [7, 2], [19, 2], [10, 2]] } },
    { name: 'All above each other', in: { kiosks: [[3, 7], [3, -4], [3, 0]] } },
    { name: 'A level pair and a slanted pair', in: { kiosks: [[0, 3], [10, 3], [2, 0], [8, 5]] } },
    { name: 'On a line that falls', in: { kiosks: [[2, 6], [0, 8], [8, 0], [5, 3]] } },
    { name: 'A square on its tip', in: { kiosks: [[4, 0], [8, 4], [4, 8], [0, 4]] } },
    { name: 'All below zero', in: { kiosks: [[-12, -5], [-2, -6], [-9, -9], [-4, -2]] } },
    { name: 'The four corners of the largest city', in: { kiosks: [[-1000000000, -1000000000], [1000000000, 1000000000], [-1000000000, 1000000000], [1000000000, -1000000000]] } },
    { name: 'Only two corners, one above the other', in: { kiosks: [[-1000000000, 1000000000], [999999999, -999999999], [0, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const m = n ? 1000000000 : 9
    return { kiosks: r.list(n ?? r.int(2, 7), () => [r.int(n ? -m : 0, m), r.int(n ? -m : 0, n ? m : 8)]) }
  },
  // Every kiosk lies a little further out than the ones before
  worst: (n) => ({ kiosks: range(0, n).map((i) => { const far = 900000000 - (n - i) * 1000; return i % 2 ? [far, 500 - i] : [-far, i - 500] }) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Measure the walk for every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each kiosk is paired with all kiosks after it, together n · (n - 1) / 2 pairs.',
      idea: [
        'Take each kiosk and go through all that come after it in the list. The walk is the difference of the two x plus the difference of the two y, both without sign. Remember the longest one.',
        'Which way you choose does not matter, as long as you never turn back: first across and then up, or in many small steps. The number of blocks is the same.',
      ],
      right: 'Every pair comes up exactly once, in the turn of the one that stands earlier in the list. So the longest walk is among those that are measured.',
      use: 'For up to a few thousand places, or if you want to know the two kiosks and all their distances anyway.',
      views: { city: CITY },
      *steps({ kiosks }) {
        const n = kiosks.length
        let longest = 0, pair = null
        yield { at: 'start', say: `Measure every pair. With ${n} ${n === 1 ? 'kiosk' : 'kiosks'} there ${n === 2 ? 'is only one' : `are ${(n * (n - 1)) / 2} of them`}.`, vars: { longest }, city: streets(kiosks) }
        for (let i = 0; i + 1 < n; i++) {
          const after = range(i + 1, n), j = after.reduce((a, b) => (walk(kiosks[i], kiosks[b]) > walk(kiosks[i], kiosks[a]) ? b : a)), d = walk(kiosks[i], kiosks[j]), more = d > longest, old = longest
          if (more) { longest = d; pair = [i, j] }
          yield { at: more ? ['measure', 'better'] : 'measure', say: `${name(kiosks[i])}: of ${after.length === 1 ? 'the one kiosk' : `the ${after.length} kiosks`} after it, ${name(kiosks[j])} is the farthest, ${Math.abs(kiosks[i][0] - kiosks[j][0])} + ${Math.abs(kiosks[i][1] - kiosks[j][1])} = ${blocks(d)}. ${more ? 'That is the longest walk so far.' : `Not more than ${old}.`}`, vars: { longest }, city: streets(kiosks, [i, j], more ? 'good' : 'now', { [more ? 'good' : 'now']: [i, j], gone: range(0, i) }) }
        }
        yield { at: 'end', say: pair ? `All pairs are measured. The longest walk leads from ${name(kiosks[pair[0]])} to ${name(kiosks[pair[1]])} and has ${blocks(longest)}.` : 'No two kiosks are at different places, so the answer is 0.', vars: { longest }, city: streets(kiosks, pair, 'good', pair ? { good: pair } : {}) }
        return longest
      },
      code: {
        python: `
def longest_walk(kiosks):
    longest = 0                              #@ start
    for i, (x, y) in enumerate(kiosks):
        for j in range(i + 1, len(kiosks)):
            u, v = kiosks[j]
            blocks = abs(u - x) + abs(v - y)   #@ measure
            if blocks > longest:
                longest = blocks             #@ better
    return longest                           #@ end
`,
        js: `
function longestWalk(kiosks) {
  let longest = 0;                           //@ start
  for (let i = 0; i < kiosks.length; i++) {
    const x = kiosks[i][0], y = kiosks[i][1];
    for (let j = i + 1; j < kiosks.length; j++) {
      const blocks = Math.abs(kiosks[j][0] - x) + Math.abs(kiosks[j][1] - y);   //@ measure
      if (blocks > longest) longest = blocks;   //@ better
    }
  }
  return longest;                            //@ end
}
`,
        java: `
class Solution {
  static long longestWalk(int[][] kiosks) {
    long longest = 0;                        //@ start
    for (int i = 0; i < kiosks.length; i++) {
      long x = kiosks[i][0], y = kiosks[i][1];
      for (int j = i + 1; j < kiosks.length; j++) {
        long blocks = Math.abs(kiosks[j][0] - x) + Math.abs(kiosks[j][1] - y);   //@ measure
        if (blocks > longest) longest = blocks;   //@ better
      }
    }
    return longest;                          //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

long long longestWalk(const vector<vector<int>>& kiosks) {
  long long longest = 0;                     //@ start
  int n = kiosks.size();
  for (int i = 0; i < n; i++) {
    long long x = kiosks[i][0], y = kiosks[i][1];
    for (int j = i + 1; j < n; j++) {
      long long blocks = llabs(kiosks[j][0] - x) + llabs(kiosks[j][1] - y);   //@ measure
      if (blocks > longest) longest = blocks;   //@ better
    }
  }
  return longest;                            //@ end
}
`,
      },
    },
    {
      id: 'from-west-to-east',
      name: 'Go from west to east and keep two numbers',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The sort takes most of the time. The walk through the sorted kiosks needs a fixed number of steps for each.',
      idea: [
        'Two differences without sign are awkward. The one across becomes harmless if you sort the kiosks from west to east: everything before the present kiosk is further left, or level with it.',
        'For the difference up there are two cases. If the present kiosk is higher, the walk is `(x + y)` of this one minus `(x + y)` of the earlier one. If it is lower, the walk is `(x - y)` of this one minus `(x - y)` of the earlier one.',
        'In both cases the best partner is the one with the smallest number so far. So keep the smallest `x + y` and the smallest `x - y`, and compare every kiosk with these two.',
      ],
      right: 'You do not even have to know which case it is. The wrong one of the two differences is never larger than the walk, as it takes away a part that should be added. So the larger one of the two is the walk to this partner, and no comparison promises too much. Every pair is covered when the kiosk further east has its turn.',
      use: 'When the kiosks come sorted anyway. The trick also works with a condition on the partner, for example that it has to come earlier.',
      views: { city: CITY },
      *steps({ kiosks }) {
        const n = kiosks.length, sorted = range(0, n).sort((a, b) => kiosks[a][0] - kiosks[b][0]), sum = (i) => kiosks[i][0] + kiosks[i][1], gap = (i) => kiosks[i][0] - kiosks[i][1]
        let s = sorted[0], g = sorted[0], longest = 0, pair = null
        yield { at: 'sort', say: `Sorted from west to east, the first kiosk is ${name(kiosks[s])}. Its x + y is ${sum(s)} and its x - y is ${gap(s)}. Both are the smallest so far.`, vars: { low_sum: sum(s), low_gap: gap(s), longest }, city: streets(kiosks, null, 'now', { now: [s] }) }
        for (let k = 1; k < n; k++) {
          const i = sorted[k], up = sum(i) - sum(s), down = gap(i) - gap(g), d = Math.max(up, down, 0), with_ = up >= down ? s : g, more = d > longest
          if (more) { longest = d; pair = [with_, i] }
          const say = `${name(kiosks[i])}: x + y is ${sum(i)}, ${up < 0 ? 'the new smallest' : `${up} more than the smallest`}. x - y is ${gap(i)}, ${down < 0 ? 'the new smallest' : `${down} more than the smallest`}. ${more ? `So ${name(kiosks[with_])} is ${blocks(d)} away, the longest walk so far.` : `Not more than ${longest}.`}`
          if (sum(i) < sum(s)) s = i
          if (gap(i) < gap(g)) g = i
          yield { at: ['keep', 'compare'], say, vars: { low_sum: sum(s), low_gap: gap(g), longest }, city: streets(kiosks, d > 0 ? [with_, i] : null, more ? 'good' : 'now', { now: [i], ...(d > 0 ? { pair: [with_] } : {}), gone: sorted.slice(0, k).filter((x) => x !== with_ || d <= 0) }) }
        }
        yield { at: 'end', say: `The easternmost kiosk was the last one. The longest walk has ${blocks(longest)}.`, vars: { low_sum: sum(s), low_gap: gap(g), longest }, city: streets(kiosks, pair, 'good', pair ? { good: pair } : {}) }
        return longest
      },
      code: {
        python: `
def longest_walk(kiosks):
    low_sum = low_gap = float("inf")
    longest = 0
    for x, y in sorted(kiosks):              #@ sort
        low_sum = min(low_sum, x + y)        #@ keep
        low_gap = min(low_gap, x - y)        #@ keep
        longest = max(longest, x + y - low_sum, x - y - low_gap)   #@ compare
    return longest                           #@ end
`,
        js: `
function longestWalk(kiosks) {
  let lowSum = Infinity, lowGap = Infinity, longest = 0;
  const sorted = [...kiosks].sort((a, b) => a[0] - b[0]);   //@ sort
  for (const [x, y] of sorted) {
    lowSum = Math.min(lowSum, x + y);        //@ keep
    lowGap = Math.min(lowGap, x - y);        //@ keep
    longest = Math.max(longest, x + y - lowSum, x - y - lowGap);   //@ compare
  }
  return longest;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long longestWalk(int[][] kiosks) {
    long lowSum = Long.MAX_VALUE, lowGap = Long.MAX_VALUE, longest = 0;
    int[][] sorted = kiosks.clone();
    Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));   //@ sort
    for (int[] p : sorted) {
      long sum = (long) p[0] + p[1], gap = (long) p[0] - p[1];
      lowSum = Math.min(lowSum, sum);        //@ keep
      lowGap = Math.min(lowGap, gap);        //@ keep
      longest = Math.max(longest, Math.max(sum - lowSum, gap - lowGap));   //@ compare
    }
    return longest;                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long longestWalk(const vector<vector<int>>& kiosks) {
  long long lowSum = LLONG_MAX, lowGap = LLONG_MAX, longest = 0;
  auto sorted = kiosks;
  sort(sorted.begin(), sorted.end());        //@ sort
  for (const auto& p : sorted) {
    long long sum = (long long)p[0] + p[1], gap = (long long)p[0] - p[1];
    lowSum = min(lowSum, sum);               //@ keep
    lowGap = min(lowGap, gap);               //@ keep
    longest = max({longest, sum - lowSum, gap - lowGap});   //@ compare
  }
  return longest;                            //@ end
}
`,
      },
    },
    {
      id: 'turn-the-map',
      name: 'Turn the map by 45 degrees',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each kiosk is looked at once and compared with four numbers. No sort and no pairs.',
      idea: [
        'Mark all places from which a kiosk can be reached in 4 blocks or less. That is no circle but a square that stands on its tip. If you turn the map by 45 degrees, it stands upright. And in an upright square it is easy to say how far away something is: look how far across and how far up it is, and take the larger one.',
        'Turning is simple arithmetic: the place `(x, y)` moves to `(x + y, y - x)`. On the new map the walk between two kiosks is the larger one of the two differences.',
        'So you only need the box around all kiosks on the new map. No walk is longer than the larger side of this box, and the two kiosks at the ends of that side are exactly that far apart. So the larger of width and height is the answer.',
      ],
      right: 'With a across and b up, both without sign, the walk is a + b. On the new map the two differences are a + b and the difference of a and b, in one order or the other, and the larger one is always a + b. No two kiosks can be farther apart than the box is wide or high. And at each edge of the box there really is a kiosk, so this distance does occur.',
      use: 'Whenever ways run along streets, or along the rows and columns of a grid. The turned map turns questions about walks into questions about upright boxes.',
      views: { city: CITY, map: { type: 'plane', label: 'the turned map: x + y across, y - x up' } },
      *steps({ kiosks }) {
        const n = kiosks.length, there = kiosks.map(turned), us = there.map((p) => p[0]), vs = there.map((p) => p[1])
        const reach = Math.max(1, Math.round(Math.max(most(kiosks.map((p) => p[0])) - least(kiosks.map((p) => p[0])), 4) * 0.45)), c = kiosks[0]
        const tip = [[c[0] + reach, c[1]], [c[0], c[1] + reach], [c[0] - reach, c[1]], [c[0], c[1] - reach]]
        const plain = (list) => ({ points: list })
        yield { at: 'start', say: 'Turn the city by 45 degrees. Each kiosk moves from (x, y) to (x + y, y - x). The map also gets a little larger, but that does no harm.', vars: {}, city: plain(kiosks), map: plain(there) }
        const near = range(1, n).filter((i) => walk(kiosks[i], c) <= reach)
        yield { at: 'start', say: `Everything within ${blocks(reach)} of ${name(c)} forms a square on its tip. On the turned map it stands upright. So there the larger one of two differences is the walk.`, vars: {}, city: ring(kiosks, tip, 'pair', { now: [0], pair: near }), map: ring(there, tip.map(turned), 'pair', { now: [0], pair: near }) }
        const box = (k) => { const u = us.slice(0, k), v = vs.slice(0, k), [a, b, l, h] = [least(u), most(u), least(v), most(v)]; return { a, b, l, h, wide: b - a, high: h - l, corners: [[a, l], [b, l], [b, h], [a, h]] } }
        for (let i = 0; i < n; i++) {
          const b = box(i + 1), old = i ? box(i) : null, grew = !old || b.wide > old.wide || b.high > old.high
          yield { at: ['across', 'up'], say: i ? `${name(kiosks[i])} is at ${name(there[i])} on the turned map. ${grew ? `The box grows and is now ${b.wide} wide and ${b.high} high.` : 'That is inside the box, so nothing changes.'}` : `${name(kiosks[0])} is at ${name(there[0])} on the turned map, because ${c[0]} + ${put(c[1])} = ${there[0][0]} and ${c[1]} - ${put(c[0])} = ${there[0][1]}. The box begins here.`, vars: { wide: b.wide, high: b.high }, city: { points: kiosks, tone: { now: [i], gone: range(i + 1, n) } }, map: ring(there, b.corners, 'kept', { now: [i], gone: range(i + 1, n) }) }
        }
        const b = box(n), wide = b.wide >= b.high, side = wide ? us : vs, i = side.indexOf(wide ? b.a : b.l), j = side.indexOf(wide ? b.b : b.h), answer = Math.max(b.wide, b.high)
        yield { at: 'end', say: `The box is ${b.wide} wide and ${b.high} high. ${answer ? `The larger one is the answer: the walk from ${name(kiosks[i])} to ${name(kiosks[j])} has ${blocks(answer)}.` : 'All kiosks are at one crossing, so the answer is 0.'}`, vars: { wide: b.wide, high: b.high }, city: streets(kiosks, answer ? [i, j] : null, 'good', answer ? { good: [i, j] } : {}), map: ring(there, b.corners, 'kept', answer ? { good: [i, j] } : {}) }
        return answer
      },
      code: {
        python: `
def longest_walk(kiosks):
    left = low = float("inf")                # the box on the turned map   #@ start
    right = top = float("-inf")              #@ start
    for x, y in kiosks:
        left = min(left, x + y)              #@ across
        right = max(right, x + y)            #@ across
        low = min(low, y - x)                #@ up
        top = max(top, y - x)                #@ up
    return max(right - left, top - low)      #@ end
`,
        js: `
function longestWalk(kiosks) {
  let left = Infinity, right = -Infinity;    // the box on the turned map   //@ start
  let low = Infinity, top = -Infinity;       //@ start
  for (const [x, y] of kiosks) {
    left = Math.min(left, x + y);            //@ across
    right = Math.max(right, x + y);          //@ across
    low = Math.min(low, y - x);              //@ up
    top = Math.max(top, y - x);              //@ up
  }
  return Math.max(right - left, top - low);  //@ end
}
`,
        java: `
class Solution {
  static long longestWalk(int[][] kiosks) {
    long left = Long.MAX_VALUE, right = Long.MIN_VALUE;   // on the turned map   //@ start
    long low = Long.MAX_VALUE, top = Long.MIN_VALUE;      //@ start
    for (int[] p : kiosks) {
      long across = (long) p[0] + p[1], up = (long) p[1] - p[0];
      left = Math.min(left, across);         //@ across
      right = Math.max(right, across);       //@ across
      low = Math.min(low, up);               //@ up
      top = Math.max(top, up);               //@ up
    }
    return Math.max(right - left, top - low);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long longestWalk(const vector<vector<int>>& kiosks) {
  long long left = LLONG_MAX, right = LLONG_MIN;   // on the turned map   //@ start
  long long low = LLONG_MAX, top = LLONG_MIN;      //@ start
  for (const auto& p : kiosks) {
    long long across = (long long)p[0] + p[1], up = (long long)p[1] - p[0];
    left = min(left, across);                //@ across
    right = max(right, across);              //@ across
    low = min(low, up);                      //@ up
    top = max(top, up);                      //@ up
  }
  return max(right - left, top - low);       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the pair with the longest straight line',
      js: `
function longestWalk(kiosks) {
  let far = 0, longest = 0;
  for (let i = 0; i < kiosks.length; i++) {
    for (let j = i + 1; j < Math.min(kiosks.length, i + 2000); j++) {
      const dx = Math.abs(kiosks[j][0] - kiosks[i][0]), dy = Math.abs(kiosks[j][1] - kiosks[i][1]);
      if (dx * dx + dy * dy > far) { far = dx * dx + dy * dy; longest = dx + dy; }
    }
  }
  return longest;
}
`,
    },
    {
      name: 'Adds the width and the height of the city',
      js: `
function longestWalk(kiosks) {
  const size = (k) => { let a = Infinity, b = -Infinity; for (const p of kiosks) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return b - a; };
  return size(0) + size(1);
}
`,
    },
    {
      name: 'Looks only at x + y',
      js: `
function longestWalk(kiosks) {
  let a = Infinity, b = -Infinity;
  for (const [x, y] of kiosks) { a = Math.min(a, x + y); b = Math.max(b, x + y); }
  return b - a;
}
`,
    },
    {
      name: 'Takes the larger difference on the map that is not turned',
      js: `
function longestWalk(kiosks) {
  const size = (k) => { let a = Infinity, b = -Infinity; for (const p of kiosks) { a = Math.min(a, p[k]); b = Math.max(b, p[k]); } return b - a; };
  return Math.max(size(0), size(1));
}
`,
    },
  ],
  mistakes: [
    { title: 'Measuring as the crow flies', text: 'A long level line and a slanted one that is a bit shorter: on foot the slanted one takes longer. So the pair with the longest straight line need not be the right one.', wrong: 'Takes the pair with the longest straight line', shows: { kiosks: [[0, 3], [10, 3], [2, 0], [8, 5]] } },
    { title: 'Putting the extremes together', text: 'The westernmost, the easternmost, the lowest and the highest kiosk can be four different ones. Their differences belong to two pairs and must not be added.', wrong: 'Adds the width and the height of the city', shows: { kiosks: [[0, 3], [6, 3], [3, 0], [3, 6]] } },
    { title: 'Only one of the two numbers', text: 'With x + y alone you find pairs in which one kiosk is further right and further up. If one is further right but further down, x + y can even be the same for both. Then y - x shows the distance.', wrong: 'Looks only at x + y', shows: { kiosks: [[0, 7], [7, 0]] } },
    { title: 'The larger difference on the wrong map', text: 'Taking the larger one of two differences is right only after turning. On the city map itself it measures how many steps a king needs on a chessboard.', wrong: 'Takes the larger difference on the map that is not turned', shows: { kiosks: [[1, 1], [4, 5]] } },
    { title: '32 bits', text: 'x + y still fits into 32 bits here, but the difference of two such sums does not. In Java and C++ use 64 bits before you subtract, not only for the result.' },
  ],
  questions: [
    { q: 'Why is it exactly 45 degrees?', a: 'Because the places at the same walking distance form a square whose sides run at 45 degrees to the streets. After turning, the sides are level and upright, and that is the one position in which x and y can be looked at apart from each other.' },
    { q: 'Does the map get larger by turning?', a: 'By the factor √2, because no root is divided out. That is on purpose: all numbers stay whole, and the walk comes out in blocks without any correction.' },
    { q: 'Can I turn back?', a: 'Yes. From u = x + y and v = y - x you get x = (u - v) / 2 and y = (u + v) / 2. For places at crossings, u and v are always both even or both odd.' },
    { q: 'What about space, with a third number?', a: 'Then there are four numbers to watch: x + y + z, x + y - z, x - y + z and x - y - z. For each take the largest minus the smallest. With every further number the count doubles.' },
    { q: 'How do I find the two kiosks?', a: 'Keep the index next to each of the four extremes. At the end take the two that belong to the larger difference.' },
  ],
  related: ['two-points-that-are-farthest-apart', 'connect-points-on-a-map', 'outermost-point-in-a-direction', 'closest-two-points'],
}
