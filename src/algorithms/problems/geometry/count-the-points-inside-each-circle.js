const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const many = (n) => `${n} ${n === 1 ? 'flower' : 'flowers'}`
const square = (h, f) => (f[0] - h[0]) ** 2 + (f[1] - h[1]) ** 2
// The flowers and one hive, which is the last point. Lines lead to the flowers that are looked at
const meadow = (flowers, hive, { lines = [], tone = {} } = {}) => {
  // Two flowers at one place are drawn on top of each other, so both get the colour
  const both = (list) => [...new Set(list.flatMap((i) => flowers.flatMap((f, k) => (String(f) === String(flowers[i]) ? [k] : []))))]
  return { points: [...flowers, hive.slice(0, 2)], lines: lines.map(([i, look]) => [flowers.length, i, look]), tone: { now: [flowers.length], ...Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, both(list)])) } }
}
const scale = (flowers, hive, seen, now) => {
  const limit = hive[2] ** 2, points = [...new Set(seen.map((i) => square(hive, flowers[i])))].sort((a, b) => a - b)
  return { from: 0, to: Math.max(limit, ...flowers.map((f) => square(hive, f))), points, at: { limit }, tone: { good: points.filter((p) => p <= limit), bad: points.filter((p) => p > limit) }, ...(now === undefined ? {} : { at: { limit, square: square(hive, flowers[now]) } }) }
}
const VIEWS = { meadow: { type: 'plane', label: 'flowers and one hive' }, squares: { type: 'line', label: 'squares of the distances from this hive' } }

