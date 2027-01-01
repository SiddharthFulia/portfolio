const FAR = Infinity
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const flights = (u) => (u === 1 ? '1 flight' : `${u} flights`)
const FIRST = '0,1,3,1,4,4,0,2,1,2,3,9,3,4,1,1,3,5'
const FLAT = [[0, 0.5], [1, 1], [0.95, 0], [2.3, 0], [3.3, 0.5]]
const map = (n, paths, more = {}) => ({ nodes: upTo(n), edges: paths, ...(String(paths) === FIRST ? { pos: FLAT } : {}), ...more })
// One floor of the house for each number of flights: floor u, town t is point u * n + t
const house = (n, paths, k, more = {}, extra = []) => ({
  nodes: upTo((k + 1) * n).map((i) => i % n),
  edges: [...upTo(k + 1).flatMap((u) => paths.map(([a, b, l]) => [u * n + a, u * n + b, l])), ...extra],
  pos: upTo((k + 1) * n).map((i) => { const t = i % n, u = (i - t) / n, [x, y] = String(paths) === FIRST ? FLAT[t] : [t * 0.8, t % 2 ? 0 : 0.6]; return [x, y + 1.75 * u] }),
  ...more,
})
const less = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false }
const nearOf = (n, paths) => { const near = upTo(n).map(() => []); for (const [a, b, l] of paths) { near[a].push([b, l]); near[b].push([a, l]) } return near }

