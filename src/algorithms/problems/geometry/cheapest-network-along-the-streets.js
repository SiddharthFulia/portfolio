const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const way = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])
// The four turns of the town, and what they look at in the town as it is
const TURNS = [([x, y]) => [x, y], ([x, y]) => [y, x], ([x, y]) => [-y, x], ([x, y]) => [x, -y]]
const LOOK = ['above, at most as far to the right as up', 'to the right, at most as far up as to the right', 'to the right, at most as far down as to the right', 'below, at most as far to the right as down']
// For each place the nearest one in the eighth between straight up and the slant up to the right, in the order in which they are asked
function nearest(points) {
  const sum = points.map((p) => p[0] + p[1]), slant = [...new Set(points.map((p) => p[0] - p[1]))].sort((a, b) => a - b), rank = new Map(slant.map((v, k) => [v, k + 1])), low = Array(slant.length + 1).fill(-1), out = []
  for (const i of points.map((_, i) => i).sort((i, j) => points[j][0] - points[i][0] || points[j][1] - points[i][1] || j - i)) {
    const k = rank.get(points[i][0] - points[i][1])
    let best = -1
    for (let q = k; q > 0; q &= q - 1) if (low[q] >= 0 && (best < 0 || sum[low[q]] < sum[best])) best = low[q]
    out.push([i, best])
    for (let q = k; q < low.length; q += q & -q) if (low[q] < 0 || sum[i] < sum[low[q]]) low[q] = i
  }
  return out
}
const pairsOf = (arches) => TURNS.flatMap((turn) => nearest(arches.map(turn)).filter(([, j]) => j >= 0).map(([i, j]) => [way(arches[i], arches[j]), i, j]))
const byLength = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
function groups(n) { const boss = range(0, n), find = (a) => { while (boss[a] !== a) a = boss[a]; return a }; return { find, join(a, b) { a = find(a); b = find(b); if (a !== b) boss[a] = b; return a !== b } } }
function lengthOf(arches) { const g = groups(arches.length); return pairsOf(arches).sort(byLength).reduce((s, [d, a, b]) => s + (g.join(a, b) ? d : 0), 0) }
// Each pair of places only once in a picture
function town(arches, { lines = [], tone = {}, wedge } = {}) {
  const n = arches.length, seen = new Set(), once = lines.filter(([a, b]) => { const key = a < b ? `${a},${b}` : `${b},${a}`; return !seen.has(key) && seen.add(key) })
  return { points: wedge ? [...arches, ...wedge.slice(1)] : arches, lines: once, tone: { ...tone, ...(wedge ? { gone: range(n, n + wedge.length - 1) } : {}) }, ...(wedge ? { shape: { of: [wedge[0], ...range(n, n + wedge.length - 1)], tone: 'pair' } } : {}) }
}
const TOWN = { type: 'plane', label: 'arches in the town' }
const CHAINS = { type: 'row', label: 'lengths, shortest first' }

