const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const blocks = ([x, y], [u, v]) => Math.abs(x - u) + Math.abs(y - v)
const spot = ([x, y]) => `(${x}, ${y})`
const head = ([x, y]) => `${x}, ${y}`

export default {
  rank: 165,
  title: 'Connect points on a map',
  known: ['minimum spanning tree', "Prim's algorithm", "Kruskal's algorithm"],
  also: ['min cost to connect all points', 'Manhattan distance', 'Euclidean minimum spanning tree'],
  level: 'medium',
  sections: ['geometry'],
  tags: ['spanning tree', 'greedy', 'geometry', 'union-find', 'graph'],
  topics: ['mst', 'dsu', 'graphs'],
  about: 'All houses of a new estate need fast internet. How few blocks of cable are enough to connect them along the streets?',

  task: [
    'The streets of a new estate run either from west to east or from south to north, one block apart. `houses[i] = [x, y]` says that house `i` stands at the corner that lies `x` blocks east and `y` blocks north of the first corner.',
    'All houses are to be connected by cable. A cable leads from one house to another along the streets, so for `[1, 5]` and `[4, 3]` it is 3 + 2 = 5 blocks long. It can only branch at a house. Return the smallest number of blocks of cable with which every house is connected with every other one, directly or through further houses.',
  ],
  call: {
    name: 'leastCable',
    takes: { houses: { type: 'int[][]', label: 'Houses (east, north)', min: 0, max: 10000, least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
    valid({ houses }) {
      if (houses.some((h) => h.length !== 2)) return 'Each house needs two numbers, such as [4, 3].'
      const seen = new Set()
      for (const h of houses) { if (seen.has(head(h))) return `Two houses stand at ${spot(h)}. Each corner has room for one.`; seen.add(head(h)) }
    },
  },
  examples: [
    { in: { houses: [[7, 0], [5, 5], [0, 3], [5, 1], [8, 2], [0, 1]] }, out: 17, why: 'From (5, 1) cables go to (7, 0), (5, 5) and (0, 1), that is 3 + 4 + 5 blocks. (8, 2) is connected over (7, 0) with 3 blocks and (0, 3) over (0, 1) with 2.' },
    { in: { houses: [[1, 5], [4, 3]] }, out: 5, why: 'A single cable, 3 blocks to the east and 2 to the south.' },
    { in: { houses: [[2, 0], [0, 2], [2, 2], [4, 2], [2, 4]] }, out: 8, why: 'Four cables of 2 blocks each leave the house in the middle.' },
  ],
  limits: [
    { is: '1 to 1,000 houses', so: 'Between 1,000 houses there are 499,500 possible cables. Looking at each of them once or twice is fine, looking at them in all 999 rounds is slow.' },
    { is: '0 to 10,000 blocks in each direction', so: 'One cable has at most 20,000 blocks, so the sum stays below 20 million.' },
    { is: 'No two houses at the same corner' },
  ],
  hints: [
    'Nobody gives you a list of cables here. Which cables are possible, and how many of them are there?',
    'Some houses are connected already. Which cable would you lay next, so that you never regret it?',
    'For each house that is still waiting, one number is enough: how far it is to the nearest connected house. What happens to these numbers when one more house is connected?',
  ],
  asks: {
    views: { map: { type: 'plane', label: 'houses, with blocks east and north' } },
    *steps({ houses }) {
      const draw = (say, lines = [], tone = {}, vars = {}) => ({ say, vars, map: { points: houses, lines, tone } })
      yield draw('Six houses. A cable from (5, 1) to (7, 0) runs along the streets: 2 blocks east and 1 south, so 3 blocks.', [[3, 0, 'now']], { now: [3, 0] }, { blocks: 3 })
      yield draw('If each house is joined to its nearest one, 12 blocks are enough. But then there are two groups that cannot reach each other.', [[0, 3, 'kept'], [0, 4, 'kept'], [2, 5, 'bad'], [1, 3, 'kept']], { kept: [0, 1, 3, 4], bad: [2, 5] }, { blocks: 12 })
      yield draw('One more cable from (5, 1) to (0, 1) joins the last two houses to the others. Now it is 3 + 3 + 4 + 2 + 5 = 17.', [[0, 3, 'good'], [0, 4, 'good'], [2, 5, 'good'], [1, 3, 'good'], [3, 5, 'now']], { good: nodesOf(6) }, { blocks: 17 })
      yield draw('The cable may branch at (5, 1), because a house stands there. It could not branch at an empty corner.', [[0, 3, 'good'], [0, 4, 'good'], [2, 5, 'good'], [1, 3, 'good'], [3, 5, 'good']], { now: [3] }, { blocks: 17 })
      yield draw('Nothing shorter connects all six. You are asked for the number of blocks alone: 17.', [[0, 3, 'good'], [0, 4, 'good'], [2, 5, 'good'], [1, 3, 'good'], [3, 5, 'good']], { good: nodesOf(6) }, { blocks: 17 })
    },
  },
  cases: [
    { name: 'One house', in: { houses: [[3, 3]] } },
    { name: 'A street in mixed order', in: { houses: [[6, 0], [0, 0], [9, 0], [2, 0], [5, 0]] } },
    { name: 'As far apart as possible', in: { houses: [[0, 0], [10000, 10000]] } },
    { name: 'The corners of a square', in: { houses: [[0, 0], [0, 4], [4, 0], [4, 4]] } },
    { name: 'Two groups far apart', in: { houses: [[0, 0], [1, 1], [0, 2], [90, 0], [91, 1], [90, 2]] } },
    { name: 'A diagonal', in: { houses: [[0, 0], [2, 2], [4, 4], [6, 6], [8, 8]] } },
    { name: 'Up and down from west to east', in: { houses: [[0, 0], [1, 9], [2, 0], [3, 9], [4, 0]] } },
  ],
  large: [1000],
  random(r, n = r.int(1, 6)) {
    const seen = new Map(), top = n > 6 ? 10000 : 9
    while (seen.size < n) { const h = [r.int(0, top), r.int(0, top)]; seen.set(head(h), h) }
    return { houses: [...seen.values()] }
  },
  worst: (n) => ({ houses: nodesOf(n).map((i) => [(i * 7919) % 10001, (i * 6007 + (i % 13) * 71) % 10001]) }),

  approaches: [
    {
      id: 'all-pairs-in-each-round',
      name: 'Look at all pairs in every round',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n - 1 rounds. In each of them every connected house is compared with every waiting one, up to n² / 4 pairs.',
      idea: [
        'Begin with the first house. In each round find the shortest cable from a house that is connected to one that is not. Lay it, and one more house is connected.',
        'For that, go through all pairs of a connected and a waiting house and remember the pair with the fewest blocks.',
      ],
      right: 'Some cable has to lead out of the connected part at some time. Take any network that contains the cables laid so far. In it, some way also leads to the house at the end of the shortest cable. Where this way leaves the connected part, swap its cable for the shortest one: all houses stay connected, and the sum does not grow. So the shortest one is never a mistake.',
      use: 'When there are only a few dozen houses. It needs no preparation and remembers almost nothing.',
      views: { map: { type: 'plane', label: 'green: connected and laid' } },
      *steps({ houses }) {
        const n = houses.length, inside = [0], laid = []
        let total = 0
        const draw = (at, say, tone = {}, extra = []) => ({ at, say, vars: { total }, map: { points: houses, lines: [...laid.map(([a, b]) => [a, b, 'good']), ...extra], tone: { good: inside, ...tone } } })
        yield draw('begin', `Begin with the first house, ${spot(houses[0])}. It is connected, the others are waiting.`)
        while (inside.length < n) {
          let best = null, pairs = 0
          for (const a of inside) for (let b = 0; b < n; b++) {
            if (inside.includes(b)) continue
            pairs++
            const far = blocks(houses[a], houses[b])
            if (!best || far < best[0]) best = [far, a, b]
          }
          const [far, a, b] = best
          yield draw('look', `${inside.length} connected and ${n - inside.length} waiting: compare ${many(pairs, 'pair')}. The shortest is ${spot(houses[a])} to ${spot(houses[b])} with ${many(far, 'block')}.`, { now: [b] }, [[a, b, 'now']])
          laid.push([a, b])
          inside.push(b)
          total += far
          yield draw('lay', `Lay this cable. ${spot(houses[b])} is connected, and the sum is ${total}.`)
        }
        yield draw('end', n === 1 ? 'There is no other house, so no cable is needed: 0.' : `All ${n} houses are connected with ${total} ${total === 1 ? 'block' : 'blocks'} of cable.`)
        return total
      },
      code: {
        python: `
def least_cable(houses):
    inside = [houses[0]]                         #@ begin
    waiting = houses[1:]                         #@ begin
    total = 0
    while waiting:
        far, new = min((abs(x - u) + abs(y - v), [u, v])   #@ look
            for x, y in inside for u, v in waiting)   #@ look
        total += far                             #@ lay
        inside.append(new)                       #@ lay
        waiting.remove(new)                      #@ lay
    return total                                 #@ end
`,
        js: `
function leastCable(houses) {
  const inside = [houses[0]];                    //@ begin
  const waiting = houses.slice(1);               //@ begin
  let total = 0;
  while (waiting.length > 0) {
    let best = Infinity, next = 0;
    for (const [x, y] of inside) {               //@ look
      for (let i = 0; i < waiting.length; i++) { //@ look
        const far = Math.abs(x - waiting[i][0]) + Math.abs(y - waiting[i][1]);   //@ look
        if (far < best) { best = far; next = i; }   //@ look
      }
    }
    total += best;                               //@ lay
    inside.push(...waiting.splice(next, 1));     //@ lay
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int leastCable(int[][] houses) {
    List<int[]> inside = new ArrayList<>(List.of(houses[0]));   //@ begin
    List<int[]> waiting = new ArrayList<>(Arrays.asList(houses));
    waiting.remove(0);                           //@ begin
    int total = 0;
    while (!waiting.isEmpty()) {
      int best = Integer.MAX_VALUE, next = 0;
      for (int[] a : inside) {                   //@ look
        for (int i = 0; i < waiting.size(); i++) {   //@ look
          int[] b = waiting.get(i);
          int far = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);   //@ look
          if (far < best) { best = far; next = i; }   //@ look
        }
      }
      total += best;                             //@ lay
      inside.add(waiting.remove(next));          //@ lay
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int leastCable(const vector<vector<int>>& houses) {
  vector<vector<int>> inside{houses[0]};         //@ begin
  vector<vector<int>> waiting(houses.begin() + 1, houses.end());   //@ begin
  int total = 0;
  while (!waiting.empty()) {
    int best = INT_MAX;
    size_t next = 0;
    for (const auto& a : inside) {               //@ look
      for (size_t i = 0; i < waiting.size(); i++) {   //@ look
        int far = abs(a[0] - waiting[i][0]) + abs(a[1] - waiting[i][1]);   //@ look
        if (far < best) { best = far; next = i; }   //@ look
      }
    }
    total += best;                               //@ lay
    inside.push_back(waiting[next]);             //@ lay
    waiting.erase(waiting.begin() + next);       //@ lay
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'sort-all-cables',
      name: 'Sort all possible cables',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'There are n · (n - 1) / 2 pairs. Sorting them costs a factor of log n, and all of them have to be kept in memory.',
      idea: [
        'Write down a cable for each pair of houses with its length, and sort them. Go through them from the shortest on. If a cable joins two groups that are still apart, lay it. If both houses are in one group already, leave it out.',
        'Union-find remembers the groups: each house points to a parent, and two houses belong together if their arrows end at the same top. After n - 1 cables there is only one group.',
      ],
      right: 'When a cable joins two groups, every shorter one was looked at before, and none of them led out of either group. So this one is the shortest that leaves its group, and a network that uses a longer one instead can swap them without becoming longer.',
      use: 'When you have a list of links anyway, or if you also want to know what comes next, for example to stop when a few groups are left. For points alone, the list is a waste of memory.',
      views: { map: { type: 'plane', label: 'green: laid' }, cables: { type: 'grid', label: 'lengths of all cables, shortest first' } },
      *steps({ houses }) {
        const n = houses.length, all = [], group = nodesOf(n), laid = [], tone = { good: [], bad: [] }
        for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) all.push([blocks(houses[a], houses[b]), a, b])
        all.sort((x, y) => x[0] - y[0])
        const wide = 5, rows = Array.from({ length: Math.max(1, Math.ceil(all.length / wide)) }, (_, k) => nodesOf(wide).map((i) => all[k * wide + i]?.[0] ?? ''))
        const cell = (i) => [Math.floor(i / wide), i % wide]
        let total = 0
        const draw = (at, say, i, spots = {}, extra = [], more = 0) => ({ at, say, vars: { total, laid: laid.length + more }, map: { points: houses, lines: [...laid.map(([a, b]) => [a, b, 'good']), ...extra], tone: spots }, cables: { rows, tone: { good: tone.good.map(cell), bad: tone.bad.map(cell), now: i === undefined ? [] : [cell(i)] } } })
        yield draw('sort', `${n} houses make ${many(all.length, 'pair')}. Sort ${all.length === 1 ? 'it' : 'them'} by length.`)
        for (let i = 0; i < all.length && laid.length < n - 1; i++) {
          const [far, a, b] = all[i], text = `${spot(houses[a])} to ${spot(houses[b])}, ${many(far, 'block')}`
          if (group[a] === group[b]) {
            yield draw('next', `${text}: they are connected already, so leave it out.`, i, { bad: [a, b] }, [[a, b, 'bad']])
            tone.bad.push(i)
            continue
          }
          const old = group[a], now = group[b]
          total += far
          group.forEach((g, k) => { if (g === old) group[k] = now })
          yield draw(['next', 'join'], `${text}: it joins two groups. Lay it, the sum is ${total}.`, i, { good: nodesOf(n).filter((k) => group[k] === now) }, [[a, b, 'now']], 1)
          laid.push([a, b])
          tone.good.push(i)
        }
        yield draw('end', n === 1 ? 'One house needs no cable, so the answer is 0.' : `${many(n - 1, 'cable')} for ${n} houses, so all are in one group. The rest is not needed. The answer is ${total}.`, undefined, { good: nodesOf(n) })
        return total
      },
      code: {
        python: `
def least_cable(houses):
    n = len(houses)
    cables = []                                  #@ sort
    for i in range(n):
        for j in range(i + 1, n):
            (x, y), (u, v) = houses[i], houses[j]
            cables.append((abs(x - u) + abs(y - v), i, j))   #@ sort
    cables.sort()                                #@ sort

    parent = list(range(n))
    def top(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    total = laid = 0
    for far, i, j in cables:
        a, b = top(i), top(j)                    #@ next
        if a != b:                               #@ next
            parent[a] = b                        #@ join
            total += far                         #@ join
            laid += 1                            #@ join
            if laid == n - 1:
                break
    return total                                 #@ end
`,
        js: `
function leastCable(houses) {
  const n = houses.length, cables = [];          //@ sort
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [x, y] = houses[i], [u, v] = houses[j];
      cables.push([Math.abs(x - u) + Math.abs(y - v), i, j]);   //@ sort
    }
  }
  cables.sort((p, q) => p[0] - q[0]);            //@ sort

  const parent = houses.map((_, i) => i);
  function top(i) {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  }

  let total = 0, laid = 0;
  for (const [far, i, j] of cables) {
    const a = top(i), b = top(j);                //@ next
    if (a === b) continue;                       //@ next
    parent[a] = b;                               //@ join
    total += far;                                //@ join
    if (++laid === n - 1) break;                 //@ join
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int i) {
    while (parent[i] != i) i = parent[i] = parent[parent[i]];
    return i;
  }

  static int leastCable(int[][] houses) {
    int n = houses.length;
    List<int[]> cables = new ArrayList<>();      //@ sort
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {
        int east = Math.abs(houses[i][0] - houses[j][0]);
        int north = Math.abs(houses[i][1] - houses[j][1]);
        cables.add(new int[] {east + north, i, j});   //@ sort
      }
    }
    cables.sort((p, q) -> p[0] - q[0]);          //@ sort

    parent = new int[n];
    for (int i = 0; i < n; i++) parent[i] = i;
    int total = 0, laid = 0;
    for (int[] cable : cables) {
      int a = top(cable[1]), b = top(cable[2]);  //@ next
      if (a == b) continue;                      //@ next
      parent[a] = b;                             //@ join
      total += cable[0];                         //@ join
      if (++laid == n - 1) break;                //@ join
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <cstdlib>
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int i) {
  while (parent[i] != i) i = parent[i] = parent[parent[i]];
  return i;
}

int leastCable(const vector<vector<int>>& houses) {
  int n = houses.size();
  vector<array<int, 3>> cables;                  //@ sort
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      int east = abs(houses[i][0] - houses[j][0]);
      int north = abs(houses[i][1] - houses[j][1]);
      cables.push_back({east + north, i, j});    //@ sort
    }
  }
  sort(cables.begin(), cables.end());            //@ sort

  vector<int> parent(n);
  iota(parent.begin(), parent.end(), 0);
  int total = 0, laid = 0;
  for (auto [far, i, j] : cables) {
    int a = top(parent, i), b = top(parent, j);  //@ next
    if (a == b) continue;                        //@ next
    parent[a] = b;                               //@ join
    total += far;                                //@ join
    if (++laid == n - 1) break;                  //@ join
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'remember-the-nearest',
      name: 'Remember how near each waiting house is',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each time a house is connected, two walks through the waiting ones follow: one to find the nearest, one to bring the numbers up to date.',
      idea: [
        'This is the method of Prim for a map without a list of links. For each waiting house keep one number: how many blocks it is away from the nearest connected house.',
        'Take the house with the smallest number and connect it. Only this one house is new in the network. So for each house that is still waiting you just check whether it is nearer to the new one than to all those before.',
      ],
      right: 'The number of a waiting house is the smallest distance to all connected ones, because each of these was compared once, at the moment it was connected. So the smallest number belongs to the shortest cable that leads out of the network, the same one that all pairs would show.',
      use: 'The best choice when every point can be joined with every other one. It never needs more than one list, and with straight lines instead of streets it works in the same way.',
      views: { map: { type: 'plane', label: 'blue: the nearest connected house' }, gaps: { type: 'grid', label: 'blocks to the nearest connected house' } },
      *steps({ houses }) {
        const n = houses.length, nodes = nodesOf(n), gap = Array(n).fill(Infinity), from = Array(n).fill(null), inside = [], laid = []
        let total = 0
        gap[0] = 0
        const draw = (at, say, now, fresh = []) => {
          const wait = nodes.filter((k) => !inside.includes(k) && from[k] !== null)
          return { at, say, vars: { total, waiting: n - inside.length }, map: { points: houses, lines: [...laid.map(([a, b]) => [a, b, 'good']), ...wait.map((k) => [from[k], k, 'pair'])], tone: { good: inside, pair: fresh, now: now === undefined ? [] : [now] } }, gaps: { rows: [gap], top: houses.map(head), left: [''], tone: { good: inside.map((k) => [0, k]), pair: fresh.map((k) => [0, k]), now: now === undefined ? [] : [[0, now]] } } }
        }
        yield draw('begin', `Begin with the first house, ${spot(houses[0])}. It gets the number 0, for the others nothing is known yet.`)
        while (inside.length < n) {
          const next = nodes.filter((k) => !inside.includes(k)).reduce((a, b) => (gap[b] < gap[a] ? b : a))
          inside.push(next)
          total += gap[next]
          if (from[next] !== null) laid.push([from[next], next])
          const fresh = [], told = []
          for (const k of nodes) if (!inside.includes(k)) {
            const far = blocks(houses[next], houses[k])
            if (far >= gap[k]) continue
            told.push(`${spot(houses[k])} ${far}${gap[k] === Infinity ? '' : ` instead of ${gap[k]}`}`)
            gap[k] = far; from[k] = next; fresh.push(k)
          }
          const first = inside.length === 1, news = inside.length === n ? '' : fresh.length ? first ? ' Write down how far the others are from it.' : ` Nearer now: ${told.slice(0, 3).join(', ')}${told.length > 3 ? ' and more' : ''}.` : ' No other house is nearer to it.'
          yield draw(fresh.length ? ['take', 'update'] : 'take', first ? `${spot(houses[next])} is connected.${news}` : `${spot(houses[next])} has the smallest number, ${gap[next]}. Connect it, the sum is ${total}.${news}`, next, fresh)
        }
        yield draw('end', n === 1 ? 'No house is waiting. The answer is 0.' : `No house is waiting any more. The answer is ${total}.`)
        return total
      },
      code: {
        python: `
def least_cable(houses):
    gap = [float("inf")] * len(houses)           #@ begin
    gap[0] = 0                                   #@ begin
    waiting = set(range(len(houses)))            #@ begin
    total = 0
    while waiting:
        new = min(waiting, key=lambda i: gap[i]) #@ take
        waiting.remove(new)                      #@ take
        total += gap[new]                        #@ take
        x, y = houses[new]
        for i in waiting:                        #@ update
            u, v = houses[i]
            far = abs(x - u) + abs(y - v)        #@ update
            if far < gap[i]:                     #@ update
                gap[i] = far                     #@ update
    return total                                 #@ end
`,
        js: `
function leastCable(houses) {
  const gap = houses.map(() => Infinity);        //@ begin
  gap[0] = 0;                                    //@ begin
  const waiting = new Set(houses.keys());        //@ begin
  let total = 0;
  while (waiting.size > 0) {
    let next = -1;
    for (const i of waiting) {                   //@ take
      if (next < 0 || gap[i] < gap[next]) next = i;   //@ take
    }
    waiting.delete(next);                        //@ take
    total += gap[next];                          //@ take
    const [x, y] = houses[next];
    for (const i of waiting) {                   //@ update
      const far = Math.abs(x - houses[i][0]) + Math.abs(y - houses[i][1]);   //@ update
      if (far < gap[i]) gap[i] = far;            //@ update
    }
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int leastCable(int[][] houses) {
    int n = houses.length, total = 0;
    int[] gap = new int[n];
    Arrays.fill(gap, Integer.MAX_VALUE);         //@ begin
    gap[0] = 0;                                  //@ begin
    boolean[] inside = new boolean[n];           //@ begin
    for (int round = 0; round < n; round++) {
      int next = -1;
      for (int i = 0; i < n; i++) {              //@ take
        if (!inside[i] && (next < 0 || gap[i] < gap[next])) next = i;   //@ take
      }
      inside[next] = true;                       //@ take
      total += gap[next];                        //@ take
      for (int i = 0; i < n; i++) {              //@ update
        int far = Math.abs(houses[next][0] - houses[i][0])   //@ update
                + Math.abs(houses[next][1] - houses[i][1]);
        if (!inside[i] && far < gap[i]) gap[i] = far;        //@ update
      }
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int leastCable(const vector<vector<int>>& houses) {
  int n = houses.size(), total = 0;
  vector<int> gap(n, INT_MAX);                   //@ begin
  gap[0] = 0;                                    //@ begin
  vector<bool> inside(n, false);                 //@ begin
  for (int round = 0; round < n; round++) {
    int next = -1;
    for (int i = 0; i < n; i++) {                //@ take
      if (!inside[i] && (next < 0 || gap[i] < gap[next])) next = i;   //@ take
    }
    inside[next] = true;                         //@ take
    total += gap[next];                          //@ take
    for (int i = 0; i < n; i++) {                //@ update
      int far = abs(houses[next][0] - houses[i][0])    //@ update
              + abs(houses[next][1] - houses[i][1]);
      if (!inside[i] && far < gap[i]) gap[i] = far;    //@ update
    }
  }
  return total;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on from the last house to the nearest new one',
      js: `
function leastCable(houses) {
  const left = houses.slice(1), far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  let at = houses[0], total = 0;
  while (left.length) {
    let k = 0;
    for (let i = 1; i < left.length; i++) if (far(at, left[i]) < far(at, left[k])) k = i;
    total += far(at, left[k]);
    [at] = left.splice(k, 1);
  }
  return total;
}
`,
    },
    {
      name: 'Joins each house to its nearest one and stops',
      js: `
function leastCable(houses) {
  const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), laid = new Map();
  houses.forEach((h, i) => {
    let k = -1;
    houses.forEach((g, j) => { if (i !== j && (k < 0 || far(h, g) < far(h, houses[k]))) k = j; });
    if (k >= 0) laid.set(Math.min(i, k) + '-' + Math.max(i, k), far(h, houses[k]));
  });
  return [...laid.values()].reduce((s, x) => s + x, 0);
}
`,
    },
    {
      name: 'Joins the houses from west to east',
      js: `
function leastCable(houses) {
  const row = [...houses].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let total = 0;
  for (let i = 1; i < row.length; i++) total += Math.abs(row[i][0] - row[i - 1][0]) + Math.abs(row[i][1] - row[i - 1][1]);
  return total;
}
`,
    },
    {
      name: 'Counts only the larger of the two directions',
      js: `
function leastCable(houses) {
  const gap = houses.map(() => Infinity), left = new Set(houses.keys());
  gap[0] = 0;
  let total = 0;
  while (left.size) {
    let k = -1;
    for (const i of left) if (k < 0 || gap[i] < gap[k]) k = i;
    left.delete(k);
    total += gap[k];
    for (const i of left) gap[i] = Math.min(gap[i], Math.max(Math.abs(houses[k][0] - houses[i][0]), Math.abs(houses[k][1] - houses[i][1])));
  }
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Walking from house to house', text: 'Going from the last house to the nearest one that is new gives a single long line. A network may branch, so the next cable can start at any connected house, not only at the last one.', wrong: 'Goes on from the last house to the nearest new one', shows: { houses: [[2, 0], [0, 2], [2, 2], [4, 2], [2, 4]] } },
    { title: 'Joining each house to its nearest one', text: 'That gives good cables but not enough of them. Two houses that are nearest to each other are connected, and nobody leads a cable away from them.', wrong: 'Joins each house to its nearest one and stops', shows: { houses: [[0, 0], [0, 1], [9, 0], [9, 1]] } },
    { title: 'Sorting by one direction', text: 'Neighbours in the order from west to east can lie far apart from south to north. Sorting only works when all houses stand on one street.', wrong: 'Joins the houses from west to east', shows: { houses: [[0, 0], [1, 9], [2, 0], [3, 9]] } },
    { title: 'Measuring the wrong distance', text: 'The cable follows the streets, so both directions are added up. With only the larger one it would have to run across the gardens.', wrong: 'Counts only the larger of the two directions', shows: { houses: [[1, 5], [4, 3]] } },
  ],
  questions: [
    { q: 'Why is there no heap here?', a: 'With a heap you would put in up to half a million cables and pay a logarithm for each. Walking through the list of waiting houses costs n steps per round, and as every house is joined with every other one, there are that many cables to look at anyway.' },
    { q: 'What if a cable could branch at any corner?', a: 'Then extra branching points can save up to a third of the length. Finding the best ones is the Steiner tree problem, and no fast method is known that always gives the best answer.' },
    { q: 'Can it be done in less than n² steps?', a: 'Yes. For street distances only a few neighbours of each house matter, the nearest one in each of eight directions. They can be found by sorting and sweeping over the map, and then O(n log n) is enough.' },
    { q: 'Does the starting house matter?', a: 'No. Every house has to be connected in the end, so any of them can be the first. The cables may be laid in a different order, but the sum is the same.' },
    { q: 'How do I get the cables themselves?', a: 'Keep a second list: for each waiting house, the connected house its number comes from. When a house is connected, this entry tells you where its cable begins.' },
  ],
  related: ['cheapest-network-that-connects-all', 'count-connected-groups'],
}
