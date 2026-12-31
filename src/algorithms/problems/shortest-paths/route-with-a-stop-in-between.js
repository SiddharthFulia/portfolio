const FAR = Infinity
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const FIRST = '0,1,4,0,2,7,1,2,2,1,3,9,2,3,5,3,4,1'
const map = (n, paths, more = {}) => ({ nodes: upTo(n), edges: paths, ...(String(paths) === FIRST ? { pos: [[0, 0.6], [1.05, 0.15], [1.05, 1.25], [2.2, 0.6], [3.2, 0.6]] } : {}), ...more })
const nearOf = (n, paths) => { const near = upTo(n).map(() => []); for (const [a, b, l] of paths) { near[a].push([b, l]); near[b].push([a, l]) } return near }
const show = (x) => (x === FAR ? '' : x)
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const add = (x, y) => (x === FAR || y === FAR ? -1 : x + y)
const tell = (a, b, c, x, y) => (x === FAR || y === FAR ? `From ${x === FAR ? a : c} nobody gets to ${x === FAR ? c : b}. The answer is -1.` : `${x} + ${y} = ${x + y}.`)
// Lengths from one place to all others, and over which place each is reached
const search = (near, start) => {
  const far = near.map(() => FAR), from = near.map(() => null), done = new Set()
  far[start] = 0
  while (true) {
    let at = -1
    for (let i = 0; i < near.length; i++) if (!done.has(i) && far[i] < FAR && (at < 0 || far[i] < far[at])) at = i
    if (at < 0) return { far, from }
    done.add(at)
    for (const [y, l] of near[at]) if (far[at] + l < far[y]) { far[y] = far[at] + l; from[y] = at }
  }
}
const back = (from, x) => { const way = [x]; while (from[way[0]] !== null) way.unshift(from[way[0]]); return way }

