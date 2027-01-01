const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[1, 2, 2], [4, 5, 2], [0, 3, 8], [3, 1, 4], [0, 1, 3], [2, 4, 5], [2, 5, 9], [3, 4, 3]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 0.8], [0.9, 0], [1.9, 0], [1, 1.6], [2.3, 1.5], [3.3, 0.6]] } : {})
const picture = (n, roads, notes) => ({ nodes: range(0, n), edges: roads, ...(notes ? { notes } : {}), ...spots(roads) })
const pair = (road) => [road[0], road[1]]
// Lengths from one crossing for a small map, without the road `closed`, and the road over which each crossing is reached
function measure(n, roads, start, closed = -1) {
  const far = Array(n).fill(Infinity), by = Array(n).fill(-1)
  far[start] = 0
  for (let round = 0; round < n; round++) for (const [i, [a, b, length]] of roads.entries()) {
    if (i === closed) continue
    if (far[a] + length < far[b]) { far[b] = far[a] + length; by[b] = i }
    if (far[b] + length < far[a]) { far[a] = far[b] + length; by[a] = i }
  }
  return { far, by }
}
// A long town: every crossing is joined to some that lie a little nearer to crossing 0
function longTown(r, size, m) {
  const roads = range(1, size).map((v) => [Math.max(0, v - r.int(1, 4)), v, r.int(1, 5)])
  while (roads.length < m) { const a = r.int(0, size - 2); roads.push([a, Math.min(size - 1, a + r.int(1, 4)), r.int(1, 5)]) }
  return r.shuffle(roads)
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ none = 'if (best === Infinity) return [];', near = 'near[b].push([a, length]);', sum = 'd + length', alone = 'begin >= reach && (k + 1 === spans.length || spans[k + 1][0] >= end)', reached = 'Math.max(reach, end)', end = 'needed.sort((x, y) => x - y)', before = '' }) => `
function neededRoads(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) { near[a].push([b, length]); ${near} }
  const lengths = (from) => {
    const far = Array(n).fill(Infinity), heap = [[0, from]];
    far[from] = 0;
    while (heap.length) {
      const [d, a] = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0, kid; (kid = 2 * i + 1) < heap.length; i = kid) {
          if (kid + 1 < heap.length && heap[kid + 1][0] < heap[kid][0]) kid++;
          if (heap[i][0] <= heap[kid][0]) break;
          [heap[i], heap[kid]] = [heap[kid], heap[i]];
        }
      }
      if (d > far[a]) continue;
      for (const [b, length] of near[a]) {
        const sum = ${sum};
        if (sum >= far[b]) continue;
        far[b] = sum;
        let i = heap.push([sum, b]) - 1;
        for (let up; i && heap[(up = (i - 1) >> 1)][0] > heap[i][0]; i = up) [heap[i], heap[up]] = [heap[up], heap[i]];
      }
    }
    return far;
  };
  const there = lengths(start), back = lengths(goal), best = there[goal];
  ${none}
  const spans = [];
  for (let [i, [a, b, length]] of roads.entries()) {
    if (there[a] > there[b]) [a, b] = [b, a];
    if (there[a] + length + back[b] === best) spans.push([there[a], there[b], i, a, b]);
  }
  spans.sort((x, y) => x[0] - y[0]);
  ${before}
  const needed = [];
  let reach = 0;
  for (const [k, [begin, end, i]] of spans.entries()) {
    if (${alone}) needed.push(i);
    reach = ${reached};
  }
  return ${end};
}
`

