const places = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const blank = (row) => row.map((x) => (x === Infinity ? '' : x))
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const nearOf = (n, roads) => { const near = places(n).map(() => []); for (const [a, b, km] of roads) { near[a].push([b, km]); near[b].push([a, km]) } return near }
// The first sample: two rows of four villages
const spots = (n, roads) => (String(roads) === '0,1,4,1,2,3,2,3,2,4,5,1,5,6,8,6,7,3,0,4,2,1,5,9,2,6,5,3,7,1' ? { pos: [[0, 0], [1, 0.24], [2, 0.24], [3, 0], [0, 1.3], [1, 1.4], [2, 1.4], [3, 1.3]] } : {})
const map = (n, roads, more = {}) => ({ nodes: places(n), edges: roads, ...spots(n, roads), ...more })
// Each bakery has a colour, and the villages that belong to it get the same one
const LOOKS = ['good', 'pair', 'kept']
const colours = (bakeries, owner, which = () => true) => { const tone = { good: [], pair: [], kept: [] }; owner.forEach((o, i) => { if (o !== null && which(i)) tone[LOOKS[bakeries.indexOf(o) % 3]].push(i) }); return tone }
// Kilometres from one village to all others, and from where each was entered
const reach = (n, roads, start) => {
  const near = nearOf(n, roads), far = Array(n).fill(Infinity), from = Array(n).fill(null), left = new Set(places(n))
  far[start] = 0
  while (left.size) {
    let x = -1
    for (const i of left) if (x < 0 || far[i] < far[x]) x = i
    left.delete(x)
    if (far[x] === Infinity) break
    for (const [y, km] of near[x]) if (far[x] + km < far[y]) { far[y] = far[x] + km; from[y] = x }
  }
  return { far, from }
}

