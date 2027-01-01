const FAR = Infinity
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const FIRST = '0,1,2,0,2,3,1,3,4,2,3,3,3,4,2,3,5,4,4,5,3,2,4,6'
const map = (n, roads, more = {}) => ({ nodes: upTo(n), edges: roads, ...(String(roads) === FIRST ? { pos: [[0, 0.7], [0.8, 0], [0.7, 1.45], [1.65, 0.6], [2.6, 1.45], [2.6, 0]] } : {}), ...more })
const nearOf = (n, roads) => { const near = upTo(n).map(() => []); for (const [a, b, l] of roads) { near[a].push([b, l]); near[b].push([a, l]) } return near }
const both = (first, second) => first.map((d, i) => (d === FAR ? undefined : second[i] === FAR ? `${d}` : `${d} | ${second[i]}`))
// Shortest distances from one town, and from where each one came
const search = (n, roads, start) => {
  const far = Array(n).fill(FAR), from = Array(n).fill(null)
  far[start] = 0
  for (let more = true; more;) { more = false; for (const [a, b, l] of roads) for (const [x, y] of [[a, b], [b, a]]) if (far[x] + l < far[y]) { far[y] = far[x] + l; from[y] = x; more = true } }
  return { far, from }
}
const back = (from, x) => { const way = [x]; while (from[way[0]] !== null) way.unshift(from[way[0]]); return way }

