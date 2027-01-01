// How many rounds over all roads it takes until one changes nothing
function rounds(n, roads, start) {
  const distance = Array(n).fill(Infinity)
  distance[start] = 0
  for (let round = 1; ; round++) {
    let changed = false
    for (const [a, b, length] of roads) for (const [from, to] of [[a, b], [b, a]]) if (distance[from] + length < distance[to]) { distance[to] = distance[from] + length; changed = true }
    if (!changed || round === n - 1) return round
  }
}

export default {
  rank: 6,
  title: 'Shortest path with road lengths',
  known: ["Dijkstra's algorithm", 'single-source shortest path'],
  also: ['weighted graph'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['shortest path', 'graph', 'heap', 'greedy'],
  topics: ['dijkstra-bellman', 'graphs', 'heaps'],
  about: 'Find how far it is from one town to another when every road has its own length.',

  task: [
    'There are `n` towns, numbered from 0, and a list of `roads`. A road `[a, b, length]` can be used in both directions.',
    'Return the length of the shortest way from `start` to `goal`. If there is no way at all, return -1. No road has a negative length.',
  ],
  call: {
    name: 'shortestPath',
    takes: {
      n: { type: 'int', label: 'Towns', min: 1, max: 10000, most: 8 },
      roads: { type: 'int[][]', label: 'Roads', min: 0, max: 100000, least: 0, upTo: 20000, most: 13 },
      start: { type: 'int', label: 'Start', min: 0, max: 9999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 9999 },
    },
    gives: 'int',
    valid({ n, roads, start, goal }) {
      if (roads.some((r) => r.length !== 3)) return 'Each road needs two towns and a length, such as [0, 1, 5].'
      const far = [start, goal, ...roads.flatMap((r) => r.slice(0, 2))].find((x) => x >= n)
      if (far !== undefined) return `There is no town ${far}. With ${n} towns the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, roads: [[0, 1, 7], [0, 2, 3], [1, 2, 2], [1, 3, 4], [2, 4, 8], [3, 4, 1], [3, 5, 6], [4, 5, 3]], start: 0, goal: 5 }, out: 13, why: 'The way 0, 2, 1, 3, 4, 5 has the length 3 + 2 + 4 + 1 + 3 = 13. The way with fewer roads, 0, 2, 4, 5, takes 14.' },
    { in: { n: 4, roads: [[0, 1, 2], [2, 3, 1]], start: 0, goal: 3 }, out: -1, why: 'From 0 only town 1 can be reached.' },
    { in: { n: 3, roads: [[0, 1, 5], [0, 2, 1], [2, 1, 1]], start: 1, goal: 1 }, out: 0, why: 'You are there already.' },
  ],
  limits: [
    { is: '1 to 10,000 towns', so: 'There can be more ways between two towns than you could ever list.' },
    { is: '0 to 20,000 roads', so: 'All roads for each town would be 200 million steps. That may just pass in a fast language.' },
    { is: 'Each length between 0 and 100,000', so: 'The whole way stays below a billion and fits into a 32-bit number.' },
  ],
  hints: [
    'Write down for each town the best distance you know so far. When does a road improve one of them?',
    'Among all towns you know a way to, for which one can you be sure that no better way will turn up?',
    'The nearest one. Take it, look at its roads, and repeat. What hands out the nearest quickly, again and again?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'towns and roads' } },
    *steps({ n, roads, start, goal }) {
      const nodes = Array.from({ length: n }, (_, i) => i), draw = (say, vars, paths = {}, more = {}) => ({ say, vars, graph: { nodes, edges: roads, tone: { now: [start], kept: [goal], ...more }, paths } })
      yield draw(`${n} towns and the roads between them. The number on a road is its length.`, { start, goal })
      yield draw(`Wanted is the shortest way from ${start} to ${goal}. Roads can be used in both directions.`, { start, goal })
      yield draw('0, 2, 4, 5 takes only three roads: 3 + 8 + 3 = 14.', { start, goal, length: 14 }, { bad: [[0, 2], [2, 4], [4, 5]] })
      yield draw('0, 2, 1, 3, 4, 5 takes five roads, but 3 + 2 + 4 + 1 + 3 = 13.', { start, goal, length: 13 }, { good: [[0, 2], [2, 1], [1, 3], [3, 4], [4, 5]] })
      yield draw('How many roads it takes does not count, only the sum of their lengths.', { start, goal, length: 13 }, { good: [[0, 2], [2, 1], [1, 3], [3, 4], [4, 5]] })
      yield draw('Asked for is the length, 13. If there is no way at all, the answer is -1.', { start, goal, length: 13 }, { good: [[0, 2], [2, 1], [1, 3], [3, 4], [4, 5]] })
    },
  },
  cases: [
    { name: 'One town', in: { n: 1, roads: [], start: 0, goal: 0 } },
    { name: 'No roads', in: { n: 3, roads: [], start: 0, goal: 2 } },
    { name: 'Two roads between the same towns', in: { n: 2, roads: [[0, 1, 9], [1, 0, 4]], start: 0, goal: 1 } },
    { name: 'Roads of length 0', in: { n: 4, roads: [[0, 1, 0], [1, 2, 0], [2, 3, 0], [0, 3, 1]], start: 0, goal: 3 } },
    { name: 'Longest roads', in: { n: 3, roads: [[0, 1, 100000], [1, 2, 100000]], start: 2, goal: 0 } },
    { name: 'A better way found late', in: { n: 5, roads: [[0, 4, 50], [0, 1, 10], [1, 2, 10], [2, 3, 10], [3, 4, 10]], start: 0, goal: 4 } },
  ],
  large: [500, 10000],
  random(r, n = r.int(1, 7)) {
    if (n > 7) return { n, roads: r.list(2 * n, () => [r.int(0, n - 1), r.int(0, n - 1), r.int(0, 1000)]), start: 0, goal: n - 1 }
    const roads = []
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (roads.length < 11 && r.chance(0.5)) roads.push([a, b, r.int(0, 20)])
    return { n, roads, start: r.int(0, n - 1), goal: r.int(0, n - 1) }
  },
  worst: (n) => ({ n, roads: Array.from({ length: 2 * n }, (_, i) => (i < n - 1 ? [n - 2 - i, n - 1 - i, 1] : [(i * 17) % n, (i * 29 + 5) % n, 3 * n])), start: 0, goal: n - 1 }),

  approaches: [
    {
      id: 'relax-all',
      name: 'Try every road, again and again',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'With m roads: at most n − 1 rounds over all of them. It ends early when a round changes nothing.',
      idea: [
        'Give every town a distance: 0 for the start, endless for all others. Then go through all roads. If a town becomes nearer by using a road, write down the better distance.',
        'One improvement can make another possible, so repeat the round until nothing changes any more. In the worst case each round helps only one more town: 10,000 rounds over 20,000 roads are 200 million steps.',
      ],
      right: 'After k rounds the distance of each town is at most the length of the best way with k roads. A shortest way never visits a town twice, so it has at most n − 1 roads. After that many rounds everything is final.',
      use: 'Short, and it needs no heap. On one-way roads it even works with negative lengths, as long as no circle gets shorter each time around. Here each road goes both ways, so a single negative one would be such a circle: to and fro without end.',
      views: { graph: { type: 'graph', label: 'towns and roads' }, table: { type: 'grid', label: 'best distance so far' } },
      *steps({ n, roads, start, goal }) {
        const distance = Array(n).fill(Infinity), by = [], nodes = distance.map((_, i) => i)
        distance[start] = 0
        const draw = (at, say, vars, road, good) => ({
          at, say, vars,
          graph: { nodes, edges: roads, notes: distance, tone: { kept: [goal], now: road ? road.slice(0, 2) : [], good: good ?? [] }, paths: { kept: by.filter(Boolean), [good ? 'good' : 'now']: road ? [road.slice(0, 2)] : [] } },
          table: { rows: [distance], top: nodes, tone: { [good ? 'good' : 'now']: (good ?? (road ? road.slice(0, 2) : [])).map((c) => [0, c]) } },
        })
        yield draw('begin', `Town ${start} has the distance 0. All others are unknown.`, {})
        const turned = rounds(n, roads.slice().reverse(), start)
        for (let round = 1; round < n; round++) {
          let changed = false
          for (const road of roads) {
            const [a, b, length] = road
            let better = null
            for (const [from, to] of [[a, b], [b, a]]) if (distance[from] + length < distance[to]) better = [from, to]
            if (!better) continue
            const [from, to] = better, before = distance[to]
            distance[to] = distance[from] + length
            by[to] = [from, to]
            changed = true
            yield draw(from === a ? 'better' : 'back', `Round ${round}: to town ${to} by way of town ${from} it is ${distance[from]} + ${length} = ${distance[to]}, ${before === Infinity ? 'the first way there' : `less than ${before}`}.`, { round }, road, [to])
          }
          yield draw(changed ? 'round' : ['round', 'stop'], changed ? `Round ${round} is over. Something changed, so ${round + 1 < n ? 'go through all roads once more' : 'this was the last round that can be needed'}.` : `Round ${round} changed nothing. All distances are final.${turned > round ? ` The roads happened to stand in a good order. Read from the last to the first, they would need ${turned} rounds.` : ''}`, { round, changed })
          if (!changed) break
        }
        const answer = distance[goal] === Infinity ? -1 : distance[goal]
        yield draw('end', answer < 0 ? `Town ${goal} was never reached. The answer is -1.` : `The shortest way to town ${goal} has the length ${answer}.`, { answer })
        return answer
      },
      code: {
        python: `
def shortest_path(n, roads, start, goal):
    distance = [float("inf")] * n                    #@ begin
    distance[start] = 0                              #@ begin
    for _ in range(n - 1):
        changed = False
        for a, b, length in roads:
            if distance[a] + length < distance[b]:   #@ better
                distance[b] = distance[a] + length   #@ better
                changed = True
            if distance[b] + length < distance[a]:   #@ back
                distance[a] = distance[b] + length   #@ back
                changed = True
        if not changed:                              #@ round
            break                                    #@ stop
    return distance[goal] if distance[goal] < float("inf") else -1   #@ end
`,
        js: `
function shortestPath(n, roads, start, goal) {
  const distance = Array(n).fill(Infinity);          //@ begin
  distance[start] = 0;                               //@ begin
  for (let round = 1; round < n; round++) {
    let changed = false;
    for (const [a, b, length] of roads) {
      if (distance[a] + length < distance[b]) {      //@ better
        distance[b] = distance[a] + length;          //@ better
        changed = true;
      }
      if (distance[b] + length < distance[a]) {      //@ back
        distance[a] = distance[b] + length;          //@ back
        changed = true;
      }
    }
    if (!changed) break;                             //@ round stop
  }
  return distance[goal] < Infinity ? distance[goal] : -1;   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestPath(int n, int[][] roads, int start, int goal) {
    final int FAR = Integer.MAX_VALUE / 2;
    int[] distance = new int[n];
    Arrays.fill(distance, FAR);                      //@ begin
    distance[start] = 0;                             //@ begin
    for (int round = 1; round < n; round++) {
      boolean changed = false;
      for (int[] road : roads) {
        int a = road[0], b = road[1], length = road[2];
        if (distance[a] + length < distance[b]) {    //@ better
          distance[b] = distance[a] + length;        //@ better
          changed = true;
        }
        if (distance[b] + length < distance[a]) {    //@ back
          distance[a] = distance[b] + length;        //@ back
          changed = true;
        }
      }
      if (!changed) break;                           //@ round stop
    }
    return distance[goal] < FAR ? distance[goal] : -1;   //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

int shortestPath(int n, const vector<vector<int>>& roads, int start, int goal) {
  const int FAR = INT_MAX / 2;
  vector<int> distance(n, FAR);                      //@ begin
  distance[start] = 0;                               //@ begin
  for (int round = 1; round < n; round++) {
    bool changed = false;
    for (const auto& road : roads) {
      int a = road[0], b = road[1], length = road[2];
      if (distance[a] + length < distance[b]) {      //@ better
        distance[b] = distance[a] + length;          //@ better
        changed = true;
      }
      if (distance[b] + length < distance[a]) {      //@ back
        distance[a] = distance[b] + length;          //@ back
        changed = true;
      }
    }
    if (!changed) break;                             //@ round stop
  }
  return distance[goal] < FAR ? distance[goal] : -1; //@ end
}
`,
      },
    },
    {
      id: 'nearest-first',
      name: 'Always the nearest town first',
      time: 'O((n + m) log n)', space: 'O(n + m)',
      cost: 'Each road puts at most one entry per direction into the heap, and each entry costs a logarithm to put in and take out.',
      idea: [
        'Known as the algorithm of Dijkstra. Keep a heap of towns that can be reached, with the distance found so far. A heap always hands out its smallest entry, so out comes the nearest town. Its distance is final.',
        'Look at the roads that leave it. If a neighbour becomes nearer this way, write down the new distance and put the neighbour into the heap. Older entries of the same town stay there and are skipped when they come out.',
        'In the code `near` lists for each town the roads that leave it, each with the neighbour and the length. In the heap the distance stands before the town, because the heap compares by it.',
      ],
      right: 'When the nearest town comes out of the heap, any other way to it would first have to pass a town that is still waiting, and that one is at least as far away. Since no road is shorter than 0, such a way cannot be shorter.',
      use: 'The standard for maps and networks. As soon as the goal comes out of the heap you can stop.',
      views: { graph: { type: 'graph', label: 'towns and roads' }, waiting: { type: 'heap', label: 'heap: distance and town' } },
      *steps({ n, roads, start, goal }) {
        const near = Array.from({ length: n }, () => []), distance = Array(n).fill(Infinity), nodes = near.map((_, i) => i), heap = [], done = [], from = []
        for (const [a, b, length] of roads) { near[a].push([b, length]); near[b].push([a, length]) }
        const less = (x, y) => x[0] - y[0] || x[1] - y[1]
        const push = (x) => { heap.push(x); for (let i = heap.length - 1; i && less(heap[i], heap[(i - 1) >> 1]) < 0; i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]] }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let k = 2 * i + 1; if (k + 1 < heap.length && less(heap[k + 1], heap[k]) < 0) k++; if (k >= heap.length || less(heap[k], heap[i]) >= 0) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k } } return top }
        const wayTo = (x) => { const way = []; while (from[x] !== undefined) { way.push([from[x], x]); x = from[x] } return way }
        // The nearest of the other towns that wait, old entries left out
        const next = (town) => heap.filter(([d, x]) => x !== town && d === distance[x]).sort(less)[0]
        let told = false, seen
        const draw = (at, say, vars = {}, now, fresh = [], end, other) => ({
          at, say, vars,
          graph: { nodes, edges: roads, notes: distance, tone: { good: done, kept: other === undefined ? fresh : [other], now: now === undefined ? [] : [now] }, paths: { good: end ? wayTo(goal) : done.filter((x) => from[x] !== undefined).map((x) => [from[x], x]), now: fresh.map((x) => [now, x]) } },
          waiting: { cells: heap.map(([d, x]) => `${d}: ${x}`), tone: { kept: heap.map((_, i) => i).filter((i) => (fresh.includes(heap[i][1]) || heap[i][1] === other) && heap[i][0] === distance[heap[i][1]]) } },
        })
        distance[start] = 0
        push([0, start])
        yield draw('begin', `Town ${start} goes into the heap with the distance 0.`)
        while (heap.length) {
          const [d, town] = pop()
          if (d > distance[town]) { yield draw('old', `Out comes ${town} with ${d}. That is an old entry, ${distance[town]} is known. Skip it.`, { town, d }, town); continue }
          if (town === goal) {
            done.push(town)
            yield draw('goal', seen > d ? `Now the goal ${town} comes out, with ${d} and not with the ${seen} it was first seen with. Nothing that waits is nearer, so stop.` : `The goal ${town} comes out with ${d}. Nothing that waits is nearer, so this is final: stop.`, { town, d }, town, [], true)
            return d
          }
          // Say once why nothing better can come
          const wait = done.length && !told ? next(town) : undefined
          if (wait) {
            told = true
            yield draw('take', `${town} is the nearest with ${d}. A way over any other waiting town, such as ${wait[1]}, takes ${wait[0] === d ? `${d} as well` : `at least ${wait[0]} already`}. So ${d} is final.`, { town, d }, town, [], false, wait[1])
          }
          const fresh = []
          for (const [other, length] of near[town]) {
            if (d + length >= distance[other]) continue
            distance[other] = d + length
            from[other] = town
            push([d + length, other])
            if (!fresh.includes(other)) fresh.push(other)
          }
          yield draw([...(wait ? [] : ['take']), ...(fresh.length ? ['nearer'] : [])], `${wait ? `Follow the roads of ${town}.` : `${town} is the nearest, its distance ${d} is final.`} ${fresh.length ? `Nearer now: ${fresh.map((x) => `${x} with ${distance[x]}`).join(', ')}.` : 'It makes no other town nearer.'}`, { town, d }, town, fresh)
          done.push(town)
          if (seen === undefined && fresh.includes(goal)) {
            seen = distance[goal]
            const nearer = next(goal)
            yield draw([], `The goal ${goal} is in sight with ${seen}. ${nearer?.[0] < seen ? `Do not stop yet: that is only the first way found. Town ${nearer[1]} waits with ${nearer[0]}, and a shorter way may lead over it.` : 'It is final only when it comes out of the heap.'}`, {}, goal, [], false, nearer?.[0] < seen ? nearer[1] : undefined)
          }
        }
        yield draw('none', `The heap is empty and ${goal} never came out. There is no way, the answer is -1.`)
        return -1
      },
      code: {
        python: `
import heapq

def shortest_path(n, roads, start, goal):
    near = [[] for _ in range(n)]
    for a, b, length in roads:
        near[a].append((b, length))
        near[b].append((a, length))

    distance = [float("inf")] * n                    #@ begin
    distance[start] = 0                              #@ begin
    waiting = [(0, start)]                           #@ begin
    while waiting:
        d, town = heapq.heappop(waiting)             #@ take
        if town == goal:                             #@ goal
            return d                                 #@ goal
        if d > distance[town]:                       #@ old
            continue                                 #@ old
        for other, length in near[town]:             #@ take
            if d + length < distance[other]:         #@ take
                distance[other] = d + length         #@ nearer
                heapq.heappush(waiting, (d + length, other))   #@ nearer
    return -1                                        #@ none
`,
        js: `
function shortestPath(n, roads, start, goal) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }

  const distance = Array(n).fill(Infinity);          //@ begin
  distance[start] = 0;                               //@ begin
  const waiting = [[0, start]];                      //@ begin
  while (waiting.length > 0) {
    const [d, town] = takeSmallest(waiting);         //@ take
    if (town === goal) return d;                     //@ goal
    if (d > distance[town]) continue;                //@ old
    for (const [other, length] of near[town]) {      //@ take
      if (d + length < distance[other]) {            //@ take
        distance[other] = d + length;                //@ nearer
        add(waiting, [d + length, other]);           //@ nearer
      }
    }
  }
  return -1;                                         //@ none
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
  static int shortestPath(int n, int[][] roads, int start, int goal) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] road : roads) {
      near.get(road[0]).add(new int[] {road[1], road[2]});
      near.get(road[1]).add(new int[] {road[0], road[2]});
    }

    int[] distance = new int[n];
    Arrays.fill(distance, Integer.MAX_VALUE);                    //@ begin
    distance[start] = 0;                                         //@ begin
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, start});                           //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();                               //@ take
      int d = next[0], town = next[1];                           //@ take
      if (town == goal) return d;                                //@ goal
      if (d > distance[town]) continue;                          //@ old
      for (int[] road : near.get(town)) {                        //@ take
        int other = road[0], length = road[1];
        if (d + length < distance[other]) {                      //@ take
          distance[other] = d + length;                          //@ nearer
          waiting.add(new int[] {d + length, other});            //@ nearer
        }
      }
    }
    return -1;                                                   //@ none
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

