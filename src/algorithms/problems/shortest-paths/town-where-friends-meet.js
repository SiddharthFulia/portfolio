const FAR = Infinity
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = '0,1,3,1,2,1,0,3,2,1,4,2,3,4,2,4,5,3,2,5,7'
const map = (n, roads, more = {}) => ({ nodes: upTo(n), edges: roads, ...(String(roads) === FIRST ? { pos: [[0, 0.1], [1.3, 0.35], [2.6, 0.1], [0, 1.4], [1.3, 1.25], [2.6, 1.4]] } : {}), ...more })
const nearOf = (n, roads) => { const near = upTo(n).map(() => []); for (const [a, b, l] of roads) { near[a].push([b, l]); near[b].push([a, l]) } return near }
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
// Minutes from one town to all others, and over which town each is reached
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
const smallest = (sums) => { const least = Math.min(...sums); return least === FAR ? -1 : sums.indexOf(least) }
const added = (xs) => (xs.length > 9 ? 'all ways together' : xs.join(' + '))

export default {
  rank: 458,
  title: 'Town where friends meet',
  known: ['median of a graph', "Dijkstra's algorithm", 'Floyd-Warshall algorithm'],
  also: ['1-median problem', 'best meeting point', 'minimum total distance vertex'],
  level: 'medium',
  tags: ['shortest path', 'graph', 'heap', 'matrix'],
  topics: ['dijkstra-bellman', 'floyd-warshall', 'heaps'],
  about: 'Five friends live in different towns and want to have dinner together. In which town, so that all of them together travel as little as possible?',

  task: [
    'Some friends want to meet for dinner. There are `n` towns, numbered from 0 to `n - 1`, and `roads` that connect them. An entry `[a, b, minutes]` says how long the drive between two towns takes. It is the same in both directions.',
    '`homes` holds the town of each friend. Several of them may live in the same town. Everybody drives alone, by the quickest way, and the dinner may be in any town, also in one where nobody lives.',
    'Return the town for which the driving times of all friends add up to the smallest sum. If several are equally good, return the one with the smallest number. If there is no town that all of them can reach, return -1.',
  ],
  call: {
    name: 'meetingTown',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 200, most: 6 },
      roads: { type: 'int[][]', label: 'Roads (a, b, minutes)', min: 0, max: 1000, least: 0, upTo: 1000, most: 8 },
      homes: { type: 'int[]', label: 'Towns of the friends', min: 0, max: 199, least: 1, upTo: 1000, most: 5 },
    },
    gives: 'int',
    valid({ n, roads, homes }) {
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two towns and its minutes, such as [0, 1, 15].'
        if (road[0] >= n || road[1] >= n) return `There is no town ${Math.max(road[0], road[1])}. With ${n} towns the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from town ${road[0]} to itself.`
        if (road[2] < 1) return 'A drive takes at least 1 minute.'
      }
      const no = homes.find((x) => x >= n)
      if (no !== undefined) return `A friend lives in town ${no}, but the last town is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, roads: [[0, 1, 3], [1, 2, 1], [0, 3, 2], [1, 4, 2], [3, 4, 2], [4, 5, 3], [2, 5, 7]], homes: [2, 0, 4, 5, 2] }, out: 1, why: 'To town 1 they drive 1 + 3 + 2 + 5 + 1 = 12 minutes. Nobody lives there, but every other town needs at least 13.' },
    { in: { n: 4, roads: [[0, 1, 4], [2, 3, 6]], homes: [0, 3] }, out: -1, why: 'No road joins the two halves. There is no town that both can reach.' },
    { in: { n: 3, roads: [[0, 1, 4], [1, 2, 4]], homes: [0, 2] }, out: 0, why: 'Any of the three towns costs 8 minutes in all. Take the one with the smallest number.' },
  ],
  limits: [
    { is: '1 to 200 towns, 0 to 1,000 roads', so: 'A table with the way between every two towns has 40,000 entries.' },
    { is: '1 to 1,000 friends', so: 'There can be far more friends than towns. Then many of them share a home, and with it their way.' },
    { is: '1 to 1,000 minutes for a road', met: ({ roads }) => roads.some((r) => r[2] === 1000) },
  ],
  hints: [
    'Suppose the dinner is in town 0. How do you find the sum for it? And how often would you have to do this?',
    'All roads work both ways. So how long is the way from a friend to a town, compared with the way back?',
    'One search from the home of a friend tells how long this friend needs to every town. What do you do with these numbers?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'towns and minutes, violet: friends live here' } },
    *steps({ n, roads, homes }) {
      const near = nearOf(n, roads), homeSet = [...new Set(homes)]
      const draw = (say, goal, look = 'pair', vars = {}) => {
        const { from } = search(near, goal ?? 0), ways = goal === undefined ? [] : homeSet.flatMap((h) => pairs(back(from, h)))
        return { say, vars, map: map(n, roads, { tone: { kept: homeSet.filter((h) => h !== goal), ...(goal === undefined ? {} : { [look]: [goal] }) }, paths: { [look]: ways } }) }
      }
      yield draw('Five friends: two live in town 2, one each in 0, 4 and 5. Where should they have dinner?')
      yield draw('In town 2, where two of them live already? The others drive 4, 3 and 6 minutes. The sum is 13.', 2, 'pair', { sum: 13 })
      yield draw('In town 4 nobody drives longer than 4 minutes. But all together it is 3 + 4 + 0 + 3 + 3 = 13 as well.', 4, 'pair', { sum: 13 })
      yield draw('Town 1: 1 + 3 + 2 + 5 + 1 = 12. One friend drives 5 minutes, but only the sum counts.', 1, 'good', { sum: 12 })
      yield draw('No town has a smaller sum, so the answer is 1, although none of them lives there.', 1, 'good', { sum: 12 })
    },
  },
  cases: [
    { name: 'A friend alone stays at home', in: { n: 3, roads: [[0, 1, 2], [1, 2, 2]], homes: [2] } },
    { name: 'Two roads between the same towns', in: { n: 3, roads: [[0, 1, 2], [0, 1, 20], [1, 2, 5], [0, 2, 6]], homes: [0, 1, 2] } },
    { name: 'One friend is cut off', in: { n: 5, roads: [[0, 1, 1], [1, 2, 1], [0, 2, 1]], homes: [0, 1, 4] } },
    { name: 'Two groups with roads of their own', in: { n: 6, roads: [[0, 1, 9], [2, 3, 1], [3, 4, 1], [4, 5, 1]], homes: [0, 2, 5, 5] } },
    { name: 'Towns that nobody reaches', in: { n: 5, roads: [[1, 3, 4], [3, 4, 4]], homes: [1, 4, 4] } },
    { name: 'A star', in: { n: 5, roads: [[0, 4, 3], [1, 4, 3], [2, 4, 3], [3, 4, 3]], homes: [0, 1, 2, 3] } },
    { name: 'Two crossings', in: { n: 6, roads: [[0, 1, 2], [1, 2, 2], [1, 3, 1], [3, 4, 2], [3, 5, 2]], homes: [0, 2, 4, 5] } },
    { name: 'The direct road is not the quickest', in: { n: 4, roads: [[0, 1, 1000], [0, 2, 2], [2, 3, 2], [3, 1, 2]], homes: [0, 1, 1] } },
    { name: 'Many friends at one end', in: { n: 5, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1]], homes: [0, 2, 3, 4, 4] } },
    { name: 'Several good towns, but not the first', in: { n: 5, roads: [[0, 1, 5], [1, 2, 1], [2, 3, 1], [3, 4, 1]], homes: [1, 4] } },
    { name: 'One town and no road', in: { n: 1, roads: [], homes: [0] } },
  ],
  large: [20, 200],
  random(r, n = r.int(2, 6)) {
    const big = n > 8, roads = []
    if (big) { for (let i = 1; i < n; i++) roads.push([i, r.int(Math.max(0, i - 9), i - 1), r.int(1, 200)]); while (roads.length < 5 * n) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b) roads.push([a, b, r.int(20, 1000)]) } } else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (roads.length < 8 && r.chance(0.6)) roads.push([a, b, r.int(1, 9)])
    return { n, roads: r.shuffle(roads), homes: r.list(big ? 5 * n : r.int(1, 5), () => r.int(0, n - 1)) }
  },
  worst: (n) => ({ n, roads: Array.from({ length: 5 * n }, (_, i) => [i % n, (i + 1 + Math.floor(i / n)) % n, 1 + Math.floor(i / n) * 9]).filter((r) => r[0] !== r[1]), homes: Array.from({ length: 5 * n }, (_, i) => (i * i + (i >> 1)) % n) }),

  approaches: [
    {
      id: 'every-town-and-friend',
      name: 'Measure every friend for every town',
      time: 'O(k · n · (n + m) log n)', space: 'O(n + m)',
      cost: 'k is the number of friends. One search for each friend and each town: with 1,000 friends and 200 towns that is 200,000 of them.',
      idea: [
        'Try each town as the place for the dinner. For every friend, look for the quickest way from home to there, and add up the minutes.',
        'Remember the town with the smallest sum. Go through the towns from 0 upwards and change your choice only for a smaller sum, not for an equal one. So the smallest number wins by itself.',
      ],
      right: 'Every town is tried, and its sum is made of the quickest ways, so it is the true cost of a dinner there. The smallest of all sums is among them.',
      use: 'As a first version, and to check a faster one. It does the same searches again and again: a search from a home finds the ways to all towns, but only one of them is used.',
      growth: false,
      views: { map: { type: 'graph', label: 'orange: the town tried, violet: homes' } },
      *steps({ n, roads, homes }) {
        const near = nearOf(n, roads), homeSet = [...new Set(homes)]
        let best = -1, least = FAR
        const draw = (at, say, vars, goal, look) => { const from = goal < 0 ? null : search(near, goal), ways = from ? homeSet.filter((h) => from.far[h] < FAR).flatMap((h) => pairs(back(from.from, h))) : []; return { at, say, vars, map: map(n, roads, { tone: { kept: homeSet.filter((h) => h !== goal), [look]: goal < 0 ? [] : [goal] }, paths: { [look]: ways } }) } }
        for (let town = 0; town < n; town++) {
          const { far } = search(near, town), ways = homes.map((h) => far[h]), total = ways.reduce((a, b) => a + b, 0)
          if (total === FAR) { yield draw('add', `Dinner in ${town}? From ${homes.find((h) => far[h] === FAR)} there is no way to this town, so it is out.`, { town, ...(least < FAR ? { least } : {}) }, town, 'now'); continue }
          const better = total < least
          if (better) { least = total; best = town }
          yield draw(better ? ['add', 'better'] : 'add', `Dinner in ${town}? The friends drive ${added(ways)}${ways.length > 1 ? ` = ${total}` : ''} minutes. ${better ? 'That is the best so far.' : total === least ? `Town ${best} has the same sum and the smaller number.` : `Town ${best} is better, with ${least}.`}`, { town, total, least }, town, 'now')
        }
        yield draw('end', best < 0 ? 'No town can be reached by all. The answer is -1.' : `All towns are tried. The smallest sum is ${least}, in town ${best}.`, best < 0 ? {} : { least }, best, 'good')
        return best
      },
      code: {
        python: `
