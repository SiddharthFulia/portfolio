const NO_WAY = 1000000
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const ends = ([a, b]) => [a, b]
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const steps = (way) => way.slice(1).map((b, i) => [way[i], b])
const shown = (x) => (x === NO_WAY ? Infinity : x)

function tableOf(n, paths) {
  const dist = nodesOf(n).map((a) => nodesOf(n).map((b) => (a === b ? 0 : NO_WAY)))
  for (const [a, b, m] of paths) if (m < dist[a][b]) dist[a][b] = dist[b][a] = m
  return dist
}
function filled(dist) {
  const n = dist.length
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) dist[a][b] = Math.min(dist[a][b], dist[a][via] + dist[via][b])
  return dist
}

export default {
  rank: 164,
  title: 'The route behind the table',
  known: ['Floyd-Warshall algorithm', 'path reconstruction'],
  also: ['next hop table', 'routing table', 'print the shortest path'],
  level: 'medium',
  tags: ['shortest path', 'graph', 'matrix', 'dynamic programming'],
  topics: ['floyd-warshall', 'dijkstra-bellman', 'graphs'],
  about: 'A table of the shortest distances says how far it is, but not which way to go. Find the route for each of many hikes.',

  task: [
    'In a large forest there are `n` crossings, numbered from 0 to `n - 1`. A path `[a, b, minutes]` joins two of them and can be walked in both directions. An entry `[from, to]` in the list `trips` is a hike that somebody wants to do.',
    'Return a list with one route for each hike, in the order of `trips`. A route is the list of all crossings on a shortest way, from the first to the last one. If start and goal are the same, the route holds only this one crossing, and if there is no way, it is empty. Where several ways are equally short, any of them is right.',
  ],
  call: {
    name: 'findRoutes',
    takes: {
      n: { type: 'int', label: 'Crossings', min: 1, max: 100, most: 6 },
      paths: { type: 'int[][]', label: 'Paths (from, to, minutes)', min: 0, max: 100, least: 0, upTo: 500, most: 10 },
      trips: { type: 'int[][]', label: 'Hikes (from, to)', min: 0, max: 99, least: 1, upTo: 500, most: 4 },
    },
    gives: 'int[][]',
    valid({ n, paths, trips }) {
      if (paths.some((p) => p.length !== 3)) return 'Each path needs two crossings and its minutes, such as [0, 3, 5].'
      if (trips.some((t) => t.length !== 2)) return 'Each hike needs a start and a goal, such as [0, 3].'
      const far = [...paths.flatMap(ends), ...trips.flat()].find((x) => x >= n)
      if (far !== undefined) return `There is no crossing ${far}. With ${n} crossings the last one is ${n - 1}.`
      if (paths.some(([a, b]) => a === b)) return 'A path joins two different crossings.'
      if (paths.some((p) => p[2] < 1)) return 'Every path takes at least 1 minute.'
    },
  },
  same(got, want, { n, paths, trips }) {
    if (!Array.isArray(got) || got.length !== trips.length || got.some((r) => !Array.isArray(r))) return false
    const direct = tableOf(n, paths)
    const long = (route) => steps(route).reduce((sum, [a, b]) => sum + (direct[a]?.[b] ?? NO_WAY), 0)
    return trips.every(([from, to], i) => {
      const mine = got[i]
      if (!want[i].length || !mine.length) return want[i].length === mine.length
      return mine[0] === from && mine.at(-1) === to && (from !== to || mine.length === 1) && long(mine) === long(want[i])
    })
  },
  examples: [
    { in: { n: 6, paths: [[0, 1, 9], [0, 3, 2], [3, 2, 3], [2, 1, 2], [3, 4, 8], [1, 4, 1], [4, 5, 3]], trips: [[0, 5], [4, 3], [2, 2]] }, out: [[0, 3, 2, 1, 4, 5], [4, 1, 2, 3], [2]], why: 'To 5 it is 2 + 3 + 2 + 1 + 3 = 11 minutes. Over the direct path from 0 to 1 it would be 13. The third hike begins where it ends.' },
    { in: { n: 4, paths: [[0, 1, 5], [2, 3, 1]], trips: [[1, 0], [0, 2]] }, out: [[1, 0], []], why: 'No way leads from 0 to 2, so the second route is empty.' },
    { in: { n: 4, paths: [[0, 1, 1], [1, 3, 2], [0, 2, 2], [2, 3, 1]], trips: [[0, 3]] }, out: [[0, 1, 3]], why: 'Over 1 and over 2 it takes 3 minutes. Both routes are right.' },
  ],
  limits: [
    { is: '1 to 100 crossings', so: 'The table has 10,000 entries. Filling it takes about a million small steps.' },
    { is: '0 to 500 paths' },
    { is: '1 to 500 hikes', so: 'It is worth preparing something that makes a single route quick to read.' },
    { is: '1 to 100 minutes for a path', met: ({ paths }) => paths.some((p) => p[2] === 1) && paths.some((p) => p[2] === 100) },
  ],
  hints: [
    'You stand at a crossing and know the goal. What would have to be written on a signpost there, so that you need nothing else?',
    'A signpost only names the next crossing. How do you come from it to the whole route?',
    'When you fill the table and find that the way over `via` is shorter: into which direction do you have to set out now? Which signpost knows it already?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'crossings, and the minutes of each path' }, route: { type: 'list', label: 'the route' } },
    *steps({ n, paths }) {
      const nodes = nodesOf(n)
      const draw = (say, route = [], tone = {}, line = {}, vars = {}) => ({ say, vars, graph: { nodes, edges: paths, tone, paths: line }, route: { cells: route } })
      yield draw('Six crossings in the forest. The first hike goes from 0 to 5.', [], { now: [0, 5] })
      yield draw('Straight to 1 and on over 4 it is 9 + 1 + 3 = 13 minutes.', [], { bad: [0, 1, 4, 5] }, { bad: steps([0, 1, 4, 5]) }, { minutes: 13 })
      yield draw('Over 3, 2 and 1 it is 2 + 3 + 2 + 1 + 3 = 11 minutes. Nothing is shorter.', [0, 3, 2, 1, 4, 5], { good: [0, 3, 2, 1, 4, 5] }, { good: steps([0, 3, 2, 1, 4, 5]) }, { minutes: 11 })
      yield draw('You are not asked for the 11 but for the crossings on the way, with start and goal.', [0, 3, 2, 1, 4, 5], { good: [0, 3, 2, 1, 4, 5] }, { good: steps([0, 3, 2, 1, 4, 5]) })
      yield draw('The second hike goes from 4 to 3: over 1 and 2 in 1 + 2 + 3 = 6 minutes, not directly in 8.', [4, 1, 2, 3], { good: [4, 1, 2, 3] }, { good: steps([4, 1, 2, 3]), bad: [[4, 3]] }, { minutes: 6 })
      yield draw('The third one begins and ends at 2. Its route is just [2].', [2], { good: [2] })
    },
  },
  cases: [
    { name: 'One crossing', in: { n: 1, paths: [], trips: [[0, 0]] } },
    { name: 'No paths', in: { n: 3, paths: [], trips: [[0, 2], [2, 1]] } },
    { name: 'A detour that is shorter', in: { n: 3, paths: [[0, 1, 9], [0, 2, 2], [2, 1, 3]], trips: [[0, 1], [1, 0]] } },
    { name: 'A quick first path into a long way', in: { n: 5, paths: [[0, 1, 1], [1, 4, 100], [0, 2, 3], [2, 3, 3], [3, 4, 3]], trips: [[0, 4], [4, 0], [1, 4]] } },
    { name: 'A long chain in mixed order', in: { n: 6, paths: [[0, 4, 1], [4, 2, 1], [2, 5, 1], [5, 1, 1], [1, 3, 1]], trips: [[0, 3], [3, 0], [4, 1]] } },
    { name: 'Two paths side by side', in: { n: 3, paths: [[0, 1, 8], [1, 0, 3], [1, 2, 4], [0, 2, 9]], trips: [[0, 2], [2, 0]] } },
    { name: 'The same hike twice', in: { n: 4, paths: [[0, 1, 2], [1, 2, 2], [2, 3, 2]], trips: [[3, 0], [3, 0], [0, 3]] } },
  ],
  large: [100],
  random(r, n = r.int(1, 6)) {
    const paths = []
    if (n > 6) {
      for (let i = 1; i < n; i++) paths.push([i, r.int(Math.max(0, i - 6), i - 1), r.int(1, 100)])
      while (paths.length < (n * n) / 20) { const a = r.int(0, n - 2), b = Math.min(n - 1, a + r.int(1, 7)); paths.push([a, b, r.int(1, 100)]) }
      return { n, paths: r.shuffle(paths), trips: r.list(Math.floor((n * n) / 20), () => [r.int(0, n - 1), r.int(0, n - 1)]) }
    }
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (paths.length < 9 && r.chance(0.55)) paths.push(r.chance(0.5) ? [a, b, r.int(1, 12)] : [b, a, r.int(1, 12)])
    return { n, paths: r.shuffle(paths), trips: r.list(r.int(1, 4), () => [r.int(0, n - 1), r.int(0, n - 1)]) }
  },
  worst(n) {
    const paths = []
    for (let i = 1; i < n; i++) paths.push([i - 1, i, 1])
    for (let i = 0; paths.length < (n * n) / 20 && n > 3; i++) { const a = i % (n - 2); paths.push([a, a + 2 + (i % (n - 2 - a)), 100]) }
    return { n, paths, trips: nodesOf(Math.ceil((n * n) / 20)).map((i) => (i % 2 ? [n - 1 - (i % 5) % n, 0] : [0, n - 1 - (i % 3) % n])) }
  },

  approaches: [
    {
      id: 'ask-the-table-at-each-crossing',
      name: 'Ask the table again at each crossing',
      time: 'O(n³ + q · n²)', space: 'O(n²)',
      growth: false,
      cost: 'Filling the table takes n³ steps. For each of the q hikes there are up to n crossings on the route, and at each of them all n others are tried as the next one.',
      idea: [
        'Work out the table with the shortest distances between all crossings first. It says how far it is from any crossing to the goal.',
        'Then walk. At each crossing look at all neighbours: if the path there plus the distance from there to the goal is exactly the distance from here, this neighbour lies on a shortest way. Go there and ask again.',
      ],
      right: 'Some shortest way leads from here to the goal, and its first path goes to a neighbour for which the sum fits. So there always is one. And whichever fitting neighbour you take, the remaining distance becomes smaller by exactly the minutes walked. At the goal it is 0, and you have walked no minute too many.',
      use: 'When you were given a finished table of distances and only need a few routes. No second table is needed.',
      views: { graph: { type: 'graph', label: 'green: the route so far' }, dist: { type: 'grid', label: 'shortest minutes from row to column' }, route: { type: 'list', label: 'the route' } },
      *steps({ n, paths, trips }) {
        const nodes = nodesOf(n), direct = tableOf(n, paths), dist = filled(tableOf(n, paths)), routes = []
        const rows = dist.map((r) => r.map(shown))
        const draw = (at, say, route, tone = {}, line = {}, cells = {}) => ({ at, say, vars: {}, graph: { nodes, edges: paths, tone, paths: line }, dist: { rows, top: nodes, left: nodes, tone: cells }, route: { cells: route, tone: route.length ? { good: nodesOf(route.length) } : {} } })
        yield draw('table', 'First comes the table with the shortest distances of all pairs. It is filled as usual.', [])
        for (const [from, to] of trips) {
          const route = []
          if (dist[from][to] === NO_WAY) { routes.push(route); yield draw('empty', `Hike from ${from} to ${to}: the table says ∞. There is no way, so the route is empty.`, route, { bad: [from, to] }, {}, { bad: [[from, to]] }); continue }
          route.push(from)
          yield draw('start', from === to ? `Hike from ${from} to ${to}: start and goal are the same. The route is [${from}].` : `Hike from ${from} to ${to}: the table says ${dist[from][to]} minutes. Begin at ${from}.`, route, { now: [from], kept: [to] }, {}, { now: [[from, to]] })
          for (let here = from; here !== to;) {
            const near = nodes.filter((x) => x !== here && direct[here][x] < NO_WAY)
            const next = near.find((x) => direct[here][x] + dist[x][to] === dist[here][to]), bad = near.slice(0, near.indexOf(next))
            route.push(next)
            yield draw('walk', `At ${here}, still ${dist[here][to]} to go. ${bad.slice(0, 2).map((x) => `Over ${x}: ${direct[here][x]} + ${shown(dist[x][to])} is too much. `).join('')}Over ${next}: ${direct[here][next]} + ${dist[next][to]} = ${dist[here][to]} fits.`, route, { good: route, kept: [to].filter((x) => !route.includes(x)), bad: bad.filter((x) => !route.includes(x)) }, { good: steps(route) }, { now: [[here, to]], good: [[next, to]], bad: bad.map((x) => [x, to]) })
            here = next
          }
          routes.push(route)
        }
        yield draw('end', `${trips.length === 1 ? 'The route is' : `All ${trips.length} routes are`} found.`, [])
        return routes
      },
      code: {
        python: `
def find_routes(n, paths, trips):
    NO_WAY = 1000000
    direct = [[NO_WAY] * n for _ in range(n)]
    for a, b, minutes in paths:
        direct[a][b] = direct[b][a] = min(direct[a][b], minutes)

    dist = [row[:] for row in direct]            #@ table
    for a in range(n):
        dist[a][a] = 0                           #@ table
    for via in range(n):                         #@ table
        for a in range(n):
            for b in range(n):
                dist[a][b] = min(dist[a][b], dist[a][via] + dist[via][b])   #@ table

    routes = []
    for start, goal in trips:
        route = []                               #@ empty
        if dist[start][goal] < NO_WAY:           #@ empty
            here = start                         #@ start
            route.append(here)                   #@ start
            while here != goal:
                left = dist[here][goal]          #@ walk
                here = next(x for x in range(n)  #@ walk
                    if direct[here][x] + dist[x][goal] == left)   #@ walk
                route.append(here)               #@ walk
        routes.append(route)
    return routes                                #@ end
`,
        js: `
function findRoutes(n, paths, trips) {
  const NO_WAY = 1000000;
  const direct = Array.from({ length: n }, () => Array(n).fill(NO_WAY));
  for (const [a, b, minutes] of paths) {
    direct[a][b] = direct[b][a] = Math.min(direct[a][b], minutes);
  }

  const dist = direct.map((row) => [...row]);    //@ table
  for (let a = 0; a < n; a++) dist[a][a] = 0;    //@ table
  for (let via = 0; via < n; via++) {            //@ table
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        dist[a][b] = Math.min(dist[a][b], dist[a][via] + dist[via][b]);   //@ table
      }
    }
  }

  return trips.map(([from, to]) => {
    if (dist[from][to] === NO_WAY) return [];    //@ empty
    let here = from;                             //@ start
    const route = [here];                        //@ start
    while (here !== to) {
      let next = 0;
      while (direct[here][next] + dist[next][to] !== dist[here][to]) next++;   //@ walk
      here = next;                               //@ walk
      route.push(here);                          //@ walk
    }
    return route;                                //@ end
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static final int NO_WAY = 1000000;

  static int[][] findRoutes(int n, int[][] paths, int[][] trips) {
    int[][] direct = new int[n][n];
    for (int[] row : direct) Arrays.fill(row, NO_WAY);
    for (int[] p : paths) {
      direct[p[0]][p[1]] = direct[p[1]][p[0]] = Math.min(direct[p[0]][p[1]], p[2]);
    }

    int[][] dist = new int[n][];
    for (int a = 0; a < n; a++) {
      dist[a] = direct[a].clone();               //@ table
      dist[a][a] = 0;                            //@ table
    }
    for (int via = 0; via < n; via++) {          //@ table
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          dist[a][b] = Math.min(dist[a][b], dist[a][via] + dist[via][b]);   //@ table
        }
      }
    }

    int[][] routes = new int[trips.length][0];   //@ empty
    for (int i = 0; i < trips.length; i++) {
      int here = trips[i][0], to = trips[i][1];
      if (dist[here][to] == NO_WAY) continue;    //@ empty
      List<Integer> route = new ArrayList<>();
      route.add(here);                           //@ start
      while (here != to) {
        int next = 0;
        while (direct[here][next] + dist[next][to] != dist[here][to]) next++;   //@ walk
        here = next;                             //@ walk
        route.add(here);                         //@ walk
      }
      routes[i] = route.stream().mapToInt(x -> x).toArray();
    }
    return routes;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> findRoutes(int n, const vector<vector<int>>& paths,
                               const vector<vector<int>>& trips) {
  const int NO_WAY = 1000000;
  vector<vector<int>> direct(n, vector<int>(n, NO_WAY));
  for (const auto& p : paths) {
    direct[p[0]][p[1]] = direct[p[1]][p[0]] = min(direct[p[0]][p[1]], p[2]);
  }

  vector<vector<int>> dist = direct;             //@ table
  for (int a = 0; a < n; a++) dist[a][a] = 0;    //@ table
  for (int via = 0; via < n; via++) {            //@ table
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        dist[a][b] = min(dist[a][b], dist[a][via] + dist[via][b]);   //@ table
      }
    }
  }

  vector<vector<int>> routes(trips.size());      //@ empty
  for (size_t i = 0; i < trips.size(); i++) {
    int here = trips[i][0], to = trips[i][1];
    if (dist[here][to] == NO_WAY) continue;      //@ empty
    routes[i].push_back(here);                   //@ start
    while (here != to) {
      int next = 0;
      while (direct[here][next] + dist[next][to] != dist[here][to]) next++;   //@ walk
      here = next;                               //@ walk
      routes[i].push_back(here);                 //@ walk
    }
  }
  return routes;                                 //@ end
}
`,
      },
    },
    {
      id: 'a-signpost-for-each-goal',
      name: 'Put up a signpost for each goal',
      time: 'O(n³ + q · n)', space: 'O(n²)',
      growth: false,
      cost: 'The signposts are written while the table is filled, which takes n³ steps anyway. After that each of the q routes costs only as many steps as it has crossings.',
      idea: [
        'Keep a second table. `sign[a][b]` is the crossing you go to next if you stand at `a` and want to get to `b`. For a direct path that is `b` itself.',
        'Fill the table of distances as usual. Whenever the way from `a` over `via` to `b` is shorter, you now set out in the direction of `via`. So copy the sign: `sign[a][b]` becomes `sign[a][via]`. In the end, follow the signs from the start to the goal.',
      ],
      right: 'The sign at `a` for `b` always shows the first step of the way whose length stands in the table. If that way now leads over `via`, its beginning is the way to `via`, and the first step of that is on the sign for `via`. Every path takes at least 1 minute, so each step brings you closer and you never go round in circles.',
      use: 'When many routes are asked for, or when only the next step is ever needed, as in computer networks: each device there has a table that says where to pass a message on.',
      views: { graph: { type: 'graph', label: 'orange: the crossing that is allowed now' }, dist: { type: 'grid', label: 'minutes so far from row to column' }, sign: { type: 'grid', label: 'where the sign in this row points' } },
      *steps({ n, paths, trips }) {
        const nodes = nodesOf(n), dist = tableOf(n, paths), sign = dist.map((r, a) => r.map((x, b) => (x < NO_WAY ? b : a === b ? a : ''))), routes = []
        const draw = (at, say, spots = {}, line = {}, cells = {}, signs = cells, vars = {}) => ({ at, say, vars, graph: { nodes, edges: paths, tone: spots, paths: line }, dist: { rows: dist.map((r) => r.map(shown)), top: nodes, left: nodes, tone: cells }, sign: { rows: sign, top: nodes, left: nodes, tone: signs } })
        yield draw('begin', 'Enter the direct paths. The sign for a neighbour points straight at it.')
        for (const via of nodes) {
          const told = [], good = []
          let sample = null
          for (const a of nodes) for (const b of nodes) {
            const over = dist[a][via] + dist[via][b]
            if (over >= dist[a][b]) continue
            sample ??= `From ${a} to ${b} it is ${dist[a][via]} + ${dist[via][b]} = ${over} now. At ${a}, set out as if to ${via}: sign ${a} for ${b} becomes ${sign[a][via]}.`
            dist[a][b] = over
            sign[a][b] = sign[a][via]
            told.push([a, b]); good.push([a, b])
          }
          const [x] = told
          yield draw(told.length ? ['via', 'copy'] : 'via', told.length ? `Over ${via}: ${sample}${told.length > 1 ? ` ${told.length - 1} more ${told.length === 2 ? 'sign changes' : 'signs change'} like that.` : ''}` : `Over ${via}: no way gets shorter, so all signs stay.`, { now: [via] }, {}, { good, now: told.length ? [x] : [] }, { good, now: told.length ? [x] : [], pair: told.length ? [[x[0], via]] : [] }, { via })
        }
        for (const [from, to] of trips) {
          const route = []
          if (dist[from][to] === NO_WAY) { routes.push(route); yield draw('empty', `Hike from ${from} to ${to}: there is no sign, so the route is empty.`, { bad: [from, to] }, {}, { bad: [[from, to]] }); continue }
          const read = []
          for (let here = from; ; here = sign[here][to]) { route.push(here); if (here === to) break; read.push([here, to]) }
          yield draw(['start', 'follow'], from === to ? `Hike from ${from} to ${to}: you are there already. The route is [${from}].` : `Hike from ${from} to ${to}: read column ${to}. ${read.map(([a]) => `${a} says ${sign[a][to]}`).join(', ')}. The route is [${route.join(', ')}].`, { good: route }, { good: steps(route) }, { kept: [[from, to]] }, { good: read })
          routes.push(route)
        }
        yield draw('end', `${trips.length === 1 ? 'The route is' : `All ${trips.length} routes are`} read off the signs.`)
        return routes
      },
      code: {
        python: `
def find_routes(n, paths, trips):
    NO_WAY = 1000000
    dist = [[NO_WAY] * n for _ in range(n)]
    sign = [[-1] * n for _ in range(n)]
    for a in range(n):
        dist[a][a] = 0                           #@ begin
    for x, y, minutes in paths:
        for a, b in (x, y), (y, x):
            if minutes < dist[a][b]:             #@ begin
                dist[a][b] = minutes             #@ begin
                sign[a][b] = b                   #@ begin

    for via in range(n):                         #@ via
        beyond = dist[via]
        for a in range(n):
            up, row, signs = dist[a][via], dist[a], sign[a]
            if up == NO_WAY or a == via:
                continue
            for b in range(n):
                if up + beyond[b] < row[b]:      #@ copy
                    row[b] = up + beyond[b]      #@ copy
                    signs[b] = signs[via]        #@ copy

    routes = []
    for here, goal in trips:
        route = []                               #@ empty
        if dist[here][goal] < NO_WAY:            #@ empty
            route.append(here)                   #@ start
            while here != goal:                  #@ follow
                here = sign[here][goal]          #@ follow
                route.append(here)               #@ follow
        routes.append(route)
    return routes                                #@ end
`,
        js: `
function findRoutes(n, paths, trips) {
  const NO_WAY = 1000000;
  const dist = Array.from({ length: n }, () => Array(n).fill(NO_WAY));
  const sign = Array.from({ length: n }, () => Array(n).fill(-1));
  for (let a = 0; a < n; a++) dist[a][a] = 0;    //@ begin
  for (const [x, y, minutes] of paths) {
    for (const [a, b] of [[x, y], [y, x]]) {
      if (minutes >= dist[a][b]) continue;       //@ begin
      dist[a][b] = minutes;                      //@ begin
      sign[a][b] = b;                            //@ begin
    }
  }

  for (let via = 0; via < n; via++) {            //@ via
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        if (dist[a][via] + dist[via][b] < dist[a][b]) {   //@ copy
          dist[a][b] = dist[a][via] + dist[via][b];       //@ copy
          sign[a][b] = sign[a][via];             //@ copy
        }
      }
    }
  }

  return trips.map(([from, to]) => {
    if (dist[from][to] === NO_WAY) return [];    //@ empty
    const route = [from];                        //@ start
    while (route.at(-1) !== to) {                //@ follow
      route.push(sign[route.at(-1)][to]);        //@ follow
    }
    return route;                                //@ end
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] findRoutes(int n, int[][] paths, int[][] trips) {
    final int NO_WAY = 1000000;
    int[][] dist = new int[n][n], sign = new int[n][n];
    for (int a = 0; a < n; a++) {
      Arrays.fill(dist[a], NO_WAY);
      dist[a][a] = 0;                            //@ begin
    }
    for (int[] p : paths) {
      int a = p[0], b = p[1];
      if (p[2] >= dist[a][b]) continue;          //@ begin
      dist[a][b] = dist[b][a] = p[2];            //@ begin
      sign[a][b] = b;                            //@ begin
      sign[b][a] = a;                            //@ begin
    }

    for (int via = 0; via < n; via++) {          //@ via
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          if (dist[a][via] + dist[via][b] < dist[a][b]) {   //@ copy
            dist[a][b] = dist[a][via] + dist[via][b];       //@ copy
            sign[a][b] = sign[a][via];           //@ copy
          }
        }
      }
    }

    int[][] routes = new int[trips.length][0];   //@ empty
    for (int i = 0; i < trips.length; i++) {
      int here = trips[i][0], to = trips[i][1];
      if (dist[here][to] == NO_WAY) continue;    //@ empty
      List<Integer> route = new ArrayList<>();
      route.add(here);                           //@ start
      while (here != to) {                       //@ follow
        here = sign[here][to];                   //@ follow
        route.add(here);                         //@ follow
      }
      routes[i] = route.stream().mapToInt(x -> x).toArray();
    }
    return routes;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> findRoutes(int n, const vector<vector<int>>& paths,
                               const vector<vector<int>>& trips) {
  const int NO_WAY = 1000000;
  vector<vector<int>> dist(n, vector<int>(n, NO_WAY)), sign(n, vector<int>(n, -1));
  for (int a = 0; a < n; a++) dist[a][a] = 0;    //@ begin
  for (const auto& p : paths) {
    int a = p[0], b = p[1];
    if (p[2] >= dist[a][b]) continue;            //@ begin
    dist[a][b] = dist[b][a] = p[2];              //@ begin
    sign[a][b] = b;                              //@ begin
    sign[b][a] = a;                              //@ begin
  }

  for (int via = 0; via < n; via++) {            //@ via
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        if (dist[a][via] + dist[via][b] < dist[a][b]) {   //@ copy
          dist[a][b] = dist[a][via] + dist[via][b];       //@ copy
          sign[a][b] = sign[a][via];             //@ copy
        }
      }
    }
  }

  vector<vector<int>> routes(trips.size());      //@ empty
  for (size_t i = 0; i < trips.size(); i++) {
    int here = trips[i][0], to = trips[i][1];
    if (dist[here][to] == NO_WAY) continue;      //@ empty
    routes[i].push_back(here);                   //@ start
    while (here != to) {                         //@ follow
      here = sign[here][to];                     //@ follow
      routes[i].push_back(here);                 //@ follow
    }
  }
  return routes;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes the crossing in the middle on the sign',
      js: `
function findRoutes(n, paths, trips) {
  const dist = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : 1000000)));
  const sign = Array.from({ length: n }, () => Array(n).fill(-1));
  for (const [a, b, m] of paths) if (m < dist[a][b]) { dist[a][b] = dist[b][a] = m; sign[a][b] = b; sign[b][a] = a; }
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (dist[a][via] + dist[via][b] < dist[a][b]) { dist[a][b] = dist[a][via] + dist[via][b]; sign[a][b] = via; }
  }
  return trips.map(([from, to]) => {
    if (dist[from][to] === 1000000) return [];
    const route = [from];
    while (route.at(-1) !== to && route.length <= n) route.push(sign[route.at(-1)][to]);
    return route;
  });
}
`,
    },
    {
      name: 'Takes the way with the fewest crossings',
      js: `
