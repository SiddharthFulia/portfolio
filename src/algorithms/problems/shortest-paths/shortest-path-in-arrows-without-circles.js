const NO_WAY = 1000000
const rooms = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const plus = (a, s) => `${a} ${s < 0 ? '-' : '+'} ${Math.abs(s)}`
const seconds = (s) => (s < 0 ? `gives back ${-s} s` : `takes ${s} s`)
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
const shown = (row) => row.map((x) => (x === NO_WAY ? '' : x))
// The first sample: every arrow leads to the right
const spots = (n, doors) => (String(doors) === '1,2,7,0,1,4,3,1,-3,1,4,2,0,3,6,4,2,1,5,3,1,3,4,5' ? { pos: [[0, 1.05], [1.4, 1.15], [3.1, 0.8], [0.95, 0.1], [2.3, 0], [0, 0]] } : {})
const map = (n, doors, more = {}) => ({ nodes: rooms(n), edges: doors, ...spots(n, doors), ...more })
// Rooms in a line, so that every door leads to the right. Shorter than n if there is a circle.
const lineUp = (n, doors) => {
  const next = rooms(n).map(() => []), open = Array(n).fill(0)
  for (const [a, b] of doors) { next[a].push(b); open[b]++ }
  const line = rooms(n).filter((x) => !open[x])
  for (const x of line) for (const y of next[x]) if (--open[y] === 0) line.push(y)
  return line
}

