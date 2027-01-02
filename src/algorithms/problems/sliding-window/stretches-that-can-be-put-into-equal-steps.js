const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 8 ? `${xs.slice(0, 3).join(', ')} … ${xs.at(-1)}` : xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const signed = (x) => String(x).replace('-', '−')
const minus = (a, b) => `${signed(a)} − ${b < 0 ? `(${signed(b)})` : b}`
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a) }
const sorted = (xs) => [...xs].sort((a, b) => a - b)

/** For each place the first and the last one with which it can share a stretch without a number twice */
function borders(tiles) {
  const n = tiles.length, place = new Map(), since = [], until = Array(n).fill(n)
  tiles.forEach((x, i) => { const before = place.get(x) ?? -1; since.push(Math.max(since[i - 1] ?? 0, before + 1)); if (before >= 0) until[before] = i; place.set(x, i) })
  for (let i = n - 2; i >= 0; i--) until[i] = Math.min(until[i], until[i + 1])
  return { since, until }
}
/** One cut as the code makes it, with everything that the pictures tell */
function meet(tiles, low, mid, high, { since, until }) {
  const west = mid - Math.max(low, since[mid]), east = Math.min(high, until[mid - 1]) - mid, size = high - low, used = new Set(), found = []
  if (west <= 0 || east <= 0) return null
  const arm = (from, way, length) => {
    const out = []
    let top = tiles[from], bottom = top, step = Math.abs(tiles[mid] - tiles[mid - 1])
    for (let i = 0; i < length; i++) {
      const p = from + way * i
      top = Math.max(top, tiles[p]); bottom = Math.min(bottom, tiles[p]); step = gcd(step, tiles[p] - (i ? tiles[p - way] : tiles[p]))
      if (top - bottom > step * size) { used.add('far'); break }
      out.push({ p, top, bottom, step })
    }
    return out
  }
  const left = arm(mid - 1, -1, west), right = arm(mid, 1, east)
  for (const [mine, other, isLeft] of [[left, right, true], [right, left, false]]) {
    for (const a of new Set(mine.map((x) => x.step))) for (const b of new Set(other.map((x) => x.step))) {
      const step = gcd(a, b), start = other.findIndex((x) => x.step === b), stop = other.findLastIndex((x) => x.step === b) + 1
      let head = start, tail = start
      mine.forEach((x, i) => {
        if (x.step !== a) return
        const room = isLeft ? until[x.p] - mid : mid - since[x.p], limit = Math.max(start, Math.min(stop, room)), j = (x.top - x.bottom) / step - i - 1
        const tell = (kind, k) => { const [l, r] = isLeft ? [x.p, other[k].p] : [other[k].p, x.p]; found.push({ kind, isLeft, step, l, r, top: x.top, bottom: kind === 'same' ? x.bottom : other[k].bottom, i, j: k }) }
        if (j >= start && j < limit && other[j].top < x.top && other[j].bottom > x.bottom) tell('same', j)
        while (tail < limit && other[tail].top < x.top) { tail++; used.add('enter') }
        while (tail > limit) { tail--; used.add('limit') }
        while (head < stop && other[head].bottom > x.bottom) { head++; used.add('leave') }
        for (let k = head; k < tail; k++) if (other[k].bottom + step * k === x.top - step * (i + 1)) tell('apart', k)
      })
    }
  }
  return { left, right, found, used }
}