export default {
  rank: 30019,
  title: 'Cheapest network along the streets',
  known: ['minimum spanning tree'],
  also: ['Manhattan minimum spanning tree', 'rectilinear spanning tree', 'connect all points with Manhattan distance', 'nearest neighbour in each octant'],
  level: 'hard',
  sections: ['shortest-paths', 'range-queries'],
  parts: { geometry: 'turning-and-sweeping', 'shortest-paths': 'minimum-spanning-tree', 'range-queries': 'sum-minimum-gcd' },
  tags: ['geometry', 'spanning tree', 'union-find', 'fenwick tree', 'sweep line'],
  topics: ['mst', 'fenwick-trees'],
  about: 'Connect up to 40,000 places so that the total way along the streets is as short as possible.',

  task: [
    'For a festival, arches full of lamps stand in a town at the places `arches`, each one `[x, y]`. All streets run either from left to right or up and down, so the way from one arch to another is the distance sideways plus the distance up or down.',
    'Chains of lights are hung along the streets, always from one arch to another one. In the end all arches have to be connected, directly or over other arches.',
    'Return the smallest total length of all chains. Several arches can stand at the same place, and between these no chain is needed: its length is 0.',
  ],
  call: {
    name: 'shortestLights',
    takes: { arches: { type: 'int[][]', label: 'Places of the arches', min: -10000000, max: 10000000, least: 1, upTo: 40000, wide: 2, most: 7 } },
    gives: 'long',
    valid({ arches }) { if (arches.some((p) => p.length !== 2)) return 'Every arch needs exactly two numbers, x and y.' },
  },
  examples: [
    { in: { arches: [[12, 5], [9, 1], [0, 5], [9, 6], [0, 8], [3, 4]] }, out: 24, why: 'The chains have the lengths 3, 4, 4, 5 and 8. The one of 8 joins the three arches on the left with those on the right.' },
    { in: { arches: [[2, -3], [2, 4], [2, -3]] }, out: 7, why: 'Two arches stand at the same place. One chain of 7 straight up the street is enough.' },
  ],
  limits: [
    { is: '1 to 40,000 arches', so: 'There are 800 million pairs. Just to keep them all would need several gigabytes of memory.' },
    { is: 'x and y from -10,000,000 to 10,000,000', so: 'One way is at most 40 million long, but the sum goes beyond 2 billion. It needs 64 bits.' },
  ],
  hints: [
    'If you had a short list of chains that come into question, you could take them from short to long and leave out each one that joins nothing new. Which chains can never be needed?',
    'Stand at an arch and look into a narrow part of the town, say between straight up and the slant up to the right. Two arches are there. How far are they from each other, compared with the longer of their ways to you?',
    'One look up in that eighth of the circle means: x at least as large, and y − x at least as large. Go through the arches by x, and keep in a tree over y − x which one has the smallest x + y.',
  ],
  asks: {
    views: { town: TOWN },
    *steps({ arches }) {
      yield { say: 'Six arches. Streets run only sideways and up and down.', town: town(arches) }
      yield { say: 'From (0, 5) to (3, 4) it is 3 to the right and 1 down, so this chain is 4 long.', town: town(arches, { lines: [[2, 5, 'now']], tone: { now: [2, 5] } }) }
      const g = groups(arches.length), kept = pairsOf(arches).sort(byLength).filter(([, a, b]) => g.join(a, b))
      yield { say: 'If every arch is only joined with its nearest one, two groups are left. Not everything is connected.', town: town(arches, { lines: kept.slice(0, 4).map(([, a, b]) => [a, b, 'pair']), tone: { good: [0, 1, 3], pair: [2, 4, 5] } }) }
      yield { say: 'One more chain of 8 joins them. Together that is 24, and there is no shorter way.', town: town(arches, { lines: kept.map(([, a, b]) => [a, b, 'good']), tone: { good: range(0, arches.length) } }) }
    },
  },
  hidden: [
    { name: 'A single arch', in: { arches: [[-7, 4]] }, breaks: 'Counting on at least one chain. A single arch is connected already, and the answer is 0.' },
    { name: 'Two pairs with a street between', in: { arches: [[5, 5], [12, 6], [12, 5], [5, 6]] }, breaks: 'Joining each arch only with its nearest one. That leaves two pairs, and nobody connects them.', catches: ['Joins each arch only with its nearest one'] },
    { name: 'Branches in three directions', in: { arches: [[6, 9], [6, 7], [6, 2], [1, 7], [12, 7]] }, breaks: 'One long walk from arch to arch. Here all chains begin in the middle, and a walk has to come back each time.', catches: ['Goes on to the nearest arch each time'] },
    { name: 'Nearer by air, farther on foot', in: { arches: [[30, 0], [10, 20], [30, 30], [-40, -10]] }, breaks: 'Measuring in a straight line to choose a chain. From (30, 0) to (10, 20) that is shorter than to (30, 30), but along the streets it is longer.', catches: ['Chooses by the straight distance'] },
    { name: 'All on one street', in: { arches: [[3, 8], [3, -2], [3, 15], [3, 8], [3, 1]] }, breaks: 'Arches with the same x. They have to be seen from below or from above, and two of them stand at the same place.' },
    { name: 'Exactly on the slants', in: { arches: [[0, 0], [3, 3], [-3, 3], [-3, -3], [3, -3], [8, 8], [-8, 8]] }, breaks: 'The border between two eighths. An arch that lies exactly on a slant must belong to at least one of them.', catches: ['Turns the town only once'] },
    { name: 'Neighbours in order, not in town', in: { arches: [[3, 15], [10, 0], [6, 17], [6, 19], [9, 9], [1, 2]] }, breaks: 'Comparing only arches that follow each other when sorted by x or by y. An arch far away can stand between two that are close.', catches: ['Looks only at neighbours in x and in y'] },
    { name: 'Two in the same eighth', in: { arches: [[0, 0], [3, 20], [4, 6], [-9, 12], [5, 30]] }, breaks: 'Keeping in the tree whoever came last. The nearest arch in an eighth is the one with the smallest x + y.', catches: ['Keeps the last arch in the tree, not the nearest'] },
    { name: 'Sixty arches', size: 60, make: 'random', breaks: 'Every list of chains that is too short. With sixty arches a missing one is almost always needed somewhere.', catches: ['Looks only at neighbours in x and in y', 'Chooses by the straight distance', 'Keeps the last arch in the tree, not the nearest'] },
    { name: 'Largest size, by chance', size: 40000, make: 'random', breaks: 'Keeping all 800 million pairs, or going through all arches for each one. And the total is more than 3 billion.', catches: ['all-pairs-by-length', 'grow-from-one-arch: python', 'Keeps the total in 32 bits'], near: ['grow-from-one-arch: js, java, cpp'] },
    { name: 'Largest size, an arch at every crossing', size: 40000, make: (r, n) => { const k = Math.max(2, Math.floor(Math.sqrt(n))), step = Math.floor(20000000 / k); return { arches: r.shuffle([...range(0, k * k).map((i) => [(i % k) * step - 10000000, Math.floor(i / k) * step - 10000000]), ...range(k * k, n).map(() => [-10000000, -10000000])]) } }, breaks: 'Equal lengths and equal slants everywhere. Each arch has four neighbours that are equally far away.', catches: ['all-pairs-by-length', 'grow-from-one-arch: python', 'Keeps the total in 32 bits'], near: ['grow-from-one-arch: js, java, cpp'] },
    { name: 'Largest size, every second row shifted', size: 40000, make: (r, n) => { const k = Math.max(2, Math.floor(Math.sqrt(n))), step = 2 * Math.floor(9900000 / k); return { arches: r.shuffle(range(0, n).map((i) => { const row = Math.floor(i / k) % k; return [(i % k) * step - 9900000 + (row % 2) * (step / 2), 10000000 - row * step] })) } }, breaks: 'Looking into half of the eighths. From row to row the nearest arches stand on a slant, half of them on the left.', catches: ['all-pairs-by-length', 'grow-from-one-arch: python', 'Keeps the total in 32 bits'], near: ['grow-from-one-arch: js, java, cpp'] },
    { name: 'Largest size, only 300 places', size: 40000, make: (r, n) => { const spots = range(0, 300).map(() => [r.int(-10000000, 10000000), r.int(-10000000, 10000000)]); return { arches: r.list(n, () => [...r.pick(spots)]) } }, breaks: 'Arches at the same place. Each of them has to find another one there, with a length of 0, or the chain to the next place is counted twice.', catches: ['all-pairs-by-length', 'grow-from-one-arch: python'], near: ['grow-from-one-arch: js, java, cpp'] },
  ],
  random(r, n) {
    if (n) return { arches: r.list(n, () => [r.int(-10000000, 10000000), r.int(-10000000, 10000000)]) }
    const k = r.int(1, 7), high = r.pick([3, 9, 12])
    return { arches: r.list(k, () => [r.int(0, high), r.int(0, high)]) }
  },
  worst: (n) => ({ arches: range(0, n).map((i) => [(i * 7919) % 20011 * 900 - 9000000, (i * 104729) % 19997 * 900 - 9000000]) }),

  approaches: [
    {
      id: 'all-pairs-by-length',
      name: 'All pairs, from short to long',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'n arches have n² / 2 pairs, and all of them are kept and sorted. For 40,000 arches these are 800 million, which needs more memory than there is.',
      idea: [
        'Write down the way between every two arches and sort these pairs by length.',
        'Then go through them from short to long. If both arches are not connected yet, hang up the chain. If they are, leave it out.',
        'Who is connected with whom is kept in groups: every arch points to another one of its group, and the last one in this row is the boss. Two arches are connected if they have the same boss.',
      ],
      right: 'Look at the moment when a chain joins two groups. Every network needs some chain out of the first group, and all shorter pairs have already been looked at and led to nothing new. So no shorter chain leaves this group, and you can swap any longer one in the best network for this one.',
      use: 'For up to a few thousand places, or when the list of possible connections is given.',
      views: { town: TOWN, chains: CHAINS },
      *steps({ arches }) {
        const n = arches.length, pairs = range(0, n).flatMap((i) => range(0, i).map((j) => [way(arches[i], arches[j]), i, j])).sort(byLength), g = groups(n), hung = [], cells = pairs.map((p) => p[0])
        let length = 0
        const tone = (at, look) => ({ good: range(0, at).filter((t) => hung.includes(t)), gone: range(0, at).filter((t) => !hung.includes(t)), ...(look ? { [look]: [at] } : {}) })
        yield { at: 'pairs', say: n > 1 ? `${n} arches have ${pairs.length} ${pairs.length === 1 ? 'pair' : 'pairs'}. Sort them by the length of the way.` : 'A single arch has no pair.', vars: {}, town: town(arches), chains: { cells } }
        for (const [t, [d, a, b]] of pairs.entries()) {
          if (hung.length === n - 1) break
          const joins = g.join(a, b)
          yield { at: joins ? ['look', 'hang'] : 'look', say: joins ? `${name(arches[a])} to ${name(arches[b])} is ${d} long and joins two groups. Hang it up, together ${length + d}.` : `${name(arches[a])} to ${name(arches[b])}, length ${d}: both are connected already. Leave it out.`, vars: { length: length + (joins ? d : 0) }, town: town(arches, { lines: [[a, b, joins ? 'now' : 'bad'], ...hung.map((h) => [pairs[h][1], pairs[h][2], 'good'])], tone: { [joins ? 'now' : 'bad']: [a, b] } }), chains: { cells, at: { pair: t }, tone: tone(t, joins ? 'now' : 'bad') } }
          if (joins) { hung.push(t); length += d }
        }
        yield { at: 'done', say: `All arches are connected. The total length is ${length}.`, vars: { length }, town: town(arches, { lines: hung.map((h) => [pairs[h][1], pairs[h][2], 'good']), tone: { good: range(0, n) } }), chains: { cells, tone: { good: hung } } }
        return length
      },
      code: {
        python: `
def find(boss, a):                       # who leads the group of a
    while boss[a] != a:
        boss[a] = boss[boss[a]]
        a = boss[a]
    return a

def shortest_lights(arches):
    pairs = []
    for i, (x, y) in enumerate(arches):
        for j, (u, v) in enumerate(arches[:i]):
            pairs.append((abs(x - u) + abs(y - v), i, j))    #@ pairs
    pairs.sort()                                             #@ pairs
    boss, length = list(range(len(arches))), 0
    for d, i, j in pairs:
        a, b = find(boss, i), find(boss, j)                  #@ look
        if a != b:                                           #@ look
            boss[a] = b                                      #@ hang
            length += d                                      #@ hang
    return length                                            #@ done
`,
        js: `
function find(boss, a) {                 // who leads the group of a
  while (boss[a] !== a) {
    boss[a] = boss[boss[a]];
    a = boss[a];
  }
  return a;
}

function shortestLights(arches) {
  const pairs = [];
  arches.forEach(([x, y], i) => {
    for (let j = 0; j < i; j++) {
      pairs.push([Math.abs(x - arches[j][0]) + Math.abs(y - arches[j][1]), i, j]); //@ pairs
    }
  });
  pairs.sort((p, q) => p[0] - q[0]);                         //@ pairs
  const boss = arches.map((_, i) => i);
  let length = 0;
  for (const [d, i, j] of pairs) {
    const a = find(boss, i), b = find(boss, j);              //@ look
    if (a !== b) {                                           //@ look
      boss[a] = b;                                           //@ hang
      length += d;                                           //@ hang
    }
  }
  return length;                                             //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int find(int[] boss, int a) {   // who leads the group of a
    while (boss[a] != a) {
      boss[a] = boss[boss[a]];
      a = boss[a];
    }
    return a;
  }

  static long shortestLights(int[][] arches) {
    List<int[]> pairs = new ArrayList<>();
    int[] boss = new int[arches.length];
    for (int i = 0; i < arches.length; i++) {
      boss[i] = i;
      for (int j = 0; j < i; j++) {
        int dx = arches[i][0] - arches[j][0], dy = arches[i][1] - arches[j][1];
        pairs.add(new int[] {Math.abs(dx) + Math.abs(dy), i, j});                  //@ pairs
      }
    }
    pairs.sort((p, q) -> Integer.compare(p[0], q[0]));       //@ pairs
    long length = 0;
    for (int[] p : pairs) {
      int a = find(boss, p[1]), b = find(boss, p[2]);        //@ look
      if (a != b) {                                          //@ look
        boss[a] = b;                                         //@ hang
        length += p[0];                                      //@ hang
      }
    }
    return length;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <cstdlib>
#include <vector>
using namespace std;

int find(vector<int>& boss, int a) {     // who leads the group of a
  while (boss[a] != a) {
    boss[a] = boss[boss[a]];
    a = boss[a];
  }
  return a;
}

long long shortestLights(const vector<vector<int>>& arches) {
  vector<array<int, 3>> pairs;
  vector<int> boss;
  for (int i = 0; i < (int)arches.size(); i++) {
    boss.push_back(i);
    for (int j = 0; j < i; j++) {
      int dx = arches[i][0] - arches[j][0], dy = arches[i][1] - arches[j][1];
      pairs.push_back({abs(dx) + abs(dy), i, j});            //@ pairs
    }
  }
  sort(pairs.begin(), pairs.end());                          //@ pairs
  long long length = 0;
  for (const auto& p : pairs) {
    int a = find(boss, p[1]), b = find(boss, p[2]);          //@ look
    if (a != b) {                                            //@ look
      boss[a] = b;                                           //@ hang
      length += p[0];                                        //@ hang
    }
  }
  return length;                                             //@ done
}
`,
      },
    },
    {
      id: 'grow-from-one-arch',
      name: 'Grow from one arch',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n times the nearest arch is chosen and all others are updated. That is 2 · n² steps, 3.2 billion for 40,000 arches, but hardly any memory.',
      idea: [
        'Begin with one arch that is lit. Again and again choose the unlit arch that is nearest to a lit one, and hang up the chain between them.',
        'For each unlit arch remember only how far it is from the nearest lit one. When an arch is lit, every other one has to compare this number with its way to the new arch, and nothing else.',
      ],
      right: 'The lit arches are one group. Every network has to leave it somewhere, and the chain you take is the shortest that does. So you can swap it for the chain with which the best network leaves the group, and nothing gets longer.',
      use: 'For up to about ten thousand places, with any kind of distance. It needs no list of connections.',
      views: { town: TOWN, near: { type: 'row', label: 'way to the nearest lit arch' } },
      *steps({ arches }) {
        const n = arches.length, near = Array(n).fill('∞'), from = Array(n).fill(-1), lit = [], lines = []
        let length = 0
        near[0] = 0
        for (let t = 0; t < n; t++) {
          const at = range(0, n).filter((i) => !lit.includes(i)).reduce((a, b) => (near[a] === '∞' || (near[b] !== '∞' && near[b] < near[a]) ? b : a)), d = near[at]
          length += d; lit.push(at); if (from[at] >= 0) lines.push([from[at], at, 'good'])
          const closer = range(0, n).filter((i) => !lit.includes(i) && (near[i] === '∞' || way(arches[i], arches[at]) < near[i]))
          for (const i of closer) { near[i] = way(arches[i], arches[at]); from[i] = at }
          yield { at: ['choose', 'light', 'closer'], say: `${t ? `${name(arches[at])} is nearest to a lit arch, ${d} away. The total is now ${length}.` : `Begin at ${name(arches[at])}.`}${lit.length === n ? '' : !t ? ' Now the way from it to all others is known.' : closer.length ? ` ${closer.length} of the others ${closer.length === 1 ? 'is' : 'are'} closer to it than before.` : ' None of the others gets closer.'}`, vars: { length }, town: town(arches, { lines: lines.map(([a, b], k) => [a, b, k === lines.length - 1 ? 'now' : 'good']), tone: { now: [at], good: lit.slice(0, -1), pair: closer } }), near: { cells: near.map((v, i) => (lit.includes(i) ? '·' : v)), tone: { good: lit, pair: closer } } }
        }
        yield { at: 'done', say: `Every arch is lit. The total length is ${length}.`, vars: { length }, town: town(arches, { lines, tone: { good: lit } }), near: { cells: near.map(() => '·'), tone: { good: lit } } }
        return length
      },
      code: {
        python: `
def shortest_lights(arches):
    n, length = len(arches), 0
    near = [float("inf")] * n            # the way from each arch to the nearest lit one
    near[0] = 0
    lit = [False] * n
    for _ in range(n):
        at = -1
        for i in range(n):
            if not lit[i] and (at < 0 or near[i] < near[at]):                      #@ choose
                at = i                                       #@ choose
        lit[at] = True                                       #@ light
        length += near[at]                                   #@ light
        x, y = arches[at]
        for i, (u, v) in enumerate(arches):
            near[i] = min(near[i], abs(u - x) + abs(v - y))  #@ closer
    return length                                            #@ done
`,
        js: `
function shortestLights(arches) {
  const n = arches.length;
  const near = Array(n).fill(Infinity);  // the way from each arch to the nearest lit one
  const lit = Array(n).fill(false);
  let length = 0;
  near[0] = 0;
  for (let t = 0; t < n; t++) {
    let at = -1;
    for (let i = 0; i < n; i++) {
      if (!lit[i] && (at < 0 || near[i] < near[at])) at = i; //@ choose
    }
    lit[at] = true;                                          //@ light
    length += near[at];                                      //@ light
    const [x, y] = arches[at];
    for (let i = 0; i < n; i++) {
      const d = Math.abs(arches[i][0] - x) + Math.abs(arches[i][1] - y);           //@ closer
      if (d < near[i]) near[i] = d;                          //@ closer
    }
  }
  return length;                                             //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long shortestLights(int[][] arches) {
    int n = arches.length;
    int[] near = new int[n];             // the way from each arch to the nearest lit one
    boolean[] lit = new boolean[n];
    long length = 0;
    Arrays.fill(near, Integer.MAX_VALUE);
    near[0] = 0;
    for (int t = 0; t < n; t++) {
      int at = -1;
      for (int i = 0; i < n; i++) {
        if (!lit[i] && (at < 0 || near[i] < near[at])) at = i;                     //@ choose
      }
      lit[at] = true;                                        //@ light
      length += near[at];                                    //@ light
      int x = arches[at][0], y = arches[at][1];
      for (int i = 0; i < n; i++) {
        int d = Math.abs(arches[i][0] - x) + Math.abs(arches[i][1] - y);           //@ closer
        near[i] = Math.min(near[i], d);                      //@ closer
      }
    }
    return length;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

long long shortestLights(const vector<vector<int>>& arches) {
  int n = arches.size();
  vector<int> near(n, INT_MAX);          // the way from each arch to the nearest lit one
  vector<char> lit(n);
  long long length = 0;
  near[0] = 0;
  for (int t = 0; t < n; t++) {
    int at = -1;
    for (int i = 0; i < n; i++) {
      if (!lit[i] && (at < 0 || near[i] < near[at])) at = i; //@ choose
    }
    lit[at] = 1;                                             //@ light
    length += near[at];                                      //@ light
    int x = arches[at][0], y = arches[at][1];
    for (int i = 0; i < n; i++) {
      int d = abs(arches[i][0] - x) + abs(arches[i][1] - y); //@ closer
      near[i] = min(near[i], d);                             //@ closer
    }
  }
  return length;                                             //@ done
}
`,
      },
    },
    {
      id: 'nearest-in-each-eighth',
      name: 'Only the nearest arch in each eighth',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Four times the arches are sorted, and each one asks a tree and enters itself there, about 16 steps each. That leaves at most 4 · n chains to sort, 160,000 in place of 800 million.',
      idea: [
        'Around an arch cut the town into eight equal parts, like a cake. In each part only the nearest arch matters. If there is a second one farther away, it is never farther from the first one than from you. So the chain to it can be left out.',
        'A chain seen from one end lies in one eighth, seen from the other end in the opposite one. So four eighths are enough, and by turning the town it is always the same one: between straight up and the slant up to the right.',
        'An arch lies in this eighth if its x and its y − x are at least as large as yours. Go through the arches from right to left. Then all with a larger x are known, and a Fenwick tree over x − y tells which of them has the smallest x + y. That is the nearest.',
        'Collect these pairs, sort them by length, and join groups as with all pairs.',
      ],
      right: 'Let q be the nearest arch in an eighth and r another one there. For two places in the same eighth the way between q and r is never longer than the one from you to r. So in the ring you, q, r the chain to r is a longest one, and a network can always do without the longest chain of a ring. Hence the chains that are left contain a best network.',
      use: 'For tens of thousands of places with this kind of distance, for example wires on a chip. For straight distances another structure gives the short list of neighbours.',
      views: { town: TOWN, chains: CHAINS },
      *steps({ arches }) {
        const n = arches.length, found = [], top = Math.max(...arches.map((p) => p[1])) + 1, right = Math.max(...arches.map((p) => p[0])) + 1
        for (const [t, turn] of TURNS.entries()) {
          const got = nearest(arches.map(turn)), old = found.map(([, a, b]) => [a, b, 'kept'])
          for (const [i, j] of t ? [] : got) {
            const [x, y] = arches[i], h = top - y, wedge = x + h > right ? [i, [x, top], [right, top], [right, y + right - x]] : [i, [x, top], [x + h, top]]
            yield { at: ['ask', ...(j >= 0 ? ['pair'] : []), 'enter'], say: `${name(arches[i])} looks ${LOOK[0]}. ${j < 0 ? 'No arch is there.' : `The nearest one there is ${name(arches[j])}, ${way(arches[i], arches[j])} away.`}`, vars: {}, town: town(arches, { lines: [...(j >= 0 ? [[i, j, 'now']] : []), ...found.map(([, a, b]) => [a, b, 'kept'])], tone: { now: [i], ...(j >= 0 ? { good: [j] } : {}) }, wedge }), chains: { cells: [] } }
            if (j >= 0) found.push([way(arches[i], arches[j]), i, j])
          }
          if (!t) continue
          const fresh = got.filter(([, j]) => j >= 0)
          for (const [i, j] of fresh) found.push([way(arches[i], arches[j]), i, j])
          yield { at: 'turn', say: `Turn the town and do the same again. Now each arch looks ${LOOK[t]}. ${fresh.length ? `That gives ${fresh.length} more ${fresh.length === 1 ? 'pair' : 'pairs'}.` : 'No arch finds another one.'}`, vars: {}, town: town(arches, { lines: [...fresh.map(([i, j]) => [i, j, 'now']), ...old] }), chains: { cells: [] } }
        }
        found.sort(byLength)
        const g = groups(n), cells = found.map((p) => p[0]), hung = []
        let length = 0
        yield { at: 'sort', say: n > 1 ? `The list has ${found.length} ${found.length === 1 ? 'chain' : 'chains'}, sorted by length. It can never have more than four for each arch, so here ${4 * n}.` : 'A single arch has no pair.', vars: {}, town: town(arches, { lines: found.map(([, a, b]) => [a, b, 'kept']) }), chains: { cells } }
        for (const [t, [d, a, b]] of found.entries()) {
          if (hung.length === n - 1) break
          const joins = g.join(a, b), tone = { good: [...hung], gone: range(0, t).filter((k) => !hung.includes(k)), [joins ? 'now' : 'bad']: [t] }
          yield { at: joins ? ['look', 'hang'] : 'look', say: joins ? `${name(arches[a])} to ${name(arches[b])}, length ${d}, joins two groups. Together ${length + d}.` : `${name(arches[a])} to ${name(arches[b])}, length ${d}: already connected, leave it out.`, vars: { length: length + (joins ? d : 0) }, town: town(arches, { lines: [[a, b, joins ? 'now' : 'bad'], ...hung.map((h) => [found[h][1], found[h][2], 'good'])], tone: { [joins ? 'now' : 'bad']: [a, b] } }), chains: { cells, at: { pair: t }, tone } }
          if (joins) { hung.push(t); length += d }
        }
        yield { at: 'done', say: `All arches are connected. The total length is ${length}.`, vars: { length }, town: town(arches, { lines: hung.map((h) => [found[h][1], found[h][2], 'good']), tone: { good: range(0, n) } }), chains: { cells, tone: { good: hung } } }
        return length
      },
      code: {
        python: `
def look_up(points, pairs):              # the nearest one in the eighth right of straight up
    n = len(points)
    total = [x + y for x, y in points] + [float("inf")]
    slant = sorted({x - y for x, y in points})
    rank = {value: k + 1 for k, value in enumerate(slant)}
    low = [n] * (len(slant) + 1)         # the tree: who has the smallest total
    for i in sorted(range(n), key=points.__getitem__, reverse=True):
        k = q = rank[points[i][0] - points[i][1]]
        best = n
        while q > 0:
            if total[low[q]] < total[best]:                  #@ ask
                best = low[q]                                #@ ask
            q &= q - 1
        if best < n:
            pairs.append((total[best] - total[i], i, best))  #@ pair
        while k < len(low):
            if total[i] < total[low[k]]:                     #@ enter
                low[k] = i                                   #@ enter
            k += k & -k

def find(boss, a):                       # who leads the group of a
    while boss[a] != a:
        boss[a] = boss[boss[a]]
        a = boss[a]
    return a

def shortest_lights(arches):
    pairs, length = [], 0
    look_up([(x, y) for x, y in arches], pairs)
    look_up([(y, x) for x, y in arches], pairs)              #@ turn
    look_up([(-y, x) for x, y in arches], pairs)             #@ turn
    look_up([(x, -y) for x, y in arches], pairs)             #@ turn
    pairs.sort()                                             #@ sort
    boss = list(range(len(arches)))
    for d, i, j in pairs:
        a, b = find(boss, i), find(boss, j)                  #@ look
        if a != b:                                           #@ look
            boss[a] = b                                      #@ hang
            length += d                                      #@ hang
    return length                                            #@ done
`,
        js: `
function lookUp(points, pairs) {         // the nearest one in the eighth right of straight up
  const n = points.length, total = points.map(([x, y]) => x + y);
  const slant = [...new Set(points.map(([x, y]) => x - y))].sort((a, b) => a - b);
  const rank = new Map(slant.map((value, k) => [value, k + 1]));
  const low = Array(slant.length + 1).fill(n);               // the tree: the smallest total
  const order = points.map((_, i) => i);
  total.push(Infinity);
  order.sort((i, j) => points[j][0] - points[i][0] || points[j][1] - points[i][1]);
  for (const i of order) {
    const k = rank.get(points[i][0] - points[i][1]);
    let best = n;
    for (let q = k; q > 0; q &= q - 1) {
      if (total[low[q]] < total[best]) best = low[q];        //@ ask
    }
    if (best < n) pairs.push([total[best] - total[i], i, best]);                   //@ pair
    for (let q = k; q < low.length; q += q & -q) {
      if (total[i] < total[low[q]]) low[q] = i;              //@ enter
    }
  }
}

function find(boss, a) {                 // who leads the group of a
  while (boss[a] !== a) {
    boss[a] = boss[boss[a]];
    a = boss[a];
  }
  return a;
}

function shortestLights(arches) {
  const pairs = [], boss = arches.map((_, i) => i);
  lookUp(arches, pairs);
  lookUp(arches.map(([x, y]) => [y, x]), pairs);             //@ turn
  lookUp(arches.map(([x, y]) => [-y, x]), pairs);            //@ turn
  lookUp(arches.map(([x, y]) => [x, -y]), pairs);            //@ turn
  pairs.sort((p, q) => p[0] - q[0]);                         //@ sort
  let length = 0;
  for (const [d, i, j] of pairs) {
    const a = find(boss, i), b = find(boss, j);              //@ look
    if (a !== b) {                                           //@ look
      boss[a] = b;                                           //@ hang
      length += d;                                           //@ hang
    }
  }
  return length;                                             //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  // For each point the nearest one in the eighth right of straight up
  static void lookUp(int[][] arches, int turn, List<int[]> pairs) {
    int n = arches.length;
    int[][] order = new int[n][];        // x, y, number, after the turn
    int[] slant = new int[n], total = new int[n + 1], low = new int[n + 1];
    for (int i = 0; i < n; i++) {
      int x = arches[i][0], y = arches[i][1];
      int u = turn == 1 ? y : turn == 2 ? -y : x, v = turn == 0 ? y : turn == 3 ? -y : x;
      order[i] = new int[] {u, v, i};
      slant[i] = u - v;
      total[i] = u + v;
    }
    Arrays.sort(slant);
    Arrays.sort(order, (a, b) -> a[0] != b[0] ? b[0] - a[0] : b[1] - a[1]);
    Arrays.fill(low, n);                 // the tree: who has the smallest total
    total[n] = Integer.MAX_VALUE;
    for (int[] p : order) {
      int i = p[2], best = n, k = Arrays.binarySearch(slant, p[0] - p[1]);
      while (k > 0 && slant[k - 1] == slant[k]) k--;
      for (int q = k + 1; q > 0; q &= q - 1) {
        if (total[low[q]] < total[best]) best = low[q];      //@ ask
      }
      if (best < n) pairs.add(new int[] {total[best] - total[i], i, best});        //@ pair
      for (int q = k + 1; q <= n; q += q & -q) {
        if (total[i] < total[low[q]]) low[q] = i;            //@ enter
      }
    }
  }

  static int find(int[] boss, int a) {   // who leads the group of a
    while (boss[a] != a) {
      boss[a] = boss[boss[a]];
      a = boss[a];
    }
    return a;
  }

  static long shortestLights(int[][] arches) {
    List<int[]> pairs = new ArrayList<>();
    lookUp(arches, 0, pairs);
    for (int turn = 1; turn < 4; turn++) lookUp(arches, turn, pairs);              //@ turn
    pairs.sort((p, q) -> Integer.compare(p[0], q[0]));       //@ sort
    int[] boss = new int[arches.length];
    for (int i = 0; i < boss.length; i++) boss[i] = i;
    long length = 0;
    for (int[] p : pairs) {
      int a = find(boss, p[1]), b = find(boss, p[2]);        //@ look
      if (a != b) {                                          //@ look
        boss[a] = b;                                         //@ hang
        length += p[0];                                      //@ hang
      }
    }
    return length;                                           //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <climits>
#include <vector>
using namespace std;

// For each point the nearest one in the eighth right of straight up. p holds x, y, number
void lookUp(vector<array<int, 3>> p, vector<array<int, 3>>& pairs) {
  int n = p.size();
  vector<int> slant, total(n + 1, INT_MAX), low(n + 1, n);   // low: the smallest total
  for (auto [x, y, i] : p) {
    slant.push_back(x - y);
    total[i] = x + y;
  }
  sort(slant.begin(), slant.end());
  sort(p.rbegin(), p.rend());            // from right to left, in a column from above
  for (auto [x, y, i] : p) {
    int k = lower_bound(slant.begin(), slant.end(), x - y) - slant.begin() + 1, best = n;
    for (int q = k; q > 0; q &= q - 1) {
      if (total[low[q]] < total[best]) best = low[q];        //@ ask
    }
    if (best < n) pairs.push_back({total[best] - total[i], i, best});              //@ pair
    for (int q = k; q <= n; q += q & -q) {
      if (total[i] < total[low[q]]) low[q] = i;              //@ enter
    }
  }
}

int find(vector<int>& boss, int a) {     // who leads the group of a
  while (boss[a] != a) {
    boss[a] = boss[boss[a]];
    a = boss[a];
  }
  return a;
}

long long shortestLights(const vector<vector<int>>& arches) {
  vector<array<int, 3>> turned[4], pairs;
  vector<int> boss;
  for (const auto& p : arches) {
    int x = p[0], y = p[1], i = boss.size();
    turned[0].push_back({x, y, i});
    turned[1].push_back({y, x, i});
    turned[2].push_back({-y, x, i});
    turned[3].push_back({x, -y, i});
    boss.push_back(i);
  }
  lookUp(turned[0], pairs);
  for (int t = 1; t < 4; t++) lookUp(turned[t], pairs);      //@ turn
  sort(pairs.begin(), pairs.end());                          //@ sort
  long long length = 0;
  for (const auto& p : pairs) {
    int a = find(boss, p[1]), b = find(boss, p[2]);          //@ look
    if (a != b) {                                            //@ look
      boss[a] = b;                                           //@ hang
      length += p[0];                                        //@ hang
    }
  }
  return length;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Joins each arch only with its nearest one',
      js: `
function shortestLights(arches) {
  const way = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), boss = arches.map((_, i) => i), find = (a) => { while (boss[a] !== a) a = boss[a] = boss[boss[a]]; return a; };
  const pairs = arches.map((p, i) => { let b = -1; arches.forEach((q, j) => { if (j !== i && (b < 0 || way(p, q) < way(p, arches[b]))) b = j; }); return b < 0 ? [0, i, i] : [way(p, arches[b]), i, b]; });
  let length = 0;
  for (const [d, i, j] of pairs.sort((p, q) => p[0] - q[0])) { const a = find(i), b = find(j); if (a !== b) { boss[a] = b; length += d; } }
  return length;
}
`,
    },
    {
      name: 'Goes on to the nearest arch each time',
      js: `
function shortestLights(arches) {
  const way = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), left = arches.slice(1);
  let at = arches[0], length = 0;
  while (left.length) { let b = 0; for (let j = 1; j < left.length; j++) if (way(at, left[j]) < way(at, left[b])) b = j; length += way(at, left[b]); at = left[b]; left[b] = left.at(-1); left.pop(); }
  return length;
}
`,
    },
    {
      name: 'Chooses by the straight distance',
      js: `
function shortestLights(arches) {
  const n = arches.length, near = Array(n).fill(Infinity), cost = Array(n).fill(0), lit = Array(n).fill(false);
  let length = 0;
  near[0] = 0;
  for (let t = 0; t < n; t++) {
    let at = -1;
    for (let i = 0; i < n; i++) if (!lit[i] && (at < 0 || near[i] < near[at])) at = i;
    lit[at] = true; length += cost[at];
    for (let i = 0; i < n; i++) { const dx = Math.abs(arches[i][0] - arches[at][0]), dy = Math.abs(arches[i][1] - arches[at][1]), d = dx * dx + dy * dy; if (d < near[i]) { near[i] = d; cost[i] = dx + dy; } }
  }
  return length;
}
`,
    },
    {
      name: 'Looks only at neighbours in x and in y',
      js: `
function shortestLights(arches) {
  const way = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), boss = arches.map((_, i) => i), find = (a) => { while (boss[a] !== a) a = boss[a] = boss[boss[a]]; return a; }, pairs = [];
  for (const k of [0, 1]) { const o = arches.map((_, i) => i).sort((i, j) => arches[i][k] - arches[j][k] || arches[i][1 - k] - arches[j][1 - k]); for (let t = 1; t < o.length; t++) pairs.push([way(arches[o[t]], arches[o[t - 1]]), o[t], o[t - 1]]); }
  let length = 0;
  for (const [d, i, j] of pairs.sort((p, q) => p[0] - q[0])) { const a = find(i), b = find(j); if (a !== b) { boss[a] = b; length += d; } }
  return length;
}
`,
    },
    {
      name: 'Turns the town only once',
      js: `
function shortestLights(arches) {
  const boss = arches.map((_, i) => i), find = (a) => { while (boss[a] !== a) a = boss[a] = boss[boss[a]]; return a; }, pairs = [], n = arches.length;
  for (const turn of [([x, y]) => [x, y], ([x, y]) => [y, x]]) {
    const points = arches.map(turn), total = points.map(([x, y]) => x + y), slant = [...new Set(points.map(([x, y]) => x - y))].sort((a, b) => a - b), rank = new Map(slant.map((v, k) => [v, k + 1])), low = Array(slant.length + 1).fill(n);
    total.push(Infinity);
    for (const i of points.map((_, i) => i).sort((i, j) => points[j][0] - points[i][0] || points[j][1] - points[i][1])) {
      const k = rank.get(points[i][0] - points[i][1]);
      let best = n;
      for (let q = k; q > 0; q &= q - 1) if (total[low[q]] < total[best]) best = low[q];
      if (best < n) pairs.push([total[best] - total[i], i, best]);
      for (let q = k; q < low.length; q += q & -q) if (total[i] < total[low[q]]) low[q] = i;
    }
  }
  let length = 0;
  for (const [d, i, j] of pairs.sort((p, q) => p[0] - q[0])) { const a = find(i), b = find(j); if (a !== b) { boss[a] = b; length = length + d; } }
  return length;
}
`,
    },
    {
      name: 'Keeps the last arch in the tree, not the nearest',
      js: `
function shortestLights(arches) {
  const boss = arches.map((_, i) => i), find = (a) => { while (boss[a] !== a) a = boss[a] = boss[boss[a]]; return a; }, pairs = [], n = arches.length;
  for (const turn of [([x, y]) => [x, y], ([x, y]) => [y, x], ([x, y]) => [-y, x], ([x, y]) => [x, -y]]) {
    const points = arches.map(turn), total = points.map(([x, y]) => x + y), slant = [...new Set(points.map(([x, y]) => x - y))].sort((a, b) => a - b), rank = new Map(slant.map((v, k) => [v, k + 1])), low = Array(slant.length + 1).fill(n);
    total.push(Infinity);
    for (const i of points.map((_, i) => i).sort((i, j) => points[j][0] - points[i][0] || points[j][1] - points[i][1])) {
      const k = rank.get(points[i][0] - points[i][1]);
      let best = n;
      for (let q = k; q > 0; q &= q - 1) if (total[low[q]] < total[best]) best = low[q];
      if (best < n) pairs.push([total[best] - total[i], i, best]);
      for (let q = k; q < low.length; q += q & -q) low[q] = i;
    }
  }
  let length = 0;
  for (const [d, i, j] of pairs.sort((p, q) => p[0] - q[0])) { const a = find(i), b = find(j); if (a !== b) { boss[a] = b; length = length + d; } }
  return length;
}
`,
    },
    {
      name: 'Keeps the total in 32 bits',
      js: `
function shortestLights(arches) {
  const boss = arches.map((_, i) => i), find = (a) => { while (boss[a] !== a) a = boss[a] = boss[boss[a]]; return a; }, pairs = [], n = arches.length;
  for (const turn of [([x, y]) => [x, y], ([x, y]) => [y, x], ([x, y]) => [-y, x], ([x, y]) => [x, -y]]) {
    const points = arches.map(turn), total = points.map(([x, y]) => x + y), slant = [...new Set(points.map(([x, y]) => x - y))].sort((a, b) => a - b), rank = new Map(slant.map((v, k) => [v, k + 1])), low = Array(slant.length + 1).fill(n);
    total.push(Infinity);
    for (const i of points.map((_, i) => i).sort((i, j) => points[j][0] - points[i][0] || points[j][1] - points[i][1])) {
      const k = rank.get(points[i][0] - points[i][1]);
      let best = n;
      for (let q = k; q > 0; q &= q - 1) if (total[low[q]] < total[best]) best = low[q];
      if (best < n) pairs.push([total[best] - total[i], i, best]);
      for (let q = k; q < low.length; q += q & -q) if (total[i] < total[low[q]]) low[q] = i;
    }
  }
  let length = 0;
  for (const [d, i, j] of pairs.sort((p, q) => p[0] - q[0])) { const a = find(i), b = find(j); if (a !== b) { boss[a] = b; length = (length + d) | 0; } }
  return length;
}
`,
    },
  ],
  mistakes: [
    { title: 'The nearest one is not enough', text: 'If each arch is only joined with the one nearest to it, groups are left that look at themselves. To connect everything, each arch needs the nearest one in several directions.', wrong: 'Joins each arch only with its nearest one', shows: { arches: [[5, 5], [12, 6], [12, 5], [5, 6]] } },
    { title: 'Two kinds of distance', text: 'Which chain is shorter depends on how you measure. A way of 20 to the side and 20 up is 28.3 in a straight line, but 40 along the streets. Choose and add with the same measure.', wrong: 'Chooses by the straight distance', shows: { arches: [[30, 0], [10, 20], [30, 30]] } },
    { title: 'Half of the directions', text: 'Four eighths have to be looked at, all on one side: two that go up to the right and two that go down to the right. With only the first two, chains that fall to the right are never found.', wrong: 'Turns the town only once', shows: { arches: [[1, 9], [5, 7]] } },
    { title: 'The order inside a column', text: 'For arches with the same x the upper one has to go into the tree first. Otherwise the lower one asks too early and misses it, although it stands straight above.' },
  ],
  questions: [
    { q: 'Why is the second one in an eighth never nearer to you than to the first one?', a: 'Turn the town so that it is the eighth above you. Both arches are higher than you and not farther to the right than up. For such places the way from you is x + y. If q has the smaller sum, then from q to r you save at least what you lose, and the way between them is at most the way from you to r.' },
    { q: 'What changes if straight distances count?', a: 'Then the eighths are replaced by sixths, because in an angle of 60 degrees two places are never farther from each other than the longer way to the tip. In practice you take the net of neighbouring areas around the points, which has at most 3 · n lines.' },
    { q: 'Could it be cheaper if chains may branch at any crossing?', a: 'Yes, often. With three arches at (0, 0), (2, 0) and (1, 1) a branch at (1, 0) saves 1. But to find the best crossings is a much harder task, and no quick way is known for many places.' },
    { q: 'Does this also work if the larger of both distances counts?', a: 'Yes. Turn the map by 45 degrees: with u = x + y and v = x − y the way along the streets becomes the larger one of both differences. So the same program solves both after changing the numbers.' },
  ],
  related: ['connect-points-on-a-map', 'largest-distance-walking-along-streets', 'closest-two-points', 'draw-a-closed-line-through-all-points'],
}