int shortestPath(int n, const vector<vector<int>>& roads, int start, int goal) {
  vector<vector<pair<int, int>>> near(n);
  for (const auto& road : roads) {
    near[road[0]].push_back({road[1], road[2]});
    near[road[1]].push_back({road[0], road[2]});
  }

  vector<int> distance(n, INT_MAX);                              //@ begin
  distance[start] = 0;                                           //@ begin
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> waiting;
  waiting.push({0, start});                                      //@ begin
  while (!waiting.empty()) {
    auto [d, town] = waiting.top();                              //@ take
    waiting.pop();                                               //@ take
    if (town == goal) return d;                                  //@ goal
    if (d > distance[town]) continue;                            //@ old
    for (auto [other, length] : near[town]) {                    //@ take
      if (d + length < distance[other]) {                        //@ take
        distance[other] = d + length;                            //@ nearer
        waiting.push({d + length, other});                       //@ nearer
      }
    }
  }
  return -1;                                                     //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the way with the fewest roads',
      js: `
function shortestPath(n, roads, start, goal) {
  const next = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) { next[a].push([b, length]); next[b].push([a, length]); }
  const far = Array(n).fill(-1), queue = [start];
  far[start] = 0;
  for (const town of queue) for (const [other, length] of next[town]) {
    if (far[other] < 0) { far[other] = far[town] + length; queue.push(other); }
  }
  return far[goal];
}
`,
    },
    {
      name: 'Enters each road in one direction only',
      js: `
function shortestPath(n, roads, start, goal) {
  const far = Array(n).fill(Infinity);
  far[start] = 0;
  for (let round = 1, changed = true; changed && round < n; round++) {
    changed = false;
    for (const [a, b, length] of roads) if (far[a] + length < far[b]) { far[b] = far[a] + length; changed = true; }
  }
  return far[goal] === Infinity ? -1 : far[goal];
}
`,
    },
    {
      name: 'Stops when the goal is first seen',
      js: `
function shortestPath(n, roads, start, goal) {
  if (start === goal) return 0;
  const next = Array.from({ length: n }, () => []);
  for (const [a, b, length] of roads) { next[a].push([b, length]); next[b].push([a, length]); }
  const far = Array(n).fill(Infinity), done = Array(n).fill(false);
  far[start] = 0;
  for (;;) {
    let town = -1;
    for (let i = 0; i < n; i++) if (!done[i] && far[i] < Infinity && (town < 0 || far[i] < far[town])) town = i;
    if (town < 0) return -1;
    done[town] = true;
    for (const [other, length] of next[town]) {
      if (other === goal) return far[town] + length;
      far[other] = Math.min(far[other], far[town] + length);
    }
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when the goal is first seen', text: 'The first way to the goal need not be the shortest. Its distance is final only when it comes out of the heap, not when it is put in.', wrong: 'Stops when the goal is first seen', shows: { n: 3, roads: [[0, 1, 9], [0, 2, 1], [2, 1, 1]], start: 0, goal: 1 } },
    { title: 'Using it with negative lengths', text: 'Taking the nearest town first relies on roads never making a way shorter. On one-way roads with negative lengths use the rounds over all roads instead. A negative road that goes both ways has no shortest way at all: each time to and fro gets shorter.' },
    { title: 'Entering roads in one direction only', text: 'These roads work both ways, so each belongs into the lists of both towns.', wrong: 'Enters each road in one direction only', shows: { n: 2, roads: [[1, 0, 4]], start: 0, goal: 1 } },
    { title: 'Adding to an endless distance', text: 'In Java and C++ the largest number plus a length runs over and becomes negative. Use half of it as endless, or check first.' },
  ],
  questions: [
    { q: 'Why not just count the roads?', a: 'Counting roads finds the way with the fewest roads, which breadth-first search does. When lengths differ, a way with more roads can be shorter, as in the first example.' },
    { q: 'How do I get the way itself?', a: 'Remember for each town from which one its best distance came. At the goal, follow these notes back to the start and turn the list around.' },
    { q: 'What is different about A*?', a: 'It takes the town whose distance plus a guess of the rest is smallest, for example the straight line to the goal. If the guess is never too large, the answer stays right and fewer towns are looked at.' },
    { q: 'What if I need the distances between all pairs of towns?', a: 'Run this once from every town, or use the method of Floyd and Warshall, which is three short loops and good for up to a few hundred towns.' },
  ],
  related: ['count-connected-groups', 'level-order-of-a-tree'],
}