import heapq

def meeting_town(n, roads, homes):
    near = [[] for _ in range(n)]
    for a, b, minutes in roads:
        near[a].append((b, minutes))
        near[b].append((a, minutes))

    def way(start, goal):
        found = [float("inf")] * n
        found[start] = 0
        waiting = [(0, start)]
        while waiting:
            d, town = heapq.heappop(waiting)
            if town == goal:
                return d
            if d > found[town]:
                continue
            for other, minutes in near[town]:
                if d + minutes < found[other]:
                    found[other] = d + minutes
                    heapq.heappush(waiting, (d + minutes, other))
        return float("inf")

    best, least = -1, float("inf")
    for town in range(n):
        total = sum(way(home, town) for home in homes)   #@ add
        if total < least:
            best, least = town, total             #@ better
    return best                                   #@ end
`,
        js: `
function meetingTown(n, roads, homes) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of roads) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }

  let best = -1, least = Infinity;
  for (let town = 0; town < n; town++) {
    let total = 0;
    for (const home of homes) total += way(near, home, town);   //@ add
    if (total < least) {
      best = town;                                //@ better
      least = total;                              //@ better
    }
  }
  return best;                                    //@ end
}

function way(near, start, goal) {
  const found = Array(near.length).fill(Infinity);
  found[start] = 0;
  const waiting = [[0, start]];
  while (waiting.length > 0) {
    const [d, town] = takeSmallest(waiting);
    if (town === goal) return d;
    if (d > found[town]) continue;
    for (const [other, minutes] of near[town]) {
      if (d + minutes >= found[other]) continue;
      found[other] = d + minutes;
      add(waiting, [d + minutes, other]);
    }
  }
  return Infinity;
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
  static final int FAR = 1_000_000;

  static int way(List<List<int[]>> near, int start, int goal) {
    int[] found = new int[near.size()];
    Arrays.fill(found, FAR);
    found[start] = 0;
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, start});
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();
      if (next[1] == goal) return next[0];
      if (next[0] > found[next[1]]) continue;
      for (int[] road : near.get(next[1])) {
        int d = next[0] + road[1];
        if (d >= found[road[0]]) continue;
        found[road[0]] = d;
        waiting.add(new int[] {d, road[0]});
      }
    }
    return FAR;
  }

  static int meetingTown(int n, int[][] roads, int[] homes) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    int best = -1;
    long least = Long.MAX_VALUE;
    for (int town = 0; town < n; town++) {
      long total = 0;
      boolean all = true;
      for (int home : homes) {
        int d = way(near, home, town);            //@ add
        if (d == FAR) all = false;
        total += d;                               //@ add
      }
      if (all && total < least) {
        best = town;                              //@ better
        least = total;                            //@ better
      }
    }
    return best;                                  //@ end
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

