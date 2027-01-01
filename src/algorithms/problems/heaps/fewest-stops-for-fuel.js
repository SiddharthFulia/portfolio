const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const stopsOf = (n) => `${n} ${n === 1 ? 'stop' : 'stops'}`
// One column for each station. `tone` names stations by number
const table = (stations, tone = {}) => ({ rows: stations.length ? [stations.map((s) => s[0]), stations.map((s) => s[1])] : [], left: stations.length ? ['at km', 'fuel'] : [], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((i) => [[0, i], [1, i]])])) })
const road = (goal, stations, reach, tone = {}) => ({ from: 0, to: goal, points: stations.map((s) => s[0]), at: reach > goal ? { 'reach →': goal, goal } : { reach, goal }, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => stations[i][0])])) })
const above = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1])
function put(heap, x) {
  let i = heap.push(x) - 1
  while (i && above(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && above(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
const TABLE = { type: 'grid', label: 'stations' }
const ROAD = { type: 'line', label: 'the road, a dot for each station' }

export default {
  rank: 563,
  title: 'Fewest stops for fuel',
  also: ['minimum number of refueling stops', 'gas stations on the way'],
  level: 'hard',
  sections: ['dp-sequences', 'greedy'],
  tags: ['heap', 'greedy', 'dynamic programming', 'recursion'],
  topics: ['heaps', 'greedy-knapsack'],
  about: 'The petrol stations along a road hold different amounts of fuel. Reach the goal with as few stops as possible.',

  task: [
    'An old bus drives along a lonely road to a goal at kilometre `goal`. It starts at 0 with fuel for `start` kilometres. Station i stands at kilometre `stations[i][0]`, in the order of the road, and has only a little left: fuel for `stations[i][1]` kilometres.',
    'Whoever stops takes **all** that is there, and the tank has room for any amount. The bus may arrive with an empty tank, at a station and at the goal too. Return the smallest number of stops with which it gets to the goal, or -1 if it cannot get there at all.',
  ],
  call: {
    name: 'fewestStops',
    takes: {
      goal: { type: 'int', label: 'Goal at km', min: 1, max: 1000000, most: 200 },
      start: { type: 'int', label: 'Fuel at start', min: 1, max: 1000000, most: 200 },
      stations: { type: 'int[][]', label: 'Place and fuel of each station', min: 1, max: 1000000, least: 0, upTo: 5000, most: 7 },
    },
    gives: 'int',
    valid({ goal, stations }) {
      const odd = stations.findIndex((s) => s.length !== 2), row = stations.findIndex((s, i) => i && s[0] <= stations[i - 1][0]), far = stations.findIndex((s) => s[0] >= goal), full = stations.findIndex((s) => s[1] > 10000)
      if (odd >= 0) return `Station ${odd} has to be two numbers, place and fuel.`
      if (row >= 0) return `The stations have to stand in the order of the road, but station ${row} does not come after the one before it.`
      if (far >= 0) return `Station ${far} is not before the goal at ${goal}.`
      return full >= 0 ? `Station ${full} has fuel for ${stations[full][1]} km. At most 10,000 are allowed.` : undefined
    },
  },
  examples: [
    { in: { goal: 36, start: 10, stations: [[4, 12], [8, 6], [15, 3], [20, 5], [27, 9]] }, out: 3, why: 'Stop at 4, 8 and 27: 10 + 12 + 6 + 9 = 37. With two stops the bus gets to km 28 at most.' },
    { in: { goal: 30, start: 10, stations: [[5, 4], [10, 20], [25, 40]] }, out: 1, why: 'The stop at 10 is enough. The tank is empty on arrival there, and again at the goal. Both are allowed.' },
    { in: { goal: 50, start: 8, stations: [[3, 5], [15, 60]] }, out: -1, why: 'Even with the 5 from the first station the tank is empty at 13, and the next fuel is at 15.' },
  ],
  limits: [
    { is: '0 to 5,000 stations', so: 'Stop or drive past at each one: with 5,000 stations there are more plans than anybody can count.' },
    { is: 'Goal and fuel at the start up to 1,000,000', so: 'The fuel at the start may be enough for the whole way. Then the answer is 0.', met: ({ goal, start }) => goal === 1000000 && start >= goal },
    { is: 'Each station has fuel for 1 to 10,000 km', so: 'All together that is at most 50 million, so an ordinary whole number is enough.', met: ({ stations }) => stations.some((s) => s[1] === 10000) },
  ],
  hints: [
    'As the tank has no limit, it does not matter when the fuel is taken. Only the sum counts, and that you get to each station where you stop.',
    'Is it necessary to decide at the station whether you stop there? What if you just drove on and thought about it later?',
    'Write down the fuel of each station you drive past. When the tank is empty, one of them should have been a stop. Which one is the best, and what do you have to keep it in to find it quickly?',
  ],
  asks: {
    views: { stations: TABLE, road: ROAD },
    *steps({ goal, start, stations }) {
      const draw = (say, reach, tone = {}) => ({ say, vars: { reach }, stations: table(stations, tone), road: road(goal, stations, reach, tone) })
      yield draw('The goal is at km 36. The tank lasts for 10 km, and five stations stand along the road.', start)
      yield draw('At km 4 there is fuel for 12 km. Whoever stops takes all of it, so the tank lasts until km 22 instead of 10.', 22, { good: [0] })
      yield draw('Without any stop the bus is stuck at km 10. The next station is at 15, and nobody can walk there.', 10, { bad: [2] })
      yield draw('Stopping everywhere is allowed and goes far enough: 10 + 12 + 6 + 3 + 5 + 9 = 45. But that is five stops.', 45, { good: range(0, 5) })
      yield draw('Three stops do as well: 10 + 12 + 6 + 9 = 37. With two it is not possible, so the answer is 3.', 37, { good: [0, 1, 4] })
    },
  },
  cases: [
    { name: 'No stations, enough fuel', in: { goal: 1000000, start: 1000000, stations: [] } },
    { name: 'No stations, too little fuel', in: { goal: 9, start: 8, stations: [] } },
    { name: 'No stop needed', in: { goal: 12, start: 20, stations: [[3, 9], [7, 9]] } },
    { name: 'The tank is empty on arrival, each time', in: { goal: 14, start: 3, stations: [[3, 4], [7, 2], [9, 5]] } },
    { name: 'Two of four are just enough', in: { goal: 32, start: 12, stations: [[2, 9], [5, 7], [9, 11], [11, 1]] } },
    { name: 'One gap is too wide', in: { goal: 40, start: 5, stations: [[2, 4], [5, 3], [13, 99]] } },
    { name: 'A large one that comes too late', in: { goal: 30, start: 6, stations: [[2, 3], [4, 5], [6, 4], [16, 20]] } },
    { name: 'All hold the same', in: { goal: 25, start: 5, stations: [[5, 5], [7, 5], [10, 5], [15, 5], [18, 5]] } },
    { name: 'Many small ones for one gap', in: { goal: 36, start: 9, stations: [[1, 3], [2, 6], [3, 5], [4, 8], [5, 9], [6, 1], [7, 4], [8, 10]] } },
    { name: 'Large numbers', in: { goal: 1000000, start: 975000, stations: [[10, 10000], [20, 9999], [30, 10000], [40, 5000]] } },
    { name: 'The shortest way', in: { goal: 1, start: 1, stations: [] } },
    { name: 'One litre is missing at the very end', in: { goal: 1000000, start: 999999, stations: [[999999, 1]] } },
  ],
  large: [1000, 5000],
  random(r, n) {
    const make = (count, step, high, tank) => { let at = 0; const stations = r.list(count, () => [at += r.int(1, step), r.int(1, high)]); return { goal: at + r.int(1, step), start: tank, stations } }
    return n ? make(n, 20, 60, 300) : make(r.int(0, 7), r.pick([4, 9]), r.pick([6, 14]), r.int(1, 10))
  },
  worst: (n) => ({ goal: 11 * n + 1, start: 10 * n, stations: range(0, n).map((i) => [i + 1, 1 + (i % 2)]) }),

  approaches: [
    {
      id: 'stop-or-drive-past',
      name: 'Try both at every station',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'At each station the plans split into two. With 20 stations that can be a million plans, with 30 a billion.',
      idea: [
        'At each station there are two ways to go on: stop and take the fuel, or drive past. Follow the first one to its end, then come back and follow the other.',
        'A plan ends when the tank lasts to the goal, or when the next station is too far away. It may also be left early, when it already has as many stops as the best plan found so far.',
      ],
      right: 'Every plan is a list of yes and no, one for each station, and both answers are tried everywhere. Only plans are left out that are stuck or that cannot have fewer stops than one already found. So the smallest number is among the rest.',
      use: 'To check a quicker solution with short roads, and as the starting point for the table: many plans differ only in things that no longer matter.',
      views: { stations: TABLE, road: ROAD },
      *steps({ goal, start, stations }) {
        const n = stations.length, taken = [], past = []
        let best = n + 1, plan = []
        const draw = (at, say, reach, tone = {}, stops = taken.length) => ({ at, say, vars: { reach, stops, best: best > n ? '–' : best }, stations: table(stations, { good: taken, gone: past, ...tone }), road: road(goal, stations, reach, { good: taken, gone: past, ...tone }) })
        function* drive(i, reach) {
          const stops = taken.length
          if (stops >= best) { yield draw('leave', `This plan has ${stopsOf(stops)} already, and one with ${best} is known. It cannot be better, so leave it.`, reach); return }
          if (reach >= goal) { best = stops; plan = [...taken]; yield draw('goal', `The tank lasts until km ${reach}, that is enough for the goal. ${stops ? `A plan with ${stopsOf(stops)} is found` : 'No stop is needed'}, the best so far.`, reach); return }
          if (i === n || stations[i][0] > reach) { yield draw('stuck', `The tank is empty at km ${reach}, ${i < n ? `and the next station is at ${stations[i][0]}` : `and the goal is at ${goal}`}. This plan is stuck, go back.`, reach, i < n ? { bad: [i] } : {}); return }
          const [place, fuel] = stations[i]
          taken.push(i)
          yield draw('stop', `Km ${place}: stop and take fuel for ${fuel} km. The tank lasts until ${reach + fuel} then.`, reach + fuel, { good: taken.slice(0, -1), now: [i] })
          yield* drive(i + 1, reach + fuel)
          taken.pop()
          past.push(i)
          yield draw('past', `Back at km ${place}, now the other way: drive past. The tank still lasts until ${reach}.`, reach, { gone: past.slice(0, -1), now: [i] })
          yield* drive(i + 1, reach)
          past.pop()
        }
        yield draw('begin', `The bus has fuel for ${start} km. At each station there are two ways to go on, try them all.`, start)
        yield* drive(0, start)
        yield draw('end', best > n ? 'All plans are tried, and none gets to the goal. The answer is -1.' : `All plans are tried. The best one has ${stopsOf(best)}${best ? `, at km ${words(plan.map((i) => stations[i][0]))}` : ''}.`, start + plan.reduce((sum, i) => sum + stations[i][1], 0), { good: plan }, plan.length)
        return best > n ? -1 : best
      },
      code: {
        python: `
def fewest_stops(goal, start, stations):
    n = len(stations)
    best = n + 1                                          #@ begin

    def drive(i, reach, stops):
        nonlocal best
        if stops >= best:                                 #@ leave
            return                                        #@ leave
        if reach >= goal:                                 #@ goal
            best = stops                                  #@ goal
            return
        if i == n or stations[i][0] > reach:              #@ stuck
            return                                        #@ stuck
        drive(i + 1, reach + stations[i][1], stops + 1)   #@ stop
        drive(i + 1, reach, stops)                        #@ past

    drive(0, start, 0)
    return -1 if best > n else best                       #@ end
`,
        js: `
function fewestStops(goal, start, stations) {
  const n = stations.length;
  let best = n + 1;                                       //@ begin

  function drive(i, reach, stops) {
    if (stops >= best) return;                            //@ leave
    if (reach >= goal) {                                  //@ goal
      best = stops;                                       //@ goal
      return;
    }
    if (i === n || stations[i][0] > reach) return;        //@ stuck
    drive(i + 1, reach + stations[i][1], stops + 1);      //@ stop
    drive(i + 1, reach, stops);                           //@ past
  }

  drive(0, start, 0);
  return best > n ? -1 : best;                            //@ end
}
`,
        java: `
class Solution {
  static int best;

  static int fewestStops(int goal, int start, int[][] stations) {
    best = stations.length + 1;                           //@ begin
    drive(0, start, 0, goal, stations);
    return best > stations.length ? -1 : best;            //@ end
  }

  static void drive(int i, int reach, int stops, int goal, int[][] stations) {
    if (stops >= best) return;                            //@ leave
    if (reach >= goal) {                                  //@ goal
      best = stops;                                       //@ goal
      return;
    }
    if (i == stations.length || stations[i][0] > reach) return;        //@ stuck
    drive(i + 1, reach + stations[i][1], stops + 1, goal, stations);   //@ stop
    drive(i + 1, reach, stops, goal, stations);           //@ past
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void drive(int i, int reach, int stops, int goal, const vector<vector<int>>& stations,
           int& best) {
  if (stops >= best) return;                              //@ leave
  if (reach >= goal) {                                    //@ goal
    best = stops;                                         //@ goal
    return;
  }
  if (i == (int)stations.size() || stations[i][0] > reach) return;     //@ stuck
  drive(i + 1, reach + stations[i][1], stops + 1, goal, stations, best);  //@ stop
  drive(i + 1, reach, stops, goal, stations, best);       //@ past
}

int fewestStops(int goal, int start, const vector<vector<int>>& stations) {
  int n = stations.size(), best = n + 1;                  //@ begin
  drive(0, start, 0, goal, stations, best);
  return best > n ? -1 : best;                            //@ end
}
`,
      },
    },
    {
      id: 'farthest-with-each-number',
      name: 'Table: how far with 0, 1, 2 … stops',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n stations go through up to n numbers of stops. With 5,000 stations that is about 12 million small steps.',
      idea: [
        'Take two plans that stand at the same station with the same number of stops. The one whose tank lasts longer can do all that the other can. So keep only one number for each number of stops: the **farthest** kilometre that can be reached with it.',
        'Go through the stations in the order of the road. If the farthest place with j stops is not before the station, the bus can get there and stop. Then j + 1 stops reach that far plus the new fuel, and if this is more than before, write it down. At the end look for the first number of stops that reaches the goal.',
      ],
      right: 'After each station the table is right for the road up to there: a best plan with j + 1 stops either does not stop at this station, then its value is in the table already, or it does, and then the part before is a plan with j stops, of which only the farthest matters. The numbers are gone through from large to small, so nobody stops twice at the same station.',
      use: 'If a stop costs something else, such as money, or if the tank has a limit, this way can still be changed to fit. The next one cannot.',
      views: { stations: TABLE, reach: { type: 'row', label: 'farthest km with 0, 1, 2 … stops' } },
      *steps({ goal, start, stations }) {
        const n = stations.length, reach = [start, ...Array(n).fill(-1)]
        const draw = (at, say, i, tone = {}, vars = {}) => ({ at, say, vars, stations: table(stations, { gone: range(0, i ?? 0), now: i < n ? [i] : [] }), reach: { cells: reach.map((x) => (x < 0 ? '–' : x)), tone } })
        yield draw('begin', `With 0 stops the bus gets to km ${start}. For more stops nothing is known yet.`, 0, { now: [0] })
        for (let i = 0; i < n; i++) {
          const [place, fuel] = stations[i], can = range(0, i + 1).filter((j) => reach[j] >= place)
          if (!can.length) { yield draw('look', `The station at ${place} is out of reach for every number of stops. So it cannot be used, nor any after it.`, i, {}, { place, fuel }); continue }
          yield draw('look', `The station at km ${place} has ${fuel}. ${can.length === 1 ? 'Only a plan' : 'Plans'} with ${can.length > 1 ? stopsOf(words(can)) : stopsOf(can[0])} ${can.length > 1 ? 'get' : 'gets'} there: ${can.length > 1 ? 'they last' : 'it lasts'} until ${words(can.map((j) => reach[j]))}.`, i, { pair: can }, { place, fuel })
          const better = []
          for (let j = i; j >= 0; j--) if (reach[j] >= place && reach[j] + fuel > reach[j + 1]) { reach[j + 1] = reach[j] + fuel; better.unshift(j + 1) }
          yield draw('add', `Stop here too, and each gets ${fuel} km further with one stop more. ${better.length ? `New in the table: ${words(better.map((j) => `${reach[j]} with ${stopsOf(j)}`))}.` : 'But all of that is not farther than what is in the table.'}`, i, { now: better }, { place, fuel })
        }
        const stops = reach.findIndex((x) => x >= goal)
        if (stops < 0) yield draw('none', `No number of stops reaches km ${goal}. The answer is -1.`, n, { bad: range(0, n + 1) })
        else yield draw('find', `The first number that reaches the goal at ${goal} is ${stopsOf(stops)}, with ${reach[stops]} km. That is the answer.`, n, { gone: range(0, stops), good: [stops] })
        return stops
      },
      code: {
        python: `
def fewest_stops(goal, start, stations):
    n = len(stations)
    reach = [start] + [-1] * n                            #@ begin
    for i, (place, fuel) in enumerate(stations):
        for j in range(i, -1, -1):
            if reach[j] >= place:                         #@ look
                reach[j + 1] = max(reach[j + 1], reach[j] + fuel)      #@ add
    for stops in range(n + 1):
        if reach[stops] >= goal:                          #@ find
            return stops                                  #@ find
    return -1                                             #@ none
`,
        js: `
function fewestStops(goal, start, stations) {
  const n = stations.length;
  const reach = new Array(n + 1).fill(-1);                //@ begin
  reach[0] = start;                                       //@ begin
  for (let i = 0; i < n; i++) {
    const [place, fuel] = stations[i];
    for (let j = i; j >= 0; j--) {
      if (reach[j] >= place) {                            //@ look
        reach[j + 1] = Math.max(reach[j + 1], reach[j] + fuel);        //@ add
      }
    }
  }
  for (let stops = 0; stops <= n; stops++) {
    if (reach[stops] >= goal) return stops;               //@ find
  }
  return -1;                                              //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestStops(int goal, int start, int[][] stations) {
    int n = stations.length;
    int[] reach = new int[n + 1];
    Arrays.fill(reach, -1);                               //@ begin
    reach[0] = start;                                     //@ begin
    for (int i = 0; i < n; i++) {
      int place = stations[i][0], fuel = stations[i][1];
      for (int j = i; j >= 0; j--) {
        if (reach[j] >= place) {                          //@ look
          reach[j + 1] = Math.max(reach[j + 1], reach[j] + fuel);      //@ add
        }
      }
    }
    for (int stops = 0; stops <= n; stops++) {
      if (reach[stops] >= goal) return stops;             //@ find
    }
    return -1;                                            //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestStops(int goal, int start, const vector<vector<int>>& stations) {
  int n = stations.size();
  vector<int> reach(n + 1, -1);                           //@ begin
  reach[0] = start;                                       //@ begin
  for (int i = 0; i < n; i++) {
    int place = stations[i][0], fuel = stations[i][1];
    for (int j = i; j >= 0; j--) {
      if (reach[j] >= place) {                            //@ look
        reach[j + 1] = max(reach[j + 1], reach[j] + fuel);             //@ add
      }
    }
  }
  for (int stops = 0; stops <= n; stops++) {
    if (reach[stops] >= goal) return stops;               //@ find
  }
  return -1;                                              //@ none
}
`,
      },
    },
    {
      id: 'take-it-back-when-empty',
      name: 'Drive past, and stop there after all when empty',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each station goes into the heap once and comes out at most once, each time for about log n steps.',
      idea: [
        'Do not decide at the station. Drive past, but write its fuel on a list. When the tank is empty before the next station, one of the stations behind you should have been a stop. Take back the decision for the one with the **most** fuel, as if you had stopped there. The tank would have been fuller from then on, so everything up to here stays right.',
        'So only the largest fuel on the list is ever needed, and a **heap** with the largest on top gives just that. If the list is empty as well, no plan gets further, and the answer is -1.',
      ],
      right: [
        'A stop is added only when the tank does not reach the next station or the goal. So with the stops chosen before, no plan could go on, and one more is necessary.',
        'Among those that can be added, the largest is the best choice: it lasts farthest, and all the others stay on the list for later. After j stops the bus is therefore as far as any plan with j stops can be. The first time this reaches the goal, j is the smallest number.',
      ],
      use: 'Whenever a choice may be made later than it seems: first let it pass, and take back the most useful one when you need it.',
      views: { stations: TABLE, road: ROAD, heap: { type: 'heap', label: 'fuel driven past, the most on top' } },
      *steps({ goal, start, stations }) {
        const n = stations.length, heap = [], taken = []
        let reach = start, i = 0
        const left = () => heap.map((x) => x[1])
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { reach, stops: taken.length }, stations: table(stations, { good: taken, kept: left(), ...tone }), road: road(goal, stations, reach, { good: taken, kept: left(), ...tone }), heap: { cells: heap.map((x) => x[0]), tone: mark } })
        yield draw('begin', `The bus has fuel for ${start} km and does not stop anywhere yet. The heap for the stations it drives past is empty.`)
        while (reach < goal) {
          const fresh = []
          while (i < n && stations[i][0] <= reach) { fresh.push(i); put(heap, [stations[i][1], i]); i++ }
          if (fresh.length) yield draw('pass', `Drive as far as the tank lasts, to km ${reach}. On the way the bus passes the ${fresh.length === 1 ? 'station' : 'stations'} at ${words(fresh.map((k) => stations[k][0]))}. Do not stop, only note the fuel.`, { kept: left().filter((k) => !fresh.includes(k)), now: fresh }, { now: heap.flatMap((x, k) => (fresh.includes(x[1]) ? [k] : [])) })
          const ahead = i < n ? `the next station is at ${stations[i][0]}` : `the goal is at ${goal}`
          if (!heap.length) {
            yield draw('stuck', `The tank is empty at km ${reach}, ${ahead}, and there is no fuel left to take back. No plan gets further: the answer is -1.`, i < n ? { bad: [i] } : {})
            return -1
          }
          yield draw('empty', `Empty at km ${reach}, but ${ahead}. So one stop more was needed. ${heap.length === 1 ? `Only one is left behind, ${heap[0][0]} at km ${stations[heap[0][1]][0]}.` : `Of the ${heap.length} left behind, ${heap[0][0]} at km ${stations[heap[0][1]][0]} is the most.`}`, i < n ? { bad: [i] } : {}, { pair: [0] })
          const [fuel, k] = takeTop(heap)
          taken.push(k)
          reach += fuel
          yield draw('back', `Take it back: the bus did stop at km ${stations[k][0]} after all. That is stop ${taken.length}, and the tank lasts until km ${reach}.`, { good: taken.slice(0, -1), now: [k] })
        }
        yield draw('end', taken.length ? `The goal at ${goal} is reached with ${stopsOf(taken.length)}, at km ${words(taken.map((k) => stations[k][0]).sort((a, b) => a - b))}. What is still in the heap was never needed.` : `The tank lasts until ${reach}, the goal is at ${goal}. No stop is needed.`)
        return taken.length
      },
      code: {
        python: `
import heapq

def fewest_stops(goal, start, stations):
    passed, reach, stops, i = [], start, 0, 0             #@ begin
    while reach < goal:
        while i < len(stations) and stations[i][0] <= reach:           #@ pass
            heapq.heappush(passed, -stations[i][1])       #@ pass
            i += 1                                        #@ pass
        if not passed:                                    #@ empty stuck
            return -1                                     #@ stuck
        reach += -heapq.heappop(passed)                   #@ back
        stops += 1                                        #@ back
    return stops                                          #@ end
`,
        js: `
function fewestStops(goal, start, stations) {
  const passed = [];      // fuel, the most on top
  let reach = start, stops = 0, i = 0;                    //@ begin
  while (reach < goal) {
    while (i < stations.length && stations[i][0] <= reach) {           //@ pass
      add(passed, stations[i++][1]);                      //@ pass
    }
    if (passed.length === 0) return -1;                   //@ empty stuck
    reach += takeLargest(passed);                         //@ back
    stops++;                                              //@ back
  }
  return stops;                                           //@ end
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] > heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeLargest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (child >= heap.length || heap[child] <= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestStops(int goal, int start, int[][] stations) {
    PriorityQueue<Integer> passed = new PriorityQueue<>(Collections.reverseOrder());
    int reach = start, stops = 0, i = 0;                  //@ begin
    while (reach < goal) {
      while (i < stations.length && stations[i][0] <= reach) {         //@ pass
        passed.add(stations[i++][1]);                     //@ pass
      }
      if (passed.isEmpty()) return -1;                    //@ empty stuck
      reach += passed.poll();                             //@ back
      stops++;                                            //@ back
    }
    return stops;                                         //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int fewestStops(int goal, int start, const vector<vector<int>>& stations) {
  priority_queue<int> passed;     // fuel, the most on top
  int reach = start, stops = 0;                           //@ begin
  size_t i = 0;                                           //@ begin
  while (reach < goal) {
    while (i < stations.size() && stations[i][0] <= reach) {           //@ pass
      passed.push(stations[i++][1]);                      //@ pass
    }
    if (passed.empty()) return -1;                        //@ empty stuck
    reach += passed.top();                                //@ back
    passed.pop();                                         //@ back
    stops++;                                              //@ back
  }
  return stops;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always stops at the last station before the tank is empty',
      js: `
function fewestStops(goal, start, stations) {
  let reach = start, stops = 0, i = 0;
  while (reach < goal) {
    let last = -1;
    while (i < stations.length && stations[i][0] <= reach) last = i++;
    if (last < 0) return -1;
    reach += stations[last][1];
    stops++;
  }
  return stops;
}
`,
    },
    {
      name: 'Adds up the largest amounts, wherever the stations are',
      js: `
function fewestStops(goal, start, stations) {
  let reach = start, stops = 0;
  for (const [, fuel] of [...stations].sort((a, b) => b[1] - a[1])) {
    if (reach >= goal) break;
    reach += fuel;
    stops++;
  }
  return reach >= goal ? stops : -1;
}
`,
    },
    {
      name: 'Stops everywhere until the fuel is enough',
      js: `
function fewestStops(goal, start, stations) {
  let reach = start, stops = 0;
  for (const [place, fuel] of stations) {
    if (reach >= goal) break;
    if (place > reach) return -1;
    reach += fuel;
    stops++;
  }
  return reach >= goal ? stops : -1;
}
`,
    },
    {
      name: 'Thinks a station cannot be used if the tank is empty on arrival',
      js: `
function fewestStops(goal, start, stations) {
  const passed = [];
  let reach = start, stops = 0, i = 0;
  while (reach < goal) {
    while (i < stations.length && stations[i][0] < reach) passed.push(stations[i++][1]);
    if (!passed.length) return -1;
    passed.sort((a, b) => a - b);
    reach += passed.pop();
    stops++;
  }
  return stops;
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting until the last possible station', text: 'It sounds clever to stop as late as possible. But the last station before the tank is empty may hold very little, and the large one before it is gone. Without a list of what you passed you cannot repair that.', wrong: 'Always stops at the last station before the tank is empty', shows: { goal: 10, start: 4, stations: [[1, 7], [3, 1]] } },
    { title: 'Counting fuel you cannot get to', text: 'The largest station of all does not help if it stands behind a gap. Only stations up to the kilometre that the tank reaches may go into the heap.', wrong: 'Adds up the largest amounts, wherever the stations are', shows: { goal: 12, start: 5, stations: [[2, 3], [9, 50]] } },
    { title: 'Being too strict by one', text: 'The bus may roll to a station with its last drop. So a station counts when its place is **not larger** than the reach, and the goal as well.', wrong: 'Thinks a station cannot be used if the tank is empty on arrival', shows: { goal: 6, start: 3, stations: [[3, 3]] } },
    { title: 'Stopping wherever there is something', text: 'More fuel is never bad for the reach, but each stop counts. A small one at the start is often not needed at all.', wrong: 'Stops everywhere until the fuel is enough', shows: { goal: 10, start: 5, stations: [[1, 1], [2, 9]] } },
    { title: 'Going through the table from small to large', text: 'Then the value for one stop has already been raised by this station when it is used for two stops. The bus would take the same fuel twice. Go from many stops to few.' },
  ],
  questions: [
    { q: 'How can the bus stop at a station that is already behind it?', a: 'It cannot, but the plan can. We look for the best plan and do not drive yet. With the fuel from that earlier stop the tank would have been fuller on the whole way since then, so nothing that was right becomes wrong.' },
    { q: 'What if the tank has a limit?', a: 'Then taking back no longer works: with a stop there, the tank might have been too full. In that case the table is a good start, or a search over place and fuel.' },
    { q: 'Which stops does the plan have, not just how many?', a: 'Put the number of the station into the heap together with its fuel. Each time something is taken out, write the number down. Sorted, these are the stops in the order of the road.' },
    { q: 'What if the stations are not in the order of the road?', a: 'Sort them by place first. That takes n log n, as much as the heap itself, so the total does not get worse.' },
    { q: 'Why not go back to the start of the road for each stop and look for the largest?', a: 'You can, and it is right as well. With 5,000 stations it takes up to 25 million looks. The heap remembers what it learned from the earlier comparisons and does not begin anew each time.' },
  ],
  related: ['start-for-a-full-circle', 'fewest-jumps-to-the-end', 'grow-the-budget-with-the-best-projects'],
}