export default {
  rank: 457,
  title: 'Route with a stop in between',
  known: ['Floyd-Warshall algorithm', "Dijkstra's algorithm", 'all-pairs shortest paths'],
  also: ['shortest path through a given vertex', 'shortest path with a required waypoint', 'distance queries on a small graph'],
  level: 'easy',
  tags: ['shortest path', 'graph', 'matrix', 'heap'],
  topics: ['floyd-warshall', 'dijkstra-bellman'],
  about: 'A courier picks up a parcel at one shop and brings it to another, but has to stop at a third one first. How far is that, for thousands of orders?',

  task: [
    'A bicycle courier knows `n` shops, numbered from 0 to `n - 1`, and the cycle paths between them. Each entry `[a, b, length]` of `paths` can be ridden in both directions.',
    'An order `[a, b, stop]` means: start at shop `a`, call at shop `stop`, and end at shop `b`. The courier may pass any shop as often as needed.',
    'Return a list with the length of the shortest route for each order, in the order in which they are given. If a route is not possible, its entry is -1.',
  ],
  call: {
    name: 'routesWithStop',
    takes: {
      n: { type: 'int', label: 'Shops', min: 1, max: 100, most: 6 },
      paths: { type: 'int[][]', label: 'Paths (a, b, length)', min: 0, max: 1000, least: 0, upTo: 1000, most: 8 },
      orders: { type: 'int[][]', label: 'Orders (from, to, stop)', min: 0, max: 99, least: 1, upTo: 10000, most: 4 },
    },
    gives: 'int[]',
    valid({ n, paths, orders }) {
      for (const p of paths) {
        if (p.length !== 3) return 'Each path needs two shops and a length, such as [0, 1, 5].'
        if (p[0] >= n || p[1] >= n) return `There is no shop ${Math.max(p[0], p[1])}. With ${n} shops the last one is ${n - 1}.`
        if (p[0] === p[1]) return `A path leads from shop ${p[0]} to itself.`
        if (p[2] < 1) return 'A path is at least 1 long.'
      }
      for (const o of orders) {
        if (o.length !== 3) return 'Each order needs three shops: from, to and the stop.'
        if (Math.max(...o) >= n) return `There is no shop ${Math.max(...o)}. With ${n} shops the last one is ${n - 1}.`
      }
    },
  },
  examples: [
    { in: { n: 5, paths: [[0, 1, 4], [0, 2, 7], [1, 2, 2], [1, 3, 9], [2, 3, 5], [3, 4, 1]], orders: [[0, 4, 1], [0, 1, 3], [4, 4, 2]] }, out: [12, 18, 12], why: 'The first route is 0, 1, 2, 3, 4. The second one goes to 3 and then back to 1, which is 11 + 7. The third is a round trip from 4 to 2 and back.' },
    { in: { n: 4, paths: [[0, 1, 5], [2, 3, 5]], orders: [[0, 1, 2], [0, 0, 1]] }, out: [-1, 10], why: 'No path leads from 0 to shop 2. From 0 to 1 and back is no problem.' },
    { in: { n: 3, paths: [[0, 1, 3], [1, 2, 4]], orders: [[0, 2, 0], [1, 1, 1]] }, out: [7, 0], why: 'The stop may be the start itself, and then only the way from 0 to 2 counts. In the second order the courier is already there.' },
  ],
  limits: [
    { is: '1 to 100 shops, 0 to 1,000 paths', so: 'A table with an entry for every two shops has only 10,000 cells.' },
    { is: '1 to 10,000 orders', so: 'There are far more orders than shops. Whatever you find out for one of them can be used for many others.' },
    { is: '1 to 1,000 for the length of a path', met: ({ paths }) => paths.some((p) => p[2] === 1000) },
  ],
  hints: [
    'Cut the route at the stop. What do the two halves have to do with each other?',
    'Both halves have the stop at one end, and every path can be ridden both ways. How many searches do you need for one order?',
    'With 10,000 orders and only 100 shops, many questions come again and again. What could you find out once, before the first order?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'shops and paths, violet: the stop' } },
    *steps({ n, paths }) {
      const draw = (say, stop, one = [], two = []) => ({ say, map: map(n, paths, { tone: { pair: one, good: two, kept: stop === null ? [] : [stop] }, paths: { pair: pairs(one), good: pairs(two) } }) })
      yield draw('Five shops, and the cycle paths between them with their lengths.', null)
      yield draw('First order: from 0 to 4 with a stop at 1. The way to the stop is 4 long.', 1, [0, 1])
      yield draw('From the stop on to 4 it is 2 + 5 + 1 = 8. Together 4 + 8 = 12.', 1, [0, 1], [1, 2, 3, 4])
      yield draw('Second order: from 0 to 1 with a stop at 3. The shortest way to the stop leads over the goal: 4 + 2 + 5 = 11.', 3, [0, 1, 2, 3])
      yield draw('Then back from 3 to 1, over 2: 5 + 2 = 7. Together 18. Passing a shop twice is allowed.', 3, [0], [3, 2, 1])
    },
  },
  cases: [
    { name: 'A single shop', in: { n: 1, paths: [], orders: [[0, 0, 0]] } },
    { name: 'No paths', in: { n: 3, paths: [], orders: [[0, 0, 0], [0, 1, 2]] } },
    { name: 'The stop is the goal', in: { n: 3, paths: [[0, 1, 2], [1, 2, 3]], orders: [[0, 2, 2], [2, 0, 0]] } },
    { name: 'The goal cannot be reached', in: { n: 4, paths: [[0, 1, 1], [2, 3, 1]], orders: [[0, 3, 1], [3, 0, 2], [0, 1, 0]] } },
    { name: 'A long path and a short way round', in: { n: 4, paths: [[0, 3, 1000], [0, 1, 2], [1, 2, 2], [2, 3, 2]], orders: [[0, 3, 0], [3, 3, 0]] } },
    { name: 'Two paths between the same shops', in: { n: 2, paths: [[0, 1, 5], [1, 0, 8]], orders: [[0, 1, 1], [0, 0, 1]] } },
    { name: 'The same order twice', in: { n: 4, paths: [[0, 1, 3], [1, 2, 3], [1, 3, 4]], orders: [[0, 2, 3], [0, 2, 3], [2, 0, 3]] } },
    { name: 'The stop is off the way', in: { n: 5, paths: [[0, 1, 2], [1, 2, 2], [1, 3, 5], [3, 4, 1]], orders: [[0, 2, 4], [2, 0, 3]] } },
    { name: 'Numbers against the order of the way', in: { n: 5, paths: [[0, 4, 1], [4, 3, 1], [3, 2, 1], [2, 1, 1]], orders: [[0, 1, 0], [1, 0, 4]] } },
  ],
  large: [20, 100],
  random(r, n = r.int(2, 6)) {
    const big = n > 8, paths = []
    if (big) { for (let i = 1; i < n; i++) paths.push([i, r.int(0, i - 1), r.int(1, 300)]); while (paths.length < 10 * n) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b) paths.push([a, b, r.int(1, 1000)]) } } else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (paths.length < 8 && r.chance(0.5)) paths.push([a, b, r.int(1, 20)])
    return { n, paths: r.shuffle(paths), orders: r.list(big ? 100 * n : r.int(1, 4), () => [r.int(0, n - 1), r.int(0, n - 1), r.int(0, n - 1)]) }
  },
  worst: (n) => ({ n, paths: Array.from({ length: 10 * n }, (_, i) => [i % n, (i + 1 + Math.floor(i / n)) % n, 1 + Math.floor(i / n) * 7]).filter((p) => p[0] !== p[1]), orders: Array.from({ length: 100 * n }, (_, i) => [i % n, (i * 7 + 3) % n, (i * 3 + 1) % n]) }),

  approaches: [
    {
      id: 'search-from-the-stop',
      name: 'One search from the stop for each order',
      time: 'O(q · n²)', space: 'O(n + m)',
      cost: 'q is the number of orders. Each search picks the nearest of n shops n times. With 10,000 orders that is 100 million looks.',
      idea: [
        'A route with a stop falls into two halves: from `a` to the stop and from the stop to `b`. They do not disturb each other, so each half should be as short as possible.',
        'All paths work in both directions. So the way from `a` to the stop is as long as the one from the stop to `a`. One search that starts at the stop finds both halves at once.',
      ],
      right: 'Every route over the stop consists of a way to it and a way from it, and none of the two can be shorter than the shortest one. Put together, the two shortest ways are a route, so it is the best.',
      use: 'For a few orders on a large map, or when the map changes all the time.',
      growth: false,
      views: { map: { type: 'graph', label: 'lengths from the stop beside the shops' } },
      *steps({ n, paths, orders }) {
        const near = nearOf(n, paths), out = []
        const draw = (at, say, vars, notes, tone = {}, ways = {}) => ({ at, say, vars, map: map(n, paths, { notes, tone, paths: ways }) })
        for (const [a, b, stop] of orders) {
          const vars = { a, b, stop }, { far, from } = search(near, stop)
          yield draw('stop', `Order: from ${a} to ${b}, with a stop at ${stop}. Start the search at the stop, not at ${a}.`, vars, {}, { now: [stop] })
          yield draw('search', `One search from ${stop} gives the length to every shop.`, vars, far.map(show), { now: [stop], pair: upTo(n).filter((x) => x !== stop && far[x] < FAR) })
          const one = far[a] === FAR ? [] : back(from, a), two = far[b] === FAR ? [] : back(from, b)
          out.push(add(far[a], far[b]))
          yield draw('add', far[a] === FAR || far[b] === FAR ? tell(a, b, stop, far[a], far[b]) : `The number at ${a} is the first half, the number at ${b} the second one: ${tell(a, b, stop, far[a], far[b])}`, { ...vars, route: out.at(-1) }, far.map(show), { good: [...new Set([...one, ...two])].filter((x) => x !== stop), now: [stop] }, { good: [...pairs(one), ...pairs(two)] })
        }
        yield draw('end', `All orders are done: ${out.slice(0, 8).join(', ')}.`, {}, {})
        return out
      },
      code: {
        python: `
def routes_with_stop(n, paths, orders):
    near = [[] for _ in range(n)]
    for a, b, length in paths:
        near[a].append((b, length))
        near[b].append((a, length))
    far = float("inf")

    def lengths_from(start):                      #@ search
        found = [far] * n
        found[start] = 0
        done = [False] * n
        for _ in range(n):
            at = min((i for i in range(n) if not done[i]), key=lambda i: found[i])
            done[at] = True                       #@ search
            for other, length in near[at]:
                found[other] = min(found[other], found[at] + length)
        return found

    routes = []
    for a, b, stop in orders:
        found = lengths_from(stop)                #@ stop
        route = found[a] + found[b]               #@ add
        routes.append(route if route < far else -1)   #@ add
    return routes                                 #@ end
`,
        js: `
function routesWithStop(n, paths, orders) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of paths) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }

  function lengthsFrom(start) {                   //@ search
    const found = Array(n).fill(Infinity), done = Array(n).fill(false);
    found[start] = 0;
    for (let round = 0; round < n; round++) {
      let at = -1;
      for (let i = 0; i < n; i++) {
        if (!done[i] && (at < 0 || found[i] < found[at])) at = i;
      }
      done[at] = true;                            //@ search
      for (const [other, length] of near[at]) {
        found[other] = Math.min(found[other], found[at] + length);
      }
    }
    return found;
  }

  const routes = [];
  for (const [a, b, stop] of orders) {
    const found = lengthsFrom(stop);              //@ stop
    const route = found[a] + found[b];            //@ add
    routes.push(route < Infinity ? route : -1);   //@ add
  }
  return routes;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int FAR = Integer.MAX_VALUE / 4;

  static int[] lengthsFrom(List<List<int[]>> near, int start) {   //@ search
    int n = near.size();
    int[] found = new int[n];
    Arrays.fill(found, FAR);
    found[start] = 0;
    boolean[] done = new boolean[n];
    for (int round = 0; round < n; round++) {
      int at = -1;
      for (int i = 0; i < n; i++) {
        if (!done[i] && (at < 0 || found[i] < found[at])) at = i;
      }
      done[at] = true;                            //@ search
      for (int[] path : near.get(at)) {
        found[path[0]] = Math.min(found[path[0]], found[at] + path[1]);
      }
    }
    return found;
  }

  static int[] routesWithStop(int n, int[][] paths, int[][] orders) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] path : paths) {
      near.get(path[0]).add(new int[] {path[1], path[2]});
      near.get(path[1]).add(new int[] {path[0], path[2]});
    }

    int[] routes = new int[orders.length];
    for (int i = 0; i < orders.length; i++) {
      int[] found = lengthsFrom(near, orders[i][2]);   //@ stop
      int route = found[orders[i][0]] + found[orders[i][1]];   //@ add
      routes[i] = route < FAR ? route : -1;       //@ add
    }
    return routes;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

const int FAR_AWAY = INT_MAX / 4;

vector<int> lengthsFrom(const vector<vector<pair<int, int>>>& near, int start) {   //@ search
  int n = near.size();
  vector<int> found(n, FAR_AWAY);
  found[start] = 0;
  vector<bool> done(n, false);
  for (int round = 0; round < n; round++) {
    int at = -1;
    for (int i = 0; i < n; i++) {
      if (!done[i] && (at < 0 || found[i] < found[at])) at = i;
    }
    done[at] = true;                              //@ search
    for (auto [other, length] : near[at]) {
      found[other] = min(found[other], found[at] + length);
    }
  }
  return found;
}

vector<int> routesWithStop(int n, const vector<vector<int>>& paths,
                           const vector<vector<int>>& orders) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& path : paths) {
    near[path[0]].push_back({path[1], path[2]});
    near[path[1]].push_back({path[0], path[2]});
  }

  vector<int> routes;
  for (const auto& order : orders) {
    vector<int> found = lengthsFrom(near, order[2]);   //@ stop
    int route = found[order[0]] + found[order[1]];   //@ add
    routes.push_back(route < FAR_AWAY ? route : -1);   //@ add
  }
  return routes;                                  //@ end
}
`,
      },
    },
    {
      id: 'table-first',
      name: 'One table first, then two entries per order',
      time: 'O(n³ + q)', space: 'O(n² + q)',
      cost: 'The table takes n³ steps, a million for 100 shops. After that an order is a single addition.',
      idea: [
        'There are only `n` times `n` possible halves, but many more orders. So work out all halves before the first order comes, and write them into a table: row `a`, column `b`, the shortest length.',
        'To fill the table, allow one shop after the other as a place to pass through. For every two shops, ask whether the way over the new one is shorter than the one that stands there.',
        'Then each order needs two entries: `a` to the stop, and the stop to `b`.',
      ],
      right: 'After shop `v` was allowed, the table holds the shortest ways that pass only through shops up to `v`. A way over `v` consists of two parts that do not need `v` any more, and both stand in the table already. After the last shop, all ways are allowed.',
      use: 'When a small map stays the same and many questions about it come in, such as distances between the shops of a town.',
      growth: false,
      views: { map: { type: 'graph', label: 'shops and paths, violet: the stop' }, table: { type: 'grid', label: 'shortest length from row to column' } },
      *steps({ n, paths, orders }) {
        const table = upTo(n).map((i) => upTo(n).map((j) => (i === j ? 0 : FAR))), out = []
        for (const [a, b, l] of paths) table[a][b] = table[b][a] = Math.min(table[a][b], l)
        const draw = (at, say, vars = {}, cells = {}, spots = {}, ways = {}) => ({ at, say, vars, map: map(n, paths, { tone: spots, paths: ways }), table: { rows: table.map((row) => row.map(show)), top: upTo(n), left: upTo(n), tone: cells } })
        yield draw('begin', 'Start with the paths themselves. From a shop to itself it is 0, and an empty cell means: no way known yet.')
        for (let via = 0; via < n; via++) {
          const fresh = []
          for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (table[a][via] + table[via][b] < table[a][b]) { table[a][b] = table[a][via] + table[via][b]; fresh.push([a, b]) }
          const one = fresh.find(([a, b]) => a < b)
          yield draw('via', fresh.length ? `Now ways may lead over shop ${via}. ${fresh.length} cells get shorter, such as ${one[0]} to ${one[1]}: ${table[one[0]][via]} + ${table[via][one[1]]} = ${table[one[0]][one[1]]}.` : `Now ways may lead over shop ${via}. No cell gets shorter.`, { via }, { now: fresh, pair: upTo(n).flatMap((i) => (i === via ? [] : [[via, i], [i, via]])) }, { now: [via] })
        }
        yield draw('ready', 'All shops had their turn. Now every shortest length stands in the table, and the orders can come.')
        for (const [a, b, stop] of orders) {
          const x = table[a][stop], y = table[stop][b], { far, from } = search(nearOf(n, paths), stop), way = [a, b].flatMap((i) => (far[i] < FAR ? pairs(back(from, i)) : []))
          out.push(add(x, y))
          yield draw('add', `Order: from ${a} to ${b} over ${stop}. Look up row ${a}, column ${stop}, and row ${stop}, column ${b}. ${tell(a, b, stop, x, y)}`, { a, b, stop, route: out.at(-1) }, { good: [[a, stop], [stop, b]] }, { good: [...new Set([a, b, ...way.flat()])].filter((i) => i !== stop), kept: [stop] }, { good: way })
        }
        yield draw('end', `All orders are done: ${out.slice(0, 8).join(', ')}.`)
        return out
      },
      code: {
        python: `
def routes_with_stop(n, paths, orders):
    far = float("inf")
    table = [[far] * n for _ in range(n)]         #@ begin
    for i in range(n):
        table[i][i] = 0
    for a, b, length in paths:
        table[a][b] = min(table[a][b], length)    #@ begin
        table[b][a] = table[a][b]                 #@ begin

    for via in range(n):                          #@ via
        onward = table[via]
        for a in range(n):
            first, row = table[a][via], table[a]
            if first < far:
                table[a] = [min(d, first + e) for d, e in zip(row, onward)]   #@ via

    routes = []                                   #@ ready
    for a, b, stop in orders:
        route = table[a][stop] + table[stop][b]   #@ add
        routes.append(route if route < far else -1)   #@ add
    return routes                                 #@ end
`,
        js: `
function routesWithStop(n, paths, orders) {
  const table = Array.from({ length: n }, () => Array(n).fill(Infinity));   //@ begin
  for (let i = 0; i < n; i++) table[i][i] = 0;
  for (const [a, b, length] of paths) {
    table[a][b] = table[b][a] = Math.min(table[a][b], length);   //@ begin
  }

  for (let via = 0; via < n; via++) {             //@ via
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const over = table[a][via] + table[via][b];
        if (over < table[a][b]) table[a][b] = over;   //@ via
      }
    }
  }

  const routes = [];                              //@ ready
  for (const [a, b, stop] of orders) {
    const route = table[a][stop] + table[stop][b];   //@ add
    routes.push(route < Infinity ? route : -1);   //@ add
  }
  return routes;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] routesWithStop(int n, int[][] paths, int[][] orders) {
    final int FAR = Integer.MAX_VALUE / 4;
    int[][] table = new int[n][n];                //@ begin
    for (int i = 0; i < n; i++) {
      Arrays.fill(table[i], FAR);
      table[i][i] = 0;
    }
    for (int[] path : paths) {
      int a = path[0], b = path[1];
      table[a][b] = Math.min(table[a][b], path[2]);   //@ begin
      table[b][a] = table[a][b];                  //@ begin
    }

    for (int via = 0; via < n; via++) {           //@ via
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          table[a][b] = Math.min(table[a][b], table[a][via] + table[via][b]);   //@ via
        }
      }
    }

    int[] routes = new int[orders.length];        //@ ready
    for (int i = 0; i < orders.length; i++) {
      int a = orders[i][0], b = orders[i][1], stop = orders[i][2];
      int route = table[a][stop] + table[stop][b];   //@ add
      routes[i] = route < FAR ? route : -1;       //@ add
    }
    return routes;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> routesWithStop(int n, const vector<vector<int>>& paths,
                           const vector<vector<int>>& orders) {
  const int FAR_AWAY = INT_MAX / 4;
  vector<vector<int>> table(n, vector<int>(n, FAR_AWAY));   //@ begin
  for (int i = 0; i < n; i++) table[i][i] = 0;
  for (const auto& path : paths) {
    int a = path[0], b = path[1];
    table[a][b] = table[b][a] = min(table[a][b], path[2]);   //@ begin
  }

  for (int via = 0; via < n; via++) {             //@ via
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        table[a][b] = min(table[a][b], table[a][via] + table[via][b]);   //@ via
      }
    }
  }

  vector<int> routes;                             //@ ready
  for (const auto& order : orders) {
    int a = order[0], b = order[1], stop = order[2];
    int route = table[a][stop] + table[stop][b];  //@ add
    routes.push_back(route < FAR_AWAY ? route : -1);   //@ add
  }
  return routes;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Rides past the stop',
      js: `
function routesWithStop(n, paths, orders) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of paths) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  return orders.map(([a, b]) => (t[a][b] < Infinity ? t[a][b] : -1));
}
`,
    },
    {
      name: 'Tries the shops in between in the innermost loop',
      js: `
function routesWithStop(n, paths, orders) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of paths) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let v = 0; v < n; v++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  return orders.map(([a, b, c]) => (t[a][c] + t[c][b] < Infinity ? t[a][c] + t[c][b] : -1));
}
`,
    },
    {
      name: 'Adds the -1 of a half that is not possible',
      js: `