const int FAR_AWAY = 1000000;

int way(const vector<vector<pair<int, int>>>& near, int start, int goal) {
  vector<int> found(near.size(), FAR_AWAY);
  found[start] = 0;
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  waiting.push({0, start});
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();
    waiting.pop();
    if (town == goal) return d;
    if (d > found[town]) continue;
    for (auto [other, minutes] : near[town]) {
      if (d + minutes >= found[other]) continue;
      found[other] = d + minutes;
      waiting.push({d + minutes, other});
    }
  }
  return FAR_AWAY;
}

int meetingTown(int n, const vector<vector<int>>& roads, const vector<int>& homes) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  int best = -1;
  long long least = LLONG_MAX;
  for (int town = 0; town < n; town++) {
    long long total = 0;
    bool all = true;
    for (int home : homes) {
      int d = way(near, home, town);              //@ add
      if (d == FAR_AWAY) all = false;
      total += d;                                 //@ add
    }
    if (all && total < least) {
      best = town;                                //@ better
      least = total;                              //@ better
    }
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'table-of-all-ways',
      name: 'A table of all ways, then add up columns',
      time: 'O(n³ + k · n)', space: 'O(n²)',
      cost: 'Filling the table takes n³ steps, 8 million for 200 towns. After that each friend is one addition per town.',
      idea: [
        'All questions are of the same kind: how long is the way from one town to another? So answer all of them at once, in a table with a row and a column for every town.',
        'Start with the roads. Then allow one town after the other as a place to drive through, and see for every two towns whether the way over it is quicker.',
        'Now each town has its column. Add up the entries in the rows of the homes, once for every friend who lives there.',
      ],
      right: 'When every town has been allowed, the table holds the quickest ways of all. The column of a town then says how long each friend drives to it, and the sum over the homes is the cost of a dinner there.',
      use: 'When the towns are few and questions come often, for example every week with other friends.',
      growth: false,
      views: { table: { type: 'grid', label: 'quickest way from row to column' } },
      *steps({ n, roads, homes }) {
        const table = upTo(n).map((i) => upTo(n).map((j) => (i === j ? 0 : FAR))), sums = Array(n).fill(''), homeSet = [...new Set(homes)]
        for (const [a, b, l] of roads) table[a][b] = table[b][a] = Math.min(table[a][b], l)
        const draw = (at, say, vars = {}, tone = {}, sum = false) => ({ at, say, vars, table: { rows: [...table.map((row) => row.map((x) => (x === FAR ? '' : x))), ...(sum ? [sums.map((x) => (x === FAR ? '-' : x))] : [])], top: upTo(n), left: sum ? [...upTo(n), 'sum'] : upTo(n), tone } })
        yield draw('begin', 'Write the roads into the table, each of them twice. An empty cell means: no way known yet.')
        for (let via = 0; via < n; via++) {
          const fresh = []
          for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (table[a][via] + table[via][b] < table[a][b]) { table[a][b] = table[a][via] + table[via][b]; fresh.push([a, b]) }
          const one = fresh.find(([a, b]) => a < b)
          yield draw(fresh.length ? ['via', 'quicker'] : 'via', fresh.length ? `Driving through town ${via} is allowed now. That helps ${fresh.length} times, such as ${one[0]} to ${one[1]}: ${table[one[0]][via]} + ${table[via][one[1]]} = ${table[one[0]][one[1]]}.` : `Driving through town ${via} is allowed now. No way gets quicker.`, { via }, { now: fresh, pair: upTo(n).flatMap((i) => (i === via ? [] : [[via, i], [i, via]])) })
        }
        let best = -1
        for (let town = 0; town < n; town++) {
          sums[town] = homes.reduce((s, h) => s + table[h][town], 0)
          if (sums[town] < (best < 0 ? FAR : sums[best])) best = town
          yield draw('add', sums[town] === FAR ? `Column ${town}: not every friend gets there, so there is no sum.` : `Column ${town}, the rows ${list(homeSet)}${homes.length > homeSet.length ? ', one entry for each friend' : ''}: ${added(homes.map((h) => table[h][town]))}${homes.length > 1 ? ` = ${sums[town]}` : ''}.`, { town }, { kept: homeSet.map((h) => [h, town]), now: [[n, town]] }, true)
        }
        yield draw('end', best < 0 ? 'No column has a sum. The answer is -1.' : `The smallest sum is ${sums[best]}. It stands in column ${best}, so they meet in town ${best}.`, {}, best < 0 ? {} : { good: [[n, best]] }, true)
        return best
      },
      code: {
        python: `
def meeting_town(n, roads, homes):
    far = float("inf")
    table = [[far] * n for _ in range(n)]         #@ begin
    for i in range(n):
        table[i][i] = 0
    for a, b, minutes in roads:
        table[a][b] = min(table[a][b], minutes)   #@ begin
        table[b][a] = table[a][b]                 #@ begin

    for via in range(n):                          #@ via
        for a in range(n):
            first = table[a][via]
            if first == far:
                continue
            for b in range(n):
                if first + table[via][b] < table[a][b]:
                    table[a][b] = first + table[via][b]   #@ quicker

    best, least = -1, far
    for town in range(n):
        total = sum(table[home][town] for home in homes)   #@ add
        if total < least:                         #@ add
            best, least = town, total             #@ add
    return best                                   #@ end
`,
        js: `
function meetingTown(n, roads, homes) {
  const table = Array.from({ length: n }, () => Array(n).fill(Infinity));   //@ begin
  for (let i = 0; i < n; i++) table[i][i] = 0;
  for (const [a, b, minutes] of roads) {
    table[a][b] = table[b][a] = Math.min(table[a][b], minutes);   //@ begin
  }

  for (let via = 0; via < n; via++) {             //@ via
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const over = table[a][via] + table[via][b];
        if (over < table[a][b]) table[a][b] = over;   //@ via quicker
      }
    }
  }

  let best = -1, least = Infinity;
  for (let town = 0; town < n; town++) {
    let total = 0;
    for (const home of homes) total += table[home][town];   //@ add
    if (total < least) [best, least] = [town, total];   //@ add
  }
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int meetingTown(int n, int[][] roads, int[] homes) {
    final int FAR = 1_000_000;
    int[][] table = new int[n][n];                //@ begin
    for (int i = 0; i < n; i++) {
      Arrays.fill(table[i], FAR);
      table[i][i] = 0;
    }
    for (int[] road : roads) {
      int a = road[0], b = road[1];
      table[a][b] = Math.min(table[a][b], road[2]);   //@ begin
      table[b][a] = table[a][b];                  //@ begin
    }

    for (int via = 0; via < n; via++) {           //@ via
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          table[a][b] = Math.min(table[a][b], table[a][via] + table[via][b]);   //@ via quicker
        }
      }
    }

    int best = -1, least = Integer.MAX_VALUE;
    for (int town = 0; town < n; town++) {
      int total = 0;
      boolean all = true;
      for (int home : homes) {
        total += table[home][town];               //@ add
        if (table[home][town] >= FAR) all = false;
      }
      if (all && total < least) {                 //@ add
        best = town;                              //@ add
        least = total;                            //@ add
      }
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int meetingTown(int n, const vector<vector<int>>& roads, const vector<int>& homes) {
  const int FAR_AWAY = 1000000;
  vector<vector<int>> table(n, vector<int>(n, FAR_AWAY));   //@ begin
  for (int i = 0; i < n; i++) table[i][i] = 0;
  for (const auto& road : roads) {
    int a = road[0], b = road[1];
    table[a][b] = table[b][a] = min(table[a][b], road[2]);   //@ begin
  }

  for (int via = 0; via < n; via++) {             //@ via
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        table[a][b] = min(table[a][b], table[a][via] + table[via][b]);   //@ via quicker
      }
    }
  }

  int best = -1, least = INT_MAX;
  for (int town = 0; town < n; town++) {
    int total = 0;
    bool all = true;
    for (int home : homes) {
      total += table[home][town];                 //@ add
      if (table[home][town] >= FAR_AWAY) all = false;
    }
    if (all && total < least) {                   //@ add
      best = town;                                //@ add
      least = total;                              //@ add
    }
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'one-search-per-home',
      name: 'One search from each town with friends',
      time: 'O(h · (n + m) log n)', space: 'O(n + m)',
      cost: 'h is the number of different homes, at most the number of friends and at most n. Nothing is searched twice.',
      idea: [
        'A search from the home of a friend finds the quickest way to every town in one go: take the nearest town that is not done yet, see which neighbours are reached quicker through it, and go on with the next nearest. So do not ask for each town how all friends get there. Ask for each friend how long it takes to all towns.',
        'Give every town a sum that starts at 0. After the search from a home, every town adds its number. If several friends live there, it adds it that many times, but one search is enough for all of them.',
        'A town that one of the searches does not reach gets an infinite sum and is out.',
      ],
      right: 'After all searches the sum of a town contains, for each friend, the length of the quickest way from home to this town. These are the same numbers as in the other approaches, only added in another order: friend by friend and not town by town.',
      use: 'When the friends live in a few towns of a large map. With roads in one direction only it works as well, because the searches run the way the friends drive.',
      growth: false,
      views: { map: { type: 'graph', label: 'minutes from the orange home' }, table: { type: 'grid', label: 'a row for each home, below: the sums' } },
      *steps({ n, roads, homes }) {
        const near = nearOf(n, roads), count = new Map(), rows = [], sums = Array(n).fill(0)
        for (const h of homes) count.set(h, (count.get(h) ?? 0) + 1)
        const homeSet = [...count.keys()], names = homeSet.map((h) => (count.get(h) > 1 ? `${h} (${count.get(h)}x)` : String(h)))
        const draw = (at, say, tone = {}, spots = {}, notes = {}, vars = {}) => ({ at, say, vars, map: map(n, roads, { tone: spots, notes }), table: { rows: [...homeSet.map((_, i) => rows[i] ?? Array(n).fill('')), sums.map((x) => (x === FAR ? '-' : x))], top: upTo(n), left: [...names, 'sum'], tone } })
        yield draw('begin', `The ${homes.length === 1 ? 'friend lives' : `${homes.length} friends live`} in ${homeSet.length === 1 ? 'one town' : `${homeSet.length} different towns`}. So ${homeSet.length === 1 ? 'one search is' : `${homeSet.length} searches are`} enough. All sums start at 0.`, {}, { kept: homeSet })
        for (const [i, h] of homeSet.entries()) {
          const { far } = search(near, h), times = count.get(h), shown = far.map((x) => (x === FAR ? '-' : x))
          rows[i] = shown
          yield draw('search', `Search from ${h}. The numbers beside the towns say how long ${times > 1 ? `each of the ${times} friends` : 'this friend'} needs to get there.`, { pair: upTo(n).map((t) => [i, t]) }, { now: [h], kept: homeSet.filter((x) => x !== h) }, shown, { home: h })
          for (let t = 0; t < n; t++) sums[t] += far[t] * times
          yield draw('add', times > 1 ? `${times} friends live in ${h}, so every town adds its number ${times === 2 ? 'twice' : `${times} times`}.` : `Every town adds its number to its sum. Town ${h} itself adds 0.`, { pair: upTo(n).map((t) => [i, t]), now: upTo(n).map((t) => [homeSet.length, t]) }, { now: [h], kept: homeSet.filter((x) => x !== h) }, shown, { home: h })
        }
        const best = smallest(sums)
        yield draw('end', best < 0 ? 'Every town was missed by at least one search. The answer is -1.' : `Now read the last row once. The smallest sum is ${sums[best]}, so they meet in town ${best}.`, best < 0 ? {} : { good: [[homeSet.length, best]] }, { kept: homeSet.filter((x) => x !== best), good: best < 0 ? [] : [best] })
        return best
      },
      code: {
        python: `
import heapq
from collections import Counter

def meeting_town(n, roads, homes):
    near = [[] for _ in range(n)]
    for a, b, minutes in roads:
        near[a].append((b, minutes))
        near[b].append((a, minutes))

    sums = [0] * n                                #@ begin
    for home, friends in Counter(homes).items():
        found = [float("inf")] * n
        found[home] = 0
        waiting = [(0, home)]                     #@ search
        while waiting:
            d, town = heapq.heappop(waiting)
            if d > found[town]:
                continue
            for other, minutes in near[town]:
                if d + minutes < found[other]:
                    found[other] = d + minutes    #@ search
                    heapq.heappush(waiting, (d + minutes, other))
        for town in range(n):
            sums[town] += found[town] * friends   #@ add

    least = min(sums)                             #@ end
    return sums.index(least) if least < float("inf") else -1   #@ end
`,
        js: `
function meetingTown(n, roads, homes) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of roads) {
    near[a].push([b, minutes]);
    near[b].push([a, minutes]);
  }
  const friends = Array(n).fill(0);
  for (const home of homes) friends[home]++;

  const sums = Array(n).fill(0);                  //@ begin
  for (let home = 0; home < n; home++) {
    if (friends[home] === 0) continue;
    const found = search(near, home);             //@ search
    for (let town = 0; town < n; town++) sums[town] += found[town] * friends[home];   //@ add
  }

  const least = Math.min(...sums);                //@ end
  return least < Infinity ? sums.indexOf(least) : -1;   //@ end
}

