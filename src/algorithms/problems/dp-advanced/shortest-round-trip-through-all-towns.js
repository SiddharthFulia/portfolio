const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const TOWNS = 'ABCDEFGHIJKLM'
// A table that is the same in both directions, from the half above the slanting line
const both = (...half) => {
  const n = half.length + 1
  return upTo(n).map((a) => upTo(n).map((b) => (a === b ? 0 : half[Math.min(a, b)][Math.abs(a - b) - 1])))
}
const inSet = (set, t) => (set >> t) % 2 === 1
const named = (set, n) => upTo(n).filter((t) => inSet(set, t)).map((t) => TOWNS[t]).join('')
// best[set][last]: the shortest way from A through these towns that ends in last. before: the town in front of it
const solve = (minutes) => {
  const n = minutes.length, best = upTo(2 ** n).map(() => Array(n).fill(Infinity)), before = best.map(() => Array(n).fill(-1))
  best[1][0] = 0
  for (let set = 1; set < 2 ** n; set += 2) for (const last of upTo(n)) if (best[set][last] < Infinity) for (const t of upTo(n)) {
    if (inSet(set, t)) continue
    const way = best[set][last] + minutes[last][t], next = set + 2 ** t
    if (way < best[next][t]) { best[next][t] = way; before[next][t] = last }
  }
  return { best, before }
}
const wayTo = (before, set, last) => (last < 1 ? [0] : [...wayTo(before, set - 2 ** last, before[set][last]), last])
const legs = (way) => way.slice(1).map((t, k) => [way[k], t])
const spell = (way) => way.map((t) => TOWNS[t]).join(' ')
const lengthOf = (minutes, way) => legs(way).reduce((s, [a, b]) => s + minutes[a][b], 0)
// Up to four towns as a map, more of them as a table
const PLACES = [[0, 0], [6, 0], [3, 4], [3, 1.5]]
const country = (minutes, way = [], tone = 'good', towns = {}) => {
  const n = minutes.length, names = [...TOWNS.slice(0, n)], steps = legs(way)
  if (n > 4) return { minutes: { rows: minutes, top: names, left: names, tone: { [tone]: steps } } }
  return { roads: { nodes: names, pos: PLACES.slice(0, n), edges: upTo(n).flatMap((a) => upTo(n).filter((b) => b > a).map((b) => [a, b, minutes[a][b]])), paths: { [tone]: steps }, tone: towns } }
}
const COUNTRY = { roads: { type: 'graph', label: 'minutes on the roads' }, minutes: { type: 'grid', label: 'minutes from town (row) to town (column)' } }