/** The quick way as text. Some of the wrong answers are this one with a place changed. */
const CUT = `
function countStairs(tiles) {
  const n = tiles.length, place = new Map(), since = new Int32Array(n), until = new Int32Array(n).fill(n);
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  let count = n;
  for (let i = 0, run = 0; i < n; i++) {
    const before = place.get(tiles[i]) ?? -1;
    since[i] = Math.max(i ? since[i - 1] : 0, before + 1);
    if (before >= 0) until[before] = i;
    place.set(tiles[i], i);
    run = i && tiles[i] === tiles[i - 1] ? run + 1 : 0;
    count += run;
  }
  for (let i = n - 2; i >= 0; i--) until[i] = Math.min(until[i], until[i + 1]);
  const arm = (from, way, length, step, size) => {
    const high = [], low = [], parts = [];
    let top = tiles[from], bottom = top, before = top;
    for (let i = 0; i < length; i++) {
      const tile = tiles[from + way * i];
      top = Math.max(top, tile); bottom = Math.min(bottom, tile);
      const smaller = gcd(step, Math.abs(tile - before));
      if (top - bottom > smaller * size) break;
      if (i === 0 || smaller !== step) parts.push({ step: smaller, start: i, stop: i });
      step = smaller; before = tile; parts[parts.length - 1].stop = i + 1;
      high.push(top); low.push(bottom);
    }
    return { high, low, parts };
  };
  const pairs = (mine, other, room) => {
    for (const a of mine.parts) for (const b of other.parts) {
      const step = gcd(a.step, b.step), seen = new Map();
      const add = (j, by) => { const key = other.low[j] + step * j; seen.set(key, (seen.get(key) ?? 0) + by); };
      let head = b.start, tail = b.start;
      for (let i = a.start; i < a.stop; i++) {
        const top = mine.high[i], bottom = mine.low[i], limit = Math.max(b.start, Math.min(b.stop, room(i)));
        const j = (top - bottom) / step - i - 1;
        if (j >= b.start && j < limit && other.high[j] < top && other.low[j] > bottom) count++;
        while (tail < limit && other.high[tail] < top) add(tail++, 1);
        while (tail > limit) add(--tail, -1);
        while (head < b.stop && other.low[head] > bottom) add(head++, -1);
        if (head < tail) count += seen.get(top - step * (i + 1)) ?? 0;
      }
    }
  };
  const cut = (low, high) => {
    if (high - low < 2) return;
    const mid = (low + high) >> 1;
    cut(low, mid); cut(mid, high);
    const west = mid - Math.max(low, since[mid]), east = Math.min(high, until[mid - 1]) - mid;
    if (west <= 0 || east <= 0) return;
    const step = Math.abs(tiles[mid] - tiles[mid - 1]);
    const left = arm(mid - 1, -1, west, step, high - low), right = arm(mid, 1, east, step, high - low);
    pairs(left, right, (i) => until[mid - 1 - i] - mid);
    pairs(right, left, (i) => mid - since[mid + i]);
  };
  cut(0, n);
  return count;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), CUT)
/** The plain way with another rule. Rows beyond 2,000 tiles would take it minutes, so it gives up there. */
const plain = (rule) => `
function countStairs(tiles) {
  const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
  let count = 0;
  if (tiles.length > 2000) return -1;
  for (let first = 0; first < tiles.length; first++) {
    const seen = new Set();
    let step = 0, least = Infinity, small = tiles[first], large = small;
    for (let last = first; last < tiles.length; last++) {
      const tile = tiles[last], length = last - first + 1, way = Math.abs(tile - tiles[Math.max(first, last - 1)]);
      seen.add(tile); small = Math.min(small, tile); large = Math.max(large, tile); step = gcd(step, way);
      if (last > first) least = Math.min(least, way);
      if (${rule}) count++;
    }
  }
  return count;
}
`

export default {
  rank: 4042,
  title: 'Stretches that can be put into equal steps',
  known: ['divide and conquer over subarrays', 'greatest common divisor of differences'],
  also: ['count subarrays that sort into an arithmetic progression', 'arithmetic subarrays', 'subarrays that form an arithmetic sequence after sorting'],
  level: 'very hard',
  sections: ['arrays', 'numbers'],
  parts: { 'sliding-window': 'count-subarrays', arrays: 'all-stretches', numbers: 'divisors-and-gcd' },
  tags: ['divide and conquer', 'sliding window', 'hash map', 'maths'],
  topics: ['divide-conquer', 'arrays', 'hash-tables'],
  about: 'Number tiles lie in a row. Count the stretches whose tiles can be sorted into a staircase where each step is equally high.',

  task: [
    'In a game number tiles lie in a long row, and `tiles` holds their numbers from left to right. You may pick up any stretch of neighbouring tiles and sort it.',
    'The stretch **counts** if the sorted numbers go up by the same amount from each tile to the next. So 7, 1, 4 counts, because 1, 4, 7 goes up by 3. Equal numbers only fit if all of them are equal, as in 5, 5, 5. One or two tiles always count.',
    'Return how many stretches count. Two stretches at different places are different, even if they hold the same numbers.',
  ],
  call: {
    name: 'countStairs',
    takes: { tiles: { type: 'int[]', label: 'Numbers on the tiles', min: -1000000000, max: 1000000000, least: 1, upTo: 70000, most: 9 } },
    gives: 'long',
  },
  examples: [
    { in: { tiles: [5, 13, 1, 9, 5, 3, 7] }, out: 19, why: 'The 7 single tiles and the 6 pairs count. So do 5, 13, 1, 9 and 13, 1, 9, 5 and 1, 9, 5, each with the step 4, and 1, 9, 5, 3, 7 and 9, 5, 3, 7 and 5, 3, 7 with the step 2.' },
    { in: { tiles: [4, 4, 4, 4] }, out: 10, why: 'All tiles are equal, so each of the 10 stretches counts.' },
    { in: { tiles: [-6, 2, -2, 3] }, out: 8, why: '4 single tiles, 3 pairs and −6, 2, −2. Sorted, these three go up by 4 each time. Nothing with the 3 and at least two others fits.' },
  ],
  limits: [
    { is: '1 to 70,000 tiles', so: 'They have 2,450,035,000 stretches. Looking at each is too slow, and the number does not fit into a signed 32-bit integer.', met: ({ tiles }) => tiles.length === 70000 },
    { is: 'Numbers from -1,000,000,000 to 1,000,000,000', so: 'Two tiles can be 2 billion apart. A step times a length can need 64 bits.' },
  ],
  hints: [
    'You don’t have to sort. The step of a staircase divides each difference between neighbours in the row. Which step do these differences allow, and how far apart must the largest and the smallest number be then?',
    'Cut the row in the middle and look only at stretches that cross the cut. They consist of a left and a right arm. If the largest and the smallest number are both in the left arm, how long must the right one be?',
    'If the largest is on the left and the smallest on the right, bring all about the left arm to one side of the condition and all about the right arm to the other. Now equal notes have to meet. Which right arms come into question at all when the left one grows?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the tiles in the row', index: false }, stairs: { type: 'row', label: 'the stretch, sorted', bars: true, index: false } },
    *steps({ tiles }) {
      const draw = (say, l, r, tone) => ({ say, row: { cells: tiles, ...(l === undefined ? {} : { tone: { [tone]: range(l, r + 1) } }) }, stairs: { cells: l === undefined ? [] : sorted(tiles.slice(l, r + 1)), ...(l === undefined ? {} : { tone: { [tone]: range(0, r - l + 1) } }) } })
      yield draw('Seven tiles. Which stretches of neighbours can be sorted into a staircase with equal steps?')
      yield draw('5, 13, 1, 9 becomes 1, 5, 9, 13. Each step is 4 high, so this stretch counts.', 0, 3, 'good')
      yield draw('5, 13, 1 becomes 1, 5, 13. The second step is higher than the first. It does not count.', 0, 2, 'bad')
      yield draw('All seven tiles: 5 is there twice and 11 is missing. They do not count.', 0, 6, 'bad')
      yield draw('1, 9, 5, 3, 7 has five tiles and steps of 2.', 2, 6, 'good')
      yield draw('6 stretches with three or more tiles count, and all 7 single tiles and 6 pairs. Return 19.')
    },
  },
  hidden: [
    { name: 'One tile', in: { tiles: [-8] }, breaks: 'Code that needs a neighbour. A single tile counts.' },
    { name: 'All the same', in: { tiles: [6, 6, 6, 6, 6, 6] }, breaks: 'Dividing by the step. It is 0 here, and all 21 stretches count.', catches: ['Counts equal tiles only up to two'] },
    { name: 'A number twice', in: { tiles: [3, 3, 5, 2, 3, 6] }, breaks: 'Trusting the largest and the smallest number alone. 3, 5, 2, 3, 6 are five tiles from 2 to 6, but 3 is there twice and 4 is missing.', catches: ['Lets a number come twice'] },
    { name: 'Equal ones inside', in: { tiles: [3, 3, 3, 4, 5, 5] }, breaks: 'Treating equal neighbours like any others. The three 3s count together, but not with the 4.', catches: ['Counts equal tiles only up to two', 'Expects the largest and the smallest on one side'] },
    { name: 'Downhill', in: { tiles: [20, 17, 14, 11, 8] }, breaks: 'Expecting numbers that go up. Sorted they do, so every stretch counts.', catches: ['Expects the largest and the smallest on one side'] },
    { name: 'A step nobody takes', in: { tiles: [0, 6, 2, 8, 4, 10] }, breaks: 'Taking the smallest difference between neighbours for the step. They are 6 and 4 apart, but the staircase has steps of 2.', catches: ['Looks at the tiles in their own order', 'Takes the smallest difference for the step', 'Expects the largest and the smallest on one side'] },
    { name: 'Below zero', in: { tiles: [-7, 5, -1, -13, 11, 2] }, breaks: 'Remainders and divisors of negative numbers. Many languages give them a minus sign.', catches: ['Looks at the tiles in their own order', 'Takes the smallest difference for the step', 'Expects the largest and the smallest on one side', 'Keeps the step of the arm that holds the largest'] },
    { name: 'The largest left, the smallest right', in: { tiles: [6, 9, 7, 8, 4, 5, 3] }, breaks: 'Looking only at cuts that have both on one side.', catches: ['Looks at the tiles in their own order', 'Expects the largest and the smallest on one side'] },
    { name: 'From end to end', in: { tiles: [1000000000, -1000000000, 0, 500000000, -500000000] }, breaks: 'Products in 32 bits. A step of 1 billion times 5 tiles is 5 billion.', catches: ['Looks at the tiles in their own order', 'Expects the largest and the smallest on one side', 'Keeps the step of the arm that holds the largest'] },
    { name: 'Steps of two kinds', in: { tiles: [12, 0, 4, 8, 2, 10, 6, 1] }, breaks: 'Keeping the first step for the whole stretch. It is 4 for the first four tiles, 2 for the first seven, and 1 with the last.', catches: ['Looks at the tiles in their own order', 'Takes the smallest difference for the step', 'Expects the largest and the smallest on one side'] },
    { name: 'Largest size, shuffled', size: 70000, make: (r, n) => ({ tiles: r.shuffle(range(0, n)) }), breaks: 'Looking at each stretch. No number is there twice, so nothing ends the search early.', catches: ['Looks at the tiles in their own order', 'Lets a number come twice', 'Takes the smallest difference for the step', 'Counts equal tiles only up to two', 'Expects the largest and the smallest on one side', 'try-every-stretch'] },
    { name: 'Largest size, uphill from end to end', size: 70000, make: (r, n) => ({ tiles: range(0, n).map((i) => 28571 * i - 1000000000) }), want: ({ tiles: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Counting in 32 bits. All 2,450,035,000 stretches count.', catches: ['Lets a number come twice', 'Takes the smallest difference for the step', 'Counts equal tiles only up to two', 'Expects the largest and the smallest on one side', 'Counts in 32 bits', 'try-every-stretch'] },
    { name: 'Largest size, downhill', size: 70000, make: (r, n) => ({ tiles: range(0, n).map((i) => 300 - i) }), want: ({ tiles: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Going through all partners of an arm. Each left arm has thousands of right ones that fit.', catches: ['Lets a number come twice', 'Takes the smallest difference for the step', 'Counts equal tiles only up to two', 'Expects the largest and the smallest on one side', 'Counts in 32 bits', 'try-every-stretch'] },
    { name: 'Largest size, many kinds of steps', size: 70000, make: (r, n) => { const tiles = Array(n), m = n >> 1; range(1, n + 1).sort((a, b) => (b & -b) - (a & -a)).forEach((x, i) => { tiles[m + (i % 2 ? -((i + 1) >> 1) : i >> 1)] = x }); return { tiles } }, breaks: 'Working with a single step per arm. In the middle the numbers go by 65,536, and further out the step halves again and again.', catches: ['Looks at the tiles in their own order', 'Lets a number come twice', 'Takes the smallest difference for the step', 'Counts equal tiles only up to two', 'Expects the largest and the smallest on one side', 'Keeps the step of the arm that holds the largest', 'try-every-stretch'] },
    { name: 'Largest size, all the same', size: 70000, make: (r, n) => ({ tiles: Array(n).fill(-5) }), want: ({ tiles: { length: n } }) => (n * (n + 1)) / 2, breaks: 'Counting equal tiles one stretch at a time.', catches: ['Lets a number come twice', 'Takes the smallest difference for the step', 'Counts equal tiles only up to two', 'Counts in 32 bits', 'try-every-stretch'] },
  ],
  random(r, n) {
    if (n) return { tiles: r.ints(n, -n, n) }
    const many = r.int(1, 8), kind = r.int(0, 3), step = r.pick([1, 2, 3, 5])
    if (kind === 0) return { tiles: r.ints(many, -3, 3) }
    if (kind === 1) return { tiles: r.ints(many, 0, 9).map((x) => x * step) }
    const tiles = r.shuffle(range(0, many)).map((x) => x * step - 4)
    if (kind === 3) tiles[r.int(0, many - 1)] += r.pick([1, 2, 30])
    return { tiles }
  },
  worst: (n) => ({ tiles: range(0, n).map((i) => (i % 2 ? n - i : i)) }),

  approaches: [
    {
      id: 'try-every-stretch',
      name: 'Let each stretch grow, without sorting',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are n · (n + 1) / 2 stretches. For each of them only the last tile is new: one look into a set, two comparisons and a common divisor that gets smaller and smaller.',
      idea: [
        'The step of a staircase divides the difference of any two of its tiles. So it divides all differences between neighbours in the row. Their greatest common divisor is the largest step possible, and no smaller one will do: then all tiles together would leave gaps.',
        'So no sorting is needed. Keep the largest and the smallest number, the common divisor of the differences, and a set of the numbers seen.',
        'If no number is there twice, the stretch counts exactly when **largest − smallest = step · (length − 1)**. If all numbers are equal it counts as well.',
      ],
      right: 'All numbers of a stretch lie at whole steps from the smallest one. Between the smallest and the largest there are (largest − smallest) / step + 1 such places. If that is the length and no number is there twice, each place is taken once, and that is a staircase. If a place stays empty, the sorted numbers jump over it. They would all need a larger step then, and there is none.',
      use: 'Up to some thousand tiles. It is short, and it checks a quicker program well.',
      views: { row: { type: 'row', label: 'the stretch in the row', index: false }, stairs: { type: 'row', label: 'sorted, only for the eye', bars: true, index: false } },
      *steps({ tiles }) {
        const n = tiles.length
        let count = 0
        const draw = (l, r, tone) => ({ row: { cells: tiles, tone: { [tone]: range(l, r + 1) } }, stairs: { cells: sorted(tiles.slice(l, r + 1)), tone: { [tone]: range(0, r - l + 1) } } })
        for (let l = 0; l < n; l++) {
          const two = l + 1 < n
          count += two ? 2 : 1
          yield { at: ['first', 'tile', 'flat', ...(two ? ['step', ...(tiles[l] === tiles[l + 1] ? [] : ['stairs'])] : [])], say: two ? `Begin with ${signed(tiles[l])}. Alone it counts, and so it does with the ${signed(tiles[l + 1])} beside it.` : `${signed(tiles[l])} is the last tile. Alone it counts.`, vars: { count }, ...draw(l, two ? l + 1 : l, 'good') }
          for (let r = l + 2; r < n; r++) {
            const on = tiles.slice(l, r + 1), high = Math.max(...on), low = Math.min(...on), step = on.reduce((g, x, i) => (i ? gcd(g, x - on[i - 1]) : 0), 0), flat = high === low, twice = new Set(on).size < on.length, fits = high - low === step * (r - l), good = flat || (fits && !twice)
            if (good) count++
            yield { at: ['tile', 'step', ...(flat ? ['flat'] : good ? ['stairs'] : [])], say: flat ? `${on.length} equal tiles count.` : `With ${signed(tiles[r])} the largest minus the smallest is ${minus(high, low)} = ${high - low}. Step ${step} times ${r - l} is ${step * (r - l)}. ${good ? 'The stretch counts.' : fits ? 'That fits, but a number is there twice.' : 'It does not count.'}`, vars: { step, count }, ...draw(l, r, good ? 'good' : 'bad') }
          }
        }
        yield { at: 'end', say: `All stretches are tried. ${count} of them count.`, vars: { count }, row: { cells: tiles }, stairs: { cells: [] } }
        return count
      },
      code: {
        python: `