export default {
  rank: 16013,
  title: 'Which roads lie on every shortest way',
  also: ['edges on all shortest paths', 'critical edges of the shortest path', 'most vital edges between two nodes'],
  level: 'hard',
  sections: ['advanced-graphs'],
  parts: { 'shortest-paths': 'dijkstra' },
  tags: ['shortest path', 'graph', 'heap', 'sorting', 'intervals'],
  topics: ['dijkstra-bellman', 'graphs', 'heaps'],
  about: 'Roadworks are planned between a fire station and a school. Find the roads whose closing would make the quickest drive between them longer.',

  task: [
    'A fire brigade always takes a shortest way from its station at the crossing `start` to the school at the crossing `goal`. The `n` crossings are numbered from 0, and an entry `[a, b, length]` of `roads` is a road between two of them that can be used in both directions.',
    'The town wants to dig up one road, and the brigade is asked which roads must stay open: those whose closing, while all others are open, would make the shortest way longer or leave no way at all.',
    'Return the places of these roads in the list `roads`, counted from 0, in rising order. If there is no way from `start` to `goal` in the first place, or if they are the same crossing, no closing makes anything worse, so return an empty list.',
  ],
  call: {
    name: 'neededRoads',
    takes: {
      n: { type: 'int', label: 'Crossings', min: 1, max: 50000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (two crossings, length)', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 9 },
      start: { type: 'int', label: 'Start', min: 0, max: 49999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 49999 },
    },
    gives: 'int[]',
    valid({ n, roads, start, goal }) {
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two crossings and a length, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no crossing ${Math.max(road[0], road[1])}. With ${n} crossings the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from crossing ${road[0]} to itself.`
        if (road[2] < 1) return 'Each road is at least 1 long.'
      }
      if (start >= n || goal >= n) return `Start and goal are crossings, from 0 to ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, roads: FIRST, start: 0, goal: 5 }, out: [1, 4], why: 'The shortest ways are 0, 1, 2, 4, 5 and 0, 1, 3, 4, 5, both 12 long. They share the roads 0-1 and 4-5, which are at the places 4 and 1 of the list.' },
    { in: { n: 3, roads: [[0, 1, 4], [1, 2, 3], [1, 0, 4]], start: 2, goal: 0 }, out: [1], why: 'Two roads of the same length join 0 and 1, so either of them can be closed. The road between 1 and 2 is the only one there.' },
    { in: { n: 4, roads: [[0, 1, 2], [2, 3, 5]], start: 0, goal: 3 }, out: [], why: 'There is no way from 0 to 3, so closing a road makes nothing worse.' },
  ],
  limits: [
    { is: '1 to 50,000 crossings' },
    { is: '0 to 100,000 roads', so: 'A new search for every road on the way would be up to 49,999 searches over the whole map.' },
    { is: 'Each road is 1 to 1,000,000,000 long', so: 'A way can be 49,999,000,000,000 long, so 32 bits are not enough for the sums.', met: ({ roads }) => roads.some((r) => r[2] === 1000000000) || roads.some((r) => r[2] === 1) },
  ],
  hints: [
    'Closing a road that lies on no shortest way changes nothing. How can you tell for one road, from a few lengths, whether it lies on some shortest way?',
    'Take the lengths from the start to all crossings, and those from the goal. A road fits if the way to it, the road itself and the way on from it add up to the best length.',
    'Each fitting road covers a stretch of the drive, for example from kilometre 3 to kilometre 7. What does it mean for a road if no other covers any part of its stretch?',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'crossings and roads with their lengths' } },
    *steps({ n, roads }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, town: { ...picture(n, roads), tone: { kept: [0, 5], ...tone }, paths } })
      yield draw('The station is at crossing 0, the school at crossing 5.')
      yield draw('One shortest way goes over 1, 2 and 4: 3 + 2 + 5 + 2 = 12.', {}, { now: [[0, 1], [1, 2], [2, 4], [4, 5]] })
      yield draw('Another one goes over 1, 3 and 4: 3 + 4 + 3 + 2 = 12. Just as good.', {}, { pair: [[0, 1], [1, 3], [3, 4], [4, 5]] })
      yield draw('So one of these four may be closed. The brigade takes the other way then.', {}, { bad: [[1, 2], [2, 4], [1, 3], [3, 4]] })
      yield draw('Without the road 0-1 the best way is 0, 3, 4, 5 with 13. This road must stay open.', {}, { good: [[0, 1]], pair: [[0, 3], [3, 4], [4, 5]] })
      yield draw('Without the road 4-5 it is 14, over 2. So the answer is the two green roads, 1 and 4 in the list.', {}, { good: [[0, 1], [4, 5]] })
    },
  },
  hidden: [
    { name: 'Start and goal are the same', in: { n: 1, roads: [], start: 0, goal: 0 }, breaks: 'Taking it for granted that there is a road on the way. The drive is 0 long, and no closing changes that.' },
    { name: 'Two islands', in: { n: 5, roads: [[0, 1, 2], [1, 2, 2], [3, 4, 1]], start: 0, goal: 4 }, breaks: 'Comparing ∞ with ∞. There is no way, so the sums over all roads are endless, and they only seem to fit the best length.', catches: ['Compares endless with endless'] },
    { name: 'The same road twice', in: { n: 2, roads: [[0, 1, 5], [1, 0, 5]], start: 0, goal: 1 }, breaks: 'Looking at pairs of crossings instead of roads. Each way drives from 0 to 1, but no single road is needed.', catches: ['Takes double roads for one', 'Gives every road that lies on some shortest way'] },
    { name: 'The second road is longer', in: { n: 2, roads: [[0, 1, 6], [1, 0, 5]], start: 0, goal: 1 }, breaks: 'Believing that a double road is always a way out. Without the road at place 1 the drive is 6 long instead of 5.' },
    { name: 'One long road beside three short ones', in: { n: 4, roads: [[0, 1, 2], [0, 3, 6], [1, 2, 2], [2, 3, 2]], start: 0, goal: 3 }, breaks: 'Comparing each stretch with the one before it only. The long road covers all of them, also the last.', catches: ['Compares with the stretch before only'] },
    { name: 'A choice after the first road', in: { n: 5, roads: [[0, 1, 1], [1, 4, 5], [1, 2, 2], [2, 3, 1], [3, 4, 2]], start: 0, goal: 4 }, breaks: 'Forgetting the long road from 1 to 4 as soon as a shorter one has ended. Only the first road is needed.', catches: ['Compares with the stretch before only'] },
    { name: 'One after the other', in: { n: 4, roads: [[2, 3, 4], [1, 2, 1], [0, 1, 7]], start: 0, goal: 3 }, breaks: 'Counting stretches that only touch as overlapping. One road ends where the next begins, and all three are needed.', catches: ['Lets touching stretches overlap', 'Gives them in the order of the way'] },
    { name: 'Longer than 32 bits', in: { n: 4, roads: [[0, 1, 1000000000], [1, 2, 1000000000], [2, 3, 1000000000], [0, 3, 1000000000]], start: 0, goal: 3 }, breaks: 'Adding with 32 bits. The sum 3,000,000,000 turns into a negative number there and looks like the best way.', catches: ['Adds with 32 bits'] },
    { name: 'Three billion to the school', in: { n: 4, roads: [[2, 3, 1000000000], [0, 1, 1000000000], [1, 2, 1000000000]], start: 3, goal: 0 }, breaks: 'Adding with 32 bits. There is only one way, but its length does not fit in, so no road seems to belong to it.', catches: ['Adds with 32 bits'] },
    { name: 'A road is named the other way round', in: { n: 3, roads: [[1, 0, 2], [2, 1, 2], [0, 2, 9]], start: 0, goal: 2 }, breaks: 'Driving each road from its first crossing to its second only. Here the short way goes against both.', catches: ['Uses each road in one direction only'] },
    { name: 'Largest size, a short way', size: 100000, make: (r, m) => { const n = Math.min(50000, Math.max(4, m >> 1)); return { n, roads: [...range(1, n).map((v) => [v, 0, v === n - 1 ? 1000000 : r.int(1, 1000)]), ...range(0, m - n + 1).map(() => { const a = r.int(2, n - 1) % (n - 1); return [a, a ? a - 1 : 1, r.int(1, 1000)] })], start: 0, goal: n - 1 } }, want: ({ n }) => [n - 2], breaks: 'Driving each road from its first crossing to its second only. The one road to the goal is named from the far end.', catches: ['Uses each road in one direction only'] },
    { name: 'Largest size, the school is cut off', size: 100000, make: (r, m) => { const n = Math.min(50000, Math.max(4, m >> 1)); return { n, roads: longTown(r, n - 1, m), start: 0, goal: n - 1 } }, want: () => [], breaks: 'Comparing ∞ with ∞. No road leads to the last crossing, so all 100,000 roads would seem to fit.', catches: ['Compares endless with endless'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Closing each road of the way and searching again. The way has more than 10,000 roads.', catches: ['close-each', 'Lets touching stretches overlap'] },
    { name: 'Largest size, every second road doubled', size: 100000, make: (r, m) => { const n = Math.min(50000, (m >> 1) + 1); return { n, roads: range(0, m).map((i) => { const v = i < n - 1 ? n - 2 - i : 2 * ((i - n + 1) % (n >> 1)); return [v, v + 1, 1000000000] }), start: 0, goal: n - 1 } }, want: ({ n }) => range(0, n - 1).filter((i) => (n - 2 - i) % 2), breaks: 'Adding with 32 bits. The way has 49,999 roads of the largest length, and those with an even crossing at their beginning exist twice.', catches: ['close-each', 'Adds with 32 bits'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(50000, Math.max(3, n >> 1)); return { n: size, roads: longTown(r, size, n), start: 0, goal: size - 1 } }
    const few = r.int(3, 6), pairs = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(few - 1, 8)), start = r.int(0, few - 1)
    return { n: few, roads: pairs.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 4)] : [b, a, r.int(1, 4)])), start, goal: (start + r.int(1, few - 1)) % few }
  },
  worst: (n) => ({ n, roads: range(0, 2 * n).map((i) => (i < n - 1 ? [i, i + 1, 2] : [i % (n - 1), (i % (n - 1)) + 1, 3])), start: 0, goal: n - 1 }),

  approaches: [
    {
      id: 'close-each',
      name: 'Close each road of one way and search again',
      time: 'O(k · m log n)', space: 'O(n + m)', growth: false,
      cost: 'Here k is the number of roads on the way that was found. Each of them costs a search over the whole map. With 49,999 roads on the way these are 49,999 searches.',
      idea: [
        'Find one shortest way first. If a road is not on it, it can be closed, as this way stays open. So only the roads of this one way are in question.',
        'Close them one after the other and measure again. If the new best length is larger, or no way is left, the road was needed.',
      ],
      right: 'A road that must stay open lies on every shortest way, so also on the one found here. And for each road of this way the answer comes from doing just what the task describes: closing it and looking.',
      use: 'When the best way has only a few roads, as in most towns. It also works when several roads are closed together.',
      views: { town: { type: 'graph', label: 'lengths from the start at each crossing' } },
      *steps({ n, roads, start, goal }) {
        const draw = (at, say, vars, notes, tone = {}, paths = {}) => ({ at, say, vars, town: { ...picture(n, roads, notes), tone: { kept: [start, goal], ...tone }, paths } })
        const { far, by } = measure(n, roads, start), best = far[goal], way = [], needed = []
        yield draw('first', `Measure from crossing ${start}. ${best === Infinity ? `Crossing ${goal} is never reached.` : `To crossing ${goal} it is ${best}.`}`, { best }, far)
        if (best === Infinity) { yield draw('none', 'There is no way, so no road can make it longer. The list is empty.', {}, far); return [] }
        for (let v = goal; v !== start;) { const road = roads[by[v]]; way.push(by[v]); v = road[0] === v ? road[1] : road[0] }
        const line = way.map((i) => pair(roads[i]))
        yield draw('way', way.length ? `Go back from ${goal} over the roads by which each length was found. One shortest way has ${way.length === 1 ? 'a single road' : `${way.length} roads`}.` : 'The start is the goal, so there is no road on the way.', {}, far, {}, { now: line })
        for (const i of way) {
          const without = measure(n, roads, start, i).far, worse = without[goal] > best
          if (worse) needed.push(i)
          yield draw(['close', ...(worse ? ['needed'] : [])], `Close the road ${pair(roads[i]).join('-')}. ${without[goal] === Infinity ? 'Now there is no way at all, so it is needed.' : worse ? `Now the best way is ${without[goal]} long, more than ${best}. It is needed.` : `There is another way with ${best}, so it is not needed.`}`, { i }, without, {}, { [worse ? 'good' : 'bad']: [pair(roads[i])] })
        }
        needed.sort((a, b) => a - b)
        yield draw('end', needed.length ? `The needed roads are at ${needed.length > 1 ? 'the places' : 'place'} ${listed(needed)} of the list, counted from 0.` : 'Every road can be closed by itself, so the list is empty.', {}, far, {}, { good: needed.map((i) => pair(roads[i])) })
        return needed
      },
      code: {
        python: `
import heapq


def search(near, start, closed):
    far, by = [float("inf")] * len(near), [None] * len(near)
    far[start] = 0
    heap = [(0, start)]
    while heap:
        d, a = heapq.heappop(heap)
        if d > far[a]:
            continue
        for b, length, i in near[a]:
            if i != closed and d + length < far[b]:
                far[b], by[b] = d + length, (a, i)
                heapq.heappush(heap, (far[b], b))
    return far, by


def needed_roads(n, roads, start, goal):
    near = [[] for _ in range(n)]
    for i, (a, b, length) in enumerate(roads):
        near[a].append((b, length, i))
        near[b].append((a, length, i))

    far, by = search(near, start, -1)                #@ first
    best = far[goal]                                 #@ first
    if best == float("inf"):
        return []                                    #@ none
    way, v = [], goal                                #@ way
    while v != start:                                #@ way
        v, i = by[v]
        way.append(i)

    needed = []
    for i in way:
        if search(near, start, i)[0][goal] > best:   #@ close
            needed.append(i)                         #@ needed
    return sorted(needed)                            #@ end
`,
        js: `
// A small heap of pairs, the smallest first number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeNearest(heap) {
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

function search(near, start, closed) {
  const far = Array(near.length).fill(Infinity), by = [];
  const heap = [[0, start]];
  far[start] = 0;
  while (heap.length) {
    const [d, a] = takeNearest(heap);
    if (d > far[a]) continue;
    for (const [b, length, i] of near[a]) {
      if (i === closed || d + length >= far[b]) continue;
      far[b] = d + length;
      by[b] = [a, i];
      add(heap, [far[b], b]);
    }
  }
  return { far, by };
}

function neededRoads(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  for (const [i, [a, b, length]] of roads.entries()) {
    near[a].push([b, length, i]);
    near[b].push([a, length, i]);
  }

  const { far, by } = search(near, start, -1);       //@ first
  const best = far[goal];                            //@ first
  if (best === Infinity) return [];                  //@ none
  const way = [];                                    //@ way
  for (let v = goal; v !== start; v = by[v][0]) way.push(by[v][1]);    //@ way

  const needed = [];
  for (const i of way) {
    if (search(near, start, i).far[goal] > best) {   //@ close
      needed.push(i);                                //@ needed
    }
  }
  return needed.sort((x, y) => x - y);               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE;
  static List<List<int[]>> near;
  static int[][] by;

  static long[] search(int start, int closed) {
    long[] far = new long[near.size()];
    Arrays.fill(far, FAR);
    far[start] = 0;
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, start});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int a = (int) top[1];
      if (top[0] > far[a]) continue;
      for (int[] road : near.get(a)) {
        int b = road[0], i = road[2];
        long d = top[0] + road[1];
        if (i == closed || d >= far[b]) continue;
        far[b] = d;
        by[b] = new int[] {a, i};
        heap.add(new long[] {d, b});
      }
    }
    return far;
  }

  static int[] neededRoads(int n, int[][] roads, int start, int goal) {
    near = new ArrayList<>();
    by = new int[n][];
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      int a = roads[i][0], b = roads[i][1];
      near.get(a).add(new int[] {b, roads[i][2], i});
      near.get(b).add(new int[] {a, roads[i][2], i});
    }

    long best = search(start, -1)[goal];             //@ first
    if (best == FAR) return new int[0];              //@ none
    List<Integer> way = new ArrayList<>();           //@ way
    for (int v = goal; v != start; v = by[v][0]) way.add(by[v][1]);    //@ way

    List<Integer> needed = new ArrayList<>();
    for (int i : way) {
      if (search(start, i)[goal] > best) {           //@ close
        needed.add(i);                               //@ needed
      }
    }
    return needed.stream().mapToInt(i -> i).sorted().toArray();        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

const long long FAR = LLONG_MAX;
struct Road { int to, length, i; };

vector<long long> search(const vector<vector<Road>>& near, int start, int closed,
                         vector<pair<int, int>>& by) {
  vector<long long> far(near.size(), FAR);
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  far[start] = 0;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [d, a] = heap.top();
    heap.pop();
    if (d > far[a]) continue;
    for (const Road& road : near[a]) {
      if (road.i == closed || d + road.length >= far[road.to]) continue;
      far[road.to] = d + road.length;
      by[road.to] = {a, road.i};
      heap.push({far[road.to], road.to});
    }
  }
  return far;
}

vector<int> neededRoads(int n, const vector<vector<int>>& roads, int start, int goal) {
  vector<vector<Road>> near(n);
  vector<pair<int, int>> by(n);
  for (int i = 0; i < (int)roads.size(); i++) {
    near[roads[i][0]].push_back({roads[i][1], roads[i][2], i});
    near[roads[i][1]].push_back({roads[i][0], roads[i][2], i});
  }

  long long best = search(near, start, -1, by)[goal];          //@ first
  if (best == FAR) return {};                        //@ none
  vector<int> way, needed;                           //@ way
  for (int v = goal; v != start; v = by[v].first) way.push_back(by[v].second);   //@ way

  for (int i : way) {
    if (search(near, start, i, by)[goal] > best) {   //@ close
      needed.push_back(i);                           //@ needed
    }
  }
  sort(needed.begin(), needed.end());                //@ end
  return needed;                                     //@ end
}
`,
      },
    },
    {
      id: 'stretches',
      name: 'Which stretch of the drive does a road cover',
      time: 'O(m log n)', space: 'O(n + m)',
      cost: 'Two searches over the map, whatever it looks like, and at most 100,000 stretches to sort. That is a few million steps.',
      idea: [
        'Measure from the start to every crossing, and from the goal to every crossing. A road from `a` to `b` lies on a shortest way just if the way to `a`, the road, and the way on from `b` add up to the best length.',
        'Every shortest way is equally long, so a fitting road always covers the same stretch of the drive, no matter which way is taken: from its distance to the start up to that plus its length.',
        'Sort these stretches by their beginning and go through them. A road whose stretch overlaps **no** other is needed. To see it, compare its beginning with the farthest end before it, and its end with the next beginning.',
      ],
      right: [
        'Each shortest way covers the whole drive without a gap. In the middle of a stretch that only one road covers, every way must be on this road. So it is needed.',
        'If another fitting road overlaps the stretch, take a shortest way over that other road. It is on that road where the two stretches overlap, so it cannot be on the first one there. And no way uses the first road at another point of the drive. So this way does without it.',
      ],
      use: 'When you want to know what all best ways have in common. The stretches also show where the choice begins and where it ends.',
      views: { town: { type: 'graph', label: 'a length beside each crossing' }, drive: { type: 'intervals', label: 'stretch of the drive for each fitting road' } },
      *steps({ n, roads, start, goal }) {
        const there = measure(n, roads, start).far, back = measure(n, roads, goal).far, best = there[goal], spans = [], needed = []
        const bars = () => ({ bars: spans.map(([begin, end, i]) => [begin, end, pair(roads[i]).join('-')]) })
        const draw = (at, say, vars, notes, paths = {}, tone = {}) => ({ at, say, vars, town: { ...picture(n, roads, notes), tone: { kept: [start, goal] }, paths }, drive: { ...bars(), tone } })
        yield draw('there', `Measure from crossing ${start} to all others. ${best === Infinity ? `Crossing ${goal} stays at ∞.` : `The best way to crossing ${goal} is ${best} long.`}`, {}, there)
        if (best === Infinity) { yield draw('none', 'There is no way, so no road can be needed. The list is empty.', { best }, there); return [] }
        yield draw('back', `Measure from crossing ${goal} as well. These are the lengths that are left from each crossing.`, {}, back)
        for (const [i, road] of roads.entries()) {
          let [a, b, length] = road
          if (there[a] > there[b]) [a, b] = [b, a]
          if (there[a] === Infinity) { yield draw('test', `Nobody gets to the road ${a}-${b} from the start, so it fits nowhere.`, { a, b }, there, { bad: [pair(road)] }); continue }
          const sum = there[a] + length + back[b], fits = sum === best
          if (fits) spans.push([there[a], there[b], i])
          yield draw(['test', ...(fits ? ['fits'] : [])], `Road ${a}-${b}: ${there[a]} to ${a}, ${length} for the road, ${back[b]} left from ${b}. That is ${sum}, ${fits ? `so it covers the stretch from ${there[a]} to ${there[b]}` : 'too long, so it is never used'}.`, { a, b }, there, { [fits ? 'now' : 'bad']: [pair(road)] }, fits ? { now: [spans.length - 1] } : {})
        }
        spans.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
        yield draw('sort', spans.length ? 'Sort the stretches by their beginning. Now look for those that share no part with another one.' : 'No road is on the way, so there is nothing to sort.', {}, there)
        let reach = 0
        for (const [k, [begin, end, i]] of spans.entries()) {
          const free = begin >= reach, next = k + 1 === spans.length || spans[k + 1][0] >= end, alone = free && next
          const rival = free ? k + 1 : spans.findIndex((s, j) => j < k && s[1] === reach)
          if (alone) needed.push(i)
          const before = reach
          reach = Math.max(reach, end)
          yield draw(['sweep', ...(alone ? ['alone'] : [])], `${begin} to ${end}, road ${pair(roads[i]).join('-')}: ${alone ? 'nothing before it reaches in, and nothing begins before it ends. It is needed' : free ? `the next stretch begins at ${spans[k + 1][0]} already, so there is a choice` : `another stretch goes on up to ${before}, so there is a choice`}.`, { begin, end, reach }, there, { [alone ? 'good' : 'bad']: [pair(roads[i])] }, alone ? { good: [k] } : { now: [k], bad: [rival] })
        }
        needed.sort((a, b) => a - b)
        yield draw('end', needed.length ? `The stretches that stand alone belong to the roads at ${needed.length > 1 ? 'the places' : 'place'} ${listed(needed)}, counted from 0.` : 'No stretch stands alone, so every road may be closed by itself.', {}, there, { good: needed.map((i) => pair(roads[i])) }, { good: range(0, spans.length).filter((k) => needed.includes(spans[k][2])) })
        return needed
      },
      code: {
        python: `
import heapq


def lengths(near, start):
    far = [float("inf")] * len(near)
    far[start] = 0
    heap = [(0, start)]
    while heap:
        d, a = heapq.heappop(heap)
        if d > far[a]:
            continue
        for b, length in near[a]:
            if d + length < far[b]:
                far[b] = d + length
                heapq.heappush(heap, (far[b], b))
    return far


def needed_roads(n, roads, start, goal):
    near = [[] for _ in range(n)]
    for a, b, length in roads:
        near[a].append((b, length))
        near[b].append((a, length))

    there = lengths(near, start)                     #@ there
    best = there[goal]
    if best == float("inf"):
        return []                                    #@ none
    back = lengths(near, goal)                       #@ back
    spans = []
    for i, (a, b, length) in enumerate(roads):
        if there[a] > there[b]:
            a, b = b, a
        if there[a] + length + back[b] == best:      #@ test
            spans.append((there[a], there[b], i))    #@ fits

    spans.sort()                                     #@ sort
    needed, reach = [], 0
    for k, (begin, end, i) in enumerate(spans):
        free = k + 1 == len(spans) or spans[k + 1][0] >= end   #@ sweep
        if begin >= reach and free:                  #@ sweep
            needed.append(i)                         #@ alone
        reach = max(reach, end)                      #@ sweep
    return sorted(needed)                            #@ end
`,
        js: `
// A small heap of pairs, the smallest first number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeNearest(heap) {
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

function lengths(near, start) {
  const far = Array(near.length).fill(Infinity), heap = [[0, start]];
  far[start] = 0;
  while (heap.length) {
    const [d, a] = takeNearest(heap);
    if (d > far[a]) continue;
    for (const [b, length] of near[a]) {
      if (d + length >= far[b]) continue;
      far[b] = d + length;
      add(heap, [far[b], b]);
    }
  }
  return far;
}

function neededRoads(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }

  const there = lengths(near, start);                //@ there
  const best = there[goal];
  if (best === Infinity) return [];                  //@ none
  const back = lengths(near, goal);                  //@ back
  const spans = [];
  for (let [i, [a, b, length]] of roads.entries()) {
    if (there[a] > there[b]) [a, b] = [b, a];
    if (there[a] + length + back[b] === best) {      //@ test
      spans.push([there[a], there[b], i]);           //@ fits
    }
  }

  spans.sort((x, y) => x[0] - y[0]);                 //@ sort
  const needed = [];
  let reach = 0;
  for (const [k, [begin, end, i]] of spans.entries()) {
    const free = k + 1 === spans.length || spans[k + 1][0] >= end;     //@ sweep
    if (begin >= reach && free) needed.push(i);      //@ alone
    reach = Math.max(reach, end);                    //@ sweep
  }
  return needed.sort((x, y) => x - y);               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;

  static long[] lengths(List<List<int[]>> near, int start) {
    long[] far = new long[near.size()];
    Arrays.fill(far, FAR);
    far[start] = 0;
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, start});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      if (top[0] > far[(int) top[1]]) continue;
      for (int[] road : near.get((int) top[1])) {
        long d = top[0] + road[1];
        if (d >= far[road[0]]) continue;
        far[road[0]] = d;
        heap.add(new long[] {d, road[0]});
      }
    }
    return far;
  }

  static int[] neededRoads(int n, int[][] roads, int start, int goal) {
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    long[] there = lengths(near, start);             //@ there
    long best = there[goal];
    if (best == FAR) return new int[0];              //@ none
    long[] back = lengths(near, goal);               //@ back
    List<long[]> spans = new ArrayList<>();
    for (int i = 0; i < roads.length; i++) {
      int a = roads[i][0], b = roads[i][1];
      if (there[a] > there[b]) { a = roads[i][1]; b = roads[i][0]; }
      if (there[a] + roads[i][2] + back[b] == best) {          //@ test
        spans.add(new long[] {there[a], there[b], i});         //@ fits
      }
    }

    spans.sort((x, y) -> Long.compare(x[0], y[0]));  //@ sort
    List<Integer> needed = new ArrayList<>();
    long reach = 0;
    for (int k = 0; k < spans.size(); k++) {
      long begin = spans.get(k)[0], end = spans.get(k)[1];     //@ sweep
      boolean free = k + 1 == spans.size() || spans.get(k + 1)[0] >= end;        //@ sweep
      if (begin >= reach && free) needed.add((int) spans.get(k)[2]);   //@ alone
      reach = Math.max(reach, end);                  //@ sweep
    }
    return needed.stream().mapToInt(i -> i).sorted().toArray();        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

const long long FAR = LLONG_MAX / 4;

vector<long long> lengths(const vector<vector<pair<int, int>>>& near, int start) {
  vector<long long> far(near.size(), FAR);
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  far[start] = 0;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [d, a] = heap.top();
    heap.pop();
    if (d > far[a]) continue;
    for (auto [b, length] : near[a]) {
      if (d + length >= far[b]) continue;
      far[b] = d + length;
      heap.push({far[b], b});
    }
  }
  return far;
}

vector<int> neededRoads(int n, const vector<vector<int>>& roads, int start, int goal) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<long long> there = lengths(near, start);    //@ there
  long long best = there[goal], reach = 0;
  if (best == FAR) return {};                        //@ none
  vector<long long> back = lengths(near, goal);      //@ back
  vector<tuple<long long, long long, int>> spans;
  for (int i = 0; i < (int)roads.size(); i++) {
    int a = roads[i][0], b = roads[i][1];
    if (there[a] > there[b]) swap(a, b);
    if (there[a] + roads[i][2] + back[b] == best) {  //@ test
      spans.push_back({there[a], there[b], i});      //@ fits
    }
  }

  sort(spans.begin(), spans.end());                  //@ sort
  vector<int> needed;
  for (size_t k = 0; k < spans.size(); k++) {
    auto [begin, end, i] = spans[k];                 //@ sweep
    bool free = k + 1 == spans.size() || get<0>(spans[k + 1]) >= end;  //@ sweep
    if (begin >= reach && free) needed.push_back(i); //@ alone
    reach = max(reach, end);                         //@ sweep
  }
  sort(needed.begin(), needed.end());                //@ end
  return needed;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Gives every road that lies on some shortest way', js: changed({ alone: 'true' }) },
    { name: 'Gives them in the order of the way', js: changed({ end: 'needed' }) },
    { name: 'Lets touching stretches overlap', js: changed({ alone: '(k === 0 || begin > reach) && (k + 1 === spans.length || spans[k + 1][0] > end)' }) },
    { name: 'Compares with the stretch before only', js: changed({ reached: 'end' }) },
    { name: 'Compares endless with endless', js: changed({ none: '' }) },
    { name: 'Adds with 32 bits', js: changed({ sum: '(d + length) | 0' }) },
    { name: 'Takes double roads for one', js: changed({ before: 'const seen = new Set(); for (let k = 0; k < spans.length;) { const key = spans[k][3] + "," + spans[k][4]; if (seen.has(key)) spans.splice(k, 1); else { seen.add(key); k++; } }' }) },
    { name: 'Uses each road in one direction only', js: changed({ near: '' }) },
  ],
  mistakes: [
    { title: 'Giving back all roads that fit', text: 'A road can lie on a shortest way and still be closed without harm, because another way is just as short. The sum only says that the road is used by some shortest way, not by all.', wrong: 'Gives every road that lies on some shortest way', shows: { n: 4, roads: [[0, 1, 2], [0, 2, 1], [1, 3, 2], [2, 3, 3]], start: 0, goal: 3 } },
    { title: 'Looking only at the stretch before', text: 'A long road can cover several short ones. The stretch before may end early while an earlier one is still going on. So keep the farthest end seen so far, not the last one.', wrong: 'Compares with the stretch before only', shows: { n: 4, roads: [[0, 1, 1], [1, 2, 2], [2, 3, 3], [3, 0, 6]], start: 0, goal: 3 } },
    { title: 'Testing sums with ∞', text: 'If the goal cannot be reached, the best length is ∞, and so is every sum with it. Then all roads seem to fit. Ask for this case before.', wrong: 'Compares endless with endless', shows: { n: 3, roads: [[0, 1, 4]], start: 0, goal: 2 } },
    { title: 'Counting the ways', text: 'One can also count the shortest ways in all and those over a road, and compare. But there can be more than 2 to the power of 20,000 of them, which fits into no number. Counting with remainders can go wrong by chance.' },
  ],
  questions: [
    { q: 'Why can no road fit in both directions?', a: 'Each road is at least 1 long. Along a shortest way the length from the start grows with every road, so a road is always driven from the crossing nearer to the start to the other one.' },
    { q: 'Can the same be seen without stretches?', a: 'Yes. Keep only the fitting roads. A road is needed just if this smaller network falls apart without it, so the search for links that hold a network together finds them, too. It needs a walk in depth, while the stretches need a sort.' },
    { q: 'How do I find the crossings that lie on every shortest way?', a: 'A crossing at distance d is on all of them if no stretch has d strictly inside and no other fitting crossing has the same distance d. The same sweep shows it.' },
    { q: 'By how much longer does the way get?', a: 'This method does not say. For that one has to find the best detour around each needed road, which is a harder question with a structure of its own.' },
  ],
  related: ['count-the-shortest-ways', 'links-that-hold-the-network-together', 'merge-overlapping-intervals', 'shortest-path-in-a-weighted-graph'],
}
