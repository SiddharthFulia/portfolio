const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rooms = (k) => (k === 1 ? '1 room' : `${k} rooms`)
const FIRST = [4, 0, -1, 2, 2, -1, 3]
const spots = (before) => (String(before) === String(FIRST) ? { pos: [[2.1, 0.1], [3.2, 0.1], [0, 0.7], [1, 1.4], [1, 0.1], [3.2, 1.4], [2.1, 1.4]] } : {})
const picture = (before) => ({ nodes: range(0, before.length), edges: before.flatMap((a, v) => (a < 0 ? [] : [[a, v]])), ...spots(before) })
const pairs = (way) => way.slice(1).map((v, i) => [way[i], v])
// A search that found some rooms one after the other, each from one of the last few before it
function searched(r, n, found, reach) {
  const order = r.shuffle(range(0, n)), before = Array(n).fill(-1)
  for (let i = 1; i < found; i++) before[order[i]] = order[i - r.int(1, Math.min(i, reach))]
  return { before, start: order[0], order }
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ none = 'goal !== start && before[goal] < 0', on = 'room !== start', turn = 'way.reverse()', last = 'way.push(start);' }) => `
function wayToRoom(before, start, goal) {
  if (${none}) return [];
  const way = [];
  let room = goal;
  while (${on}) { way.push(room); room = before[room]; }
  ${last}
  return ${turn};
}
`

