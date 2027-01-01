const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[1, 2, 2], [0, 3, 4], [2, 5, 4], [0, 1, 3], [3, 2, 5], [4, 1, 6], [4, 5, 3], [3, 4, 9]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 1], [0.9, 0], [1.5, 1.2], [1.6, 2.2], [4, 0], [2.9, 0.5]] } : {})
const picture = (n, roads, more = {}) => ({ nodes: range(0, n), edges: roads, ...spots(roads), ...more })
const other = (road, v) => road[0] + road[1] - v
// Shortest lengths in a small case, always the nearest place first, one road left out
function search(n, roads, start, closed = -1) {
  const best = Array(n).fill(Infinity), by = Array(n).fill(-1), order = []
  best[start] = 0
  for (;;) {
    const a = range(0, n).filter((v) => best[v] < Infinity && !order.includes(v)).sort((x, y) => best[x] - best[y] || x - y)[0]
    if (a === undefined) return { best, by, order }
    order.push(a)
    roads.forEach((road, i) => { if (i === closed || (road[0] !== a && road[1] !== a)) return; const b = other(road, a); if (best[a] + road[2] < best[b]) { best[b] = best[a] + road[2]; by[b] = i } })
  }
}
// The roads from the start to the goal, by the last road of each place
const wayTo = (roads, by, goal) => { const way = []; for (let v = goal; by[v] >= 0; v = other(roads[by[v]], v)) way.unshift(by[v]); return way }
// A long valley: each place is joined to some that lie a little nearer to place 0
function valley(r, n, m, most) {
  const roads = range(1, n).map((v) => [v, Math.max(0, v - r.int(1, 3)), r.int(1, most)])
  while (roads.length < m) { const a = r.int(0, n - 2); roads.push([a, Math.min(n - 1, a + r.int(1, 4)), r.int(1, most)]) }
  return r.shuffle(roads)
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ to = 'leave[b]', clean = 'heap[0][1] <= at', none = '-1', only = 'true', count = 'ahead[a] + length + back[b]' }) => `
function lengthsWhenClosed(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  roads.forEach(([a, b, length], i) => { near[a].push([b, length, i]); near[b].push([a, length, i]); });
  const add = (heap, item) => { let i = heap.push(item) - 1; for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up]; heap[i] = item; };
  const take = (heap) => {
    const top = heap[0], last = heap.pop(), size = heap.length;
    let i = 0;
    if (size) { for (let kid; (kid = 2 * i + 1) < size; i = kid) { if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++; if (heap[kid][0] >= last[0]) break; heap[i] = heap[kid]; } heap[i] = last; }
    return top;
  };
  const search = (from) => {
    const best = Array(n).fill(Infinity), by = Array(n).fill(-1), order = [], heap = [[0, from]];
    best[from] = 0;
    while (heap.length) {
      const [d, a] = take(heap);
      if (d > best[a]) continue;
      order.push(a);
      for (const [b, x, i] of near[a]) if (d + x < best[b]) { best[b] = d + x; by[b] = i; add(heap, [d + x, b]); }
    }
    return { best, by, order };
  };
  const { best: ahead, by, order } = search(start), back = search(goal).best;
  if (ahead[goal] === Infinity) return roads.map(() => -1);
  const way = [], leave = Array(n).fill(-1), used = roads.map(() => false), far = (i, v) => roads[i][0] + roads[i][1] - v;
  for (let v = goal; v !== start; v = far(by[v], v)) { way.push(by[v]); used[by[v]] = true; }
  way.reverse();
  leave[start] = 0;
  way.reduce((v, i, at) => { const next = far(i, v); leave[next] = at + 1; return next; }, start);
  const onWay = leave.map((x) => x >= 0);
  for (const v of order) if (leave[v] < 0) leave[v] = leave[far(by[v], v)];
  const side = way.map(() => []);
  roads.forEach(([x, y, length], i) => {
    const [a, b] = leave[x] < leave[y] ? [x, y] : [y, x];
    if (!used[i] && leave[a] < leave[b] && (${only})) side[leave[a]].push([${count}, ${to}]);
  });
  const answer = roads.map(() => ahead[goal]), heap = [];
  way.forEach((i, at) => {
    for (const entry of side[at]) add(heap, entry);
    while (heap.length && ${clean}) take(heap);
    answer[i] = heap.length ? heap[0][0] : ${none};
  });
  return answer;
}
`