export default {
  rank: 452,
  title: 'The second shortest way',
  known: ["Dijkstra's algorithm", 'second shortest path', 'k shortest paths'],
  also: ['second minimum time to reach destination', 'next to shortest path'],
  level: 'hard',
  sections: ['heaps'],
  tags: ['shortest path', 'heap', 'graph', 'dynamic programming'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'A famous painting travels by the shortest way, and an empty van must arrive a little later. How long is its way at least?',

  task: [
    'A map shows `n` towns, numbered from 0 to `n - 1`. Each entry `[a, b, length]` in the list `roads` joins two of them. It can be driven both ways and is at least 1 long.',
    'A famous painting goes from town 0 to town `n - 1` by the shortest way. To confuse thieves, an empty van starts at the same time. Its way has to be longer than that of the painting, but otherwise as short as possible.',
    'The van may turn round, use a road several times and even drive through the goal and come back. Return the length of its way. If no way leads to the goal, return -1.',
  ],
  call: {
    name: 'secondShortest',
    takes: {
      n: { type: 'int', label: 'Towns', min: 2, max: 10000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (a, b, length)', min: 0, max: 100000, least: 0, upTo: 20000, most: 10 },
    },
    gives: 'int',
    valid({ n, roads }) {
      for (const r of roads) {
        if (r.length !== 3) return 'Each road needs two towns and a length, such as [0, 1, 5].'
        if (r[0] >= n || r[1] >= n) return `There is no town ${Math.max(r[0], r[1])}. With ${n} towns the last one is ${n - 1}.`
        if (r[0] === r[1]) return `A road leads from town ${r[0]} to itself.`
        if (r[2] < 1) return 'A road has a length of at least 1.'
      }
    },
  },
  examples: [
    { in: { n: 6, roads: [[0, 1, 2], [0, 2, 3], [1, 3, 4], [2, 3, 3], [3, 4, 2], [3, 5, 4], [4, 5, 3], [2, 4, 6]] }, out: 11, why: 'The painting needs 10, over 0, 1, 3, 5 or 0, 2, 3, 5. The van drives from 3 to 4 and then to 5: 2 + 4 + 2 + 3 = 11.' },
    { in: { n: 3, roads: [[0, 1, 5], [1, 2, 1]] }, out: 8, why: 'There is no other way, so the van goes back once: 0, 1, 2, 1, 2. That is 5 + 1 + 1 + 1.' },
    { in: { n: 4, roads: [[0, 1, 2], [2, 3, 2]] }, out: -1, why: 'Nobody gets from 0 to 3.' },
  ],
  limits: [
    { is: '2 to 10,000 towns, 0 to 20,000 roads', so: 'You cannot list the ways and sort them. There are far too many, and with turning round there is no end to them.' },
    { is: 'Lengths from 1 to 100,000', so: 'The van can always turn round on one road, so it drives at most 200,000 more than the painting. 32 bits are enough.', met: ({ roads }) => roads.some((r) => r[2] === 100000) },
    { is: 'Two shortest ways of the same length may exist', so: 'Both count as the shortest. The van needs a length that is really larger.', met: ({ n, roads }) => n === 4 && roads.length === 4 && new Set(roads.map((r) => r[2])).size === 1 },
  ],
  hints: [
    'If the painting drives over a road twice, that is a mistake. For the van it can be right. Find a map on which it has to turn round.',
    'One number for each town is not enough here. Which second number would you write down, and how do both get better when you use a road?',
    'Or follow the way of the van and ask in each town: how long would it get if I took the shortest rest from here? At the start this is the length for the painting. Where does it change for the first time?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'towns and roads with their lengths' } },
    *steps({ n, roads }) {
      const draw = (say, way = [], look = 'good', vars = {}) => ({ say, vars, map: map(n, roads, { tone: { kept: [0, n - 1].filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: pairs(way) } }) })
      yield draw('Six towns. Painting and van both start at 0 and want to get to 5.')
      yield draw('The painting takes the shortest way, 0, 1, 3, 5: 2 + 4 + 4 = 10.', [0, 1, 3, 5], 'pair', { length: 10 })
      yield draw('This is another way, 0, 2, 3, 5. But 3 + 3 + 4 is also 10, so the van would arrive at the same time. It does not count.', [0, 2, 3, 5], 'bad', { length: 10 })
      yield draw('Over 0, 1, 3, 4, 5 it is 2 + 4 + 2 + 3 = 11. That is longer, and only by 1.', [0, 1, 3, 4, 5], 'good', { length: 11 })
      yield draw('Nothing lies between 10 and 11. So the answer is 11, the second smallest length.', [0, 1, 3, 4, 5], 'good', { length: 11 })
    },
  },
  cases: [
    { name: 'One road', in: { n: 2, roads: [[0, 1, 7]] } },
    { name: 'No roads', in: { n: 2, roads: [] } },
    { name: 'Four equal roads in a ring', in: { n: 4, roads: [[0, 1, 5], [1, 3, 5], [3, 2, 5], [2, 0, 5]] } },
    { name: 'Two roads between the same towns', in: { n: 2, roads: [[0, 1, 9], [1, 0, 4]] } },
    { name: 'Turning round beside the way', in: { n: 5, roads: [[0, 1, 10], [1, 4, 10], [1, 2, 1], [4, 3, 6], [0, 3, 40]] } },
    { name: 'Longest roads', in: { n: 3, roads: [[0, 1, 100000], [1, 2, 100000]] } },
    { name: 'The better way is found late', in: { n: 5, roads: [[0, 4, 20], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 4, 4], [0, 2, 9]] } },
    { name: 'The second number goes on', in: { n: 5, roads: [[0, 1, 3], [1, 2, 3], [0, 2, 7], [2, 3, 4], [3, 4, 5]] } },
    { name: 'Two ways of 6 and one of 8', in: { n: 5, roads: [[0, 1, 3], [1, 4, 3], [0, 2, 2], [2, 4, 4], [0, 3, 5], [3, 4, 3]] } },
  ],
  large: [500, 10000],
  random(r, n = r.int(2, 7)) {
    const big = n > 8, roads = []
    if (big) { for (let i = 1; i < n; i++) roads.push([i, r.int(Math.max(0, i - 30), i - 1), r.int(1, 1000)]); while (roads.length < 2 * n) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b) roads.push([a, b, r.int(1, 100000)]) } } else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (roads.length < 9 && r.chance(0.6)) roads.push([a, b, r.int(1, 9)])
    return { n, roads: r.shuffle(roads) }
  },
  worst: (n) => ({ n, roads: Array.from({ length: 2 * n }, (_, i) => (i < n - 1 ? [n - 2 - i, n - 1 - i, 3] : [i % (n - 2), (i % (n - 2)) + 2, 50000 - i])) }),

  approaches: [
    {
      id: 'two-numbers-in-rounds',
      name: 'Two numbers per town, round after round',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'With m roads: each round looks at all of them in both directions. A way of the van has at most about 2n roads, so there are not more rounds than that.',
      idea: [
        'Write two numbers at each town: `first`, the shortest length found so far, and `second`, the shortest one that is larger than `first`. At the start town `first` is 0, everything else is unknown.',
        'Go over all roads. Both numbers of one end plus the road make two offers for the other end. An offer that beats `first` moves the old `first` down to `second`. An offer between the two only replaces `second`, and one that equals `first` is no news.',
        'Repeat until a round changes nothing.',
      ],
      right: 'Two numbers are enough. The second best way to a town arrives from a neighbour, and there it was the best or the second best. With the third best of the neighbour, two better offers would come over the same road, and the way would be the third best at most. So nothing else has to be handed on.',
      use: 'Short, without a heap, and good for small maps.',
      views: { map: { type: 'graph', label: 'at each town: first | second' } },
      *steps({ n, roads }) {
        const first = Array(n).fill(FAR), second = Array(n).fill(FAR)
        first[0] = 0
        const draw = (at, say, vars = {}, road, fresh = []) => ({ at, say, vars, map: map(n, roads, { notes: both(first, second), tone: { kept: [n - 1], now: road ? road.slice(0, 2).filter((x) => !fresh.includes(x)) : [], good: fresh }, paths: road ? { now: [road.slice(0, 2)] } : {} }) })
        yield draw('begin', 'Town 0 gets a 0 as its first number. Everything else is still unknown.')
        for (let round = 1, more = true; more; round++) {
          more = false
          for (const road of roads) {
            const [a, b, l] = road, news = [], alone = second[0] === FAR
            for (const [x, y] of [[a, b], [b, a]]) for (const d of [first[x] + l, second[x] + l]) {
              if (d < first[y]) { second[y] = first[y]; first[y] = d } else if (d > first[y] && d < second[y]) second[y] = d
              else continue
              if (!news.includes(y)) news.push(y)
            }
            if (!news.length) continue
            more = true
            yield draw('offer', `Round ${round}, the road of ${l} between ${a} and ${b}: ${news.map((y) => `${y} now has ${first[y]}${second[y] === FAR ? '' : ` and ${second[y]}`}`).join(', ')}.${alone && second[0] < FAR ? ` The ${second[0]} means: there and back again.` : ''}`, { round }, road, news)
          }
          yield draw('round', more ? `Round ${round} is over. Some numbers changed, so go over all roads again.` : `Round ${round} changed nothing. All numbers are final.`, { round })
        }
        yield draw('end', second[n - 1] === FAR ? `Town ${n - 1} was never reached. The answer is -1.` : `The painting needs ${first[n - 1]} to ${n - 1}. The second number is the way of the van, ${second[n - 1]}.`, {}, undefined, second[n - 1] === FAR ? [] : [n - 1])
        return second[n - 1] === FAR ? -1 : second[n - 1]
      },
      code: {
        python: `
def second_shortest(n, roads):
    far = float("inf")
    first, second = [far] * n, [far] * n
    first[0] = 0                                  #@ begin

    def offer(town, d):
        if d < first[town]:                       #@ offer
            second[town] = first[town]            #@ offer
            first[town] = d                       #@ offer
        elif first[town] < d < second[town]:
            second[town] = d                      #@ offer
        else:
            return False
        return True

    changed = True
    while changed:                                #@ round
        changed = False                           #@ round
        for a, b, length in roads:
            for x, y in ((a, b), (b, a)):
                if offer(y, first[x] + length):
                    changed = True
                if offer(y, second[x] + length):
                    changed = True
    return second[n - 1] if second[n - 1] < far else -1   #@ end
`,
        js: `
function secondShortest(n, roads) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  first[0] = 0;                                   //@ begin

  function offer(town, d) {
    if (d < first[town]) {                        //@ offer
      second[town] = first[town];                 //@ offer
      first[town] = d;                           //@ offer
    } else if (d > first[town] && d < second[town]) {
      second[town] = d;                           //@ offer
    } else return false;
    return true;
  }

  let changed = true;
  while (changed) {                               //@ round
    changed = false;                              //@ round
    for (const [a, b, length] of roads) {
      if (offer(b, first[a] + length)) changed = true;
      if (offer(b, second[a] + length)) changed = true;
      if (offer(a, first[b] + length)) changed = true;
      if (offer(a, second[b] + length)) changed = true;
    }
  }
  return second[n - 1] < Infinity ? second[n - 1] : -1;   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 2;
  static long[] first, second;

  static boolean offer(int town, long d) {
    if (d < first[town]) {                        //@ offer
      second[town] = first[town];                 //@ offer
      first[town] = d;                           //@ offer
    } else if (d > first[town] && d < second[town]) {
      second[town] = d;                           //@ offer
    } else return false;
    return true;
  }

  static int secondShortest(int n, int[][] roads) {
    first = new long[n];
    second = new long[n];
    Arrays.fill(first, FAR);
    Arrays.fill(second, FAR);
    first[0] = 0;                                 //@ begin

    boolean changed = true;
    while (changed) {                             //@ round
      changed = false;                            //@ round
      for (int[] road : roads) {
        int a = road[0], b = road[1], length = road[2];
        if (offer(b, first[a] + length)) changed = true;
        if (offer(b, second[a] + length)) changed = true;
        if (offer(a, first[b] + length)) changed = true;
        if (offer(a, second[b] + length)) changed = true;
      }
    }
    return second[n - 1] < FAR ? (int) second[n - 1] : -1;   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

const long long FAR_AWAY = 1e18;

bool offer(vector<long long>& first, vector<long long>& second, int town, long long d) {
  if (d < first[town]) {                          //@ offer
    second[town] = first[town];                   //@ offer
    first[town] = d;                             //@ offer
  } else if (d > first[town] && d < second[town]) {
    second[town] = d;                             //@ offer
  } else return false;
  return true;
}

int secondShortest(int n, const vector<vector<int>>& roads) {
  vector<long long> first(n, FAR_AWAY), second(n, FAR_AWAY);
  first[0] = 0;                                   //@ begin

  bool changed = true;
  while (changed) {                               //@ round
    changed = false;                              //@ round
    for (const auto& road : roads) {
      int a = road[0], b = road[1], length = road[2];
      if (offer(first, second, b, first[a] + length)) changed = true;
      if (offer(first, second, b, second[a] + length)) changed = true;
      if (offer(first, second, a, first[b] + length)) changed = true;
      if (offer(first, second, a, second[b] + length)) changed = true;
    }
  }
  return second[n - 1] < FAR_AWAY ? (int)second[n - 1] : -1;   //@ end
}
`,
      },
    },
    {
      id: 'take-out-twice',
      name: 'Nearest first, and let each town out twice',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Each town hands on at most two numbers, so each road gives at most four entries for the heap.',
      idea: [
        'Keep the two numbers, but choose the order better: a heap hands out the smallest length that is still waiting. When a town comes out for the first time, that is its shortest length. When it comes out with a larger one, that is its second.',
        'Each length that comes out is handed on over all roads of the town, just as before. An offer goes into the heap only if it changes one of the two numbers there.',
        'As soon as the goal comes out for the second time, you are done.',
      ],
      right: 'The heap gives out lengths in rising order, because roads only add to them. So the first length of a town that comes out is the smallest there is, and the next larger one is the second smallest. An entry that is larger than both numbers of its town was overtaken and is skipped.',
      use: 'The way to take when you need the third, fourth or k-th shortest length as well: let each town out k times.',
      views: { map: { type: 'graph', label: 'at each town: first | second' }, waiting: { type: 'heap', label: 'heap, length: town' } },
      *steps({ n, roads }) {
        const near = nearOf(n, roads), first = Array(n).fill(FAR), second = Array(n).fill(FAR), heap = [], goal = n - 1
        const less = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1])
        const push = (x) => { let i = heap.push(x) - 1; while (i && less(heap[i], heap[(i - 1) >> 1])) { const q = (i - 1) >> 1; [heap[i], heap[q]] = [heap[q], heap[i]]; i = q } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k + 1 < heap.length && less(heap[k + 1], heap[k])) k++; if (k >= heap.length || !less(heap[k], heap[i])) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k } } return top }
        const draw = (at, say, now, fresh = [], vars = {}) => ({ at, say, vars, map: map(n, roads, { notes: both(first, second), tone: { kept: [goal], pair: fresh, now: now === undefined ? [] : [now] }, paths: { pair: fresh.map((x) => [now, x]) } }), waiting: { cells: heap.map(([d, x]) => `${d}: ${x}`), tone: { gone: upTo(heap.length).filter((i) => heap[i][0] > second[heap[i][1]]) } } })
        first[0] = 0
        push([0, 0])
        yield draw('begin', 'Town 0 has the length 0 and goes into the heap.')
        while (heap.length) {
          const [d, town] = pop(), twice = d > first[town]
          if (d > second[town]) { yield draw('old', `Out comes ${town} with ${d}. It has ${first[town]} and ${second[town]} already, both are better. Skip it.`, town, [], { d, town }); continue }
          if (town === goal && twice) { yield draw('goal', `Out comes the goal for the second time, with ${d}. The painting needed ${first[goal]}, so ${d} is the answer.`, town, [], { d, town }); return d }
          const fresh = [], how = new Set()
          for (const [other, l] of near[town]) {
            const x = d + l
            if (x < first[other]) { second[other] = first[other]; first[other] = x; how.add('better') } else if (x > first[other] && x < second[other]) { second[other] = x; how.add('second') }
            else continue
            push([x, other])
            if (!fresh.includes(other)) fresh.push(other)
          }
          yield draw(['take', ...how], `Out comes ${town} with ${d}, its ${twice ? 'second' : 'shortest'} length. ${fresh.length ? `Better numbers for ${list(fresh)}.` : 'It brings no better number anywhere.'}`, town, fresh, { d, town })
        }
        yield draw('none', `The heap is empty, and ${goal} never came out. No way leads there: -1.`)
        return -1
      },
      code: {
        python: `
import heapq

def second_shortest(n, roads):
    near = [[] for _ in range(n)]
    for a, b, length in roads:
        near[a].append((b, length))
        near[b].append((a, length))

    far = float("inf")
    first, second = [far] * n, [far] * n
    first[0] = 0                                  #@ begin
    waiting = [(0, 0)]                            #@ begin
    while waiting:
        d, town = heapq.heappop(waiting)          #@ take
        if d > second[town]:                      #@ old
            continue                              #@ old
        if town == n - 1 and d > first[town]:     #@ goal
            return d                              #@ goal
        for other, length in near[town]:
            x = d + length
            if x < first[other]:                  #@ take
                second[other], first[other] = first[other], x   #@ better
            elif first[other] < x < second[other]:   #@ second
                second[other] = x                 #@ second
            else:
                continue
            heapq.heappush(waiting, (x, other))
    return -1                                     #@ none
`,
        js: `
function secondShortest(n, roads) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }

  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  first[0] = 0;                                   //@ begin
  const waiting = [[0, 0]];                       //@ begin
  while (waiting.length > 0) {
    const [d, town] = takeSmallest(waiting);      //@ take
    if (d > second[town]) continue;               //@ old
    if (town === n - 1 && d > first[town]) return d;   //@ goal
    for (const [other, length] of near[town]) {
      const x = d + length;
      if (x < first[other]) {                     //@ take
        second[other] = first[other];             //@ better
        first[other] = x;
      } else if (x > first[other] && x < second[other]) {   //@ second
        second[other] = x;                        //@ second
      } else continue;
      add(waiting, [x, other]);
    }
  }
  return -1;                                      //@ none
}

function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int secondShortest(int n, int[][] roads) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    int[] first = new int[n], second = new int[n];
    Arrays.fill(first, Integer.MAX_VALUE);
    Arrays.fill(second, Integer.MAX_VALUE);
    first[0] = 0;                                 //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, 0});                //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();                //@ take
      int d = next[0], town = next[1];
      if (d > second[town]) continue;             //@ old
      if (town == n - 1 && d > first[town]) return d;   //@ goal
      for (int[] road : near.get(town)) {
        int other = road[0], x = d + road[1];
        if (x < first[other]) {                   //@ take
          second[other] = first[other];           //@ better
          first[other] = x;
        } else if (x > first[other] && x < second[other]) {   //@ second
          second[other] = x;                      //@ second
        } else continue;
        waiting.add(new int[] {x, other});
      }
    }
    return -1;                                    //@ none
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

int secondShortest(int n, const vector<vector<int>>& roads) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<int> first(n, INT_MAX), second(n, INT_MAX);
  first[0] = 0;                                   //@ begin
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  waiting.push({0, 0});                           //@ begin
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();               //@ take
    waiting.pop();
    if (d > second[town]) continue;               //@ old
    if (town == n - 1 && d > first[town]) return d;   //@ goal
    for (auto [other, length] : near[town]) {
      int x = d + length;
      if (x < first[other]) {                     //@ take
        second[other] = first[other];             //@ better
        first[other] = x;
      } else if (x > first[other] && x < second[other]) {   //@ second
        second[other] = x;                        //@ second
      } else continue;
      waiting.push({x, other});
    }
  }
  return -1;                                      //@ none
}
`,
      },
    },
    {
      id: 'leave-the-best-way-once',
      name: 'Leave the best way at a single road',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Two ordinary searches, one from each end, and after them one look at each road in both directions.',
      idea: [
        'Measure all shortest lengths from the start and all shortest lengths to the goal. That takes two searches.',
        'Now take any road from `a` to `b` and force the van to use it: the shortest way to `a`, the road, and the shortest way on from `b`. This is as good as a way over this road can be. Do so for every road, in both directions.',
        'Some of these lengths equal the best one, because the road lies on a shortest way. The smallest that is larger is the answer.',
      ],
      right: 'Follow the second shortest way and ask in each town how long it gets with the shortest rest from here. In town 0 the answer is the best length, at the end it is the length of the van. In between it never falls. So there is one road on which it rises above the best for the first time. Up to this road the van drove a shortest way, and after it the shortest rest is allowed. That is one of the ways that were tried.',
      use: 'When you have two searches ready anyway. It also says where the van turns off, and it needs no second number in the search.',
      views: { map: { type: 'graph', label: 'at each town: from start + to goal' } },
      *steps({ n, roads }) {
        const goal = n - 1, A = search(n, roads, 0), B = search(n, roads, goal), best = A.far[goal]
        const notes = upTo(n).map((i) => (A.far[i] === FAR || B.far[i] === FAR ? undefined : `${A.far[i]} + ${B.far[i]}`))
        const draw = (at, say, vars = {}, way = [], look = 'now', road) => ({ at, say, vars, map: map(n, roads, { notes, tone: { kept: [0, goal].filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: pairs(way), ...(road ? { now: [road] } : {}) } }) })
        yield draw('search', best === FAR ? `Search from 0 and from ${goal}. They do not meet, so there is no way.` : `Two searches, from 0 and from ${goal}. At each town stands how far it is from the start and on to the goal. The painting needs ${best}.`, best === FAR ? {} : { best })
        if (best === FAR) { yield draw('end', 'The answer is -1.'); return -1 }
        let second = FAR, way = []
        for (const [a, b, l] of roads) {
          if (A.far[a] === FAR || B.far[a] === FAR) continue
          // Of the two directions, the one that is longer than the best way, but by less
          const ways = [[a, b], [b, a]].map(([x, y]) => [A.far[x] + l + B.far[y], x, y, `${x} to ${y} gives ${A.far[x]} + ${l} + ${B.far[y]} = ${A.far[x] + l + B.far[y]}`])
          const longer = ways.filter((w) => w[0] > best).sort((p, q) => p[0] - q[0]), [d, x, y] = longer[0] ?? ways[0], over = [...back(A.from, x), ...back(B.from, y).reverse()]
          const better = d > best && d < second, before = second
          if (better) { second = d; way = over }
          yield draw(better ? ['force', 'better'] : 'force', `Force the road ${a}, ${b}: ${ways.map((w) => w[3]).join(', ')}. ${better ? (before === FAR ? `${d} is the first length above ${best}` : `${d} lies between ${best} and ${before}`) : `Nothing between ${best} and ${second}`}.`, { best, ...(second === FAR ? {} : { second }) }, over, better ? 'good' : 'pair', [x, y])
        }
        yield draw('end', `Every road was forced once. The van needs ${second}, over ${way.join(', ')}.`, { best, second }, way, 'good')
        return second
      },
      code: {
        python: `
import heapq

def second_shortest(n, roads):
    near = [[] for _ in range(n)]
    for a, b, length in roads:
        near[a].append((b, length))
        near[b].append((a, length))
    far = float("inf")

    def search(start):
        distance = [far] * n
        distance[start] = 0
        waiting = [(0, start)]
        while waiting:
            d, town = heapq.heappop(waiting)
            if d > distance[town]:
                continue
            for other, length in near[town]:
                if d + length < distance[other]:
                    distance[other] = d + length
                    heapq.heappush(waiting, (d + length, other))
        return distance

    start, goal = search(0), search(n - 1)        #@ search
    best, second = start[n - 1], far              #@ search
    for a, b, length in roads:
        for x, y in ((a, b), (b, a)):
            d = start[x] + length + goal[y]       #@ force
            if best < d < second:                 #@ force
                second = d                        #@ better
    return second if second < far else -1         #@ end
`,
        js: `
function secondShortest(n, roads) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }

  const start = search(near, 0), goal = search(near, n - 1);   //@ search
  const best = start[n - 1];                      //@ search
  let second = Infinity;
  for (const [a, b, length] of roads) {
    for (const [x, y] of [[a, b], [b, a]]) {
      const d = start[x] + length + goal[y];      //@ force
      if (d > best && d < second) second = d;     //@ force better
    }
  }
  return second < Infinity ? second : -1;         //@ end
}

function search(near, from) {
  const distance = Array(near.length).fill(Infinity), waiting = [[0, from]];
  distance[from] = 0;
  while (waiting.length > 0) {
    const [d, town] = takeSmallest(waiting);
    if (d > distance[town]) continue;
    for (const [other, length] of near[town]) {
      if (d + length >= distance[other]) continue;
      distance[other] = d + length;
      add(waiting, [d + length, other]);
    }
  }
  return distance;
}

function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;

  static long[] search(List<List<int[]>> near, int from) {
    long[] distance = new long[near.size()];
    Arrays.fill(distance, FAR);
    distance[from] = 0;
    PriorityQueue<long[]> waiting = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    waiting.add(new long[] {0, from});
    while (!waiting.isEmpty()) {
      long[] next = waiting.poll();
      if (next[0] > distance[(int) next[1]]) continue;
      for (int[] road : near.get((int) next[1])) {
        long d = next[0] + road[1];
        if (d >= distance[road[0]]) continue;
        distance[road[0]] = d;
        waiting.add(new long[] {d, road[0]});
      }
    }
    return distance;
  }

  static int secondShortest(int n, int[][] roads) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    long[] start = search(near, 0), goal = search(near, n - 1);   //@ search
    long best = start[n - 1], second = FAR;       //@ search
    for (int[] road : roads) {
      for (int side = 0; side < 2; side++) {
        long d = start[road[side]] + road[2] + goal[road[1 - side]];   //@ force
        if (d > best && d < second) second = d;   //@ force better
      }
    }
    return second < FAR ? (int) second : -1;      //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

const long long FAR_AWAY = 1e17;

vector<long long> search(const vector<vector<pair<int, int>>>& near, int from) {
  vector<long long> distance(near.size(), FAR_AWAY);
  distance[from] = 0;
  using Entry = pair<long long, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> waiting;
  waiting.push({0, from});
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();
    waiting.pop();
    if (d > distance[town]) continue;
    for (auto [other, length] : near[town]) {
      if (d + length >= distance[other]) continue;
      distance[other] = d + length;
      waiting.push({d + length, other});
    }
  }
  return distance;
}

int secondShortest(int n, const vector<vector<int>>& roads) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  auto start = search(near, 0), goal = search(near, n - 1);   //@ search
  long long best = start[n - 1], second = FAR_AWAY;   //@ search
  for (const auto& road : roads) {
    for (int side = 0; side < 2; side++) {
      long long d = start[road[side]] + road[2] + goal[road[1 - side]];   //@ force
      if (d > best && d < second) second = d;     //@ force better
    }
  }
  return second < FAR_AWAY ? (int)second : -1;    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts another way of the same length',
      js: `
function secondShortest(n, roads) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity), near = Array.from({ length: n }, () => []);
  for (const [a, b, l] of roads) { near[a].push([b, l]); near[b].push([a, l]); }
  const waiting = [[0, 0]], out = Array(n).fill(0);
  while (waiting.length) {
    waiting.sort((x, y) => y[0] - x[0]);
    const [d, town] = waiting.pop();
    if (++out[town] > 2) continue;
    if (town === n - 1 && out[town] === 2) return d;
    for (const [other, l] of near[town]) waiting.push([d + l, other]);
  }
  return -1;
}
`,
    },
    {
      name: 'Never lets the van turn round',
      js: `
