const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[0, 1, 2], [1, 2, 3], [0, 2, 6], [2, 4, 1], [1, 4, 5], [2, 1, 2], [4, 3, 2], [3, 4, 4]]
const spots = (tracks) => (String(tracks.map((x) => x.slice(0, 2))) === String(FIRST.map((x) => x.slice(0, 2))) ? { pos: [[0, 0.8], [1.2, 0], [1.2, 1.6], [3.6, 0.8], [2.4, 0.8]] } : {})
const picture = (n, tracks, more = {}) => ({ nodes: range(0, n), edges: tracks, ...spots(tracks), ...more })
const pairs = (walk) => walk.slice(1).map((x, i) => [walk[i], x])
// What is left to the goal from each place, and the track taken first
function measure(n, tracks, goal) {
  const rest = Array(n).fill(Infinity), first = Array(n).fill(-1)
  rest[goal] = 0
  for (let more = true; more;) { more = false; tracks.forEach(([a, b, x], i) => { if (rest[b] + x < rest[a]) { rest[a] = rest[b] + x; first[a] = i; more = true } }) }
  return { rest, first, order: range(0, n).filter((v) => rest[v] < Infinity).sort((a, b) => rest[a] - rest[b] || a - b) }
}
const anyTracks = (r, n, m, most) => range(0, m).map(() => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, most)] })
// The best solution with some lines changed, for the wrong answers
const changed = ({ keep = 'true', later = 'wait(length, detours[node.to]);', copy = '{ ...a }', after = '', own = 'true', sum = 'length + node.extra' }) => `
function shortestTrips(n, tracks, start, goal, k) {
  const join = (a, b) => {
    if (!a || !b) return a || b;
    if (b.extra < a.extra) [a, b] = [b, a];
    const top = ${copy};
    top.right = join(a.right, b);
    if (!top.left || top.left.rank < top.right.rank) [top.left, top.right] = [top.right, top.left];
    top.rank = top.right ? top.right.rank + 1 : 1;
    return top;
  };
  const add = (heap, item) => { let i = heap.push(item) - 1; for (let up; i && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up]; heap[i] = item; };
  const take = (heap) => {
    const top = heap[0], last = heap.pop(), size = heap.length;
    let i = 0;
    if (size) { for (let kid; (kid = 2 * i + 1) < size; i = kid) { if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++; if (heap[kid][0] >= last[0]) break; heap[i] = heap[kid]; } heap[i] = last; }
    return top;
  };
  const best = new Map();
  for (const [a, b, x] of tracks) best.set(a * n + b, Math.min(x, best.get(a * n + b) ?? Infinity));
  tracks = tracks.filter(([a, b, x]) => ${keep});
  const out = Array.from({ length: n }, () => []), into = Array.from({ length: n }, () => []);
  tracks.forEach(([a, b], i) => { out[a].push(i); into[b].push(i); });
  const rest = Array(n).fill(Infinity), first = Array(n).fill(-1), order = [], heap = [[0, goal]];
  rest[goal] = 0;
  while (heap.length) {
    const [d, b] = take(heap);
    if (d > rest[b]) continue;
    order.push(b);
    for (const i of into[b]) { const a = tracks[i][0], x = d + tracks[i][2]; if (x < rest[a]) { rest[a] = x; first[a] = i; add(heap, [x, a]); } }
  }
  if (rest[start] === Infinity) return [];
  const detours = Array(n).fill(null);
  for (const v of order) {
    if (v !== goal) detours[v] = detours[tracks[first[v]][1]];
    for (const i of out[v]) { const [, b, x] = tracks[i]; if (i !== first[v] && rest[b] < Infinity && ${own}) detours[v] = join(detours[v], { extra: x + rest[b] - rest[v], to: b, left: null, right: null, rank: 1 }); }
  }
  let answer = [rest[start]];
  const waiting = [], wait = (length, node) => { if (node) add(waiting, [${sum}, node]); };
  wait(rest[start], detours[start]);
  while (waiting.length && answer.length < k) {
    const [length, node] = take(waiting);
    answer.push(length);
    wait(length - node.extra, node.left);
    wait(length - node.extra, node.right);
    ${later}
  }
  ${after}
  return answer;
}
`