function routesWithStop(n, paths, orders) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of paths) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  const get = (a, b) => (t[a][b] < Infinity ? t[a][b] : -1);
  return orders.map(([a, b, c]) => get(a, c) + get(c, b));
}
`,
    },
    {
      name: 'Rides each path in one direction only',
      js: `
function routesWithStop(n, paths, orders) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of paths) t[a][b] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  return orders.map(([a, b, c]) => (t[a][c] + t[c][b] < Infinity ? t[a][c] + t[c][b] : -1));
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the stop', text: 'The shortest way from a to b need not pass the stop, and with a equal to b it would be 0. The two halves have to be looked up one by one.', wrong: 'Rides past the stop', shows: { n: 3, paths: [[0, 1, 2], [1, 2, 6]], orders: [[0, 1, 2]] } },
    { title: 'The loops in the wrong order', text: 'The shop that is newly allowed has to be the outermost loop. If it is the innermost one, a cell is worked out from cells that are not finished yet, and is never looked at again.', wrong: 'Tries the shops in between in the innermost loop', shows: { n: 4, paths: [[0, 3, 1], [3, 2, 1], [2, 1, 1]], orders: [[0, 1, 0]] } },
    { title: 'Calculating with -1', text: 'If "not possible" stands in the table as -1, the sum of two halves becomes nonsense such as 4. Keep a very large number there, and turn it into -1 only in the answer.', wrong: 'Adds the -1 of a half that is not possible', shows: { n: 3, paths: [[0, 1, 5]], orders: [[0, 2, 1]] } },
    { title: 'Forgetting the other direction', text: 'A cycle path can be ridden both ways, so it belongs into two cells of the table. The second half of a route often goes back where the courier came from.', wrong: 'Rides each path in one direction only', shows: { n: 2, paths: [[0, 1, 4]], orders: [[0, 0, 1]] } },
  ],
  questions: [
    { q: 'What if there are two or three stops?', a: 'If their order is fixed, add up one more entry of the table for each. If the courier may choose the order, try all orders of the stops: 6 for three of them. With many stops this becomes the problem of the travelling salesman.' },
    { q: 'And if paths go in one direction only?', a: 'Then the table still works, it only is no longer the same on both sides of the diagonal. The first approach needs two searches: one from the stop, and one from it with all paths turned round.' },
    { q: 'Would a search from each shop also do?', a: 'Yes. A search from each of the n shops fills the same table row by row. With few paths this is even faster than three loops, but it needs more code.' },
    { q: 'Is the shortest route over the stop always unique?', a: 'No, two routes can be equally long. The length is the same for all of them, and only that is asked for here.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'shortest-path-in-a-weighted-graph', 'towns-with-few-neighbours-in-reach'],
}