function findRoutes(n, paths, trips) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of paths) { near[a].push(b); near[b].push(a); }
  return trips.map(([from, to]) => {
    const by = Array(n).fill(-1), queue = [from];
    by[from] = from;
    for (const x of queue) for (const y of near[x]) if (by[y] < 0) { by[y] = x; queue.push(y); }
    if (by[to] < 0) return [];
    const route = [to];
    while (route[0] !== from) route.unshift(by[route[0]]);
    return route;
  });
}
`,
    },
    {
      name: 'Always follows the shortest path at the crossing',
      js: `
function findRoutes(n, paths, trips) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, m] of paths) { near[a].push([m, b]); near[b].push([m, a]); }
  return trips.map(([from, to]) => {
    const route = [from], seen = new Set([from]);
    while (route.at(-1) !== to) {
      const next = near[route.at(-1)].filter(([, x]) => !seen.has(x)).sort((x, y) => x[0] - y[0])[0];
      if (!next) return [];
      route.push(next[1]);
      seen.add(next[1]);
    }
    return route;
  });
}
`,
    },
    {
      name: 'Leaves out the start of the route',
      js: `
function findRoutes(n, paths, trips) {
  const dist = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : 1000000)));
  const sign = Array.from({ length: n }, () => Array(n).fill(-1));
  for (const [a, b, m] of paths) if (m < dist[a][b]) { dist[a][b] = dist[b][a] = m; sign[a][b] = b; sign[b][a] = a; }
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (dist[a][via] + dist[via][b] < dist[a][b]) { dist[a][b] = dist[a][via] + dist[via][b]; sign[a][b] = sign[a][via]; }
  }
  return trips.map(([from, to]) => {
    const route = [];
    if (dist[from][to] === 1000000) return route;
    for (let here = from; here !== to;) { here = sign[here][to]; route.push(here); }
    return route;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing `via` on the sign', text: '`via` lies somewhere on the way, and mostly not next to where you stand. The sign has to name the first crossing on the way to `via`, and that is what the sign for `via` says.', wrong: 'Writes the crossing in the middle on the sign', shows: { n: 4, paths: [[0, 1, 1], [1, 2, 1], [2, 3, 1]], trips: [[0, 3]] } },
    { title: 'Counting crossings instead of minutes', text: 'A breadth-first search finds the way with the fewest paths. Two quick paths can take less time than a long one, and here only the time counts.', wrong: 'Takes the way with the fewest crossings', shows: { n: 3, paths: [[0, 1, 9], [0, 2, 2], [2, 1, 3]], trips: [[0, 1]] } },
    { title: 'Taking the shortest path at each crossing', text: 'A short first path can lead to a place from which it is far. Compare the path plus everything that comes after it, and that is what the table is for.', wrong: 'Always follows the shortest path at the crossing', shows: { n: 3, paths: [[0, 1, 1], [1, 2, 9], [0, 2, 3]], trips: [[0, 2]] } },
    { title: 'Forgetting the start', text: 'If you add a crossing only after each step, the first one is missing. A hike that ends where it begins would then get an empty route, as if there was no way.', wrong: 'Leaves out the start of the route', shows: { n: 2, paths: [[0, 1, 4]], trips: [[0, 1], [1, 1]] } },
  ],
  questions: [
    { q: 'Why does the sign for `via` know the first step?', a: 'The way from `a` over `via` to `b` begins with the way from `a` to `via`. So both have the same first step. That sign was written earlier, when the way to `via` was found.' },
    { q: 'Could I remember the last crossing before the goal instead?', a: 'Yes. When the way over `via` is better, copy the entry of `via` for `b`. You then read each route from the goal back to the start and turn it round at the end.' },
    { q: 'What if I need the routes from a single start only?', a: 'Then Dijkstra from that start is enough. It remembers for each point from where it was reached, and you follow these entries back from the goal. The table for all pairs would be a waste.' },
    { q: 'What happens with paths that take 0 minutes?', a: 'The signposts still work, because a sign only changes for a truly shorter way. Asking the table at each crossing can go wrong, though: a neighbour 0 minutes away always fits, and you may walk to and fro forever.' },
    { q: 'Do computer networks really work like that?', a: 'Yes, a router keeps a table with one line for each group of addresses, and it only says where to pass a message on. No router knows the whole route. The tables are filled by messages between neighbours, not by one computer.' },
  ],
  related: ['shortest-paths-between-all-pairs', 'shortest-path-in-a-weighted-graph', 'who-can-reach-whom'],
}
