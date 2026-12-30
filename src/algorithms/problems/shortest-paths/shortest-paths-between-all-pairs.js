const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const ends = ([a, b]) => [a, b]
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
function directRoads(n, roads) {
  const far = nodesOf(n).map((a) => nodesOf(n).map((b) => (a === b ? 0 : Infinity)))
  for (const [a, b, length] of roads) if (length < far[a][b]) far[a][b] = far[b][a] = length
  return far
}

export default {
  rank: 83,
  title: 'Shortest paths between all pairs',
  known: ['Floyd-Warshall algorithm', 'all-pairs shortest path'],
  also: ['distance matrix', 'APSP', 'Roy-Floyd'],
  level: 'medium',
  tags: ['shortest path', 'dynamic programming', 'matrix', 'graph'],
  topics: ['floyd-warshall', 'graphs', 'dijkstra-bellman'],
  about: 'At the back of a road atlas stands a table with the distance from every town to every other. Fill it in.',

  task: [
    'A road atlas shows `n` towns, numbered from 0 to `n - 1`, and a list of `roads`. The road `[a, b, length]` joins the towns `a` and `b` and can be driven in both directions.',
    'At the back stands a table. Row `a`, column `b` tells how long the shortest drive from `a` to `b` is, over as many roads as you like. Return this table as a list of rows. The distance from a town to itself is 0. If there is no drive from `a` to `b`, write -1.',
  ],
  call: {
    name: 'distanceTable',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 150, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (town, town, length)', min: 0, max: 1000, least: 0, upTo: 2000, most: 10 },
    },
    gives: 'int[][]',
    valid({ n, roads }) {
      if (roads.some((r) => r.length !== 3)) return 'Each road needs two towns and a length, such as [0, 3, 5].'
      const far = roads.flatMap(ends).find((x) => x >= n)
      if (far !== undefined) return `There is no town ${far}. With ${n} towns the last one is ${n - 1}.`
      if (roads.some(([a, b]) => a === b)) return 'A road joins two different towns.'
      if (roads.some((r) => r[2] < 1)) return 'Each road is at least 1 long.'
    },
  },
  examples: [
    { in: { n: 6, roads: [[0, 1, 4], [1, 2, 5], [2, 3, 7], [3, 4, 8], [4, 5, 3], [5, 0, 1], [1, 4, 9]] }, out: [[0, 4, 9, 12, 4, 1], [4, 0, 5, 12, 8, 5], [9, 5, 0, 7, 13, 10], [12, 12, 7, 0, 8, 11], [4, 8, 13, 8, 0, 3], [1, 5, 10, 11, 3, 0]], why: 'Between 1 and 4 there is a road of length 9, but over 0 and 5 it is only 4 + 1 + 3 = 8. So 8 stands in row 1, column 4, and also in row 4, column 1.' },
    { in: { n: 4, roads: [[0, 2, 3], [2, 0, 1]] }, out: [[0, -1, 1, -1], [-1, 0, -1, -1], [1, -1, 0, -1], [-1, -1, -1, 0]], why: 'Two roads join 0 and 2, and the shorter one counts. No road leads to 1 or 3.' },
  ],
  limits: [
    { is: '1 to 150 towns', so: 'The table has up to 22,500 entries, so everything that is done for each entry has to be short.' },
    { is: '0 to 2,000 roads', so: 'To go over all of them for each entry would already be 45 million steps.' },
    { is: 'Lengths from 1 to 1,000', met: ({ roads }) => roads.some((r) => r[2] === 1000), so: 'The longest drive passes 149 roads, so no entry is larger than 149,000.' },
  ],
  hints: [
    'What do you know at once, without any thinking? Enter the direct roads into the table first.',
    'Now drivers may stop over in town 0, and nowhere else. Which entries can become shorter, and how do you work out the new number from entries you have?',
    'Then town 1 is allowed as well, then town 2, and so on. Which of the three loops has to be the outermost for that?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'towns, and the length of each road' }, table: { type: 'grid', label: 'row: from here, column: to there' } },
    *steps({ n, roads }) {
      const nodes = nodesOf(n), full = directRoads(n, roads)
      for (const via of nodes) for (const a of nodes) for (const b of nodes) full[a][b] = Math.min(full[a][b], full[a][via] + full[via][b])
      const draw = (say, known, tone = {}, lines = {}, spots = []) => ({ say, graph: { nodes, edges: roads, tone: { now: spots }, paths: lines }, table: { rows: full.map((r, a) => r.map((x, b) => (known(a, b) ? x : ''))), top: nodes, left: nodes, tone } })
      yield draw(`${n} towns and ${roads.length} roads. The table below has a row and a column for each town, and it is still empty.`, () => false)
      const one = (a, b) => a === 1 && b === 4
      yield draw('How far is it from 1 to 4? The road between them has the length 9.', () => false, { now: [[1, 4]] }, { bad: [[1, 4]] }, [1, 4])
      yield draw('But over 0 and 5 the drive is 4 + 1 + 3 = 8 long. So row 1, column 4 gets an 8.', one, { good: [[1, 4]] }, { good: [[0, 1], [5, 0], [4, 5]] }, [1, 4])
      yield draw('Roads can be driven in both directions, so row 4, column 1 gets the same number.', (a, b) => one(a, b) || one(b, a), { good: [[1, 4], [4, 1]] }, { good: [[0, 1], [5, 0], [4, 5]] }, [1, 4])
      yield draw('From a town to itself it is 0. No drive is needed for that.', (a, b) => one(a, b) || one(b, a) || a === b, { good: nodes.map((a) => [a, a]) })
      yield draw('You are asked for the whole table, row by row. An entry without any drive would be -1, but here all towns are connected.', () => true)
    },
  },
  cases: [
    { name: 'One town', in: { n: 1, roads: [] } },
    { name: 'No roads', in: { n: 3, roads: [] } },
    { name: 'A chain in mixed order', in: { n: 6, roads: [[0, 5, 1], [5, 1, 1], [1, 4, 1], [4, 2, 1], [2, 3, 1]] } },
    { name: 'The direct road is never the best', in: { n: 4, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 2, 9], [1, 3, 9], [0, 3, 9]] } },
    { name: 'The longer road named last', in: { n: 3, roads: [[0, 1, 2], [1, 2, 4], [0, 1, 7], [2, 1, 6]] } },
    { name: 'Two countries', in: { n: 6, roads: [[0, 3, 5], [3, 4, 2], [1, 5, 6], [5, 2, 1]] } },
    { name: 'A ring', in: { n: 7, roads: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 5, 3], [5, 6, 3], [6, 0, 3]] } },
    { name: 'The longest roads', in: { n: 3, roads: [[2, 0, 1000], [1, 2, 1000]] } },
  ],
  large: [40, 150],
  random(r, n = r.int(2, 6)) {
    if (n > 7) return { n, roads: r.list(n > 100 ? 2000 : 3 * n, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, 1000)] }) }
    const roads = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (roads.length < 9 && r.chance(0.55)) roads.push(r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)])
    return { n, roads: r.shuffle(roads) }
  },
  worst: (n) => ({ n, roads: Array.from({ length: n - 1 }, (_, i) => [n - 2 - i, n - 1 - i, 1 + (i % 9)]) }),

  approaches: [
    {
      id: 'all-roads-for-each-start',
      name: 'Go over all roads for each start',
      time: 'O(n² · m)', space: 'O(n²)',
      cost: 'With m roads: for each of the n starts there are at most n rounds over all roads.',
      idea: [
        'Fill the table row by row. For one start, write down the best known distance of each town: 0 for the start, and endless for all others.',
        'Go over all roads. If a town gets nearer over the other end of a road, write down the shorter distance. One change can make another one possible, so start a new round until a whole round changes nothing. Then the row is finished, and the next start has its turn.',
      ],
      right: 'After k rounds, each town has at most the length of the best drive with k roads. A shortest drive never comes through the same town twice, so it has at most n - 1 roads. When a round changes nothing, no road can improve anything any more, and the row is right.',
      use: 'When you need only a few rows of the table, or there are hardly any roads. It throws away what it has learned about the towns before.',
      views: { graph: { type: 'graph', label: 'below each town: its distance from the start' }, table: { type: 'grid', label: 'row: from here, column: to there' } },
      *steps({ n, roads }) {
        const nodes = nodesOf(n), table = nodes.map(() => nodes.map(() => ''))
        const show = (far) => far.map((x) => (x === Infinity ? -1 : x))
        for (const start of nodes) {
          const far = nodes.map((x) => (x === start ? 0 : Infinity)), from = Array(n).fill(null)
          const draw = (at, say, fresh = [], tone = 'now') => ({
            at, say, vars: { start },
            graph: { nodes, edges: roads, notes: far, tone: { pair: [start], [tone]: fresh }, paths: { [tone]: nodes.filter((x) => from[x] !== null && fresh.includes(x)).map((x) => [from[x], x]) } },
            table: { rows: table, top: nodes, left: nodes, tone: { good: tone === 'good' ? nodes.map((b) => [start, b]) : [] } },
          })
          yield draw('start', `Row ${start}: town ${start} has the distance 0, all others are unknown.`)
          for (let round = 1; ; round++) {
            const before = [...far]
            for (const [a, b, length] of roads) {
              if (far[a] + length < far[b]) { far[b] = far[a] + length; from[b] = a }
              if (far[b] + length < far[a]) { far[a] = far[b] + length; from[a] = b }
            }
            const fresh = nodes.filter((x) => far[x] < before[x])
            if (!fresh.length) break
            yield draw('round', `Round ${round} over all roads makes ${list(fresh.map((x) => `${x} nearer (${far[x]})`)).replaceAll(' nearer (', ' (')} nearer.`, fresh)
          }
          table[start] = show(far)
          yield draw('row', `One more round changes nothing. Row ${start} is finished.`, nodes, 'good')
        }
        yield { at: 'end', say: `All ${n} rows are filled. That is the table.`, vars: {}, graph: { nodes, edges: roads }, table: { rows: table, top: nodes, left: nodes } }
        return table
      },
      code: {
        python: `
def distance_table(n, roads):
    FAR = float("inf")
    table = []
    for start in range(n):
        far = [FAR] * n                          #@ start
        far[start] = 0                           #@ start
        changed = True
        while changed:                           #@ round
            changed = False                      #@ round
            for a, b, length in roads:           #@ round
                if far[a] + length < far[b]:
                    far[b] = far[a] + length
                    changed = True
                if far[b] + length < far[a]:
                    far[a] = far[b] + length
                    changed = True
        table.append([-1 if x == FAR else x for x in far])   #@ row
    return table                                 #@ end
`,
        js: `
function distanceTable(n, roads) {
  const table = [];
  for (let start = 0; start < n; start++) {
    const far = Array(n).fill(Infinity);         //@ start
    far[start] = 0;                              //@ start
    let changed = true;
    while (changed) {                            //@ round
      changed = false;                           //@ round
      for (const [a, b, length] of roads) {      //@ round
        if (far[a] + length < far[b]) {
          far[b] = far[a] + length;
          changed = true;
        }
        if (far[b] + length < far[a]) {
          far[a] = far[b] + length;
          changed = true;
        }
      }
    }
    table.push(far.map((x) => (x === Infinity ? -1 : x)));   //@ row
  }
  return table;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] distanceTable(int n, int[][] roads) {
    final int FAR = Integer.MAX_VALUE / 2;
    int[][] table = new int[n][];
    for (int start = 0; start < n; start++) {
      int[] far = new int[n];
      Arrays.fill(far, FAR);                     //@ start
      far[start] = 0;                            //@ start
      boolean changed = true;
      while (changed) {                          //@ round
        changed = false;                         //@ round
        for (int[] road : roads) {               //@ round
          int a = road[0], b = road[1], length = road[2];
          if (far[a] + length < far[b]) {
            far[b] = far[a] + length;
            changed = true;
          }
          if (far[b] + length < far[a]) {
            far[a] = far[b] + length;
            changed = true;
          }
        }
      }
      for (int x = 0; x < n; x++) if (far[x] == FAR) far[x] = -1;
      table[start] = far;                        //@ row
    }
    return table;                                //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> distanceTable(int n, const vector<vector<int>>& roads) {
  const int FAR = INT_MAX / 2;
  vector<vector<int>> table;
  for (int start = 0; start < n; start++) {
    vector<int> far(n, FAR);                     //@ start
    far[start] = 0;                              //@ start
    bool changed = true;
    while (changed) {                            //@ round
      changed = false;                           //@ round
      for (const auto& road : roads) {           //@ round
        int a = road[0], b = road[1], length = road[2];
        if (far[a] + length < far[b]) {
          far[b] = far[a] + length;
          changed = true;
        }
        if (far[b] + length < far[a]) {
          far[a] = far[b] + length;
          changed = true;
        }
      }
    }
    for (int& x : far) if (x == FAR) x = -1;
    table.push_back(far);                        //@ row
  }
  return table;                                  //@ end
}
`,
      },
    },
    {
      id: 'one-more-stop',
      name: 'Allow one more stop each time',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'Three loops of n rounds, one inside the other, with one addition and one comparison in the middle. The number of roads does not matter.',
      idea: [
        'This is the method of Floyd and Warshall. At first the table holds only the direct roads. Then stopovers are allowed, one town after the other: first only in town 0, then in 0 and 1, and so on.',
        'When town `via` is allowed, ask for each pair `a` and `b`: is the way from `a` to `via`, and from there to `b`, shorter than what the table says? Both parts stand in the table already. After the last town all stopovers are allowed, and the table is finished.',
      ],
      right: 'Before the round of `via`, every entry is the shortest drive whose stops are all smaller than `via`. A best drive that may use `via` as well either leaves it out, and then nothing changes, or it comes through once. Then both its halves only use smaller stops, and those two lengths are in the table. So after the round the entries are right with `via` allowed.',
      use: 'When you need the distances of all pairs and there are up to a few hundred towns. It also works with one-way roads and with negative lengths, as long as no round trip is below 0.',
      views: { graph: { type: 'graph', label: 'orange: the town that is allowed now' }, table: { type: 'grid', label: 'shortest drive with the stops allowed so far' } },
      *steps({ n, roads }) {
        const nodes = nodesOf(n), far = directRoads(n, roads)
        const draw = (at, say, via, tone = {}, spots = {}) => ({
          at, say, vars: via === undefined ? {} : { via },
          graph: { nodes, edges: roads, tone: { ...spots, now: via === undefined ? [] : [via] } },
          table: { rows: far, top: nodes, left: nodes, tone },
        })
        yield draw('begin', 'Enter the direct roads, in both directions. A pair without a road gets ∞, and each town has the distance 0 to itself.')
        for (const via of nodes) {
          const cross = [...nodes.map((b) => [via, b]), ...nodes.map((a) => [a, via])]
          const reach = nodes.filter((x) => x !== via && far[via][x] < Infinity)
          const helps = nodes.some((a) => nodes.some((b) => far[a][via] + far[via][b] < far[a][b]))
          yield draw('via', reach.length < 2 ? `Now a stop in ${via} is allowed. ${reach.length ? `But it leads only to ${reach[0]}` : 'But no way leads there'}, so it cannot help anybody.` : `Now a stop in ${via} is allowed. ${helps ? `Row and column ${via} say how far it is to there and on from there.` : `Row and column ${via} are added up for each pair, but no drive gets shorter.`}`, via, { pair: cross })
          for (const a of nodes) for (const b of nodes) {
            const way = far[a][via] + far[via][b]
            if (way >= far[a][b]) continue
            const before = far[a][b]
            if (a < b) {
              far[a][b] = far[b][a] = way
              yield draw('better', `${a} to ${b} over ${via}: ${far[a][via]} + ${far[via][b]} = ${way}, ${before === Infinity ? 'and no way was known before' : `less than ${before}`}. The way back is as long.`, via, { pair: [[a, via], [via, b]], good: [[a, b], [b, a]] }, { good: [a, b] })
            }
          }
        }
        yield draw('end', `Every town had its turn. ${far.flat().includes(Infinity) ? 'What is still ∞ has no way and becomes -1.' : 'The table is finished.'}`)
        return far.map((r) => r.map((x) => (x === Infinity ? -1 : x)))
      },
      code: {
        python: `
def distance_table(n, roads):
    FAR = float("inf")
    far = [[FAR] * n for _ in range(n)]          #@ begin
    for a in range(n):
        far[a][a] = 0                            #@ begin
    for a, b, length in roads:                   #@ begin
        if length < far[a][b]:
            far[a][b] = far[b][a] = length       #@ begin

    for via in range(n):                         #@ via
        onward = far[via]
        for row in far:
            way = row[via]
            if way == FAR:
                continue
            for b in range(n):
                if way + onward[b] < row[b]:     #@ better
                    row[b] = way + onward[b]     #@ better

    return [[-1 if x == FAR else x for x in row] for row in far]   #@ end
`,
        js: `
function distanceTable(n, roads) {
  const far = Array.from({ length: n }, () => Array(n).fill(Infinity));   //@ begin
  for (let a = 0; a < n; a++) far[a][a] = 0;     //@ begin
  for (const [a, b, length] of roads) {          //@ begin
    if (length < far[a][b]) far[a][b] = far[b][a] = length;   //@ begin
  }

  for (let via = 0; via < n; via++) {            //@ via
    const onward = far[via];
    for (const row of far) {
      const way = row[via];
      if (way === Infinity) continue;
      for (let b = 0; b < n; b++) {
        if (way + onward[b] < row[b]) row[b] = way + onward[b];   //@ better
      }
    }
  }

  return far.map((row) => row.map((x) => (x === Infinity ? -1 : x)));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] distanceTable(int n, int[][] roads) {
    final int FAR = Integer.MAX_VALUE / 2;
    int[][] far = new int[n][n];
    for (int a = 0; a < n; a++) {
      Arrays.fill(far[a], FAR);                  //@ begin
      far[a][a] = 0;                             //@ begin
    }
    for (int[] road : roads) {                   //@ begin
      int a = road[0], b = road[1];
      if (road[2] < far[a][b]) far[a][b] = far[b][a] = road[2];   //@ begin
    }

    for (int via = 0; via < n; via++) {          //@ via
      int[] onward = far[via];
      for (int[] row : far) {
        int way = row[via];
        if (way == FAR) continue;
        for (int b = 0; b < n; b++) {
          if (way + onward[b] < row[b]) row[b] = way + onward[b];   //@ better
        }
      }
    }

    for (int[] row : far) {
      for (int b = 0; b < n; b++) if (row[b] == FAR) row[b] = -1;
    }
    return far;                                  //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> distanceTable(int n, const vector<vector<int>>& roads) {
  const int FAR = INT_MAX / 2;
  vector<vector<int>> far(n, vector<int>(n, FAR));   //@ begin
  for (int a = 0; a < n; a++) far[a][a] = 0;     //@ begin
  for (const auto& road : roads) {               //@ begin
    int a = road[0], b = road[1];
    if (road[2] < far[a][b]) far[a][b] = far[b][a] = road[2];   //@ begin
  }

  for (int via = 0; via < n; via++) {            //@ via
    const vector<int> onward = far[via];
    for (auto& row : far) {
      int way = row[via];
      if (way == FAR) continue;
      for (int b = 0; b < n; b++) {
        if (way + onward[b] < row[b]) row[b] = way + onward[b];   //@ better
      }
    }
  }

  for (auto& row : far) {
    for (int& x : row) if (x == FAR) x = -1;
  }
  return far;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Has the loop for the stopover inside, not outside',
      js: `
function distanceTable(n, roads) {
  const far = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, length] of roads) if (length < far[a][b]) far[a][b] = far[b][a] = length;
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let via = 0; via < n; via++) {
    if (far[a][via] + far[via][b] < far[a][b]) far[a][b] = far[a][via] + far[via][b];
  }
  return far.map((row) => row.map((x) => (x === Infinity ? -1 : x)));
}
`,
    },
    {
      name: 'Joins only two direct roads, no more',
      js: `
