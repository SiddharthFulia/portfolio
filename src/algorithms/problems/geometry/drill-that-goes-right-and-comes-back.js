const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const one = (v) => Math.round(v * 10) / 10
const name = (p) => `(${p[0]}, ${p[1]})`.replaceAll('-', '−')
const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)
const sortedHoles = (holes) => [...holes].sort((a, b) => a[0] - b[0])
// The strokes of a way that visits these holes one after the other
const strokes = (way, look) => way.slice(1).map((k, i) => [way[i], k, look])
const plate = (p, first, second, { ends = [], looks = ['good', 'pair'] } = {}) => {
  const a = strokes(first, looks[0]), b = strokes(second, looks[1]).filter(([i, j]) => !a.some(([k, l]) => k === i && l === j))
  return { points: p, lines: [...a, ...b], tone: { now: ends } }
}
const PLATE = { type: 'plane', label: 'holes, and the two ways from the left' }

export default {
  rank: 30028,
  title: 'Drill that goes right and comes back',
  known: ['bitonic tour'],
  also: ['bitonic travelling salesman', 'shortest bitonic tour', 'round trip left to right and back', 'two disjoint paths from left to right'],
  level: 'hard',
  sections: ['dp-sequences', 'dp-grids'],
  parts: { geometry: 'turning-and-sweeping', 'dp-sequences': 'first-tables', 'dp-grids': 'two-at-once' },
  tags: ['dynamic programming', 'geometry', 'sorting', 'prefix sums'],
  topics: [],
  about: 'A drill visits all holes, first only to the right, then only to the left. Find the shortest such round trip.',

  task: [
    'A machine drills holes into a metal plate at the places `holes`, each one `[x, y]`. No two of them have the same x, and they are listed in no special order.',
    'The drill begins at the hole farthest left. It moves in straight lines from hole to hole, **only to the right**, until it is at the hole farthest right. From there it moves only to the left, back to the first hole. Each of the other holes is drilled once, on the way out or on the way back.',
    'Return the length of the shortest such round trip. It is a decimal number and counts if it misses the true length by at most one millionth of it. With a single hole the drill does not move, so the length is `0`.',
  ],
  call: {
    name: 'shortestTrip',
    takes: { holes: { type: 'int[][]', label: 'Places of the holes', min: -1000000, max: 1000000, least: 1, upTo: 2000, wide: 2, most: 7 } },
    gives: 'double',
    valid({ holes }) {
      if (holes.some((p) => p.length !== 2)) return 'Every hole needs exactly two numbers, x and y.'
      if (new Set(holes.map((p) => p[0])).size < holes.length) return 'Two holes have the same x.'
    },
  },
  examples: [
    { in: { holes: [[13, 3], [5, 9], [1, 6], [11, 0], [15, 3], [9, 0]] }, out: 34, why: 'Out over (5, 9) and (13, 3), which is 5 + 10 + 2. Back over (11, 0) and (9, 0), which is 5 + 2 + 10.' },
    { in: { holes: [[4, 5], [7, 1], [1, 1]] }, out: 16, why: 'With three holes there is no choice. The three strokes are 5, 5 and 6 long.' },
    { in: { holes: [[2, 5], [10, -1]] }, out: 20, why: 'Once there and once back, 10 each.' },
  ],
  limits: [
    { is: '1 to 2,000 holes', so: 'Every hole between the first and the last has two choices, out or back. Nobody can try them all, even with 40 holes that is 137 billion trips.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'The square of a distance can reach 8 trillion. Calculate it with decimals or with 64 bits.' },
  ],
  hints: [
    'The way back can also be read from left to right. Then two ways start at the first hole, both only go to the right, and both end at the last hole.',
    'Let both ways grow together and hand out the holes from left to right. What do you have to know about the two ways to go on? Not where they have been.',
    'One of the two always ends at the newest hole. So only the other loose end is open, and there are at most n places for it.',
  ],
  asks: {
    views: { plate: { type: 'plane', label: 'holes in the plate' } },
    *steps({ holes }) {
      const p = sortedHoles(holes), n = p.length
      yield { say: 'Six holes. The drill begins at (1, 6), farthest left, and has to turn round at (15, 3), farthest right.', plate: plate(p, [0], [0], { ends: [0, n - 1] }) }
      yield { say: 'Out through all holes and straight back is allowed. It is 36.8 long, and there is something better.', plate: plate(p, range(0, n), [0, n - 1], { ends: [0, n - 1], looks: ['bad', 'bad'] }) }
      yield { say: 'The shortest trip goes out over (5, 9) and (13, 3) and comes back over (11, 0) and (9, 0). Its length is 34.', plate: plate(p, [0, 1, 4, 5], [0, 2, 3, 5], { ends: [0, n - 1] }) }
    },
  },
  hidden: [
    { name: 'A single hole', in: { holes: [[-4, 9]] }, breaks: 'Asking for a second hole. There is none, so the drill does not move.' },
    { name: 'Two holes', in: { holes: [[3, 4], [-3, -4]] }, breaks: 'Stopping at the last hole. The drill has to come back as well, so the 10 count twice.', catches: ['Forgets the last stroke of the second way'] },
    { name: 'The second hole close to the first', in: { holes: [[0, 0], [2, 0], [5, 6], [11, 5]] }, breaks: 'Going on with the nearer end. (5, 6) is closer to (2, 0), but then the other way has to go all the way from (0, 0) to the last hole.', catches: ['Gives each hole to the nearer end', 'Out through all holes, straight back'] },
    { name: 'All on one side of the line', in: { holes: [[-6, 0], [-3, 9], [0, 2], [2, 8], [5, 1], [8, 0]] }, breaks: 'Splitting the holes by the line from the first to the last. All of them lie above it, and two rows are shorter.', catches: ['Out above the line between the ends, back below'] },
    { name: 'The last hole listed first', in: { holes: [[9, 1], [0, 2], [2, 6], [4, 0], [7, 5]] }, breaks: 'Taking the first and the last entry of the list for the two ends. The list has no order, so sort it by x first.', catches: ['Takes the holes in the order of the list'] },
    { name: 'All in one straight row', in: { holes: [[-5, -4], [1, 4], [-2, 0], [4, 8], [7, 12]] }, breaks: 'Looking for a gain where there is none. However the holes are handed out, the trip is twice as long as the row.' },
    { name: 'Corners of the plate', in: { holes: [[-1000000, -1000000], [1000000, 1000000], [-999999, 1000000], [999999, -1000000], [0, 65536]] }, breaks: 'Squares of distances in 32 bits. Here they go up to 8 trillion.', catches: ['Squares in 32 bits'] },
    { name: 'Exactly 65,536 apart', in: { holes: [[0, 0], [65536, 65536], [131072, 0]] }, breaks: 'The same with a square that becomes exactly 0 in 32 bits. Two of the strokes seem to cost nothing.', catches: ['Squares in 32 bits'] },
    { name: 'Many short strokes', size: 44, make: (r, n) => ({ holes: range(0, n).map((i) => [i, i % 4 < 2 ? 0 : 1]) }), breaks: 'Rounding each stroke. Half of them are about 1.41 or 2.24 long, and with so many the small mistakes add up.', catches: ['Rounds every stroke to a whole number', 'every-split'] },
    { name: 'Forty holes', size: 40, make: (r, n) => ({ holes: r.shuffle(range(0, n).map((i) => [i * 3, r.int(0, 60)])) }), breaks: 'Trying every way to hand out the holes. Already here that is more than 100 billion trips.', catches: ['every-split'] },
    { name: 'Largest size, two rows', size: 2000, make: (r, n) => ({ holes: range(0, n).map((i) => [i * 5, r.chance(0.5) ? 1000 + r.int(0, 9) : r.int(0, 9)]) }), breaks: 'Going on with the nearer end. In the long run one way stays in the upper row and one in the lower row, and both ends of the trip decide how.', catches: ['every-split', 'Out through all holes, straight back'] },
    { name: 'Largest size, steep up and down', size: 2000, make: (r, n) => ({ holes: range(0, n).map((i) => [i - 1000, i % 2 ? 1000000 - r.int(0, 999) : r.int(0, 999) - 1000000]) }), breaks: 'Squares in 32 bits once more. Every second hole is at the other end of the plate, about 2 million away.', catches: ['every-split', 'Squares in 32 bits'] },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Keeping just one pair of ways. Which one is best shows only later, and here that changes the trip again and again.', catches: ['every-split', 'Gives each hole to the nearer end', 'Out above the line between the ends, back below', 'Takes the holes in the order of the list'] },
  ],
  random(r, n) {
    if (n) { const step = Math.max(1, Math.floor(2000000 / n)); return { holes: r.shuffle(range(0, n).map((i) => [-1000000 + i * step + r.int(0, step - 1), r.int(-1000000, 1000000)])) } }
    return { holes: r.shuffle(range(0, 12)).slice(0, r.int(1, 7)).map((x) => [x, r.int(0, 9)]) }
  },
  worst: (n) => ({ holes: range(0, n).map((i) => [i, (i * 7919) % 1000]) }),

  approaches: [
    {
      id: 'every-split',
      name: 'Give each hole to the way out or back',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each of the n − 2 holes in the middle has two choices. Out and back can be swapped, which saves half. With 22 holes that is 524,288 trips, with 40 more than 100 billion.',
      idea: [
        'Read the way back from left to right as well. Then the trip is two ways from the first hole to the last one, and together they visit every hole.',
        'Go through the holes from left to right. Each one goes either to the first way or to the second one, and the stroke comes from the place where this way ended before.',
        'Behind the last hole in the middle both ways get their stroke to the hole farthest right. Keep the shortest sum.',
      ],
      right: 'A trip is fixed as soon as you know which holes are drilled on the way out. On a way that only goes to the right their order is given by x. So trying all ways to hand out the holes tries all trips. Swapping the two ways gives the same trip in the other direction, so the second hole can go to the first way always.',
      use: 'For up to about 20 holes, and to check the other ways.',
      views: { plate: PLATE },
      *steps({ holes }) {
        const p = sortedHoles(holes), n = p.length, trips = []
        yield { at: 'sort', say: `Sort the ${n} holes from left to right. Both ways begin at ${name(p[0])}.`, vars: {}, plate: plate(p, [0], [0], { ends: [0] }) }
        const go = (i, A, B) => {
          if (i >= n - 1) { trips.push([A, B]); return }
          go(i + 1, [...A, i], B)
          if (i > 1) go(i + 1, A, [...B, i])
        }
        go(1, [0], [0])
        let shortest = Infinity
        const long = (way) => way.slice(1).reduce((s, k, i) => s + dist(p[way[i]], p[k]), 0), inner = (way) => (way.length > 2 ? way.slice(1, -1).map((k) => name(p[k])).join(', ') : 'no hole')
        for (const [A, B] of trips) {
          const a = n > 1 ? [...A, n - 1] : A, b = n > 1 ? [...B, n - 1] : B, sum = long(a) + long(b), better = sum < shortest - 1e-9
          shortest = Math.min(shortest, sum)
          yield { at: [...(A.length > 1 ? ['out'] : []), ...(B.length > 1 ? ['back'] : []), 'close'], say: `One way over ${inner(a)}, the other over ${inner(b)}: ${one(long(a))} + ${one(long(b))} = ${one(sum)}.${better ? ' The shortest so far.' : ''}`, vars: { shortest: one(shortest) }, plate: plate(p, a, b, { ends: [0, n - 1], looks: better ? ['good', 'good'] : ['pair', 'pair'] }) }
        }
        yield { at: 'done', say: `All ${trips.length} trips were tried. The shortest is ${one(shortest)} long.`, vars: { shortest: one(shortest) } }
        return shortest
      },
      code: {
        python: `
from math import dist

def shortest_trip(holes):
    holes = sorted(holes)                                    #@ sort
    last = len(holes) - 1

    def go(i, a, b):                     # the two ways end at the holes a and b
        if i >= last:
            return dist(holes[a], holes[last]) + dist(holes[b], holes[last])       #@ close
        best = dist(holes[a], holes[i]) + go(i + 1, i, b)    #@ out
        if a != b:
            best = min(best, dist(holes[b], holes[i]) + go(i + 1, a, i))           #@ back
        return best

    return go(1, 0, 0)                                       #@ done
`,
        js: `
function dist(p, q) {
  return Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
}

function shortestTrip(holes) {
  const sorted = [...holes].sort((p, q) => p[0] - q[0]);     //@ sort
  const last = sorted.length - 1;
  const go = (i, a, b) => {              // the two ways end at the holes a and b
    if (i >= last) {
      return dist(sorted[a], sorted[last]) + dist(sorted[b], sorted[last]);        //@ close
    }
    let best = dist(sorted[a], sorted[i]) + go(i + 1, i, b); //@ out
    if (a !== b) {
      best = Math.min(best, dist(sorted[b], sorted[i]) + go(i + 1, a, i));         //@ back
    }
    return best;
  };
  return go(1, 0, 0);                                        //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static double dist(int[] p, int[] q) {
    double dx = p[0] - q[0], dy = p[1] - q[1];
    return Math.sqrt(dx * dx + dy * dy);
  }

  static double go(int[][] holes, int i, int a, int b) {     // the ways end at a and b
    int last = holes.length - 1;
    if (i >= last) {
      return dist(holes[a], holes[last]) + dist(holes[b], holes[last]);            //@ close
    }
    double best = dist(holes[a], holes[i]) + go(holes, i + 1, i, b);               //@ out
    if (a != b) {
      best = Math.min(best, dist(holes[b], holes[i]) + go(holes, i + 1, a, i));    //@ back
    }
    return best;
  }

  static double shortestTrip(int[][] holes) {
    int[][] sorted = holes.clone();                          //@ sort
    Arrays.sort(sorted, (p, q) -> Integer.compare(p[0], q[0]));                    //@ sort
    return go(sorted, 1, 0, 0);                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

double dist(const vector<int>& p, const vector<int>& q) {
  double dx = p[0] - q[0], dy = p[1] - q[1];
  return sqrt(dx * dx + dy * dy);
}

double go(const vector<vector<int>>& holes, int i, int a, int b) {  // they end at a and b
  int last = holes.size() - 1;
  if (i >= last) {
    return dist(holes[a], holes[last]) + dist(holes[b], holes[last]);              //@ close
  }
  double best = dist(holes[a], holes[i]) + go(holes, i + 1, i, b);                 //@ out
  if (a != b) {
    best = min(best, dist(holes[b], holes[i]) + go(holes, i + 1, a, i));           //@ back
  }
  return best;
}

double shortestTrip(vector<vector<int>> holes) {
  sort(holes.begin(), holes.end());                          //@ sort
  return go(holes, 1, 0, 0);                                 //@ done
}
`,
      },
    },
    {
      id: 'two-loose-ends',
      name: 'Remember only the other loose end',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each new hole the row is read once, and it has as many entries as there are holes before the newest one. With 2,000 holes that is 2 million entries together.',
      idea: [
        'After some holes have been handed out, one way ends at the newest hole and the other one at an earlier hole. Nothing else matters for the rest of the trip. So for each place of the other end keep only the shortest sum, in a row `row`.',
        'The next hole goes to one of the two. If the newest end goes on, the other end stays, and every entry gets the same stroke more. If the other end jumps to the new hole, the old newest end becomes the other one. That makes one new entry, the best of all jumps.',
        'At the end the other way has to come to the last hole as well. The smallest sum with this stroke is the answer.',
      ],
      right: 'Two ways that end at the same pair of holes can go on in exactly the same manner, so the longer one of them can be forgotten. And one end is always the newest hole, because this hole was just handed to one of the two. So the row holds the best for every situation that can occur.',
      use: 'When you want to extend the task, for example by a price for each stroke or by holes that must lie on the way out.',
      views: { plate: PLATE, row: { type: 'row', label: 'shortest sum, by the end of the other way' } },
      *steps({ holes }) {
        const p = sortedHoles(holes), n = p.length, cells = (row) => row.map(one)
        if (n === 1) { yield { at: 'alone', say: 'There is only one hole, so the drill does not move.', vars: {}, plate: plate(p, [0], [0]), row: { cells: [0] } }; return 0 }
        let row = [dist(p[0], p[1])], ways = [[[0, 1], [0]]]
        yield { at: 'begin', say: `${name(p[1])} goes to one of the ways, the other one still ends at ${name(p[0])}. So far the sum is ${one(row[0])}.`, vars: { i: 1 }, plate: plate(p, [0, 1], [0], { ends: [0, 1] }), row: { cells: cells(row), at: { newest: null }, tone: { now: [0] } } }
        for (let i = 2; i < n; i++) {
          const step = dist(p[i - 1], p[i])
          let from = 0
          row.forEach((v, j) => { if (v + dist(p[j], p[i]) < row[from] + dist(p[from], p[i]) - 1e-9) from = j })
          const jump = row[from] + dist(p[from], p[i]), old = one(row[from]), [A, B] = ways[from]
          row = [...row.map((v) => v + step), jump]
          ways = [...ways.map(([a, b]) => [[...a, i], b]), [[...B, i], A]]
          yield { at: ['walk', 'jump'], say: `${name(p[i])}: if the newest end goes on, each sum grows by ${one(step)}. Or the other end jumps there, best from ${name(p[from])}: ${old} + ${one(dist(p[from], p[i]))} = ${one(jump)}.`, vars: { i, step: one(step), jump: one(jump) }, plate: plate(p, [...B, i], A, { ends: [i - 1, i] }), row: { cells: cells(row), tone: { now: [i - 1], pair: [from] } } }
        }
        let to = 0
        row.forEach((v, j) => { if (v + dist(p[j], p[n - 1]) < row[to] + dist(p[to], p[n - 1]) - 1e-9) to = j })
        const total = row[to] + dist(p[to], p[n - 1])
        yield { at: 'close', say: `The other way needs its stroke to ${name(p[n - 1])}, too. Best from ${name(p[to])}: ${one(row[to])} + ${one(dist(p[to], p[n - 1]))} = ${one(total)}.`, vars: { total: one(total) }, plate: plate(p, ways[to][0], [...ways[to][1], n - 1], { ends: [0, n - 1] }), row: { cells: cells(row), tone: { good: [to] } } }
        return total
      },
      code: {
        python: `
from math import dist

def shortest_trip(holes):
    holes = sorted(holes)
    if len(holes) == 1:
        return 0.0                                           #@ alone
    row = [dist(holes[0], holes[1])]                         #@ begin
    for i in range(2, len(holes)):
        new = holes[i]
        step = dist(holes[i - 1], new)                       #@ walk
        jump = min(v + dist(p, new) for v, p in zip(row, holes))                   #@ jump
        row = [v + step for v in row]                        #@ walk
        row.append(jump)                                     #@ jump
    return min(v + dist(p, holes[-1]) for v, p in zip(row, holes))                 #@ close
`,
        js: `
function dist(p, q) {
  return Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
}

function shortestTrip(holes) {
  const sorted = [...holes].sort((p, q) => p[0] - q[0]), n = sorted.length;
  if (n === 1) {
    return 0;                                                //@ alone
  }
  const row = [dist(sorted[0], sorted[1])];                  //@ begin
  for (let i = 2; i < n; i++) {
    const step = dist(sorted[i - 1], sorted[i]);             //@ walk
    let jump = Infinity;
    for (let j = 0; j < i - 1; j++) {
      const sum = row[j] + dist(sorted[j], sorted[i]);       //@ jump
      if (sum < jump) jump = sum;
      row[j] += step;                                        //@ walk
    }
    row.push(jump);                                          //@ jump
  }
  let total = Infinity;
  for (let j = 0; j < n - 1; j++) {
    total = Math.min(total, row[j] + dist(sorted[j], sorted[n - 1]));              //@ close
  }
  return total;                                              //@ close
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static double dist(int[] p, int[] q) {
    double dx = p[0] - q[0], dy = p[1] - q[1];
    return Math.sqrt(dx * dx + dy * dy);
  }

  static double shortestTrip(int[][] holes) {
    int[][] sorted = holes.clone();
    Arrays.sort(sorted, (p, q) -> Integer.compare(p[0], q[0]));
    int n = sorted.length;
    if (n == 1) {
      return 0;                                              //@ alone
    }
    double[] row = new double[n];
    row[0] = dist(sorted[0], sorted[1]);                     //@ begin
    for (int i = 2; i < n; i++) {
      double step = dist(sorted[i - 1], sorted[i]);          //@ walk
      double jump = Double.MAX_VALUE;
      for (int j = 0; j < i - 1; j++) {
        jump = Math.min(jump, row[j] + dist(sorted[j], sorted[i]));                //@ jump
        row[j] += step;                                      //@ walk
      }
      row[i - 1] = jump;                                     //@ jump
    }
    double total = Double.MAX_VALUE;
    for (int j = 0; j < n - 1; j++) {
      total = Math.min(total, row[j] + dist(sorted[j], sorted[n - 1]));            //@ close
    }
    return total;                                            //@ close
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

double dist(const vector<int>& p, const vector<int>& q) {
  double dx = p[0] - q[0], dy = p[1] - q[1];
  return sqrt(dx * dx + dy * dy);
}

double shortestTrip(vector<vector<int>> holes) {
  sort(holes.begin(), holes.end());
  int n = holes.size();
  if (n == 1) {
    return 0;                                                //@ alone
  }
  vector<double> row = {dist(holes[0], holes[1])};           //@ begin
  for (int i = 2; i < n; i++) {
    double step = dist(holes[i - 1], holes[i]);              //@ walk
    double jump = 1e18;
    for (int j = 0; j < i - 1; j++) {
      jump = min(jump, row[j] + dist(holes[j], holes[i]));   //@ jump
      row[j] += step;                                        //@ walk
    }
    row.push_back(jump);                                     //@ jump
  }
  double total = 1e18;
  for (int j = 0; j < n - 1; j++) {
    total = min(total, row[j] + dist(holes[j], holes[n - 1]));                     //@ close
  }
  return total;                                              //@ close
}
`,
      },
    },
    {
      id: 'long-strokes',
      name: 'Choose only the long strokes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For hole j there are j − 1 places where its long stroke can begin. With 2,000 holes that is 2 million short sums.',
      idea: [
        'Look at two neighbours that are drilled on different ways, hole j − 1 on one and hole j on the other. Where did the stroke to j come from? From some hole i − 1, and then all holes from i to j − 1 were drilled by the other way, one after the other.',
        'So a trip is a chain of long strokes, and below each of them the other way goes through a group of neighbours step by step. Let `best[j]` be the shortest sum of two ways that end at the neighbours j − 1 and j.',
        'For `best[j]` try every i: `best[i]`, plus the steps from i to j − 1, plus the stroke from i − 1 to j. The steps come from one list of the way through all holes. At the end the two last holes are connected.',
      ],
      right: 'Just before the stroke from i − 1 to j the two ways ended at i − 1 and at i, and that is `best[i]`. Between i and j − 1 there was no choice left. So every pair of ways is counted with the i that belongs to it, and the smallest sum is found. At the end the last hole belongs to both ways. So it can be counted to the one that does not hold the hole before it, and the last two are on different ways, too.',
      use: 'To find the trip itself as well: remember i for each j, and the list of long strokes is the whole answer.',
      views: { plate: PLATE, best: { type: 'row', label: 'best: one way ends here, one a hole before' } },
      *steps({ holes }) {
        const p = sortedHoles(holes), n = p.length
        if (n === 1) { yield { at: 'alone', say: 'There is only one hole, so the drill does not move.', vars: {}, plate: plate(p, [0], [0]), best: { cells: ['·'] } }; return 0 }
        const walk = [0], best = [null, dist(p[0], p[1])], ways = [null, [[0], [0, 1]]], cells = () => range(0, n).map((k) => (best[k] === undefined || best[k] === null ? '·' : one(best[k])))
        for (let k = 1; k < n; k++) walk.push(walk[k - 1] + dist(p[k - 1], p[k]))
        yield { at: ['walk', 'begin'], say: `One way still ends at ${name(p[0])}, the other one has gone to ${name(p[1])}. That is ${one(best[1])}.`, vars: {}, plate: plate(p, [0, 1], [0], { ends: [0, 1] }), best: { cells: cells(), tone: { now: [1] } } }
        for (let j = 2; j < n; j++) {
          const sum = (i) => best[i] + walk[j - 1] - walk[i] + dist(p[i - 1], p[j])
          let i = 1
          for (let k = 2; k < j; k++) if (sum(k) < sum(i) - 1e-9) i = k
          const [A, B] = ways[i], steps = walk[j - 1] - walk[i]
          best.push(sum(i)); ways.push([[...B, ...range(i + 1, j)], [...A, j]])
          yield { at: 'choose', say: `The stroke to ${name(p[j])} begins best at ${name(p[i - 1])}: ${one(best[i])}${steps ? ` + ${one(steps)} for the steps` : ''} + ${one(dist(p[i - 1], p[j]))} = ${one(best[j])}.`, vars: { j, i }, plate: plate(p, [...A, j], [...B, ...range(i + 1, j)], { ends: [j - 1, j] }), best: { cells: cells(), tone: { now: [j], pair: [i] } } }
        }
        const total = best[n - 1] + dist(p[n - 2], p[n - 1]), [A, B] = ways[n - 1]
        yield { at: 'close', say: `Both ways have to end at ${name(p[n - 1])}, so add the stroke from ${name(p[n - 2])}: ${one(best[n - 1])} + ${one(dist(p[n - 2], p[n - 1]))} = ${one(total)}.`, vars: { total: one(total) }, plate: plate(p, B, [...A, n - 1], { ends: [0, n - 1] }), best: { cells: cells(), tone: { good: [n - 1] } } }
        return total
      },
      code: {
        python: `
from math import dist

def shortest_trip(holes):
    holes = sorted(holes)
    n = len(holes)
    if n == 1:
        return 0.0                                           #@ alone
    walk = [0.0]                                             #@ walk
    for k in range(1, n):
        walk.append(walk[-1] + dist(holes[k - 1], holes[k])) #@ walk
    best = [0.0, walk[1]]                                    #@ begin
    for j in range(2, n):
        new, steps = holes[j], walk[j - 1]
        best.append(min(best[i] + steps - walk[i] + dist(holes[i - 1], new)        #@ choose
                        for i in range(1, j)))               #@ choose
    return best[n - 1] + dist(holes[n - 2], holes[n - 1])    #@ close
`,
        js: `
function dist(p, q) {
  return Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
}

function shortestTrip(holes) {
  const sorted = [...holes].sort((p, q) => p[0] - q[0]), n = sorted.length;
  if (n === 1) {
    return 0;                                                //@ alone
  }
  const walk = [0];                                          //@ walk
  for (let k = 1; k < n; k++) {
    walk.push(walk[k - 1] + dist(sorted[k - 1], sorted[k])); //@ walk
  }
  const best = [0, walk[1]];                                 //@ begin
  for (let j = 2; j < n; j++) {
    let least = Infinity;
    for (let i = 1; i < j; i++) {
      const sum = best[i] + walk[j - 1] - walk[i] + dist(sorted[i - 1], sorted[j]);
      if (sum < least) least = sum;                          //@ choose
    }
    best.push(least);                                        //@ choose
  }
  return best[n - 1] + dist(sorted[n - 2], sorted[n - 1]);   //@ close
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static double dist(int[] p, int[] q) {
    double dx = p[0] - q[0], dy = p[1] - q[1];
    return Math.sqrt(dx * dx + dy * dy);
  }

  static double shortestTrip(int[][] holes) {
    int[][] sorted = holes.clone();
    Arrays.sort(sorted, (p, q) -> Integer.compare(p[0], q[0]));
    int n = sorted.length;
    if (n == 1) {
      return 0;                                              //@ alone
    }
    double[] walk = new double[n], best = new double[n];     //@ walk
    for (int k = 1; k < n; k++) {
      walk[k] = walk[k - 1] + dist(sorted[k - 1], sorted[k]);                      //@ walk
    }
    best[1] = walk[1];                                       //@ begin
    for (int j = 2; j < n; j++) {
      double least = Double.MAX_VALUE;
      for (int i = 1; i < j; i++) {
        double sum = best[i] + walk[j - 1] - walk[i] + dist(sorted[i - 1], sorted[j]);
        if (sum < least) least = sum;                        //@ choose
      }
      best[j] = least;                                       //@ choose
    }
    return best[n - 1] + dist(sorted[n - 2], sorted[n - 1]); //@ close
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

double dist(const vector<int>& p, const vector<int>& q) {
  double dx = p[0] - q[0], dy = p[1] - q[1];
  return sqrt(dx * dx + dy * dy);
}

double shortestTrip(vector<vector<int>> holes) {
  sort(holes.begin(), holes.end());
  int n = holes.size();
  if (n == 1) {
    return 0;                                                //@ alone
  }
  vector<double> walk(n), best(n);                           //@ walk
  for (int k = 1; k < n; k++) {
    walk[k] = walk[k - 1] + dist(holes[k - 1], holes[k]);    //@ walk
  }
  best[1] = walk[1];                                         //@ begin
  for (int j = 2; j < n; j++) {
    double least = 1e18;
    for (int i = 1; i < j; i++) {
      double sum = best[i] + walk[j - 1] - walk[i] + dist(holes[i - 1], holes[j]);
      if (sum < least) least = sum;                          //@ choose
    }
    best[j] = least;                                         //@ choose
  }
  return best[n - 1] + dist(holes[n - 2], holes[n - 1]);     //@ close
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives each hole to the nearer end',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), h = [...holes].sort((p, q) => p[0] - q[0]), last = h[h.length - 1];
  let a = h[0], b = h[0], sum = 0;
  for (const p of h.slice(1, -1)) {
    if (d(a, p) <= d(b, p)) { sum += d(a, p); a = p; } else { sum += d(b, p); b = p; }
  }
  return sum + d(a, last) + d(b, last);
}
`,
    },
    {
      name: 'Out through all holes, straight back',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), h = [...holes].sort((p, q) => p[0] - q[0]);
  return h.reduce((sum, p, i) => sum + d(p, h[(i + 1) % h.length]), 0);
}
`,
    },
    {
      name: 'Out above the line between the ends, back below',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), h = [...holes].sort((p, q) => p[0] - q[0]), first = h[0], last = h[h.length - 1];
  let a = first, b = first, sum = 0;
  for (const p of h.slice(1, -1)) {
    const side = (last[0] - first[0]) * (p[1] - first[1]) - (last[1] - first[1]) * (p[0] - first[0]);
    if (side >= 0) { sum += d(a, p); a = p; } else { sum += d(b, p); b = p; }
  }
  return sum + d(a, last) + d(b, last);
}
`,
    },
    {
      name: 'Takes the holes in the order of the list',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), n = holes.length;
  if (n === 1) return 0;
  let row = [d(holes[0], holes[1])];
  for (let i = 2; i < n; i++) {
    const jump = Math.min(...row.map((v, j) => v + d(holes[j], holes[i])));
    row = [...row.map((v) => v + d(holes[i - 1], holes[i])), jump];
  }
  return Math.min(...row.map((v, j) => v + d(holes[j], holes[n - 1])));
}
`,
    },
    {
      name: 'Forgets the last stroke of the second way',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), h = [...holes].sort((p, q) => p[0] - q[0]), n = h.length;
  if (n === 1) return 0;
  let row = [d(h[0], h[1])];
  for (let i = 2; i < n; i++) {
    const jump = Math.min(...row.map((v, j) => v + d(h[j], h[i])));
    row = [...row.map((v) => v + d(h[i - 1], h[i])), jump];
  }
  return Math.min(...row);
}
`,
    },
    {
      name: 'Rounds every stroke to a whole number',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.round(Math.hypot(p[0] - q[0], p[1] - q[1])), h = [...holes].sort((p, q) => p[0] - q[0]), n = h.length;
  if (n === 1) return 0;
  let row = [d(h[0], h[1])];
  for (let i = 2; i < n; i++) {
    const jump = Math.min(...row.map((v, j) => v + d(h[j], h[i])));
    row = [...row.map((v) => v + d(h[i - 1], h[i])), jump];
  }
  return Math.min(...row.map((v, j) => v + d(h[j], h[n - 1])));
}
`,
    },
    {
      name: 'Squares in 32 bits',
      js: `