export default {
  rank: 16022,
  title: 'If one road of the best way is closed',
  known: ['replacement paths problem', 'Malik-Mittal-Gupta algorithm'],
  also: ['replacement paths', 'shortest path after removing each edge', 'most vital edge of a shortest path'],
  level: 'very hard',
  sections: ['heaps', 'offline-methods'],
  parts: { 'shortest-paths': 'dijkstra' },
  tags: ['shortest path', 'heap', 'sweep line', 'tree'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'An avalanche may close one mountain road tonight, and nobody knows which. How long is the milk truck\'s best way in each case?',

  task: [
    'A milk truck drives from the alp `start` down to the dairy `goal` every morning. There are `n` places, numbered from 0. An entry `[a, b, length]` of `roads` is a road between two places that can be driven both ways. Two places may have several roads between them.',
    'At night an avalanche can close **one** road. The dairy wants a list on the wall beforehand. For every entry of `roads`, in the order of the list, it says how long the best way from `start` to `goal` is when exactly this road is closed and all others are open.',
    'Return this list. Where a closed road leaves no way at all, write -1.',
  ],
  call: {
    name: 'lengthsWhenClosed',
    takes: {
      n: { type: 'int', label: 'Places', min: 1, max: 30000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (two places, length)', min: 0, max: 29999, least: 0, upTo: 60000, most: 9 },
      start: { type: 'int', label: 'Start', min: 0, max: 29999, most: 6 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 29999, most: 6 },
    },
    gives: 'int[]',
    valid({ n, roads, start, goal }) {
      if (start >= n || goal >= n) return `There is no place ${Math.max(start, goal)}. With ${n} places the last one is ${n - 1}.`
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two places and a length, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no place ${Math.max(road[0], road[1])}. With ${n} places the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from place ${road[0]} to itself.`
        if (road[2] < 1 || road[2] > 10000) return 'A road is 1 to 10,000 long.'
      }
    },
  },
  examples: [
    { in: { n: 6, roads: FIRST, start: 0, goal: 5 }, out: [12, 9, 12, 13, 9, 9, 9, 9], why: 'The best way is 0, 1, 2, 5 with 9. Without the road 0-1 it is 0, 3, 2, 5 with 13. Without 1-2 or 2-5 it is 0, 1, 4, 5 with 12. All other roads are not needed for the best way, so it stays 9.' },
    { in: { n: 4, roads: [[0, 1, 2], [1, 2, 5], [1, 2, 8], [2, 3, 1]], start: 3, goal: 0 }, out: [-1, 11, 8, -1], why: 'Two roads lead from 1 to 2. Without the shorter one the longer one serves: 1 + 8 + 2 = 11. Without the first or the last road there is no way.' },
    { in: { n: 4, roads: [[0, 1, 2], [1, 3, 2], [0, 2, 3], [2, 3, 1]], start: 0, goal: 3 }, out: [4, 4, 4, 4], why: 'Two ways are 4 long, and they share no road. Whatever is closed, one of them stays.' },
  ],
  limits: [
    { is: '1 to 30,000 places', so: 'The best way may have up to 29,999 roads. A new search for each of them would be too slow.' },
    { is: '0 to 60,000 roads' },
    { is: 'Lengths from 1 to 10,000', met: ({ roads }) => roads.some((x) => x[2] === 10000), so: 'No way that matters is longer than 299,990,000. 32 bits are enough.' },
    { is: 'Start and goal may be the same place', so: 'Then every entry is 0.', met: ({ start, goal }) => start === goal },
  ],
  hints: [
    'For which roads does the answer differ from the length of the best way? How many of them can there be at most?',
    'Draw the best way as a straight line and let everything else hang from it. A way round leaves the line once and comes back once. Which single road does it have to take over from one side to the other?',
    'Each road off the way closes the gap for a whole stretch of the line, at a certain length. What is asked for then is the lowest offer over every piece of the line.',
  ],
  asks: {
    views: { roads: { type: 'graph', label: 'places and roads with their lengths' }, list: { type: 'row', label: 'best length if this road is closed' } },
    *steps({ n, roads, start, goal }) {
      const list = roads.map(() => ''), ends = (ways) => ways.map((i) => roads[i].slice(0, 2)), draw = (say, tone, paths, now = []) => ({ say, roads: picture(n, roads, { tone, paths }), list: { cells: [...list], tone: { now } } })
      yield draw('The truck starts at place 0, and the dairy is place 5.', { now: [start], good: [goal] }, {})
      yield draw('The best way is 0, 1, 2, 5 with 3 + 2 + 4 = 9.', { good: [0, 1, 2, 5] }, { good: ends([3, 0, 2]) })
      for (const i of [1, 4, 5, 6, 7]) list[i] = 9
      yield draw('If one of the other five roads is closed, the best way stays as it is.', { good: [0, 1, 2, 5] }, { good: ends([3, 0, 2]), bad: ends([1, 4, 5, 6, 7]) }, [1, 4, 5, 6, 7])
      list[3] = 13
      yield draw('Without the road 0-1, number 3 counted from 0, the best way is 0, 3, 2, 5 with 4 + 5 + 4 = 13.', {}, { bad: ends([3]), now: ends([1, 4, 2]) }, [3])
      list[0] = list[2] = 12
      yield draw('Without 1-2 it is 0, 1, 4, 5 with 3 + 6 + 3 = 12. The same way serves without 2-5.', {}, { bad: ends([0, 2]), now: ends([3, 5, 6]) }, [0, 2])
    },
  },
  hidden: [
    { name: 'A single place', in: { n: 1, roads: [], start: 0, goal: 0 }, breaks: 'Going wrong without any road. The list is empty.' },
    { name: 'The rest of the way', in: { n: 4, roads: [[0, 1, 3], [1, 2, 4], [2, 3, 5], [0, 1, 6], [3, 1, 11]], start: 0, goal: 3 }, breaks: 'Stopping at the end of the road that leads round. From there it is still some way to the goal.', catches: ['Forgets what is left behind the road'] },
    { name: 'Already there', in: { n: 3, roads: [[0, 1, 4], [1, 2, 3]], start: 1, goal: 1 }, breaks: 'Giving -1 although the truck need not move. Every entry is 0.' },
    { name: 'No way from the beginning', in: { n: 4, roads: [[0, 1, 2], [2, 3, 1]], start: 0, goal: 3 }, breaks: 'Forgetting that there may be no way even with all roads open.' },
    { name: 'Two roads between the same places', in: { n: 3, roads: [[0, 1, 2], [1, 0, 6], [1, 2, 1], [1, 2, 1]], start: 0, goal: 2 }, breaks: 'Closing all roads between two places. Only one entry of the list is closed.', catches: ['Closes all roads between two places'] },
    { name: 'Closed roads off the way', in: { n: 4, roads: [[2, 3, 1], [0, 2, 3], [3, 2, 1], [1, 0, 2], [0, 1, 5]], start: 1, goal: 3 }, breaks: 'Closing both roads between 2 and 3. One of them is not needed, and the other can take its place.', catches: ['Closes all roads between two places'] },
    { name: 'The way round lies apart', in: { n: 6, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 3], [4, 5, 2], [5, 3, 3]], start: 0, goal: 3 }, breaks: 'Looking only at roads that join two places of the best way. The way round shares just its two ends with it.', catches: ['Skips roads that lie apart'] },
    { name: 'Two ways round, one after the other', in: { n: 5, roads: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2], [0, 2, 5], [2, 4, 9]], start: 0, goal: 4 }, breaks: 'Keeping the first way round for the whole line. It is back at place 2, and after that it is of no use.', catches: ['Never throws an old road away'] },
    { name: 'Back just before the gap', in: { n: 4, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 2, 4]], start: 0, goal: 3 }, breaks: 'Counting one piece too many. The road from 0 to 2 does not help if the last road is closed.', catches: ['Covers one piece too many'] },
    { name: 'Side places on both sides', in: { n: 7, roads: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [1, 4, 1], [2, 5, 1], [4, 5, 3], [0, 6, 4], [6, 4, 2]], start: 0, goal: 3 }, breaks: 'Reading the stretch off the lengths. What counts is where the shortest way to a side place leaves the line.', catches: ['Skips roads that lie apart'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Searching anew for each road. The best way has thousands of them.', catches: ['each-closed', 'Never throws an old road away'] },
    { name: 'Largest size, every road doubled', size: 60000, make: (r, m) => { const n = Math.min(30000, Math.max(3, Math.floor(m / 2))); return { n, roads: r.shuffle(range(0, m).map((i) => { const a = i % (n - 1), x = 1 + ((a * 37) % 5000); return i < n - 1 ? [a, a + 1, x] : [a + 1, a, x + r.int(0, 5000)] })), start: n - 1, goal: 0 } }, breaks: 'Closing both roads between two places. Then there would be no way at all.', catches: ['each-closed', 'Never throws an old road away'] },
    { name: 'Largest size, often no way round', size: 60000, make: (r, m) => { const n = Math.min(30000, Math.max(4, Math.floor(m / 2))), half = Math.floor(n / 2); return { n, roads: [...range(1, n).map((v) => [v - 1, v, r.int(1, 100)]), ...range(0, m - n + 1).map(() => { const a = r.int(0, half - 1); return [a, Math.min(half, a + r.int(1, 9)), r.int(500, 10000)] })].reverse(), start: 0, goal: n - 1 } }, breaks: 'Forgetting -1. In the second half of the line each road is the only one.', catches: ['each-closed', 'Says 0 if no way is left'] },
    { name: 'Largest size, over one place', size: 60000, make: (r, m) => { const n = Math.min(30000, Math.max(3, Math.floor(m / 2))); return { n, roads: range(0, m).map((i) => { const v = 1 + (Math.floor(i / 2) % (n - 2)); return i % 2 ? [v, n - 1, r.int(1, 10000)] : [0, v, r.int(1, 10000)] }), start: 0, goal: n - 1 } }, breaks: 'Losing the best offer among very many. Nearly all places lie between start and goal, and the best way has two roads.' },
    { name: 'Longest way round', size: 30000, make: (r, n) => ({ n, roads: range(0, n).map((v) => [v, (v + 1) % n, 10000]), start: n - 2, goal: n - 1 }), want: ({ n }) => range(0, n).map((v) => (v === n - 2 ? (n - 1) * 10000 : 10000)), breaks: 'Too small a number for infinity. On a ring the way round has 29,999 roads and is 299,990,000 long.' },
  ],
  random(r, n) {
    if (n) { const size = Math.min(30000, Math.max(3, Math.floor(n / 2))); return { n: size, roads: valley(r, size, n, 10000), start: 0, goal: size - 1 } }
    const few = r.int(4, 6), all = r.shuffle(range(0, few).flatMap((a) => range(a + 1, few).map((b) => [a, b]))).slice(0, r.int(few, 8)), start = r.int(0, few - 1)
    return { n: few, roads: all.map(([a, b]) => (r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)])), start, goal: (start + r.int(1, few - 1)) % few }
  },
  worst: (n) => ({ n, roads: [...range(1, n).map((v) => [v - 1, v, 1]), ...range(2, n).map((v) => [v - 2, v, 4 + (v % 3)])], start: 0, goal: n - 1 }),

  approaches: [
    {
      id: 'each-closed',
      name: 'Close each road of the way, search again',
      time: 'O(n · m log n)', space: 'O(n + m)',
      cost: 'Only roads of the best way need a search of their own. That helps if the way is short. But it can have 29,999 roads, and then there are 30,000 searches over 60,000 roads.',
      idea: [
        'Search once and remember for each place the last road of its shortest way. Go back from the goal over these roads, and you have one best way. Every road that is not on it gets the length of this way, because the way stays open.',
        'For each road on the way search again, but skip this one road. What you find is its entry.',
      ],
      right: 'A road off the chosen way can be closed without harm: that way is still there, and closing a road never makes anything shorter. For a road on the way the new search looks at exactly the roads that are left, so its result is right by itself.',
      use: 'When the best way has few roads, or when it is asked for one or two roads only.',
      views: { roads: { type: 'graph', label: 'lengths from the start at each place' }, list: { type: 'row', label: 'best length if this road is closed' } },
      *steps({ n, roads, start, goal }) {
        const { best, by } = search(n, roads, start), length = best[goal] < Infinity ? best[goal] : -1, list = roads.map(() => length), way = wayTo(roads, by, goal), ends = (ways) => ways.map((i) => roads[i].slice(0, 2))
        const draw = (at, say, vars, notes, paths = {}, tone = {}, mark = {}) => ({ at, say, vars, roads: picture(n, roads, { notes: notes.map((x) => (x < Infinity ? x : '')), tone: { kept: [start, goal], ...tone }, paths }), list: { cells: [...list], tone: mark } })
        yield draw('first', length < 0 ? `Search from ${start}. Place ${goal} cannot be reached, whatever is open. All entries are -1.` : `Search from ${start}. The best way to ${goal} is ${length} long. Write this down for every road.`, {}, best, { good: ends(way) })
        for (let v = goal; v !== start && by[v] >= 0; v = other(roads[by[v]], v)) {
          const i = by[v], next = search(n, roads, start, i), found = next.best[goal]
          list[i] = found < Infinity ? found : -1
          yield draw('again', `Close the road ${roads[i][0]}-${roads[i][1]} and search again. ${found === Infinity ? 'No way is left: -1.' : found === length ? `There is another way with ${found}.` : `The best way is now ${found} long.`}`, { i }, next.best, { bad: ends([i]), now: found < Infinity ? ends(wayTo(roads, next.by, goal)) : [] }, {}, { now: [i] })
        }
        yield draw('end', way.length ? `All ${way.length === 1 ? 'one road' : `${way.length} roads`} of the best way had a turn. The list is complete.` : 'There is no road on the way, so the list stays as it is.', {}, best, { good: ends(way) }, {}, { good: range(0, roads.length) })
        return list
      },
      code: {
        python: `
import heapq


def search(near, start, closed):
    best, by = [float("inf")] * len(near), [-1] * len(near)
    best[start] = 0
    heap = [(0, start)]
    while heap:
        length, a = heapq.heappop(heap)
        if length > best[a]:
            continue
        for b, more, i in near[a]:
            if i != closed and length + more < best[b]:
                best[b], by[b] = length + more, i
                heapq.heappush(heap, (length + more, b))
    return best, by


def lengths_when_closed(n, roads, start, goal):
    near = [[] for _ in range(n)]
    for i, (a, b, length) in enumerate(roads):
        near[a].append((b, length, i))
        near[b].append((a, length, i))

    def entry(length):
        return length if length < float("inf") else -1

    best, by = search(near, start, -1)               #@ first
    answer = [entry(best[goal])] * len(roads)        #@ first
    v = goal                                         #@ first
    while v != start and by[v] >= 0:
        i = by[v]                                    #@ again
        answer[i] = entry(search(near, start, i)[0][goal])     #@ again
        v = roads[i][0] + roads[i][1] - v            #@ again
    return answer                                    #@ end
`,
        js: `
// A small heap of pairs, the shortest length on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeShortest(heap) {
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
  const best = near.map(() => Infinity), by = near.map(() => -1), heap = [[0, start]];
  best[start] = 0;
  while (heap.length) {
    const [length, a] = takeShortest(heap);
    if (length > best[a]) continue;
    for (const [b, more, i] of near[a]) {
      if (i === closed || length + more >= best[b]) continue;
      best[b] = length + more;
      by[b] = i;
      add(heap, [best[b], b]);
    }
  }
  return [best, by];
}

function lengthsWhenClosed(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  roads.forEach(([a, b, length], i) => {
    near[a].push([b, length, i]);
    near[b].push([a, length, i]);
  });
  const entry = (length) => (length < Infinity ? length : -1);

  const [best, by] = search(near, start, -1);        //@ first
  const answer = roads.map(() => entry(best[goal])); //@ first
  let v = goal;                                      //@ first
  while (v !== start && by[v] >= 0) {
    const i = by[v];                                 //@ again
    answer[i] = entry(search(near, start, i)[0][goal]);        //@ again
    v = roads[i][0] + roads[i][1] - v;               //@ again
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = Integer.MAX_VALUE;
  static List<List<int[]>> near;
  static int[] by;

  static int[] search(int start, int closed) {
    int[] best = new int[near.size()];
    Arrays.fill(best, FAR);
    Arrays.fill(by, -1);
    best[start] = 0;
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    heap.add(new int[] {0, start});
    while (!heap.isEmpty()) {
      int[] top = heap.poll();
      if (top[0] > best[top[1]]) continue;
      for (int[] road : near.get(top[1])) {
        int length = top[0] + road[1];
        if (road[2] == closed || length >= best[road[0]]) continue;
        best[road[0]] = length;
        by[road[0]] = road[2];
        heap.add(new int[] {length, road[0]});
      }
    }
    return best;
  }

  static int entry(int length) {
    return length < FAR ? length : -1;
  }

  static int[] lengthsWhenClosed(int n, int[][] roads, int start, int goal) {
    near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      near.get(roads[i][0]).add(new int[] {roads[i][1], roads[i][2], i});
      near.get(roads[i][1]).add(new int[] {roads[i][0], roads[i][2], i});
    }

    by = new int[n];                                 //@ first
    int[] answer = new int[roads.length];            //@ first
    Arrays.fill(answer, entry(search(start, -1)[goal]));       //@ first
    int[] last = by.clone();                         //@ first
    int v = goal;                                    //@ first
    while (v != start && last[v] >= 0) {
      int i = last[v];                               //@ again
      answer[i] = entry(search(start, i)[goal]);     //@ again
      v = roads[i][0] + roads[i][1] - v;             //@ again
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

struct Road { int to, length, id; };

vector<int> search(const vector<vector<Road>>& near, int start, int closed,
                   vector<int>& by) {
  vector<int> best(near.size(), INT_MAX);
  by.assign(near.size(), -1);
  best[start] = 0;
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [length, a] = heap.top();
    heap.pop();
    if (length > best[a]) continue;
    for (const Road& road : near[a]) {
      if (road.id == closed || length + road.length >= best[road.to]) continue;
      best[road.to] = length + road.length;
      by[road.to] = road.id;
      heap.push({best[road.to], road.to});
    }
  }
  return best;
}

vector<int> lengthsWhenClosed(int n, const vector<vector<int>>& roads, int start,
                              int goal) {
  vector<vector<Road>> near(n);
  for (int i = 0; i < (int)roads.size(); i++) {
    near[roads[i][0]].push_back({roads[i][1], roads[i][2], i});
    near[roads[i][1]].push_back({roads[i][0], roads[i][2], i});
  }
  auto entry = [](int length) { return length < INT_MAX ? length : -1; };

  vector<int> by, unused;                            //@ first
  int best = entry(search(near, start, -1, by)[goal]);         //@ first
  vector<int> answer(roads.size(), best);            //@ first
  int v = goal;                                      //@ first
  while (v != start && by[v] >= 0) {
    int i = by[v];                                   //@ again
    answer[i] = entry(search(near, start, i, unused)[goal]);   //@ again
    v = roads[i][0] + roads[i][1] - v;               //@ again
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'offers',
      name: 'Every other road covers a stretch',
      time: 'O(m log n)', space: 'O(n + m)',
      cost: 'Two searches with a heap, one look at every road, and one walk along the best way. In this walk each road goes into the heap once and comes out at most once.',
      idea: [
        'Search from the start and from the goal. Take one best way and give its places the marks 0, 1, 2 and so on. Every other place gets a mark as well: the one at which its shortest way from the start **leaves** the best way. That is the mark of the place before it.',
        'Now look at a road off the way between `a` with the lower mark and `b` with the higher one. Going to `a`, over this road and on to the goal is `ahead[a] + length + back[b]` long. This is an offer for all pieces of the best way from the mark of `a` to the mark of `b`.',
        'Walk along the best way. At each mark put the offers that begin there into a heap, the lowest on top. Throw the top away while its stretch is over. What is on top then is the answer for this piece, and without any offer it is -1.',
      ],
      right: [
        'Close the piece after mark `x`. The places with marks up to `x` can still be reached by their shortest ways, as these never come to the piece. Any way that is left must go over from this side to the other at some road, and it is at least as long as the offer of this road.',
        'But can the offer really be driven? Could the shortest way from `b` to the goal use the closed piece? The shortest way from the start to `b` runs over this piece. So `b` is nearer to its far end than to its near end, and to go back first and then over the piece would be a detour. And from the near end every shortest way to the goal goes forward. So the way from `b` does not touch the piece.',
      ],
      use: 'For roads that fail, lines that break, or to find the road whose loss hurts most. It needs roads that can be driven both ways. With one-way roads the last argument fails.',
      views: { roads: { type: 'graph', label: 'a number beside each place' }, offers: { type: 'intervals', label: 'offers over the marks of the best way' }, list: { type: 'row', label: 'best length if this road is closed' } },
      *steps({ n, roads, start, goal }) {
        const { best: ahead, by, order } = search(n, roads, start), { best: back } = search(n, roads, goal), ends = (ways) => ways.map((i) => roads[i].slice(0, 2)), word = (x) => (x < Infinity && x >= 0 ? x : '')
        const length = ahead[goal], list = roads.map(() => ''), way = length < Infinity ? wayTo(roads, by, goal) : [], bars = [], side = way.map(() => [])
        const draw = (at, say, vars, notes, paths = {}, tone = {}, marks = {}, mark = {}) => ({ at, say, vars, roads: picture(n, roads, { notes: notes.map(word), tone: { kept: [start, goal].filter((v) => !Object.values(tone).flat().includes(v)), ...tone }, paths }), offers: { bars: bars.map((x) => [...x]), tone: marks }, list: { cells: [...list], tone: mark } })
        yield draw('measure', `Search from ${start}. ${length < Infinity ? `The best way to ${goal} is ${length} long.` : `There is no way to ${goal}.`}`, {}, ahead, { good: ends(way) })
        if (length === Infinity) { list.fill(-1); yield draw('none', 'Without a way from the beginning every entry is -1.', {}, ahead, {}, { bad: [goal] }); return list }
        yield draw('measure', `Search from ${goal} as well. Now it is known what is left from each place.`, {}, back, { good: ends(way) })
        const leave = Array(n).fill(-1)
        leave[start] = 0
        let v = start
        way.forEach((i, at) => { v = other(roads[i], v); leave[v] = at + 1 })
        const line = range(0, n).filter((x) => leave[x] >= 0)
        for (const x of order) if (leave[x] < 0) leave[x] = leave[other(roads[by[x]], x)]
        yield draw('marks', `The places of the best way get the marks 0 to ${way.length}. Each other place has the mark at which its shortest way leaves the line.`, {}, leave, { good: ends(way), pair: ends(range(0, n).filter((x) => !line.includes(x) && by[x] >= 0).map((x) => by[x])) }, { good: line })
        roads.forEach((road, i) => {
          if (way.includes(i) || leave[road[0]] === leave[road[1]]) return
          const [a, b] = leave[road[0]] < leave[road[1]] ? road : [road[1], road[0]]
          side[leave[a]].push({ total: ahead[a] + road[2] + back[b], end: leave[b], a, b, i })
        })
        for (const { total, end, a, b, i } of side.flat()) {
          bars.push([leave[a], end, `${total}`])
          yield draw('offer', `Road ${a}-${b}: ${ahead[a]} to ${a}, then ${roads[i][2]}, then ${back[b]} from ${b}. An offer of ${total} from mark ${leave[a]} to ${end}.`, {}, leave, { good: ends(way), now: ends([i]) }, {}, { now: [bars.length - 1] })
        }
        list.fill(length)
        for (const i of way) list[i] = ''
        const all = side.flat(), heap = []
        for (const [at, i] of way.entries()) {
          for (const x of side[at]) heap.push(x)
          heap.sort((x, y) => x.total - y.total || x.end - y.end)
          const old = []
          while (heap.length && heap[0].end <= at) old.push(heap.shift())
          const top = heap[0]
          list[i] = top ? top.total : -1
          yield draw(['walk', ...(old.length ? ['over'] : []), 'lowest'], `The road ${roads[i][0]}-${roads[i][1]} lies between mark ${at} and ${at + 1}. ${old.length ? `The offer of ${old.map((x) => x.total).join(' and ')} is over. ` : ''}${top ? `The lowest offer here is ${top.total}.` : 'No offer covers it: -1.'}`, { at, i }, leave, { bad: ends([i]), now: top ? ends([top.i]) : [] }, {}, { good: top ? [all.indexOf(top)] : [], gone: old.map((x) => all.indexOf(x)) }, { now: [i] })
        }
        yield draw('end', `${way.length ? 'Every piece of the line has its offer now.' : 'The best way has no road.'} All other roads keep the ${length}.`, {}, leave, { good: ends(way) }, {}, {}, { good: range(0, roads.length) })
        return list
      },
      code: {
        python: `
import heapq


def search(near, start):
    best, by, order = [float("inf")] * len(near), [-1] * len(near), []
    best[start] = 0
    heap = [(0, start)]
    while heap:
        length, a = heapq.heappop(heap)
        if length > best[a]:
            continue
        order.append(a)
        for b, more, i in near[a]:
            if length + more < best[b]:
                best[b], by[b] = length + more, i
                heapq.heappush(heap, (length + more, b))
    return best, by, order


def lengths_when_closed(n, roads, start, goal):
    near = [[] for _ in range(n)]
    for i, (a, b, length) in enumerate(roads):
        near[a].append((b, length, i))
        near[b].append((a, length, i))
    ahead, by, order = search(near, start)           #@ measure
    back = search(near, goal)[0]                     #@ measure
    if ahead[goal] == float("inf"):
        return [-1] * len(roads)                     #@ none

    def across(i, v):  # the other end of road i
        return roads[i][0] + roads[i][1] - v

    way, v = [], goal                                #@ marks
    while v != start:                                #@ marks
        way.append(by[v])
        v = across(by[v], v)
    way.reverse()                                    #@ marks
    leave = [-1] * n                                 #@ marks
    leave[start] = 0                                 #@ marks
    for mark, i in enumerate(way, 1):                #@ marks
        v = across(i, v)
        leave[v] = mark
    for v in order:                                  #@ marks
        if leave[v] < 0:
            leave[v] = leave[across(by[v], v)]

    offers, on_way = [[] for _ in way], set(way)
    for i, (a, b, length) in enumerate(roads):
        if leave[a] > leave[b]:
            a, b = b, a
        if leave[a] < leave[b] and i not in on_way:
            offers[leave[a]].append((ahead[a] + length + back[b], leave[b]))     #@ offer

    answer, heap = [ahead[goal]] * len(roads), []
    for at, i in enumerate(way):
        for offer in offers[at]:                     #@ walk
            heapq.heappush(heap, offer)
        while heap and heap[0][1] <= at:             #@ walk
            heapq.heappop(heap)                      #@ over
        answer[i] = heap[0][0] if heap else -1       #@ lowest
    return answer                                    #@ end
`,
        js: `
// A small heap of pairs, the shortest length on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeShortest(heap) {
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

function search(near, start) {
  const best = near.map(() => Infinity), by = near.map(() => -1);
  const order = [], heap = [[0, start]];
  best[start] = 0;
  while (heap.length) {
    const [length, a] = takeShortest(heap);
    if (length > best[a]) continue;
    order.push(a);
    for (const [b, more, i] of near[a]) {
      if (length + more >= best[b]) continue;
      best[b] = length + more;
      by[b] = i;
      add(heap, [best[b], b]);
    }
  }
  return [best, by, order];
}

function lengthsWhenClosed(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  roads.forEach(([a, b, length], i) => {
    near[a].push([b, length, i]);
    near[b].push([a, length, i]);
  });
  const [ahead, by, order] = search(near, start);    //@ measure
  const [back] = search(near, goal);                 //@ measure
  if (ahead[goal] === Infinity) return roads.map(() => -1);    //@ none

  const across = (i, v) => roads[i][0] + roads[i][1] - v;      // the other end of road i
  const way = [], onWay = roads.map(() => false);    //@ marks
  for (let v = goal; v !== start; v = across(by[v], v)) {      //@ marks
    way.push(by[v]);
    onWay[by[v]] = true;
  }
  way.reverse();                                     //@ marks
  const leave = Array(n).fill(-1);                   //@ marks
  leave[start] = 0;                                  //@ marks
  let place = start;                                 //@ marks
  for (let at = 0; at < way.length; at++) {          //@ marks
    place = across(way[at], place);
    leave[place] = at + 1;
  }
  for (const v of order) {                           //@ marks
    if (leave[v] < 0) leave[v] = leave[across(by[v], v)];
  }

  const offers = way.map(() => []);
  roads.forEach(([x, y, length], i) => {
    const [a, b] = leave[x] < leave[y] ? [x, y] : [y, x];
    if (onWay[i] || leave[a] === leave[b]) return;
    offers[leave[a]].push([ahead[a] + length + back[b], leave[b]]);      //@ offer
  });

  const answer = roads.map(() => ahead[goal]), heap = [];
  way.forEach((i, at) => {
    for (const offer of offers[at]) add(heap, offer);          //@ walk
    while (heap.length && heap[0][1] <= at) {        //@ walk
      takeShortest(heap);                            //@ over
    }
    answer[i] = heap.length ? heap[0][0] : -1;       //@ lowest
  });
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = Integer.MAX_VALUE;
  static List<List<int[]>> near;
  static int[] by, order;
  static int reached;

  static int[] search(int start) {
    int n = near.size();
    int[] best = new int[n];
    Arrays.fill(best, FAR);
    by = new int[n];
    order = new int[n];
    reached = 0;
    best[start] = 0;
    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    heap.add(new int[] {0, start});
    while (!heap.isEmpty()) {
      int[] top = heap.poll();
      if (top[0] > best[top[1]]) continue;
      order[reached++] = top[1];
      for (int[] road : near.get(top[1])) {
        int length = top[0] + road[1];
        if (length >= best[road[0]]) continue;
        best[road[0]] = length;
        by[road[0]] = road[2];
        heap.add(new int[] {length, road[0]});
      }
    }
    return best;
  }

  static int[] lengthsWhenClosed(int n, int[][] roads, int start, int goal) {
    near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      near.get(roads[i][0]).add(new int[] {roads[i][1], roads[i][2], i});
      near.get(roads[i][1]).add(new int[] {roads[i][0], roads[i][2], i});
    }
    int[] back = search(goal), ahead = search(start);          //@ measure
    int[] answer = new int[roads.length];            //@ measure
    Arrays.fill(answer, ahead[goal] < FAR ? ahead[goal] : -1); //@ measure
    if (ahead[goal] == FAR) return answer;           //@ none

    List<Integer> way = new ArrayList<>();           //@ marks
    boolean[] onWay = new boolean[roads.length];     //@ marks
    for (int v = goal; v != start; ) {               //@ marks
      way.add(by[v]);
      onWay[by[v]] = true;
      v = roads[by[v]][0] + roads[by[v]][1] - v;
    }
    Collections.reverse(way);                        //@ marks
    int[] leave = new int[n];                        //@ marks
    Arrays.fill(leave, -1);                          //@ marks
    leave[start] = 0;                                //@ marks
    int place = start, mark = 0;                     //@ marks
    for (int i : way) {                              //@ marks
      place = roads[i][0] + roads[i][1] - place;
      leave[place] = ++mark;
    }
    for (int k = 0; k < reached; k++) {              //@ marks
      int v = order[k];
      if (leave[v] < 0) leave[v] = leave[roads[by[v]][0] + roads[by[v]][1] - v];
    }

    List<List<int[]>> offers = new ArrayList<>();
    for (int at = 0; at < way.size(); at++) offers.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      int a = roads[i][0], b = roads[i][1];
      if (leave[a] > leave[b]) { a = b; b = roads[i][0]; }
      if (onWay[i] || leave[a] == leave[b]) continue;
      offers.get(leave[a]).add(new int[] {ahead[a] + roads[i][2] + back[b], leave[b]});      //@ offer
    }

    PriorityQueue<int[]> heap = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    for (int at = 0; at < way.size(); at++) {
      heap.addAll(offers.get(at));                   //@ walk
      while (!heap.isEmpty() && heap.peek()[1] <= at) {        //@ walk
        heap.poll();                                 //@ over
      }
      answer[way.get(at)] = heap.isEmpty() ? -1 : heap.peek()[0];        //@ lowest
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;
using Heap = priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>>;

struct Road { int to, length, id; };

vector<int> search(const vector<vector<Road>>& near, int start, vector<int>& by,
                   vector<int>& order) {
  vector<int> best(near.size(), INT_MAX);
  by.assign(near.size(), -1);
  order.clear();
  best[start] = 0;
  Heap heap;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [length, a] = heap.top();
    heap.pop();
    if (length > best[a]) continue;
    order.push_back(a);
    for (const Road& road : near[a]) {
      if (length + road.length >= best[road.to]) continue;
      best[road.to] = length + road.length;
      by[road.to] = road.id;
      heap.push({best[road.to], road.to});
    }
  }
  return best;
}

vector<int> lengthsWhenClosed(int n, const vector<vector<int>>& roads, int start,
                              int goal) {
  vector<vector<Road>> near(n);
  for (int i = 0; i < (int)roads.size(); i++) {
    near[roads[i][0]].push_back({roads[i][1], roads[i][2], i});
    near[roads[i][1]].push_back({roads[i][0], roads[i][2], i});
  }
  vector<int> by, order;                             //@ measure
  vector<int> back = search(near, goal, by, order);  //@ measure
  vector<int> ahead = search(near, start, by, order);          //@ measure
  if (ahead[goal] == INT_MAX) return vector<int>(roads.size(), -1);      //@ none

  auto across = [&](int i, int v) { return roads[i][0] + roads[i][1] - v; };
  vector<int> way, onWay(roads.size(), 0);           //@ marks
  for (int v = goal; v != start; v = across(by[v], v)) {       //@ marks
    way.push_back(by[v]);
    onWay[by[v]] = 1;
  }
  reverse(way.begin(), way.end());                   //@ marks
  vector<int> leave(n, -1);                          //@ marks
  leave[start] = 0;                                  //@ marks
  int place = start;                                 //@ marks
  for (int at = 0; at < (int)way.size(); at++) {     //@ marks
    place = across(way[at], place);
    leave[place] = at + 1;
  }
  for (int v : order) {                              //@ marks
    if (leave[v] < 0) leave[v] = leave[across(by[v], v)];
  }

  vector<vector<pair<int, int>>> offers(way.size());
  for (int i = 0; i < (int)roads.size(); i++) {
    int a = roads[i][0], b = roads[i][1];
    if (leave[a] > leave[b]) swap(a, b);
    if (onWay[i] || leave[a] == leave[b]) continue;
    offers[leave[a]].push_back({ahead[a] + roads[i][2] + back[b], leave[b]});      //@ offer
  }

  vector<int> answer(roads.size(), ahead[goal]);
  Heap heap;
  for (int at = 0; at < (int)way.size(); at++) {
    for (auto& offer : offers[at]) heap.push(offer); //@ walk
    while (!heap.empty() && heap.top().second <= at) {         //@ walk
      heap.pop();                                    //@ over
    }
    answer[way[at]] = heap.empty() ? -1 : heap.top().first;    //@ lowest
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Closes all roads between two places', js: `
function lengthsWhenClosed(n, roads, start, goal) {
  return roads.map(([x, y]) => {
    const best = Array(n).fill(Infinity);
    best[start] = 0;
    for (let more = true; more;) {
      more = false;
      for (const [a, b, length] of roads) {
        if ((a === x && b === y) || (a === y && b === x)) continue;
        if (best[a] + length < best[b]) { best[b] = best[a] + length; more = true; }
        if (best[b] + length < best[a]) { best[a] = best[b] + length; more = true; }
      }
    }
    return best[goal] < Infinity ? best[goal] : -1;
  });
}
` },
    { name: 'Skips roads that lie apart', js: changed({ only: 'onWay[a] && onWay[b]' }) },
    { name: 'Never throws an old road away', js: changed({ clean: 'false' }) },
    { name: 'Covers one piece too many', js: changed({ clean: 'heap[0][1] < at' }) },
    { name: 'Says 0 if no way is left', js: changed({ none: '0' }) },
    { name: 'Forgets what is left behind the road', js: changed({ count: 'ahead[a] + length' }) },
  ],
  mistakes: [
    { title: 'Searching only between places of the way', text: 'A way round often leaves the line and goes through places that are not on it. The road that matters can have both ends off the line. Give every place a mark, not only those on the best way.', wrong: 'Skips roads that lie apart', shows: { n: 4, roads: [[0, 1, 2], [0, 2, 3], [2, 3, 3], [3, 1, 2]], start: 0, goal: 1 } },
    { title: 'Counting the last piece wrongly', text: 'An offer that comes back at mark 2 serves the pieces up to mark 2. The piece from 2 to 3 is not among them, so at mark 2 the offer has to go.', wrong: 'Covers one piece too many', shows: { n: 3, roads: [[0, 1, 2], [0, 1, 7], [1, 2, 3]], start: 0, goal: 2 } },
    { title: 'Knowing a road by its two places', text: 'Two places can have several roads between them, and only one is closed. Carry the number of the road along, in the search as well as in the list of the best way.', wrong: 'Closes all roads between two places', shows: { n: 2, roads: [[0, 1, 3], [1, 0, 5]], start: 0, goal: 1 } },
    { title: 'Sorting out the offers too late', text: 'The heap shows only its lowest entry. An old offer may lie deeper down and do no harm there. But before you read the top, throw away every old one that is on top.' },
  ],
  questions: [
    { q: 'What if there are several best ways?', a: 'Take any one of them. A road off it gets the same entry as always. And for a road on it, the other best way shows up as an offer with the same length. So the list does not depend on which one you took.' },
    { q: 'Why is the mark taken from the start only?', a: 'The mark says on which side of a closed piece a place lies, as seen from the start. Places up to the piece are reached as before, and from all others the way to the goal is free. So one mark for each place is enough.' },
    { q: 'What if places are closed instead of roads?', a: 'The same picture works, but all roads at the closed place are gone at once. Places that hang from it then have to be reached in another way first, so a small search for each of these groups is needed.' },
    { q: 'How do I find the road whose loss hurts most?', a: 'Take the largest entry of the list, and -1 counts as the worst of all. That needs nothing more than one look at the answer.' },
  ],
  related: ['which-roads-lie-on-every-shortest-way', 'links-that-hold-the-network-together', 'second-shortest-way'],
}