function secondShortest(n, roads) {
  const near = Array.from({ length: n }, () => []), lengths = new Set(), seen = Array(n).fill(false);
  for (const [a, b, l] of roads) { near[a].push([b, l]); near[b].push([a, l]); }
  let tries = 0;
  (function walk(town, d) {
    if (tries++ > 100000) return;
    if (town === n - 1) { lengths.add(d); return; }
    seen[town] = true;
    for (const [other, l] of near[town]) if (!seen[other]) walk(other, d + l);
    seen[town] = false;
  })(0, 0);
  return [...lengths].sort((a, b) => a - b)[1] ?? -1;
}
`,
    },
    {
      name: 'Hands on only the best number of each town',
      js: `
function secondShortest(n, roads) {
  const first = Array(n).fill(Infinity), second = Array(n).fill(Infinity);
  first[0] = 0;
  for (let more = true; more;) {
    more = false;
    for (const [a, b, l] of roads) for (const [x, y] of [[a, b], [b, a]]) if (first[x] + l < first[y]) { first[y] = first[x] + l; more = true; }
  }
  for (const [a, b, l] of roads) for (const [x, y] of [[a, b], [b, a]]) { const d = first[x] + l; if (d > first[y] && d < second[y]) second[y] = d; }
  return second[n - 1] < Infinity ? second[n - 1] : -1;
}
`,
    },
    {
      name: 'Always turns round on the way of the painting',
      js: `