function shortestTrip(holes) {
  const d = (p, q) => Math.sqrt(Math.abs((Math.imul(p[0] - q[0], p[0] - q[0]) + Math.imul(p[1] - q[1], p[1] - q[1])) | 0)), h = [...holes].sort((p, q) => p[0] - q[0]), n = h.length;
  if (n === 1) return 0;
  let row = [d(h[0], h[1])];
  for (let i = 2; i < n; i++) {
    const jump = Math.min(...row.map((v, j) => v + d(h[j], h[i])));
    row = [...row.map((v) => v + d(h[i - 1], h[i])), jump];
  }
  return Math.min(...row.map((v, j) => v + d(h[j], h[n - 1])));
}
`,
    },
  ],
  mistakes: [
    { title: 'The nearer end is not the better one', text: 'It looks clever to hand every new hole to the way that ends closer to it. But a small gain now can leave the other way with a very long stroke later. Both choices have to stay open until you know.', wrong: 'Gives each hole to the nearer end', shows: { holes: [[0, 0], [2, 0], [5, 6], [11, 5]] } },
    { title: 'Above and below the middle line', text: 'To split the holes by the line from the first to the last one gives a trip without crossings. It is often good and often not the best: if all holes lie on one side, one way gets all of them.', wrong: 'Out above the line between the ends, back below', shows: { holes: [[0, 1], [3, 9], [6, 2], [8, 8], [11, 1]] } },
    { title: 'One stroke is missing', text: 'When the last hole has been handed out, only one way is there. The other one still ends somewhere before and needs its stroke as well.', wrong: 'Forgets the last stroke of the second way', shows: { holes: [[1, 7], [6, -5]] } },
    { title: 'A table for both ends', text: 'A table with a row and a column for both ends has 4 million entries for 2,000 holes. That still works, but it is a waste: one of the two ends is always the newest hole, so a single row is enough.' },
  ],
  questions: [
    { q: 'Why is this so much quicker than the shortest round trip through towns?', a: 'There you may visit the towns in any order, and after some of them you have to remember which ones are done. Here the order is given by x. Everything left of the newest hole is done and everything right of it is not, so two numbers say it all.' },
    { q: 'Is the best trip of this kind also the shortest round trip of all?', a: 'Mostly not. A free trip may turn back to the left at any time to pick up a hole. For a long and narrow plate both are often the same. But if many holes are spread over a wide plate, going only once to the right and once to the left is far longer.' },
    { q: 'How do you get the trip and not only its length?', a: 'Write down for each j which i was chosen. Go back from the last hole with these notes: each one tells a long stroke and the group of neighbours that belongs to the other way.' },
    { q: 'What if two holes have the same x?', a: 'Then the task has to say whether the drill may move straight up and down. If it may, sort holes with the same x by y and go on as before. If not, both holes have to be on different ways, and a third one with this x makes the trip impossible.' },
  ],
  related: ['two-walkers-collect-in-one-grid', 'cheapest-way-from-terrace-to-terrace', 'two-cranes-work-off-a-list', 'draw-a-closed-line-through-all-points'],
}