from math import gcd

def count_stairs(tiles):
    count = 0
    for first in range(len(tiles)):
        seen, step = set(), 0                    #@ first
        small = large = tiles[first]             #@ first
        for last in range(first, len(tiles)):
            tile = tiles[last]
            seen.add(tile)                       #@ tile
            small, large = min(small, tile), max(large, tile)   #@ tile
            if last > first:
                step = gcd(step, tile - tiles[last - 1])   #@ step
            length = last - first + 1
            if len(seen) == 1:
                count += 1                       #@ flat
            elif len(seen) == length and large - small == step * (length - 1):   #@ stairs
                count += 1                       #@ stairs
    return count                                 #@ end
`,
        js: `
function countStairs(tiles) {
  const gcd = (a, b) => {
    while (b) [a, b] = [b, a % b];
    return a;
  };
  let count = 0;
  for (let first = 0; first < tiles.length; first++) {
    const seen = new Set();                      //@ first
    let step = 0, small = tiles[first], large = tiles[first];   //@ first
    for (let last = first; last < tiles.length; last++) {
      const tile = tiles[last], length = last - first + 1;
      seen.add(tile);                            //@ tile
      small = Math.min(small, tile);             //@ tile
      large = Math.max(large, tile);             //@ tile
      if (last > first) step = gcd(step, Math.abs(tile - tiles[last - 1]));   //@ step
      if (seen.size === 1) count++;              //@ flat
      else if (seen.size === length && large - small === step * (length - 1)) {   //@ stairs
        count++;                                 //@ stairs
      }
    }
  }
  return count;                                  //@ end
}
`,
        java: `