export default {
  rank: 310,
  title: 'Distance to the nearest of many starts',
  known: ['multi-source shortest path', "Dijkstra's algorithm"],
  also: ['multi-source Dijkstra', 'distance to the nearest source', 'nearest facility in a network'],
  level: 'medium',
  tags: ['shortest path', 'heap', 'graph', 'greedy'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'Only some villages of a valley have a bakery. How far does each village have to go for fresh bread?',

  task: [
    'A valley has `n` villages, numbered from 0 to `n - 1`. A road `[a, b, km]` joins two villages, is `km` kilometres long and can be used in both directions. The list `bakeries` names the villages with a bakery, each once and at least one.',
    'In every village people go to the bakery that is nearest to them along the roads. Return a list with one number for each village: the kilometres to its nearest bakery. A village with a bakery gets 0. If no bakery can be reached from a village, it gets -1.',
  ],
  call: {
    name: 'wayToBread',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 10000, most: 8 },
      roads: { type: 'int[][]', label: 'Roads (from, to, km)', min: 0, max: 9999, least: 0, upTo: 20000, most: 11 },
      bakeries: { type: 'int[]', label: 'Villages with a bakery', min: 0, max: 9999, least: 1, upTo: 1000, most: 8 },
    },
    gives: 'int[]',
    valid({ n, roads, bakeries }) {
      for (const road of roads) {
        if (road.length !== 3) return 'Each road needs two villages and a length, such as [0, 3, 7].'
        const [a, b, km] = road
        if (a >= n || b >= n) return `There is no village ${Math.max(a, b)}. With ${n} villages the last one is ${n - 1}.`
        if (a === b) return `A road leads from village ${a} to itself.`
        if (km < 1 || km > 1000) return 'Each road is 1 to 1,000 km long.'
      }
      if (bakeries.some((x) => x >= n)) return `Bakeries: there are only the villages 0 to ${n - 1}.`
      if (new Set(bakeries).size < bakeries.length) return 'Each bakery is named only once.'
    },
  },
  examples: [
    { in: { n: 8, roads: [[0, 1, 4], [1, 2, 3], [2, 3, 2], [4, 5, 1], [5, 6, 8], [6, 7, 3], [0, 4, 2], [1, 5, 9], [2, 6, 5], [3, 7, 1]], bakeries: [1, 6] }, out: [4, 0, 3, 4, 6, 7, 0, 3], why: 'Village 5 has a road to each bakery, of 9 and 8 km. But over 4 and 0 it is only 1 + 2 + 4 = 7 km to the one in 1.' },
    { in: { n: 5, roads: [[0, 1, 2], [3, 4, 6]], bakeries: [1] }, out: [2, 0, -1, -1, -1], why: 'No road leads from 2, 3 or 4 to the only bakery.' },
    { in: { n: 3, roads: [[0, 1, 5], [1, 2, 5]], bakeries: [2, 0, 1] }, out: [0, 0, 0], why: 'Every village has its own bakery, so nobody has to go anywhere.' },
  ],
  limits: [
    { is: '1 to 10,000 villages and 0 to 20,000 roads', so: 'One search through the whole valley is quickly done. A thousand of them are not.' },
    { is: '1 to 1,000 bakeries, each named once', so: 'Starting a new search for each of them repeats nearly the same walk up to 1,000 times.' },
    { is: 'Each road is 1 to 1,000 km long', so: 'Lengths are never negative, so a way only gets longer when you go on.', met: ({ roads }) => roads.some((x) => x[2] === 1) || roads.some((x) => x[2] === 1000) },
  ],
  hints: [
    'With a single bakery you know what to do: go from it to all villages, the nearest one first. What changes if there are two?',
    'Imagine that all bakers leave their shops at the same moment, all equally fast, and walk along all roads. Who gets to a village first?',
    'A search for shortest ways begins with a 0 at one place. Nothing forbids to begin with a 0 at many places.',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'villages, and the km of each road' }, bread: { type: 'row', label: 'km to the nearest bakery' } },
    *steps({ n, roads, bakeries }) {
      const nearest = [4, 0, 3, 4, 6, 7, 0, 3]
      const draw = (say, way, look, known) => ({ say, map: map(n, roads, { tone: { kept: bakeries.filter((x) => !way.includes(x)), [look]: way }, paths: { [look]: pairs(way) } }), bread: { cells: nearest.map((x, i) => (known.includes(i) ? x : '')), tone: { [look === 'bad' ? 'now' : look]: way.slice(0, 1) } } })
      yield draw('Eight villages. The two violet ones, 1 and 6, have a bakery. Wanted is for each village the way to the bakery that is nearest to it.', [], 'good', [])
      yield draw('From 2 it is 3 km to the bakery in 1, but 5 km to the one in 6. The nearer one counts: 3.', [2, 1], 'good', [2])
      yield draw('Village 5 has a road to the bakery in 6. It is 8 km long.', [5, 6], 'bad', [2])
      yield draw('But over 4 and 0 it is 1 + 2 + 4 = 7 km to the bakery in 1. So 5 gets 7. Only the length counts, not the number of roads.', [5, 4, 0, 1], 'good', [2, 5])
      yield draw('1 and 6 have a bakery themselves, so they get 0. The answer is the whole list, one number for each village.', [], 'good', places(n))
    },
  },
  cases: [
    { name: 'One village', in: { n: 1, roads: [], bakeries: [0] } },
    { name: 'A single bakery', in: { n: 5, roads: [[0, 1, 2], [1, 2, 2], [0, 2, 5], [2, 3, 1], [3, 4, 1000]], bakeries: [0] } },
    { name: 'A better way turns up later', in: { n: 6, roads: [[0, 3, 9], [0, 1, 2], [1, 3, 4], [5, 4, 1], [4, 3, 4], [2, 3, 1]], bakeries: [0, 5] } },
    { name: 'A long street with two bakeries', in: { n: 7, roads: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 6, 1]], bakeries: [6, 0] } },
    { name: 'The bakery listed last is the nearest', in: { n: 6, roads: [[0, 1, 7], [1, 2, 7], [2, 3, 2], [3, 4, 2], [4, 5, 9]], bakeries: [0, 5, 3] } },
    { name: 'Two valleys, one without a bakery', in: { n: 7, roads: [[0, 1, 3], [1, 2, 3], [3, 4, 2], [4, 5, 2], [5, 6, 2], [6, 3, 1]], bakeries: [4, 6] } },
    { name: 'Two roads between the same villages', in: { n: 3, roads: [[0, 1, 6], [1, 0, 4], [1, 2, 3], [2, 1, 5]], bakeries: [0] } },
  ],
  large: [300, 10000],
  random(r, n = r.int(2, 8)) {
    const roads = [], big = n > 8
    if (big) { for (let i = 1; i < n; i++) if (i % 997) roads.push([i, r.int(Math.max(0, i - 30), i - 1), r.int(1, 1000)]); while (roads.length < 2 * n) { const a = r.int(0, n - 2); roads.push([a, Math.min(n - 1, a + r.int(1, 60)), r.int(1, 1000)]) } }
    // On a small map at most one road between the same villages, so that it can be drawn
    else for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (roads.length < 11 && r.chance(0.45)) roads.push(r.chance(0.5) ? [a, b, r.int(1, 9)] : [b, a, r.int(1, 9)])
    return { n, roads: r.shuffle(roads), bakeries: r.shuffle(places(n)).slice(0, n === 10000 ? 1000 : big ? 9 : r.int(1, Math.min(3, n))) }
  },
  // Long streets with a bakery at one end, joined at the other one, the roads listed from the far end
  worst(n) {
    const roads = [], bakeries = [], long = 480
    for (let i = n - 1; i > 0; i--) if (i % long) roads.push([i - 1, i, 1 + (i % 7)])
    for (let i = 0; i < n; i += long) { bakeries.push(i); if (i + 2 * long <= n) roads.push([i + long - 1, i + 2 * long - 1, 500]) }
    for (let i = 0; n > 13 && roads.length < 2 * n; i = (i + 1) % n) if ((i + 13) < n) roads.push([i, i + 13, 1000]); else i = -1
    return { n, roads, bakeries }
  },

  approaches: [
    {
      id: 'one-per-bakery',
      name: 'One search from each bakery',
      time: 'O(k · (n + m) log n)', space: 'O(n + m)', growth: false,
      cost: 'k is the number of bakeries. Each of the k searches visits the whole valley, though most villages belong to another bakery.',
      idea: [
        'Begin at the first bakery and measure how far it is from there to every village. The usual way to do this is to take the nearest village that is not final yet, again and again, and to see what gets nearer over it.',
        'Do the same for every other bakery. In a list, keep the smallest number each village has got so far.',
      ],
      right: 'Each search gives the exact distance from its bakery to every village. After the last one every bakery has been compared at every village, so the smallest number belongs to the nearest one.',
      use: 'When there are only a few bakeries, or when you need to know the distance to each of them and not only to the nearest.',
      views: { map: { type: 'graph', label: 'number at a village: km from this bakery' }, best: { type: 'row', label: 'fewest km so far for each village' } },
      *steps({ n, roads, bakeries }) {
        let best = Array(n).fill(Infinity)
        yield { at: 'begin', say: `Wanted is for each village the way to its nearest bakery. No search is made yet. ${bakeries.length > 1 ? `Take the ${bakeries.length} bakeries one after the other` : 'There is one bakery'}.`, map: map(n, roads, { tone: { kept: bakeries } }), best: { cells: blank(best) } }
        for (const [i, bakery] of bakeries.entries()) {
          const { far, from } = reach(n, roads, bakery), there = places(n).filter((x) => far[x] < Infinity), tree = there.filter((x) => from[x] !== null).map((x) => [from[x], x])
          const less = there.filter((x) => far[x] < best[x])
          if (i < 12) yield { at: ['search', 'spread'], say: `Go from the bakery in ${bakery} to all villages. ${there.length > 1 ? `The farthest it gets to is ${there.reduce((a, b) => (far[b] > far[a] ? b : a))}, with ${Math.max(...there.map((x) => far[x]))} km.` : 'But no road leads away from it.'}`, vars: { bakery }, map: map(n, roads, { notes: blank(far), tone: { now: [bakery], pair: there.filter((x) => x !== bakery) }, paths: { pair: tree } }), best: { cells: blank(best) } }
          best = best.map((x, j) => Math.min(x, far[j]))
          if (i < 12) yield { at: 'compare', say: i === 0 ? `Nothing else is known, so write down all these numbers.` : less.length ? `Compare with what is written down. Nearer to ${bakery} ${less.length > 1 ? 'are' : 'is'} ${list(less)}. Write the smaller numbers there.` : `Compare with what is written down. No village is nearer to ${bakery}, so nothing changes.`, vars: { bakery }, map: map(n, roads, { notes: blank(far), tone: { now: [bakery], good: less.filter((x) => x !== bakery) } }), best: { cells: blank(best), tone: { good: less } } }
        }
        const answer = best.map((x) => (x === Infinity ? -1 : x))
        yield { at: 'end', say: `Every bakery had its turn, so these are the smallest numbers.${answer.includes(-1) ? ' Villages without one get -1.' : ''}`, map: map(n, roads, { notes: answer, tone: { kept: bakeries } }), best: { cells: answer, tone: { good: places(n) } } }
        return answer
      },
      code: {
        python: `
import heapq

def way_to_bread(n, roads, bakeries):
    near = [[] for _ in range(n)]
    for a, b, km in roads:
        near[a].append((b, km))
        near[b].append((a, km))

    best = [float("inf")] * n                      #@ begin
    for bakery in bakeries:
        far = [float("inf")] * n                   #@ search
        far[bakery] = 0                            #@ search
        waiting = [(0, bakery)]                    #@ search
        while waiting:                             #@ spread
            d, village = heapq.heappop(waiting)    #@ spread
            if d > far[village]:
                continue
            for other, km in near[village]:        #@ spread
                if d + km < far[other]:            #@ spread
                    far[other] = d + km            #@ spread
                    heapq.heappush(waiting, (d + km, other))   #@ spread
        best = [min(x, y) for x, y in zip(best, far)]   #@ compare
    return [-1 if x == float("inf") else x for x in best]   #@ end
`,
        js: `
function wayToBread(n, roads, bakeries) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, km] of roads) {
    near[a].push([b, km]);
    near[b].push([a, km]);
  }

  const best = Array(n).fill(Infinity);              //@ begin
  for (const bakery of bakeries) {
    const far = Array(n).fill(Infinity);             //@ search
    far[bakery] = 0;                                 //@ search
    const waiting = [[0, bakery]];                   //@ search
    while (waiting.length > 0) {                     //@ spread
      const [d, village] = takeSmallest(waiting);    //@ spread
      if (d > far[village]) continue;
      for (const [other, km] of near[village]) {     //@ spread
        if (d + km < far[other]) {                   //@ spread
          far[other] = d + km;                       //@ spread
          add(waiting, [d + km, other]);             //@ spread
        }
      }
    }
    for (let i = 0; i < n; i++) best[i] = Math.min(best[i], far[i]);   //@ compare
  }
  return best.map((x) => (x === Infinity ? -1 : x)); //@ end
}

// JavaScript has no heap of its own, so here is a small one.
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
  static int[] wayToBread(int n, int[][] roads, int[] bakeries) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    final int FAR = Integer.MAX_VALUE;
    int[] best = new int[n];
    Arrays.fill(best, FAR);                          //@ begin
    for (int bakery : bakeries) {
      int[] far = new int[n];
      Arrays.fill(far, FAR);                         //@ search
      far[bakery] = 0;                               //@ search
      PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
      waiting.add(new int[] {0, bakery});            //@ search
      while (!waiting.isEmpty()) {                   //@ spread
        int[] next = waiting.poll();                 //@ spread
        int d = next[0], village = next[1];          //@ spread
        if (d > far[village]) continue;
        for (int[] road : near.get(village)) {       //@ spread
          if (d + road[1] < far[road[0]]) {          //@ spread
            far[road[0]] = d + road[1];              //@ spread
            waiting.add(new int[] {d + road[1], road[0]});   //@ spread
          }
        }
      }
      for (int i = 0; i < n; i++) best[i] = Math.min(best[i], far[i]);   //@ compare
    }
    for (int i = 0; i < n; i++) if (best[i] == FAR) best[i] = -1;        //@ end
    return best;                                     //@ end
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

vector<int> wayToBread(int n, const vector<vector<int>>& roads,
                       const vector<int>& bakeries) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<int> best(n, INT_MAX);                      //@ begin
  for (int bakery : bakeries) {
    vector<int> far(n, INT_MAX);                     //@ search
    far[bakery] = 0;                                 //@ search
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
    waiting.push({0, bakery});                       //@ search
    while (!waiting.empty()) {                       //@ spread
      auto [d, village] = waiting.top();             //@ spread
      waiting.pop();                                 //@ spread
      if (d > far[village]) continue;
      for (auto [other, km] : near[village]) {       //@ spread
        if (d + km < far[other]) {                   //@ spread
          far[other] = d + km;                       //@ spread
          waiting.push({d + km, other});             //@ spread
        }
      }
    }
    for (int i = 0; i < n; i++) best[i] = min(best[i], far[i]);          //@ compare
  }
  for (int& x : best) if (x == INT_MAX) x = -1;      //@ end
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'ask-the-neighbours',
      name: 'Ask the neighbours, round after round',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'One round looks at each of the m roads once. If the way to a bakery leads over many villages, it can take nearly n rounds until its number has arrived.',
      idea: [
        'Write 0 at every village with a bakery, at all of them at once. Nothing is known about the others.',
        'Then go through all roads. If a village knows a way of 3 km and the road to its neighbour has 5 km, then the neighbour knows a way of 8 km. Write that down if it is less than what the neighbour has. Do this in both directions, and repeat the whole round until one changes nothing.',
      ],
      right: 'A number that is written down always belongs to a real way to a bakery, so it is never too small. And think of the shortest way from a bakery to a village: the first village on it is right after round 1 at the latest, the next one after round 2, and so on. When nothing changes any more, all are right.',
      use: 'Very short, and it needs no heap. Good for small maps, or when every village is close to a bakery, because then few rounds are enough.',
      views: { map: { type: 'graph', label: 'number at a village: fewest km so far' } },
      *steps({ n, roads, bakeries }) {
        const best = Array(n).fill(Infinity), owner = Array(n).fill(null), from = Array(n).fill(null)
        for (const b of bakeries) { best[b] = 0; owner[b] = b }
        const draw = (at, say, vars = {}, now = [], road) => { const tone = colours(bakeries, owner, (i) => !now.includes(i)); return { at, say, vars, map: map(n, roads, { notes: blank(best), tone: { ...tone, now }, paths: { good: places(n).filter((x) => from[x] !== null && LOOKS[bakeries.indexOf(owner[x]) % 3] === 'good').map((x) => [from[x], x]), pair: places(n).filter((x) => from[x] !== null && LOOKS[bakeries.indexOf(owner[x]) % 3] === 'pair').map((x) => [from[x], x]), ...(road ? { now: [road] } : {}) } }) } }
        yield draw('begin', `Wanted is for each village the way to its nearest bakery. Write 0 at ${list(bakeries.slice(0, 8))}, where the ${bakeries.length > 1 ? 'bakeries are' : 'bakery is'}. The colour shows whose bread it is.`)
        for (let round = 1, shown = 0; ; round++) {
          let changed = 0
          for (const [p, q, km] of roads) for (const [a, b] of [[p, q], [q, p]]) {
            if (best[a] + km >= best[b]) continue
            const before = best[b]
            best[b] = best[a] + km
            owner[b] = owner[a]
            from[b] = a
            changed++
            if (++shown <= 60) yield draw(a === p ? 'there' : 'back', `Round ${round}: ${a} has ${best[a]} km, the road to ${b} has ${km}. So ${b} gets ${best[b]}${before === Infinity ? '' : `, which is less than ${before}`}.`, { round }, [b], [a, b])
          }
          if (!changed) { yield draw('still', `Round ${round} changed nothing, so no village can learn a better way from a neighbour. All numbers are right.`, { round }); break }
          yield draw('again', `Round ${round} is over and has made ${changed === 1 ? 'one change' : `${changed} changes`}. A neighbour may have asked too early, so go through all roads again.`, { round })
        }
        const answer = best.map((x) => (x === Infinity ? -1 : x))
        yield { ...draw('end', `Return the numbers.${answer.includes(-1) ? ' Where there is still none, no bakery can be reached: -1.' : ''}`), map: map(n, roads, { notes: answer, tone: colours(bakeries, owner) }) }
        return answer
      },
      code: {
        python: `
def way_to_bread(n, roads, bakeries):
    best = [float("inf")] * n                      #@ begin
    for bakery in bakeries:
        best[bakery] = 0                           #@ begin

    changed = True
    while changed:                                 #@ again still
        changed = False                            #@ again
        for a, b, km in roads:
            if best[a] + km < best[b]:             #@ there
                best[b] = best[a] + km             #@ there
                changed = True
            if best[b] + km < best[a]:             #@ back
                best[a] = best[b] + km             #@ back
                changed = True
    return [-1 if x == float("inf") else x for x in best]   #@ end
`,
        js: `
function wayToBread(n, roads, bakeries) {
  const best = Array(n).fill(Infinity);              //@ begin
  for (const bakery of bakeries) best[bakery] = 0;   //@ begin

  let changed = true;
  while (changed) {                                  //@ again still
    changed = false;                                 //@ again
    for (const [a, b, km] of roads) {
      if (best[a] + km < best[b]) {                  //@ there
        best[b] = best[a] + km;                      //@ there
        changed = true;
      }
      if (best[b] + km < best[a]) {                  //@ back
        best[a] = best[b] + km;                      //@ back
        changed = true;
      }
    }
  }
  return best.map((x) => (x === Infinity ? -1 : x)); //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] wayToBread(int n, int[][] roads, int[] bakeries) {
    final int FAR = 1_000_000_000;                   // more than any way
    int[] best = new int[n];
    Arrays.fill(best, FAR);                          //@ begin
    for (int bakery : bakeries) best[bakery] = 0;    //@ begin

    boolean changed = true;
    while (changed) {                                //@ again still
      changed = false;                               //@ again
      for (int[] road : roads) {
        int a = road[0], b = road[1], km = road[2];
        if (best[a] + km < best[b]) {                //@ there
          best[b] = best[a] + km;                    //@ there
          changed = true;
        }
        if (best[b] + km < best[a]) {                //@ back
          best[a] = best[b] + km;                    //@ back
          changed = true;
        }
      }
    }
    for (int i = 0; i < n; i++) if (best[i] == FAR) best[i] = -1;        //@ end
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> wayToBread(int n, const vector<vector<int>>& roads,
                       const vector<int>& bakeries) {
  const int FAR = 1'000'000'000;                     // more than any way
  vector<int> best(n, FAR);                          //@ begin
  for (int bakery : bakeries) best[bakery] = 0;      //@ begin

  bool changed = true;
  while (changed) {                                  //@ again still
    changed = false;                                 //@ again
    for (const auto& road : roads) {
      int a = road[0], b = road[1], km = road[2];
      if (best[a] + km < best[b]) {                  //@ there
        best[b] = best[a] + km;                      //@ there
        changed = true;
      }
      if (best[b] + km < best[a]) {                  //@ back
        best[a] = best[b] + km;                      //@ back
        changed = true;
      }
    }
  }
  for (int& x : best) if (x == FAR) x = -1;          //@ end
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'all-at-once',
      name: 'One search from all bakeries at once',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Every village becomes final once, no matter how many bakeries there are. The heap gets at most one entry for each bakery and two for each road.',
      idea: [
        'All bakers leave at the same moment and are equally fast. The first one to arrive in a village is the one from the nearest bakery, and nobody else has to go on from there.',
        'So write 0 at all bakeries and put all of them into one heap. Then go on as with a single start: take out the village with the smallest number, it is final. See whether its neighbours get a smaller number over it, and put those into the heap.',
      ],
      right: 'Imagine one more place, with a road of 0 km to every bakery. The way from there to a village is exactly the way from its nearest bakery. Beginning with all bakeries is the ordinary search from this place, just after its first step. And as there, the smallest waiting number is final: any other way to this village would first have to pass a waiting one that is at least as far.',
      use: 'Always when only the nearest start counts. If you write down which bakery each number came from, you also know which villages belong to it.',
      views: { map: { type: 'graph', label: 'coloured: final, in the colour of its bakery' }, waiting: { type: 'heap', label: 'heap: km so far, and the village' } },
      *steps({ n, roads, bakeries }) {
        const near = nearOf(n, roads), best = Array(n).fill(Infinity), owner = Array(n).fill(null), from = Array(n).fill(null), heap = [], done = []
        const less = (x, y) => x[0] - y[0]
        const push = (x) => { heap.push(x); for (let i = heap.length - 1; i && less(heap[i], heap[(i - 1) >> 1]) < 0; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]] }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k + 1 < heap.length && less(heap[k + 1], heap[k]) < 0) k++; if (k >= heap.length || less(heap[k], heap[i]) >= 0) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k } } return top }
        const line = (look) => done.filter((x) => from[x] !== null && LOOKS[bakeries.indexOf(owner[x]) % 3] === look).map((x) => [from[x], x])
        const draw = (at, say, vars = {}, now = [], fresh = []) => ({ at, say, vars, map: map(n, roads, { notes: blank(best), tone: { ...colours(bakeries, owner, (i) => done.includes(i) && !now.includes(i)), now }, paths: { good: line('good'), pair: line('pair'), now: fresh.map((y) => [now[0], y]) } }), waiting: { cells: heap.map(([d, x]) => `${d}: ${x}`), tone: { now: heap.map((_, i) => i).filter((i) => fresh.includes(heap[i][1]) && heap[i][0] === best[heap[i][1]]) } } })
        for (const b of bakeries) { best[b] = 0; owner[b] = b; push([0, b]) }
        yield draw('begin', `Wanted is for each village the way to its nearest bakery. The number at a village is the shortest way found so far: 0 at ${list(bakeries.slice(0, 6))}. All go into one heap.`)
        while (heap.length) {
          const [d, x] = pop()
          if (d > best[x]) { yield draw('old', `Out comes ${x} with ${d}. That is an old entry, ${x} already has ${best[x]}. Skip it.`, { village: x }, [x]); continue }
          const fresh = []
          for (const [y, km] of near[x]) if (d + km < best[y]) { best[y] = d + km; owner[y] = owner[x]; from[y] = x; push([d + km, y]); if (!fresh.includes(y)) fresh.push(y) }
          yield draw(fresh.length ? ['take', 'better'] : 'take', `Out comes ${x} with ${d}: ${d ? `final, as everything that waits is ${d} km or more from a bakery` : 'it has a bakery'}. ${fresh.length ? `Over ${x}: ${list(fresh.slice(0, 5).map((y) => `${y} gets ${best[y]}`))}.` : `No village gets nearer over ${x}.`}`, { village: x }, [x], fresh)
          done.push(x)
        }
        const answer = best.map((x) => (x === Infinity ? -1 : x))
        yield { ...draw('end', `The heap is empty, so all numbers are final.${answer.includes(-1) ? ` No baker ever came to ${list(places(n).filter((x) => answer[x] < 0))}: -1.` : ''}${bakeries.length > 1 && !answer.includes(-1) ? ' The colours show which bakery each village goes to.' : ''}`), map: map(n, roads, { notes: answer, tone: colours(bakeries, owner), paths: { good: line('good'), pair: line('pair') } }) }
        return answer
      },
      code: {
        python: `
import heapq

def way_to_bread(n, roads, bakeries):
    near = [[] for _ in range(n)]
    for a, b, km in roads:
        near[a].append((b, km))
        near[b].append((a, km))

    best = [float("inf")] * n                      #@ begin
    waiting = []                                   #@ begin
    for bakery in bakeries:                        #@ begin
        best[bakery] = 0                           #@ begin
        waiting.append((0, bakery))                #@ begin
    while waiting:
        d, village = heapq.heappop(waiting)        #@ take
        if d > best[village]:                      #@ old
            continue                               #@ old
        for other, km in near[village]:            #@ take
            if d + km < best[other]:               #@ take
                best[other] = d + km               #@ better
                heapq.heappush(waiting, (d + km, other))   #@ better
    return [-1 if x == float("inf") else x for x in best]   #@ end
`,
        js: `
function wayToBread(n, roads, bakeries) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, km] of roads) {
    near[a].push([b, km]);
    near[b].push([a, km]);
  }

  const best = Array(n).fill(Infinity);              //@ begin
  const waiting = [];                                //@ begin
  for (const bakery of bakeries) {                   //@ begin
    best[bakery] = 0;                                //@ begin
    add(waiting, [0, bakery]);                       //@ begin
  }
  while (waiting.length > 0) {
    const [d, village] = takeSmallest(waiting);      //@ take
    if (d > best[village]) continue;                 //@ old
    for (const [other, km] of near[village]) {       //@ take
      if (d + km < best[other]) {                    //@ take
        best[other] = d + km;                        //@ better
        add(waiting, [d + km, other]);               //@ better
      }
    }
  }
  return best.map((x) => (x === Infinity ? -1 : x)); //@ end
}

// JavaScript has no heap of its own, so here is a small one.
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
  static int[] wayToBread(int n, int[][] roads, int[] bakeries) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    int[] best = new int[n];
    Arrays.fill(best, Integer.MAX_VALUE);            //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);   //@ begin
    for (int bakery : bakeries) {                    //@ begin
      best[bakery] = 0;                              //@ begin
      waiting.add(new int[] {0, bakery});            //@ begin
    }
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();                   //@ take
      int d = next[0], village = next[1];            //@ take
      if (d > best[village]) continue;               //@ old
      for (int[] road : near.get(village)) {         //@ take
        int other = road[0], km = road[1];
        if (d + km < best[other]) {                  //@ take
          best[other] = d + km;                      //@ better
          waiting.add(new int[] {d + km, other});    //@ better
        }
      }
    }
    for (int i = 0; i < n; i++) if (best[i] == Integer.MAX_VALUE) best[i] = -1;   //@ end
    return best;                                     //@ end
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

vector<int> wayToBread(int n, const vector<vector<int>>& roads,
                       const vector<int>& bakeries) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<int> best(n, INT_MAX);                      //@ begin
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  for (int bakery : bakeries) {                      //@ begin
    best[bakery] = 0;                                //@ begin
    waiting.push({0, bakery});                       //@ begin
  }
  while (!waiting.empty()) {
    auto [d, village] = waiting.top();               //@ take
    waiting.pop();                                   //@ take
    if (d > best[village]) continue;                 //@ old
    for (auto [other, km] : near[village]) {         //@ take
      if (d + km < best[other]) {                    //@ take
        best[other] = d + km;                        //@ better
        waiting.push({d + km, other});               //@ better
      }
    }
  }
  for (int& x : best) if (x == INT_MAX) x = -1;      //@ end
  return best;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the first number a village gets',
      js: `
function wayToBread(n, roads, bakeries) {
  const near = Array.from({ length: n }, () => []), best = Array(n).fill(-1);
  for (const [a, b, km] of roads) { near[a].push([b, km]); near[b].push([a, km]); }
  const waiting = [];
  for (const bakery of bakeries) { best[bakery] = 0; waiting.push(bakery); }
  for (const x of waiting) for (const [y, km] of near[x]) {
    if (best[y] >= 0) continue;
    best[y] = best[x] + km;
    waiting.push(y);
  }
  return best;
}
`,
    },
    {
      name: 'Only looks at villages next to a bakery',
      js: `
function wayToBread(n, roads, bakeries) {
  const best = Array(n).fill(Infinity), has = new Set(bakeries);
  for (const bakery of bakeries) best[bakery] = 0;
  for (const [a, b, km] of roads) {
    if (has.has(a)) best[b] = Math.min(best[b], km);
    if (has.has(b)) best[a] = Math.min(best[a], km);
  }
  return best.map((x) => (x === Infinity ? -1 : x));
}
`,
    },
    {
      name: 'Begins at the first bakery only',
      js: `
function wayToBread(n, roads, bakeries) {
  const best = Array(n).fill(Infinity);
  best[bakeries[0]] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [p, q, km] of roads) for (const [a, b] of [[p, q], [q, p]]) {
      if (best[a] + km < best[b]) { best[b] = best[a] + km; changed = true; }
    }
  }
  for (const bakery of bakeries) best[bakery] = 0;
  return best.map((x) => (x === Infinity ? -1 : x));
}
`,
    },
    {
      name: 'Goes over the roads a single time',
      js: `
