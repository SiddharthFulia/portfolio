const NO_WAY = 1000000
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const ends = ([a, b]) => [a, b]
const plus = (x) => (x < 0 ? `- ${-x}` : `+ ${x}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const steps = (way) => way.slice(1).map((b, i) => [way[i], b])

export default {
  rank: 85,
  title: 'Shortest paths with negative lengths',
  known: ['Bellman-Ford algorithm', 'shortest path faster algorithm'],
  also: ['SPFA', 'negative edges', 'negative weights'],
  level: 'medium',
  tags: ['shortest path', 'graph', 'queue', 'dynamic programming'],
  topics: ['dijkstra-bellman', 'graphs', 'queues'],
  about: 'Uphill an electric car uses energy, downhill it gets some back. How little does it need to each place?',

  task: [
    'There are `n` places in the mountains, numbered from 0 to `n - 1`. A road `[a, b, energy]` leads from `a` to `b`, only in this direction, and `energy` says how much an electric car takes from its battery on it. Downhill the motor charges the battery, so the number can be negative.',
    'Return a list with the least energy the car needs from `start` to each place. A place that cannot be reached gets the value 1000000. No round trip brings in energy: the numbers along a circle of roads never add up to less than 0. The battery is large enough for every trip.',
  ],
  call: {
    name: 'leastEnergy',
    takes: {
      n: { type: 'int', label: 'Places', min: 1, max: 500, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (from, to, energy)', min: -1000, max: 1000, least: 0, upTo: 2500, most: 10 },
      start: { type: 'int', label: 'Start', min: 0, max: 499 },
    },
    gives: 'int[]',
    valid({ n, roads, start }) {
      if (roads.some((r) => r.length !== 3)) return 'Each road needs two places and its energy, such as [0, 3, -5].'
      const far = [start, ...roads.flatMap(ends)].find((x) => x < 0 || x >= n)
      if (far !== undefined) return `There is no place ${far}. With ${n} places the last one is ${n - 1}.`
      if (roads.some(([a, b]) => a === b)) return 'A road leads from one place to another one.'
      const need = Array(n).fill(0)
      for (let round = 0, changed = true; changed; round++) {
        if (round > n) return 'These roads hold a round trip that adds up to less than 0. No car can do that.'
        changed = false
        for (const [a, b, energy] of roads) if (need[a] + energy < need[b]) { need[b] = need[a] + energy; changed = true }
      }
    },
  },
  examples: [
    { in: { n: 6, roads: [[3, 4, -1], [2, 3, 2], [1, 4, 6], [1, 2, -4], [0, 1, 5], [0, 2, 3], [5, 3, -2]], start: 0 }, out: [0, 5, 1, 3, 2, 1000000], why: 'Straight to 2 the car needs 3. Over the pass at 1 it needs 5 first and gets 4 back, so only 1. From there 3 and 4 are cheaper too. No road leads to 5.' },
    { in: { n: 4, roads: [[0, 1, 4], [2, 3, -7]], start: 0 }, out: [0, 4, 1000000, 1000000], why: 'The road downhill from 2 to 3 is of no use, because the car never gets to 2.' },
    { in: { n: 3, roads: [[0, 1, 8], [1, 2, -8], [2, 0, 0]], start: 1 }, out: [-8, 0, -8], why: 'Down to 2 the battery gains 8, and it stays like that on the flat road to 0. The whole circle adds up to 0, which is allowed.' },
  ],
  limits: [
    { is: '1 to 500 places', so: 'Trying all routes is hopeless. Already with 20 places that are all joined there are more than 10¹⁶ of them.' },
    { is: '0 to 2,500 roads', so: 'With 499 rounds over all roads you make about 1.2 million small steps.' },
    { is: 'Energy from -1,000 to 1,000', met: ({ roads }) => roads.some((r) => r[2] === -1000) && roads.some((r) => r[2] === 1000), so: 'No route needs more than 499,000, so 1000000 can stand for “no way” without being taken for a real number.' },
  ],
  hints: [
    'Why is it wrong here to call a place finished as soon as it is the cheapest one left? Look at place 2 in the first example.',
    'If you know the best routes with one road, how do you get the best routes with at most two?',
    'How many roads can a best route have at most, if it never has a reason to come through a place twice?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'each arrow: a road and the energy it takes', directed: true }, need: { type: 'row', label: 'energy needed to each place' } },
    *steps({ n, roads, start }) {
      const nodes = nodesOf(n)
      const draw = (say, need, tone = {}, paths = {}) => ({ say, graph: { nodes, edges: roads, tone: { now: [start], ...tone }, paths }, need: { cells: need, tone } })
      yield draw('Roads lead in one direction. A positive number is energy used, a negative one is energy that comes back downhill.', nodes.map(() => ''))
      yield draw('From 0 straight to 2 the car uses 3.', ['', '', 3, '', '', ''], { pair: [2] }, { pair: [[0, 2]] })
      yield draw('Over 1 it first uses 5 and then gets 4 back: 5 - 4 = 1. That is less than 3.', ['', 5, 1, '', '', ''], { good: [1, 2] }, { good: [[0, 1], [1, 2]] })
      yield draw('So the first step may look bad and still be right. On to 3 and 4 it is 1 + 2 = 3 and 3 - 1 = 2.', ['', 5, 1, 3, 2, ''], { good: [1, 2, 3, 4] }, { good: [[0, 1], [1, 2], [2, 3], [3, 4]] })
      yield draw('The arrow between 5 and 3 leads away from 5. Nobody gets there, so 5 has no number.', ['', 5, 1, 3, 2, ''], { good: [1, 2, 3, 4], bad: [5] }, { bad: [[5, 3]] })
      yield draw('You are asked for the whole list. The start has 0, and in the answer ∞ is written as 1000000.', [0, 5, 1, 3, 2, Infinity], { good: [0, 1, 2, 3, 4], bad: [5] })
    },
  },
  cases: [
    { name: 'One place', in: { n: 1, roads: [], start: 0 } },
    { name: 'No road leaves the start', in: { n: 3, roads: [[1, 2, -3], [2, 0, -1]], start: 0 } },
    { name: 'Dear at first, cheap in the end', in: { n: 5, roads: [[0, 1, 1], [0, 2, 9], [2, 1, -9], [1, 3, 1], [3, 4, 1]], start: 0 } },
    { name: 'The roads in the worst order', in: { n: 6, roads: [[4, 5, 1], [3, 4, -2], [2, 3, 1], [1, 2, -2], [0, 1, 1]], start: 0 } },
    { name: 'Downhill behind a place out of reach', in: { n: 5, roads: [[0, 1, 1], [2, 3, -5], [3, 4, -5]], start: 0 } },
    { name: 'A circle that adds up to 0', in: { n: 4, roads: [[0, 1, 2], [1, 2, -3], [2, 0, 1], [2, 3, -1]], start: 0 } },
    { name: 'Only downhill', in: { n: 4, roads: [[3, 2, -1000], [2, 1, -1000], [1, 0, -1000]], start: 3 } },
    { name: 'As far up and down as possible', in: { n: 4, roads: [[2, 3, -1000], [1, 2, 1000], [0, 1, 1000], [0, 3, 1000]], start: 0 } },
    { name: 'Two roads side by side', in: { n: 3, roads: [[0, 1, 3], [0, 1, -2], [1, 2, 2], [1, 2, 6]], start: 0 } },
  ],
  large: [500],
  random(r, n = r.int(2, 6)) {
    // Heights: energy = friction + difference in height, so no circle can be below 0.
    const big = n > 7, height = r.ints(n, 0, big ? 300 : 7), roads = []
    const add = (a, b) => roads.push([a, b, r.int(0, big ? 700 : 4) + height[b] - height[a]])
    if (big) for (let i = 0; i < 5 * n; i++) { const a = r.int(0, n - 1); add(a, (a + r.int(1, n - 1)) % n) }
    else for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && roads.length < 9 && r.chance(0.42)) add(a, b)
    return { n, roads: r.shuffle(roads), start: r.int(0, n - 1) }
  },
  worst(n) {
    const roads = []
    for (let i = n - 1; i > 0; i--) roads.push([0, i, 0])
    for (let i = n - 2; i > 0; i--) roads.push([i, i + 1, -1])
    for (let i = 0; roads.length < 5 * n; i++) { const a = 1 + (i % (n - 1)); roads.push([a, (a * 7 + i) % a, 1000]) }
    return { n, roads, start: 0 }
  },

  approaches: [
    {
      id: 'every-route',
      name: 'Drive every route without repeats',
      time: 'O(n!)', space: 'O(n + m)',
      cost: 'If a road leads from every place to every other one, there is a route for each order of the places. With m roads they are listed by the place where they begin.',
      idea: [
        'Drive from the start along one road, from there along the next, and add up the energy. No place may be on the route twice. For each place, remember the smallest sum with which a route arrived there.',
        'When there is nothing new to drive to, go back one place and take the next road there.',
      ],
      right: 'A best route needs no place twice: the circle in between adds up to 0 or more, so leaving it out makes nothing worse. All routes without repeats are driven, and so the best one to each place is among them.',
      use: 'For a map with a handful of places, or to test a faster method against it.',
      views: { graph: { type: 'graph', label: 'the route to the place in focus', directed: true }, best: { type: 'row', label: 'least energy so far for each place' } },
      *steps({ n, roads, start }) {
        const out = nodesOf(n).map(() => []), nodes = nodesOf(n), best = Array(n).fill(NO_WAY), way = []
        for (const [a, b, energy] of roads) out[a].push([b, energy])
        let shown = 0
        const draw = (at, say, used, tone, line) => ({ at, say, vars: { used }, graph: { nodes, edges: roads, tone: { pair: way.slice(0, -1), ...tone }, paths: { [line]: steps(way) } }, best: { cells: best.map((x) => (x === NO_WAY ? Infinity : x)), tone } })
        function* go(place, used, energy) {
          const better = used < best[place], before = best[place]
          if (better) best[place] = used
          way.push(place)
          const told = way.length === 1 ? `The car stands at ${start} and has used 0.` : `On to ${place}: ${used - energy} ${plus(energy)} = ${used}. ${before === NO_WAY ? 'It is the first route that arrives there.' : better ? `That is less than ${before}.` : `That is not less than ${before}, but go on.`}`
          if (shown++ < 45) yield draw(way.length === 1 ? 'start' : 'go', told, used, better ? { good: [place] } : { bad: [place] }, 'pair')
          const fresh = out[place].filter(([other]) => !way.includes(other))
          for (const [other, e] of fresh) yield* go(other, used + e, e)
          if (shown++ < 45) yield draw('back', fresh.length ? `All roads from ${place} are tried. ${way.length > 1 ? `Go back to ${way.at(-2)}.` : 'Every route is driven.'}` : `No road leads from ${place} to a new place. ${way.length > 1 ? `Go back to ${way.at(-2)}.` : 'That was all.'}`, used, { now: [place] }, 'pair')
          way.pop()
        }
        yield* go(start, 0, 0)
        yield draw('end', best.includes(NO_WAY) ? `All routes are done. No route came to ${list(nodes.filter((x) => best[x] === NO_WAY))}, so 1000000 stays there.` : 'All routes are done. The list holds the smallest sum for each place.', 0, { good: nodes.filter((x) => best[x] < NO_WAY) }, 'pair')
        return best
      },
      code: {
        python: `
def least_energy(n, roads, start):
    out = [[] for _ in range(n)]
    for a, b, energy in roads:
        out[a].append((b, energy))
    best = [1000000] * n
    on_way = [False] * n

    def go(place, used):
        best[place] = min(best[place], used)     #@ go
        on_way[place] = True                     #@ go
        for other, energy in out[place]:         #@ go
            if not on_way[other]:                #@ go
                go(other, used + energy)         #@ go
        on_way[place] = False                    #@ back

    go(start, 0)                                 #@ start
    return best                                  #@ end
`,
        js: `
function leastEnergy(n, roads, start) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b, energy] of roads) out[a].push([b, energy]);
  const best = Array(n).fill(1000000);
  const onWay = Array(n).fill(false);

  function go(place, used) {
    best[place] = Math.min(best[place], used);   //@ go
    onWay[place] = true;                         //@ go
    for (const [other, energy] of out[place]) {  //@ go
      if (!onWay[other]) go(other, used + energy);   //@ go
    }
    onWay[place] = false;                        //@ back
  }

  go(start, 0);                                  //@ start
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> out;
  static int[] best;
  static boolean[] onWay;

  static int[] leastEnergy(int n, int[][] roads, int start) {
    out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] road : roads) out.get(road[0]).add(road);
    best = new int[n];
    Arrays.fill(best, 1000000);
    onWay = new boolean[n];

    go(start, 0);                                //@ start
    return best;                                 //@ end
  }

  private static void go(int place, int used) {
    best[place] = Math.min(best[place], used);   //@ go
    onWay[place] = true;                         //@ go
    for (int[] road : out.get(place)) {          //@ go
      if (!onWay[road[1]]) go(road[1], used + road[2]);   //@ go
    }
    onWay[place] = false;                        //@ back
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

struct Routes {
  vector<vector<pair<int, int>>> out;
  vector<int> best;
  vector<bool> onWay;

  void go(int place, int used) {
    best[place] = min(best[place], used);        //@ go
    onWay[place] = true;                         //@ go
    for (auto [other, energy] : out[place]) {    //@ go
      if (!onWay[other]) go(other, used + energy);   //@ go
    }
    onWay[place] = false;                        //@ back
  }
};

vector<int> leastEnergy(int n, const vector<vector<int>>& roads, int start) {
  Routes all;
  all.out.resize(n);
  for (const auto& road : roads) all.out[road[0]].push_back({road[1], road[2]});
  all.best.assign(n, 1000000);
  all.onWay.assign(n, false);

  all.go(start, 0);                              //@ start
  return all.best;                               //@ end
}
`,
      },
    },
    {
      id: 'rounds-over-all-roads',
      name: 'Go over all roads, up to n − 1 times',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'At most n - 1 rounds, and in each of them every one of the m roads is looked at once.',
      idea: [
        'This is the method of Bellman and Ford. The start has the energy 0, everything else is unknown. Look at each road: if its beginning is known, and driving on over it is cheaper than what its end has, write down the better number.',
        'Go over all roads again, because every better number can lead to more of them. After n - 1 rounds nothing can change any more, and often a round without a change comes much sooner.',
      ],
      right: 'After the first round every place has at most the energy of the best route with one road, after the second round of the best with two roads, and so on. As no circle is below 0, some best route has no place twice, and so it has n - 1 roads at most. Nowhere does it matter whether a single road is negative.',
      use: 'The standard as soon as negative lengths occur. It needs nothing but the list of roads, and one more round tells you whether the start can reach a circle below 0.',
      views: { graph: { type: 'graph', label: 'blue: the road that gave each place its number', directed: true }, need: { type: 'row', label: 'least energy so far for each place' } },
      *steps({ n, roads, start }) {
        const nodes = nodesOf(n), need = Array(n).fill(NO_WAY), by = Array(n).fill(null)
        need[start] = 0
        const draw = (at, say, vars, tone = {}, line = []) => ({ at, say, vars, graph: { nodes, edges: roads, tone, paths: { pair: by.filter(Boolean), good: line } }, need: { cells: need.map((x) => (x === NO_WAY ? Infinity : x)), tone } })
        yield draw('begin', `Place ${start} needs 0. For all others no route is known.`, {}, { good: [start] })
        for (let round = 1; round < n; round++) {
          let changed = false
          for (const [a, b, energy] of roads) {
            if (need[a] === NO_WAY || need[a] + energy >= need[b]) continue
            const before = need[b]
            need[b] = need[a] + energy
            by[b] = [a, b]
            changed = true
            yield draw('better', `Round ${round}, road ${a} to ${b}: ${need[a]} ${plus(energy)} = ${need[b]}, ${before === NO_WAY ? `the first number for ${b}` : `less than ${before}`}.`, { round }, { pair: [a], good: [b] }, [[a, b]])
          }
          yield draw(changed ? 'round' : ['round', 'stop'], changed ? `Round ${round} is done. ${round === n - 1 ? 'More rounds than this are never needed.' : 'Some numbers changed, so one more round.'}` : `Round ${round} changes nothing, so no later round can. Stop.`, { round })
          if (!changed) break
        }
        const none = nodes.filter((x) => need[x] === NO_WAY)
        yield draw('end', none.length ? `No route leads to ${list(none)}. In the answer that is 1000000.` : 'Every place has its least energy.', {}, { good: nodes.filter((x) => need[x] < NO_WAY), bad: none })
        return need
      },
      code: {
        python: `
def least_energy(n, roads, start):
    NO_WAY = 1000000
    need = [NO_WAY] * n                          #@ begin
    need[start] = 0                              #@ begin
    for _ in range(n - 1):
        changed = False
        for a, b, energy in roads:
            if need[a] != NO_WAY and need[a] + energy < need[b]:   #@ better
                need[b] = need[a] + energy       #@ better
                changed = True
        if not changed:                          #@ round
            break                                #@ stop
    return need                                  #@ end
`,
        js: `
function leastEnergy(n, roads, start) {
  const NO_WAY = 1000000;
  const need = Array(n).fill(NO_WAY);            //@ begin
  need[start] = 0;                               //@ begin
  for (let round = 1; round < n; round++) {
    let changed = false;
    for (const [a, b, energy] of roads) {
      if (need[a] !== NO_WAY && need[a] + energy < need[b]) {   //@ better
        need[b] = need[a] + energy;              //@ better
        changed = true;
      }
    }
    if (!changed) break;                         //@ round stop
  }
  return need;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] leastEnergy(int n, int[][] roads, int start) {
    final int NO_WAY = 1000000;
    int[] need = new int[n];
    Arrays.fill(need, NO_WAY);                   //@ begin
    need[start] = 0;                             //@ begin
    for (int round = 1; round < n; round++) {
      boolean changed = false;
      for (int[] road : roads) {
        int a = road[0], b = road[1], energy = road[2];
        if (need[a] != NO_WAY && need[a] + energy < need[b]) {   //@ better
          need[b] = need[a] + energy;            //@ better
          changed = true;
        }
      }
      if (!changed) break;                       //@ round stop
    }
    return need;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> leastEnergy(int n, const vector<vector<int>>& roads, int start) {
  const int NO_WAY = 1000000;
  vector<int> need(n, NO_WAY);                   //@ begin
  need[start] = 0;                               //@ begin
  for (int round = 1; round < n; round++) {
    bool changed = false;
    for (const auto& road : roads) {
      int a = road[0], b = road[1], energy = road[2];
      if (need[a] != NO_WAY && need[a] + energy < need[b]) {   //@ better
        need[b] = need[a] + energy;              //@ better
        changed = true;
      }
    }
    if (!changed) break;                         //@ round stop
  }
  return need;                                   //@ end
}
`,
      },
    },
    {
      id: 'only-what-changed',
      name: 'Look only at places that have changed',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'In the worst case a place gets into the queue n - 1 times, as many as the rounds before. On most maps it is only a few times. The JavaScript list keeps the places already taken, so there it can grow up to n · n entries.',
      idea: [
        'A road can only bring something new when the number of its beginning has just become smaller. So keep a queue of the places whose number changed, and look at nothing but the roads that leave them.',
        'Take the first place from the queue and go over its roads. Each place that gets a better number goes into the queue, unless it is waiting there already. When the queue is empty, no road can improve anything.',
      ],
      right: 'If some road could still improve its end, then its beginning has changed since that road was last looked at. But each place that changes goes into the queue, and it does not leave without its roads being looked at. So an empty queue means that all numbers are final. It does run empty, because no circle can make numbers smaller forever.',
      use: 'When there are many roads and only few of them matter at a time. If the map is built to be nasty it is no faster than the rounds, so do not rely on it.',
      views: { graph: { type: 'graph', label: 'blue: the road that gave each place its number', directed: true }, need: { type: 'row', label: 'least energy so far for each place' }, queue: { type: 'queue', label: 'places that changed' } },
      *steps({ n, roads, start }) {
        const out = nodesOf(n).map(() => []), nodes = nodesOf(n), need = Array(n).fill(NO_WAY), by = Array(n).fill(null), queue = [start]
        for (const [a, b, energy] of roads) out[a].push([b, energy])
        need[start] = 0
        const draw = (at, say, tone = {}, good = []) => ({ at, say, graph: { nodes, edges: roads, tone, paths: { pair: by.filter(Boolean), good } }, need: { cells: need.map((x) => (x === NO_WAY ? Infinity : x)), tone }, queue: { cells: queue, tone: { good: nodesOf(queue.length).filter((i) => tone.good?.includes(queue[i])) } } })
        yield draw('begin', `Place ${start} needs 0 and goes into the queue.`, { good: [start] })
        while (queue.length) {
          const place = queue.shift(), told = [], fresh = []
          for (const [other, energy] of out[place]) {
            if (need[place] + energy >= need[other]) continue
            need[other] = need[place] + energy
            by[other] = [place, other]
            const waits = queue.includes(other)
            if (!waits) queue.push(other)
            told.push(`${other} with ${need[place]} ${plus(energy)} = ${need[other]}${waits ? ' (waits already)' : ''}`)
            if (!fresh.includes(other)) fresh.push(other)
          }
          yield draw(fresh.length ? ['take', 'better'] : 'take', fresh.length ? `Take ${place}, it needs ${need[place]}. Better now: ${told.join(', ')}.` : `Take ${place}, it needs ${need[place]}. ${out[place].length ? 'Its roads make nothing better.' : 'No road leaves it.'}`, { now: [place], good: fresh }, fresh.map((x) => [place, x]))
        }
        const none = nodes.filter((x) => need[x] === NO_WAY)
        yield draw('end', `The queue is empty, so all numbers are final.${none.length ? ` ${list(none)} ${none.length === 1 ? 'was' : 'were'} never reached: 1000000.` : ''}`, { good: nodes.filter((x) => need[x] < NO_WAY), bad: none })
        return need
      },
      code: {
        python: `
from collections import deque

def least_energy(n, roads, start):
    out = [[] for _ in range(n)]
    for a, b, energy in roads:
        out[a].append((b, energy))

    need = [1000000] * n
    need[start] = 0                              #@ begin
    queue = deque([start])                       #@ begin
    waits = [False] * n
    while queue:
        place = queue.popleft()                  #@ take
        waits[place] = False                     #@ take
        for other, energy in out[place]:         #@ take
            if need[place] + energy < need[other]:   #@ better
                need[other] = need[place] + energy   #@ better
                if not waits[other]:             #@ better
                    waits[other] = True          #@ better
                    queue.append(other)          #@ better
    return need                                  #@ end
`,
        js: `
function leastEnergy(n, roads, start) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b, energy] of roads) out[a].push([b, energy]);

  const need = Array(n).fill(1000000);
  need[start] = 0;                               //@ begin
  const queue = [start];                         //@ begin
  const waits = Array(n).fill(false);
  for (const place of queue) {                   //@ take
    waits[place] = false;                        //@ take
    for (const [other, energy] of out[place]) {  //@ take
      if (need[place] + energy < need[other]) {  //@ better
        need[other] = need[place] + energy;      //@ better
        if (!waits[other]) {                     //@ better
          waits[other] = true;                   //@ better
          queue.push(other);                     //@ better
        }
      }
    }
  }
  return need;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] leastEnergy(int n, int[][] roads, int start) {
    List<List<int[]>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] road : roads) out.get(road[0]).add(road);

    int[] need = new int[n];
    Arrays.fill(need, 1000000);
    need[start] = 0;                             //@ begin
    Queue<Integer> queue = new ArrayDeque<>();
    queue.add(start);                            //@ begin
    boolean[] waits = new boolean[n];
    while (!queue.isEmpty()) {
      int place = queue.remove();                //@ take
      waits[place] = false;                      //@ take
      for (int[] road : out.get(place)) {        //@ take
        int other = road[1], energy = road[2];
        if (need[place] + energy < need[other]) {   //@ better
          need[other] = need[place] + energy;    //@ better
          if (!waits[other]) {                   //@ better
            waits[other] = true;                 //@ better
            queue.add(other);                    //@ better
          }
        }
      }
    }
    return need;                                 //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> leastEnergy(int n, const vector<vector<int>>& roads, int start) {
  vector<vector<pair<int, int>>> out(n);
  for (const auto& road : roads) out[road[0]].push_back({road[1], road[2]});

  vector<int> need(n, 1000000);
  need[start] = 0;                               //@ begin
  queue<int> changed;
  changed.push(start);                           //@ begin
  vector<bool> waits(n, false);
  while (!changed.empty()) {
    int place = changed.front();                 //@ take
    changed.pop();                               //@ take
    waits[place] = false;                        //@ take
    for (auto [other, energy] : out[place]) {    //@ take
      if (need[place] + energy < need[other]) {  //@ better
        need[other] = need[place] + energy;      //@ better
        if (!waits[other]) {                     //@ better
          waits[other] = true;                   //@ better
          changed.push(other);                   //@ better
        }
      }
    }
  }
  return need;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Calls the cheapest place left finished for good',
      js: `
function leastEnergy(n, roads, start) {
  const need = Array(n).fill(1000000), done = Array(n).fill(false);
  need[start] = 0;
  for (;;) {
    let place = -1;
    for (let i = 0; i < n; i++) if (!done[i] && need[i] < 1000000 && (place < 0 || need[i] < need[place])) place = i;
    if (place < 0) return need;
    done[place] = true;
    for (const [a, b, energy] of roads) if (a === place && !done[b]) need[b] = Math.min(need[b], need[a] + energy);
  }
}
`,
    },
    {
      name: 'Counts on from places that were never reached',
      js: `
function leastEnergy(n, roads, start) {
  const need = Array(n).fill(1000000);
  need[start] = 0;
  for (let round = 1; round < n; round++) {
    for (const [a, b, energy] of roads) if (need[a] + energy < need[b]) need[b] = need[a] + energy;
  }
  return need;
}
`,
    },
    {
      name: 'Goes over the roads a single time',
      js: `
function leastEnergy(n, roads, start) {
  const need = Array(n).fill(1000000);
  need[start] = 0;
  for (const [a, b, energy] of roads) if (need[a] < 1000000 && need[a] + energy < need[b]) need[b] = need[a] + energy;
  return need;
}
`,
    },
    {
      name: 'Drives each road in both directions',
      js: `
function leastEnergy(n, roads, start) {
  const need = Array(n).fill(1000000);
  need[start] = 0;
  for (let round = 1; round < n; round++) {
    for (const [a, b, energy] of roads) {
      if (need[a] < 1000000 && need[a] + energy < need[b]) need[b] = need[a] + energy;
      if (need[b] < 1000000 && need[b] + energy < need[a]) need[a] = need[b] + energy;
    }
  }
  return need;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the method for positive lengths', text: 'Always taking the cheapest place and calling it finished relies on roads never giving anything back. Here a dear place can lead downhill to a finished one, and its number would have to change again.', wrong: 'Calls the cheapest place left finished for good', shows: { n: 3, roads: [[0, 1, 2], [0, 2, 3], [2, 1, -2]], start: 0 } },
    { title: 'Counting on from the value for no way', text: '1000000 is a mark, not an amount of energy. If a road with -7 begins at such a place, its end would get 999993. Ask first whether the beginning was reached.', wrong: 'Counts on from places that were never reached', shows: { n: 3, roads: [[1, 2, -7]], start: 0 } },
    { title: 'Going over the roads only once', text: 'One round is enough only when the roads happen to stand in the right order. If a road comes before the one that leads to it, it has to be looked at again.', wrong: 'Goes over the roads a single time', shows: { n: 3, roads: [[1, 2, 1], [0, 1, 1]], start: 0 } },
    { title: 'Adding a number to make all roads positive', text: 'If you add 4 to every road, a route with three roads grows by 12 and one with a single road by 4. That changes which route is the best one.' },
    { title: 'Driving the roads backwards', text: 'A road that gives 4 back downhill does not do so uphill. Used in both directions it would even be a circle below 0.', wrong: 'Drives each road in both directions', shows: { n: 2, roads: [[0, 1, -4]], start: 0 } },
  ],
  questions: [
    { q: 'Why does Dijkstra fail with negative lengths?', a: 'It calls the nearest place finished because every other way is longer already and can only grow. With a negative road, a way that is longer now may still become shorter later, and nobody looks at the finished place again.' },
    { q: 'How do I notice a circle below 0?', a: 'Do one round more. If something still changes in round n, there is a route with n roads that is better than all shorter ones. It must come through some place twice, and the circle in between is below 0.' },
    { q: 'Why n - 1 rounds?', a: 'A route that visits every place at most once has at most n - 1 roads, and each round makes at least one more road of a best route right. If the roads stand in a lucky order, far fewer rounds are enough.' },
    { q: 'Is the queue really faster?', a: 'On most maps, yes, because only few places change at a time. There are maps on which each place comes into the queue again and again, though, and then it takes as long as the rounds.' },
    { q: 'Where do negative lengths come from in practice?', a: 'From everything that can also pay back: energy downhill, discounts on a route, or profits and costs in the same network. In exchange rates they appear when you turn products into sums with a logarithm.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'shortest-paths-between-all-pairs', 'towns-within-a-distance'],
}