import java.util.HashSet;
import java.util.Set;

class Solution {
  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static long countStairs(int[] tiles) {
    long count = 0;
    for (int first = 0; first < tiles.length; first++) {
      Set<Integer> seen = new HashSet<>();       //@ first
      long step = 0, small = tiles[first], large = tiles[first];   //@ first
      for (int last = first; last < tiles.length; last++) {
        long tile = tiles[last], length = last - first + 1;
        seen.add(tiles[last]);                   //@ tile
        small = Math.min(small, tile);           //@ tile
        large = Math.max(large, tile);           //@ tile
        if (last > first) step = gcd(step, Math.abs(tile - tiles[last - 1]));   //@ step
        if (seen.size() == 1) count++;           //@ flat
        else if (seen.size() == length && large - small == step * (length - 1)) {   //@ stairs
          count++;                               //@ stairs
        }
      }
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <unordered_set>
#include <vector>
using namespace std;

long long countStairs(const vector<int>& tiles) {
  const int n = tiles.size();
  long long count = 0;
  for (int first = 0; first < n; first++) {
    unordered_set<int> seen;                     //@ first
    long long step = 0, small = tiles[first], large = tiles[first];   //@ first
    for (int last = first; last < n; last++) {
      const long long tile = tiles[last], length = last - first + 1;
      seen.insert(tiles[last]);                  //@ tile
      small = min(small, tile);                  //@ tile
      large = max(large, tile);                  //@ tile
      if (last > first) step = gcd(step, tile - tiles[last - 1]);   //@ step
      const long long kinds = seen.size();
      if (kinds == 1) count++;                   //@ flat
      else if (kinds == length && large - small == step * (length - 1)) count++;   //@ stairs
    }
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'cut-and-meet',
      name: 'Cut in the middle and let two notes meet',
      time: 'O(n · log n · log v)', space: 'O(n)', growth: false,
      cost: 'For n tiles and a largest difference of v. Halving gives log n levels with n tiles each. The step of an arm can only shrink to a divisor, so it has at most about log v values, and an arm is gone through once for each step of the other one.',
      idea: [
        'Cut the row in the middle and count each half in the same way. What remains are stretches over the cut: a **left arm** and a **right arm**. For each length of an arm note its largest and smallest number and its step. The step of both together is the common divisor of the two.',
        'If the largest and the smallest number are both on the left, they fix the length of the stretch. A single right arm is left to test.',
        'If the largest is on the left and the smallest on the right, sort the condition by sides: **largest − step · left length = smallest + step · (right length − 1)**. Each right arm gets such a note, and a table counts equal notes.',
        'Only some right arms come into question: long enough to hold the smallest number, short enough not to hold the largest or one twice. They are a **window** that moves while the left arm grows, and the table follows. Then exchange the sides.',
      ],
      right: [
        'Each stretch with two or more tiles has exactly one cut that it crosses first. There, its largest and its smallest number lie either on one side or on two, so exactly one of the four cases counts it. Within a case the condition is the one of the plain way, written differently.',
        'Equal numbers are kept apart: the two ends of the window never let a number come in twice, and stretches of equal tiles are counted on their own. An arm may also end early. If its largest and smallest number are further apart than the step times the whole length of both halves, no longer arm can close this gap, because the step only shrinks.',
      ],
      use: 'For conditions with the largest and the smallest number of a stretch. The cut tells on which side they are, and that takes the two apart.',
      views: { row: { type: 'row', label: 'the two arms, and the stretch found', index: false }, arms: { type: 'grid', look: 'table', label: 'noted from the cut outwards' } },
      *steps({ tiles }) {
        const n = tiles.length, limits = borders(tiles), { since, until } = limits, cuts = []
        let run = 0, count = n
        tiles.forEach((x, i) => { run = i && x === tiles[i - 1] ? run + 1 : 0; count += run })
        const walk = (low, high) => { if (high - low < 2) return; const mid = (low + high) >> 1; walk(low, mid); walk(mid, high); cuts.push([low, mid, high]) }
        walk(0, n)
        const empty = { rows: [0, 1, 2].map(() => tiles.map(() => '')), left: ['large', 'small', 'step'] }, twice = range(0, n).filter((i) => since[i] > 0 || until[i] < n), same = count - n
        yield { at: ['twice', 'flat'], say: `${n === 1 ? 'The single tile counts' : `The ${n} single tiles count`}${same ? `, and ${same} ${same === 1 ? 'stretch' : 'stretches'} of equal tiles` : ''}. ${twice.length ? 'Note for each place how far a stretch gets without a number twice.' : 'No number is there twice.'}`, vars: { count }, row: { cells: tiles }, arms: empty }
        for (const [low, mid, high] of cuts) {
          const met = meet(tiles, low, mid, high, limits), halves = { cells: tiles, span: { left: [low, mid - 1], right: [mid, high - 1] } }, where = `Cut between ${signed(tiles[mid - 1])} and ${signed(tiles[mid])}.`
          if (high - low === 2) {
            if (met) count++
            yield { at: 'two', say: `${signed(tiles[low])} and ${signed(tiles[low + 1])} are a part of two tiles. ${met ? 'They always count.' : 'They are equal and counted already.'}`, vars: { count }, row: { cells: tiles, tone: { [met ? 'good' : 'bad']: [low, low + 1] } }, arms: empty }
            continue
          }
          if (!met) { yield { at: 'cut', say: `${where} They are equal, so no other stretch over this cut counts.`, vars: { count }, row: { ...halves, tone: { bad: [mid - 1, mid] } }, arms: empty }; continue }
          const { left, right, found, used } = met, on = new Map([...left, ...right].map((x) => [x.p, x]))
          const arms = (note) => ({ rows: [(x) => x.top, (x) => x.bottom, (x) => x.step].map((f) => tiles.map((_, p) => (on.has(p) ? f(on.get(p)) : ''))).concat(note ? [note.cells] : []), left: ['large', 'small', 'step', ...(note ? ['note'] : [])], tone: note?.tone ?? {} })
          const marks = ['cut', 'arm', 'room', 'part', 'step', ...used]
          yield { at: marks, say: `${where} ${used.has('far') ? 'One arm ends early: its numbers are too far apart for such small steps.' : 'Each arm notes its largest and smallest number and its step, from the cut outwards.'}${found.length ? '' : ' No notes meet.'}`, vars: { count }, row: { ...halves, tone: { pair: [...on.keys()] } }, arms: arms() }
          for (const f of found) {
            const stretch = tiles.slice(f.l, f.r + 1), ids = range(f.l, f.r + 1), side = f.isLeft ? ['left', 'right'] : ['right', 'left']
            count++
            const mine = f.isLeft ? left : right, other = f.isLeft ? right : left, a = mine[f.i].p, b = other[f.j].p, note = f.top - f.step * (f.i + 1)
            const cells = tiles.map((_, p) => { const i = mine.findIndex((x) => x.p === p), j = other.findIndex((x) => x.p === p); return i === f.i ? note : j >= 0 && other[j].step === other[f.j].step ? other[j].bottom + f.step * j : '' })
            yield f.kind === 'same'
              ? { at: 'same', say: `${signed(f.top)} and ${signed(f.bottom)} are both on the ${side[0]}: ${minus(f.top, f.bottom)} = ${(f.top - f.bottom) / f.step} · ${f.step}, so it takes ${stretch.length} tiles: ${list(stretch.map(signed))} count.`, vars: { count }, row: { ...halves, tone: { good: ids } }, arms: { ...arms(), tone: { pair: [[0, a], [1, a], [2, a]] } } }
              : { at: 'apart', say: `The largest, ${signed(f.top)}, is on the ${side[0]}, the smallest, ${signed(f.bottom)}, on the ${side[1]}. With step ${f.step} both notes are ${signed(note)}, so ${list(stretch.map(signed))} count.`, vars: { count }, row: { ...halves, tone: { good: ids } }, arms: arms({ cells, tone: { good: [[3, a], [3, b]], pair: [[0, a], [1, b]] } }) }
          }
        }
        yield { at: 'end', say: `All cuts are done. ${count} ${count === 1 ? 'stretch counts' : 'stretches count'}.`, vars: { count }, row: { cells: tiles }, arms: empty }
        return count
      },
      code: {
        python: `
from collections import defaultdict
from math import gcd

def count_stairs(tiles):
    n, place = len(tiles), {}
    since, until = [0] * n, [n] * n
    for i, tile in enumerate(tiles):
        before = place.get(tile, -1)             #@ twice
        since[i] = max(since[i - 1] if i else 0, before + 1)   #@ twice
        if before >= 0:
            until[before] = i                    #@ twice
        place[tile] = i
    for i in range(n - 2, -1, -1):
        until[i] = min(until[i], until[i + 1])   #@ twice
    count, run = n, 0
    for i in range(1, n):
        run = run + 1 if tiles[i] == tiles[i - 1] else 0   #@ flat
        count += run                             #@ flat

    def arm(places, mid, beyond, size):
        high, low, room, parts = [], [], [], []
        top = bottom = tiles[places[0]]
        before, step = beyond, 0                 #@ arm
        for i, p in enumerate(places):
            top, bottom = max(top, tiles[p]), min(bottom, tiles[p])   #@ arm
            smaller = gcd(step, tiles[p] - before)   #@ arm
            if top - bottom > smaller * size:
                break                            #@ far
            if smaller != step:
                parts.append([smaller, i, i])    #@ part
            step, before = smaller, tiles[p]
            parts[-1][2] = i + 1
            high.append(top)                     #@ arm
            low.append(bottom)                   #@ arm
            room.append(until[p] - mid if p < mid else mid - since[p])   #@ room
        return high, low, room, parts

    def pairs(mine, other):
        (high, low, room, parts), (far, near, _, others) = mine, other
        found = 0
        for g, start, stop in parts:
            for h, begin, end in others:
                step, seen = gcd(g, h), defaultdict(int)   #@ step
                head = tail = begin
                for i in range(start, stop):
                    top, bottom = high[i], low[i]
                    limit = max(begin, min(end, room[i]))   #@ limit
                    j = (top - bottom) // step - i - 1   #@ same
                    if begin <= j < limit and far[j] < top and near[j] > bottom:
                        found += 1               #@ same
                    while tail < limit and far[tail] < top:
                        seen[near[tail] + step * tail] += 1   #@ enter
                        tail += 1
                    while tail > limit:
                        tail -= 1
                        seen[near[tail] + step * tail] -= 1   #@ limit
                    while head < end and near[head] > bottom:
                        seen[near[head] + step * head] -= 1   #@ leave
                        head += 1
                    if head < tail:
                        found += seen[top - step * (i + 1)]   #@ apart
        return found

    def cut(low, high):
        if high - low < 3:
            return int(high - low == 2 and tiles[low] != tiles[low + 1])   #@ two
        mid = (low + high) // 2                  #@ cut
        found = cut(low, mid) + cut(mid, high)   #@ cut
        west = range(mid - 1, max(low, since[mid]) - 1, -1)
        east = range(mid, min(high, until[mid - 1]))
        if west and east:
            left = arm(west, mid, tiles[mid], high - low)
            right = arm(east, mid, tiles[mid - 1], high - low)
            found += pairs(left, right) + pairs(right, left)
        return found

    return count + cut(0, n)                     #@ end
`,
        js: `
function countStairs(tiles) {
  const n = tiles.length, place = new Map();
  const since = new Int32Array(n), until = new Int32Array(n).fill(n);
  const gcd = (a, b) => {
    while (b) [a, b] = [b, a % b];
    return a;
  };
  let count = n;
  for (let i = 0, run = 0; i < n; i++) {
    const before = place.get(tiles[i]) ?? -1;    //@ twice
    since[i] = Math.max(i ? since[i - 1] : 0, before + 1);   //@ twice
    if (before >= 0) until[before] = i;          //@ twice
    place.set(tiles[i], i);
    run = i && tiles[i] === tiles[i - 1] ? run + 1 : 0;   //@ flat
    count += run;                                //@ flat
  }
  for (let i = n - 2; i >= 0; i--) until[i] = Math.min(until[i], until[i + 1]);   //@ twice

  const arm = (from, way, length, size) => {
    const high = [], low = [], room = [], parts = [];
    let top = tiles[from], bottom = top, before = tiles[from - way], step = 0;   //@ arm
    for (let i = 0; i < length; i++) {
      const tile = tiles[from + way * i];
      top = Math.max(top, tile);                 //@ arm
      bottom = Math.min(bottom, tile);           //@ arm
      const smaller = gcd(step, Math.abs(tile - before));   //@ arm
      if (top - bottom > smaller * size) break;  //@ far
      if (smaller !== step) parts.push({ step: smaller, start: i, stop: i });   //@ part
      step = smaller;
      before = tile;
      parts[parts.length - 1].stop = i + 1;
      high.push(top);                            //@ arm
      low.push(bottom);                          //@ arm
      room.push(way < 0 ? until[from - i] - from - 1 : from - since[from + i]);   //@ room
    }
    return { high, low, room, parts };
  };
  const pairs = (mine, other) => {
    for (const a of mine.parts) {
      for (const b of other.parts) {
        const step = gcd(a.step, b.step), seen = new Map();   //@ step
        const add = (j, by) => {
          const key = other.low[j] + step * j;
          seen.set(key, (seen.get(key) ?? 0) + by);
        };
        let head = b.start, tail = b.start;
        for (let i = a.start; i < a.stop; i++) {
          const top = mine.high[i], bottom = mine.low[i];
          const limit = Math.max(b.start, Math.min(b.stop, mine.room[i]));   //@ limit
          const j = (top - bottom) / step - i - 1;   //@ same
          const inside = j >= b.start && j < limit;   //@ same
          if (inside && other.high[j] < top && other.low[j] > bottom) count++;   //@ same
          while (tail < limit && other.high[tail] < top) add(tail++, 1);   //@ enter
          while (tail > limit) add(--tail, -1);  //@ limit
          while (head < b.stop && other.low[head] > bottom) add(head++, -1);   //@ leave
          if (head < tail) count += seen.get(top - step * (i + 1)) ?? 0;   //@ apart
        }
      }
    }
  };
  const cut = (low, high) => {
    if (high - low === 2 && tiles[low] !== tiles[low + 1]) count++;   //@ two
    if (high - low < 3) return;
    const mid = (low + high) >> 1;               //@ cut
    cut(low, mid);                               //@ cut
    cut(mid, high);                              //@ cut
    const west = mid - Math.max(low, since[mid]);
    const east = Math.min(high, until[mid - 1]) - mid;
    const left = arm(mid - 1, -1, west, high - low), right = arm(mid, 1, east, high - low);
    pairs(left, right);
    pairs(right, left);
  };
  cut(0, n);
  return count;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static class Arm {
    long[] high, low, room;
    List<long[]> parts = new ArrayList<>();      // step, start, stop
    Arm(int n) { high = new long[n]; low = new long[n]; room = new long[n]; }
  }

  static int[] tiles, since, until;
  static long count;

  static long gcd(long a, long b) {
    return b == 0 ? a : gcd(b, a % b);
  }

  static Arm arm(int from, int way, int length, long size) {
    Arm arm = new Arm(length);
    long top = tiles[from], bottom = top, before = tiles[from - way], step = 0;   //@ arm
    for (int i = 0; i < length; i++) {
      long tile = tiles[from + way * i], smaller = gcd(step, Math.abs(tile - before));   //@ arm
      arm.high[i] = top = Math.max(top, tile);   //@ arm
      arm.low[i] = bottom = Math.min(bottom, tile);   //@ arm
      if (top - bottom > smaller * size) break;  //@ far
      if (smaller != step) arm.parts.add(new long[] {smaller, i, i});   //@ part
      step = smaller;
      before = tile;
      arm.parts.get(arm.parts.size() - 1)[2] = i + 1;
      arm.room[i] = way < 0 ? until[from - i] - from - 1 : from - since[from + i];   //@ room
    }
    return arm;
  }

  static void add(Map<Long, Integer> seen, Arm arm, long step, int j, int by) {
    seen.merge(arm.low[j] + step * j, by, Integer::sum);
  }

  static void pairs(Arm mine, Arm other) {
    for (long[] a : mine.parts) {
      for (long[] b : other.parts) {
        long step = gcd(a[0], b[0]);             //@ step
        Map<Long, Integer> seen = new HashMap<>();   //@ step
        int begin = (int) b[1], end = (int) b[2], head = begin, tail = begin;
        for (int i = (int) a[1]; i < a[2]; i++) {
          long top = mine.high[i], bottom = mine.low[i];
          long limit = Math.max(begin, Math.min(end, mine.room[i]));   //@ limit
          long j = (top - bottom) / step - i - 1;   //@ same
          int k = j >= begin && j < limit ? (int) j : -1;   //@ same
          if (k >= 0 && other.high[k] < top && other.low[k] > bottom) count++;   //@ same
          while (tail < limit && other.high[tail] < top) add(seen, other, step, tail++, 1);   //@ enter
          while (tail > limit) add(seen, other, step, --tail, -1);   //@ limit
          while (head < end && other.low[head] > bottom) add(seen, other, step, head++, -1);   //@ leave
          if (head < tail) count += seen.getOrDefault(top - step * (i + 1), 0);   //@ apart
        }
      }
    }
  }

  static void cut(int low, int high) {
    if (high - low == 2 && tiles[low] != tiles[low + 1]) count++;   //@ two
    if (high - low < 3) return;
    int mid = (low + high) / 2;                  //@ cut
    cut(low, mid);                               //@ cut
    cut(mid, high);                              //@ cut
    int west = mid - Math.max(low, since[mid]), east = Math.min(high, until[mid - 1]) - mid;
    Arm left = arm(mid - 1, -1, west, high - low), right = arm(mid, 1, east, high - low);
    pairs(left, right);
    pairs(right, left);
  }

  static long countStairs(int[] given) {
    tiles = given;
    int n = tiles.length, run = 0;
    Map<Integer, Integer> place = new HashMap<>();
    since = new int[n];
    until = new int[n];
    Arrays.fill(until, n);
    count = n;
    for (int i = 0; i < n; i++) {
      Integer before = place.put(tiles[i], i);   //@ twice
      since[i] = Math.max(i > 0 ? since[i - 1] : 0, before == null ? 0 : before + 1);   //@ twice
      if (before != null) until[before] = i;     //@ twice
      run = i > 0 && tiles[i] == tiles[i - 1] ? run + 1 : 0;   //@ flat
      count += run;                              //@ flat
    }
    for (int i = n - 2; i >= 0; i--) until[i] = Math.min(until[i], until[i + 1]);   //@ twice
    cut(0, n);
    return count;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <numeric>
#include <unordered_map>
#include <vector>
using namespace std;

struct Part { long long step; int start, stop; };
struct Arm { vector<long long> high, low; vector<int> room; vector<Part> parts; };

long long countStairs(const vector<int>& tiles) {
  const int n = tiles.size();
  vector<int> since(n, 0), until(n, n);
  unordered_map<int, int> place;
  long long count = n;
  for (int i = 0, run = 0; i < n; i++) {
    const int before = place.count(tiles[i]) ? place[tiles[i]] : -1;   //@ twice
    since[i] = max(i ? since[i - 1] : 0, before + 1);   //@ twice
    if (before >= 0) until[before] = i;          //@ twice
    place[tiles[i]] = i;
    run = i && tiles[i] == tiles[i - 1] ? run + 1 : 0;   //@ flat
    count += run;                                //@ flat
  }
  for (int i = n - 2; i >= 0; i--) until[i] = min(until[i], until[i + 1]);   //@ twice

  auto makeArm = [&](int from, int way, int length, long long size) {
    Arm arm;
    long long top = tiles[from], bottom = top, before = tiles[from - way], step = 0;   //@ arm
    for (int i = 0; i < length; i++) {
      const long long tile = tiles[from + way * i];
      top = max(top, tile);                      //@ arm
      bottom = min(bottom, tile);                //@ arm
      const long long smaller = gcd(step, tile - before);   //@ arm
      if (top - bottom > smaller * size) break;  //@ far
      if (smaller != step) arm.parts.push_back({smaller, i, i});   //@ part
      step = smaller;
      before = tile;
      arm.parts.back().stop = i + 1;
      arm.high.push_back(top);                   //@ arm
      arm.low.push_back(bottom);                 //@ arm
      arm.room.push_back(way < 0 ? until[from - i] - from - 1 : from - since[from + i]);   //@ room
    }
    return arm;
  };
  auto pairs = [&](const Arm& mine, const Arm& other) {
    for (const Part& a : mine.parts) {
      for (const Part& b : other.parts) {
        const long long step = gcd(a.step, b.step);   //@ step
        unordered_map<long long, int> seen;      //@ step
        auto add = [&](int j, int by) { seen[other.low[j] + step * j] += by; };
        int head = b.start, tail = b.start;
        for (int i = a.start; i < a.stop; i++) {
          const long long top = mine.high[i], bottom = mine.low[i];
          const int limit = max(b.start, min(b.stop, mine.room[i]));   //@ limit
          const long long j = (top - bottom) / step - i - 1;   //@ same
          const bool inside = j >= b.start && j < limit;   //@ same
          if (inside && other.high[j] < top && other.low[j] > bottom) count++;   //@ same
          while (tail < limit && other.high[tail] < top) add(tail++, 1);   //@ enter
          while (tail > limit) add(--tail, -1);  //@ limit
          while (head < b.stop && other.low[head] > bottom) add(head++, -1);   //@ leave
          if (head >= tail) continue;
          const auto hit = seen.find(top - step * (i + 1));   //@ apart
          if (hit != seen.end()) count += hit->second;   //@ apart
        }
      }
    }
  };
  function<void(int, int)> cut = [&](int low, int high) {
    if (high - low == 2 && tiles[low] != tiles[low + 1]) count++;   //@ two
    if (high - low < 3) return;
    const int mid = (low + high) / 2;            //@ cut
    cut(low, mid);                               //@ cut
    cut(mid, high);                              //@ cut
    const int west = mid - max(low, since[mid]), east = min(high, until[mid - 1]) - mid;
    const Arm left = makeArm(mid - 1, -1, west, high - low);
    const Arm right = makeArm(mid, 1, east, high - low);
    pairs(left, right);
    pairs(right, left);
  };
  cut(0, n);
  return count;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks at the tiles in their own order', js: `
function countStairs(tiles) {
  let count = tiles.length, run = 0;
  for (let i = 1; i < tiles.length; i++) {
    run = i > 1 && tiles[i] - tiles[i - 1] === tiles[i - 1] - tiles[i - 2] ? run + 1 : 1;
    count += run;
  }
  return count;
}
` },
    { name: 'Lets a number come twice', js: plain('large - small === step * (length - 1)') },
    { name: 'Takes the smallest difference for the step', js: plain('seen.size === 1 || (seen.size === length && large - small === least * (length - 1))') },
    { name: 'Counts equal tiles only up to two', js: plain('length < 3 || (seen.size === length && large - small === step * (length - 1))') },
    { name: 'Expects the largest and the smallest on one side', js: but(['if (head < tail) count += seen.get(top - step * (i + 1)) ?? 0;', ''], ['count += run;', 'count += run || (i ? 1 : 0);']) },
    { name: 'Keeps the step of the arm that holds the largest', js: but(['const step = gcd(a.step, b.step), seen', 'const step = a.step, seen']) },
    { name: 'Counts in 32 bits', js: but(['return count;\n}', 'return count | 0;\n}']) },
  ],
  mistakes: [
    { title: 'Forgetting numbers that come twice', text: 'Largest minus smallest can fit by chance. If one number is there twice, another place of the staircase is empty, and the sum of both mistakes looks right.', wrong: 'Lets a number come twice', shows: { tiles: [4, 1, 2, 2] } },
    { title: 'The smallest difference as the step', text: 'Two tiles that follow each other on the staircase need not be neighbours in the row. So the smallest difference in the row can be larger than the step. Only the common divisor of all differences finds it.', wrong: 'Takes the smallest difference for the step', shows: { tiles: [0, 6, 2, 8, 4] } },
    { title: 'Equal tiles fall through', text: 'Who asks for different numbers throws out 5, 5, 5. But its steps are all equal, namely 0. Such stretches have a count of their own.', wrong: 'Counts equal tiles only up to two', shows: { tiles: [5, 5, 5] } },
    { title: 'Only half of the cases', text: 'Stretches with the largest and the smallest number in the same arm are the quick half, because there the length is known at once. But the two can just as well lie on different sides of the cut.', wrong: 'Expects the largest and the smallest on one side', shows: { tiles: [3, 1, 2] } },
  ],
  questions: [
    { q: 'Why is the greatest common divisor the only step that can be right?', a: 'A staircase with the step d has neighbours on it that are exactly d apart. Way by way through the row you get from one to the other, so d is a sum of differences, and each common divisor of them divides d. And d itself divides them all. So it is the greatest.' },
    { q: 'Why does the window in the table never have to jump back?', a: 'When the left arm grows, its largest number can only rise and its smallest only fall. So longer right arms are allowed and short ones drop out. Only the rule about numbers that come twice works the other way and takes long arms out again. It too moves in one direction.' },
    { q: 'How many different steps can an arm have?', a: 'With each change the step becomes a proper divisor, so at most half as large. From 2 billion on that makes 31 values at the most. And arms with a large step are short, because between −1 billion and 1 billion there is little room for such numbers.' },
    { q: 'Could hashing do it without the cut?', a: 'For steps of a known height yes: a random number for each tile, and the combined values of a staircase are known in advance. But here each stretch has its own step, and you would need the largest number of all stretches at once. The cut gives you exactly that.' },
  ],
  related: ['stretches-that-form-a-run-without-gaps', 'longest-selection-with-fixed-step', 'shortest-stretch-without-a-common-factor'],
}