export default {
  rank: 16006,
  title: 'Write the way from the table of steps',
  known: ['path reconstruction'],
  also: ['predecessor array', 'parent pointers after a search', 'print the shortest path', 'backtrack from the goal'],
  level: 'easy',
  sections: ['linked-lists'],
  parts: { 'shortest-paths': 'all-pairs' },
  tags: ['graph', 'simulation', 'linked list'],
  topics: ['graph-traversal', 'dijkstra-bellman'],
  about: 'A robot has searched a museum and noted for each room where it came from. Turn these notes into the way to one visitor.',

  task: [
    'A robot that guides visitors has searched a museum, beginning at its charger in the room `start`. The rooms are numbered from 0. Whenever it found a new room `v`, it noted in `before[v]` from which room it came in. The entry is -1 for the room `start` and for every room that it never found.',
    'A visitor waits in the room `goal`. Return the rooms on the way from `start` to `goal`, in the order in which the robot drives through them, with both ends.',
    'If the robot is there already, the way is this one room. If it never found the room `goal`, return an empty list.',
  ],
  call: {
    name: 'wayToRoom',
    takes: {
      before: { type: 'int[]', label: 'Came from', min: -1, max: 299999, least: 1, upTo: 300000, most: 8 },
      start: { type: 'int', label: 'Start', min: 0, max: 299999, most: 7 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 299999, most: 7 },
    },
    gives: 'int[]',
    valid({ before, start, goal }) {
      const n = before.length, fine = Array(n).fill(false)
      if (start >= n || goal >= n) return `There is no room ${Math.max(start, goal)}. With ${n} entries the last one is ${n - 1}.`
      if (before[start] !== -1) return 'The robot began in the room `start`, so its entry has to be -1.'
      fine[start] = true
      for (let v = 0; v < n; v++) {
        if (before[v] >= n) return `There is no room ${before[v]}. With ${n} entries the last one is ${n - 1}.`
        const seen = []
        let u = v
        while (before[u] >= 0 && !fine[u] && seen.length <= n) { seen.push(u); u = before[u] }
        if (seen.length && !fine[u]) return `The entry of room ${v} does not lead back to the room ${start}.`
        for (const x of seen) fine[x] = true
      }
    },
  },
  examples: [
    { in: { before: FIRST, start: 2, goal: 1 }, out: [2, 4, 0, 1], why: 'The robot came into room 1 from room 0, into 0 from 4, and into 4 from 2, where it began. Driven forwards that is 2, 4, 0, 1.' },
    { in: { before: FIRST, start: 2, goal: 5 }, out: [], why: 'Room 5 has the entry -1 and is not the start. The robot never found it.' },
    { in: { before: [2, 2, -1], start: 2, goal: 2 }, out: [2], why: 'The visitor stands beside the charger. Here -1 means that the way begins, so the answer is one room and not an empty list.' },
  ],
  limits: [
    { is: '1 to 300,000 rooms', so: 'A way can lead through all of them. Moving the whole list for each room would be 45 billion moves.' },
    { is: 'Each entry is -1 or a room from 0 to 299,999', so: 'Room 0 is a room like any other. Only -1 means that nothing comes before.', met: ({ before }) => before.includes(-1) && before.includes(before.length - 1) },
    { is: 'The notes fit together', so: 'Whoever goes back from a room that was found always gets to `start`, and never runs in a circle.', met: ({ before, start }) => before[start] === -1 },
  ],
  hints: [
    'From `start` the notes do not say which room comes next. From which end is there only one way to go?',
    'Go back from `goal`, one entry at a time. In which order do you get the rooms?',
    'Collect them as they come and turn the list round once at the end. Before that, ask what an entry of -1 means at the goal itself.',
  ],
  asks: {
    views: { map: { type: 'graph', label: 'rooms, arrows as the robot found them', directed: true }, before: { type: 'row', label: 'before: came from' } },
    *steps({ before }) {
      const draw = (say, tone = {}, paths = {}, cells = {}) => ({ say, map: { ...picture(before), tone, paths }, before: { cells: before, tone: cells } })
      yield draw('The robot began in room 2. Each arrow shows from which room it came into another.', { now: [2] }, {}, { now: [2] })
      yield draw('The same in the table: under room 1, the second one, stands 0. It came into room 1 from room 0.', { now: [0, 1] }, { now: [[0, 1]] }, { now: [1] })
      yield draw('The visitor waits in room 1. The way there is 2, 4, 0, 1, beginning at the charger.', { good: [2, 4, 0, 1] }, { good: [[2, 4], [4, 0], [0, 1]] }, { good: [4, 0, 1] })
      yield draw('Room 5 has the entry -1 as well. But no arrow leads there, so nobody can be fetched from it.', { bad: [5] }, {}, { bad: [5] })
    },
  },
  hidden: [
    { name: 'A single room', in: { before: [-1], start: 0, goal: 0 }, breaks: 'Taking every -1 for a room that was not found. Here it belongs to the start, and the way is [0].', catches: ['Gives nothing when the robot is there already'] },
    { name: 'A room nobody found', in: { before: [-1, 0, -1], start: 0, goal: 2 }, breaks: 'Returning the goal although no way leads there. Its entry is -1, and it is not the start.', catches: ['Hands out a room that was never found'] },
    { name: 'Right through room 0', in: { before: [2, 0, -1], start: 2, goal: 1 }, breaks: 'Asking whether the entry is larger than 0. Room 0 lies on this way, between 2 and 1.', catches: ['Takes room 0 for the end'] },
    { name: 'Next door', in: { before: [1, -1], start: 1, goal: 0 }, breaks: 'Forgetting one of the two ends, or naming the goal first. The way is [1, 0].', catches: ['Names the goal first', 'Leaves out the room of the charger'] },
    { name: 'Two doors at the start', in: { before: [-1, 0, 0, 2], start: 0, goal: 3 }, breaks: 'Driving on from the start into the first room that was found from it. Room 1 is a dead end, and the goal lies behind room 2.', catches: ['Goes forwards into the first room it finds'] },
    { name: 'The search went on', in: { before: [3, 0, 1, -1, 2], start: 3, goal: 0 }, breaks: 'Following the notes to the room that was found last. The visitor stands much nearer.', catches: ['Names the goal first'] },
    { name: 'Largest size, by chance', size: 300000, make: 'random', breaks: 'Going forwards without a plan. Most rooms have several others behind them, and only one way leads to the goal.', catches: ['Goes forwards into the first room it finds', 'Names the goal first'] },
    { name: 'Largest size, one long row', size: 300000, make: 'worst', want: ({ before }) => before.map((_, v) => v), breaks: 'Putting each room in front of the list. All that is there has to move, up to 299,999 entries each time.', catches: ['in-front: python, js, cpp'], near: ['in-front: java'] },
    { name: 'Largest size, a row in any order', size: 300000, make: (r, n) => { const { before, start, order } = searched(r, n, n, 1); return { before, start, goal: order[n - 1] } }, breaks: 'Calling a function inside itself for each room. 300,000 calls in one another are too many in most languages.', catches: ['in-front: python, js, cpp'], near: ['in-front: java'] },
    { name: 'Largest size, nobody came so far', size: 300000, make: (r, n) => { const { before, start, order } = searched(r, n, n >> 1, 2); return { before, start, goal: order[n - 1] } }, want: () => [], breaks: 'Searching half of the museum for a room without any note. One look at its entry is enough.', catches: ['Hands out a room that was never found'] },
  ],
  random(r, n) {
    if (n) { const { before, start, order } = searched(r, n, Math.max(2, n - 5), n); return { before, start, goal: order[Math.max(1, n - 6)] } }
    const size = r.int(1, 8), found = r.int(1, size), { before, start, order } = searched(r, size, found, 2)
    return { before, start, goal: r.chance(0.7) ? order[found - 1] : r.int(0, size - 1) }
  },
  worst: (n) => ({ before: range(-1, n - 1), start: 0, goal: n - 1 }),

  approaches: [
    {
      id: 'in-front',
      name: 'Go back and put each room in front',
      time: 'O(k²)', space: 'O(k)',
      cost: 'For k rooms on the way, each new one pushes all others one place further. That is 1 + 2 + 3 and so on, about 45 billion moves for 300,000 rooms.',
      idea: [
        'The goal knows from where it was reached, that room knows it too, and so on. So go back from the goal, entry by entry, until there is a -1.',
        'This gives the rooms in the wrong order, the last one first. So put each of them **in front** of the list, and the way grows from its end to its beginning.',
        'The list is a way only if the first room in it is `start`. Otherwise the -1 was the one of a room that nobody found.',
      ],
      right: 'Each entry names the room that comes just before. Put in front, it stands exactly there, so the list is a piece of the way at any moment, and its last room is the goal. It is the whole way as soon as it begins with the start.',
      use: 'For short ways. With a list that can grow in front without moving anything, it is as good as the other one.',
      views: { map: { type: 'graph', label: 'rooms, arrows as the robot found them', directed: true }, way: { type: 'row', label: 'way' } },
      *steps({ before, start, goal }) {
        const way = []
        const draw = (at, say, vars, tone = {}, cells = {}) => ({ at, say, vars, map: { ...picture(before), tone, paths: { pair: pairs(way) } }, way: { cells: [...way], tone: cells } })
        yield draw('begin', `The list is empty. Begin at the goal, room ${goal}.`, { room: goal }, { now: [goal] })
        for (let room = goal; room !== -1; room = before[room]) {
          way.unshift(room)
          yield draw(['front', 'back'], `Room ${room} goes in front${way.length > 1 ? `, and ${way.length === 2 ? 'one other room moves' : `${way.length - 1} others move`} along` : ''}. Its entry is ${before[room]}.`, { room: before[room] }, { now: [room], pair: way.slice(1) }, { now: [0] })
        }
        if (way[0] !== start) { yield draw('none', `The -1 came in room ${way[0]}, and that is not the start. The robot never found it, so the way is empty.`, {}, { bad: [way[0]] }, { bad: [0] }); return [] }
        yield draw('end', `The list begins with the start, room ${start}. So this is the whole way, with ${rooms(way.length)}.`, {}, { good: way }, { good: range(0, way.length) })
        return way
      },
      code: {
        python: `
def way_to_room(before, start, goal):
    way = []                                         #@ begin
    room = goal                                      #@ begin
    while room != -1:
        way.insert(0, room)                          #@ front
        room = before[room]                          #@ back
    if way[0] != start:
        return []                                    #@ none
    return way                                       #@ end
`,
        js: `
function wayToRoom(before, start, goal) {
  const way = [];                                    //@ begin
  let room = goal;                                   //@ begin
  while (room !== -1) {
    way.unshift(room);                               //@ front
    room = before[room];                             //@ back
  }
  if (way[0] !== start) return [];                   //@ none
  return way;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] wayToRoom(int[] before, int start, int goal) {
    List<Integer> way = new ArrayList<>();           //@ begin
    int room = goal;                                 //@ begin
    while (room != -1) {
      way.add(0, room);                              //@ front
      room = before[room];                           //@ back
    }
    if (way.get(0) != start) return new int[0];      //@ none
    return way.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> wayToRoom(const vector<int>& before, int start, int goal) {
  vector<int> way;                                   //@ begin
  int room = goal;                                   //@ begin
  while (room != -1) {
    way.insert(way.begin(), room);                   //@ front
    room = before[room];                             //@ back
  }
  if (way[0] != start) return {};                    //@ none
  return way;                                        //@ end
}
`,
      },
    },
    {
      id: 'turn-round',
      name: 'Collect backwards, turn round once',
      time: 'O(k)', space: 'O(k)',
      cost: 'Each of the k rooms on the way is added at the end of the list once and moved once when the list is turned. For 300,000 rooms that is 600,000 steps.',
      idea: [
        'Going back from the goal is right, only the order is wrong. But it is exactly upside down, so one turn at the end repairs it, and every room can go to the **end** of the list.',
        'One question comes first: was the goal found at all? It was not if its entry is -1 and it is not the start. Then the way is empty, and there is nothing to collect.',
        'Otherwise go back until the start is in the list, and turn the list round.',
      ],
      right: 'A room that was found has exactly one entry, and following the entries leads to the start, because that is where the robot came from. So the list holds all rooms of the way, from the last to the first. Turning it round changes the order and nothing else.',
      use: 'After any search: in rings, by length, with a heap. Note one entry for each place while you search, and every way can be written out afterwards.',
      views: { map: { type: 'graph', label: 'rooms, arrows as the robot found them', directed: true }, before: { type: 'row', label: 'before: came from' }, way: { type: 'row', label: 'way' } },
      *steps({ before, start, goal }) {
        const way = [goal]
        const draw = (at, say, tone = {}, entry = {}, cells = {}, paths = { pair: pairs(way) }) => ({ at, say, map: { ...picture(before), tone, paths }, before: { cells: before, tone: entry }, way: { cells: [...way], tone: cells } })
        if (goal !== start && before[goal] < 0) { way.pop(); yield draw('none', `The entry of room ${goal} is -1, and it is not the start. The robot never found it: the way is empty.`, { bad: [goal] }, { bad: [goal] }); return [] }
        yield draw('goal', goal === start ? `The goal is the start, room ${start}. It is the first in the list, and the only one.` : `Room ${goal} has an entry, so the robot has been there. It is the first in the list.`, { now: [goal] }, { now: [goal] }, { now: [0] })
        while (way.at(-1) !== start) {
          const room = way.at(-1), next = before[room]
          way.push(next)
          yield draw('back', `The entry of room ${room} says ${next}. Room ${next} goes to the end of the list, and nothing has to move.`, { now: [next], pair: way.slice(0, -1) }, { now: [room] }, { now: [way.length - 1] })
        }
        way.reverse()
        yield draw('turn', way.length > 1 ? `Room ${start} is the start. Turn the list round once, and it is the way: ${rooms(way.length)}.` : 'A list with one room looks the same from both sides. That is the way.', { good: way }, {}, { good: range(0, way.length) }, { good: pairs(way) })
        return way
      },
      code: {
        python: `
def way_to_room(before, start, goal):
    if goal != start and before[goal] == -1:
        return []                                    #@ none
    way = [goal]                                     #@ goal
    while way[-1] != start:
        way.append(before[way[-1]])                  #@ back
    way.reverse()                                    #@ turn
    return way                                       #@ turn
`,
        js: `
function wayToRoom(before, start, goal) {
  if (goal !== start && before[goal] === -1) return [];        //@ none
  const way = [goal];                                //@ goal
  while (way[way.length - 1] !== start) {
    way.push(before[way[way.length - 1]]);           //@ back
  }
  way.reverse();                                     //@ turn
  return way;                                        //@ turn
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] wayToRoom(int[] before, int start, int goal) {
    if (goal != start && before[goal] == -1) return new int[0];        //@ none
    List<Integer> way = new ArrayList<>();           //@ goal
    way.add(goal);                                   //@ goal
    while (way.get(way.size() - 1) != start) {
      way.add(before[way.get(way.size() - 1)]);      //@ back
    }
    Collections.reverse(way);                        //@ turn
    return way.stream().mapToInt(x -> x).toArray();  //@ turn
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> wayToRoom(const vector<int>& before, int start, int goal) {
  if (goal != start && before[goal] == -1) return {};          //@ none
  vector<int> way = {goal};                          //@ goal
  while (way.back() != start) {
    way.push_back(before[way.back()]);               //@ back
  }
  reverse(way.begin(), way.end());                   //@ turn
  return way;                                        //@ turn
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Names the goal first', js: changed({ turn: 'way' }) },
    { name: 'Hands out a room that was never found', js: changed({ none: 'false', on: 'before[room] >= 0', last: 'way.push(room);' }) },
    { name: 'Gives nothing when the robot is there already', js: changed({ none: 'before[goal] < 0' }) },
    { name: 'Leaves out the room of the charger', js: changed({ last: '' }) },
    { name: 'Takes room 0 for the end', js: changed({ on: 'room !== start && before[room] > 0', last: 'if (room !== way.at(-1)) way.push(room);' }) },
    {
      name: 'Goes forwards into the first room it finds',
      js: `
function wayToRoom(before, start, goal) {
  const first = before.map(() => -1), way = [start];
  before.forEach((room, v) => { if (room >= 0 && first[room] < 0) first[room] = v; });
  while (way.at(-1) !== goal) {
    if (first[way.at(-1)] < 0) return [];
    way.push(first[way.at(-1)]);
  }
  return way;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to turn the list round', text: 'The notes lead backwards, so the goal is collected first. The robot would begin where the visitor stands.', wrong: 'Names the goal first', shows: { before: [-1, 0, 1], start: 0, goal: 2 } },
    { title: 'Reading -1 in one way only', text: 'For the start -1 means that the way begins here, for every other room that nobody has been there. Ask whether the goal is the start before you trust the -1.', wrong: 'Gives nothing when the robot is there already', shows: { before: [1, -1], start: 1, goal: 1 } },
    { title: 'Testing the entry like a yes or no', text: 'In JavaScript and Python `while (before[room])` stops at room 0, because 0 counts as no there. Compare with -1, or with the start.', wrong: 'Takes room 0 for the end', shows: { before: [3, 0, -1, 2], start: 2, goal: 1 } },
    { title: 'Beginning at the start', text: 'One room can have several behind it, and the notes do not say which of them leads to the goal. Backwards there is nothing to choose.', wrong: 'Goes forwards into the first room it finds', shows: { before: [-1, 0, 0], start: 0, goal: 2 } },
  ],
  questions: [
    { q: 'Why does a search note the room before and not the room after?', a: 'Because there is only one before. A room is found once, from one other room, but it can lead to many new ones. One number for each room is enough to keep all ways at the same time.' },
    { q: 'How much memory do the ways to all rooms need?', a: 'Written out, ways to 300,000 rooms can have billions of entries. The table has one entry for each room, and it contains all of them, because ways share their beginnings.' },
    { q: 'Can I avoid turning the list round?', a: 'Yes. Go back twice: count the rooms first, make a list of this size, and fill it from its last place to its first. Or search from the goal instead of the start, then the notes lead forwards.' },
    { q: 'Is the way also the shortest one?', a: 'That depends on the search, not on the notes. After a search in rings it has the fewest doors, and after the algorithm of Dijkstra it is the shortest in metres.' },
  ],
  related: ['route-behind-the-table', 'way-from-the-top-to-a-folder', 'shortest-path-in-a-weighted-graph', 'reverse-a-linked-list'],
}