export default {
  rank: 311,
  title: 'Shortest path in arrows without circles',
  known: ['shortest path in a DAG', 'topological sort'],
  also: ['shortest path in a directed acyclic graph', 'DAG relaxation', 'negative lengths without a cycle'],
  level: 'medium',
  tags: ['shortest path', 'topological order', 'dynamic programming', 'graph'],
  topics: ['dijkstra-bellman', 'topological-sort', 'graphs'],
  about: 'A race through a castle against the clock: most doors cost seconds, some give a few back. How quickly can you be in each room?',

  task: [
    'In a game show you run through a castle with `n` rooms, numbered from 0 to `n - 1`. A door `[a, b, s]` leads from room `a` to room `b` and only in this direction. Passing it takes `s` seconds. Behind some doors a bonus is waiting that turns the clock back: then `s` is negative. No chain of doors ever leads back into a room you have left.',
    'You begin in room `start` with the clock at 0. Return a list with the least number the clock can show in each room. A room that cannot be reached gets 1000000.',
  ],
  call: {
    name: 'bestTimes',
    takes: {
      n: { type: 'int', label: 'Rooms', min: 1, max: 10000, most: 8 },
      doors: { type: 'int[][]', label: 'Doors (from, to, seconds)', min: -60, max: 9999, least: 0, upTo: 20000, most: 11 },
      start: { type: 'int', label: 'Start', min: 0, max: 9999 },
    },
    gives: 'int[]',
    valid({ n, doors, start }) {
      for (const door of doors) {
        if (door.length !== 3) return 'Each door needs two rooms and its seconds, such as [0, 3, -5].'
        const [a, b, s] = door, far = [a, b].find((x) => x < 0 || x >= n)
        if (far !== undefined) return `There is no room ${far}. With ${n} rooms the last one is ${n - 1}.`
        if (Math.abs(s) > 60) return 'A door takes at most 60 seconds or gives at most 60 back.'
      }
      if (start >= n) return `There is no room ${start} to start in.`
      if (lineUp(n, doors).length < n) return 'These doors lead round in a circle. In this castle you never come back.'
    },
  },
  examples: [
    { in: { n: 6, doors: [[1, 2, 7], [0, 1, 4], [3, 1, -3], [1, 4, 2], [0, 3, 6], [4, 2, 1], [5, 3, 1], [3, 4, 5]], start: 0 }, out: [0, 3, 6, 6, 5, 1000000], why: 'The door from 0 to 1 takes 4 seconds. Over room 3 it is 6 seconds first, but then 3 come back, so only 3. No door leads into 5.' },
    { in: { n: 4, doors: [[2, 1, -4], [1, 0, 3], [2, 0, 1]], start: 2 }, out: [-1, -4, 0, 1000000], why: 'The clock may show less than 0. Room 0 is better reached over 1: -4 + 3 = -1.' },
    { in: { n: 3, doors: [[0, 1, 5], [1, 2, 8]], start: 1 }, out: [1000000, 0, 8], why: 'The door between 0 and 1 leads into the start, not out of it.' },
  ],
  limits: [
    { is: '1 to 10,000 rooms and 0 to 20,000 doors', so: 'Looking at each door once is fine. Thousands of rounds over all doors already take a while.' },
    { is: 'Each door takes -60 to 60 seconds', met: ({ doors }) => doors.some((d) => d[2] === -60) || doors.some((d) => d[2] === 60), so: 'No way takes more than 600,000 seconds, so 1000000 is never a real time.' },
    { is: 'No chain of doors leads back', so: 'So negative numbers do no harm: nobody can run in a circle and collect the same bonus again and again.' },
  ],
  hints: [
    'With negative numbers the quickest room so far is not final. In the first example, what happens to room 1 when you get there over room 3?',
    'When is the time of a room certainly final? As soon as all doors that lead into it have been tried, each from a room whose time is final.',
    'So the order in which you treat the rooms decides. Which rooms can be treated first, and which ones after them?',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'rooms, and the seconds for each door', directed: true }, clock: { type: 'row', label: 'least time on the clock in each room' } },
    *steps({ n, doors, start }) {
      const draw = (say, clock, way = [], look = 'good') => ({ say, map: map(n, doors, { tone: { now: way.includes(start) ? [] : [start], [look]: way }, paths: { [look]: pairs(way) } }), clock: { cells: clock, tone: { [look]: way.slice(-1) } } })
      yield draw('You start in room 0 with the clock at 0. Wanted is the least time the clock can show when you enter each room.', [0, '', '', '', '', ''])
      yield draw('Through the door from 0 to 1 the clock shows 4 in room 1.', [0, 4, '', '', '', ''], [0, 1], 'pair')
      yield draw('Over room 3 it shows 6 first. The door from there to 1 gives back 3 seconds: 6 - 3 = 3. That is better than 4.', [0, 3, '', 6, '', ''], [0, 3, 1])
      yield draw('From 1 on to 4 it is 3 + 2 = 5, and further to 2 it is 5 + 1 = 6.', [0, 3, 6, 6, 5, ''], [0, 3, 1, 4, 2])
      yield draw('From 5 a door leads to 3, but none leads into 5. Nobody gets there, so 5 has no time.', [0, 3, 6, 6, 5, ''], [5], 'bad')
      yield draw('Asked for is the whole list. For the room without a time write 1000000.', [0, 3, 6, 6, 5, '∞'], [0, 3, 1, 4, 2])
    },
  },
  cases: [
    { name: 'One room', in: { n: 1, doors: [], start: 0 } },
    { name: 'No door leaves the start', in: { n: 3, doors: [[0, 1, 2], [1, 2, -2]], start: 2 } },
    { name: 'The bonus comes at the end', in: { n: 5, doors: [[0, 1, 1], [1, 2, 1], [0, 3, 40], [3, 4, 20], [4, 1, -60]], start: 0 } },
    { name: 'Room numbers against the direction', in: { n: 5, doors: [[1, 0, 2], [2, 1, 2], [3, 2, 2], [4, 3, 2], [4, 2, 5], [3, 1, 3]], start: 4 } },
    { name: 'A bonus where nobody gets', in: { n: 6, doors: [[0, 1, 5], [2, 1, -9], [3, 2, -9], [1, 4, 1], [3, 5, 2], [5, 4, -8]], start: 0 } },
    { name: 'Many rooms before the start', in: { n: 7, doors: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 4], [4, 5, -2], [3, 5, 3], [2, 6, 1], [5, 6, 1]], start: 3 } },
    { name: 'Two doors between the same rooms', in: { n: 3, doors: [[0, 2, 6], [0, 2, 3], [2, 1, -1], [2, 1, 1]], start: 0 } },
    { name: 'Everything gives time back', in: { n: 5, doors: [[0, 1, -60], [1, 2, -60], [0, 2, -60], [2, 3, -60], [3, 4, -60], [1, 4, -60]], start: 0 } },
  ],
  large: [300, 10000],
  random(r, n = r.int(2, 8)) {
    const order = r.shuffle(rooms(n)), doors = [], big = n > 8
    if (big) while (doors.length < 2 * n) { const i = r.int(0, n - 2); doors.push([order[i], order[Math.min(n - 1, i + r.int(1, 90))], r.int(-60, 60)]) }
    else for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (doors.length < 11 && r.chance(0.5)) doors.push([order[i], order[j], r.int(-6, 9)])
    return { n, doors: r.shuffle(doors), start: order[big ? 0 : r.int(0, Math.min(2, n - 1))] }
  },
  // A long chain listed from its end, with a slow shortcut into each of its rooms
  worst(n) {
    const doors = [], long = Math.min(n, 480)
    for (let i = n - 1; i >= long; i--) doors.push([i % long, i, 1 + (i % 9)])
    for (let i = long - 1; i > 0; i--) doors.push([i - 1, i, -1])
    for (let i = 0; doors.length < 2 * n; i++) doors.push([0, 1 + (i % (n - 1)), 60])
    return { n, doors, start: 0 }
  },

  approaches: [
    {
      id: 'round-after-round',
      name: 'Try all doors, round after round',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'If the doors are listed in an unlucky order, each of up to n rounds brings the right time only one room further, and each round looks at all m doors.',
      idea: [
        'Write down the least time known so far for each room: 0 for the start, nothing for the others.',
        'Go through the list of doors. If the room in front of a door has a time, add the seconds of the door. Is that less than the time of the room behind it? Then write down the smaller one. After the last door begin again, until a whole round changes nothing.',
      ],
      right: 'Every time written down belongs to a real way, so none is too small. On the best way to a room, the first door is right after round 1, the second after round 2 at the latest, and so on. A way has fewer than n doors, because no room comes twice. So after that nothing can change any more.',
      use: 'Works for every network in which no circle has a total below 0, even with circles. Here it does far more than is needed.',
      views: { map: { type: 'graph', label: 'number at a room: least time so far', directed: true }, clock: { type: 'row', label: 'least time so far' } },
      *steps({ n, doors, start }) {
        const time = Array(n).fill(NO_WAY), from = Array(n).fill(null)
        time[start] = 0
        const tree = () => rooms(n).filter((x) => from[x] !== null).map((x) => [from[x], x])
        const draw = (at, say, vars = {}, door) => ({ at, say, vars, map: map(n, doors, { notes: shown(time), tone: door ? { pair: [door[0]], now: [door[1]] } : { kept: rooms(n).filter((x) => time[x] < NO_WAY) }, paths: { pair: tree(), ...(door ? { now: [[door[0], door[1]]] } : {}) } }), clock: { cells: shown(time), tone: door ? { now: [door[1]] } : {} } })
        yield draw('begin', `Wanted is the least time for each room. Only the start ${start} has one so far: 0.`)
        for (let round = 1, count = 0; ; round++) {
          let changed = 0
          for (const [a, b, s] of doors) {
            if (time[a] === NO_WAY || time[a] + s >= time[b]) continue
            const before = time[b]
            time[b] = time[a] + s
            from[b] = a
            changed++
            if (++count <= 60) yield draw('better', `Round ${round}: from ${a} to ${b} the door ${seconds(s)}. ${plus(time[a], s)} = ${time[b]}, ${before === NO_WAY ? `the first time for ${b}` : `less than ${before}`}.`, { round }, [a, b])
          }
          if (!changed) { yield draw('still', `Round ${round} changed nothing. So no door makes a time better any more, and all are final.`, { round }); break }
          yield draw('again', `Round ${round} is over. A room that has just got a better time may have passed on its old one before. Try all doors again.`, { round })
        }
        yield draw('end', `Return the list.${time.includes(NO_WAY) ? ' Rooms without a time stay at 1000000.' : ''}`)
        return time
      },
      code: {
        python: `
def best_times(n, doors, start):
    NO_WAY = 1000000
    time = [NO_WAY] * n                            #@ begin
    time[start] = 0                                #@ begin
    changed = True
    while changed:                                 #@ again still
        changed = False                            #@ again
        for a, b, s in doors:
            if time[a] != NO_WAY and time[a] + s < time[b]:   #@ better
                time[b] = time[a] + s              #@ better
                changed = True
    return time                                    #@ end
`,
        js: `
function bestTimes(n, doors, start) {
  const NO_WAY = 1000000;
  const time = Array(n).fill(NO_WAY);                //@ begin
  time[start] = 0;                                   //@ begin
  let changed = true;
  while (changed) {                                  //@ again still
    changed = false;                                 //@ again
    for (const [a, b, s] of doors) {
      if (time[a] !== NO_WAY && time[a] + s < time[b]) {   //@ better
        time[b] = time[a] + s;                       //@ better
        changed = true;
      }
    }
  }
  return time;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTimes(int n, int[][] doors, int start) {
    final int NO_WAY = 1000000;
    int[] time = new int[n];
    Arrays.fill(time, NO_WAY);                       //@ begin
    time[start] = 0;                                 //@ begin
    boolean changed = true;
    while (changed) {                                //@ again still
      changed = false;                               //@ again
      for (int[] door : doors) {
        int a = door[0], b = door[1], s = door[2];
        if (time[a] != NO_WAY && time[a] + s < time[b]) {   //@ better
          time[b] = time[a] + s;                     //@ better
          changed = true;
        }
      }
    }
    return time;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bestTimes(int n, const vector<vector<int>>& doors, int start) {
  const int NO_WAY = 1000000;
  vector<int> time(n, NO_WAY);                       //@ begin
  time[start] = 0;                                   //@ begin
  bool changed = true;
  while (changed) {                                  //@ again still
    changed = false;                                 //@ again
    for (const auto& door : doors) {
      int a = door[0], b = door[1], s = door[2];
      if (time[a] != NO_WAY && time[a] + s < time[b]) {   //@ better
        time[b] = time[a] + s;                       //@ better
        changed = true;
      }
    }
  }
  return time;                                       //@ end
}
`,
      },
    },
    {
      id: 'from-left-to-right',
      name: 'Line up the rooms, then go once through',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each room is put into the line once and taken once. Each door is looked at twice, once for the line and once for the times.',
      idea: [
        'First put all rooms into a line so that every door leads from left to right. Count for each room the doors that lead into it. A room with 0 may go into the line. Then its doors are done, so take 1 off the count of every room behind them, and whichever gets to 0 goes into the line next.',
        'Then walk along the line once. For each room, pass its time on through all of its doors, and write down whatever is smaller than before. Rooms without a time pass nothing on.',
      ],
      right: 'When you come to a room in the line, every door into it lies to the left and has been tried, each with the final time of the room in front of it. So its own time is final as well, whether the seconds are negative or not. Nothing to the right can lead back to it. So one walk is enough, and no room is looked at again.',
      use: 'Whenever arrows cannot lead back: plans, recipes, levels of a game. It is quicker than always taking the nearest open room from a heap, and that way also breaks down with negative numbers.',
      views: { map: { type: 'graph', label: 'number: first the open doors, later the time', directed: true }, line: { type: 'grid', label: 'rooms in line: every door leads to the right' } },
      *steps({ n, doors, start }) {
        const next = rooms(n).map(() => []), open = Array(n).fill(0), line = [], time = Array(n).fill(NO_WAY), from = Array(n).fill(null)
        for (const [a, b, s] of doors) { next[a].push([b, s]); open[b]++ }
        const lined = (times = false, tone = {}) => ({ rows: [rooms(n).map((_, i) => line[i] ?? ''), rooms(n).map((_, i) => (times && line[i] !== undefined && time[line[i]] < NO_WAY ? time[line[i]] : ''))], left: ['room', 'time'], tone })
        yield { at: 'count', say: 'Wanted is the least time for each room. First line them up. The number at each room is the number of doors that lead into it.', vars: {}, map: map(n, doors, { notes: [...open] }), line: lined() }
        const first = rooms(n).filter((x) => !open[x])
        line.push(...first)
        yield { at: 'free', say: `No door leads into ${list(first)}, so nothing has to come before ${first.length > 1 ? 'them. They go' : 'it. It goes'} into the line first.`, vars: {}, map: map(n, doors, { notes: [...open], tone: { kept: first } }), line: lined(false, { kept: first.map((_, i) => [0, i]) }) }
        for (let i = 0; i < line.length; i++) {
          const x = line[i], fresh = []
          for (const [y] of next[x]) if (--open[y] === 0) { line.push(y); fresh.push(y) }
          if (next[x].length) yield { at: fresh.length ? ['line', 'next'] : 'line', say: `${x} is in the line, so its doors are done: 1 less for ${list([...new Set(next[x].map(([y]) => y))])}. ${fresh.length ? `Nothing more leads into ${list(fresh)}: next in the line.` : 'Something else still leads into each of them.'}`, vars: { room: x }, map: map(n, doors, { notes: [...open], tone: { kept: line.filter((y) => y !== x && !fresh.includes(y)), now: [x], pair: fresh }, paths: { now: next[x].map(([y]) => [x, y]) } }), line: lined(false, { now: [[0, i]], pair: fresh.map((y) => [0, line.indexOf(y)]) }) }
        }
        time[start] = 0
        const tree = () => rooms(n).filter((x) => from[x] !== null).map((x) => [from[x], x])
        const at = line.indexOf(start), done = []
        const draw = (mark, say, x, fresh = []) => ({ at: mark, say, vars: x === undefined ? {} : { room: x }, map: map(n, doors, { notes: shown(time), tone: { good: done.filter((y) => time[y] < NO_WAY), now: x === undefined ? [] : [x], pair: fresh }, paths: { good: tree(), ...(x === undefined ? {} : { now: next[x].map(([y]) => [x, y]) }) } }), line: lined(true, { good: done.map((y) => line.indexOf(y)).filter((i) => time[line[i]] < NO_WAY).flatMap((i) => [[0, i], [1, i]]), now: x === undefined ? [[1, at]] : [[0, line.indexOf(x)], [1, line.indexOf(x)]], pair: fresh.map((y) => [1, line.indexOf(y)]) }) })
        yield draw('begin', `All rooms are in line, and every door leads to the right. Now the times: the clock shows 0 in room ${start}. Walk along the line once.`)
        for (const x of line) {
          if (time[x] === NO_WAY) { yield draw('skip', `Room ${x} has no time, and all doors into it have been tried. Nobody gets there, so it passes nothing on.`, x); continue }
          const fresh = [], text = []
          for (const [y, s] of next[x]) {
            const t = time[x] + s
            if (t < time[y]) { text.push(`${y} in ${plus(time[x], s)} = ${t}`); time[y] = t; from[y] = x; if (!fresh.includes(y)) fresh.push(y) }
          }
          yield draw(next[x].length ? ['pass', 'offer'] : 'pass', `${doors.some((d) => d[1] === x) ? `All doors into ${x} lie to the left and are tried` : `No door leads into ${x}`}, so its ${time[x]} is final. ${fresh.length ? `On to ${text.slice(0, 3).join(', ')}${text.length > 3 ? ' and so on' : ''}.` : next[x].length ? 'No door from here makes a time better.' : 'No door leads on.'}`, x, fresh)
          done.push(x)
        }
        yield { ...draw('end', `The end of the line. Each door was tried once, at the right moment.${time.includes(NO_WAY) ? ' Rooms without a time stay at 1000000.' : ''}`), line: lined(true, { good: rooms(n).filter((i) => time[line[i]] < NO_WAY).map((i) => [1, i]) }) }
        return time
      },
      code: {
        python: `
def best_times(n, doors, start):
    NO_WAY = 1000000
    behind = [[] for _ in range(n)]
    still_open = [0] * n                           #@ count
    for a, b, s in doors:
        behind[a].append((b, s))
        still_open[b] += 1                         #@ count

    line = [x for x in range(n) if still_open[x] == 0]   #@ free
    for room in line:                              #@ line
        for other, _ in behind[room]:              #@ line
            still_open[other] -= 1                 #@ line
            if still_open[other] == 0:
                line.append(other)                 #@ next

    time = [NO_WAY] * n
    time[start] = 0                                #@ begin
    for room in line:
        if time[room] == NO_WAY:                   #@ skip
            continue                               #@ skip
        for other, s in behind[room]:              #@ pass
            time[other] = min(time[other], time[room] + s)   #@ offer
    return time                                    #@ end
`,
        js: `
function bestTimes(n, doors, start) {
  const NO_WAY = 1000000;
  const behind = Array.from({ length: n }, () => []);
  const stillOpen = Array(n).fill(0);                //@ count
  for (const [a, b, s] of doors) {
    behind[a].push([b, s]);
    stillOpen[b]++;                                  //@ count
  }

  const line = [];
  for (let x = 0; x < n; x++) if (stillOpen[x] === 0) line.push(x);   //@ free
  for (const room of line) {                         //@ line
    for (const [other] of behind[room]) {            //@ line
      stillOpen[other]--;                            //@ line
      if (stillOpen[other] === 0) line.push(other);  //@ line next
    }
  }

  const time = Array(n).fill(NO_WAY);
  time[start] = 0;                                   //@ begin
  for (const room of line) {
    if (time[room] === NO_WAY) continue;             //@ skip
    for (const [other, s] of behind[room]) {         //@ pass
      time[other] = Math.min(time[other], time[room] + s);            //@ offer
    }
  }
  return time;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTimes(int n, int[][] doors, int start) {
    final int NO_WAY = 1000000;
    List<List<int[]>> behind = new ArrayList<>();
    for (int i = 0; i < n; i++) behind.add(new ArrayList<>());
    int[] stillOpen = new int[n];                    //@ count
    for (int[] door : doors) {
      behind.get(door[0]).add(new int[] {door[1], door[2]});
      stillOpen[door[1]]++;                          //@ count
    }

    List<Integer> line = new ArrayList<>();
    for (int x = 0; x < n; x++) if (stillOpen[x] == 0) line.add(x);   //@ free
    for (int i = 0; i < line.size(); i++) {          //@ line
      for (int[] door : behind.get(line.get(i))) {   //@ line
        stillOpen[door[0]]--;                        //@ line
        if (stillOpen[door[0]] == 0) line.add(door[0]);               //@ line next
      }
    }

    int[] time = new int[n];
    Arrays.fill(time, NO_WAY);
    time[start] = 0;                                 //@ begin
    for (int room : line) {
      if (time[room] == NO_WAY) continue;            //@ skip
      for (int[] door : behind.get(room)) {          //@ pass
        time[door[0]] = Math.min(time[door[0]], time[room] + door[1]);  //@ offer
      }
    }
    return time;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> bestTimes(int n, const vector<vector<int>>& doors, int start) {
  const int NO_WAY = 1000000;
  vector<vector<pair<int, int>>> behind(n);
  vector<int> stillOpen(n, 0);                       //@ count
  for (const auto& door : doors) {
    behind[door[0]].push_back({door[1], door[2]});
    stillOpen[door[1]]++;                            //@ count
  }

  vector<int> line;
  for (int x = 0; x < n; x++) if (stillOpen[x] == 0) line.push_back(x);   //@ free
  for (size_t i = 0; i < line.size(); i++) {         //@ line
    for (auto [other, s] : behind[line[i]]) {        //@ line
      stillOpen[other]--;                            //@ line
      if (stillOpen[other] == 0) line.push_back(other);                   //@ line next
    }
  }

  vector<int> time(n, NO_WAY);
  time[start] = 0;                                   //@ begin
  for (int room : line) {
    if (time[room] == NO_WAY) continue;              //@ skip
    for (auto [other, s] : behind[room]) {           //@ pass
      time[other] = min(time[other], time[room] + s);                     //@ offer
    }
  }
  return time;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Calls the room with the least time final',
      js: `
function bestTimes(n, doors, start) {
  const NO_WAY = 1000000, behind = Array.from({ length: n }, () => []), time = Array(n).fill(NO_WAY), left = new Set(time.keys());
  for (const [a, b, s] of doors) behind[a].push([b, s]);
  time[start] = 0;
  while (left.size) {
    let x = -1;
    for (const i of left) if (x < 0 || time[i] < time[x]) x = i;
    left.delete(x);
    if (time[x] === NO_WAY) break;
    for (const [y, s] of behind[x]) if (left.has(y)) time[y] = Math.min(time[y], time[x] + s);
  }
  return time;
}
`,
    },
    {
      name: 'Goes through the rooms by their numbers',
      js: `
function bestTimes(n, doors, start) {
  const NO_WAY = 1000000, behind = Array.from({ length: n }, () => []), time = Array(n).fill(NO_WAY);
  for (const [a, b, s] of doors) behind[a].push([b, s]);
  time[start] = 0;
  for (let x = 0; x < n; x++) {
    if (time[x] === NO_WAY) continue;
    for (const [y, s] of behind[x]) time[y] = Math.min(time[y], time[x] + s);
  }
  return time;
}
`,
    },
    {
      name: 'Puts only the start into the line at first',
      js: `
function bestTimes(n, doors, start) {
  const NO_WAY = 1000000, behind = Array.from({ length: n }, () => []), open = Array(n).fill(0), time = Array(n).fill(NO_WAY);
  for (const [a, b, s] of doors) { behind[a].push([b, s]); open[b]++; }
  time[start] = 0;
  const line = [start];
  for (const x of line) for (const [y, s] of behind[x]) {
    time[y] = Math.min(time[y], time[x] + s);
    if (--open[y] === 0) line.push(y);
  }
  return time;
}
`,
    },
    {
      name: 'Counts on from rooms that nobody gets to',
      js: `
function bestTimes(n, doors, start) {
  const NO_WAY = 1000000, behind = Array.from({ length: n }, () => []), open = Array(n).fill(0), time = Array(n).fill(NO_WAY);
  for (const [a, b, s] of doors) { behind[a].push([b, s]); open[b]++; }
  time[start] = 0;
  const line = [...time.keys()].filter((x) => !open[x]);
  for (const x of line) for (const [y, s] of behind[x]) {
    time[y] = Math.min(time[y], time[x] + s);
    if (--open[y] === 0) line.push(y);
  }
  return time;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the quickest room as final', text: 'That is right only if no door gives time back. Here a way that looks slow at first may get a bonus later and overtake. What makes a room final is that all doors into it have been tried.', wrong: 'Calls the room with the least time final', shows: { n: 4, doors: [[0, 1, 1], [0, 2, 5], [2, 1, -5], [1, 3, 1]], start: 0 } },
    { title: 'Trusting the room numbers', text: 'Room numbers do not have to rise from left to right. The line has to be worked out from the doors.', wrong: 'Goes through the rooms by their numbers', shows: { n: 3, doors: [[2, 1, 2], [1, 0, 2]], start: 2 } },
    { title: 'Leaving out rooms that lie before the start', text: 'They have no time, but their doors count. A room behind such a door never gets to 0 open doors if only the start is put into the line. So line up all rooms, wherever you start.', wrong: 'Puts only the start into the line at first', shows: { n: 4, doors: [[0, 1, 2], [3, 1, 2], [1, 2, 2]], start: 0 } },
    { title: 'Adding to 1000000', text: 'The 1000000 is a sign, not a time. If a bonus is added to it, 999991 comes out, which looks smaller and is written down as a real time.', wrong: 'Counts on from rooms that nobody gets to', shows: { n: 3, doors: [[1, 2, -9]], start: 0 } },
  ],
  questions: [
    { q: 'Why can the numbers be negative here without trouble?', a: 'Because no room can be entered twice. Negative numbers become a problem only if a circle brings the clock back further each time round. Then there is no least time at all.' },
    { q: 'And if I want the slowest way?', a: 'Take the larger number each time instead of the smaller one, and mark rooms that are not reached with a very small number. The line stays the same. In a network with circles this would not be possible.' },
    { q: 'Is the line always the same?', a: 'No, often there are many. Two rooms that are not joined by any chain of doors may stand in either order. The times come out the same with every one of them.' },
    { q: 'Do I need the line as a list?', a: 'No. You can try the doors of a room at the moment it is put into the line, since its time is final then. That saves the second walk. As two steps it is easier to follow.' },
    { q: 'How do I get the way itself?', a: 'Write down for each room from which one its best time came. From the goal follow these notes back to the start, and turn the list around.' },
  ],
  related: ['shortest-path-with-negative-lengths', 'order-tasks-by-what-they-need', 'longest-way-through-arrows', 'shortest-path-in-a-weighted-graph'],
}
