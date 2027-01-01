const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const ends = ([a, b]) => [a, b]
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const heapBy = (less) => {
  const cells = [], swap = (i, j) => { [cells[i], cells[j]] = [cells[j], cells[i]] }
  return {
    cells,
    put(x) { let i = cells.push(x) - 1; while (i && less(cells[i], cells[(i - 1) >> 1])) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } },
    take() {
      const top = cells[0], last = cells.pop()
      if (!cells.length) return top
      cells[0] = last
      for (let i = 0; ;) {
        let k = 2 * i + 1
        if (k + 1 < cells.length && less(cells[k + 1], cells[k])) k++
        if (k >= cells.length || !less(cells[k], cells[i])) return top
        swap(i, k)
        i = k
      }
    },
  }
}

export default {
  rank: 84,
  title: 'Towns within a distance',
  known: ["Dijkstra's algorithm", 'range search in a graph'],
  also: ['nodes within distance k', 'reachable towns', 'isochrone'],
  level: 'easy',
  tags: ['shortest path', 'graph', 'heap'],
  topics: ['dijkstra-bellman', 'graphs', 'heaps'],
  about: 'The battery of an e-bike lasts for a certain number of kilometres. Which towns can you get to before it is empty?',

  task: [
    'There are `n` towns, numbered from 0 to `n - 1`, and a list of `roads`. The road `[a, b, km]` joins the towns `a` and `b`, is `km` kilometres long and can be ridden in both directions.',
    'You set out from the town `start` with a full battery that lasts for `reach` kilometres, and you cannot charge it on the way. Return the numbers of all towns you can get to, smallest number first. A town that is exactly `reach` kilometres away counts, and so does the start itself.',
  ],
  call: {
    name: 'townsInReach',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 5000, most: 8 },
      roads: { type: 'int[][]', label: 'Roads (town, town, km)', min: 0, max: 4999, least: 0, upTo: 10000, most: 11 },
      start: { type: 'int', label: 'Start', min: 0, max: 4999 },
      reach: { type: 'int', label: 'Kilometres in the battery', min: 0, max: 100000 },
    },
    gives: 'int[]',
    valid({ n, roads, start }) {
      if (roads.some((r) => r.length !== 3)) return 'Each road needs two towns and its kilometres, such as [0, 3, 5].'
      const far = [start, ...roads.flatMap(ends)].find((x) => x >= n)
      if (far !== undefined) return `There is no town ${far}. With ${n} towns the last one is ${n - 1}.`
      if (roads.some(([a, b]) => a === b)) return 'A road joins two different towns.'
      if (roads.some((r) => r[2] < 1 || r[2] > 1000)) return 'Each road has 1 to 1,000 kilometres.'
    },
  },
  examples: [
    { in: { n: 7, roads: [[4, 2, 1], [1, 4, 3], [3, 1, 8], [0, 1, 3], [5, 6, 5], [3, 0, 4], [3, 5, 6], [5, 4, 7]], start: 3, reach: 10 }, out: [0, 1, 3, 4, 5], why: 'Town 4 is exactly 10 km away, over 0 and 1: 4 + 3 + 3. Towns 2 and 6 are 11 km away, so the battery is empty just before you arrive.' },
    { in: { n: 5, roads: [[0, 1, 2], [1, 2, 2], [4, 3, 1]], start: 1, reach: 50 }, out: [0, 1, 2], why: 'The battery would last much longer, but no road leads to 3 and 4.' },
    { in: { n: 3, roads: [[0, 1, 1], [1, 2, 1]], start: 2, reach: 0 }, out: [2], why: 'With an empty battery you stay where you are.' },
  ],
  limits: [
    { is: '1 to 5,000 towns', so: 'In the worst order of the roads, going over all of them again and again takes 5,000 rounds.' },
    { is: '0 to 10,000 roads', so: 'Together with 5,000 rounds that would be 50 million steps, which is just about bearable. A heap needs a few hundred thousand.' },
    { is: '1 to 1,000 kilometres for each road', met: ({ roads }) => roads.some((r) => r[2] === 1000) },
    { is: 'The battery lasts for 0 to 100,000 kilometres', so: 'It can be large enough for every town that has a way at all.' },
  ],
  hints: [
    'The question is about towns, but it becomes easy once you know the shortest distance from the start to each of them.',
    'Is the first way you find to a town always the shortest? Look at town 1 in the first example.',
    'If you visit the towns from near to far, at which moment do you know that no other town can be in reach?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'towns, and the kilometres of each road' } },
    *steps({ n, roads, start, reach }) {
      const draw = (say, vars = {}, tone = {}, paths = {}) => ({ say, vars: { reach, ...vars }, graph: { nodes: nodesOf(n), edges: roads, tone: { now: [start], ...tone }, paths } })
      yield draw(`You are in town ${start}. The battery of your e-bike lasts for ${reach} km.`)
      yield draw('Straight to 1 it is 8 km. Another 3 km to 4 would be 11, and the battery is empty before that.', { km: 11 }, { bad: [4] }, { bad: [[3, 1], [1, 4]] })
      yield draw('Over 0 it is only 4 + 3 = 7 km to town 1, and then 7 + 3 = 10 km to town 4. You just make it.', { km: 10 }, { good: [0, 1, 4] }, { good: [[3, 0], [0, 1], [1, 4]] })
      yield draw('The next town would be 2, one more kilometre. That is 11, so 2 does not count.', { km: 11 }, { good: [0, 1, 4], bad: [2] }, { good: [[3, 0], [0, 1], [1, 4]], bad: [[4, 2]] })
      yield draw('For 5 the battery is enough as well, for 6 it is not: 6 + 5 = 11.', { km: 11 }, { good: [0, 1, 4, 5], bad: [2, 6] }, { good: [[3, 5]], bad: [[5, 6]] })
      yield draw('The answer lists the towns by number, and the start belongs to it: 0, 1, 3, 4, 5.', {}, { now: [], good: [0, 1, 3, 4, 5], gone: [2, 6] })
    },
  },
  cases: [
    { name: 'One town', in: { n: 1, roads: [], start: 0, reach: 7 } },
    { name: 'All towns lie on the limit', in: { n: 4, roads: [[0, 1, 5], [0, 2, 5], [3, 0, 5]], start: 0, reach: 5 } },
    { name: 'One kilometre too few', in: { n: 4, roads: [[0, 1, 5], [0, 2, 5], [3, 0, 5]], start: 0, reach: 4 } },
    { name: 'Short roads that add up', in: { n: 6, roads: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 5, 3]], start: 0, reach: 9 } },
    { name: 'The long way round is shorter', in: { n: 6, roads: [[5, 0, 20], [5, 4, 2], [4, 3, 2], [3, 2, 2], [2, 1, 2], [1, 0, 2]], start: 5, reach: 10 } },
    { name: 'Two roads between the same towns', in: { n: 3, roads: [[0, 1, 9], [1, 0, 2], [1, 2, 3]], start: 0, reach: 5 } },
    { name: 'Two ways to the same town', in: { n: 5, roads: [[2, 4, 8], [2, 0, 1], [0, 4, 1], [4, 1, 6], [1, 3, 1]], start: 2, reach: 8 } },
    { name: 'A very long tour', in: { n: 3, roads: [[0, 1, 1000], [1, 2, 1000]], start: 0, reach: 100000 } },
  ],
  large: [500, 5000],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { n, roads: r.list(2 * n, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n, r.int(1, 1000)] }), start: r.int(0, n - 1), reach: 1600 }
    const roads = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (roads.length < 10 && r.chance(0.45)) roads.push(r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)])
    return { n, roads: r.shuffle(roads), start: r.int(0, n - 1), reach: r.int(0, 12) }
  },
  worst: (n) => ({ n, roads: Array.from({ length: 2 * n }, (_, i) => (i < n - 1 ? [n - 2 - i, n - 1 - i, 1] : [(i * 17) % n, ((i * 17) % n + 1 + (i % (n - 1))) % n, 1000])), start: 0, reach: 100000 }),

  approaches: [
    {
      id: 'round-after-round',
      name: 'Go over all roads, round after round',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'There are at most n rounds, and each one looks at all m roads. Often it is finished much earlier.',
      idea: [
        'Keep the shortest distance you know for each town: 0 for the start, endless for the others. Look at every road and ask whether one of its ends gets nearer over the other one.',
        'As one better distance can lead to the next, go over the roads again until nothing changes any more. Then pick out all towns whose distance is not larger than the reach.',
      ],
      right: 'A distance is only written down when there is a way of this length, so none is too small. And if some were still too large, take the one nearest to the start. The town before it on the shortest way has the right distance, so the last road would have made an improvement in the final round. That round found none, so all distances are right.',
      use: 'For small maps, or when you want something short without a heap. It works out far more than the battery needs.',
      views: { graph: { type: 'graph', label: 'blue: the road that gave a town its distance' }, far: { type: 'row', label: 'kilometres to each town so far' } },
      *steps({ n, roads, start, reach }) {
        const nodes = nodesOf(n), far = nodes.map((x) => (x === start ? 0 : Infinity)), from = Array(n).fill(null)
        const tree = () => nodes.filter((x) => from[x] !== null).map((x) => [from[x], x])
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars: { reach, ...vars }, graph: { nodes, edges: roads, tone: { kept: [start], ...tone }, paths: { pair: tree(), ...paths } }, far: { cells: far, tone } })
        yield draw('begin', `Town ${start} has the distance 0. The others are not reached yet.`)
        for (let round = 1; ; round++) {
          let changed = false
          for (const [a, b, km] of roads) for (const [p, q] of [[a, b], [b, a]]) {
            if (far[p] + km >= far[q]) continue
            const before = far[q]
            far[q] = far[p] + km
            from[q] = p
            changed = true
            yield draw('nearer', `Round ${round}, road ${a}-${b}: ${q} over ${p} is ${far[p]} + ${km} = ${far[q]} km, ${before === Infinity ? 'the first way there' : `less than ${before}`}.`, { round }, { now: [q] }, { now: [[p, q]] })
          }
          yield draw('round', changed ? `Round ${round} has changed something, so go over all roads once more.` : `Round ${round} changes nothing. The distances are final.`, { round })
          if (!changed) break
        }
        const answer = nodes.filter((x) => far[x] <= reach)
        yield draw('end', `${answer.length === 1 ? `Only town ${answer[0]} is` : `Towns ${list(answer)} are`} at most ${reach} km away.`, {}, { good: answer, gone: nodes.filter((x) => far[x] > reach) })
        return answer
      },
      code: {
        python: `
def towns_in_reach(n, roads, start, reach):
    far = [float("inf")] * n                     #@ begin
    far[start] = 0                               #@ begin
    changed = True
    while changed:                               #@ round
        changed = False
        for a, b, km in roads:
            if far[a] + km < far[b]:             #@ nearer
                far[b] = far[a] + km             #@ nearer
                changed = True
            if far[b] + km < far[a]:             #@ nearer
                far[a] = far[b] + km             #@ nearer
                changed = True
    return [town for town in range(n) if far[town] <= reach]   #@ end
`,
        js: `
function townsInReach(n, roads, start, reach) {
  const far = Array(n).fill(Infinity);           //@ begin
  far[start] = 0;                                //@ begin
  let changed = true;
  while (changed) {                              //@ round
    changed = false;
    for (const [a, b, km] of roads) {
      if (far[a] + km < far[b]) {                //@ nearer
        far[b] = far[a] + km;                    //@ nearer
        changed = true;
      }
      if (far[b] + km < far[a]) {                //@ nearer
        far[a] = far[b] + km;                    //@ nearer
        changed = true;
      }
    }
  }

  const towns = [];
  for (let town = 0; town < n; town++) if (far[town] <= reach) towns.push(town);   //@ end
  return towns;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] townsInReach(int n, int[][] roads, int start, int reach) {
    int[] far = new int[n];
    Arrays.fill(far, Integer.MAX_VALUE / 2);     //@ begin
    far[start] = 0;                              //@ begin
    boolean changed = true;
    while (changed) {                            //@ round
      changed = false;
      for (int[] road : roads) {
        int a = road[0], b = road[1], km = road[2];
        if (far[a] + km < far[b]) {              //@ nearer
          far[b] = far[a] + km;                  //@ nearer
          changed = true;
        }
        if (far[b] + km < far[a]) {              //@ nearer
          far[a] = far[b] + km;                  //@ nearer
          changed = true;
        }
      }
    }

    List<Integer> towns = new ArrayList<>();
    for (int town = 0; town < n; town++) if (far[town] <= reach) towns.add(town);   //@ end
    return towns.stream().mapToInt(town -> town).toArray();   //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<int> townsInReach(int n, const vector<vector<int>>& roads, int start, int reach) {
  vector<int> far(n, INT_MAX / 2);               //@ begin
  far[start] = 0;                                //@ begin
  bool changed = true;
  while (changed) {                              //@ round
    changed = false;
    for (const auto& road : roads) {
      int a = road[0], b = road[1], km = road[2];
      if (far[a] + km < far[b]) {                //@ nearer
        far[b] = far[a] + km;                    //@ nearer
        changed = true;
      }
      if (far[b] + km < far[a]) {                //@ nearer
        far[a] = far[b] + km;                    //@ nearer
        changed = true;
      }
    }
  }

  vector<int> towns;
  for (int town = 0; town < n; town++) if (far[town] <= reach) towns.push_back(town);   //@ end
  return towns;                                  //@ end
}
`,
      },
    },
    {
      id: 'near-to-far',
      name: 'From near to far, until the battery is empty',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Each road puts at most two entries into the heap. All roads are read once to make the lists of neighbours. With a small reach, the search itself never gets to most of the map.',
      idea: [
        'A heap holds the towns you have seen a way to, with the distance of that way. The nearest one comes out first, and its distance is final. Note it down, and put its neighbours into the heap with their distance over this town.',
        'A town can stand in the heap several times, because better ways turn up. Only its first exit counts. As soon as an entry comes out that is farther than the reach, stop: everything else in the heap is at least as far away.',
      ],
      right: 'Distances only grow along a way. So a shorter way to the town that comes out would have to pass a town that is still in the heap, and none of those is nearer. For the same reason nothing behind the first entry beyond the reach can still be within it.',
      use: 'Whenever you ask what lies around a point on a large map: stops within ten minutes, or shops within five kilometres.',
      views: { graph: { type: 'graph', label: 'green: noted down, blue: a better way to it' }, far: { type: 'row', label: 'kilometres to each town so far' }, waiting: { type: 'heap', label: 'heap: kilometres, and the town' } },
      *steps({ n, roads, start, reach }) {
        const near = nodesOf(n).map(() => []), nodes = nodesOf(n), far = Array(n).fill(Infinity), from = Array(n).fill(null), towns = [], heap = heapBy((x, y) => x[0] < y[0])
        for (const [a, b, km] of roads) { near[a].push([b, km]); near[b].push([a, km]) }
        const lines = (xs) => xs.filter((x) => from[x] !== null).map((x) => [from[x], x])
        const draw = (at, say, now, fresh = [], tone = 'now', all = { good: towns, pair: fresh, [tone]: now === undefined ? [] : [now] }) => ({
          at, say, vars: { reach }, far: { cells: far, tone: all },
          graph: { nodes, edges: roads, tone: all, paths: { good: lines(towns), pair: lines(fresh) } },
          waiting: { cells: heap.cells.map(([d, x]) => `${d}: ${x}`), tone: { pair: nodesOf(heap.cells.length).filter((i) => fresh.includes(heap.cells[i][1]) && heap.cells[i][0] === far[heap.cells[i][1]]) } },
        })
        far[start] = 0
        heap.put([0, start])
        yield draw('begin', `Town ${start} goes into the heap with 0 km.`)
        while (heap.cells.length) {
          const [d, town] = heap.take()
          if (d > reach) { yield draw('stop', `The nearest one left is town ${town} with ${d} km, and that is more than ${reach}. All others are at least as far. Stop.`, town, [], 'bad'); break }
          if (towns.includes(town)) { yield draw('old', `Town ${town} comes out again with ${d} km. It was noted with ${far[town]} already, so skip it.`, town, [], 'bad'); continue }
          towns.push(town)
          const fresh = []
          for (const [other, km] of near[town]) {
            if (d + km >= far[other]) continue
            far[other] = d + km
            from[other] = town
            heap.put([d + km, other])
            if (!fresh.includes(other)) fresh.push(other)
          }
          yield draw(fresh.length ? ['take', 'nearer'] : 'take', `Town ${town} is the nearest one, ${d} km. Note it down. ${fresh.length ? `From here: ${fresh.map((x) => `${x} with ${far[x]} km`).join(', ')}.` : 'It brings no other town nearer.'}`, town, fresh)
        }
        const answer = [...towns].sort((x, y) => x - y)
        yield draw('end', `${heap.cells.length ? 'The ways left in the heap are longer than the reach.' : 'Nothing is left to look at.'} The towns noted down, in order of their numbers: ${answer.join(', ')}.`)
        return answer
      },
      code: {
        python: `
import heapq

def towns_in_reach(n, roads, start, reach):
    near = [[] for _ in range(n)]
    for a, b, km in roads:
        near[a].append((b, km))
        near[b].append((a, km))

    far = [float("inf")] * n
    far[start] = 0                               #@ begin
    waiting = [(0, start)]                       #@ begin
    done = [False] * n
    while waiting:
        d, town = heapq.heappop(waiting)         #@ take
        if d > reach:                            #@ stop
            break                                #@ stop
        if done[town]:                           #@ old
            continue                             #@ old
        done[town] = True                        #@ take
        for other, km in near[town]:             #@ take
            if d + km < far[other]:              #@ take
                far[other] = d + km              #@ nearer
                heapq.heappush(waiting, (d + km, other))   #@ nearer
    return [town for town in range(n) if done[town]]   #@ end
`,
        js: `
function townsInReach(n, roads, start, reach) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, km] of roads) {
    near[a].push([b, km]);
    near[b].push([a, km]);
  }

  const far = Array(n).fill(Infinity), done = Array(n).fill(false);
  far[start] = 0;                                //@ begin
  const waiting = [[0, start]];                  //@ begin
  while (waiting.length > 0) {
    const [d, town] = takeSmallest(waiting);     //@ take
    if (d > reach) break;                        //@ stop
    if (done[town]) continue;                    //@ old
    done[town] = true;                           //@ take
    for (const [other, km] of near[town]) {      //@ take
      if (d + km < far[other]) {                 //@ take
        far[other] = d + km;                     //@ nearer
        add(waiting, [d + km, other]);           //@ nearer
      }
    }
  }

  const towns = [];
  for (let town = 0; town < n; town++) if (done[town]) towns.push(town);   //@ end
  return towns;                                  //@ end
}

// A small heap: the entry with the smallest first number is at place 0.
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
  static int[] townsInReach(int n, int[][] roads, int start, int reach) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    int[] far = new int[n];
    Arrays.fill(far, Integer.MAX_VALUE);
    far[start] = 0;                              //@ begin
    boolean[] done = new boolean[n];
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, start});           //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();               //@ take
      int d = next[0], town = next[1];           //@ take
      if (d > reach) break;                      //@ stop
      if (done[town]) continue;                  //@ old
      done[town] = true;                         //@ take
      for (int[] road : near.get(town)) {        //@ take
        int other = road[0], km = road[1];
        if (d + km < far[other]) {               //@ take
          far[other] = d + km;                   //@ nearer
          waiting.add(new int[] {d + km, other});   //@ nearer
        }
      }
    }

    List<Integer> towns = new ArrayList<>();
    for (int town = 0; town < n; town++) if (done[town]) towns.add(town);   //@ end
    return towns.stream().mapToInt(town -> town).toArray();   //@ end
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

vector<int> townsInReach(int n, const vector<vector<int>>& roads, int start, int reach) {
  using Entry = pair<int, int>;
  vector<vector<Entry>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<int> far(n, INT_MAX);
  far[start] = 0;                                //@ begin
  vector<bool> done(n, false);
  priority_queue<Entry, vector<Entry>, greater<Entry>> waiting;
  waiting.push({0, start});                      //@ begin
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();              //@ take
    waiting.pop();                               //@ take
    if (d > reach) break;                        //@ stop
    if (done[town]) continue;                    //@ old
    done[town] = true;                           //@ take
    for (auto [other, km] : near[town]) {        //@ take
      if (d + km < far[other]) {                 //@ take
        far[other] = d + km;                     //@ nearer
        waiting.push({d + km, other});           //@ nearer
      }
    }
  }

  vector<int> towns;
  for (int town = 0; town < n; town++) if (done[town]) towns.push_back(town);   //@ end
  return towns;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the first distance it finds for a town',
      js: `
function townsInReach(n, roads, start, reach) {
  const near = Array.from({ length: n }, () => []), far = Array(n).fill(-1), queue = [start];
  for (const [a, b, km] of roads) { near[a].push([b, km]); near[b].push([a, km]); }
  far[start] = 0;
  for (const town of queue) for (const [other, km] of near[town]) {
    if (far[other] < 0 && far[town] + km <= reach) { far[other] = far[town] + km; queue.push(other); }
  }
  return far.map((_, town) => town).filter((town) => far[town] >= 0);
}
`,
    },
    {
      name: 'Compares each single road with the battery',
      js: `
function townsInReach(n, roads, start, reach) {
  const near = Array.from({ length: n }, () => []), seen = Array(n).fill(false), queue = [start];
  for (const [a, b, km] of roads) if (km <= reach) { near[a].push(b); near[b].push(a); }
  seen[start] = true;
  for (const town of queue) for (const other of near[town]) if (!seen[other]) { seen[other] = true; queue.push(other); }
  return seen.map((_, town) => town).filter((town) => seen[town]);
}
`,
    },
    {
      name: 'Leaves out a town that lies exactly on the limit',
      js: `
function townsInReach(n, roads, start, reach) {
  const far = Array(n).fill(Infinity);
  far[start] = 0;
  for (let round = 1, changed = true; changed; round++) {
    changed = false;
    for (const [a, b, km] of roads) {
      if (far[a] + km < far[b]) { far[b] = far[a] + km; changed = true; }
      if (far[b] + km < far[a]) { far[a] = far[b] + km; changed = true; }
    }
  }
  return far.map((_, town) => town).filter((town) => town === start || far[town] < reach);
}
`,
    },
    {
      name: 'Lists the towns in the order of arrival',
      js: `
function townsInReach(n, roads, start, reach) {
  const far = Array(n).fill(Infinity), towns = [];
  far[start] = 0;
  for (;;) {
    let town = -1;
    for (let i = 0; i < n; i++) if (!towns.includes(i) && far[i] <= reach && (town < 0 || far[i] < far[town])) town = i;
    if (town < 0) return towns;
    towns.push(town);
    for (const [a, b, km] of roads) for (const [p, q] of [[a, b], [b, a]]) if (p === town) far[q] = Math.min(far[q], far[p] + km);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Keeping the first distance', text: 'The first way to a town may be long although it has few roads. Everything behind that town then seems too far away. A distance is final only when the town is the nearest one left.', wrong: 'Keeps the first distance it finds for a town', shows: { n: 4, roads: [[0, 1, 6], [0, 2, 1], [2, 1, 1], [1, 3, 3]], start: 0, reach: 6 } },
    { title: 'Comparing single roads with the battery', text: 'The battery does not become full again in each town. What has to fit is the sum of all roads since the start.', wrong: 'Compares each single road with the battery', shows: { n: 3, roads: [[0, 1, 4], [1, 2, 4]], start: 0, reach: 5 } },
    { title: 'Leaving out the limit itself', text: 'With 5 km in the battery you do arrive in a town that is 5 km away. So the test is "at most", in the code `<=`.', wrong: 'Leaves out a town that lies exactly on the limit', shows: { n: 2, roads: [[0, 1, 5]], start: 0, reach: 5 } },
    { title: 'Returning the towns as they come', text: 'The heap hands them out by distance, but the answer is wanted by number. Sort at the end, or mark the towns and walk through the marks.', wrong: 'Lists the towns in the order of arrival', shows: { n: 3, roads: [[0, 2, 1], [0, 1, 4]], start: 0, reach: 5 } },
  ],
  questions: [
    { q: 'Why not first find all distances and then compare?', a: 'You can, the first approach does it. On a large map with a small reach it is a waste, though. If you go from near to far, you look at nothing but the towns in reach and their neighbours.' },
    { q: 'Can a town be put into the heap only when it is in reach?', a: 'Yes. Then the heap stays smaller and runs empty by itself, so the test for stopping can go. Both ways give the same towns.' },
    { q: 'What if you want to ride back home as well?', a: 'These roads are as long in both directions, so ask for the towns within half of the reach. With one-way roads you would need a second search from the start with all roads turned round.' },
    { q: 'What if some towns have a charging station?', a: 'Then the distance alone is not enough. Note for each town the most that can be left in the battery on arrival. At a station it goes back to the full reach. This can also raise the number of a town you have already left, so go on from a town each time its number rises, not only once.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'count-connected-groups'],
}