export default {
  rank: 453,
  title: 'A ticket for k free roads',
  known: ['layered graph', "Dijkstra's algorithm", 'state space search'],
  also: ['shortest path with k free edges', 'k zero cost flights', 'shortest path in a layered graph'],
  level: 'hard',
  sections: ['heaps'],
  tags: ['shortest path', 'graph', 'heap', 'dynamic programming'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'An old carpet carries you along a path in no time, but only for a few flights. Where do you fly to reach the palace soonest?',

  task: [
    'You live in town 0 and want to get to the palace in town `n - 1`. Each entry `[a, b, minutes]` of the list `paths` is a way between two towns, with the time it takes on foot. You can walk it in both directions.',
    'You own an old flying carpet. It can carry you along one path, from one end to the other, in 0 minutes. After `k` flights it falls apart. You choose on which paths you fly, and you need not use all flights.',
    'Return the fewest minutes in which you can be at the palace, or -1 if no way leads there.',
  ],
  call: {
    name: 'quickestTrip',
    takes: {
      n: { type: 'int', label: 'Towns', min: 2, max: 5000, most: 6 },
      paths: { type: 'int[][]', label: 'Paths (a, b, minutes)', min: 0, max: 100000, least: 0, upTo: 10000, most: 8 },
      k: { type: 'int', label: 'Flights', min: 0, max: 5, most: 2 },
    },
    gives: 'int',
    valid({ n, paths }) {
      for (const p of paths) {
        if (p.length !== 3) return 'Each path needs two towns and its minutes, such as [0, 1, 5].'
        if (p[0] >= n || p[1] >= n) return `There is no town ${Math.max(p[0], p[1])}. With ${n} towns the last one is ${n - 1}.`
        if (p[0] === p[1]) return `A path leads from town ${p[0]} to itself.`
        if (p[2] < 1) return 'A path takes at least 1 minute.'
      }
    },
  },
  examples: [
    { in: { n: 5, paths: [[0, 1, 3], [1, 4, 4], [0, 2, 1], [2, 3, 9], [3, 4, 1], [1, 3, 5]], k: 1 }, out: 2, why: 'Walk from 0 to 2, fly to 3 and walk to 4: 1 + 0 + 1. On foot this way is the slowest of all, with 11 minutes.' },
    { in: { n: 3, paths: [[0, 1, 4], [1, 2, 6]], k: 2 }, out: 0, why: 'There are only two paths, and the carpet carries you along both.' },
    { in: { n: 4, paths: [[0, 1, 3], [1, 3, 8], [0, 2, 5], [2, 3, 5]], k: 0 }, out: 10, why: 'Without the carpet you walk over 2, which takes 5 + 5.' },
  ],
  limits: [
    { is: '2 to 5,000 towns, 0 to 10,000 paths', so: 'One search over all paths takes a moment. A new search for each choice of flights would not come to an end.' },
    { is: '0 to 5 flights', so: 'A small number, so an algorithm may do its work anew for each number of flights.' },
    { is: '1 to 100,000 minutes for a path', met: ({ paths }) => paths.some((p) => p[2] === 100000) },
  ],
  hints: [
    'Take the quickest way on foot and fly over its longest path. Can you find a map on which another way is better?',
    'You stand in a town. What else do you have to know, apart from the minutes so far, to say how the trip can go on?',
    'Imagine a house in which every floor shows the whole map. Where you are is a town and a floor. When do you change the floor, and what does it cost?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'blue: by carpet, numbers: minutes on foot' } },
    *steps({ n, paths, k }) {
      const draw = (say, way = [], fly = [], look = 'good', vars = {}) => ({ say, vars, map: map(n, paths, { tone: { kept: [0, n - 1].filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: pairs(way), pair: fly } }) })
      yield draw(`You start at 0, the palace is at ${n - 1}. The carpet lasts for ${flights(k)}.`)
      yield draw('On foot the quickest way is 0, 1, 4: 3 + 4 = 7 minutes.', [0, 1, 4], [], 'kept', { minutes: 7 })
      yield draw('Fly over the longer part of it, from 1 to 4, and only 3 minutes are left.', [0, 1, 4], [[1, 4]], 'bad', { minutes: 3 })
      yield draw('Look at 0, 2, 3, 4 instead. On foot it takes 1 + 9 + 1 = 11 minutes.', [0, 2, 3, 4], [], 'kept', { minutes: 11 })
      yield draw('But one flight takes away the 9. Now it is 1 + 0 + 1 = 2 minutes.', [0, 2, 3, 4], [[2, 3]], 'good', { minutes: 2 })
      yield draw('No trip with one flight is quicker, so the answer is 2. A slow way on foot can be the best one with a carpet.', [0, 2, 3, 4], [[2, 3]], 'good', { minutes: 2 })
    },
  },
  cases: [
    { name: 'More flights than paths', in: { n: 2, paths: [[0, 1, 5]], k: 2 } },
    { name: 'No way to the palace', in: { n: 4, paths: [[0, 1, 2], [2, 3, 2]], k: 2 } },
    { name: 'No paths at all', in: { n: 3, paths: [], k: 5 } },
    { name: 'The palace is next door', in: { n: 3, paths: [[0, 2, 7], [1, 0, 9]], k: 2 } },
    { name: 'The longest path leads elsewhere', in: { n: 4, paths: [[0, 1, 6], [1, 3, 7], [1, 2, 50]], k: 1 } },
    { name: 'Save the flight for later', in: { n: 5, paths: [[0, 1, 4], [1, 2, 3], [2, 3, 20], [3, 4, 2]], k: 1 } },
    { name: 'Three flights and a long chain', in: { n: 6, paths: [[0, 1, 9], [1, 2, 2], [2, 3, 8], [3, 4, 7], [4, 5, 3]], k: 3 } },
    { name: 'A detour with one long path', in: { n: 6, paths: [[0, 1, 5], [1, 5, 5], [0, 2, 1], [2, 3, 100000], [3, 4, 1], [4, 5, 1]], k: 1 } },
    { name: 'Two long paths, two flights', in: { n: 6, paths: [[0, 1, 4], [1, 3, 4], [3, 5, 4], [0, 2, 40], [2, 4, 1], [4, 5, 40]], k: 2 } },
  ],
  large: [500, 5000],
  random(r, n = r.int(2, 6)) {
    const big = n > 8, paths = []
    if (big) { for (let i = 1; i < n; i++) paths.push([i, r.int(Math.max(0, i - 20), i - 1), r.int(1, 1000)]); while (paths.length < 2 * n) { const a = r.int(0, n - 1), b = Math.min(n - 1, r.int(Math.max(0, a - 100), a + 100)); if (a !== b) paths.push([a, b, r.int(1, 5000)]) } } else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (paths.length < 8 && r.chance(0.55)) paths.push([a, b, r.int(1, 12)])
    return { n, paths: r.shuffle(paths), k: big ? 3 : r.int(0, 2) }
  },
  worst: (n) => ({ n, paths: Array.from({ length: 2 * n }, (_, i) => (i < n - 1 ? [i, i + 1, 1 + ((i * 7) % 50)] : [i % (n - 3), (i % (n - 3)) + 3, 150 - (i % 90)])), k: 5 }),

  approaches: [
    {
      id: 'choose-the-flights',
      name: 'Try every choice of flights',
      time: 'O(C(m, k) · n · m)', space: 'O(n + m)',
      cost: 'C(m, k) is the number of ways to choose k of the m paths. Choices with fewer flights come on top, few of them if m is much larger than k. For each choice, up to n rounds over all paths measure the way.',
      idea: [
        'Decide on which paths you fly. Those take 0 minutes, all others take their time on foot. Now it is an ordinary map, and you can measure the shortest way to the palace.',
        'Do this for every choice of at most `k` paths and remember the smallest number of minutes.',
      ],
      right: 'The best trip flies over certain paths, and this very choice is tried. Its measured time is not larger than that of the best trip. It cannot be smaller either, because every measured way is a trip you could really make with at most `k` flights.',
      use: 'For a map with a few paths, or to check a faster solution.',
      views: { map: { type: 'graph', label: 'blue: by carpet, green: the best trip so far' } },
      *steps({ n, paths, k }) {
        let best = FAR, bestShow = null, tried = 0, shown = 0
        const draw = (at, say, way, fly, look, vars = {}) => ({ at, say, vars: { ...(best < FAR ? { best } : {}), ...vars }, map: map(n, paths, { tone: { kept: [0, n - 1].filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: pairs(way), pair: fly } }) })
        yield draw('begin', `${paths.length} paths and ${flights(k)}. Try every choice of paths to fly over.`, [], [], 'kept')
        function* choose(i, left, fly) {
          if (i < paths.length) {
            if (left) yield* choose(i + 1, left - 1, [...fly, i])
            yield* choose(i + 1, left, fly)
            return
          }
          const far = Array(n).fill(FAR), from = Array(n).fill(null)
          far[0] = 0
          for (let more = true; more;) { more = false; paths.forEach(([a, b, l], p) => { for (const [x, y] of [[a, b], [b, a]]) { const d = far[x] + (fly.includes(p) ? 0 : l); if (d < far[y]) { far[y] = d; from[y] = x; more = true } } }) }
          tried++
          const d = far[n - 1], way = d === FAR ? [] : [n - 1]
          while (way.length && from[way[0]] !== null) way.unshift(from[way[0]])
          const flown = fly.map((p) => paths[p].slice(0, 2)), where = fly.length ? `Fly over ${list(flown.map(([a, b]) => `${a} to ${b}`))}` : 'Do not fly at all'
          if (d < best) { best = d; bestShow = [way, flown]; yield draw(['measure', 'better'], `${where}: over ${way.join(', ')} it takes ${d} minutes. That is the best so far.`, way, flown, 'good', { trip: d }) } else if (d < FAR && shown++ < 12) yield draw('measure', `${where}: ${d} minutes over ${way.join(', ')}. Not less than ${best}.`, way, flown, 'kept', { trip: d })
        }
        yield* choose(0, k, [])
        yield draw('end', best === FAR ? 'No choice led to the palace. The answer is -1.' : `All ${tried} choices are measured. The quickest trip takes ${best} minutes.`, ...(bestShow ?? [[], []]), 'good')
        return best === FAR ? -1 : best
      },
      code: {
        python: `
def quickest_trip(n, paths, k):
    far = float("inf")
    best = far                                    #@ begin
    flown = [False] * len(paths)

    def measure():
        distance = [far] * n
        distance[0] = 0
        changed = True
        while changed:
            changed = False
            for i, (a, b, minutes) in enumerate(paths):
                step = 0 if flown[i] else minutes   #@ measure
                for x, y in ((a, b), (b, a)):
                    if distance[x] + step < distance[y]:
                        distance[y] = distance[x] + step   #@ measure
                        changed = True
        return distance[n - 1]

    def choose(i, left):
        nonlocal best
        if i == len(paths):
            best = min(best, measure())           #@ better
            return
        if left > 0:
            flown[i] = True
            choose(i + 1, left - 1)
            flown[i] = False
        choose(i + 1, left)

    choose(0, k)                                  #@ begin
    return best if best < far else -1             #@ end
`,
        js: `
function quickestTrip(n, paths, k) {
  let best = Infinity;                            //@ begin
  const flown = Array(paths.length).fill(false);

  function measure() {
    const distance = Array(n).fill(Infinity);
    distance[0] = 0;
    let changed = true;
    while (changed) {
      changed = false;
      for (let i = 0; i < paths.length; i++) {
        const [a, b, minutes] = paths[i], step = flown[i] ? 0 : minutes;   //@ measure
        for (const [x, y] of [[a, b], [b, a]]) {
          if (distance[x] + step >= distance[y]) continue;
          distance[y] = distance[x] + step;       //@ measure
          changed = true;
        }
      }
    }
    return distance[n - 1];
  }

  function choose(i, left) {
    if (i === paths.length) {
      best = Math.min(best, measure());           //@ better
      return;
    }
    if (left > 0) {
      flown[i] = true;
      choose(i + 1, left - 1);
      flown[i] = false;
    }
    choose(i + 1, left);
  }

  choose(0, k);                                   //@ begin
  return best < Infinity ? best : -1;             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = Integer.MAX_VALUE / 2;
  static int[][] paths;
  static boolean[] flown;
  static int n, best;

  static int measure() {
    int[] distance = new int[n];
    Arrays.fill(distance, FAR);
    distance[0] = 0;
    boolean changed = true;
    while (changed) {
      changed = false;
      for (int i = 0; i < paths.length; i++) {
        int step = flown[i] ? 0 : paths[i][2];    //@ measure
        for (int side = 0; side < 2; side++) {
          int x = paths[i][side], y = paths[i][1 - side];
          if (distance[x] + step >= distance[y]) continue;
          distance[y] = distance[x] + step;       //@ measure
          changed = true;
        }
      }
    }
    return distance[n - 1];
  }

  static void choose(int i, int left) {
    if (i == paths.length) {
      best = Math.min(best, measure());           //@ better
      return;
    }
    if (left > 0) {
      flown[i] = true;
      choose(i + 1, left - 1);
      flown[i] = false;
    }
    choose(i + 1, left);
  }

  static int quickestTrip(int towns, int[][] ways, int k) {
    n = towns;
    paths = ways;
    flown = new boolean[paths.length];
    best = FAR;                                   //@ begin
    choose(0, k);                                 //@ begin
    return best < FAR ? best : -1;                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

const int FAR_AWAY = INT_MAX / 2;

int measure(int n, const vector<vector<int>>& paths, const vector<bool>& flown) {
  vector<int> distance(n, FAR_AWAY);
  distance[0] = 0;
  bool changed = true;
  while (changed) {
    changed = false;
    for (int i = 0; i < (int)paths.size(); i++) {
      int step = flown[i] ? 0 : paths[i][2];      //@ measure
      for (int side = 0; side < 2; side++) {
        int x = paths[i][side], y = paths[i][1 - side];
        if (distance[x] + step >= distance[y]) continue;
        distance[y] = distance[x] + step;         //@ measure
        changed = true;
      }
    }
  }
  return distance[n - 1];
}

void choose(int n, const vector<vector<int>>& paths, vector<bool>& flown, int i, int left,
            int& best) {
  if (i == (int)paths.size()) {
    best = min(best, measure(n, paths, flown));   //@ better
    return;
  }
  if (left > 0) {
    flown[i] = true;
    choose(n, paths, flown, i + 1, left - 1, best);
    flown[i] = false;
  }
  choose(n, paths, flown, i + 1, left, best);
}

int quickestTrip(int n, const vector<vector<int>>& paths, int k) {
  int best = FAR_AWAY;                            //@ begin
  vector<bool> flown(paths.size(), false);
  choose(n, paths, flown, 0, k, best);            //@ begin
  return best < FAR_AWAY ? best : -1;             //@ end
}
`,
      },
    },
    {
      id: 'a-floor-for-each-flight',
      name: 'A house with a floor for each flight',
      time: 'O(k · (n + m) log(k · n))', space: 'O(k · n + m)',
      cost: 'The house has k + 1 floors with n towns each. Every path is there once on each floor and leads twice to the floor below.',
      idea: [
        'In a town it matters how many flights you have used, because this decides what is still possible. So one place becomes several: the town with 0 flights used, with 1, and so on.',
        'Imagine a house in which every floor shows the whole map. You start on the top floor. Walking along a path keeps you on your floor and takes its minutes. Flying along it takes 0 minutes and brings you to the other end, one floor down. There is no way up again, and on the lowest floor the carpet is gone.',
        'What is left is one large map without any special rule. Always go on from the place that is reached soonest. As soon as it is the turn of the palace, on any floor, that is the answer.',
      ],
      right: 'Each trip with at most `k` flights is a way through the house and takes the same time, and each way through the house is such a trip. No step takes less than 0 minutes. So the place that is reached soonest cannot be reached any sooner over another one that is still waiting.',
      use: 'Whenever a rule says "at most so many times": put the number into the place, and an ordinary search does the rest.',
      growth: false,
      views: { house: { type: 'graph', label: 'blue lines: flights, each one floor down' }, table: { type: 'grid', label: 'fewest minutes, a row for each floor' } },
      *steps({ n, paths, k }) {
        const near = nearOf(n, paths), soonest = upTo(k + 1).map(() => Array(n).fill(FAR)), heap = [], done = [], from = new Map()
        const spot = (u, t) => u * n + t, heads = upTo(k + 1).map(String)
        const draw = (at, say, vars = {}, now, fresh = [], end) => {
          const way = [], hot = now ? spot(...now) : undefined, falls = ([a, b]) => Math.floor(a / n) !== Math.floor(b / n)
          if (end !== undefined) for (let x = end; from.has(x); x = from.get(x)) way.push([from.get(x), x])
          const links = end !== undefined ? way : [...new Set([...done, ...fresh.map(([u, t]) => spot(u, t))])].filter((x) => from.has(x)).map((x) => [from.get(x), x]), walked = links.filter((e) => !falls(e))
          return {
            at, say, vars,
            house: house(n, paths, k, { tone: { good: end === undefined ? done : [end, ...way.map((e) => e[0])], pair: fresh.map(([u, t]) => spot(u, t)), now: hot === undefined || end !== undefined ? [] : [hot] }, paths: { good: walked.filter((e) => end !== undefined || e[0] !== hot), now: end === undefined ? walked.filter((e) => e[0] === hot) : [], pair: links.filter(falls) } }, links.filter(falls)),
            table: { rows: soonest, top: upTo(n), left: heads, tone: { good: done.map((x) => [Math.floor(x / n), x % n]), pair: fresh, now: now ? [now] : [] } },
          }
        }
        soonest[0][0] = 0
        heap.push([0, 0, 0])
        yield draw('begin', `${k + 1} ${k ? 'floors' : 'floor'}, and the whole map on each. You start at 0 on the top floor, with 0 flights used and 0 minutes.`, {}, [0, 0])
        while (heap.length) {
          heap.sort((x, y) => (less(x, y) ? -1 : 1))
          const [d, used, town] = heap.shift(), where = `${town} on floor ${used}`
          if (d > soonest[used][town]) { yield draw('old', `Next would be ${where} with ${d} minutes, but it was reached after ${soonest[used][town]} already. Skip it.`, { d, used, town }, [used, town]); continue }
          if (town === n - 1) { done.push(spot(used, town)); yield draw('goal', `Next is the palace, ${where}, after ${d} minutes. Everything still waiting is at least as late. The answer is ${d}.`, { d, used, town }, [used, town], [], spot(used, town)); return d }
          const walk = [], fly = []
          for (const [other, l] of near[town]) for (const [u, x, to] of [[used, d + l, walk], [used + 1, d, fly]]) {
            if (u > k || x >= soonest[u][other]) continue
            soonest[u][other] = x
            from.set(spot(u, other), spot(used, town))
            heap.push([x, u, other])
            if (!to.some((q) => q[1] === other)) to.push([u, other])
          }
          const told = [walk.length ? `On foot: ${walk.map(([u, t]) => `${t} after ${soonest[u][t]}`).join(', ')}.` : '', fly.length ? `By carpet, one floor down: ${list(fly.map((q) => q[1]))} after ${d}.` : '']
          yield draw(['take', ...(walk.length ? ['walk'] : []), ...(fly.length ? ['fly'] : [])], `Next is ${where}, after ${d}. ${walk.length + fly.length ? told.filter(Boolean).join(' ') : 'From there nothing is reached sooner.'}`, { d, used, town }, [used, town], [...walk, ...fly])
          done.push(spot(used, town))
        }
        yield draw('none', 'Nothing is waiting any more, and the palace was not reached on any floor. The answer is -1.')
        return -1
      },
      code: {
        python: `
import heapq

def quickest_trip(n, paths, k):
    near = [[] for _ in range(n)]
    for a, b, minutes in paths:
        near[a].append((b, minutes))
        near[b].append((a, minutes))

    soonest = [[float("inf")] * n for _ in range(k + 1)]
    soonest[0][0] = 0                             #@ begin
    waiting = [(0, 0, 0)]                         #@ begin
    while waiting:
        d, used, town = heapq.heappop(waiting)
        if town == n - 1:                         #@ goal
            return d                              #@ goal
        if d > soonest[used][town]:               #@ old
            continue                              #@ old
        for other, minutes in near[town]:
            if d + minutes < soonest[used][other]:   #@ take
                soonest[used][other] = d + minutes #@ walk
                heapq.heappush(waiting, (d + minutes, used, other))  #@ walk
            if used < k and d < soonest[used + 1][other]:   #@ take
                soonest[used + 1][other] = d      #@ fly
                heapq.heappush(waiting, (d, used + 1, other))  #@ fly
    return -1                                     #@ none
`,
        js: `
function quickestTrip(n, paths, k) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of paths) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }

  const soonest = Array.from({ length: k + 1 }, () => Array(n).fill(Infinity));
  soonest[0][0] = 0;                              //@ begin
  const waiting = [[0, 0, 0]];                    //@ begin
  while (waiting.length > 0) {
    const [d, used, town] = takeSmallest(waiting);
    if (town === n - 1) return d;                 //@ goal
    if (d > soonest[used][town]) continue;        //@ old
    for (const [other, minutes] of near[town]) {
      if (d + minutes < soonest[used][other]) {   //@ take
        soonest[used][other] = d + minutes;       //@ walk
        add(waiting, [d + minutes, used, other]); //@ walk
      }
      if (used < k && d < soonest[used + 1][other]) {   //@ take
        soonest[used + 1][other] = d;             //@ fly
        add(waiting, [d, used + 1, other]);       //@ fly
      }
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
  static int quickestTrip(int n, int[][] paths, int k) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] path : paths) {
      near.get(path[0]).add(new int[] {path[1], path[2]});
      near.get(path[1]).add(new int[] {path[0], path[2]});
    }

    int[][] soonest = new int[k + 1][n];
    for (int[] floor : soonest) Arrays.fill(floor, Integer.MAX_VALUE);
    soonest[0][0] = 0;                            //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, 0, 0});             //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();
      int d = next[0], used = next[1], town = next[2];
      if (town == n - 1) return d;                //@ goal
      if (d > soonest[used][town]) continue;      //@ old
      for (int[] path : near.get(town)) {
        int other = path[0], minutes = path[1];
        if (d + minutes < soonest[used][other]) { //@ take
          soonest[used][other] = d + minutes;     //@ walk
          waiting.add(new int[] {d + minutes, used, other}); //@ walk
        }
        if (used < k && d < soonest[used + 1][other]) {   //@ take
          soonest[used + 1][other] = d;           //@ fly
          waiting.add(new int[] {d, used + 1, other}); //@ fly
        }
      }
    }
    return -1;                                    //@ none
  }
}
`,
        cpp: `
#include <array>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int quickestTrip(int n, const vector<vector<int>>& paths, int k) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& path : paths) {
    near[path[0]].push_back({path[1], path[2]});
    near[path[1]].push_back({path[0], path[2]});
  }

  vector<vector<int>> soonest(k + 1, vector<int>(n, INT_MAX));
  soonest[0][0] = 0;                              //@ begin
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> waiting;
  waiting.push({0, 0, 0});                        //@ begin
  while (!waiting.empty()) {
    auto [d, used, town] = waiting.top();
    waiting.pop();
    if (town == n - 1) return d;                  //@ goal
    if (d > soonest[used][town]) continue;        //@ old
    for (auto [other, minutes] : near[town]) {
      if (d + minutes < soonest[used][other]) {   //@ take
        soonest[used][other] = d + minutes;       //@ walk
        waiting.push({d + minutes, used, other}); //@ walk
      }
      if (used < k && d < soonest[used + 1][other]) {   //@ take
        soonest[used + 1][other] = d;             //@ fly
        waiting.push({d, used + 1, other});       //@ fly
      }
    }
  }
  return -1;                                      //@ none
}
`,
      },
    },
    {
      id: 'one-floor-after-the-other',
      name: 'Finish one floor, then go to the next',
      time: 'O(k · (n + m) log n)', space: 'O(n + m)',
      cost: 'One search for each of the k + 1 floors. Only two rows of numbers are kept, the last floor and the new one.',
      idea: [
        'From a lower floor nobody comes back up. So you can finish the top floor completely before you look at the next one.',
        'Row 0 holds the times on foot. For the next row, let everybody fly once: a town is reached at the time of its best neighbour in the row above. Then let them walk on from all these towns at the same time, as long as that makes a town sooner.',
        'After `k` flights the last row holds the answer. If a flight changes nothing at all, stop earlier.',
      ],
      right: 'Think of the last flight of the best trip to a town. Before it, at most one flight less was used, and for this the row above has the best time. After it, you only walk, and that is what the search on the new row does. A town that does not profit from the flight keeps its old time, so "at most" is covered as well.',
      use: 'When memory is short, or when you want to know what each further flight is worth: the last column shows it row by row.',
      growth: false,
      views: { map: { type: 'graph', label: 'blue: flown in this row, green: walked on' }, table: { type: 'grid', label: 'fewest minutes, a row for each flight' } },
      *steps({ n, paths, k }) {
        const near = nearOf(n, paths), rows = upTo(k + 1).map(() => Array(n).fill('')), row = Array(n).fill(FAR)
        let u = 0
        const links = { pair: [], good: [] }
        const draw = (at, say, tone = {}, spots = {}, arrows = []) => ({ at, say, vars: { flights: u }, map: map(n, paths, { tone: spots, paths: links }), table: { rows, top: upTo(n), left: upTo(k + 1).map(String), tone, arrows } })
        function* walkOn(line) {
          const waiting = upTo(n).filter((t) => line[t] < FAR).map((t) => [line[t], t])
          while (waiting.length) {
            waiting.sort((x, y) => (less(x, y) ? -1 : 1))
            const [d, town] = waiting.shift()
            if (d > line[town]) continue
            const fresh = []
            for (const [other, l] of near[town]) if (d + l < line[other]) { line[other] = d + l; waiting.push([d + l, other]); fresh.push(other); links.good.push([town, other]); links.pair = links.pair.filter(([, b]) => b !== other); links.good = links.good.filter(([a, b]) => b !== other || a === town) }
            if (!fresh.length) continue
            rows[u] = [...line]
            yield draw('walk', `Walk on from ${town}, which is reached after ${d}: ${list(fresh.map((x) => `${x} after ${line[x]}`))}.`, { now: [[u, town]], good: fresh.map((x) => [u, x]) }, { now: [town], good: fresh })
          }
        }
        row[0] = 0
        rows[0] = [...row]
        yield draw('begin', 'Row 0 is without the carpet. You are at 0 after 0 minutes.', { now: [[0, 0]] }, { now: [0] })
        yield* walkOn(row)
        let line = row
        for (u = 1; u <= k; u++) {
          const next = [...line], came = Array(n).fill(null)
          for (const [a, b] of paths) for (const [x, y] of [[a, b], [b, a]]) if (line[x] < next[y]) { next[y] = line[x]; came[y] = x }
          const fresh = upTo(n).filter((t) => came[t] !== null)
          links.pair = fresh.map((t) => [came[t], t]); links.good = []
          rows[u] = [...next]
          if (!fresh.length) { yield draw('same', `Flight ${u} brings nobody anywhere sooner. More flights will not help either.`); rows[k] = [...line]; line = next; break }
          const groups = [...new Set(fresh.map((t) => came[t]))].map((x) => `${list(fresh.filter((t) => came[t] === x))} from ${x} after ${next[fresh.find((t) => came[t] === x)]}`)
          yield draw('fly', `Row ${u}: fly once from the row above, for 0 minutes. That reaches ${groups.join(', ')}.`, { pair: fresh.map((t) => [u, t]) }, { pair: fresh }, fresh.map((t) => [[u - 1, came[t]], [u, t]]))
          yield* walkOn(next)
          line = next
        }
        u = Math.min(u, k)
        const d = line[n - 1]
        yield draw('end', d === FAR ? 'The palace is not reached in any row. The answer is -1.' : `The last column of the last row says it: with up to ${flights(k)} you are at the palace after ${d} minutes.`, d === FAR ? {} : { good: [[k, n - 1]] }, d === FAR ? {} : { good: [n - 1] })
        return d === FAR ? -1 : d
      },
      code: {
        python: `
import heapq

def quickest_trip(n, paths, k):
    near = [[] for _ in range(n)]
    for a, b, minutes in paths:
        near[a].append((b, minutes))
        near[b].append((a, minutes))
    far = float("inf")

    def walk_on(row):
        waiting = [(d, town) for town, d in enumerate(row) if d < far]
        heapq.heapify(waiting)
        while waiting:
            d, town = heapq.heappop(waiting)
            if d > row[town]:
                continue
            for other, minutes in near[town]:
                if d + minutes < row[other]:
                    row[other] = d + minutes      #@ walk
                    heapq.heappush(waiting, (row[other], other))   #@ walk

    row = [0] + [far] * (n - 1)                   #@ begin
    walk_on(row)
    for _ in range(k):
        after = row[:]
        for a, b, _ in paths:
            after[a] = min(after[a], row[b])      #@ fly
            after[b] = min(after[b], row[a])      #@ fly
        if after == row:                          #@ same
            break                                 #@ same
        walk_on(after)
        row = after
    return row[n - 1] if row[n - 1] < far else -1   #@ end
`,
        js: `
function quickestTrip(n, paths, k) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of paths) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }

  function walkOn(row) {
    const waiting = [];
    for (let i = 0; i < n; i++) if (row[i] < Infinity) add(waiting, [row[i], i]);
    while (waiting.length > 0) {
      const [d, town] = takeSmallest(waiting);
      if (d > row[town]) continue;
      for (const [other, minutes] of near[town]) {
        if (d + minutes >= row[other]) continue;
        row[other] = d + minutes;                 //@ walk
        add(waiting, [row[other], other]);        //@ walk
      }
    }
  }

  let row = Array(n).fill(Infinity);
  row[0] = 0;                                     //@ begin
  walkOn(row);
  for (let flight = 1; flight <= k; flight++) {
    const after = [...row];
    for (const [a, b] of paths) {
      after[a] = Math.min(after[a], row[b]);      //@ fly
      after[b] = Math.min(after[b], row[a]);      //@ fly
    }
    if (after.every((d, i) => d === row[i])) break;   //@ same
    walkOn(after);
    row = after;
  }
  return row[n - 1] < Infinity ? row[n - 1] : -1; //@ end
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
  static final int FAR = Integer.MAX_VALUE;

  static void walkOn(List<List<int[]>> near, int[] row) {
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    for (int i = 0; i < row.length; i++) {
      if (row[i] < FAR) waiting.add(new int[] {row[i], i});
    }
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();
      if (next[0] > row[next[1]]) continue;
      for (int[] path : near.get(next[1])) {
        int d = next[0] + path[1];
        if (d >= row[path[0]]) continue;
        row[path[0]] = d;                         //@ walk
        waiting.add(new int[] {d, path[0]});      //@ walk
      }
    }
  }

  static int quickestTrip(int n, int[][] paths, int k) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] path : paths) {
      near.get(path[0]).add(new int[] {path[1], path[2]});
      near.get(path[1]).add(new int[] {path[0], path[2]});
    }

    int[] row = new int[n];
    Arrays.fill(row, FAR);
    row[0] = 0;                                   //@ begin
    walkOn(near, row);
    for (int flight = 1; flight <= k; flight++) {
      int[] after = row.clone();
      for (int[] path : paths) {
        after[path[0]] = Math.min(after[path[0]], row[path[1]]);   //@ fly
        after[path[1]] = Math.min(after[path[1]], row[path[0]]);   //@ fly
      }
      if (Arrays.equals(after, row)) break;       //@ same
      walkOn(near, after);
      row = after;
    }
    return row[n - 1] < FAR ? row[n - 1] : -1;    //@ end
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

void walkOn(const vector<vector<pair<int, int>>>& near, vector<int>& row) {
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  for (int i = 0; i < (int)row.size(); i++) {
    if (row[i] < INT_MAX) waiting.push({row[i], i});
  }
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();
    waiting.pop();
    if (d > row[town]) continue;
    for (auto [other, minutes] : near[town]) {
      if (d + minutes >= row[other]) continue;
      row[other] = d + minutes;                   //@ walk
      waiting.push({row[other], other});          //@ walk
    }
  }
}

int quickestTrip(int n, const vector<vector<int>>& paths, int k) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& path : paths) {
    near[path[0]].push_back({path[1], path[2]});
    near[path[1]].push_back({path[0], path[2]});
  }

  vector<int> row(n, INT_MAX);
  row[0] = 0;                                     //@ begin
  walkOn(near, row);
  for (int flight = 1; flight <= k; flight++) {
    vector<int> after = row;
    for (const auto& path : paths) {
      after[path[0]] = min(after[path[0]], row[path[1]]);   //@ fly
      after[path[1]] = min(after[path[1]], row[path[0]]);   //@ fly
    }
    if (after == row) break;                      //@ same
    walkOn(near, after);
    row = after;
  }
  return row[n - 1] < INT_MAX ? row[n - 1] : -1;  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Flies over the longest paths of the quickest walk',
      js: `
function quickestTrip(n, paths, k) {
  const far = Array(n).fill(Infinity), last = [];
  far[0] = 0;
  for (let more = true; more;) {
    more = false;
    for (const [a, b, l] of paths) for (const [x, y] of [[a, b], [b, a]]) if (far[x] + l < far[y]) { far[y] = far[x] + l; last[y] = [x, l]; more = true; }
  }
  if (far[n - 1] === Infinity) return -1;
  const parts = [];
  for (let x = n - 1; x !== 0; x = last[x][0]) parts.push(last[x][1]);
  return parts.sort((a, b) => b - a).slice(k).reduce((s, l) => s + l, 0);
}
`,
    },
    {
      name: 'Keeps one time per town, whatever flights are left',
      js: `
function quickestTrip(n, paths, k) {
  const near = Array.from({ length: n }, () => []), best = Array(n).fill(Infinity), waiting = [[0, 0, 0]];
  for (const [a, b, l] of paths) { near[a].push([b, l]); near[b].push([a, l]); }
  best[0] = 0;
  while (waiting.length) {
    waiting.sort((x, y) => y[0] - x[0]);
    const [d, used, town] = waiting.pop();
    if (town === n - 1) return d;
    if (d > best[town]) continue;
    for (const [other, l] of near[town]) {
      if (used < k && d < best[other]) { best[other] = d; waiting.push([d, used + 1, other]); }
      if (d + l < best[other]) { best[other] = d + l; waiting.push([d + l, used, other]); }
    }
  }
  return -1;
}
`,
    },
    {
      name: 'Insists on using up all flights',
      js: `
function quickestTrip(n, paths, k) {
  let row = Array(n).fill(Infinity);
  row[0] = 0;
  const walk = (r) => { for (let more = true; more;) { more = false; for (const [a, b, l] of paths) for (const [x, y] of [[a, b], [b, a]]) if (r[x] + l < r[y]) { r[y] = r[x] + l; more = true; } } };
  walk(row);
  for (let i = 0; i < k; i++) {
    const after = Array(n).fill(Infinity);
    for (const [a, b] of paths) { after[a] = Math.min(after[a], row[b]); after[b] = Math.min(after[b], row[a]); }
    walk(after);
    row = after;
  }
  return row[n - 1] === Infinity ? -1 : row[n - 1];
}
`,
    },
    {
      name: 'Makes the k longest paths of the whole map free',
      js: `
function quickestTrip(n, paths, k) {
  const free = new Set(paths.map((_, i) => i).sort((a, b) => paths[b][2] - paths[a][2]).slice(0, k)), far = Array(n).fill(Infinity);
  far[0] = 0;
  for (let more = true; more;) {
    more = false;
    paths.forEach(([a, b, l], i) => { const w = free.has(i) ? 0 : l; for (const [x, y] of [[a, b], [b, a]]) if (far[x] + w < far[y]) { far[y] = far[x] + w; more = true; } });
  }
  return far[n - 1] === Infinity ? -1 : far[n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the way first and the flights later', text: 'The quickest way on foot need not be the best one for the carpet. A way that is short except for one very long path is bad on foot, but the best one with a flight. Way and flights have to be chosen together.', wrong: 'Flies over the longest paths of the quickest walk', shows: { n: 4, paths: [[0, 1, 5], [1, 3, 5], [0, 2, 1], [2, 3, 30]], k: 1 } },
    { title: 'Keeping only one time for each town', text: 'To be somewhere later, but with a flight left, can be worth more than being there early without one. If you throw the later arrival away, you lose the best trip. Each town needs one number for each count of flights.', wrong: 'Keeps one time per town, whatever flights are left', shows: { n: 3, paths: [[0, 1, 2], [1, 2, 30]], k: 1 } },
    { title: 'Reading only the last floor', text: 'With more flights than paths, nobody ends on the lowest floor without going to and fro. Either stop when it is the turn of the palace on any floor, or let a row take over the times of the one above.', wrong: 'Insists on using up all flights', shows: { n: 2, paths: [[0, 1, 5]], k: 2 } },
    { title: 'Flying over the longest paths of the map', text: 'A long path is only worth a flight if your way leads along it. The longest one may lie at the other end of the map.', wrong: 'Makes the k longest paths of the whole map free', shows: { n: 4, paths: [[0, 1, 4], [1, 3, 5], [1, 2, 30]], k: 1 } },
  ],
  questions: [
    { q: 'What is a layered graph?', a: 'Several copies of the same graph, one above the other, and arrows from one layer to the next for the special moves. It is used for coupons, for a limited number of stops, for keys and doors, and for anything else that can be counted.' },
    { q: 'What if a ticket only halves the price of a road?', a: 'Then the arrow to the floor below gets half the length in place of 0. Nothing else changes, as long as no length is negative.' },
    { q: 'Do I have to build the house in memory?', a: 'No. A place is the pair of flights used and town, and the paths can be read from the ordinary map each time. Only the times need a table with k + 1 rows, or two rows if you go floor by floor.' },
    { q: 'What if I may fly as often as I like?', a: 'Then every path takes 0 minutes, and the only question left is whether there is a way at all. With n - 1 flights it is the same, because a way without a circle has no more paths than that.' },
  ],
  related: ['cheapest-way-with-few-stops', 'shortest-path-in-a-weighted-graph', 'second-shortest-way'],
}
