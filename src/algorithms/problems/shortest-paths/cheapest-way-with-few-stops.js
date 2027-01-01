const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const ends = ([a, b]) => [a, b]
const steps = (way) => way.slice(1).map((b, i) => [way[i], b])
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
  rank: 169,
  title: 'Cheapest way with few stops',
  known: ['Bellman-Ford algorithm', 'constrained shortest path'],
  also: ['cheapest flights within k stops', 'shortest path with at most k edges', 'at most k stops'],
  level: 'medium',
  tags: ['shortest path', 'dynamic programming', 'heap', 'graph'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'Grandma visits you by night train and does not want to change often. What is the lowest price for her trip?',

  task: [
    'There are `n` towns, numbered from 0 to `n - 1`. An entry `[a, b, price]` in the list `trains` is a night train from `a` to `b`, only in this direction, and `price` is what a ticket costs.',
    'Grandma wants to get from the town `start` to the town `goal`. She is willing to change trains at most `changes` times, so she takes `changes + 1` trains at the most. Return the lowest price for the whole trip, or -1 if there is no such trip. If `start` and `goal` are the same town, the answer is 0.',
  ],
  call: {
    name: 'lowestPrice',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 100, most: 6 },
      trains: { type: 'int[][]', label: 'Trains (from, to, price)', min: 0, max: 1000, least: 0, upTo: 1000, most: 10 },
      start: { type: 'int', label: 'Start', min: 0, max: 99 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 99 },
      changes: { type: 'int', label: 'Changes at most', min: 0, max: 99, most: 5 },
    },
    gives: 'int',
    valid({ n, trains, start, goal }) {
      if (trains.some((t) => t.length !== 3)) return 'Each train needs two towns and a price, such as [0, 3, 40].'
      const far = [start, goal, ...trains.flatMap(ends)].find((x) => x >= n)
      if (far !== undefined) return `There is no town ${far}. With ${n} towns the last one is ${n - 1}.`
      if (trains.some(([a, b]) => a === b)) return 'A train leads from one town to another one.'
      if (trains.some((t) => t[2] < 1)) return 'Every ticket costs at least 1.'
    },
  },
  examples: [
    { in: { n: 5, trains: [[0, 1, 2], [0, 4, 20], [1, 2, 2], [1, 3, 8], [0, 2, 7], [2, 3, 2], [3, 4, 2]], start: 0, goal: 4, changes: 2 }, out: 11, why: 'The four trains over 1, 2 and 3 cost only 8, but she would have to change three times. With two changes, 0-2-3-4 for 7 + 2 + 2 = 11 is the cheapest.' },
    { in: { n: 3, trains: [[0, 1, 3], [1, 2, 3]], start: 0, goal: 2, changes: 0 }, out: -1, why: 'Without a change she only gets to 1.' },
    { in: { n: 4, trains: [[2, 1, 5], [1, 0, 4], [2, 0, 12], [0, 3, 1]], start: 2, goal: 0, changes: 3 }, out: 9, why: 'She does not have to use all the changes. One is enough: 5 + 4 = 9.' },
  ],
  limits: [
    { is: '1 to 100 towns', so: 'A cheapest trip never comes through a town twice, so it has 99 trains at most.' },
    { is: '0 to 1,000 trains', so: 'Going over all trains 100 times takes only 100,000 steps.' },
    { is: '0 to 99 changes', met: ({ changes }) => changes === 99, so: 'With 99 changes the limit no longer matters, and the answer is the cheapest trip of all.' },
    { is: 'Prices from 1 to 1,000', met: ({ trains }) => trains.some((t) => t[2] === 1000) },
  ],
  hints: [
    'If you reach a town cheaply, but with many trains, is that always better than getting there for more money with fewer trains?',
    'Suppose you know the lowest price to each town with at most one train. How do you find it for at most two?',
    'How often do you have to repeat that step for the given number of changes, and from which list do you have to read each time?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'towns, and the price of each train', directed: true } },
    *steps({ n, trains, changes }) {
      const draw = (say, way = [], look = 'now', vars = {}) => ({ say, vars: { changes, ...vars }, graph: { nodes: nodesOf(n), edges: trains, tone: { now: [0, 4], ...(way.length ? { [look]: way, now: [] } : {}) }, paths: way.length ? { [look]: steps(way) } : {} } })
      yield draw('Grandma starts in 0 and wants to get to 4. She changes trains at most twice.')
      yield draw('Over 1, 2 and 3 it costs only 2 + 2 + 2 + 2 = 8. But she would have to change three times.', [0, 1, 2, 3, 4], 'bad', { price: 8 })
      yield draw('The direct train needs no change and costs 20.', [0, 4], 'pair', { price: 20 })
      yield draw('With one change there is no trip to 4. With two there are 0-1-3-4 for 2 + 8 + 2 = 12 ...', [0, 1, 3, 4], 'pair', { price: 12 })
      yield draw('... and 0-2-3-4 for 7 + 2 + 2 = 11. This is the cheapest one that is allowed.', [0, 2, 3, 4], 'good', { price: 11 })
      yield draw('It takes the dear train to 2, although one gets there for 4 as well. That way would use up one change more.', [0, 2, 3, 4], 'good', { price: 11 })
    },
  },
  cases: [
    { name: 'There already', in: { n: 2, trains: [[0, 1, 4]], start: 1, goal: 1, changes: 0 } },
    { name: 'Without a change', in: { n: 3, trains: [[0, 1, 1], [1, 2, 1], [0, 2, 1000]], start: 0, goal: 2, changes: 0 } },
    { name: 'One change too few', in: { n: 5, trains: [[3, 4, 1], [2, 3, 1], [1, 2, 1], [0, 1, 1]], start: 0, goal: 4, changes: 2 } },
    { name: 'Just enough changes', in: { n: 5, trains: [[0, 1, 1], [2, 3, 1], [3, 4, 1], [1, 2, 1]], start: 0, goal: 4, changes: 3 } },
    { name: 'The train runs the other way', in: { n: 3, trains: [[1, 0, 5], [2, 1, 5]], start: 0, goal: 2, changes: 2 } },
    { name: 'Dear first train, cheap end', in: { n: 6, trains: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 6], [3, 4, 1], [4, 5, 1], [0, 5, 30]], start: 0, goal: 5, changes: 2 } },
    { name: 'A ring on the way', in: { n: 5, trains: [[0, 1, 2], [1, 2, 2], [2, 0, 2], [2, 3, 9], [1, 3, 14], [3, 4, 1]], start: 0, goal: 4, changes: 2 } },
    { name: 'Two trains on one line', in: { n: 3, trains: [[0, 1, 9], [0, 1, 4], [1, 2, 6], [1, 2, 3]], start: 0, goal: 2, changes: 1 } },
    { name: 'Already there', in: { n: 1, trains: [], start: 0, goal: 0, changes: 0 } },
  ],
  large: [100],
  random(r, n = r.int(2, 6)) {
    const trains = []
    if (n > 6) {
      while (trains.length < (n * n) / 10) { const a = r.int(0, n - 1), far = r.int(1, 12); trains.push([a, (a + far) % n, Math.min(1000, 20 * far + r.int(1, 90))]) }
      return { n, trains, start: 0, goal: n - 1, changes: Math.floor(n / 8) }
    }
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && trains.length < 9 && r.chance(0.42)) trains.push([a, b, r.int(1, 12)])
    return { n, trains: r.shuffle(trains), start: r.int(0, n - 1), goal: r.int(0, n - 1), changes: r.int(0, 3) }
  },
  worst(n) {
    const trains = []
    for (let i = 0; i < n - 1; i++) trains.push([i, i + 1, 1])
    for (let i = 0; i < n - 2; i++) trains.push([i, i + 2, 3])
    for (let i = 0; trains.length < (n * n) / 10; i++) { const a = i % (n - 1); trains.push([n - 1 - a, (i * 7) % (n - 1 - a), 1000]) }
    return { n, trains, start: 0, goal: n - 1, changes: n - 1 }
  },

  approaches: [
    {
      id: 'every-trip',
      name: 'Go through every trip',
      time: 'O(nᵏ⁺¹)', space: 'O(n + m)',
      cost: 'With k changes she takes up to k + 1 trains, and each time there are up to n - 1 towns to go on to.',
      idea: [
        'Take one train after the other from the start and add up the prices. Stop when the goal is reached or when all trains she is willing to take are used up. Then go back one town and try the next train there.',
        'A town that is on the trip already is left out, because a round trip only costs money and changes.',
      ],
      right: 'Every trip that is allowed and visits no town twice is tried. A cheapest trip is one of them: a round trip inside it could be cut out, and then it would cost less and need fewer changes.',
      use: 'For one or two changes, where there are only few trips. It also shows all of them, not only the cheapest one.',
      views: { graph: { type: 'graph', label: 'the trip so far', directed: true }, way: { type: 'row', label: 'towns on the trip' } },
      *steps({ n, trains, start, goal, changes }) {
        const nodes = nodesOf(n), out = nodes.map(() => []), way = [start]
        for (const [a, b, price] of trains) out[a].push([b, price])
        let best = Infinity, shown = 0
        const draw = (at, say, cost, tone = {}, look = 'pair') => ({ at, say, vars: { cost, best }, graph: { nodes, edges: trains, tone: { pair: way, now: [way.at(-1)], ...tone }, paths: { [look]: steps(way) } }, way: { cells: way, tone: { now: [way.length - 1] } } })
        function* go(cost) {
          const town = way.at(-1), used = way.length - 1
          if (town === goal) {
            const old = best
            best = Math.min(best, cost)
            if (shown++ < 60) yield draw('goal', used ? `${goal} is reached with ${many(used, 'train')} for ${cost}. ${old === Infinity ? 'It is the first trip that gets there.' : cost < old ? `That is less than ${old}.` : `That is not less than ${old}.`}` : 'She is there already, that costs 0.', cost, { now: [], [cost < old ? 'good' : 'bad']: [goal] }, cost < old ? 'good' : 'bad')
            return
          }
          const fresh = used > changes ? [] : out[town].filter(([b]) => !way.includes(b))
          if (shown++ < 60) yield draw(used > changes ? 'stop' : 'go', used > changes ? `In ${town} after ${many(used, 'train')}. More are not allowed, so go back.` : !used ? `Start in ${town}. She takes ${many(changes + 1, 'train')} at most.` : `In ${town} after ${many(used, 'train')} for ${cost}. ${fresh.length ? 'Go on from here.' : 'No train leads to a new town, so go back.'}`, cost, used > changes ? { bad: [town], now: [] } : {})
          for (const [b, price] of fresh) { way.push(b); yield* go(cost + price); way.pop() }
        }
        yield* go(0)
        yield draw('end', best === Infinity ? 'No trip gets there with so few changes. The answer is -1.' : `All trips are tried. The cheapest one costs ${best}.`, 0, { now: [], pair: [] })
        return best === Infinity ? -1 : best
      },
      code: {
        python: `
def lowest_price(n, trains, start, goal, changes):
    out = [[] for _ in range(n)]
    for a, b, price in trains:
        out[a].append((b, price))
    on_trip = [False] * n
    best = float("inf")

    def go(town, used, cost):
        nonlocal best
        if town == goal:                         #@ goal
            best = min(best, cost)               #@ goal
            return                               #@ goal
        if used > changes:                       #@ stop
            return                               #@ stop
        on_trip[town] = True
        for other, price in out[town]:           #@ go
            if not on_trip[other]:               #@ go
                go(other, used + 1, cost + price)   #@ go
        on_trip[town] = False

    go(start, 0, 0)
    return -1 if best == float("inf") else best  #@ end
`,
        js: `
function lowestPrice(n, trains, start, goal, changes) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b, price] of trains) out[a].push([b, price]);
  const onTrip = Array(n).fill(false);
  let best = Infinity;

  function go(town, used, cost) {
    if (town === goal) {                         //@ goal
      best = Math.min(best, cost);               //@ goal
      return;                                    //@ goal
    }
    if (used > changes) return;                  //@ stop
    onTrip[town] = true;
    for (const [other, price] of out[town]) {    //@ go
      if (!onTrip[other]) go(other, used + 1, cost + price);   //@ go
    }
    onTrip[town] = false;
  }

  go(start, 0, 0);
  return best === Infinity ? -1 : best;          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> out;
  static boolean[] onTrip;
  static int goal, changes, best;

  static int lowestPrice(int n, int[][] trains, int start, int goal, int changes) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] train : trains) out.get(train[0]).add(train);
    onTrip = new boolean[n];
    Solution.goal = goal;
    Solution.changes = changes;
    best = Integer.MAX_VALUE;

    go(start, 0, 0);
    return best == Integer.MAX_VALUE ? -1 : best;   //@ end
  }

  private static void go(int town, int used, int cost) {
    if (town == goal) {                          //@ goal
      best = Math.min(best, cost);               //@ goal
      return;                                    //@ goal
    }
    if (used > changes) return;                  //@ stop
    onTrip[town] = true;
    for (int[] train : out.get(town)) {          //@ go
      if (!onTrip[train[1]]) go(train[1], used + 1, cost + train[2]);   //@ go
    }
    onTrip[town] = false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

struct Trips {
  vector<vector<pair<int, int>>> out;
  vector<bool> onTrip;
  int goal, changes, best = INT_MAX;

  void go(int town, int used, int cost) {
    if (town == goal) {                          //@ goal
      best = min(best, cost);                    //@ goal
      return;                                    //@ goal
    }
    if (used > changes) return;                  //@ stop
    onTrip[town] = true;
    for (auto [other, price] : out[town]) {      //@ go
      if (!onTrip[other]) go(other, used + 1, cost + price);   //@ go
    }
    onTrip[town] = false;
  }
};

int lowestPrice(int n, const vector<vector<int>>& trains, int start, int goal,
                int changes) {
  Trips all;
  all.out.resize(n);
  for (const auto& t : trains) all.out[t[0]].push_back({t[1], t[2]});
  all.onTrip.assign(n, false);
  all.goal = goal;
  all.changes = changes;

  all.go(start, 0, 0);
  return all.best == INT_MAX ? -1 : all.best;    //@ end
}
`,
      },
    },
    {
      id: 'cheapest-first-with-trains',
      name: 'Cheapest first, and count the trains',
      time: 'O(k · m · log(k · m))', space: 'O(k · m)',
      growth: false,
      cost: 'Here k is the number of changes. A town can be looked at again with fewer trains, k + 1 times at the most, and each time all its trains go into the heap.',
      idea: [
        'Put the start into a heap with the price 0 and 0 trains. Always take out the entry with the lowest price, and add an entry for every town that can be reached from there with one more train.',
        'If a town comes out a second time, it costs more than before. That is only of use if fewer trains were needed. So remember for each town the smallest number of trains so far, and throw the entry away if it does not have fewer.',
      ],
      right: 'Prices only grow along a trip, so the entries come out in order of their price. The first one for the goal is therefore the cheapest trip that is allowed. An entry that is thrown away had an earlier one for the same town, which was no dearer and used no more trains, so it can do everything this one could.',
      use: 'When the goal is probably near the start. The search ends as soon as the goal comes out, and dear trains far away are never looked at.',
      views: { graph: { type: 'graph', label: 'orange: taken out of the heap now', directed: true }, waiting: { type: 'heap', label: 'heap: price, and the town' }, fewest: { type: 'row', label: 'fewest trains for each town so far' } },
      *steps({ n, trains, start, goal, changes }) {
        const nodes = nodesOf(n), out = nodes.map(() => []), fewest = Array(n).fill(Infinity), heap = heapBy((x, y) => x[0] < y[0])
        for (const [a, b, price] of trains) out[a].push([b, price])
        const draw = (at, say, now, look = 'now', fresh = [], way = []) => ({ at, say, vars: {}, graph: { nodes, edges: trains, tone: { pair: fresh.map((x) => x[1]), [look]: now === undefined ? [] : [now] }, paths: { pair: fresh.map((x) => [now, x[1]]), [look]: steps(way) } }, waiting: { cells: heap.cells.map(([p, t]) => `${p}: ${t}`), tone: { pair: nodesOf(heap.cells.length).filter((i) => fresh.includes(heap.cells[i])) } }, fewest: { cells: fewest, tone: { [look]: now === undefined ? [] : [now] } } })
        heap.put([0, start, 0, [start]])
        yield draw('begin', `Put ${start} into the heap, with price 0 and no train so far.`, start)
        while (heap.cells.length) {
          const [cost, town, used, way] = heap.take(), told = `Take out ${town}: ${cost} with ${many(used, 'train')}.`
          if (town === goal) { yield draw(['take', 'goal'], `${told} That is the goal, and nothing cheaper is left. The answer is ${cost}.`, town, 'good', [], way); return cost }
          if (used >= fewest[town]) { yield draw(['take', 'skip'], `${told} It was here for less with ${fewest[town]} before, so throw it away.`, town, 'bad', [], way); continue }
          const before = fewest[town]
          fewest[town] = used
          const fresh = used > changes ? [] : out[town].map(([b, price]) => [cost + price, b, used + 1, [...way, b]])
          fresh.forEach((x) => heap.put(x))
          const again = before === Infinity ? '' : ` Dearer than before, but with fewer trains than ${before}.`
          yield draw(used > changes ? ['take', 'note'] : ['take', 'note', 'add'], `${told}${again} ${used > changes ? 'No further train is allowed.' : fresh.length ? `New: ${fresh.map(([p, b]) => `${b} for ${p}`).join(', ')}.` : 'No train leaves from here.'}`, town, 'now', fresh, way)
        }
        yield draw('end', 'The heap is empty, and the goal never came out. The answer is -1.')
        return -1
      },
      code: {
        python: `
import heapq

def lowest_price(n, trains, start, goal, changes):
    out = [[] for _ in range(n)]
    for a, b, price in trains:
        out[a].append((b, price))

    fewest = [float("inf")] * n
    waiting = [(0, start, 0)]                    #@ begin
    while waiting:
        cost, town, used = heapq.heappop(waiting)   #@ take
        if town == goal:                         #@ goal
            return cost                          #@ goal
        if used >= fewest[town]:                 #@ skip
            continue                             #@ skip
        fewest[town] = used                      #@ note
        if used <= changes:                      #@ add
            for other, price in out[town]:       #@ add
                heapq.heappush(waiting, (cost + price, other, used + 1))   #@ add
    return -1                                    #@ end
`,
        js: `
function lowestPrice(n, trains, start, goal, changes) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b, price] of trains) out[a].push([b, price]);

  const fewest = Array(n).fill(Infinity);
  const waiting = [[0, start, 0]];               //@ begin
  while (waiting.length > 0) {
    const [cost, town, used] = takeSmallest(waiting);   //@ take
    if (town === goal) return cost;              //@ goal
    if (used >= fewest[town]) continue;          //@ skip
    fewest[town] = used;                         //@ note
    if (used > changes) continue;                //@ add
    for (const [other, price] of out[town]) {    //@ add
      add(waiting, [cost + price, other, used + 1]);    //@ add
    }
  }
  return -1;                                     //@ end
}

// A small heap, because JavaScript brings none along.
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
  static int lowestPrice(int n, int[][] trains, int start, int goal, int changes) {
    List<List<int[]>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] train : trains) out.get(train[0]).add(train);

    int[] fewest = new int[n];
    Arrays.fill(fewest, Integer.MAX_VALUE);
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, start, 0});        //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();               //@ take
      int cost = next[0], town = next[1], used = next[2];   //@ take
      if (town == goal) return cost;             //@ goal
      if (used >= fewest[town]) continue;        //@ skip
      fewest[town] = used;                       //@ note
      if (used > changes) continue;              //@ add
      for (int[] train : out.get(town)) {        //@ add
        waiting.add(new int[] {cost + train[2], train[1], used + 1});   //@ add
      }
    }
    return -1;                                   //@ end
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

int lowestPrice(int n, const vector<vector<int>>& trains, int start, int goal,
                int changes) {
  using Entry = array<int, 3>;
  vector<vector<pair<int, int>>> out(n);
  for (const auto& t : trains) out[t[0]].push_back({t[1], t[2]});

  vector<int> fewest(n, INT_MAX);
  priority_queue<Entry, vector<Entry>, greater<Entry>> waiting;
  waiting.push({0, start, 0});                   //@ begin
  while (!waiting.empty()) {
    auto [cost, town, used] = waiting.top();     //@ take
    waiting.pop();                               //@ take
    if (town == goal) return cost;               //@ goal
    if (used >= fewest[town]) continue;          //@ skip
    fewest[town] = used;                         //@ note
    if (used > changes) continue;                //@ add
    for (auto [other, price] : out[town]) {      //@ add
      waiting.push({cost + price, other, used + 1});   //@ add
    }
  }
  return -1;                                     //@ end
}
`,
      },
    },
    {
      id: 'one-train-more-each-round',
      name: 'One train more in each round',
      time: 'O(k · m)', space: 'O(n)',
      growth: false,
      cost: 'There are k + 1 rounds for k changes, and in each of them all m trains are looked at once. Two short lists are enough.',
      idea: [
        'This is the method of Bellman and Ford, cut short. Keep a list with the lowest price for each town. At first only the start is in it, with 0.',
        'In each round one more train is allowed. Copy the list, then look at every train: the price of the town where it leaves, plus the ticket. Read that price from the old list and write into the new one. After `changes + 1` rounds the answer is there.',
      ],
      right: 'After round r the list holds the lowest prices with at most r trains. A trip with one more train is a trip with at most r trains, plus its last one, and all last trains are tried. The old list is needed because the new one already knows trips with one train more, and these must not be made longer in the same round.',
      use: 'Whenever the number of steps is limited. It is short, needs no heap and no lists of neighbours, and it also works with discounts, so with negative prices.',
      views: { graph: { type: 'graph', label: 'orange: the train that makes it cheaper', directed: true }, table: { type: 'grid', label: 'lowest price with at most so many trains' } },
      *steps({ n, trains, start, goal, changes }) {
        const nodes = nodesOf(n), rows = nodesOf(changes + 2).map(() => Array(n).fill(''))
        rows[0] = nodes.map((x) => (x === start ? 0 : Infinity))
        const draw = (at, say, vars, tone = {}, train) => ({ at, say, vars, graph: { nodes, edges: trains, tone: train ? { pair: [train[0]], good: [train[1]] } : { now: [start, goal] }, paths: { now: train ? [ends(train)] : [] } }, table: { rows, top: nodes, left: nodesOf(changes + 2), tone } })
        yield draw('begin', `With 0 trains she is in ${start} for 0. No other town can be reached.`, {}, { good: [[0, start]] })
        for (let round = 1; round <= changes + 1; round++) {
          rows[round] = [...rows[round - 1]]
          yield draw('copy', `Round ${round}: ${many(round, 'train')} ${round === 1 ? 'is' : 'are'} allowed. Copy the row above, for whoever needs fewer.`, { round }, { pair: nodes.map((x) => [round, x]) })
          let changed = false
          for (const train of trains) {
            const [a, b, price] = train, old = rows[round - 1][a], now = rows[round][b]
            if (old + price >= now) continue
            rows[round][b] = old + price
            changed = true
            yield draw(['ride', 'cheaper'], `Train ${a} to ${b} for ${price}: ${old} + ${price} = ${old + price}, ${now === Infinity ? `the first price for ${b}` : `less than ${now}`}.`, { round }, { pair: [[round - 1, a]], good: [[round, b]] }, train)
          }
          if (!changed) yield draw('ride', 'No train makes anything cheaper in this round.', { round })
        }
        const last = rows[changes + 1][goal]
        yield draw('end', last === Infinity ? `Column ${goal} still says ∞, so there is no such trip. The answer is -1.` : `The last row says ${last} for ${goal}. That is the answer.`, {}, { [last === Infinity ? 'bad' : 'good']: [[changes + 1, goal]] })
        return last === Infinity ? -1 : last
      },
      code: {
        python: `
def lowest_price(n, trains, start, goal, changes):
    NO_WAY = float("inf")
    best = [NO_WAY] * n                          #@ begin
    best[start] = 0                              #@ begin
    for _ in range(changes + 1):
        longer = best[:]                         #@ copy
        for a, b, price in trains:               #@ ride
            if best[a] + price < longer[b]:      #@ ride
                longer[b] = best[a] + price      #@ cheaper
        best = longer
    return -1 if best[goal] == NO_WAY else best[goal]   #@ end
`,
        js: `
function lowestPrice(n, trains, start, goal, changes) {
  let best = Array(n).fill(Infinity);            //@ begin
  best[start] = 0;                               //@ begin
  for (let round = 1; round <= changes + 1; round++) {
    const longer = [...best];                    //@ copy
    for (const [a, b, price] of trains) {        //@ ride
      longer[b] = Math.min(longer[b], best[a] + price);   //@ ride cheaper
    }
    best = longer;
  }
  return best[goal] === Infinity ? -1 : best[goal];   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lowestPrice(int n, int[][] trains, int start, int goal, int changes) {
    final int NO_WAY = 1_000_000;
    int[] best = new int[n];
    Arrays.fill(best, NO_WAY);                   //@ begin
    best[start] = 0;                             //@ begin
    for (int round = 1; round <= changes + 1; round++) {
      int[] longer = best.clone();               //@ copy
      for (int[] train : trains) {               //@ ride
        int a = train[0], b = train[1], price = train[2];
        if (best[a] == NO_WAY) continue;
        longer[b] = Math.min(longer[b], best[a] + price);   //@ ride cheaper
      }
      best = longer;
    }
    return best[goal] == NO_WAY ? -1 : best[goal];   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lowestPrice(int n, const vector<vector<int>>& trains, int start, int goal,
                int changes) {
  const int NO_WAY = 1000000;
  vector<int> best(n, NO_WAY);                   //@ begin
  best[start] = 0;                               //@ begin
  for (int round = 1; round <= changes + 1; round++) {
    vector<int> longer = best;                   //@ copy
    for (const auto& train : trains) {           //@ ride
      int a = train[0], b = train[1], price = train[2];
      if (best[a] == NO_WAY) continue;
      longer[b] = min(longer[b], best[a] + price);   //@ ride cheaper
    }
    best = longer;
  }
  return best[goal] == NO_WAY ? -1 : best[goal]; //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Reads and writes the same list in a round',
      js: `
function lowestPrice(n, trains, start, goal, changes) {
  const best = Array(n).fill(Infinity);
  best[start] = 0;
  for (let round = 0; round <= changes; round++) {
    for (const [a, b, price] of trains) best[b] = Math.min(best[b], best[a] + price);
  }
  return best[goal] === Infinity ? -1 : best[goal];
}
`,
    },
    {
      name: 'Takes as many trains as changes',
      js: `
function lowestPrice(n, trains, start, goal, changes) {
  let best = Array(n).fill(Infinity);
  best[start] = 0;
  for (let round = 1; round <= changes; round++) {
    const longer = [...best];
    for (const [a, b, price] of trains) longer[b] = Math.min(longer[b], best[a] + price);
    best = longer;
  }
  return best[goal] === Infinity ? -1 : best[goal];
}
`,
    },
    {
      name: 'Keeps only the cheapest way to each town',
      js: `
function lowestPrice(n, trains, start, goal, changes) {
  const done = Array(n).fill(false), open = [[0, start, 0]];
  while (open.length) {
    open.sort((x, y) => x[0] - y[0]);
    const [cost, town, used] = open.shift();
    if (town === goal) return cost;
    if (done[town]) continue;
    done[town] = true;
    if (used <= changes) for (const [a, b, price] of trains) if (a === town) open.push([cost + price, b, used + 1]);
  }
  return -1;
}
`,
    },
    {
      name: 'Forgets the limit',
      js: `
function lowestPrice(n, trains, start, goal, changes) {
  const best = Array(n).fill(Infinity);
  best[start] = 0;
  for (let round = 0; round < n; round++) {
    for (const [a, b, price] of trains) best[b] = Math.min(best[b], best[a] + price);
  }
  return best[goal] === Infinity ? -1 : best[goal];
}
`,
    },
  ],
  mistakes: [
    { title: 'Using one list for the whole round', text: 'If a price was changed a moment ago, the next train in the list may build on it at once. Then a single round contains two trains or more. Read from the copy that was made before the round.', wrong: 'Reads and writes the same list in a round', shows: { n: 3, trains: [[0, 1, 1], [1, 2, 1], [0, 2, 9]], start: 0, goal: 2, changes: 0 } },
    { title: 'Mixing up changes and trains', text: 'Between two trains there is one change, so `changes` changes mean one train more. With 0 changes she can still take the direct train.', wrong: 'Takes as many trains as changes', shows: { n: 2, trains: [[0, 1, 6]], start: 0, goal: 1, changes: 0 } },
    { title: 'Calling a town finished for good', text: 'Without a limit, a cheaper way to a town is always the better one. Here a dearer way with fewer trains can be the only one from which the goal is still in reach.', wrong: 'Keeps only the cheapest way to each town', shows: { n: 4, trains: [[0, 1, 1], [1, 2, 1], [0, 2, 5], [2, 3, 1]], start: 0, goal: 3, changes: 1 } },
    { title: 'Leaving the limit out', text: 'The cheapest trip of all may need any number of changes. It is only the right answer if it happens to need few enough.', wrong: 'Forgets the limit', shows: { n: 3, trains: [[0, 1, 1], [1, 2, 1], [0, 2, 9]], start: 0, goal: 2, changes: 0 } },
  ],
  questions: [
    { q: 'How do I get the trip itself, not only the price?', a: 'Keep all rows of the table and write down for each entry with which train it was made. From the goal in the last row you then go back one row with each train. An entry that was only copied has no train, so go straight up there.' },
    { q: 'Can I stop before all rounds are done?', a: 'Yes, when a round changes nothing. Then one more train never helps, and all later rounds would look the same. With 99 allowed changes that often saves most of the work.' },
    { q: 'Would a breadth-first search do as well?', a: 'Yes, if it goes level by level, one level for each train, and keeps the lowest price for each town. It is nearly the same as the rounds, but it only looks at trains from towns whose price has changed.' },
    { q: 'What if she wants exactly that many changes?', a: 'Then do not copy the old list at the start of a round. Begin each new list with ∞ everywhere, so that every price in it uses one train more than the row above.' },
  ],
  related: ['shortest-path-with-negative-lengths', 'shortest-path-in-a-weighted-graph', 'shortest-paths-between-all-pairs'],
}