export default {
  rank: 30004,
  title: 'Count the points inside each circle',
  known: ['theorem of Pythagoras'],
  also: ['queries on number of points inside a circle', 'points in a disk', 'how many points are within a radius', 'range count around a centre'],
  level: 'easy',
  parts: { geometry: 'circles' },
  tags: ['geometry', 'counting', 'sorting', 'binary search'],
  topics: [],
  about: 'Count for each of many circles the points inside it or on its edge, without a single root.',

  task: [
    'Bees fly straight out of their hive to a flower, but each swarm only flies so far. `flowers` holds the place `[x, y]` of every flower in a meadow. `hives` holds the hives, each one as `[x, y, reach]`.',
    'Return a list with one number for each hive, in the same order: how many flowers its bees can get to. A flower exactly as far away as the reach still counts.',
    'Several flowers can grow at one place, and each of them counts. Two hives can get to the same flowers.',
  ],
  call: {
    name: 'flowersInReach',
    takes: {
      flowers: { type: 'int[][]', label: 'Places of the flowers', min: -20000000, max: 20000000, least: 1, upTo: 1000, wide: 2, most: 7 },
      hives: { type: 'int[][]', label: 'Hives: x, y, reach', min: -20000000, max: 20000000, least: 1, upTo: 1000, wide: 3, most: 4 },
    },
    gives: 'int[]',
    valid({ flowers, hives }) {
      if (flowers.some((f) => f.length !== 2)) return 'Every flower needs exactly two numbers, x and y.'
      if (hives.some((h) => h.length !== 3)) return 'Every hive needs three numbers: x, y and reach.'
      if (hives.some((h) => h[2] < 1)) return 'A reach has to be at least 1.'
    },
  },
  examples: [
    { in: { flowers: [[6, 7], [0, 4], [8, 1], [7, 7], [0, 4]], hives: [[3, 3, 5], [8, 4, 3]] }, out: [3, 1], why: 'From (3, 3) the flower (6, 7) is exactly 5 away, and both at (0, 4) are closer. From (8, 4) only (8, 1) is near enough, exactly 3 away.' },
    { in: { flowers: [[-2, 1], [4, -3], [1, 5]], hives: [[1, 1, 2], [0, 0, 9], [1, 1, 3]] }, out: [0, 3, 1], why: 'The first and the third hive stand at the same place, but only a reach of 3 gets to (−2, 1).' },
  ],
  limits: [
    { is: 'Up to 1,000 flowers and 1,000 hives', so: 'There are at most 1,000,000 pairs of a hive and a flower. Looking at each of them once is quick enough.' },
    { is: 'x, y and reach up to 20,000,000', so: 'The square of a distance can come to 3.2 quadrillion. That needs 64 bits, and JavaScript still holds it exactly.' },
  ],
  hints: [
    'How far is a flower from the hive, if you know how far it is across and how far up? Two sides of a triangle with a right angle give the third one.',
    'You do not need the distance itself. You only want to know whether it is larger than the reach. What can you compare instead, so that all numbers stay whole?',
  ],
  asks: {
    views: { meadow: VIEWS.meadow },
    *steps({ flowers, hives }) {
      yield { say: 'Five flowers, two of them at the same place. The first hive stands at (3, 3), and its bees fly 5 far.', meadow: meadow(flowers, hives[0]) }
      yield { say: '(6, 7) is exactly 5 away and counts. Both flowers at (0, 4) are closer. That makes 3.', meadow: meadow(flowers, hives[0], { lines: [[0, 'good'], [1, 'good'], [4, 'good']], tone: { good: [0, 1, 4] } }) }
      yield { say: '(8, 1) is 5 across and 2 down. That is a little more than 5, so it does not count.', meadow: meadow(flowers, hives[0], { lines: [[2, 'bad']], tone: { good: [0, 1, 4], bad: [2] } }) }
      yield { say: 'The second hive at (8, 4) has a reach of 3. Its bees only get to (8, 1). The answer is [3, 1].', meadow: meadow(flowers, hives[1], { lines: [[2, 'good']], tone: { good: [2] } }) }
    },
  },
  hidden: [
    { name: 'One flower right at the hive', in: { flowers: [[4, -2]], hives: [[4, -2, 1]] }, breaks: 'Leaving out a distance of 0. The flower grows at the hive itself, and the bees certainly get there.' },
    { name: 'Exactly on the edge, all around', in: { flowers: [[7, 1], [-3, 1], [2, 6], [2, -4], [5, 5], [-2, 4], [-1, -3]], hives: [[2, 1, 5]] }, breaks: 'Counting only what is closer than the reach. All seven flowers are exactly 5 away.', catches: ['Leaves out the edge', 'Adds the ways across and up', 'Compares the square with the reach itself'] },
    { name: 'In the corners', in: { flowers: [[9, 7], [-7, -9], [9, -9], [-7, 7], [1, 6]], hives: [[1, -1, 10]] }, breaks: 'Asking only whether x and y are near enough, one by one. Four flowers are 8 across and 8 up or down, and that is 11.3 away.', catches: ['Takes a square for the circle'] },
    { name: 'A little too far', in: { flowers: [[1, 10], [-7, 0], [-3, -1]], hives: [[-3, 5, 6]] }, breaks: 'Cutting the decimals off the distance. Two flowers are 6.4 away, and the bees only fly 6.', catches: ['Cuts the decimals off the distance', 'Takes a square for the circle'] },
    { name: 'Four flowers at one place', in: { flowers: [[-1, 3], [-1, 3], [6, 6], [-1, 3], [-1, 3]], hives: [[0, 0, 4], [7, 7, 2]] }, breaks: 'Putting the places into a set. Four flowers grow at (−1, 3), and each of them counts.', catches: ['Counts each place once'] },
    { name: 'Three hives, one flower', in: { flowers: [[5, 5]], hives: [[4, 4, 2], [9, 8, 5], [5, 7, 2]] }, breaks: 'Crossing a flower off once it is counted. All three swarms can get to it.', catches: ['Gives each flower to one hive only'] },
    { name: 'Exactly 65,536 apart', in: { flowers: [[65536, 0], [0, -65536], [-65536, 65536], [180, 240]], hives: [[0, 0, 300]] }, breaks: 'Squares in 32 bits. Three of them become exactly 0 there, as if these flowers grew at the hive.', catches: ['Keeps the squares in 32 bits'] },
    { name: 'The far ends of the meadow', in: { flowers: [[20000000, 20000000], [-8000000, -4000000], [-7999999, -4000000], [-20000000, 0]], hives: [[-20000000, -20000000, 20000000]] }, breaks: 'Rounding at large numbers. Two flowers are exactly 20,000,000 away, a third one is farther by less than a step.', catches: ['Leaves out the edge', 'Cuts the decimals off the distance', 'Keeps the squares in 32 bits'] },
    { name: 'A hair beyond the edge', in: { flowers: [[20000000, 0], [20000000, 1], [0, -20000000], [-1, 20000000], [12000000, 16000000], [12000001, 16000000]], hives: [[0, 0, 20000000]] }, breaks: 'Decimals with only 32 bits, or a root with a little room for rounding. Two flowers are too far by 1 in the squares, which is 0.000000025 in the distance.' },
    { name: 'Largest size, most of them on an edge', size: 1000, make: (r, n) => { const edge = [[15, 20], [20, 15], [7, 24], [24, 7], [25, 0], [0, 25]]; return { flowers: r.list(n, () => { const [x, y] = r.pick(edge); return [100 + r.pick([x, -x]), 100 + r.pick([y, -y])] }), hives: r.list(n, () => [100 + r.int(-1, 1), 100 + r.int(-1, 1), 25]) } }, breaks: 'The edge again. Every ninth hive or so has all flowers exactly at its reach.', catches: ['Leaves out the edge'] },
    { name: 'Largest size, far and wide', size: 1000, make: (r, n) => ({ flowers: r.list(n, () => [r.int(-20000000, 20000000), r.int(-20000000, 20000000)]), hives: r.list(n, () => [r.int(-20000000, 20000000), r.int(-20000000, 20000000), r.int(1, 20000000)]) }), breaks: 'Squares in 32 bits once more. They come out small or negative, and far flowers seem to be close.', catches: ['Keeps the squares in 32 bits', 'Takes a square for the circle'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Adding the way across and the way up. Bees fly straight, and that is shorter.', catches: ['Adds the ways across and up', 'Takes a square for the circle'] },
  ],
  random(r, n) {
    if (n) return { flowers: r.list(n, () => [r.int(-500, 500), r.int(-500, 500)]), hives: r.list(n, () => [r.int(-500, 500), r.int(-500, 500), r.int(1, 700)]) }
    const flowers = r.list(r.int(1, 7), () => [r.int(0, 9), r.int(0, 9)])
    return { flowers: r.chance(0.3) ? [...flowers.slice(0, 6), flowers[0]] : flowers, hives: r.list(r.int(1, 3), () => [r.int(0, 9), r.int(0, 9), r.int(1, 6)]) }
  },
  worst: (n) => ({ flowers: Array.from({ length: n }, (_, i) => [i % 7, i % 5]), hives: Array.from({ length: n }, (_, i) => [i % 3, i % 4, 9]) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare squares for every pair',
      time: 'O(n · m)', space: 'O(1)', growth: false,
      cost: 'Each of the m hives looks at all n flowers once. With 1,000 of both that is 1,000,000 short calculations.',
      idea: [
        'A flower is `x − u` across and `y − v` up from the hive at (u, v). These two ways and the straight line between both places form a triangle with a right angle. So the square of the distance is the sum of the two squares.',
        'The bees get there if the distance is at most their reach. Instead of taking the root, square the reach. Then only whole numbers are compared.',
        'The sign of `x − u` does not matter, because it disappears in the square.',
      ],
      right: 'Of two lengths the longer one always has the larger square, and equal lengths have equal squares. So comparing the squares gives the same result as comparing the lengths. A root would have to be rounded, a square of whole numbers never is. That matters at the edge, where both sides are exactly equal.',
      use: 'For up to a few thousand hives and flowers. It needs no preparation, and nothing can go wrong with the order.',
      views: VIEWS,
      *steps({ flowers, hives }) {
        const answer = []
        for (const hive of hives) {
          const limit = hive[2] ** 2, near = [], far = []
          yield { at: 'limit', say: `The hive at ${name(hive)} has a reach of ${hive[2]}, so a square may be at most ${limit}.`, vars: { limit, count: 0 }, meadow: meadow(flowers, hive), squares: scale(flowers, hive, []) }
          for (let i = 0; i < flowers.length; i++) {
            const f = flowers[i], q = square(hive, f), ok = q <= limit
            ;(ok ? near : far).push(i)
            yield { at: ['look', ...(ok ? ['count'] : [])], say: `${name(f)} is ${Math.abs(f[0] - hive[0])} across and ${Math.abs(f[1] - hive[1])} up or down: ${(f[0] - hive[0]) ** 2} + ${(f[1] - hive[1]) ** 2} = ${q}. ${q === limit ? 'Exactly on the edge, so it counts.' : ok ? 'It counts.' : `More than ${limit}, too far.`}`, vars: { limit, count: near.length }, meadow: meadow(flowers, hive, { lines: [[i, ok ? 'good' : 'bad']], tone: { good: [...near], bad: [...far] } }), squares: scale(flowers, hive, [...near, ...far], i) }
          }
          answer.push(near.length)
        }
        yield { at: 'done', say: `All hives have looked at all flowers. The answer is [${answer.join(', ')}].`, vars: { answer: [...answer] } }
        return answer
      },
      code: {
        python: `
def flowers_in_reach(flowers, hives):
    answer = []
    for u, v, reach in hives:
        limit = reach * reach                                #@ limit
        count = 0                                            #@ limit
        for x, y in flowers:
            if (x - u) ** 2 + (y - v) ** 2 <= limit:         #@ look
                count += 1                                   #@ count
        answer.append(count)
    return answer                                            #@ done
`,
        js: `
function flowersInReach(flowers, hives) {
  const answer = [];
  for (const [u, v, reach] of hives) {
    const limit = reach * reach;                             //@ limit
    let count = 0;                                           //@ limit
    for (const [x, y] of flowers) {
      if ((x - u) ** 2 + (y - v) ** 2 <= limit) {            //@ look
        count++;                                             //@ count
      }
    }
    answer.push(count);
  }
  return answer;                                             //@ done
}
`,
        java: `
class Solution {
  static int[] flowersInReach(int[][] flowers, int[][] hives) {
    int[] answer = new int[hives.length];
    for (int i = 0; i < hives.length; i++) {
      long u = hives[i][0], v = hives[i][1], reach = hives[i][2];
      long limit = reach * reach;                            //@ limit
      int count = 0;                                         //@ limit
      for (int[] f : flowers) {
        long dx = f[0] - u, dy = f[1] - v;
        if (dx * dx + dy * dy <= limit) {                    //@ look
          count++;                                           //@ count
        }
      }
      answer[i] = count;
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> flowersInReach(const vector<vector<int>>& flowers,
                           const vector<vector<int>>& hives) {
  vector<int> answer;
  for (const auto& h : hives) {
    long long u = h[0], v = h[1], reach = h[2];
    long long limit = reach * reach;                         //@ limit
    int count = 0;                                           //@ limit
    for (const auto& f : flowers) {
      long long dx = f[0] - u, dy = f[1] - v;
      if (dx * dx + dy * dy <= limit) {                      //@ look
        count++;                                             //@ count
      }
    }
    answer.push_back(count);
  }
  return answer;                                             //@ done
}
`,
      },
    },
    {
      id: 'only-the-strip',
      name: 'Look only at the strip above and below the hive',
      time: 'O((n + m) · log n + k)', space: 'O(n)', growth: false,
      cost: 'Sorting takes n · log n steps and each hive two searches. k counts the flowers in all strips together. It can still be n · m, when every strip holds all flowers.',
      idea: [
        'A flower whose x is more than the reach away from the hive is too far, whatever its y is. So only the flowers between `u − reach` and `u + reach` are worth a look.',
        'Sort the flowers from left to right once. Then those in the strip stand next to each other, and a binary search finds the first and the last of them.',
        'In the strip compare the squares as before.',
      ],
      right: 'The straight way to a flower is never shorter than the way across alone. So every flower left of the strip or right of it is farther away than the reach, and nobody who counts is skipped. All flowers in the strip are measured exactly.',
      use: 'When there are many flowers and each hive only gets to a small part of them, as on a map with shops and a radius in kilometres.',
      views: { meadow: VIEWS.meadow, sorted: { type: 'row', label: 'x of the flowers, sorted' } },
      *steps({ flowers, hives }) {
        const order = [...flowers].sort((a, b) => a[0] - b[0] || a[1] - b[1]), xs = order.map((f) => f[0]), answer = []
        yield { at: 'sort', say: `Sort the flowers from left to right. Now their x are ${xs.join(', ')}.`, vars: {}, meadow: { points: order, lines: [], tone: {} }, sorted: { cells: xs, span: {}, tone: {} } }
        for (const hive of hives) {
          const [u, , reach] = hive, limit = reach ** 2, left = xs.filter((x) => x < u - reach).length, right = xs.filter((x) => x <= u + reach).length, all = xs.map((_, i) => i), gone = all.filter((i) => i < left || i >= right), rest = all.filter((i) => i >= left && i < right), near = rest.filter((i) => square(hive, order[i]) <= limit)
          yield { at: 'strip', say: `From ${name(hive)} the bees reach x from ${u - reach} to ${u + reach}. ${gone.length ? `${many(gone.length)} outside of that ${gone.length === 1 ? 'needs' : 'need'} no look at all.` : 'Here all flowers are in this strip.'}`.replaceAll(' -', ' −'), vars: { left, right }, meadow: meadow(order, hive, { tone: { gone, pair: rest } }), sorted: { cells: xs, span: right > left ? { strip: [left, right - 1] } : {}, tone: { gone } } }
          answer.push(near.length)
          yield { at: 'count', say: `${rest.length ? `The squares in the strip are ${rest.map((i) => square(hive, order[i])).join(', ')}, the limit is ${limit}.` : 'The strip is empty.'} So ${many(near.length)} ${near.length === 1 ? 'counts' : 'count'}.`, vars: { left, right, answer: [...answer] }, meadow: meadow(order, hive, { lines: rest.map((i) => [i, near.includes(i) ? 'good' : 'bad']), tone: { gone, good: near, bad: rest.filter((i) => !near.includes(i)) } }), sorted: { cells: xs, span: right > left ? { strip: [left, right - 1] } : {}, tone: { gone, good: near, bad: rest.filter((i) => !near.includes(i)) } } }
        }
        yield { at: 'done', say: `No hive is left, so return [${answer.join(', ')}].`, vars: { answer: [...answer] } }
        return answer
      },
      code: {
        python: `
from bisect import bisect_left

def flowers_in_reach(flowers, hives):
    flowers = sorted(flowers)                                #@ sort
    xs = [x for x, y in flowers]                             #@ sort
    answer = []
    for u, v, reach in hives:
        left = bisect_left(xs, u - reach)                    #@ strip
        right = bisect_left(xs, u + reach + 1)               #@ strip
        limit, count = reach * reach, 0
        for x, y in flowers[left:right]:                     #@ count
            if (x - u) ** 2 + (y - v) ** 2 <= limit:         #@ count
                count += 1
        answer.append(count)                                 #@ count
    return answer                                            #@ done
`,
        js: `
function firstFrom(sorted, x) {          // the first flower that is not left of x
  let low = 0, high = sorted.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (sorted[mid][0] < x) low = mid + 1;
    else high = mid;
  }
  return low;
}

function flowersInReach(flowers, hives) {
  const sorted = [...flowers].sort((a, b) => a[0] - b[0]);   //@ sort
  const answer = [];
  for (const [u, v, reach] of hives) {
    const left = firstFrom(sorted, u - reach);               //@ strip
    const right = firstFrom(sorted, u + reach + 1);          //@ strip
    let count = 0;
    for (let i = left; i < right; i++) {                     //@ count
      const dx = sorted[i][0] - u, dy = sorted[i][1] - v;    //@ count
      if (dx * dx + dy * dy <= reach * reach) count++;
    }
    answer.push(count);                                      //@ count
  }
  return answer;                                             //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int firstFrom(int[][] sorted, int x) {    // the first flower that is not left of x
    int low = 0, high = sorted.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (sorted[mid][0] < x) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  static int[] flowersInReach(int[][] flowers, int[][] hives) {
    int[][] sorted = flowers.clone();                        //@ sort
    Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));              //@ sort
    int[] answer = new int[hives.length];
    for (int h = 0; h < hives.length; h++) {
      int u = hives[h][0], v = hives[h][1], reach = hives[h][2];
      int left = firstFrom(sorted, u - reach);               //@ strip
      int right = firstFrom(sorted, u + reach + 1);          //@ strip
      int count = 0;
      for (int i = left; i < right; i++) {                   //@ count
        long dx = sorted[i][0] - u, dy = sorted[i][1] - v;   //@ count
        if (dx * dx + dy * dy <= (long) reach * reach) count++;
      }
      answer[h] = count;                                     //@ count
    }
    return answer;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int firstFrom(const vector<vector<int>>& sorted, int x) {  // the first flower not left of x
  int low = 0, high = sorted.size();
  while (low < high) {
    int mid = (low + high) / 2;
    if (sorted[mid][0] < x) low = mid + 1;
    else high = mid;
  }
  return low;
}

vector<int> flowersInReach(vector<vector<int>> flowers, const vector<vector<int>>& hives) {
  sort(flowers.begin(), flowers.end());                      //@ sort
  vector<int> answer;
  for (const auto& h : hives) {
    int u = h[0], v = h[1], reach = h[2];
    int left = firstFrom(flowers, u - reach);                //@ strip
    int right = firstFrom(flowers, u + reach + 1);           //@ strip
    int count = 0;
    for (int i = left; i < right; i++) {                     //@ count
      long long dx = flowers[i][0] - u, dy = flowers[i][1] - v;              //@ count
      if (dx * dx + dy * dy <= 1LL * reach * reach) count++;
    }
    answer.push_back(count);                                 //@ count
  }
  return answer;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out the edge',
      js: `
function flowersInReach(flowers, hives) {
  return hives.map(([u, v, r]) => flowers.filter(([x, y]) => (x - u) ** 2 + (y - v) ** 2 < r * r).length);
}
`,
    },
    {
      name: 'Takes a square for the circle',
      js: `
function flowersInReach(flowers, hives) {
  return hives.map(([u, v, r]) => flowers.filter(([x, y]) => Math.abs(x - u) <= r && Math.abs(y - v) <= r).length);
}
`,
    },
    {
      name: 'Adds the ways across and up',
      js: `
function flowersInReach(flowers, hives) {
  return hives.map(([u, v, r]) => flowers.filter(([x, y]) => Math.abs(x - u) + Math.abs(y - v) <= r).length);
}
`,
    },
    {
      name: 'Compares the square with the reach itself',
      js: `
function flowersInReach(flowers, hives) {
  return hives.map(([u, v, r]) => flowers.filter(([x, y]) => (x - u) ** 2 + (y - v) ** 2 <= r).length);
}
`,
    },
    {
      name: 'Cuts the decimals off the distance',
      js: `
function flowersInReach(flowers, hives) {
  return hives.map(([u, v, r]) => flowers.filter(([x, y]) => Math.floor(Math.sqrt((x - u) ** 2 + (y - v) ** 2)) <= r).length);
}
`,
    },
    {
      name: 'Counts each place once',
      js: `
function flowersInReach(flowers, hives) {
  const places = [...new Set(flowers.map(String))].map((t) => t.split(',').map(Number));
  return hives.map(([u, v, r]) => places.filter(([x, y]) => (x - u) ** 2 + (y - v) ** 2 <= r * r).length);
}
`,
    },
    {
      name: 'Gives each flower to one hive only',
      js: `
function flowersInReach(flowers, hives) {
  const taken = new Set();
  return hives.map(([u, v, r]) => flowers.filter(([x, y], i) => {
    if (taken.has(i) || (x - u) ** 2 + (y - v) ** 2 > r * r) return false;
    taken.add(i);
    return true;
  }).length);
}
`,
    },
    {
      name: 'Keeps the squares in 32 bits',
      js: `
function flowersInReach(flowers, hives) {
  const square = (k) => Math.imul(k, k);
  return hives.map(([u, v, r]) => flowers.filter(([x, y]) => ((square(x - u) + square(y - v)) | 0) <= square(r)).length);
}
`,
    },
  ],
  mistakes: [
    { title: 'The edge belongs to the circle', text: 'A flower exactly as far away as the reach counts. With `<` in place of `<=` it is lost, and so are all flowers on the edge.', wrong: 'Leaves out the edge', shows: { flowers: [[6, 7], [1, 1]], hives: [[3, 3, 5]] } },
    { title: 'A box around the hive is not the circle', text: 'To compare x and y one by one describes a square. In its corners there are flowers that are up to 1.41 times as far away as the reach.', wrong: 'Takes a square for the circle', shows: { flowers: [[9, 7], [1, 6]], hives: [[1, -1, 10]] } },
    { title: 'Only one side squared', text: 'The left side of the comparison is a square, so the right side has to be one as well. Otherwise a hive with a reach of 5 loses all flowers that are more than 2.2 away.', wrong: 'Compares the square with the reach itself', shows: { flowers: [[0, 4], [5, 5]], hives: [[3, 3, 5]] } },
    { title: 'Squares that do not fit', text: 'From a difference of 46,341 on a square no longer fits into 32 bits. In Java and C++ make the differences `long` or `long long` before you multiply them, not afterwards.' },
    { title: 'A little room for rounding', text: 'Whoever compares `sqrt(d) <= reach + 0.000001` lets in flowers that are outside. At a reach of 20,000,000 a flower can be too far by 0.000000025. A `float` is no help either: it holds only about 7 digits, and these squares have 15. Whole numbers need no room at all.' },
  ],
  questions: [
    { q: 'Would it be wrong to take the root?', a: 'With numbers of this size it happens to work, because a whole root comes out exactly. But it takes longer, and with larger numbers a flower just outside the edge can be rounded onto it. The comparison of squares has no such limit as long as the squares fit.' },
    { q: 'How do maps find all shops within a few kilometres?', a: 'They divide the map into cells or a tree of boxes, and only open the boxes that the circle touches. The strip of the second way is the smallest form of this idea. On a globe the distance is measured along the curved ground, so the formula is another one.' },
    { q: 'Can many circles be counted without looking at each pair?', a: 'If all circles have the same size, a grid with cells of this size helps: only the nine cells around the centre have to be looked at. For circles of any size there is no way that is both simple and quick in the worst case.' },
  ],
  related: ['how-do-two-circles-lie', 'circle-that-covers-the-most-points', 'smallest-circle-around-all-points', 'nearest-point-of-a-segment'],
}