function distanceTable(n, roads) {
  const road = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, length] of roads) if (length < road[a][b]) road[a][b] = road[b][a] = length;
  return road.map((row, a) => row.map((x, b) => {
    for (let via = 0; via < n; via++) x = Math.min(x, road[a][via] + road[via][b]);
    return x === Infinity ? -1 : x;
  }));
}
`,
    },
    {
      name: 'Lets a later road overwrite a shorter one',
      js: `
function distanceTable(n, roads) {
  const far = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  for (const [a, b, length] of roads) far[a][b] = far[b][a] = length;
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    if (far[a][via] + far[via][b] < far[a][b]) far[a][b] = far[a][via] + far[via][b];
  }
  return far.map((row) => row.map((x) => (x === Infinity ? -1 : x)));
}
`,
    },
    {
      name: 'Counts with the -1 as if it were a distance',
      js: `
function distanceTable(n, roads) {
  const far = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : -1)));
  for (const [a, b, length] of roads) if (far[a][b] < 0 || length < far[a][b]) far[a][b] = far[b][a] = length;
  for (let via = 0; via < n; via++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const way = far[a][via] + far[via][b];
    if (far[a][b] < 0 || way < far[a][b]) far[a][b] = way;
  }
  return far;
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the three loops in the wrong order', text: 'If the loop over `via` is the innermost, each pair is settled at once, with entries that are not finished themselves. The allowed stop has to be the outermost loop, so that a whole table is ready before the next stop comes in.', wrong: 'Has the loop for the stopover inside, not outside', shows: { n: 4, roads: [[0, 3, 1], [3, 2, 1], [2, 1, 1]] } },
    { title: 'Looking at two roads only', text: 'If you always add up two direct roads, a drive over three of them is never found. Add up entries of the table that keeps growing, because one entry can stand for many roads.', wrong: 'Joins only two direct roads, no more', shows: { n: 4, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1]] } },
    { title: 'Overwriting a shorter road', text: 'Two towns can be joined by several roads. Only write a length into the table if it is smaller than what stands there.', wrong: 'Lets a later road overwrite a shorter one', shows: { n: 2, roads: [[0, 1, 2], [1, 0, 7]] } },
    { title: 'Counting with the -1', text: 'If the -1 for "no drive" stands in the table from the beginning, 5 + (-1) suddenly makes a drive of length 4. Work with an endless distance and write the -1 at the very end.', wrong: 'Counts with the -1 as if it were a distance', shows: { n: 3, roads: [[0, 1, 5]] } },
    { title: 'Adding to the largest number', text: 'In Java and C++ the largest `int` plus anything becomes negative and looks like a very short drive. Take half of it for the endless distance.' },
    { title: 'Forgetting the diagonal', text: 'Without the zeros the table says that you get from a town to itself by driving to a neighbour and back.' },
  ],
  questions: [
    { q: 'Why does the order of the loops matter so much?', a: 'The outermost loop says which stops are allowed. After each of its rounds the whole table is right for these stops, and the next round builds on that. The order of the two inner loops does not matter.' },
    { q: 'May I change the table while I am reading from it?', a: 'Yes. In the round of `via` the row and the column of `via` do not change, because a way to `via` with a stop in `via` is never shorter. All other entries only read from this row and column.' },
    { q: 'Would it be better to run Dijkstra from every town?', a: 'With few roads, yes: that takes about n times (n + m) log n steps. With many roads both are about equal, and the three loops are much shorter to write. With negative lengths Dijkstra is not allowed.' },
    { q: 'What happens with a round trip of negative length?', a: 'Then there is no shortest drive, because each round makes it shorter. You can tell from the diagonal: some town has a distance below 0 to itself at the end.' },
    { q: 'How large can the number of towns be?', a: 'With 500 towns the inner line runs 125 million times, which takes a fraction of a second in C++ or Java and many seconds in plain Python. With 5,000 towns it would be 125 billion times.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'cheapest-network-that-connects-all'],
}