function search(near, start) {
  const found = Array(near.length).fill(Infinity);
  found[start] = 0;
  const waiting = [[0, start]];
  while (waiting.length > 0) {
    const [d, town] = takeSmallest(waiting);
    if (d > found[town]) continue;
    for (const [other, minutes] of near[town]) {
      if (d + minutes >= found[other]) continue;
      found[other] = d + minutes;                 //@ search
      add(waiting, [d + minutes, other]);
    }
  }
  return found;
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
  static final int FAR = 1_000_000;

  static int[] search(List<List<int[]>> near, int start) {
    int[] found = new int[near.size()];
    Arrays.fill(found, FAR);
    found[start] = 0;
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, start});
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();
      if (next[0] > found[next[1]]) continue;
      for (int[] road : near.get(next[1])) {
        int d = next[0] + road[1];
        if (d >= found[road[0]]) continue;
        found[road[0]] = d;                       //@ search
        waiting.add(new int[] {d, road[0]});
      }
    }
    return found;
  }

  static int meetingTown(int n, int[][] roads, int[] homes) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }
    int[] friends = new int[n];
    for (int home : homes) friends[home]++;

    int[] sums = new int[n];                      //@ begin
    boolean[] out = new boolean[n];
    for (int home = 0; home < n; home++) {
      if (friends[home] == 0) continue;
      int[] found = search(near, home);           //@ search
      for (int town = 0; town < n; town++) {
        if (found[town] == FAR) out[town] = true;
        sums[town] += found[town] * friends[home];   //@ add
      }
    }

    int best = -1;
    for (int town = 0; town < n; town++) {
      if (out[town]) continue;
      if (best < 0 || sums[town] < sums[best]) best = town;   //@ end
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

const int FAR_AWAY = 1000000;

vector<int> minutesFrom(const vector<vector<pair<int, int>>>& near, int start) {
  vector<int> found(near.size(), FAR_AWAY);
  found[start] = 0;
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  waiting.push({0, start});
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();
    waiting.pop();
    if (d > found[town]) continue;
    for (auto [other, minutes] : near[town]) {
      if (d + minutes >= found[other]) continue;
      found[other] = d + minutes;                 //@ search
      waiting.push({d + minutes, other});
    }
  }
  return found;
}