function wayToBread(n, roads, bakeries) {
  const best = Array(n).fill(Infinity);
  for (const bakery of bakeries) best[bakery] = 0;
  for (const [p, q, km] of roads) for (const [a, b] of [[p, q], [q, p]]) {
    if (best[a] + km < best[b]) best[b] = best[a] + km;
  }
  return best.map((x) => (x === Infinity ? -1 : x));
}
`,
    },
  ],
  mistakes: [
    { title: 'Closing a village too early', text: 'A village is final when it comes out of the heap, not when it gets its first number. Until then a shorter way over other villages may still turn up.', wrong: 'Keeps the first number a village gets', shows: { n: 3, roads: [[0, 1, 9], [0, 2, 1], [2, 1, 1]], bakeries: [0] } },
    { title: 'Looking at direct roads only', text: 'The nearest bakery may be several roads away, and a village may have no road to a bakery at all. The numbers have to be passed on from village to village.', wrong: 'Only looks at villages next to a bakery', shows: { n: 3, roads: [[0, 1, 2], [1, 2, 2]], bakeries: [0] } },
    { title: 'Not beginning with all of them', text: 'Every bakery gets its 0 and its entry in the heap before the first one is taken out. If one is missing, the villages around it are told a way that is too long.', wrong: 'Begins at the first bakery only', shows: { n: 4, roads: [[0, 1, 5], [1, 2, 5], [2, 3, 1]], bakeries: [0, 3] } },
    { title: 'Stopping after one round', text: 'In one round a number may travel along one road only, if the roads are listed in an unlucky order. Repeat until a whole round changes nothing.', wrong: 'Goes over the roads a single time', shows: { n: 3, roads: [[1, 2, 1], [0, 1, 1]], bakeries: [0] } },
  ],
  questions: [
    { q: 'How do I find out which bakery it is?', a: 'Give each bakery its own number as owner, and pass the owner on together with the kilometres. Whoever gets a smaller number takes over the owner of the village it came from. The colours in the drawing are made exactly like this.' },
    { q: 'What if all roads are equally long?', a: 'Then a queue does the work of the heap. Put all bakeries into it first and go on ring by ring. A village is final as soon as it is reached.' },
    { q: 'Why not search from each village until a bakery is found?', a: 'That works, but the villages far from any bakery each search a large part of the valley. The search from the bakeries does the work for all of them in one go, because roads are as long in one direction as in the other.' },
    { q: 'What if some roads lead one way only?', a: 'People walk to the bakery, but the search walks away from it. So it has to use each one-way road against its direction.' },
    { q: 'Can a bakery have a head start?', a: 'Yes. If you have to wait 10 minutes in a slow bakery, begin with 10 there and not with 0. The rest stays the same.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'minutes-until-all-are-reached', 'towns-within-a-distance'],
}
