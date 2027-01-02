const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[0, 1, 2], [2, 1, 1], [2, 6, 2], [0, 3, 3], [3, 2, 3], [1, 4, 4], [6, 4, 2], [5, 0, 7], [6, 5, 7]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 1], [1.4, 0.1], [2.6, 1.15], [1.25, 1.3], [2.9, 0], [2, 2.6], [4, 1]] } : {})
const picture = (n, roads, more = {}) => ({ nodes: range(0, n), edges: roads, ...spots(roads), ...more })
const LABEL = { type: 'graph', label: 'streets and their lengths, 0 is the school' }
// For the pictures. Arrow 2i runs along street i as it is written, arrow 2i + 1 the other way
const arrowsOf = (roads) => roads.flatMap(([a, b, x]) => [[a, b, x], [b, a, x]])
/** Shortest lengths from place 0, the nearest place first. `seen` is told of each place whose turn it is. */
function search(n, arrows, height, seen) {
  const far = Array(n).fill(Infinity), by = Array(n).fill(-1), done = Array(n).fill(false)
  far[0] = 0
  for (;;) {
    const a = range(0, n).filter((v) => !done[v] && far[v] < Infinity).sort((x, y) => far[x] - far[y] || x - y)[0]
    if (a === undefined) return { far, by }
    done[a] = true
    const better = []
    arrows.forEach(([from, b, x], j) => { if (from !== a || x === Infinity) return; const ahead = far[a] + height[a] + x - height[b]; if (ahead < far[b]) { far[b] = ahead; by[b] = j; if (!better.includes(b)) better.push(b) } })
    seen?.({ a, better, far: [...far], by: [...by] })
  }
}
const wayTo = (arrows, by, goal) => { const way = []; for (let v = goal; v !== 0; v = arrows[by[v]][0]) way.unshift(by[v]); return way }
const places = (arrows, way) => [0, ...way.map((j) => arrows[j][1])].join(', ')
/** What is left of both ways when the streets taken back are gone, as two ways from 0 to the goal */
function twoWays(arrows, one, two, goal) {
  const left = [...one.filter((j) => !two.includes(j ^ 1)), ...two.filter((j) => !one.includes(j ^ 1))], ways = []
  for (let k = 0; k < 2; k++) { const way = []; let v = 0; while (v !== goal) { const j = left.splice(left.findIndex((x) => arrows[x][0] === v), 1)[0]; way.push(j); v = arrows[j][1] } ways.push(way) }
  return ways
}
const ends = (arrows, way) => way.map((j) => arrows[j].slice(0, 2))

// Each place has streets to the two places before it, so one street alone never cuts anything off
function strip(r, m, most) {
  const n = Math.min(40000, (m + 3) >> 1), roads = [...range(1, n).map((v) => [v - 1, v, r.int(0, most)]), ...range(2, n).map((v) => [v, v - 2, r.int(0, most)])]
  while (roads.length < m) { const a = r.int(0, n - 2); roads.push([a, a + 1, r.int(0, most)]) }
  return { n, roads: r.shuffle(roads) }
}
// One long line with two streets from each place to the next, written down from the far end
function doubled(r, m, most) {
  const n = Math.max(2, Math.min(40000, (m >> 1) + 1))
  return { n, roads: range(0, 2 * (n - 1)).map((i) => { const v = n - 2 - (i >> 1); return [v, v + 1, r.int(1, most)] }) }
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ used = 'Infinity', back = '-x', more = '', height = 'one.far', none = '-1', nodes = 'n', start = '0', goal = 'n - 1', link = 'pair(a, b, x, x);', total = '2 * one.far[goal] + two.far[goal]' }) => `
function shortestRound(n, roads) {
  const out = Array.from({ length: ${nodes} }, () => []), to = [], len = [], start = ${start}, goal = ${goal};
  const pair = (a, b, x, y) => { out[a].push(to.length); out[b].push(to.length + 1); to.push(b, a); len.push(x, y); };
  for (const [a, b, x] of roads) { ${link} }
  const search = (height) => {
    const far = out.map(() => Infinity), by = out.map(() => -1), heap = [[0, start]];
    far[start] = 0;
    while (heap.length) {
      const [d, a] = heap[0], last = heap.pop(), size = heap.length;
      if (size) {
        let i = 0;
        for (let kid; (kid = 2 * i + 1) < size; i = kid) { if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++; if (heap[kid][0] >= last[0]) break; heap[i] = heap[kid]; }
        heap[i] = last;
      }
      if (d > far[a]) continue;
      for (const j of out[a]) {
        const b = to[j], ahead = d + height[a] + len[j] - height[b];
        if (!(ahead < far[b])) continue;
        far[b] = ahead; by[b] = j;
        let i = heap.push(0) - 1;
        for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > ahead; i = up) heap[i] = heap[up];
        heap[i] = [ahead, b];
      }
    }
    return { far, by };
  };
  const flat = out.map(() => 0), one = search(flat);
  if (one.far[goal] === Infinity) return -1;
  for (let v = goal; v !== start; v = to[one.by[v] ^ 1]) {
    const j = one.by[v], x = len[j];
    ${more}
    len[j ^ 1] = ${back}; len[j] = ${used};
  }
  const two = search(${height});
  return two.far[goal] === Infinity ? ${none} : ${total};
}
`
const PLAIN = { height: 'flat', total: 'one.far[goal] + two.far[goal]' }