int meetingTown(int n, const vector<vector<int>>& roads, const vector<int>& homes) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }
  vector<int> friends(n, 0);
  for (int home : homes) friends[home]++;

  vector<int> sums(n, 0);                         //@ begin
  vector<bool> out(n, false);
  for (int home = 0; home < n; home++) {
    if (friends[home] == 0) continue;
    vector<int> found = minutesFrom(near, home);  //@ search
    for (int town = 0; town < n; town++) {
      if (found[town] == FAR_AWAY) out[town] = true;
      sums[town] += found[town] * friends[home];  //@ add
    }
  }

  int best = -1;
  for (int town = 0; town < n; town++) {
    if (out[town]) continue;
    if (best < 0 || sums[town] < sums[best]) best = town;   //@ end
  }
  return best;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Makes the longest drive as short as possible',
      js: `
function meetingTown(n, roads, homes) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of roads) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  const all = t.map((row) => Math.max(...homes.map((h) => row[h]))), least = Math.min(...all);
  return least < Infinity ? all.indexOf(least) : -1;
}
`,
    },
    {
      name: 'Looks only at towns where a friend lives',
      js: `
function meetingTown(n, roads, homes) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of roads) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  const all = t.map((row, i) => (homes.includes(i) ? homes.reduce((s, h) => s + row[h], 0) : Infinity)), least = Math.min(...all);
  return least < Infinity ? all.indexOf(least) : -1;
}
`,
    },
    {
      name: 'Counts friends from the same town only once',
      js: `
function meetingTown(n, roads, homes) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of roads) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  const all = t.map((row) => [...new Set(homes)].reduce((s, h) => s + row[h], 0)), least = Math.min(...all);
  return least < Infinity ? all.indexOf(least) : -1;
}
`,
    },
    {
      name: 'Leaves out friends who cannot get there',
      js: `
function meetingTown(n, roads, homes) {
  const t = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)));
  for (const [a, b, l] of roads) t[a][b] = t[b][a] = Math.min(t[a][b], l);
  for (let v = 0; v < n; v++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) t[a][b] = Math.min(t[a][b], t[a][v] + t[v][b]);
  const all = t.map((row) => homes.reduce((s, h) => s + (row[h] < Infinity ? row[h] : 0), 0)), least = Math.min(...all);
  return all.indexOf(least);
}
`,
    },
  ],
  mistakes: [
    { title: 'Being fair and not short', text: 'The town with the shortest longest drive is the fairest one, but another question. For the sum it is good to meet where most friends are, even if one of them has to drive far.', wrong: 'Makes the longest drive as short as possible', shows: { n: 3, roads: [[0, 1, 2], [1, 2, 2]], homes: [0, 0, 0, 2] } },
    { title: 'Leaving out towns without friends', text: 'A crossing in the middle can be better than any home. In a star with a friend at each end, the centre wins, although nobody lives there.', wrong: 'Looks only at towns where a friend lives', shows: { n: 4, roads: [[0, 3, 2], [1, 3, 2], [2, 3, 2]], homes: [0, 1, 2] } },
    { title: 'Counting towns and not friends', text: 'If two friends come from the same town, two cars are on the road. Their way counts twice, although one search is enough for both.', wrong: 'Counts friends from the same town only once', shows: { n: 2, roads: [[0, 1, 5]], homes: [0, 1, 1] } },
    { title: 'Treating "no way" as 0', text: 'A town that a friend cannot reach must not get a small sum for it. Let the distance stay infinite, or mark the town as out. Otherwise a lonely town seems to be the cheapest one.', wrong: 'Leaves out friends who cannot get there', shows: { n: 3, roads: [[1, 2, 4]], homes: [1, 2] } },
  ],
  questions: [
    { q: 'Do they always meet at home if half of them live there?', a: 'Yes, that town is always among the best ones. Moving away from it by one minute costs half of the friends one minute more each, and the others can save at most one minute each. So the sum cannot get smaller.' },
    { q: 'What if roads go in one direction only?', a: 'Then the search from the homes still gives the way there. For the way back you need a second search from each home on the map with all roads turned round. Add both numbers.' },
    { q: 'What if they all meet in one car?', a: 'Then ways are shared, and the question becomes a different one: a cheapest network that joins certain towns, called a Steiner tree. It is much harder for many friends.' },
    { q: 'When is the table faster than the searches?', a: 'When the map has nearly every possible road and the friends live in many different towns. Then each search with a heap costs about n² steps and more, and the three short loops of the table have less to do for each entry.' },
  ],
  related: ['widest-spread-and-best-centre', 'route-with-a-stop-in-between', 'nearest-of-many-starts'],
}
