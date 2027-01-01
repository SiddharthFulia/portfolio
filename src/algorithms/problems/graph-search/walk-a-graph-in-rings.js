const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// Neighbour lists out of pairs, each in rising order
const lists = (n, pairs) => {
  const near = Array.from({ length: n }, () => [])
  for (const [a, b] of pairs) { near[a].push(b); near[b].push(a) }
  return near.map((l) => l.sort((a, b) => a - b))
}
const pairsOf = (near) => near.flatMap((l, a) => l.filter((b) => a < b).map((b) => [a, b]))
const nodesOf = (near) => near.map((_, i) => i)
const table = (days) => days.map((huts, d) => [d, huts.join(', ')])

export default {
  rank: 49,
  title: 'Walk a graph in rings',
  known: ['breadth-first search'],
  also: ['bfs', 'level-order traversal of a graph', 'visit nodes by distance'],
  level: 'easy',
  sections: ['stacks-and-queues', 'shortest-paths'],
  tags: ['breadth-first search', 'graph', 'queue'],
  topics: ['graph-traversal', 'queues', 'graphs'],
  about: 'Which mountain huts can you reach after one day, after two days, and so on? Visit a graph from near to far.',

  task: [
    'Huts in the mountains are numbered from 0. `near[i]` lists the huts that are one day on foot away from hut `i`, smaller numbers first. Every path can be walked in both directions.',
    'You begin at hut `start` and want to know on which day you can be at each hut at the earliest. Return a list of days: first the list with only `start` in it for day 0, then all huts of day 1, then those of day 2, and so on. The order inside a day does not matter. Leave out huts that no path leads to.',
  ],
  call: {
    name: 'hutsByDay',
    takes: {
      near: { type: 'int[][]', label: 'Neighbours of each hut', min: 0, max: 19999, least: 1, upTo: 20000, most: 9 },
      start: { type: 'int', label: 'Start', min: 0, max: 19999 },
    },
    gives: 'int[][]',
    valid({ near, start }) {
      const n = near.length
      if (start >= n) return `There is no hut ${start}. With ${n} huts the last one is ${n - 1}.`
      const paths = new Set()
      for (let a = 0; a < n; a++) for (const b of near[a]) {
        if (b >= n) return `There is no hut ${b}. With ${n} huts the last one is ${n - 1}.`
        if (a === b) return `Hut ${a} cannot be its own neighbour.`
        if (paths.size === paths.add(a * n + b).size) return `Hut ${b} stands twice among the neighbours of ${a}.`
      }
      for (let a = 0; a < n; a++) for (const b of near[a]) if (!paths.has(b * n + a)) return `${b} is a neighbour of ${a}, so ${a} has to be one of ${b} too.`
    },
  },
  examples: [
    { in: { near: lists(8, [[2, 0], [2, 4], [0, 4], [0, 1], [4, 5], [1, 3], [3, 5], [6, 7]]), start: 2 }, out: [[2], [0, 4], [1, 5], [3]], why: 'From 2 you reach 0 and 4 on day 1. The next day leads to 1 and 5, and only then to 3. No path goes to 6 and 7.' },
    { in: { near: lists(5, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]]), start: 0 }, out: [[0], [1, 4], [2, 3]], why: 'The huts stand in a ring. You can set out in either direction, so 3 is two days away and not three.' },
    { in: { near: [[], [2], [1]], start: 0 }, out: [[0]], why: 'Hut 0 has no neighbour. You stay where you are.' },
  ],
  limits: [
    { is: '1 to 20,000 huts', so: 'If they stand in one long chain, there are 20,000 days. Do not look at every hut on each of them.' },
    { is: 'Up to 40,000 paths', so: 'Every path stands in two lists, so all lists together hold 80,000 entries.', met: ({ near }) => near.reduce((sum, l) => sum + l.length, 0) === 80000 },
  ],
  hints: [
    'Play the first days by hand. Which huts can only be reached on day 2, and how do you know that day 1 was too early for them?',
    'A hut of day 3 has a neighbour of day 2. So who has to be asked for neighbours on day 3, and who not any more?',
    'Whoever was found first also asks first. What kind of list hands things out in the order in which they came in?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'huts and paths' }, days: { type: 'map', label: 'day: huts' } },
    *steps({ near, start }) {
      const nodes = nodesOf(near), edges = pairsOf(near)
      const draw = (say, tone, days, paths = {}) => ({ say, graph: { nodes, edges, tone, paths }, days: { pairs: table(days), tone: { good: days.map((_, d) => d) } } })
      yield draw(`There are ${nodes.length} huts. A line is a path that takes one day. You begin at hut ${start}.`, { now: [2] }, [[2]])
      yield draw('After one day you can be at 0 or at 4.', { good: [2], now: [0, 4] }, [[2], [0, 4]], { now: [[2, 0], [2, 4]] })
      yield draw('You could also walk from 2 over 0 to 4. That takes two days, so it does not count.', { good: [2, 0], bad: [4] }, [[2], [0, 4]], { bad: [[2, 0], [0, 4]] })
      yield draw('On day 2 you reach 1 and 5, and on day 3 you reach 3, from either side.', { good: [2, 0, 4], now: [1, 5, 3] }, [[2], [0, 4], [1, 5], [3]], { now: [[0, 1], [4, 5], [1, 3], [3, 5]] })
      yield draw('No path leads to 6 and 7. They are left out.', { good: [2, 0, 4, 1, 5, 3], bad: [6, 7] }, [[2], [0, 4], [1, 5], [3]])
      yield draw('Asked for are the huts of each day, beginning with day 0.', { good: [2, 0, 4, 1, 5, 3], gone: [6, 7] }, [[2], [0, 4], [1, 5], [3]])
    },
  },
  cases: [
    { name: 'One hut', in: { near: [[]], start: 0 } },
    { name: 'A chain, begun at its end', in: { near: lists(6, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]]), start: 5 } },
    { name: 'A chain, begun in the middle', in: { near: lists(7, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]), start: 3 } },
    { name: 'All around one hut', in: { near: lists(6, [[4, 0], [4, 1], [4, 2], [4, 3], [4, 5]]), start: 1 } },
    { name: 'Everybody is a neighbour', in: { near: lists(4, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]), start: 2 } },
    { name: 'A short and a long way', in: { near: lists(6, [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 4]]), start: 0 } },
    { name: 'Two valleys', in: { near: lists(7, [[0, 1], [1, 2], [3, 4], [4, 5], [5, 6], [6, 3]]), start: 4 } },
  ],
  large: [2000, 20000],
  random(r, n) {
    const size = n ?? r.int(2, 9), most = n ? 2 * n : r.int(1, Math.min(10, (size * (size - 1)) / 2)), pairs = new Map()
    while (pairs.size < most) { const a = r.int(0, size - 1), b = r.int(0, size - 1); if (a !== b) pairs.set(Math.min(a, b) * size + Math.max(a, b), [a, b]) }
    return { near: lists(size, [...pairs.values()]), start: r.int(0, size - 1) }
  },
  worst: (n) => ({ near: Array.from({ length: n }, (_, i) => [i - 1, i + 1].filter((x) => x >= 0 && x < n)), start: 0 }),
  same: 'any order inside',

  approaches: [
    {
      id: 'search-all-huts-each-day',
      name: 'Look through all huts on every day',
      time: 'O(n · (n + m))', space: 'O(n)',
      cost: 'In a chain every day brings one new hut, so there are up to n days. Each day looks through all n huts and, at worst, along all m paths.',
      idea: [
        'Write down for each hut the day on which you can be there. At first only `start` is known, with day 0.',
        'For each following day look through all huts without a day. A hut belongs to this day if one of its neighbours has the day before. When a day brings no new hut, nothing will come after it either.',
      ],
      right: 'If you can be at a hut on day 5 at the earliest, the last hut before it was reached on day 4, and none of its neighbours sooner. So the hut turns up exactly in round 5: not later, because of this neighbour, and not earlier, because no neighbour had an earlier day.',
      use: 'Good to check a faster way, and enough for a few hundred huts.',
      views: { graph: { type: 'graph', label: 'beside a hut: its day' }, days: { type: 'map', label: 'day: huts' } },
      *steps({ near, start }) {
        const nodes = nodesOf(near), edges = pairsOf(near), day = near.map(() => -1), days = [[start]]
        day[start] = 0
        const draw = (at, say, vars, fresh = [], before = []) => ({
          at, say, vars,
          graph: { nodes, edges, tone: { good: nodes.filter((i) => day[i] >= 0), pair: before, now: fresh }, paths: { now: edges.filter(([a, b]) => (fresh.includes(a) && before.includes(b)) || (fresh.includes(b) && before.includes(a))) }, notes: Object.fromEntries(nodes.filter((i) => day[i] >= 0).map((i) => [i, day[i]])) },
          days: { pairs: table(days), tone: { good: days.map((_, d) => d), now: fresh.length ? [days.length - 1] : [] } },
        })
        yield draw('begin', `Day 0: you are at hut ${start}. For the other huts no day is known.`, {}, [start])
        for (;;) {
          const d = days.length, before = days[d - 1], fresh = nodes.filter((hut) => day[hut] < 0 && near[hut].some((other) => day[other] === d - 1))
          if (!fresh.length) {
            const left = nodes.filter((i) => day[i] < 0)
            yield draw('end', left.length ? `Day ${d}: look through all huts. ${list(left)} ${left.length === 1 ? 'has' : 'have'} no neighbour from day ${d - 1}, so nothing new comes, also not later.` : `Day ${d}: every hut has its day already. That was all.`, { today: d }, [], before)
            return days
          }
          for (const hut of fresh) day[hut] = d
          days.push(fresh)
          yield draw('look', `Day ${d}: look through all huts without a day. ${list(fresh)} ${fresh.length === 1 ? 'has' : 'have'} a neighbour from day ${d - 1}.`, { today: d }, fresh, before)
        }
      },
      code: {
        python: `
def huts_by_day(near, start):
    n = len(near)
    day = [-1] * n                             #@ begin
    day[start] = 0                             #@ begin
    days = [[start]]                           #@ begin

    while True:
        today = len(days)                      #@ look
        found = []                             #@ look
        for hut in range(n):                   #@ look
            if day[hut] == -1 and any(day[other] == today - 1 for other in near[hut]):   #@ look
                day[hut] = today               #@ look
                found.append(hut)              #@ look
        if not found:                          #@ end
            return days                        #@ end
        days.append(found)                     #@ look
`,
        js: `
function hutsByDay(near, start) {
  const n = near.length;
  const day = Array(n).fill(-1);               //@ begin
  day[start] = 0;                              //@ begin
  const days = [[start]];                      //@ begin

  while (true) {
    const today = days.length, found = [];     //@ look
    for (let hut = 0; hut < n; hut++) {        //@ look
      if (day[hut] === -1 && near[hut].some((other) => day[other] === today - 1)) {   //@ look
        day[hut] = today;                      //@ look
        found.push(hut);                       //@ look
      }
    }
    if (found.length === 0) return days;       //@ end
    days.push(found);                          //@ look
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> hutsByDay(int[][] near, int start) {
    int n = near.length;
    int[] day = new int[n];                    //@ begin
    Arrays.fill(day, -1);                      //@ begin
    day[start] = 0;                            //@ begin
    List<List<Integer>> days = new ArrayList<>();   //@ begin
    days.add(List.of(start));                  //@ begin

    while (true) {
      int today = days.size();                 //@ look
      List<Integer> found = new ArrayList<>(); //@ look
      for (int hut = 0; hut < n; hut++) {      //@ look
        if (day[hut] == -1 && hasNeighbourOf(today - 1, near[hut], day)) {   //@ look
          day[hut] = today;                    //@ look
          found.add(hut);                      //@ look
        }
      }
      if (found.isEmpty()) return days;        //@ end
      days.add(found);                         //@ look
    }
  }

  static boolean hasNeighbourOf(int wanted, int[] neighbours, int[] day) {
    for (int other : neighbours) if (day[other] == wanted) return true;
    return false;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasNeighbourOf(int wanted, const vector<int>& neighbours, const vector<int>& day) {
  for (int other : neighbours) if (day[other] == wanted) return true;
  return false;
}

vector<vector<int>> hutsByDay(const vector<vector<int>>& near, int start) {
  int n = near.size();
  vector<int> day(n, -1);                      //@ begin
  day[start] = 0;                              //@ begin
  vector<vector<int>> days{{start}};           //@ begin

  while (true) {
    int today = days.size();                   //@ look
    vector<int> found;                         //@ look
    for (int hut = 0; hut < n; hut++) {        //@ look
      if (day[hut] == -1 && hasNeighbourOf(today - 1, near[hut], day)) {   //@ look
        day[hut] = today;                      //@ look
        found.push_back(hut);                  //@ look
      }
    }
    if (found.empty()) return days;            //@ end
    days.push_back(found);                     //@ look
  }
}
`,
      },
    },
    {
      id: 'collect-the-next-day',
      name: 'Collect tomorrow from the huts of today',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each hut is in the list of a day once and looks at its neighbours once. So each of the m paths is looked at from both of its ends.',
      idea: [
        'A hut that is new tomorrow must be a neighbour of a hut from today. So it is enough to go through the huts of today and ask each for its neighbours.',
        'Every neighbour that was not found before goes into the list for tomorrow and is marked at once. When the day is through, the list for tomorrow becomes the list of today. An empty list is the end.',
      ],
      right: 'All neighbours of today are found today or were found before. So a hut can only be missing from the list for tomorrow if it was found earlier, on a day that is at least as good. The mark also takes care that a hut with two neighbours from today gets into the list only once.',
      use: 'When you need the rings themselves, or only want to know how many there are.',
      views: { graph: { type: 'graph', label: 'huts and paths' }, days: { type: 'map', label: 'day: huts' }, tomorrow: { type: 'set', label: 'found for tomorrow' } },
      *steps({ near, start }) {
        const nodes = nodesOf(near), edges = pairsOf(near), found = near.map(() => false), days = []
        let today = [start], tomorrow = []
        found[start] = true
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say, vars: { today },
          graph: { nodes, edges, tone: { good: days.flat(), pair: tomorrow, ...tone }, paths },
          days: { pairs: table(days), tone: { good: days.map((_, d) => d) } }, tomorrow: { cells: tomorrow, tone: { pair: tomorrow } },
        })
        yield draw('begin', `The list of day 0 holds only ${start}. Mark it as found.`, { now: [start] })
        while (today.length) {
          days.push(today)
          tomorrow = []
          yield draw('day', `Write down day ${days.length - 1}: ${list(today)}. Now ask ${today.length === 1 ? 'this hut' : 'these huts one by one'} for new neighbours.`, { now: today })
          for (const hut of today) {
            const fresh = near[hut].filter((x) => !found[x])
            for (const other of fresh) { found[other] = true; tomorrow.push(other) }
            yield draw(fresh.length ? ['ask', 'add'] : 'ask', fresh.length ? `Ask ${hut}. ${list(fresh)} ${fresh.length === 1 ? 'is' : 'are'} new, so ${fresh.length === 1 ? 'it belongs' : 'they belong'} to tomorrow.` : near[hut].length ? `Ask ${hut}. Its ${near[hut].length === 1 ? `neighbour ${near[hut][0]} was` : `neighbours ${list(near[hut])} were`} found before, so nothing is added.` : `Ask ${hut}. It has no neighbours.`, { now: [hut] }, { now: fresh.map((x) => [hut, x]) })
          }
          today = tomorrow
        }
        const left = nodes.filter((i) => !found[i])
        yield draw('end', `Nobody was found for tomorrow, so this is the end.${left.length ? ` ${list(left)} can never be reached.` : ''}`, { gone: left })
        return days
      },
      code: {
        python: `
def huts_by_day(near, start):
    found = [False] * len(near)                #@ begin
    found[start] = True                        #@ begin
    days, today = [], [start]                  #@ begin

    while today:
        days.append(today)                     #@ day
        tomorrow = []                          #@ day
        for hut in today:                      #@ ask
            for other in near[hut]:            #@ ask
                if not found[other]:           #@ ask
                    found[other] = True        #@ add
                    tomorrow.append(other)     #@ add
        today = tomorrow

    return days                                #@ end
`,
        js: `
function hutsByDay(near, start) {
  const found = Array(near.length).fill(false);   //@ begin
  found[start] = true;                         //@ begin
  const days = [];                             //@ begin
  let today = [start];                         //@ begin

  while (today.length > 0) {
    days.push(today);                          //@ day
    const tomorrow = [];                       //@ day
    for (const hut of today) {                 //@ ask
      for (const other of near[hut]) {         //@ ask
        if (!found[other]) {                   //@ ask
          found[other] = true;                 //@ add
          tomorrow.push(other);                //@ add
        }
      }
    }
    today = tomorrow;
  }

  return days;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> hutsByDay(int[][] near, int start) {
    boolean[] found = new boolean[near.length];   //@ begin
    found[start] = true;                       //@ begin
    List<List<Integer>> days = new ArrayList<>();   //@ begin
    List<Integer> today = List.of(start);      //@ begin

    while (!today.isEmpty()) {
      days.add(today);                         //@ day
      List<Integer> tomorrow = new ArrayList<>();   //@ day
      for (int hut : today) {                  //@ ask
        for (int other : near[hut]) {          //@ ask
          if (!found[other]) {                 //@ ask
            found[other] = true;               //@ add
            tomorrow.add(other);               //@ add
          }
        }
      }
      today = tomorrow;
    }

    return days;                               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> hutsByDay(const vector<vector<int>>& near, int start) {
  vector<bool> found(near.size(), false);      //@ begin
  found[start] = true;                         //@ begin
  vector<vector<int>> days;                    //@ begin
  vector<int> today{start};                    //@ begin

  while (!today.empty()) {
    days.push_back(today);                     //@ day
    vector<int> tomorrow;                      //@ day
    for (int hut : today) {                    //@ ask
      for (int other : near[hut]) {            //@ ask
        if (!found[other]) {                   //@ ask
          found[other] = true;                 //@ add
          tomorrow.push_back(other);           //@ add
        }
      }
    }
    today = tomorrow;
  }

  return days;                                 //@ end
}
`,
      },
    },
    {
      id: 'one-queue',
      name: 'Keep one queue, and a day for each hut',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'Each hut goes into the queue once, because it has a day from that moment on. When it leaves, its neighbours are looked at once: 2 · m looks in total.',
      idea: [
        'You do not have to keep the days apart while you walk. Put every new hut at the back of one queue and always go on with the hut at the front.',
        'When a hut is found, it gets the day of the hut that found it, plus 1. This number says later into which list it belongs, and it also serves as the mark that the hut is known.',
      ],
      right: 'The queue hands out huts in the order in which they were found. While huts of day 2 leave at the front, only huts of day 3 join at the back. So no hut of day 3 can leave before the last one of day 2, and the first hut that finds another one always has the smallest possible day.',
      use: 'The usual form of this walk. With the day of each hut you can answer at once how far any hut is from the start.',
      views: { graph: { type: 'graph', label: 'beside a hut: its day' }, waiting: { type: 'queue', label: 'queue of found huts' }, days: { type: 'map', label: 'day: huts' } },
      *steps({ near, start }) {
        const nodes = nodesOf(near), edges = pairsOf(near), day = near.map(() => -1), waiting = [start], days = []
        day[start] = 0
        const draw = (at, say, tone = {}, paths = {}) => ({
          at, say,
          graph: { nodes, edges, tone: { good: days.flat(), pair: waiting, ...tone }, paths, notes: Object.fromEntries(nodes.filter((i) => day[i] >= 0).map((i) => [i, day[i]])) },
          waiting: { cells: waiting, tone: { pair: waiting.map((_, i) => i) } }, days: { pairs: table(days), tone: { good: days.map((_, d) => d) } },
        })
        yield draw('begin', `Hut ${start} gets day 0 and is the first in the queue.`)
        while (waiting.length) {
          const hut = waiting.shift()
          if (day[hut] === days.length) days.push([])
          days[day[hut]].push(hut)
          yield draw(days[day[hut]].length === 1 ? ['take', 'new'] : 'take', days[day[hut]].length === 1 ? `Take ${hut} from the front. It is the first hut of day ${day[hut]}, so a new list begins.` : `Take ${hut} from the front. It belongs to day ${day[hut]} as well.`, { now: [hut] })
          const fresh = near[hut].filter((x) => day[x] < 0)
          for (const other of fresh) { day[other] = day[hut] + 1; waiting.push(other) }
          yield draw(fresh.length ? ['look', 'join'] : 'look', fresh.length ? `${list(fresh)} ${fresh.length === 1 ? 'has' : 'have'} no day yet. From ${hut} it is one day more: ${day[hut]} + 1 = ${day[hut] + 1}. Put ${fresh.length === 1 ? 'it' : 'them'} at the back.` : near[hut].length ? `${near[hut].length === 1 ? `The neighbour ${near[hut][0]} has` : `The neighbours ${list(near[hut])} have`} a day already. An earlier hut found ${near[hut].length === 1 ? 'it' : 'them'}, so nothing changes.` : `${hut} has no neighbours, so nobody joins the queue.`, { now: [hut] }, { now: fresh.map((x) => [hut, x]) })
        }
        const left = nodes.filter((i) => day[i] < 0)
        yield draw('end', `The queue is empty.${left.length ? ` ${list(left)} never got a day, because no path leads there.` : ' Every hut has its day.'}`, { gone: left })
        return days
      },
      code: {
        python: `
from collections import deque

def huts_by_day(near, start):
    day = [-1] * len(near)                     #@ begin
    day[start] = 0                             #@ begin
    waiting = deque([start])                   #@ begin
    days = []

    while waiting:
        hut = waiting.popleft()                #@ take
        if day[hut] == len(days):              #@ take
            days.append([])                    #@ new
        days[day[hut]].append(hut)             #@ take
        for other in near[hut]:                #@ look
            if day[other] == -1:               #@ look
                day[other] = day[hut] + 1      #@ join
                waiting.append(other)          #@ join

    return days                                #@ end
`,
        js: `
function hutsByDay(near, start) {
  const day = Array(near.length).fill(-1);     //@ begin
  day[start] = 0;                              //@ begin
  const waiting = [start];                     //@ begin
  const days = [];

  // The queue begins at \`front\`. Nothing is moved when a hut leaves.
  for (let front = 0; front < waiting.length; front++) {
    const hut = waiting[front];                //@ take
    if (day[hut] === days.length) days.push([]);   //@ take new
    days[day[hut]].push(hut);                  //@ take
    for (const other of near[hut]) {           //@ look
      if (day[other] === -1) {                 //@ look
        day[other] = day[hut] + 1;             //@ join
        waiting.push(other);                   //@ join
      }
    }
  }

  return days;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> hutsByDay(int[][] near, int start) {
    int[] day = new int[near.length];          //@ begin
    Arrays.fill(day, -1);                      //@ begin
    day[start] = 0;                            //@ begin
    Queue<Integer> waiting = new ArrayDeque<>();   //@ begin
    waiting.add(start);                        //@ begin
    List<List<Integer>> days = new ArrayList<>();

    while (!waiting.isEmpty()) {
      int hut = waiting.remove();              //@ take
      if (day[hut] == days.size()) days.add(new ArrayList<>());   //@ take new
      days.get(day[hut]).add(hut);             //@ take
      for (int other : near[hut]) {            //@ look
        if (day[other] == -1) {                //@ look
          day[other] = day[hut] + 1;           //@ join
          waiting.add(other);                  //@ join
        }
      }
    }

    return days;                               //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> hutsByDay(const vector<vector<int>>& near, int start) {
  vector<int> day(near.size(), -1);            //@ begin
  day[start] = 0;                              //@ begin
  queue<int> waiting;                          //@ begin
  waiting.push(start);                         //@ begin
  vector<vector<int>> days;

  while (!waiting.empty()) {
    int hut = waiting.front();                 //@ take
    waiting.pop();                             //@ take
    if (day[hut] == (int)days.size()) days.push_back({});   //@ take new
    days[day[hut]].push_back(hut);             //@ take
    for (int other : near[hut]) {              //@ look
      if (day[other] == -1) {                  //@ look
        day[other] = day[hut] + 1;             //@ join
        waiting.push(other);                   //@ join
      }
    }
  }

  return days;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the first way it finds, however long it is',
      js: `
function hutsByDay(near, start) {
  const days = [], seen = near.map(() => false);
  const walk = (hut, day) => {
    seen[hut] = true;
    (days[day] ??= []).push(hut);
    for (const other of near[hut]) if (!seen[other]) walk(other, day + 1);
  };
  walk(start, 0);
  return days;
}
`,
    },
    {
      name: 'Marks a hut only when it leaves the queue',
      js: `
function hutsByDay(near, start) {
  const done = near.map(() => false), days = [];
  let today = [start];
  while (today.length) {
    days.push(today);
    const tomorrow = [];
    for (const hut of today) {
      done[hut] = true;
      for (const other of near[hut]) if (!done[other]) tomorrow.push(other);
    }
    if (days.length > near.length) return days;
    today = tomorrow;
  }
  return days;
}
`,
    },
    {
      name: 'Goes on the same day from a hut that was only just reached',
      js: `
function hutsByDay(near, start) {
  const reached = near.map((_, i) => i === start), days = [[start]];
  while (true) {
    const found = [];
    for (let hut = 0; hut < near.length; hut++) if (!reached[hut] && near[hut].some((x) => reached[x])) { reached[hut] = true; found.push(hut); }
    if (!found.length) return days;
    days.push(found);
  }
}
`,
    },
    {
      name: 'Adds the huts without a way as a last day',
      js: `
function hutsByDay(near, start) {
  const seen = near.map((_, i) => i === start), days = [];
  let today = [start];
  while (today.length) {
    days.push(today);
    const tomorrow = [];
    for (const hut of today) for (const other of near[hut]) if (!seen[other]) { seen[other] = true; tomorrow.push(other); }
    today = tomorrow;
  }
  const rest = near.map((_, i) => i).filter((i) => !seen[i]);
  return rest.length ? [...days, rest] : days;
}
`,
    },
  ],
  mistakes: [
    { title: 'Walking one way to its end first', text: 'Recursion or a stack also finds all huts, but it may come to one of them by a long detour and count too many days. Only when the huts take turns in the order they were found is the first way also the shortest.', wrong: 'Takes the first way it finds, however long it is', shows: { near: lists(4, [[0, 1], [1, 2], [2, 3], [3, 0]]), start: 0 } },
    { title: 'Marking a hut too late', text: 'If a hut counts as found only when it leaves the queue, each of its neighbours can put it there again before that. It then stands in the answer several times. Mark it when it goes in.', wrong: 'Marks a hut only when it leaves the queue', shows: { near: lists(4, [[0, 1], [0, 2], [1, 3], [2, 3]]), start: 0 } },
    { title: 'Using what was found today already today', text: 'If you look through all huts and give out days at once, a hut found a moment ago already helps the next one. Ask for a neighbour from the day before, not just for any that is known.', wrong: 'Goes on the same day from a hut that was only just reached', shows: { near: lists(3, [[0, 1], [1, 2]]), start: 0 } },
    { title: 'Taking the queue out of a list with shift', text: 'In JavaScript `shift()` and in Python `pop(0)` move up all the entries behind the first one. With 20,000 huts that can take longer than the walk itself. Use a `deque`, or a counter for the front.' },
  ],
  questions: [
    { q: 'What is breadth-first search?', a: 'This walk: first everything next to the start, then everything next to that, and so on. A queue makes sure of the order. The short name is BFS.' },
    { q: 'How do I know where one ring ends in the queue?', a: 'Either each point carries its own number, as in the third way here. Or you note the length of the queue at the beginning of a round: exactly so many points belong to the current ring.' },
    { q: 'Does it also work if the paths have different lengths?', a: 'No. Then a way with three short paths can be better than one with a single long path, and the first way found is not always the best. For that there is Dijkstra’s algorithm, which takes the nearest point next instead of the oldest.' },
    { q: 'How much memory does the queue need?', a: 'As many places as the largest two rings have points. In a star that is nearly all of them, in a chain only one or two. In JavaScript the third solution only moves `front` on, so its list keeps every point that was found.' },
  ],
  related: ['fewest-links-between-two-points', 'walk-a-graph-to-the-end-first', 'level-order-of-a-tree', 'is-there-a-way-between-two-points'],
}