export default {
  rank: 16021,
  title: 'The k shortest walks',
  known: ['Eppstein\'s algorithm', 'k shortest paths'],
  also: ['k shortest walks', 'k-th shortest path with repeated vertices', 'Eppstein k shortest paths'],
  level: 'very hard',
  sections: ['heaps', 'tree-techniques'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['shortest path', 'heap', 'tree', 'graph'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'A model railway shall show many different trips from the depot to the station, the shortest ones first. Loops are welcome. How long are the first k trips?',

  task: [
    'On a model railway `n` places, numbered from 0, are joined by one-way tracks. An entry `[a, b, length]` of `tracks` leads from place `a` to place `b`. The train shall show `k` different trips from `start` to `goal`, beginning with the shortest.',
    'A trip may come to a place or use a track as often as it likes. It may even run through `goal`, go round and end there later. Two trips are different if they don\'t use the same tracks in the same order. So two tracks side by side make two trips.',
    'Return the lengths of the `k` shortest trips, from the shortest to the longest. Different trips of the same length count one by one. If there are fewer than `k` trips, return the lengths of all of them.',
  ],
  call: {
    name: 'shortestTrips',
    takes: {
      n: { type: 'int', label: 'Places', min: 2, max: 20000, most: 6 },
      tracks: { type: 'int[][]', label: 'Tracks (from, to, length)', min: 0, max: 1000000, least: 0, upTo: 100000, most: 9 },
      start: { type: 'int', label: 'Start', min: 0, max: 19999, most: 5 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 19999, most: 5 },
      k: { type: 'int', label: 'Trips wanted (k)', min: 1, max: 50000, most: 8 },
    },
    gives: 'long[]',
    valid({ n, tracks, start, goal }) {
      if (start >= n || goal >= n) return `There is no place ${Math.max(start, goal)}. With ${n} places the last one is ${n - 1}.`
      if (start === goal) return 'Start and goal are two different places.'
      for (const track of tracks) {
        if (track.length !== 3) return 'Each track needs two places and a length, such as [0, 2, 15].'
        if (track[0] >= n || track[1] >= n) return `There is no place ${Math.max(track[0], track[1])}. With ${n} places the last one is ${n - 1}.`
        if (track[0] === track[1]) return 'A track leads to another place, not back to its own.'
        if (track[2] < 1) return 'A track has a length of at least 1.'
      }
    },
  },
  examples: [
    { in: { n: 5, tracks: FIRST, start: 0, goal: 4, k: 7 }, out: [6, 7, 7, 11, 12, 12, 12], why: 'The shortest trip is 0, 1, 2, 4 with 6. Then come 0, 2, 4 and 0, 1, 4 with 7 each. With 11 the train goes 0, 1, 2, 1, 2, 4. One of the trips with 12 runs through the goal: 0, 1, 2, 4, 3, 4.' },
    { in: { n: 4, tracks: [[0, 1, 3], [0, 1, 5], [1, 3, 2], [0, 2, 1], [2, 3, 9]], start: 0, goal: 3, k: 6 }, out: [5, 7, 10], why: 'Two tracks lead from 0 to 1, so there are two trips over 1 and one over 2. No loop makes more of them.' },
    { in: { n: 3, tracks: [[0, 1, 2], [1, 0, 3], [2, 1, 4]], start: 0, goal: 2, k: 3 }, out: [], why: 'No track leads to place 2.' },
  ],
  limits: [
    { is: '2 to 20,000 places' },
    { is: '0 to 100,000 tracks', so: 'Coming to each of 20,000 places up to 50,000 times is a billion visits. That is too slow.' },
    { is: '1 to 50,000 trips wanted', so: 'The list of trips never has to be written out track by track. Their lengths are enough.' },
    { is: 'A track is 1 to 1,000,000 long', met: ({ tracks }) => tracks.some((x) => x[2] === 1000000), so: 'A loop can be 20,000,000,000 long, and the last trip may take it 50,000 times. That needs 64 bits.' },
  ],
  hints: [
    'Measure from every place how far it is to the goal. What does it cost to leave the shortest way at one place and take another track?',
    'Every trip is the shortest way with a row of detours. If you know this row, you know the trip and its length.',
    'You have taken out a trip. Which trips come right after it? Either its last detour is replaced by the next dearer one, or one more detour is added.',
  ],
  asks: {
    views: { rails: { type: 'graph', label: 'places and one-way tracks', directed: true }, lengths: { type: 'row', label: 'lengths so far' } },
    *steps({ n, tracks }) {
      const draw = (say, walk, cells, tone = 'now') => ({ say, rails: picture(n, tracks, walk ? { tone: { [tone]: [...new Set(walk)] }, paths: { [tone]: pairs(walk) } } : { tone: { now: [0], good: [4] } }), lengths: { cells, tone: cells.length ? { now: [cells.length - 1] } : {} } })
      yield draw('The train starts at place 0, and the goal is place 4.', null, [])
      yield draw('The shortest trip is 0, 1, 2, 4: 2 + 3 + 1 = 6.', [0, 1, 2, 4], [6], 'good')
      yield draw('The trip 0, 2, 4 is 6 + 1 = 7 long.', [0, 2, 4], [6, 7])
      yield draw('So is 0, 1, 4 with 2 + 5. It is another trip, so 7 is written down twice.', [0, 1, 4], [6, 7, 7])
      yield draw('A loop between 1 and 2 is allowed: 0, 1, 2, 1, 2, 4 is 6 + 2 + 3 = 11.', [0, 1, 2, 1, 2, 4], [6, 7, 7, 11])
      yield draw('The trip may also go on from the goal and come back: 6 + 2 + 4 = 12.', [0, 1, 2, 4, 3, 4], [6, 7, 7, 11, 12])
      yield draw('Two more trips have 12: 0, 2, 1, 2, 4 and 0, 1, 2, 1, 4. That makes seven.', [0, 2, 1, 2, 4], [6, 7, 7, 11, 12, 12, 12])
    },
  },
  hidden: [
    { name: 'No track at all', in: { n: 2, tracks: [], start: 1, goal: 0, k: 1 }, breaks: 'Giving back a length although the train cannot leave place 1. The list is empty.' },
    { name: 'To and fro', in: { n: 2, tracks: [[0, 1, 4], [1, 0, 3]], start: 0, goal: 1, k: 4 }, breaks: 'Coming to each place only once. Every further trip runs the loop once more.', catches: ['Ends at the goal at once'] },
    { name: 'Two tracks of the same length', in: { n: 3, tracks: [[0, 1, 3], [0, 1, 3], [1, 2, 1]], start: 0, goal: 2, k: 5 }, breaks: 'Comparing trips by their places. The two tracks look alike, but they make two trips.', catches: ['Keeps one track between two places', 'Counts equal lengths once'] },
    { name: 'The goal in the middle', in: { n: 3, tracks: [[0, 1, 2], [1, 2, 3], [2, 1, 4]], start: 0, goal: 1, k: 3 }, breaks: 'Ending each trip where it meets the goal for the first time. It may go on to place 2 and return.', catches: ['Ends at the goal at once'] },
    { name: 'Two detours in one trip', in: { n: 3, tracks: [[0, 1, 1], [0, 1, 4], [1, 2, 1], [1, 2, 6]], start: 0, goal: 2, k: 4 }, breaks: 'Leaving the shortest way only once. The fourth trip takes the longer track both times.', catches: ['Takes one detour at most'] },
    { name: 'Only a single trip', in: { n: 3, tracks: [[0, 1, 5], [2, 0, 1]], start: 0, goal: 1, k: 8 }, breaks: 'Filling up the list to k numbers. There is one trip, so the list has one number.', catches: ['Fills the list up with -1'] },
    { name: 'A loop without a way out', in: { n: 5, tracks: [[0, 1, 2], [0, 2, 1], [1, 3, 2], [2, 4, 1], [4, 2, 1]], start: 0, goal: 3, k: 4 }, breaks: 'Turning off to where no way leads to the goal. From 2 and 4 the train never arrives.' },
    { name: 'The same detour from two places', in: { n: 4, tracks: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 9], [1, 3, 4], [3, 2, 2]], start: 1, goal: 3, k: 6 }, breaks: 'Changing a heap that other places use as well. Place 1 then knows a detour that starts at place 0.', catches: ['Changes shared heaps'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Taking each place up to k times. A few dozen trips are found while hundreds of thousands of visits go by.', catches: ['k-times', 'Changes shared heaps'] },
    { name: 'Largest size, all in a row', size: 100000, make: (r, m) => { const n = Math.min(20000, Math.max(3, Math.floor(m / 5))); return { n, tracks: [...range(0, n - 1).map((a) => [a, a + 1, r.int(1, 1000000)]), ...range(0, m - n + 1).map(() => { const a = r.int(0, n - 2); return [a, Math.min(n - 1, a + r.int(1, 3)), r.int(1, 1000000)] })].reverse(), start: 0, goal: n - 1, k: Math.min(50000, m) } }, breaks: 'Copying a whole heap for each place. A detour near the goal belongs to the heaps of almost all places.', catches: ['k-times', 'Takes one detour at most'] },
    { name: 'Largest size, side by side', size: 100000, make: (r, m) => ({ n: 2, tracks: r.list(m, () => [0, 1, r.int(1, 1000000)]), start: 0, goal: 1, k: Math.min(50000, Math.max(1, Math.floor(m / 2))) }), want: ({ tracks, k }) => tracks.map((x) => x[2]).sort((a, b) => a - b).slice(0, k), breaks: 'Keeping one track between two places. All tracks join the same two, and each one is a trip.', catches: ['Keeps one track between two places'] },
    { name: 'Largest size, the goal is cut off', size: 100000, make: (r, m) => { const n = Math.min(20000, Math.max(4, Math.floor(m / 5))); return { n, tracks: anyTracks(r, n - 1, m, 1000000), start: 0, goal: n - 1, k: Math.min(50000, m) } }, want: () => [], breaks: 'Searching on for trips that do not exist. No track leads to the goal, but there are loops without end.', catches: ['k-times'] },
    { name: 'Longest trips', size: 20000, make: (r, n) => ({ n, tracks: range(0, n).map((a) => [a, (a + 1) % n, 1000000]), start: n - 1, goal: n - 2, k: Math.min(50000, 3 * n) }), want: ({ n, k }) => range(0, k).map((i) => (n - 1 + i * n) * 1000000), breaks: 'Sums in 32 bits. Each further trip goes round a ring of 20,000,000,000 once more.', catches: ['k-times', 'Counts in 32 bits'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(20000, Math.max(3, Math.floor(n / 5))), start = r.int(0, size - 1); return { n: size, tracks: anyTracks(r, size, n, 1000000), start, goal: (start + r.int(1, size - 1)) % size, k: Math.min(50000, n) } }
    const few = r.int(3, 5), start = r.int(0, few - 1), goal = (start + r.int(1, few - 1)) % few, count = new Map(), tracks = [[start, goal, r.int(3, 9)], ...anyTracks(r, few, r.int(4, 8), 6)].filter(([a, b]) => { const key = Math.min(a, b) * few + Math.max(a, b); count.set(key, (count.get(key) ?? 0) + 1); return count.get(key) < 3 })
    return { n: few, tracks: r.shuffle(tracks), start, goal, k: r.int(3, 8) }
  },
  worst: (n) => ({ n: n + 1, tracks: range(0, n).flatMap((a) => [[a, a + 1, 2 + (a % 3)], [a + 1, a, 3 + (a % 2)]]), start: 0, goal: n, k: n }),

  approaches: [
    {
      id: 'k-times',
      name: 'Take each place up to k times',
      time: 'O(k · m · log(k · m))', space: 'O(k · m)', growth: false,
      cost: 'Before the k-th trip arrives, each place may have been taken k times, and each time all its tracks are tried. With 50,000 trips and 100,000 tracks that is 5 billion entries.',
      idea: [
        'Run the usual search with a heap, but do not stop at the first visit. When a place comes out of the heap for the second time, this is the second shortest trip to it, and so on.',
        'Each time the goal comes out, write its length down. No place is needed more than k times, so a place that has come out k times is not put in again.',
      ],
      right: 'The heap always gives the shortest of all trips that are open, and every longer trip grows out of a shorter one. So trips come out in the order of their lengths, each one once. Among the k shortest trips to the goal, none uses more than the k shortest trips to any place on the way: with k of them at hand, a later one only makes the whole longer.',
      use: 'For a small k. With k = 2 or 3 it is short and quick enough.',
      views: { rails: { type: 'graph', label: 'beside each place: how often it was taken', directed: true }, heap: { type: 'tree', label: 'heap of lengths, each above its place' }, lengths: { type: 'row', label: 'lengths so far' } },
      *steps({ n, tracks, start, goal, k }) {
        const near = range(0, n).map(() => []), taken = Array(n).fill(0), heap = [], answer = [], less = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1])
        for (const [a, b, x] of tracks) near[a].push([b, x])
        const push = (item) => { let i = heap.push(item) - 1; while (i && less(heap[i], heap[(i - 1) >> 1])) { [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]; i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && less(heap[kid + 1], heap[kid])) kid++; if (kid >= heap.length || !less(heap[kid], heap[i])) break; [heap[i], heap[kid]] = [heap[kid], heap[i]]; i = kid } } return top }
        const draw = (at, say, vars, tone, paths = {}) => ({ at, say, vars, rails: picture(n, tracks, { notes: taken.map((x) => (x ? `${x}x` : '')), tone, paths }), heap: heap.length ? { cells: heap.slice(0, 15).map((x) => x[0]), notes: Object.fromEntries(heap.slice(0, 15).map((x, i) => [i, `at ${x[1]}`])) } : { cells: ['-'], notes: { 0: 'empty' } }, lengths: { cells: [...answer], tone: {} } })
        push([0, start])
        yield draw('begin', `The trip without any track ends at place ${start}. It is the first entry.`, {}, { now: [start] })
        while (heap.length && answer.length < k) {
          const [length, a] = pop()
          if (++taken[a] > k) { yield draw(['take', 'enough'], `Place ${a} was taken ${k} times already. This entry is not needed.`, { length, a }, { bad: [a] }); continue }
          if (a === goal) answer.push(length)
          const next = near[a].filter(([b]) => taken[b] < k)
          for (const [b, x] of next) push([length + x, b])
          yield draw(['take', ...(a === goal ? ['arrive'] : []), 'go'], `${a === goal ? `The goal at length ${length}. That is trip number ${answer.length}.` : `Place ${a} at length ${length}, for the ${taken[a]}${['th', 'st', 'nd', 'rd'][taken[a]] ?? 'th'} time.`} ${next.length ? `New: ${next.map(([b, x]) => `${b} at ${length + x}`).join(', ')}.` : 'No track leads on.'}`, { length, a }, { [a === goal ? 'good' : 'now']: [a] }, { now: next.map(([b]) => [a, b]) })
        }
        yield draw('end', answer.length === k ? `${k} trips have arrived. Their lengths are the answer.` : `The heap is empty. ${answer.length ? `There are only ${answer.length} trips.` : 'No trip has arrived.'}`, {}, { good: answer.length ? [goal] : [], bad: answer.length ? [] : [goal] })
        return answer
      },
      code: {
        python: `
import heapq


def shortest_trips(n, tracks, start, goal, k):
    near = [[] for _ in range(n)]
    for a, b, length in tracks:
        near[a].append((b, length))

    taken = [0] * n                                  #@ begin
    answer = []                                      #@ begin
    heap = [(0, start)]                              #@ begin
    while heap and len(answer) < k:
        length, a = heapq.heappop(heap)              #@ take
        taken[a] += 1                                #@ take
        if taken[a] > k:
            continue                                 #@ enough
        if a == goal:
            answer.append(length)                    #@ arrive
        for b, more in near[a]:                      #@ go
            if taken[b] < k:
                heapq.heappush(heap, (length + more, b))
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

function shortestTrips(n, tracks, start, goal, k) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of tracks) near[a].push([b, length]);

  const taken = Array(n).fill(0);                    //@ begin
  const answer = [];                                 //@ begin
  const heap = [[0, start]];                         //@ begin
  while (heap.length && answer.length < k) {
    const [length, a] = takeShortest(heap);          //@ take
    taken[a]++;                                      //@ take
    if (taken[a] > k) continue;                      //@ enough
    if (a === goal) answer.push(length);             //@ arrive
    for (const [b, more] of near[a]) {               //@ go
      if (taken[b] < k) add(heap, [length + more, b]);
    }
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] shortestTrips(int n, int[][] tracks, int start, int goal, int k) {
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] track : tracks) near.get(track[0]).add(track);

    int[] taken = new int[n];                        //@ begin
    long[] answer = new long[k];                     //@ begin
    int found = 0;                                   //@ begin
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, start});                 //@ begin
    while (!heap.isEmpty() && found < k) {
      long[] top = heap.poll();                      //@ take
      int a = (int) top[1];                          //@ take
      if (++taken[a] > k) continue;                  //@ take enough
      if (a == goal) answer[found++] = top[0];       //@ arrive
      for (int[] track : near.get(a)) {              //@ go
        if (taken[track[1]] < k) heap.add(new long[] {top[0] + track[2], track[1]});
      }
    }
    return Arrays.copyOf(answer, found);             //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<long long> shortestTrips(int n, const vector<vector<int>>& tracks, int start,
                                int goal, int k) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& track : tracks) near[track[0]].push_back({track[1], track[2]});

  vector<int> taken(n, 0);                           //@ begin
  vector<long long> answer;                          //@ begin
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  heap.push({0, start});                             //@ begin
  while (!heap.empty() && (int)answer.size() < k) {
    auto [length, a] = heap.top();                   //@ take
    heap.pop();                                      //@ take
    if (++taken[a] > k) continue;                    //@ take enough
    if (a == goal) answer.push_back(length);         //@ arrive
    for (auto [b, more] : near[a]) {                 //@ go
      if (taken[b] < k) heap.push({length + more, b});
    }
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'shared-detours',
      name: 'Rows of detours, in heaps that are shared',
      time: 'O((n + m) · log n + k · log k)', space: 'O(n + m · log n + k)', growth: false,
      cost: 'One search from the goal takes O(m · log n). Each track goes into one heap, which makes up to log m new nodes, 17 here. Each of the k trips puts at most three entries into the waiting list.',
      idea: [
        'Measure from every place what is `rest` to the goal, and remember the first track of a shortest way. These tracks form a tree that leads to the goal. Any other track from `a` to `b` is a **detour**. It makes the trip longer by `length + rest[b] - rest[a]`, which is never negative.',
        'A trip is a row of detours: follow the tree, turn off, follow the tree again. Let the heap of a place hold all detours that can be met on the tree way from there. That is the heap of the next place on this way plus the detours at the place itself. Build it without changing the old heap: only the few nodes on one path are made new, and all others are shared.',
        'Now list the trips with a second heap. After a trip whose last detour is the node `d`, up to three trips can follow: with one of the two kids of `d` **instead** of `d`, or with the best detour **after** `d`, from the heap of the place where `d` ends.',
      ],
      right: [
        'Each row of detours belongs to exactly one trip, and the length is that of the shortest way plus all that the detours add. So it is enough to list the rows by their sums.',
        'Every row is reached in one way only: take its last detour `d`. If `d` is not at the top of its heap, the row comes from the one with the parent of `d` instead. If it is, the row comes from the one without `d`. Both are not longer, as parents in a heap are not larger and no detour is negative. So no trip comes out of the waiting list before one that is shorter.',
      ],
      use: 'For many best solutions in order, not only for trips. The same pattern works wherever a solution is a best one plus a row of small changes.',
      views: { rails: { type: 'graph', label: 'what each track adds, and what is left', directed: true }, detours: { type: 'tree', label: 'heap of detours at the orange place' }, waiting: { type: 'queue', label: 'waiting trips' }, lengths: { type: 'row', label: 'lengths so far' } },
      *steps({ n, tracks, start, goal, k }) {
        const { rest, first, order } = measure(n, tracks, goal), heaps = Array(n).fill(null), answer = []
        const join = (a, b) => { if (!a || !b) return a || b; if (b.extra < a.extra) [a, b] = [b, a]; const top = { ...a, right: join(a.right, b) }; if (!top.left || top.left.rank < top.right.rank) [top.left, top.right] = [top.right, top.left]; top.rank = top.right ? top.right.rank + 1 : 1; return top }
        const added = tracks.map(([a, b, x]) => (rest[a] < Infinity && rest[b] < Infinity ? x + rest[b] - rest[a] : null))
        const shownTracks = tracks.map(([a, b], i) => (added[i] === null ? [a, b] : [a, b, added[i]])), tree = first.filter((i) => i >= 0).map((i) => tracks[i].slice(0, 2)), name = (i) => `${tracks[i][0]}-${tracks[i][1]}`
        const heapView = (top, mark) => { const cells = [], kids = [], notes = {}, tone = []; const walk = (node) => { const at = cells.push(node.extra) - 1; kids.push([]); notes[at] = name(node.i); if (node.i === mark) tone.push(at); for (const kid of [node.left, node.right]) if (kid) kids[at].push(walk(kid)); return at }; if (!top) return { cells: ['-'], kids: [[]], root: 0, notes: { 0: 'empty' }, tone: {} }; walk(top); return { cells, kids, root: 0, notes, tone: { now: tone } } }
        const waiting = [], sorted = () => [...waiting].sort((x, y) => x.length - y.length || x.id - y.id)
        const draw = (at, say, vars, more = {}, heap = {}) => ({ at, say, vars, rails: picture(n, shownTracks, { notes: rest.map((x) => (x < Infinity ? x : '')), ...more }), detours: heapView(heap.top, heap.mark), waiting: { cells: sorted().map((x) => x.length) }, lengths: { cells: [...answer], tone: answer.length ? { now: [answer.length - 1] } : {} } })
        // The places of a trip with these detours
        const places = (row) => { const walk = [start]; for (const i of [...row, -1]) { while (walk.at(-1) !== (i < 0 ? goal : tracks[i][0])) walk.push(tracks[first[walk.at(-1)]][1]); if (i >= 0) { walk.push(tracks[i][1]) } } return walk }
        yield draw('measure', `Measure from the goal ${goal} against the arrows. Beside each place stands what is left, and green tracks lead there the shortest way.`, {}, { paths: { good: tree } })
        if (rest[start] === Infinity) { yield draw('none', `Place ${start} has no way to ${goal}. There is no trip at all.`, {}, { tone: { bad: [start] } }); return [] }
        for (const v of order) {
          const own = tracks.map((_, i) => i).filter((i) => tracks[i][0] === v && i !== first[v] && added[i] !== null), from = v === goal ? null : tracks[first[v]][1]
          if (from !== null) heaps[v] = heaps[from]
          for (const i of own) heaps[v] = join(heaps[v], { extra: added[i], i, left: null, right: null, rank: 1 })
          yield draw([...(from === null ? [] : ['inherit']), 'look', ...(own.length ? ['own'] : [])], `Place ${v}: ${from === null ? 'the goal, with no way ahead' : `all detours of ${from}, the next one on the way`}. ${own.length ? `Its own: ${own.map((i) => `${name(i)} adds ${added[i]}`).join(', ')}.` : 'It has no detour of its own.'}`, { v }, { tone: { now: [v] }, paths: { good: tree, now: own.map((i) => tracks[i].slice(0, 2)) } }, { top: heaps[v] })
        }
        let id = 0
        const wait = (base, node, row) => { if (node) waiting.push({ length: base + node.extra, node, row: [...row, node.i], id: id++ }) }
        answer.push(rest[start])
        wait(rest[start], heaps[start], [])
        yield draw('first', `The shortest trip has length ${rest[start]}. ${waiting.length ? `Next may come the one with the smallest detour of ${start}: ${waiting[0].length}.` : 'There is no detour on it.'}`, {}, { tone: { good: [start] }, paths: { good: pairs(places([])) } }, { top: heaps[start] })
        while (waiting.length && answer.length < k) {
          const { length, node, row, id: old } = sorted()[0], base = length - node.extra, walk = places(row)
          waiting.splice(waiting.findIndex((x) => x.id === old), 1)
          answer.push(length)
          const kids = [node.left, node.right].filter(Boolean), next = heaps[tracks[node.i][1]]
          for (const kid of kids) wait(base, kid, row.slice(0, -1))
          wait(length, next, row)
          const news = [kids.length ? `${kids.map((x) => base + x.extra).join(' and ')} instead of it` : '', next ? `${length + next.extra} after it` : ''].filter(Boolean)
          yield draw('take', `${length}: ${walk.length < 11 ? walk.join(', ') : 'a trip with many loops'}, last detour ${name(node.i)}. ${news.length ? `New: ${news.join(', ')}.` : 'Nothing new.'}`, { length }, { tone: { now: [tracks[node.i][1]] }, paths: { now: pairs(walk) } }, { top: next })
        }
        yield draw('end', answer.length === k ? `${k} trips are found, and nobody had to run through the longer ones.` : `Nothing waits any more. There are only ${answer.length === 1 ? 'this one trip' : `${answer.length} trips`}.`, {}, { tone: { good: [goal] } })
        return answer
      },
      code: {
        python: `
import heapq
from itertools import count


def join(a, b):  # one heap out of two, and the old ones stay as they are
    if not a or not b:
        return a or b
    if b[0] < a[0]:
        a, b = b, a
    left, right = a[2], join(a[3], b)
    if not left or left[4] < right[4]:
        left, right = right, left
    return (a[0], a[1], left, right, right[4] + 1 if right else 1)


def shortest_trips(n, tracks, start, goal, k):
    out, into = [[] for _ in range(n)], [[] for _ in range(n)]
    for i, (a, b, _) in enumerate(tracks):
        out[a].append(i)
        into[b].append(i)

    far = float("inf")
    rest, first, order = [far] * n, [-1] * n, []     #@ measure
    rest[goal] = 0                                   #@ measure
    heap = [(0, goal)]                               #@ measure
    while heap:                                      #@ measure
        left, b = heapq.heappop(heap)
        if left > rest[b]:
            continue
        order.append(b)
        for i in into[b]:
            a, _, length = tracks[i]
            if left + length < rest[a]:
                rest[a], first[a] = left + length, i
                heapq.heappush(heap, (left + length, a))
    if rest[start] == far:
        return []                                    #@ none

    detours = [None] * n  # a node: what it adds, where it ends, two kids, depth
    for v in order:
        if v != goal:
            detours[v] = detours[tracks[first[v]][1]]          #@ inherit
        for i in out[v]:                             #@ look
            _, b, length = tracks[i]
            if i != first[v] and rest[b] < far:
                more = length + rest[b] - rest[v]    #@ own
                detours[v] = join(detours[v], (more, b, None, None, 1))          #@ own

    answer, waiting, number = [rest[start]], [], count()       #@ first

    def wait(length, node):
        if node:
            heapq.heappush(waiting, (length + node[0], next(number), node))

    wait(rest[start], detours[start])                #@ first
    while waiting and len(answer) < k:
        length, _, node = heapq.heappop(waiting)     #@ take
        answer.append(length)                        #@ take
        wait(length - node[0], node[2])              #@ take
        wait(length - node[0], node[3])              #@ take
        wait(length, detours[node[1]])               #@ take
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

// One heap out of two, and the old ones stay as they are
function join(a, b) {
  if (!a || !b) return a || b;
  if (b.more < a.more) [a, b] = [b, a];
  let left = a.left, right = join(a.right, b);
  if (!left || left.depth < right.depth) [left, right] = [right, left];
  return { more: a.more, to: a.to, left, right, depth: right ? right.depth + 1 : 1 };
}

function shortestTrips(n, tracks, start, goal, k) {
  const out = Array.from({ length: n }, () => []);
  const into = Array.from({ length: n }, () => []);
  tracks.forEach(([a, b], i) => { out[a].push(i); into[b].push(i); });

  const rest = Array(n).fill(Infinity), first = Array(n).fill(-1);       //@ measure
  const order = [], heap = [[0, goal]];              //@ measure
  rest[goal] = 0;                                    //@ measure
  while (heap.length) {                              //@ measure
    const [left, b] = takeShortest(heap);
    if (left > rest[b]) continue;
    order.push(b);
    for (const i of into[b]) {
      const [a, , length] = tracks[i];
      if (left + length >= rest[a]) continue;
      rest[a] = left + length;
      first[a] = i;
      add(heap, [rest[a], a]);
    }
  }
  if (rest[start] === Infinity) return [];           //@ none

  const detours = Array(n).fill(null);
  for (const v of order) {
    if (v !== goal) detours[v] = detours[tracks[first[v]][1]];           //@ inherit
    for (const i of out[v]) {                        //@ look
      const [, to, length] = tracks[i];
      if (i === first[v] || rest[to] === Infinity) continue;
      const more = length + rest[to] - rest[v];      //@ own
      detours[v] = join(detours[v], { more, to, left: null, right: null, depth: 1 });        //@ own
    }
  }

  const answer = [rest[start]], waiting = [];        //@ first
  const wait = (length, node) => {
    if (node) add(waiting, [length + node.more, node]);
  };
  wait(rest[start], detours[start]);                 //@ first
  while (waiting.length && answer.length < k) {
    const [length, node] = takeShortest(waiting);    //@ take
    answer.push(length);                             //@ take
    wait(length - node.more, node.left);             //@ take
    wait(length - node.more, node.right);            //@ take
    wait(length, detours[node.to]);                  //@ take
  }
  return answer;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static class Node {
    final long more;
    final int to, depth;
    final Node left, right;
    Node(long more, int to, Node left, Node right, int depth) {
      this.more = more; this.to = to; this.depth = depth;
      this.left = left; this.right = right;
    }
  }

  // One heap out of two, and the old ones stay as they are
  static Node join(Node a, Node b) {
    if (a == null || b == null) return a == null ? b : a;
    if (b.more < a.more) return join(b, a);
    Node left = a.left, right = join(a.right, b);
    if (left == null) return new Node(a.more, a.to, right, null, 1);
    Node big = left.depth < right.depth ? right : left, small = big == left ? right : left;
    return new Node(a.more, a.to, big, small, small.depth + 1);
  }

  // A trip: its length and its last detour
  static void add(PriorityQueue<Map.Entry<Long, Node>> waiting, long length, Node node) {
    if (node != null) waiting.add(Map.entry(length + node.more, node));
  }

  static long[] shortestTrips(int n, int[][] tracks, int start, int goal, int k) {
    // The first track out of and into each place, and the next one after each track
    int[] out = new int[n], into = new int[n];
    int[] nextOut = new int[tracks.length], nextInto = new int[tracks.length];
    for (int[] row : List.of(out, into)) Arrays.fill(row, -1);
    for (int i = 0; i < tracks.length; i++) {
      nextOut[i] = out[tracks[i][0]];
      nextInto[i] = into[tracks[i][1]];
      out[tracks[i][0]] = into[tracks[i][1]] = i;
    }

    final long FAR = Long.MAX_VALUE;
    long[] rest = new long[n];                       //@ measure
    Arrays.fill(rest, FAR);                          //@ measure
    int[] first = new int[n], order = new int[n];    //@ measure
    int reached = 0;                                 //@ measure
    rest[goal] = 0;                                  //@ measure
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, goal});                  //@ measure
    while (!heap.isEmpty()) {                        //@ measure
      long[] top = heap.poll();
      int b = (int) top[1];
      if (top[0] > rest[b]) continue;
      order[reached++] = b;
      for (int i = into[b]; i >= 0; i = nextInto[i]) {
        int a = tracks[i][0];
        if (top[0] + tracks[i][2] >= rest[a]) continue;
        rest[a] = top[0] + tracks[i][2];
        first[a] = i;
        heap.add(new long[] {rest[a], a});
      }
    }
    if (rest[start] == FAR) return new long[0];      //@ none

    Node[] detours = new Node[n];
    for (int at = 0; at < reached; at++) {
      int v = order[at];
      if (v != goal) detours[v] = detours[tracks[first[v]][1]];          //@ inherit
      for (int i = out[v]; i >= 0; i = nextOut[i]) { //@ look
        int b = tracks[i][1];
        if ((v != goal && i == first[v]) || rest[b] == FAR) continue;
        long more = tracks[i][2] + rest[b] - rest[v];          //@ own
        detours[v] = join(detours[v], new Node(more, b, null, null, 1)); //@ own
      }
    }

    long[] answer = new long[k];                     //@ first
    answer[0] = rest[start];                         //@ first
    int found = 1;                                   //@ first
    var waiting = new PriorityQueue<Map.Entry<Long, Node>>(Map.Entry.comparingByKey());
    add(waiting, rest[start], detours[start]);       //@ first
    while (!waiting.isEmpty() && found < k) {
      long length = waiting.peek().getKey();         //@ take
      Node node = waiting.poll().getValue();         //@ take
      answer[found++] = length;                      //@ take
      add(waiting, length - node.more, node.left);   //@ take
      add(waiting, length - node.more, node.right);  //@ take
      add(waiting, length, detours[node.to]);        //@ take
    }
    return Arrays.copyOf(answer, found);             //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;
using Entry = pair<long long, int>;
using Heap = priority_queue<Entry, vector<Entry>, greater<>>;

struct Node { long long more; int to, left, right, depth; };
vector<Node> nodes;  // node 0 stands for an empty heap

// One heap out of two, and the old ones stay as they are
int join(int a, int b) {
  if (!a || !b) return a + b;
  if (nodes[b].more < nodes[a].more) swap(a, b);
  Node top = nodes[a];
  top.right = join(top.right, b);
  if (nodes[top.left].depth < nodes[top.right].depth) swap(top.left, top.right);
  top.depth = nodes[top.right].depth + 1;
  nodes.push_back(top);
  return nodes.size() - 1;
}

vector<long long> shortestTrips(int n, const vector<vector<int>>& tracks, int start,
                                int goal, int k) {
  vector<vector<int>> out(n), into(n);
  for (int i = 0; i < (int)tracks.size(); i++) {
    out[tracks[i][0]].push_back(i);
    into[tracks[i][1]].push_back(i);
  }

  const long long FAR = 4e18;
  vector<long long> rest(n, FAR);                    //@ measure
  vector<int> first(n, -1), order;                   //@ measure
  rest[goal] = 0;                                    //@ measure
  Heap heap;                                         //@ measure
  heap.push({0, goal});                              //@ measure
  while (!heap.empty()) {                            //@ measure
    auto [left, b] = heap.top();
    heap.pop();
    if (left > rest[b]) continue;
    order.push_back(b);
    for (int i : into[b]) {
      int a = tracks[i][0];
      if (left + tracks[i][2] >= rest[a]) continue;
      rest[a] = left + tracks[i][2];
      first[a] = i;
      heap.push({rest[a], a});
    }
  }
  if (rest[start] == FAR) return {};                 //@ none

  nodes.assign(1, {0, 0, 0, 0, 0});
  vector<int> detours(n, 0);
  for (int v : order) {
    if (v != goal) detours[v] = detours[tracks[first[v]][1]];  //@ inherit
    for (int i : out[v]) {                           //@ look
      int b = tracks[i][1];
      if (i == first[v] || rest[b] == FAR) continue;
      nodes.push_back({tracks[i][2] + rest[b] - rest[v], b, 0, 0, 1});   //@ own
      detours[v] = join(detours[v], nodes.size() - 1);         //@ own
    }
  }

  vector<long long> answer = {rest[start]};          //@ first
  Heap waiting;                                      //@ first
  auto wait = [&](long long length, int node) {
    if (node) waiting.push({length + nodes[node].more, node});
  };
  wait(rest[start], detours[start]);                 //@ first
  while (!waiting.empty() && (int)answer.size() < k) {
    auto [length, node] = waiting.top();             //@ take
    waiting.pop();                                   //@ take
    answer.push_back(length);                        //@ take
    wait(length - nodes[node].more, nodes[node].left);         //@ take
    wait(length - nodes[node].more, nodes[node].right);        //@ take
    wait(length, detours[nodes[node].to]);           //@ take
  }
  return answer;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts equal lengths once', js: changed({ after: 'answer = [...new Set(answer)];' }) },
    { name: 'Ends at the goal at once', js: changed({ own: 'v !== goal' }) },
    { name: 'Takes one detour at most', js: changed({ later: '' }) },
    { name: 'Keeps one track between two places', js: changed({ keep: 'best.get(a * n + b) === x && best.set(a * n + b, -1)' }) },
    { name: 'Changes shared heaps', js: changed({ copy: 'a' }) },
    { name: 'Fills the list up with -1', js: changed({ after: 'while (answer.length < k) answer.push(-1);' }) },
    { name: 'Counts in 32 bits', js: changed({ sum: '(length + node.extra) | 0' }), why: 'A track is at most 1,000,000 long, so it takes more than two thousand tracks in one trip to leave 32 bits. No small test has that many.' },
  ],
  mistakes: [
    { title: 'Changing a heap that others use', text: 'The heap of a place begins as the heap of the next place. If you put a new detour into it, the next place has it as well, although the train never passes the place where this detour starts. Make new nodes along the path and leave the old ones alone.', wrong: 'Changes shared heaps', shows: { n: 3, tracks: [[2, 1, 1], [0, 2, 4], [1, 2, 1], [0, 1, 2]], start: 2, goal: 1, k: 3 } },
    { title: 'Ending at the goal', text: 'The goal is a place like any other, and tracks may lead on from it. It has detours of its own, and each of them comes back to it in the end.', wrong: 'Ends at the goal at once', shows: { n: 3, tracks: [[2, 0, 5], [0, 1, 2], [1, 0, 1]], start: 2, goal: 0, k: 3 } },
    { title: 'Replacing the last detour only', text: 'With the two kids alone you get all trips with one detour. The trips with two or more begin where the last detour ends, with the top of the heap of that place.', wrong: 'Takes one detour at most', shows: { n: 3, tracks: [[2, 1, 2], [2, 1, 3], [1, 0, 1], [1, 0, 3]], start: 2, goal: 0, k: 5 } },
  ],
  questions: [
    { q: 'Why is a detour never negative?', a: 'The track from `a` to `b` followed by the shortest way from `b` is one way from `a` to the goal. So `length + rest[b]` is at least `rest[a]`, the shortest of them all.' },
    { q: 'What if a trip may not visit a place twice?', a: 'Then it becomes another problem, and a harder one. The detours are not free any more, as they depend on the places used so far. The usual method fixes the beginning of a trip, closes some tracks and searches anew, about n times for each trip.' },
    { q: 'Why this kind of heap?', a: 'In a heap that keeps its right side short, two heaps are joined along the right sides only, at most log m nodes. All the rest can be used by several heaps at once. A heap in an array would have to be copied as a whole.' },
    { q: 'Could the waiting list grow too long?', a: 'Each trip adds at most three entries and takes one out. With k trips that is at most 2 · k waiting, 100,000 here. Each entry is one number and one node, however long the trip is.' },
  ],
  related: ['second-shortest-way', 'shortest-path-in-a-weighted-graph', 'ticket-for-k-free-roads'],
}