export default {
  rank: 353,
  title: 'Shortest round trip through all towns',
  known: ['travelling salesman problem', 'Held and Karp'],
  also: ['shortest tour', 'visit all cities once'],
  level: 'hard',
  sections: ['shortest-paths', 'backtracking'],
  tags: ['dynamic programming', 'bitmask', 'graph', 'shortest path'],
  topics: ['graphs'],
  about: 'Visit every town exactly once and come back to the start. Which round takes the least time?',

  task: [
    'A bus with books drives through the country. It starts in the first town, stops in every other town exactly once and comes back to the first one in the evening. `minutes` says how long the drive takes: `minutes[a][b]` is the time from town a to town b, and it is the same in both directions.',
    'Return the smallest number of minutes in which such a round is possible. There is a direct road between any two towns. It may take longer than a detour, but no town may be visited a second time.',
  ],
  call: {
    name: 'shortestTrip',
    takes: { minutes: { type: 'int[][]', label: 'Minutes from town to town', min: 0, max: 1000, least: 2, upTo: 13, most: 5 } },
    gives: 'int',
    valid: ({ minutes }) => (minutes.some((row) => row.length !== minutes.length) ? 'Minutes: there have to be as many columns as rows, one for each town.'
      : minutes.some((row, a) => row[a] !== 0) ? 'Minutes: from a town to itself it has to be 0.'
        : minutes.some((row, a) => row.some((m, b) => m !== minutes[b][a])) ? 'Minutes: each way has to take as long as the way back.' : undefined),
  },
  examples: [
    { in: { minutes: both([7, 4, 10], [6, 9], [8]) }, out: 28, why: 'From A to B, D, C and home: 7 + 9 + 8 + 4 = 28. The other two rounds take 29 and 31 minutes.' },
    { in: { minutes: both([5, 9], [3]) }, out: 17, why: 'With three towns there is only one round, in one direction or the other: 5 + 3 + 9.' },
    { in: { minutes: both([1, 1, 20], [20, 20], [20]) }, out: 42, why: 'B and C are close to A, but between any other two towns it takes 20 minutes. A may not be visited in between, so 1 + 20 + 20 + 1.' },
  ],
  limits: [
    { is: '2 to 13 towns', so: '12 towns behind the first one can be put in 479,001,600 orders. But together with the last town there are only about 25,000 different sets of visited towns.', met: ({ minutes }) => minutes.length === 13 },
    { is: 'At most 1,000 minutes for each road', so: 'So no round takes more than 13,000 minutes.', met: ({ minutes }) => minutes.flat().includes(1000) },
  ],
  hints: [
    'Say you have visited some towns and stand in one of them. What do you have to know about the way so far to plan the rest?',
    'Two ways through the same towns that end in the same town have the same possibilities from there. Which of them can you forget?',
    'So keep one number for each set of visited towns and each last town. From which entries can a new one come?',
  ],
  asks: {
    views: { roads: COUNTRY.roads },
    *steps({ minutes }) {
      yield { say: 'Four towns with a road between any two. The bus starts in A and has to be back there at the end.', ...country(minutes, [], 'good', { now: [0] }) }
      yield { say: 'To the nearest town each time: C, B, D and home. That is 4 + 6 + 9 + 10 = 29 minutes.', ...country(minutes, [0, 2, 1, 3, 0], 'pair') }
      yield { say: 'A, B, C and home is not allowed. The bus has to stop in D as well.', ...country(minutes, [0, 1, 2, 0], 'bad', { bad: [3] }) }
      yield { say: 'B, D, C and home: 7 + 9 + 8 + 4 = 28 minutes. That is the shortest round.', ...country(minutes, [0, 1, 3, 2, 0]) }
      yield { say: 'The same round the other way takes just as long. Return only the number, 28.', ...country(minutes, [0, 2, 3, 1, 0]) }
    },
  },
  hidden: [
    { name: 'Two towns, there and back', in: { minutes: both([6]) }, breaks: 'Code that forgets the way home: that would be 6.' },
    { name: 'All roads are equally long', in: { minutes: both([5, 5, 5], [5, 5], [5]) }, breaks: 'Code that drives one road too few: a round through four towns takes four roads.' },
    { name: 'The last way home is expensive', in: { minutes: both([1, 2, 9], [1, 2], [1]) }, breaks: 'Code that adds the way home only after the choice.', catches: ['Always drives to the nearest town that is open', 'Adds the way home only after the choice'] },
    { name: 'Five towns in a circle', in: { minutes: both([2, 9, 9, 3], [2, 9, 9], [2, 9], [2]) }, breaks: 'Code that counts on a cheap way home: four roads of this round take 2 minutes, the last one takes 3.' },
    { name: 'Two groups far apart', in: { minutes: both([1, 30, 31, 2], [32, 33, 3], [1, 34], [35]) }, breaks: 'Code that always drives to the nearest town that is open.', catches: ['Always drives to the nearest town that is open', 'Drives through towns that were visited before'] },
    { name: 'A detour would be shorter', in: { minutes: both([2, 50, 3], [2, 60], [40]) }, breaks: 'Code that drives through towns that were visited before.', catches: ['Drives through towns that were visited before'] },
    { name: 'Some roads take no time', in: { minutes: both([0, 4, 7], [3, 0], [0]) }, breaks: 'Code that drives through towns that were visited before.', catches: ['Drives through towns that were visited before'] },
    { name: 'The dearest road of all', in: { minutes: both([1000, 1], [2]) }, breaks: 'Code that drives through towns that were visited before.', catches: ['Drives through towns that were visited before'] },
    { name: 'One town far away', in: { minutes: both([3, 4, 20, 5], [2, 21, 6], [19, 3], [22]) }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Town by town is not enough', in: { minutes: both([6, 1, 8, 3], [7, 2, 9], [9, 8], [1]) }, breaks: 'Code that puts each town in where it costs least at that moment.', catches: ['Puts each town in where it costs least at that moment'] },
    { name: 'Random, size 13', size: 13, make: 'random', breaks: 'Ways that are right but too slow. “Try every order of the towns” runs out of time here.', catches: ['every-order', 'Always drives to the nearest town that is open', 'Adds the way home only after the choice', 'Drives through towns that were visited before', 'Puts each town in where it costs least at that moment'] },
    { name: 'Hardest, size 13', size: 13, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every order of the towns” runs out of time here.', catches: ['every-order', 'Puts each town in where it costs least at that moment'] },
  ],
  random: (r, n) => {
    const size = n ?? r.pick([3, 4, 4, 5, 5]), most = n ? 100 : r.pick([9, 20])
    return { minutes: both(...upTo(size - 1).map((a) => r.ints(size - 1 - a, 1, most))) }
  },
  worst: (n) => ({ minutes: both(...upTo(n - 1).map((a) => upTo(n - 1 - a).map((k) => 10 + ((a * 31 + (a + k + 1) * 47 + a * k * 13) % 90)))) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Try every order of the towns',
      time: 'O(n!)', space: 'O(n)',
      cost: 'n is the number of towns. Behind the first town there are n − 1 choices, then n − 2, and so on. Each town more makes the work about n times as long: 10 towns have 362,880 orders, 13 towns have almost 500 million.',
      idea: [
        'Drive from the town where you are to each one that has not been visited yet, and ask from there again for the shortest rest of the round. Keep the smallest sum.',
        'When all towns are visited, only the way home is left.',
      ],
      right: 'A round is nothing but an order of the towns behind the first one. Every order comes up exactly once, because at each stop every town that is still open has its turn. So the smallest sum of all is the shortest round.',
      use: 'For up to about 10 towns. In the tree the last town and the visited towns are often the same on different paths, and what follows is then the same too.',
      views: { ...COUNTRY, orders: { type: 'tree', label: 'all orders, below each one its minutes' } },
      *steps({ minutes }) {
        const n = minutes.length, small = n < 5, nodes = [{ t: 0, kids: [] }]
        // The tree of all orders, each node with its own way from A
        const grow = (id, way) => { for (const t of upTo(n)) if (!way.includes(t)) { const kid = nodes.push({ t, kids: [], way: [...way, t] }) - 1; nodes[id].kids.push(kid); grow(kid, [...way, t]) } }
        nodes[0].way = [0]
        if (small) grow(0, [0])
        const cells = nodes.map(() => ''), kids = nodes.map((x) => x.kids), notes = {}
        cells[0] = 'A'
        const draw = (at, say, way, tone, tree = {}, vars = {}) => ({ at, say, vars, ...country(minutes, way, tone, { now: way.length ? [] : [0] }), ...(small && { orders: { cells, kids, notes, tone: tree } }) })
        const orders = (way) => (way.length === n ? [way] : upTo(n).filter((t) => !way.includes(t)).flatMap((t) => orders([...way, t])))
        yield draw('go', `Start in A. Behind it the other ${n - 1 === 1 ? 'town comes' : `${n - 1} towns can come in any order`}. Drive each to its end and then home, and note the shortest round so far.`, [], 'now', { now: [0] })
        let least = Infinity, best = null
        for (const way of orders([0])) {
          const round = [...way, 0], sum = lengthOf(minutes, round), less = sum < least, path = nodes.flatMap((x, id) => (way.slice(0, x.way.length).join() === x.way.join() ? [id] : []))
          for (const id of path) cells[id] = TOWNS[nodes[id].t]
          if (small) notes[path.at(-1)] = sum
          const had = least
          if (less) { least = sum; best = round }
          yield draw(['home', 'least'], `${spell(way)} and home: ${legs(round).map(([a, b]) => minutes[a][b]).join(' + ')} = ${sum}.${had === Infinity ? ' The first round.' : less ? ` That is less than ${had}.` : sum === had ? ' No better than before.' : ` That is more than ${had}.`}`, round, less ? 'good' : 'pair', { [less ? 'good' : 'pair']: path }, { 'shortest so far': least })
        }
        if (n === 4) {
          const { best: table } = solve(minutes), one = lengthOf(minutes, [0, 1, 2, 3]), two = lengthOf(minutes, [0, 2, 1, 3]), low = Math.min(one, two)
          const find = (way) => nodes.findIndex((x) => x.way.join() === way.join())
          if (table[15][3] < Infinity) yield draw('home', `Two orders end in D after B and C: A B C D takes ${one} minutes, A C B D ${two}. From D on both go the same way home.${one === two ? ' One of them is enough.' : ` The one with ${Math.max(one, two)} can never win, it was not needed.`}`, one === low ? [0, 1, 2, 3] : [0, 2, 1, 3], 'good', { [one === low ? 'good' : 'bad']: [find([0, 1, 2, 3])], [one === low ? 'bad' : 'good']: one === two ? [find([0, 1, 2, 3])] : [find([0, 2, 1, 3])] })
        }
        yield draw('end', `${orders([0]).length === 1 ? 'There is no other order' : `All ${orders([0]).length} orders were driven`}. The shortest round takes ${least} minutes: ${spell(best)}.`, best, 'good', {}, { answer: least })
        return least
      },
      code: {
        python: `
def shortest_trip(minutes):
    n = len(minutes)
    visited = [False] * n

    def rest(at, count):
        if count == n:
            return minutes[at][0]                        #@ home
        least = float("inf")
        for town in range(1, n):
            if visited[town]:
                continue
            visited[town] = True                         #@ go
            least = min(least, minutes[at][town] + rest(town, count + 1))   #@ least
            visited[town] = False
        return least

    return rest(0, 1)                                    #@ end
`,
        js: `
function shortestTrip(minutes) {
  const n = minutes.length;
  const visited = new Array(n).fill(false);

  function rest(at, count) {
    if (count === n) return minutes[at][0];              //@ home
    let least = Infinity;
    for (let town = 1; town < n; town++) {
      if (visited[town]) continue;
      visited[town] = true;                              //@ go
      least = Math.min(least, minutes[at][town] + rest(town, count + 1));   //@ least
      visited[town] = false;
    }
    return least;
  }
  return rest(0, 1);                                     //@ end
}
`,
        java: `
class Solution {
  static int shortestTrip(int[][] minutes) {
    return rest(minutes, new boolean[minutes.length], 0, 1);   //@ end
  }

  static int rest(int[][] minutes, boolean[] visited, int at, int count) {
    int n = minutes.length;
    if (count == n) return minutes[at][0];               //@ home
    int least = Integer.MAX_VALUE;
    for (int town = 1; town < n; town++) {
      if (visited[town]) continue;
      visited[town] = true;                              //@ go
      least = Math.min(least, minutes[at][town] + rest(minutes, visited, town, count + 1));   //@ least
      visited[town] = false;
    }
    return least;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int rest(const vector<vector<int>>& minutes, vector<bool>& visited, int at, int count) {
  int n = minutes.size();
  if (count == n) return minutes[at][0];                 //@ home
  int least = INT_MAX;
  for (int town = 1; town < n; town++) {
    if (visited[town]) continue;
    visited[town] = true;                                //@ go
    least = min(least, minutes[at][town] + rest(minutes, visited, town, count + 1));   //@ least
    visited[town] = false;
  }
  return least;
}

int shortestTrip(const vector<vector<int>>& minutes) {
  vector<bool> visited(minutes.size(), false);
  return rest(minutes, visited, 0, 1);                   //@ end
}
`,
      },
    },
    {
      id: 'best-way-for-each-set',
      name: 'The best way for each set of towns',
      time: 'O(n³ · 2ⁿ)', space: 'O(n² · 2ⁿ)', growth: false,
      cost: 'n is the number of towns. There are 2ⁿ sets of towns, each with up to n last towns, and from each up to n ways on: for 13 towns about 150,000 steps instead of 500 million orders. Each step also builds a key of n letters.',
      idea: [
        'One entry belongs to a set of visited towns and to the last one of them. It says how many minutes the shortest way takes that starts in A, visits exactly these towns and ends in that last one. In which order the others came is not noted.',
        'Let the sets grow. Take each way with two towns and drive on to every town that is still open, then each way with three, and so on. If two ways arrive at the same set with the same last town, keep the shorter one.',
        'When all towns are in the set, add the way home. As a key for the entry the code uses a row of ticks: `x` for a visited town, `X` for the last one and a point for an open one.',
      ],
      right: 'What can still follow depends only on where the bus stands and which towns are open. So of two ways with the same set and the same last town the longer one can be forgotten: every round that begins with it gets shorter if the other one takes its place. And the way before the last stop was itself a best way for the set without that town.',
      use: 'For up to about 16 towns, when the result has to be exactly right. Note for each entry the town before the last one, and the round can be read off.',
      views: { ...COUNTRY, best: { type: 'grid', label: 'best: visited (row), last town (column)' } },
      *steps({ minutes }) {
        const n = minutes.length, full = 2 ** n - 1, { best, before } = solve(minutes), sets = upTo(2 ** n).filter((s) => inSet(s, 0)).sort((a, b) => named(a, n).length - named(b, n).length || named(a, n).localeCompare(named(b, n)))
        const rows = sets.map(() => Array(n).fill('')), row = new Map(sets.map((s, k) => [s, k])), sizeOf = (s) => named(s, n).length
        const draw = (at, say, way, tone = {}, vars = {}) => ({ at, say, vars, ...country(minutes, way), best: { rows, top: [...TOWNS.slice(0, n)], left: sets.map((s) => named(s, n)), tone } })
        const show = (s, t) => { rows[row.get(s)][t] = best[s][t] }, cell = (s, t) => [row.get(s), t], others = (s, t) => upTo(n).filter((k) => k !== t && inSet(s, k) && best[s - 2 ** t][k] < Infinity)
        show(1, 0)
        yield draw('begin', 'An entry says: the fewest minutes from A through exactly the towns of this row, with the last stop in the town of this column. At the start: only A, 0 minutes.', [], { good: [cell(1, 0)] })
        const pairs = sets.filter((s) => sizeOf(s) === 2)
        for (const s of pairs) for (const t of upTo(n)) if (best[s][t] < Infinity) show(s, t)
        yield draw('go', `One stop: the bus comes straight from A. That is ${spoken(pairs.map((s) => { const t = upTo(n).find((k) => k && inSet(s, k)); return `${best[s][t]} to ${TOWNS[t]}` }))}.`, [], { good: pairs.map((s) => cell(s, upTo(n).find((k) => k && inSet(s, k)))), pair: [cell(1, 0)] })
        let told = 0
        for (const s of sets.filter((x) => sizeOf(x) > 2)) {
          const ends = upTo(n).filter((t) => best[s][t] < Infinity), name = named(s, n)
          if (n > 4 || (sizeOf(s) === 3 && told > 1)) {
            for (const t of ends) show(s, t)
            yield draw(['go', 'keep'], sizeOf(s) === 3 ? `${name} in the same way: ${ends.map((t) => `last ${TOWNS[t]} ${best[s - 2 ** t][others(s, t)[0]]} + ${minutes[others(s, t)[0]][t]} = ${best[s][t]}`).join(', ')}.` : `${name}: for each last town try all others as the one before it, and keep the shortest. That gives ${spoken(ends.map((t) => best[s][t]))}.`, [], { good: ends.map((t) => cell(s, t)), pair: ends.flatMap((t) => (sizeOf(s) === 3 ? others(s, t) : [before[s][t]]).map((k) => cell(s - 2 ** t, k))) })
            continue
          }
          for (const t of ends) {
            const from = others(s, t), less = s - 2 ** t, sums = from.map((k, x) => `${x ? 'from' : 'From'} ${TOWNS[k]} ${best[less][k]} + ${minutes[k][t]} = ${best[less][k] + minutes[k][t]}`)
            show(s, t); told++
            yield draw(['go', 'keep'], from.length === 1 ? `${name}, last ${TOWNS[t]}: before it the bus was in ${TOWNS[from[0]]}, with only ${named(less, n)} visited. ${best[less][from[0]]} + ${minutes[from[0]][t]} = ${best[s][t]}.`
              : `${name}, last ${TOWNS[t]}: before it ${named(less, n)} was visited, last ${spoken(from.map((k) => TOWNS[k]), 'or')}. ${sums.join(', ')}. The shorter one is ${best[s][t]}.`, wayTo(before, s, t), { good: [cell(s, t)], pair: from.map((k) => cell(less, k)) })
          }
        }
        const homes = upTo(n).slice(1).map((t) => best[full][t] + minutes[t][0]), least = Math.min(...homes), last = homes.indexOf(least) + 1
        yield draw('home', `All towns are visited. Now the way home: ${homes.map((h, k) => `from ${TOWNS[k + 1]} ${best[full][k + 1]} + ${minutes[k + 1][0]} = ${h}`).join(', ')}. The least is ${least}.`, [], { pair: homes.map((_, k) => cell(full, k + 1)).filter((_, k) => k + 1 !== last), good: [cell(full, last)] })
        const way = wayTo(before, full, last)
        yield draw('home', `Which way? Go back from ${TOWNS[last]}, each time to the town that gave the shorter sum, with one town less in the set. That is ${spell(way)} and home.`, [...way, 0], { good: way.map((t, k) => cell(way.slice(0, k + 1).reduce((x, y) => x + 2 ** y, 0), t)) })
        return least
      },
      code: {
        python: `
def shortest_trip(minutes):
    n = len(minutes)
    best = {"X" + "." * (n - 1): 0}                      #@ begin
    for _ in range(n - 1):
        longer = {}
        for ticks, way in best.items():
            last = ticks.index("X")
            seen = ticks.replace("X", "x")
            for town in range(n):
                if seen[town] == "x":
                    continue
                key = seen[:town] + "X" + seen[town + 1:]
                total = way + minutes[last][town]        #@ go
                if key not in longer or total < longer[key]:
                    longer[key] = total                  #@ keep
        best = longer
    return min(way + minutes[ticks.index("X")][0] for ticks, way in best.items())   #@ home
`,
        js: `
function shortestTrip(minutes) {
  const n = minutes.length;
  let best = new Map([['X' + '.'.repeat(n - 1), 0]]);    //@ begin
  for (let stop = 1; stop < n; stop++) {
    const longer = new Map();
    for (const [ticks, way] of best) {
      const last = ticks.indexOf('X');
      const seen = ticks.replace('X', 'x');
      for (let town = 0; town < n; town++) {
        if (seen[town] === 'x') continue;
        const key = seen.slice(0, town) + 'X' + seen.slice(town + 1);
        const total = way + minutes[last][town];         //@ go
        if (!longer.has(key) || total < longer.get(key)) longer.set(key, total);   //@ keep
      }
    }
    best = longer;
  }
  let least = Infinity;
  for (const [ticks, way] of best) {
    least = Math.min(least, way + minutes[ticks.indexOf('X')][0]);   //@ home
  }
  return least;
}
`,
        java: `
import java.util.*;

class Solution {
  static int shortestTrip(int[][] minutes) {
    int n = minutes.length;
    Map<String, Integer> best = new HashMap<>();
    best.put("X" + ".".repeat(n - 1), 0);                //@ begin
    for (int stop = 1; stop < n; stop++) {
      Map<String, Integer> longer = new HashMap<>();
      for (var entry : best.entrySet()) {
        int last = entry.getKey().indexOf('X');
        String seen = entry.getKey().replace('X', 'x');
        for (int town = 0; town < n; town++) {
          if (seen.charAt(town) == 'x') continue;
          String key = seen.substring(0, town) + "X" + seen.substring(town + 1);
          int total = entry.getValue() + minutes[last][town];   //@ go
          longer.merge(key, total, Math::min);           //@ keep
        }
      }
      best = longer;
    }
    int least = Integer.MAX_VALUE;
    for (var entry : best.entrySet()) {
      int last = entry.getKey().indexOf('X');
      least = Math.min(least, entry.getValue() + minutes[last][0]);   //@ home
    }
    return least;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int shortestTrip(const vector<vector<int>>& minutes) {
  int n = minutes.size();
  unordered_map<string, int> best = {{"X" + string(n - 1, '.'), 0}};   //@ begin
  for (int stop = 1; stop < n; stop++) {
    unordered_map<string, int> longer;
    for (const auto& [ticks, way] : best) {
      int last = ticks.find('X');
      string seen = ticks;
      seen[last] = 'x';
      for (int town = 0; town < n; town++) {
        if (seen[town] == 'x') continue;
        string key = seen;
        key[town] = 'X';
        int total = way + minutes[last][town];           //@ go
        if (!longer.count(key) || total < longer[key]) longer[key] = total;   //@ keep
      }
    }
    best = longer;
  }
  int least = INT_MAX;
  for (const auto& [ticks, way] : best) {
    least = min(least, way + minutes[ticks.find('X')][0]);   //@ home
  }
  return least;
}
`,
      },
    },
    {
      id: 'the-set-as-a-number',
      name: 'The same table, each set as a number',
      time: 'O(n² · 2ⁿ)', space: 'O(n · 2ⁿ)', growth: false,
      cost: 'n is the number of towns. The steps are the same as before, but a set is a single number now. So no key of n letters has to be put together, and time and memory are n times smaller.',
      idea: [
        'An entry means the same as before: the shortest way from A through a set of towns to the last one of them. Only the set is written down differently. Each town gets a switch, on for visited and off for open.',
        'A row of switches is a number in base two. A counts 1, B counts 2, C counts 4, D counts 8. The set A, B, D is 1 + 2 + 8 = 11. To add a town, add its number.',
        'Now go through all numbers from small to large, and drive on from each entry to every open town.',
      ],
      right: 'Adding a town switches something on, so the new number is always larger than the old one. Going from small to large, every entry is therefore finished before anything is built on it. The order by the number of towns is not needed any more.',
      use: 'This is how it is usually written. The same trick works for every table whose entries belong to sets of a few things.',
      views: { ...COUNTRY, best: { type: 'grid', label: 'best: set as switches (row), last (column)' } },
      *steps({ minutes }) {
        const n = minutes.length, full = 2 ** n - 1, { best: end, before } = solve(minutes), sets = upTo(2 ** n).filter((s) => inSet(s, 0))
        const best = upTo(2 ** n).map(() => Array(n).fill(Infinity)), bits = (s) => s.toString(2).padStart(n, '0'), row = (s) => (s - 1) / 2
        const draw = (at, say, way, tone = {}, vars = {}) => ({ at, say, vars, ...country(minutes, way), best: { rows: sets.map((s) => best[s].map((x) => (x < Infinity ? x : ''))), top: [...TOWNS.slice(0, n)], left: sets.map(bits), tone } })
        const worth = (s) => upTo(n).filter((t) => inSet(s, t)).map((t) => 2 ** t).join(' + ')
        yield draw('begin', `The rows are the same sets, written as switches. The switch on the right is A and counts 1, then ${spoken(upTo(n).slice(1).map((t) => `${TOWNS[t]} ${2 ** t}`))}. ${n > 2 ? `So ${bits(5)} is A and C, 1 + 4 = 5.` : 'So 11 is A and B, 1 + 2 = 3.'}`, [], n > 2 ? { now: upTo(n).map((t) => [2, t]) } : {})
        best[1][0] = 0
        yield draw('begin', 'As before an entry is the shortest way through this set to the last town. Set 1 is only A, after 0 minutes. A row without A cannot occur, so they are left out.', [], { good: [[0, 0]] })
        for (const s of sets) {
          if (s === full) break
          const news = [], used = []
          for (const last of upTo(n)) {
            if (best[s][last] === Infinity) continue
            used.push([row(s), last])
            for (const t of upTo(n)) {
              if (inSet(s, t)) continue
              const next = s + 2 ** t, total = best[s][last] + minutes[last][t]
              if (total < best[next][t]) best[next][t] = total
              if (!news.some(([x]) => x === next)) news.push([next, t])
            }
          }
          const open = upTo(n).filter((t) => !inSet(s, t)), first = news[0]
          yield draw(['go', 'keep'], `Number ${s}: ${[...named(s, n)].join(' ')}. ${n > 4 ? `Open are ${spoken(open.map((t) => TOWNS[t]))}. Each one adds its number, and only the shortest way to each entry stays.`
            : `${news.map(([next, t]) => `Add ${TOWNS[t]}, ${s} + ${2 ** t} = ${next}`).join('. ')}. ${used.length > 1 ? `Last ${TOWNS[first[1]]}: the least of ${spoken(used.map(([, k]) => `${best[s][k]} + ${minutes[k][first[1]]}`))} is ${best[first[0]][first[1]]}${end[first[0]][first[1]] < best[first[0]][first[1]] ? ' for now' : ''}.` : `The new ways take ${spoken(news.map(([, t]) => `${best[s][used[0][1]]} + ${minutes[used[0][1]][t]}`))}.`}`}`, [], { pair: used, good: news.map(([next, t]) => [row(next), t]) }, { visited: s })
        }
        const homes = upTo(n).slice(1).map((t) => best[full][t] + minutes[t][0]), least = Math.min(...homes), last = homes.indexOf(least) + 1, way = wayTo(before, full, last)
        yield draw('home', `Number ${full} is ${worth(full)}, all switches are on. With the way home the shortest round takes ${best[full][last]} + ${minutes[last][0]} = ${least} minutes.`, [...way, 0], { good: [[row(full), last]] }, { full })
        yield draw('home', `The way back through the table: ${way.slice(1).reverse().map((t, k) => { const s = way.slice(0, n - k).reduce((x, y) => x + 2 ** y, 0); return `${s} − ${2 ** t} = ${s - 2 ** t}` }).join(', ')}. Each time the last town is switched off. The round is ${spell(way)} and home.`, [...way, 0], { good: way.map((t, k) => [row(way.slice(0, k + 1).reduce((x, y) => x + 2 ** y, 0)), t]) })
        return least
      },
      code: {
        python: `
def shortest_trip(minutes):
    n = len(minutes)
    full = (1 << n) - 1
    best = [[float("inf")] * n for _ in range(full + 1)]
    best[1][0] = 0                               #@ begin
    for visited in range(1, full, 2):
        for last in range(n):
            way = best[visited][last]
            if way == float("inf"):
                continue
            for town in range(1, n):
                if visited >> town & 1:
                    continue
                row = best[visited | 1 << town]  #@ go
                if way + minutes[last][town] < row[town]:
                    row[town] = way + minutes[last][town]   #@ keep
    return min(best[full][last] + minutes[last][0] for last in range(1, n))   #@ home
`,
        js: `
function shortestTrip(minutes) {
  const n = minutes.length, full = (1 << n) - 1;
  const best = Array.from({ length: full + 1 }, () => new Array(n).fill(Infinity));
  best[1][0] = 0;                                //@ begin
  for (let visited = 1; visited < full; visited += 2) {
    for (let last = 0; last < n; last++) {
      const way = best[visited][last];
      if (way === Infinity) continue;
      for (let town = 1; town < n; town++) {
        if (visited >> town & 1) continue;
        const next = visited | 1 << town;        //@ go
        best[next][town] = Math.min(best[next][town], way + minutes[last][town]);   //@ keep
      }
    }
  }
  let least = Infinity;
  for (let last = 1; last < n; last++) {
    least = Math.min(least, best[full][last] + minutes[last][0]);   //@ home
  }
  return least;
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int shortestTrip(int[][] minutes) {
    int n = minutes.length, full = (1 << n) - 1, far = 1_000_000;
    int[][] best = new int[full + 1][n];
    for (int[] row : best) Arrays.fill(row, far);
    best[1][0] = 0;                              //@ begin
    for (int visited = 1; visited < full; visited += 2) {
      for (int last = 0; last < n; last++) {
        int way = best[visited][last];
        if (way == far) continue;
        for (int town = 1; town < n; town++) {
          if ((visited >> town & 1) == 1) continue;
          int next = visited | 1 << town;        //@ go
          best[next][town] = Math.min(best[next][town], way + minutes[last][town]);   //@ keep
        }
      }
    }
    int least = far;
    for (int last = 1; last < n; last++) {
      least = Math.min(least, best[full][last] + minutes[last][0]);   //@ home
    }
    return least;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int shortestTrip(const vector<vector<int>>& minutes) {
  int n = minutes.size(), full = (1 << n) - 1, far = 1000000;
  vector<vector<int>> best(full + 1, vector<int>(n, far));
  best[1][0] = 0;                                //@ begin
  for (int visited = 1; visited < full; visited += 2) {
    for (int last = 0; last < n; last++) {
      int way = best[visited][last];
      if (way == far) continue;
      for (int town = 1; town < n; town++) {
        if (visited >> town & 1) continue;
        int next = visited | 1 << town;          //@ go
        best[next][town] = min(best[next][town], way + minutes[last][town]);   //@ keep
      }
    }
  }
  int least = far;
  for (int last = 1; last < n; last++) {
    least = min(least, best[full][last] + minutes[last][0]);   //@ home
  }
  return least;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always drives to the nearest town that is open',
      js: `
function shortestTrip(minutes) {
  const n = minutes.length, visited = new Array(n).fill(false);
  let at = 0, sum = 0;
  for (let stop = 1; stop < n; stop++) {
    visited[at] = true;
    let next = -1;
    for (let t = 0; t < n; t++) {
      if (!visited[t] && (next < 0 || minutes[at][t] < minutes[at][next])) next = t;
    }
    sum += minutes[at][next];
    at = next;
  }
  return sum + minutes[at][0];
}
`,
    },
    {
      name: 'Adds the way home only after the choice',
      js: `
function shortestTrip(minutes) {
  const n = minutes.length, full = (1 << n) - 1;
  const best = Array.from({ length: full + 1 }, () => new Array(n).fill(Infinity));
  best[1][0] = 0;
  for (let visited = 1; visited < full; visited += 2) {
    for (let last = 0; last < n; last++) {
      for (let town = 1; town < n; town++) {
        if (visited >> town & 1) continue;
        const next = visited | 1 << town;
        best[next][town] = Math.min(best[next][town], best[visited][last] + minutes[last][town]);
      }
    }
  }
  let end = 1;
  for (let last = 2; last < n; last++) if (best[full][last] < best[full][end]) end = last;
  return best[full][end] + minutes[end][0];
}
`,
    },
    {
      name: 'Drives through towns that were visited before',
      js: `
function shortestTrip(minutes) {
  const n = minutes.length, full = (1 << n) - 1;
  const near = minutes.map((row) => [...row]);
  for (let k = 0; k < n; k++) {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) near[a][b] = Math.min(near[a][b], near[a][k] + near[k][b]);
    }
  }
  const best = Array.from({ length: full + 1 }, () => new Array(n).fill(Infinity));
  best[1][0] = 0;
  for (let visited = 1; visited < full; visited += 2) {
    for (let last = 0; last < n; last++) {
      for (let town = 1; town < n; town++) {
        if (visited >> town & 1) continue;
        const next = visited | 1 << town;
        best[next][town] = Math.min(best[next][town], best[visited][last] + near[last][town]);
      }
    }
  }
  return Math.min(...best[full].map((way, last) => (last ? way + near[last][0] : Infinity)));
}
`,
    },
    {
      name: 'Puts each town in where it costs least at that moment',
      js: `
function shortestTrip(minutes) {
  const round = [0, 0];
  let sum = 0;
  for (let town = 1; town < minutes.length; town++) {
    let at = 1, least = Infinity;
    for (let k = 1; k < round.length; k++) {
      const more = minutes[round[k - 1]][town] + minutes[town][round[k]] - minutes[round[k - 1]][round[k]];
      if (more < least) { least = more; at = k; }
    }
    round.splice(at, 0, town);
    sum += least;
  }
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Always to the nearest town', text: 'It sounds natural, but the last towns are then often far apart, and the way home is long. What a short road costs later cannot be seen when it is taken.', wrong: 'Always drives to the nearest town that is open', shows: { minutes: both([1, 2, 9], [1, 2], [1]) } },
    { title: 'Thinking of the way home too late', text: 'The shortest way through all towns can end in a place from which it is far to go home. So the last road has to be part of the comparison, for every town in which the way can end.', wrong: 'Adds the way home only after the choice', shows: { minutes: both([1, 3, 9], [1, 5], [1]) } },
    { title: 'Making the roads shorter first', text: 'If a detour through a visited town were allowed, you could first work out the shortest way between any two towns. Here each town may be visited only once, so the direct road counts.', wrong: 'Drives through towns that were visited before', shows: { minutes: both([1, 1], [9]) } },
    { title: 'Building the round town by town', text: 'Putting each new town into the best gap gives a good round, but not always the best one. An early decision would have to be changed when more towns come in.', wrong: 'Puts each town in where it costs least at that moment', shows: { minutes: both([5, 1, 9, 2], [6, 2, 9], [9, 8], [1]) } },
  ],
  questions: [
    { q: 'Why does the entry need the last town and not only the set?', a: 'Because the next road begins there. Two ways through the same towns that end in different places have different roads in front of them. The shorter one of the two may be worse in the end.' },
    { q: 'Why does it not matter where the round begins?', a: 'A round has no beginning. Turn it until any town you like stands in front, and it has the same roads. So the first town can be fixed, and that saves n times the work.' },
    { q: 'What do `|`, `<<` and `>>` do in the code?', a: '`1 << town` is the number that belongs to a town, a single switch that is on. `visited | 1 << town` turns this switch on. `visited >> town & 1` reads whether it is on, 1 for yes and 0 for no.' },
    { q: 'How do large companies plan rounds with a hundred stops?', a: 'They do not go through all sets, 2¹⁰⁰ is far too many. They begin with some good round and improve it by swapping roads until nothing gets better. The result is very often within a few percent of the best one, but nobody promises that it is the best.' },
    { q: 'Is there a fast method that is always exact?', a: 'None is known. The question belongs to the hard ones called NP-complete, when it is asked as “is there a round of at most so many minutes”. If somebody found a fast method for it, all others of this kind would become fast too.' },
  ],
  related: ['cheapest-way-to-share-jobs', 'all-arrangements-of-a-list', 'cheapest-way-through-a-grid'],
}