function secondShortest(n, roads) {
  const far = Array(n).fill(Infinity), last = [];
  far[0] = 0;
  for (let more = true; more;) {
    more = false;
    for (const [a, b, l] of roads) for (const [x, y] of [[a, b], [b, a]]) if (far[x] + l < far[y]) { far[y] = far[x] + l; last[y] = [x, l]; more = true; }
  }
  if (far[n - 1] === Infinity) return -1;
  let short = Infinity;
  for (let x = n - 1; x !== 0; x = last[x][0]) short = Math.min(short, last[x][1]);
  return far[n - 1] + 2 * short;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a second way that is just as short', text: 'If two different ways have the smallest length, the next way in line is not longer. The van would arrive together with the painting. Compare lengths, not ways.', wrong: 'Counts another way of the same length', shows: { n: 4, roads: [[0, 1, 2], [1, 3, 2], [0, 2, 1], [2, 3, 3], [0, 3, 6]] } },
    { title: 'Forbidding to turn round', text: 'A shortest way never visits a town twice, but the second shortest often does. Going to and fro on a short road costs only twice its length.', wrong: 'Never lets the van turn round', shows: { n: 3, roads: [[0, 1, 5], [1, 2, 5], [0, 2, 30]] } },
    { title: 'Handing on only the best number', text: 'The van may have made its detour long before the goal. Then each town after it has to pass on its second number as well, or the detour is forgotten.', wrong: 'Hands on only the best number of each town', shows: { n: 4, roads: [[0, 1, 5], [0, 1, 6], [1, 2, 5], [2, 3, 5]] } },
    { title: 'Turning round only on the best way', text: 'Driving to and fro on the shortest road of the best way gives a length that is longer, but not always the next one. The short road may lie beside the way, or another way is only a little longer.', wrong: 'Always turns round on the way of the painting', shows: { n: 3, roads: [[0, 2, 5], [0, 1, 1], [1, 2, 8]] } },
  ],
  questions: [
    { q: 'Why not remove one road of the shortest way after the other?', a: 'That finds the best way that avoids some road of the shortest one. It is the right idea when no town may be visited twice and a way of equal length counts as well. Here the van may turn round, and such ways would be missed.' },
    { q: 'Is there always a second way?', a: 'If the goal can be reached at all, yes. The van can drive to and fro on the last road, which adds twice its length. So the answer is -1 only when there is no way.' },
    { q: 'How do I find the k-th shortest way?', a: 'With turning round allowed, let every town come out of the heap k times. With each town visited only once it gets harder: the method of Yen repeats the search with parts of the known ways closed.' },
    { q: 'What changes if roads lead in one direction only?', a: 'Turning round is then only possible on a circle of roads, so there may be a way but no second one. For the search towards the goal all roads have to be turned around.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'count-the-shortest-ways', 'cheapest-way-with-few-stops'],
}