export default {
  rank: 16030,
  title: 'There and back on different roads',
  known: ['Suurballe’s algorithm', 'Bhandari’s algorithm', 'minimum-cost flow'],
  also: ['shortest pair of edge-disjoint paths', 'two disjoint paths with the least total length', 'undirected Suurballe', 'round trip without repeating a road'],
  level: 'very hard',
  sections: ['advanced-graphs', 'greedy'],
  parts: { 'shortest-paths': 'extra-rules', 'advanced-graphs': 'flow-and-cut', greedy: 'best-first' },
  tags: ['shortest path', 'heap', 'graph', 'flow'],
  topics: ['dijkstra-bellman', 'graphs', 'heaps'],
  about: 'Children walk with lanterns from the school to the lake and back, and never through the same street twice. How short can the round be?',

  task: [
    'On a dark November evening children walk with lanterns from their school to the lake, where there is hot punch, and back to the school again. The village has `n` places, numbered from 0. The school is place 0 and the lake is place `n - 1`. An entry `[a, b, length]` of `roads` is a street between two different places. Two places may have several streets between them.',
    'People stand at their windows to see the lights, but nobody wants to see them twice. So each street may be used **once** at most, no matter in which direction. Places may be visited again.',
    'Return the shortest total length of the way there and the way back. If no such round exists, return -1.',
  ],
  call: {
    name: 'shortestRound',
    takes: {
      n: { type: 'int', label: 'Places', min: 2, max: 40000, most: 7 },
      roads: { type: 'int[][]', label: 'Streets (two places, length)', min: 0, max: 1000000, least: 0, upTo: 80000, most: 10 },
    },
    gives: 'long',
    valid({ n, roads }) {
      for (const road of roads) {
        if (road.length !== 3) return 'Each street needs two places and a length, such as [0, 2, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no place ${Math.max(road[0], road[1])}. With ${n} places the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A street leads from place ${road[0]} to itself.`
      }
    },
  },
  examples: [
    { in: { n: 7, roads: FIRST }, out: 16, why: 'There over 0, 1, 4, 6 and back over 6, 2, 3, 0, each 8 long. The shortest way of all, 0, 1, 2, 6, has length 5. But with it only 6, 5, 0 with 14 is left for the way back, and that makes 19.' },
    { in: { n: 4, roads: [[1, 0, 2], [1, 2, 4], [2, 1, 1], [2, 3, 3], [3, 2, 0], [0, 1, 6]] }, out: 16, why: 'Both ways go over the places 1 and 2. That is allowed, as there are two streets each time. All six streets are needed: 2 + 4 + 1 + 3 + 0 + 6.' },
    { in: { n: 4, roads: [[0, 1, 3], [1, 2, 1], [2, 0, 2], [3, 1, 4]] }, out: -1, why: 'Only one street leads to the lake. It would have to be used there and back.' },
  ],
  limits: [
    { is: '2 to 40,000 places and 0 to 80,000 streets', so: 'A search in rounds over all streets can need 40,000 rounds. That would be billions of steps.' },
    { is: 'Lengths from 0 to 1,000,000', so: 'A round can be 79,998,000,000 long. That does not fit into 32 bits.' },
  ],
  hints: [
    'The way back is a second way from the school to the lake, as every street can be walked both ways. So look for two ways that share no street. Why is the shortest way not always one of them?',
    'Take the shortest way first. Let the second way use a street of it in the other direction and get its length back. What is left of both when this street is crossed out?',
    'Now some lengths are below 0. But you know how far each place is from the school. Measure for each move only the detour: how much longer it is than the shortest way to the place where it ends.',
  ],
  asks: {
    views: { roads: LABEL },
    *steps({ n, roads }) {
      const draw = (say, paths = {}) => ({ say, roads: picture(n, roads, { tone: { now: [0], good: [n - 1] }, paths }) })
      yield draw('The school is place 0, and the lake is place 6. No street may be used twice.')
      yield draw('The shortest way there is 0, 1, 2, 6 with 2 + 1 + 2 = 5.', { now: [[0, 1], [1, 2], [2, 6]] })
      yield draw('After that only 6, 5, 0 is left for the way back. It is 14 long, which makes 19 in all.', { now: [[0, 1], [1, 2], [2, 6]], bad: [[6, 5], [5, 0]] })
      yield draw('It is better to leave out the short street in the middle: 0, 1, 4, 6 there and 6, 2, 3, 0 back. That is 8 + 8 = 16.', { good: [[0, 1], [1, 4], [4, 6]], pair: [[6, 2], [2, 3], [3, 0]] })
    },
  },
  hidden: [
    { name: 'Two streets, nothing else', in: { n: 2, roads: [[0, 1, 3], [1, 0, 5]] }, breaks: 'Closing all streets between two places after the first way. The second street is still free.', catches: ['Closes all streets between two places'] },
    { name: 'A single street', in: { n: 2, roads: [[1, 0, 4]] }, breaks: 'Going back through the same street. That is not allowed, so there is no round.', catches: ['Goes back the same way if nothing else is left'] },
    { name: 'No street at all', in: { n: 2, roads: [] }, breaks: 'Going wrong when the list is empty. Nobody gets to the lake.' },
    { name: 'The lake cannot be reached', in: { n: 5, roads: [[0, 1, 2], [1, 2, 3], [2, 0, 1], [3, 4, 2], [4, 3, 1]] }, breaks: 'Forgetting that there may be no way at all. The village has two parts here.' },
    { name: 'The first way blocks all others', in: { n: 6, roads: [[0, 1, 1], [1, 2, 1], [2, 5, 1], [0, 2, 4], [1, 5, 5]] }, breaks: 'Keeping the shortest way at any price. Then there is no second way, although a round of 11 exists.', catches: ['Keeps the shortest way and searches on the rest'] },
    { name: 'One street that everybody needs', in: { n: 6, roads: [[0, 1, 2], [1, 2, 3], [0, 2, 4], [2, 3, 1], [3, 4, 2], [4, 5, 2], [3, 5, 6]] }, breaks: 'Using the street from 2 to 3 twice. All ways go through it, so there is no round.', catches: ['Goes back the same way if nothing else is left'] },
    { name: 'Both ways meet at one place', in: { n: 5, roads: [[0, 1, 2], [1, 2, 2], [0, 2, 5], [2, 3, 1], [3, 4, 3], [4, 2, 2]] }, breaks: 'Forbidding places to be visited twice. Only the streets count, and both ways go over place 2.', catches: ['Visits no place twice'] },
    { name: 'Streets of length 0', in: { n: 5, roads: [[0, 1, 0], [1, 2, 0], [2, 4, 0], [0, 2, 3], [1, 3, 0], [3, 4, 2], [4, 0, 9]] }, breaks: 'Taking a length of 0 for “no street”. Here the best way there costs nothing.', catches: ['Keeps the shortest way and searches on the rest'] },
    { name: 'Two stretches are taken back', in: { n: 8, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 7, 1], [0, 2, 5], [1, 5, 2], [5, 4, 4], [3, 7, 6]] }, breaks: 'Forgetting that a street which is taken back gives its length back. Here this happens with two streets, in two places.', catches: ['Takes a street back for nothing', 'Keeps the shortest way and searches on the rest'] },
    { name: 'Middle size, by chance', size: 120, make: (r, m) => strip(r, m, 1000), breaks: 'Trying every way there. With 60 places there are already more than a billion of them.', catches: ['every-way-there', 'Keeps the shortest way and searches on the rest', 'Walks a street once in each direction'] },
    { name: 'Largest size, by chance', size: 80000, make: (r, m) => strip(r, m, 1000000), breaks: 'Adding up in 32 bits, or searching in rounds over all streets. The best way has more than 20,000 streets here.', catches: ['every-way-there', 'take-back-in-rounds', 'Adds up in 32 bits', 'Keeps the shortest way and searches on the rest', 'Takes a street back for nothing'] },
    { name: 'Largest size, one long line', size: 79998, make: (r, m) => doubled(r, m, 1000000), want: ({ roads }) => roads.reduce((sum, x) => sum + x[2], 0), breaks: 'Searching in rounds over all streets. The list begins at the lake, so each round gets only one place further.', catches: ['every-way-there', 'take-back-in-rounds', 'Adds up in 32 bits', 'Closes all streets between two places'] },
    { name: 'Largest size, the last street is alone', size: 79997, make: (r, m) => { const { n, roads } = doubled(r, m - 1, 1000); return n < 40000 ? { n: n + 1, roads: [[n, n - 1, 5], ...roads] } : { n, roads: roads.slice(1) } }, want: () => -1, breaks: 'Searching in rounds, and noticing only at the very end that there is no round. One single street leads to the lake.', catches: ['every-way-there', 'take-back-in-rounds', 'Goes back the same way if nothing else is left'] },
    { name: 'Largest size, all through the middle', size: 80000, make: (r, m) => { const n = Math.min(40000, (m >> 1) + 2); return { n, roads: r.shuffle([...range(1, n - 1).map((v) => [0, v, r.int(1, 1000000)]), ...range(1, n - 1).map((v) => [v, n - 1, r.int(1, 1000000)]), ...range(0, m - 2 * (n - 2)).map(() => [r.int(1, n - 2), 0, r.int(1, 1000000)])]) } }, breaks: 'Trying every way there. Nearly 40,000 ways lead over one place in between, and each of them needs a search of its own.', catches: ['every-way-there'] },
    { name: 'Longest round', size: 79998, make: (r, m) => { const { n, roads } = doubled(r, m, 1); return { n, roads: roads.map(([a, b]) => [b, a, 1000000]) } }, want: ({ roads }) => 1000000 * roads.length, breaks: 'Too small a number for infinity, or a sum in 32 bits. The round is 79,998,000,000 long.', catches: ['every-way-there', 'take-back-in-rounds', 'Adds up in 32 bits'] },
  ],
  random(r, n) {
    if (n) return strip(r, n, 1000000)
    const few = r.int(3, 6), pairs = range(0, few).flatMap((a) => range(0, few).flatMap((b) => (a === b ? [] : [[a, b]])))
    return { n: few, roads: r.shuffle(pairs).slice(0, r.int(few, 10)).map(([a, b]) => [a, b, r.int(0, 9)]) }
  },
  worst: (m) => ({ n: (m >> 1) + 1, roads: range(0, 2 * (m >> 1)).map((i) => { const v = (m >> 1) - 1 - (i >> 1); return [v, v + 1, 1 + (i * 7919) % 1000] }) }),

  approaches: [
    {
      id: 'every-way-there',
      name: 'Try every way there, search the way back',
      time: 'O(w · m log n)', space: 'O(n + m)',
      growth: false,
      cost: 'w is the number of ways from the school to the lake that visit no place twice. On a map with 60 places there can be more than a billion, and for each of them a whole search follows.',
      idea: [
        'Walk on from place to place, street by street, and never to a place that is already on the way. When nothing is left to try, go one step back.',
        'Each time you stand at the lake, close the streets of this way. Then search the shortest way through all other streets with Dijkstra’s algorithm. Keep the lowest sum.',
      ],
      right: 'A way there that visits a place twice can be cut short, and the way back stays as it is. So it is enough to try ways without such a loop. For each of them the best way back is the shortest one on the streets that are left, because every street can be walked both ways.',
      use: 'For a handful of places, and to check a faster program.',
      views: { roads: LABEL },
      *steps({ n, roads }) {
        const goal = n - 1, arrows = arrowsOf(roads), way = [], on = [0], next = [0], flat = Array(n).fill(0)
        const draw = (at, say, vars, paths = {}) => ({ at, say, vars, roads: picture(n, roads, { tone: { now: [0], good: [goal] }, paths }) })
        let best = Infinity, count = 0
        yield draw('begin', `Try all ways from 0 to ${goal} that visit no place twice.`, { best: 'none' })
        while (on.length) {
          const a = on.at(-1), j = a === goal ? -1 : arrows.findIndex((x, i) => i >= next.at(-1) && x[0] === a && !on.includes(x[1]))
          if (a === goal) {
            count++
            const length = way.reduce((sum, i) => sum + arrows[i][2], 0), left = arrows.map((x, i) => (way.includes(i) || way.includes(i ^ 1) ? [x[0], x[1], Infinity] : x)), { far, by } = search(n, left, flat)
            const found = far[goal] < Infinity, sum = length + far[goal], better = sum < best
            best = Math.min(best, sum)
            if (count <= 30) yield draw(['there', 'rest'], `There over ${places(arrows, way)} with ${length}. ${found ? `The best way back on the other streets has ${far[goal]}, together ${sum}.${better ? ' That is the best so far.' : ''}` : 'The other streets leave no way back.'}`, { best: best < Infinity ? best : 'none' }, { now: ends(arrows, way), [better ? 'good' : 'pair']: found ? ends(arrows, wayTo(arrows, by, goal)) : [] })
          }
          if (j < 0) { on.pop(); next.pop(); way.pop() } else { next[next.length - 1] = j + 1; way.push(j); on.push(arrows[j][1]); next.push(0) }
        }
        yield draw('end', `${count === 0 ? 'There is no way to the lake' : count === 1 ? 'That was the only way there' : `All ${count} ways have been tried`}. ${best < Infinity ? `The shortest round has ${best}.` : 'No round was found: -1.'}`, { best: best < Infinity ? best : 'none' })
        return best < Infinity ? best : -1
      },
      code: {
        python: `
import heapq

def rest(near, used):
    far = [float("inf")] * len(near)
    far[0] = 0
    heap = [(0, 0)]
    while heap:
        length, a = heapq.heappop(heap)
        if length > far[a]:
            continue
        for b, more, i in near[a]:
            if not used[i] and length + more < far[b]:
                far[b] = length + more
                heapq.heappush(heap, (far[b], b))
    return far[-1]

def shortest_round(n, roads):
    near = [[] for _ in range(n)]
    for i, (a, b, length) in enumerate(roads):
        near[a].append((b, length, i))
        near[b].append((a, length, i))
    used, visited, best = [False] * len(roads), [False] * n, float("inf")   #@ begin
    places, turn, way, there = [0], [0], [], 0       #@ begin
    visited[0] = True                                #@ begin
    while places:
        a = places[-1]
        if a == n - 1:
            best = min(best, there + rest(near, used))   #@ rest
        if a == n - 1 or turn[-1] == len(near[a]):
            visited[places.pop()] = False
            turn.pop()
            if way:
                i = way.pop()
                used[i] = False
                there -= roads[i][2]
            continue
        b, length, i = near[a][turn[-1]]
        turn[-1] += 1
        if not visited[b]:
            visited[b] = used[i] = True              #@ there
            there += length                          #@ there
            places.append(b)                         #@ there
            turn.append(0)
            way.append(i)
    return best if best < float("inf") else -1       #@ end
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

function rest(near, used) {
  const far = near.map(() => Infinity), heap = [[0, 0]];
  far[0] = 0;
  while (heap.length) {
    const [length, a] = takeShortest(heap);
    if (length > far[a]) continue;
    for (const [b, more, i] of near[a]) {
      if (used[i] || length + more >= far[b]) continue;
      far[b] = length + more;
      add(heap, [far[b], b]);
    }
  }
  return far[near.length - 1];
}

function shortestRound(n, roads) {
  const near = Array.from({ length: n }, () => []);
  roads.forEach(([a, b, length], i) => {
    near[a].push([b, length, i]);
    near[b].push([a, length, i]);
  });
  const used = roads.map(() => false), visited = Array(n).fill(false);   //@ begin
  const places = [0], turn = [0], way = [];          //@ begin
  let best = Infinity, there = 0;                    //@ begin
  visited[0] = true;                                 //@ begin
  while (places.length) {
    const a = places.at(-1);
    if (a === n - 1) best = Math.min(best, there + rest(near, used));   //@ rest
    if (a === n - 1 || turn.at(-1) === near[a].length) {
      visited[places.pop()] = false;
      turn.pop();
      if (way.length) {
        const i = way.pop();
        used[i] = false;
        there -= roads[i][2];
      }
      continue;
    }
    const [b, length, i] = near[a][turn[turn.length - 1]++];
    if (visited[b]) continue;
    visited[b] = used[i] = true;                     //@ there
    there += length;                                 //@ there
    places.push(b);                                  //@ there
    turn.push(0);
    way.push(i);
  }
  return best < Infinity ? best : -1;                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;

  static long rest(List<List<int[]>> near, boolean[] used) {
    long[] far = new long[near.size()];
    Arrays.fill(far, FAR);
    far[0] = 0;
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, 0});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int a = (int) top[1];
      if (top[0] > far[a]) continue;
      for (int[] road : near.get(a)) {
        if (used[road[2]] || top[0] + road[1] >= far[road[0]]) continue;
        far[road[0]] = top[0] + road[1];
        heap.add(new long[] {far[road[0]], road[0]});
      }
    }
    return far[far.length - 1];
  }

  static long shortestRound(int n, int[][] roads) {
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      near.get(roads[i][0]).add(new int[] {roads[i][1], roads[i][2], i});
      near.get(roads[i][1]).add(new int[] {roads[i][0], roads[i][2], i});
    }
    boolean[] used = new boolean[roads.length], visited = new boolean[n];   //@ begin
    int[] places = new int[n], turn = new int[n], way = new int[n];   //@ begin
    long best = FAR, there = 0;                      //@ begin
    int top = 0;                                     //@ begin
    visited[0] = true;                               //@ begin
    while (top >= 0) {
      int a = places[top];
      if (a == n - 1) best = Math.min(best, there + rest(near, used));   //@ rest
      if (a == n - 1 || turn[top] == near.get(a).size()) {
        visited[a] = false;
        if (top > 0) {
          used[way[top]] = false;
          there -= roads[way[top]][2];
        }
        top--;
        continue;
      }
      int[] road = near.get(a).get(turn[top]++);
      if (visited[road[0]]) continue;
      visited[road[0]] = used[road[2]] = true;       //@ there
      there += road[1];                              //@ there
      places[++top] = road[0];                       //@ there
      turn[top] = 0;
      way[top] = road[2];
    }
    return best < FAR ? best : -1;                   //@ end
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

const long long FAR = LLONG_MAX / 4;
struct Road { int to, length, id; };

long long rest(const vector<vector<Road>>& near, const vector<char>& used) {
  vector<long long> far(near.size(), FAR);
  far[0] = 0;
  using Entry = pair<long long, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  heap.push({0, 0});
  while (!heap.empty()) {
    auto [length, a] = heap.top();
    heap.pop();
    if (length > far[a]) continue;
    for (const Road& road : near[a]) {
      if (used[road.id] || length + road.length >= far[road.to]) continue;
      far[road.to] = length + road.length;
      heap.push({far[road.to], road.to});
    }
  }
  return far.back();
}

long long shortestRound(int n, const vector<vector<int>>& roads) {
  vector<vector<Road>> near(n);
  for (int i = 0; i < (int)roads.size(); i++) {
    near[roads[i][0]].push_back({roads[i][1], roads[i][2], i});
    near[roads[i][1]].push_back({roads[i][0], roads[i][2], i});
  }
  vector<char> used(roads.size(), 0), visited(n, 0);   //@ begin
  vector<int> places = {0}, turn = {0}, way;         //@ begin
  long long best = FAR, there = 0;                   //@ begin
  visited[0] = 1;                                    //@ begin
  while (!places.empty()) {
    int a = places.back();
    if (a == n - 1) best = min(best, there + rest(near, used));   //@ rest
    if (a == n - 1 || turn.back() == (int)near[a].size()) {
      visited[a] = 0;
      places.pop_back();
      turn.pop_back();
      if (!way.empty()) {
        used[way.back()] = 0;
        there -= roads[way.back()][2];
        way.pop_back();
      }
      continue;
    }
    Road road = near[a][turn.back()++];
    if (visited[road.to]) continue;
    visited[road.to] = used[road.id] = 1;            //@ there
    there += road.length;                            //@ there
    places.push_back(road.to);                       //@ there
    turn.push_back(0);
    way.push_back(road.id);
  }
  return best < FAR ? best : -1;                     //@ end
}
`,
      },
    },
    {
      id: 'take-back-in-rounds',
      name: 'Let the second way take streets back',
      time: 'O(n · m)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of streets. A search in rounds looks at every street in both directions each time, and it can need as many rounds as there are places. With 40,000 places and 80,000 streets that is 6.4 billion looks.',
      idea: [
        'Find the shortest way first. If it does not belong to the best round, the second way has to repair that.',
        'Write each street as two arrows, one for each direction. After the first way, an arrow it has used is gone. The arrow against it stays, but now with its length **below 0**: whoever goes there takes the street back, and its length is paid back.',
        'Search the shortest second way with these arrows. Streets that were walked once in each direction drop out. The sum of both lengths is the answer.',
        'With lengths below 0 a place that is reached may still get better later. So go over all arrows in rounds, until a round changes nothing (Bellman and Ford).',
      ],
      right: [
        'Is what is left a round? Each way leaves a place as often as it comes to it, apart from the school and the lake. When a street drops out, it is one less to go and one less to come at both of its ends. So you can walk from the school until you reach the lake, and then once more on the other streets.',
        'Is it the shortest? Take the best round as two ways, and lay the first way over it, turned round. What they share drops out. The rest is one way from the school to the lake along the arrows we have, and perhaps some rings. A ring is never below 0: otherwise the first way could be made shorter with it. So the second way we search for is at most as long, and the sum is at most the best round.',
      ],
      use: 'When lengths below 0 occur anyway and the network is small. The idea of taking back is the one behind all programs for flows.',
      views: { roads: LABEL },
      *steps({ n, roads }) {
        const goal = n - 1, arrows = arrowsOf(roads)
        const rounds = () => {
          const far = Array(n).fill(Infinity), by = Array(n).fill(-1), log = []
          far[0] = 0
          for (let more = true; more;) { const better = new Set(); arrows.forEach(([a, b, x], j) => { if (far[a] + x < far[b]) { far[b] = far[a] + x; by[b] = j; better.add(b) } }); more = better.size > 0; log.push({ better: [...better].sort((a, b) => a - b), far: [...far] }) }
          return { far, by, log }
        }
        const draw = (at, say, vars, far, paths = {}, now = []) => ({ at, say, vars, roads: picture(n, roads, { notes: far.map((x) => (x < Infinity ? x : '')), tone: { now, good: now.includes(goal) ? [] : [goal] }, paths }) })
        const one = rounds(), first = one.far[goal]
        if (first === Infinity) { yield draw(['first', 'none'], `Search from 0 in rounds. The lake, place ${goal}, is never reached: -1.`, {}, one.far); return -1 }
        const way = wayTo(arrows, one.by, goal), used = ends(arrows, way)
        yield draw('first', `Search from 0 until a round changes nothing. The shortest way is ${places(arrows, way)} with ${first}.`, { first }, one.far, { good: used })
        for (const j of way) { arrows[j ^ 1][2] = -arrows[j][2]; arrows[j][2] = Infinity }
        yield draw('turn', `${way.length > 1 ? `These ${way.length} streets` : 'This street'} can now only be walked backwards, and then ${way.length > 1 ? 'their lengths are' : 'its length is'} taken off again.`, { first }, [], { kept: used })
        const two = rounds(), show = two.log.slice(0, 12)
        for (const [i, { better, far }] of show.entries()) yield draw('round', better.length ? `Round ${i + 1}: ${better.slice(0, 6).map((v) => `place ${v} is at ${far[v]}`).join(', ')}.` : `Round ${i + 1} changes nothing, so the search is over.`, { first }, far, { kept: used }, better)
        if (two.far[goal] === Infinity) { yield draw(['second', 'no'], 'There is no second way to the lake, so there is no round: -1.', { first }, two.far, { kept: used }); return -1 }
        const second = two.far[goal], next = wayTo(arrows, two.by, goal), back = next.filter((j) => way.includes(j ^ 1)), all = twoWays(arrows, way, next, goal)
        yield draw('second', `The second way is ${places(arrows, next)} with ${second}. ${back.length ? `It takes back ${list(back.map((j) => `${arrows[j][0]}-${arrows[j][1]}`))}.` : 'It takes nothing back.'}`, { first, second }, two.far, { kept: used.filter((_, i) => !back.includes(way[i] ^ 1)), now: ends(arrows, next.filter((j) => !back.includes(j))), bad: ends(arrows, back) })
        yield draw('end', `What is left is a round: ${places(arrows, all[0])} and ${places(arrows, all[1])}. It is ${first} + ${second} = ${first + second} long.`, { first, second }, [], { good: ends(arrows, all[0]), pair: ends(arrows, all[1]) })
        return first + second
      },
      code: {
        python: `
def search(n, arrows, lengths):
    far, by, better = [float("inf")] * n, [-1] * n, True
    far[0] = 0
    while better:
        better = False                               #@ round
        for j, (a, b) in enumerate(arrows):
            if far[a] + lengths[j] < far[b]:         #@ round
                far[b] = far[a] + lengths[j]         #@ round
                by[b] = j
                better = True
    return far[-1], by

def shortest_round(n, roads):
    arrows, lengths = [], []
    for a, b, length in roads:
        arrows += [(a, b), (b, a)]
        lengths += [length, length]
    first, by = search(n, arrows, lengths)           #@ first
    if first == float("inf"):
        return -1                                    #@ none
    v = n - 1
    while v != 0:
        j = by[v]
        lengths[j ^ 1] = -lengths[j]                 #@ turn
        lengths[j] = float("inf")                    #@ turn
        v = arrows[j][0]
    second, _ = search(n, arrows, lengths)           #@ second
    if second == float("inf"):
        return -1                                    #@ no
    return first + second                            #@ end
`,
        js: `
function search(n, arrows, lengths) {
  const far = Array(n).fill(Infinity), by = Array(n).fill(-1);
  far[0] = 0;
  let better = true;
  while (better) {
    better = false;                                  //@ round
    for (let j = 0; j < arrows.length; j++) {
      const a = arrows[j][0], b = arrows[j][1];
      if (far[a] + lengths[j] >= far[b]) continue;   //@ round
      far[b] = far[a] + lengths[j];                  //@ round
      by[b] = j;
      better = true;
    }
  }
  return [far[n - 1], by];
}

function shortestRound(n, roads) {
  const arrows = [], lengths = [];
  for (const [a, b, length] of roads) {
    arrows.push([a, b], [b, a]);
    lengths.push(length, length);
  }
  const [first, by] = search(n, arrows, lengths);    //@ first
  if (first === Infinity) return -1;                 //@ none
  for (let v = n - 1; v !== 0; v = arrows[by[v]][0]) {
    const j = by[v];
    lengths[j ^ 1] = -lengths[j];                    //@ turn
    lengths[j] = Infinity;                           //@ turn
  }
  const [second] = search(n, arrows, lengths);       //@ second
  if (second === Infinity) return -1;                //@ no
  return first + second;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;

  static long search(int n, int[][] arrows, long[] lengths, int[] by) {
    long[] far = new long[n];
    Arrays.fill(far, FAR);
    far[0] = 0;
    boolean better = true;
    while (better) {
      better = false;                                //@ round
      for (int j = 0; j < arrows.length; j++) {
        int a = arrows[j][0], b = arrows[j][1];
        if (far[a] == FAR || far[a] + lengths[j] >= far[b]) continue;   //@ round
        far[b] = far[a] + lengths[j];                //@ round
        by[b] = j;
        better = true;
      }
    }
    return far[n - 1];
  }

  static long shortestRound(int n, int[][] roads) {
    int[][] arrows = new int[2 * roads.length][];
    long[] lengths = new long[2 * roads.length];
    for (int i = 0; i < roads.length; i++) {
      arrows[2 * i] = new int[] {roads[i][0], roads[i][1]};
      arrows[2 * i + 1] = new int[] {roads[i][1], roads[i][0]};
      lengths[2 * i] = lengths[2 * i + 1] = roads[i][2];
    }
    int[] by = new int[n];
    long first = search(n, arrows, lengths, by);     //@ first
    if (first == FAR) return -1;                     //@ none
    for (int v = n - 1; v != 0; v = arrows[by[v]][0]) {
      int j = by[v];
      lengths[j ^ 1] = -lengths[j];                  //@ turn
      lengths[j] = FAR;                              //@ turn
    }
    long second = search(n, arrows, lengths, new int[n]);   //@ second
    if (second == FAR) return -1;                    //@ no
    return first + second;                           //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <utility>
#include <vector>
using namespace std;

const long long FAR = LLONG_MAX / 4;

long long search(int n, const vector<pair<int, int>>& arrows,
                 const vector<long long>& lengths, vector<int>& by) {
  vector<long long> far(n, FAR);
  far[0] = 0;
  bool better = true;
  while (better) {
    better = false;                                  //@ round
    for (int j = 0; j < (int)arrows.size(); j++) {
      auto [a, b] = arrows[j];
      if (far[a] == FAR || far[a] + lengths[j] >= far[b]) continue;   //@ round
      far[b] = far[a] + lengths[j];                  //@ round
      by[b] = j;
      better = true;
    }
  }
  return far[n - 1];
}

long long shortestRound(int n, const vector<vector<int>>& roads) {
  vector<pair<int, int>> arrows;
  vector<long long> lengths;
  for (const auto& road : roads) {
    arrows.push_back({road[0], road[1]});
    arrows.push_back({road[1], road[0]});
    lengths.insert(lengths.end(), 2, road[2]);
  }
  vector<int> by(n, -1), unused(n, -1);
  long long first = search(n, arrows, lengths, by);   //@ first
  if (first == FAR) return -1;                       //@ none
  for (int v = n - 1; v != 0; v = arrows[by[v]].first) {
    int j = by[v];
    lengths[j ^ 1] = -lengths[j];                    //@ turn
    lengths[j] = FAR;                                //@ turn
  }
  long long second = search(n, arrows, lengths, unused);   //@ second
  if (second == FAR) return -1;                      //@ no
  return first + second;                             //@ end
}
`,
      },
    },
    {
      id: 'count-only-detours',
      name: 'Count only the detours, search twice',
      time: 'O(m log n)', space: 'O(n + m)',
      cost: 'Two searches with a heap. Each looks at every street at most twice, once from either end.',
      idea: [
        'Lengths below 0 are in the way of Dijkstra’s algorithm. But the first search has given something useful: `first[v]`, the shortest length from the school to each place.',
        'So do not count the length of a move from `a` to `b`, but only its **detour**: `first[a] + length - first[b]`. That is how much longer it is to come to `b` over `a`. It is never below 0.',
        'And the streets to take back? They lie on a shortest way, so `first[a] + length` is exactly `first[b]`. Turned round, this is `first[b] - length - first[a]`, and that is 0.',
        'Now Dijkstra’s algorithm works for the second search too. The detours of a whole way add up to its length minus `first[goal]`. So the answer is twice the first length plus the detour to the lake.',
      ],
      right: [
        'Along a way from the school to the lake each `first` in the middle is added once and taken off once. What remains is the real length minus `first[goal]`, the same for every way. So the way with the smallest detour is also the shortest.',
        'That taking back gives the best round is the same as in the way before: what two ways share in opposite directions drops out, the rest is a round, and no better one can hide behind a ring, as no ring is below 0.',
      ],
      use: 'For a second line that must not fail together with the first, such as power, data or water. With a third search and new distances it gives three ways, and so on.',
      views: { roads: LABEL },
      *steps({ n, roads }) {
        const goal = n - 1, arrows = arrowsOf(roads), flat = Array(n).fill(0)
        const draw = (at, say, vars, notes, paths = {}, tone = {}) => ({ at, say, vars, roads: picture(n, roads, { notes: notes.map((x) => (x < Infinity ? x : '')), tone, paths }) })
        const one = search(n, arrows, flat), first = one.far[goal]
        if (first === Infinity) { yield draw(['first', 'none'], `Search from 0. The lake, place ${goal}, cannot be reached: -1.`, {}, one.far, {}, { bad: [goal] }); return -1 }
        const way = wayTo(arrows, one.by, goal), used = ends(arrows, way)
        yield draw('first', `Search from 0. Each place shows its shortest length, and the lake has ${first}. The way is ${places(arrows, way)}.`, { first }, one.far, { good: used }, { good: [goal] })
        for (const j of way) { arrows[j ^ 1][2] = -arrows[j][2]; arrows[j][2] = Infinity }
        yield draw('turn', `${way.length > 1 ? `These ${way.length} streets` : 'This street'} may only be walked backwards now, and that is no detour. From here on each place shows its detour.`, { first }, flat.map((_, v) => (v ? Infinity : 0)), { kept: used })
        const log = [], two = search(n, arrows, one.far, (x) => log.push(x)), done = []
        for (const { a, better, far, by } of log) {
          done.push(a)
          if (log.length > 14 && !better.length) continue
          const text = better.slice(0, 3).map((b) => { const x = arrows[by[b]][2]; return x < 0 || (x === 0 && way.includes(by[b] ^ 1)) ? `back to ${b} for nothing` : `to ${b} with ${one.far[a]} + ${x} - ${one.far[b]} = ${one.far[a] + x - one.far[b]} more` })
          yield draw(['second', 'detour'], `Place ${a}, detour ${far[a]}: ${better.length ? `${text.join(', ')}.` : 'nothing gets better from here.'}`, { first }, far, { kept: used, now: better.map((b) => [a, b]) }, { now: [a], good: done.filter((v) => v !== a) })
        }
        const more = two.far[goal]
        if (more === Infinity) { yield draw('no', 'The second search never comes to the lake. There is no round: -1.', { first }, two.far, { kept: used }, { bad: [goal] }); return -1 }
        const next = wayTo(arrows, two.by, goal), back = next.filter((j) => way.includes(j ^ 1)), all = twoWays(arrows, way, next, goal)
        yield draw('second', `The second way is ${places(arrows, next)}, with a detour of ${more}. ${back.length ? `It takes back ${list(back.map((j) => `${arrows[j][0]}-${arrows[j][1]}`))}.` : 'It takes nothing back.'}`, { first, more }, two.far, { kept: used.filter((_, i) => !back.includes(way[i] ^ 1)), now: ends(arrows, next.filter((j) => !back.includes(j))), bad: ends(arrows, back) }, { good: [goal] })
        yield draw('end', `The round is ${places(arrows, all[0])} and ${places(arrows, all[1])}. Its length is ${first} + ${first} + ${more} = ${2 * first + more}.`, { first, more }, [], { good: ends(arrows, all[0]), pair: ends(arrows, all[1]) })
        return 2 * first + more
      },
      code: {
        python: `
import heapq

def search(n, out, to, lengths, height):
    far, by = [float("inf")] * n, [-1] * n
    far[0] = 0
    heap = [(0, 0)]
    while heap:
        detour, a = heapq.heappop(heap)
        if detour > far[a]:
            continue
        for j in out[a]:
            b = to[j]
            ahead = detour + height[a] + lengths[j] - height[b]   #@ detour
            if ahead < far[b]:
                far[b], by[b] = ahead, j
                heapq.heappush(heap, (ahead, b))
    return far, by

def shortest_round(n, roads):
    out, to, lengths, goal = [[] for _ in range(n)], [], [], n - 1
    for a, b, length in roads:
        out[a].append(len(to))
        out[b].append(len(to) + 1)
        to += [b, a]
        lengths += [length, length]

    first, by = search(n, out, to, lengths, [0] * n)   #@ first
    if first[goal] == float("inf"):
        return -1                                    #@ none
    v = goal
    while v != 0:
        j = by[v]
        lengths[j ^ 1] = -lengths[j]                 #@ turn
        lengths[j] = float("inf")                    #@ turn
        v = to[j ^ 1]
    more, _ = search(n, out, to, lengths, first)     #@ second
    if more[goal] == float("inf"):
        return -1                                    #@ no
    return 2 * first[goal] + more[goal]              #@ end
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

function search(n, out, to, lengths, height) {
  const far = Array(n).fill(Infinity), by = Array(n).fill(-1), heap = [[0, 0]];
  far[0] = 0;
  while (heap.length) {
    const [detour, a] = takeShortest(heap);
    if (detour > far[a]) continue;
    for (const j of out[a]) {
      if (lengths[j] === Infinity) continue;
      const b = to[j];
      const ahead = detour + height[a] + lengths[j] - height[b];   //@ detour
      if (ahead >= far[b]) continue;
      far[b] = ahead;
      by[b] = j;
      add(heap, [ahead, b]);
    }
  }
  return [far, by];
}

function shortestRound(n, roads) {
  const out = Array.from({ length: n }, () => []), to = [], lengths = [], goal = n - 1;
  for (const [a, b, length] of roads) {
    out[a].push(to.length);
    out[b].push(to.length + 1);
    to.push(b, a);
    lengths.push(length, length);
  }

  const [first, by] = search(n, out, to, lengths, Array(n).fill(0));   //@ first
  if (first[goal] === Infinity) return -1;           //@ none
  for (let v = goal; v !== 0; v = to[by[v] ^ 1]) {
    const j = by[v];
    lengths[j ^ 1] = -lengths[j];                    //@ turn
    lengths[j] = Infinity;                           //@ turn
  }
  const [more] = search(n, out, to, lengths, first);   //@ second
  if (more[goal] === Infinity) return -1;            //@ no
  return 2 * first[goal] + more[goal];               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;
  static List<List<Integer>> out;
  static int[] to, by;
  static long[] lengths;

  static long[] search(int n, long[] height) {
    long[] far = new long[n];
    Arrays.fill(far, FAR);
    far[0] = 0;
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, 0});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int a = (int) top[1];
      if (top[0] > far[a]) continue;
      for (int j : out.get(a)) {
        if (lengths[j] == FAR) continue;
        int b = to[j];
        long ahead = top[0] + height[a] + lengths[j] - height[b];   //@ detour
        if (ahead >= far[b]) continue;
        far[b] = ahead;
        by[b] = j;
        heap.add(new long[] {ahead, b});
      }
    }
    return far;
  }

  static long shortestRound(int n, int[][] roads) {
    int goal = n - 1;
    out = new ArrayList<>();
    for (int v = 0; v < n; v++) out.add(new ArrayList<>());
    to = new int[2 * roads.length];
    by = new int[n];
    lengths = new long[2 * roads.length];
    for (int i = 0; i < roads.length; i++) {
      out.get(roads[i][0]).add(2 * i);
      out.get(roads[i][1]).add(2 * i + 1);
      to[2 * i] = roads[i][1];
      to[2 * i + 1] = roads[i][0];
      lengths[2 * i] = lengths[2 * i + 1] = roads[i][2];
    }

    long[] first = search(n, new long[n]);           //@ first
    if (first[goal] == FAR) return -1;               //@ none
    for (int v = goal; v != 0; v = to[by[v] ^ 1]) {
      int j = by[v];
      lengths[j ^ 1] = -lengths[j];                  //@ turn
      lengths[j] = FAR;                              //@ turn
    }
    long[] more = search(n, first);                  //@ second
    if (more[goal] == FAR) return -1;                //@ no
    return 2 * first[goal] + more[goal];             //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

const long long FAR = LLONG_MAX / 4;
using Lengths = vector<long long>;

Lengths search(const vector<vector<int>>& out, const vector<int>& to,
               const Lengths& lengths, const Lengths& height, vector<int>& by) {
  Lengths far(out.size(), FAR);
  far[0] = 0;
  using Entry = pair<long long, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  heap.push({0, 0});
  while (!heap.empty()) {
    auto [detour, a] = heap.top();
    heap.pop();
    if (detour > far[a]) continue;
    for (int j : out[a]) {
      if (lengths[j] == FAR) continue;
      int b = to[j];
      long long ahead = detour + height[a] + lengths[j] - height[b];   //@ detour
      if (ahead >= far[b]) continue;
      far[b] = ahead;
      by[b] = j;
      heap.push({ahead, b});
    }
  }
  return far;
}

long long shortestRound(int n, const vector<vector<int>>& roads) {
  vector<vector<int>> out(n);
  vector<int> to, by(n, -1), unused(n, -1);
  Lengths lengths;
  int goal = n - 1;
  for (const auto& road : roads) {
    out[road[0]].push_back(to.size());
    out[road[1]].push_back(to.size() + 1);
    to.push_back(road[1]);
    to.push_back(road[0]);
    lengths.insert(lengths.end(), 2, road[2]);
  }

  Lengths first = search(out, to, lengths, Lengths(n, 0), by);   //@ first
  if (first[goal] == FAR) return -1;                 //@ none
  for (int v = goal; v != 0; v = to[by[v] ^ 1]) {
    int j = by[v];
    lengths[j ^ 1] = -lengths[j];                    //@ turn
    lengths[j] = FAR;                                //@ turn
  }
  Lengths more = search(out, to, lengths, first, unused);   //@ second
  if (more[goal] == FAR) return -1;                  //@ no
  return 2 * first[goal] + more[goal];               //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Keeps the shortest way and searches on the rest', js: changed({ ...PLAIN, back: 'Infinity' }) },
    { name: 'Walks a street once in each direction', js: changed({ ...PLAIN, back: 'x' }) },
    { name: 'Takes a street back for nothing', js: changed({ ...PLAIN, back: '0' }) },
    { name: 'Goes back the same way if nothing else is left', js: changed({ none: '2 * one.far[goal]' }) },
    { name: 'Visits no place twice', js: changed({ nodes: '2 * n', start: '1', goal: '2 * n - 2', link: 'if (!to.length) for (let v = 0; v < n; v++) pair(2 * v, 2 * v + 1, 0, Infinity); pair(2 * a + 1, 2 * b, x, Infinity); pair(2 * b + 1, 2 * a, x, Infinity);' }) },
    { name: 'Closes all streets between two places', js: changed({ more: 'for (const i of out[v]) if (to[i] === to[j ^ 1]) len[i] = len[i ^ 1] = Infinity;' }) },
    { name: 'Adds up in 32 bits', js: changed({ total: '(2 * one.far[goal] + two.far[goal]) | 0' }) },
  ],
  mistakes: [
    { title: 'Keeping the shortest way at any price', text: 'The shortest way can lie across the village so that it blocks every good second one. Then the shortest way on the rest is too long, or there is none. The second way has to be able to change the first.', wrong: 'Keeps the shortest way and searches on the rest', shows: { n: 4, roads: [[0, 1, 1], [1, 2, 2], [2, 3, 1], [0, 2, 5], [1, 3, 6]] } },
    { title: 'Giving the way back no credit', text: 'If the second way walks a street of the first one backwards, this street is not used at all in the end. So its length has to be **taken off**. Counting 0 for it is not enough, as the first way has already paid.', wrong: 'Takes a street back for nothing', shows: { n: 4, roads: [[1, 0, 2], [2, 1, 3], [3, 2, 1], [2, 0, 7], [3, 1, 6]] } },
    { title: 'Using a street in both directions', text: 'Two arrows for a street are a good picture, but only one of them may be used. If the second way pays the full length for the arrow against the first way, the children see the same windows twice.', wrong: 'Walks a street once in each direction', shows: { n: 4, roads: [[0, 1, 1], [1, 2, 1], [3, 2, 1], [0, 2, 3], [1, 3, 3]] } },
    { title: 'Closing places instead of streets', text: 'Both ways may cross at a square as often as they like. Whoever removes the places of the first way, or splits each place in two, solves another task and finds too long a round or none.', wrong: 'Visits no place twice', shows: { n: 3, roads: [[0, 1, 2], [1, 0, 3], [1, 2, 4], [2, 1, 1]] } },
  ],
  questions: [
    { q: 'What changes if the streets are one-way?', a: 'Nothing in the method. Each street is one arrow then, and the arrow against it exists only after the first way has used it. But the result is two ways from the school to the lake. For a way back you would need arrows that lead back.' },
    { q: 'What if no place may be visited twice either?', a: 'Cut each place into an entrance and an exit, and join them by one arrow of length 0. Every street leads from an exit to an entrance. Two ways that share no arrow then share no place either.' },
    { q: 'Why does the first search go to all places and not stop at the lake?', a: 'The second search needs `first` for every place it can come to. If you stop early, use the length of the lake for all places that were not finished. Then no detour falls below 0 either.' },
    { q: 'Can I get the two ways themselves?', a: 'Yes. Mark the streets of both ways and remove those that were walked in both directions. Then go from the school along the marks until you reach the lake, and do the same again with what is left.' },
    { q: 'Would it help to search the pair of ways at once?', a: 'You could go from pair of places to pair of places, one way at each. But to know which streets are used already, you would need the whole past. Taking back avoids that question.' },
  ],
  related: ['if-one-road-of-the-best-way-is-closed', 'second-shortest-way', 'ways-that-share-no-road', 'best-new-link-for-safety', 'two-ways-that-share-no-node', 'shortest-path-with-negative-lengths'],
}
