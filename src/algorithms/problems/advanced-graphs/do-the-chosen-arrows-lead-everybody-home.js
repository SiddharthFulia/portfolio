const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The theatre of sample 1, so that no two arrows cross
const SPOTS = { '5,2,3,1,6,3,8,6,7': [[0, 0], [0, 2], [1.2, 2], [2.4, 1], [3.6, 0], [1.2, 0], [4.8, 0], [6, 1], [4.8, 2]] }
/** The theatre with its arrows. The street door is always marked, and its own arrow is left pale. */
const theatre = ({ arrows, door }) => (tone = {}, paths = {}, notes = {}) => ({
  nodes: upTo(arrows.length), edges: arrows.map((to, room) => [room, to]), ...(SPOTS[arrows.join()] ? { pos: SPOTS[arrows.join()] } : {}),
  tone: { ...tone, kept: [door] }, paths: { ...paths, gone: [[door, arrows[door]]] }, notes: { [door]: 'door', ...notes },
})
const ROOMS = { type: 'graph', directed: true, label: 'rooms and their arrows' }

export default {
  rank: 17014,
  title: 'Do all arrows lead to the street door',
  known: ['checking an arborescence'],
  also: ['do the chosen arrows lead everybody home', 'parent array is a rooted tree', 'functional graph reaches the root', 'in-tree check'],
  level: 'easy',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'advanced-graphs': 'is-it-right', 'tree-techniques': 'parent-lists-and-codes', 'graph-search': 'cycles' },
  tags: ['graph', 'tree', 'cycle finding'],
  topics: ['graphs', 'trees'],
  about: 'One arrow hangs in each room of a theatre. Find the first room from which you never get to the street by following them.',

  task: [
    'In each room of an old theatre hangs one arrow, for the case that the light goes out. The rooms have the numbers from 0, and the arrow in room `i` leads to room `arrows[i]`. Room `door` has the door to the street. Who gets there goes out, so its own arrow does not count.',
    'Before the first evening somebody has to check the arrows. A room is **lost** if you never come to `door` by following them from there.',
    'Return the lost room with the smallest number, or `-1` if there is none.',
  ],
  call: {
    name: 'firstLostRoom',
    takes: {
      arrows: { type: 'int[]', label: 'Arrow in room 0, 1, …', min: 0, max: 99999, least: 1, upTo: 100000, most: 10 },
      door: { type: 'int', label: 'Room with the door', min: 0, max: 99999 },
    },
    gives: 'int',
    valid({ arrows, door }) {
      const last = arrows.length - 1
      for (const to of arrows) if (to > last) return `An arrow leads to room ${to}, but the last room is ${last}.`
      if (door > last) return `The door is in room ${door}, but the last room is ${last}.`
    },
  },
  examples: [
    { in: { arrows: [5, 2, 3, 1, 6, 3, 8, 6, 7], door: 3 }, out: 4, why: 'From 0, 1, 2 and 5 you get to room 3. From 4 the arrows lead to 6, 8, 7 and back to 6, round and round. Rooms 6, 7 and 8 are lost too, but 4 is the smallest.' },
    { in: { arrows: [1, 2, 0], door: 2 }, out: -1, why: 'From 0 you go over 1 to room 2 and out. That the arrow there leads back to 0 does not matter.' },
    { in: { arrows: [1, 1, 0], door: 0 }, out: 1, why: 'The arrow in room 1 points at the room itself. From 2 you get to the door at once.' },
  ],
  limits: [
    { is: '1 to 100,000 rooms', so: 'If all arrows make one long row, a new walk from each room takes five billion steps. Remember what you know already.' },
    { is: 'Exactly one arrow in each room', so: 'There is never a choice. A walk ends at the door, or it runs in a ring for ever.' },
  ],
  hints: [
    'You go from room to room and never have a choice. How do you notice that you will not arrive any more?',
    'You come from another room into one where you have been on an earlier walk. That walk arrived. What do you know now?',
    'Write into each room the number of the walk that came through. If you find a number there, it is an earlier one or your own. What does each of the two mean?',
  ],
  asks: {
    views: { rooms: ROOMS },
    *steps(input) {
      const draw = theatre(input)
      yield { say: 'Nine rooms with one arrow each. The door to the street is in room 3.', rooms: draw() }
      yield { say: 'From 0 you get over 5 to the door, and from 1 over 2. These rooms are fine.', rooms: draw({ good: [0, 5, 1, 2] }, { good: [[0, 5], [5, 3], [1, 2], [2, 3]] }) }
      yield { say: 'The arrow in room 3 leads back to 1. But who is at the door goes out, so it does not count.', rooms: draw({ good: [0, 5, 1, 2] }) }
      yield { say: 'From 4 you come to 6, 8 and 7, and then to 6 again. You never get out. The first lost room is 4.', rooms: draw({ bad: [4, 6, 7, 8] }, { bad: [[4, 6], [6, 8], [8, 7], [7, 6]] }) }
    },
  },
  hidden: [
    { name: 'Only one room', in: { arrows: [0], door: 0 }, breaks: 'Calling a room lost because its arrow points at itself. This one has the door.', catches: ['Calls any arrow to its own room a mistake'] },
    { name: 'The last arrow points at itself', in: { arrows: [2, 0, 3, 1, 4], door: 1 }, breaks: 'Stopping one room too early. Only room 4 is lost.', catches: ['Trusts any room that was seen before'] },
    { name: 'Two arrows at each other', in: { arrows: [4, 2, 1, 4, 3], door: 4 }, breaks: 'Looking only for arrows that point at their own room. Rooms 1 and 2 send you to and fro.', catches: ['Looks only for arrows to the own room'] },
    { name: 'The way into a ring', in: { arrows: [3, 5, 2, 4, 1, 4, 2], door: 2 }, breaks: 'Returning a room of the ring. Room 0 is not in it, but from there you fall into it.', catches: ['Returns the room where the ring closes', 'Returns only rooms that lie in a ring'] },
    { name: 'The arrow at the door leads to a ring', in: { arrows: [2, 3, 4, 1, 1], door: 4 }, breaks: 'Taking everything that hangs together for good. Rooms 1 and 3 hang on the rest only by the arrow in the room with the door.', catches: ['Joins the rooms and forgets the direction'] },
    { name: 'All in one big ring', in: { arrows: [3, 5, 4, 1, 0, 2], door: 2 }, breaks: 'Following the arrow at the door as well. Then it looks like one ring without an end, but everybody gets out.', catches: ['Goes on past the door'] },
    { name: 'All lead straight to the door', in: { arrows: [3, 3, 3, 1, 3], door: 3 }, breaks: 'Believing that the door is always in room 0.', catches: ['Takes room 0 for the door'] },
    { name: 'Largest size, one long row', size: 100000, make: (r, n) => row(r, n, 0), want: () => -1, breaks: 'Walking anew from each room. That makes five billion steps. And a walk that calls itself goes 100,000 calls deep.', catches: ['walk-from-every-room'] },
    { name: 'Largest size, a row and a ring', size: 100000, make: (r, n) => row(r, n, Math.floor(n / 5)), breaks: 'Giving up only after as many steps as there are rooms, and that again and again.', catches: ['walk-from-every-room', 'Trusts any room that was seen before'] },
    { name: 'Largest size, ways into small rings', size: 100000, make: (r, n) => branches(r, n, 3), breaks: 'Returning a room of a ring. Most lost rooms lie on a way that leads into one.', catches: ['Returns the room where the ring closes', 'Returns only rooms that lie in a ring'] },
    { name: 'Largest size, all arrive', size: 100000, make: (r, n) => branches(r, n, 0), want: () => -1, breaks: 'Following the arrow at the door. It leads back to some other room.', catches: ['Goes on past the door', 'Takes room 0 for the door'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 8)
    if (size > 3 && r.chance(0.5)) return branches(r, size, r.int(0, 1))
    return { arrows: r.list(size, () => r.int(0, size - 1)), door: r.int(0, size - 1) }
  },
  worst: (n) => ({ arrows: upTo(n).map((i) => Math.max(0, i - 1)), door: 0 }),

  approaches: [
    {
      id: 'walk-from-every-room',
      name: 'Walk from every room and count the steps',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each of the n rooms you take up to n steps. If all rooms make one long row, that adds up to half of n². For 100,000 rooms it is five billion steps.',
      idea: [
        'Begin in room 0 and follow the arrows until you are at the door. Then do the same from room 1, and so on.',
        'If a walk runs in a ring, it would never end. So count the steps. Without meeting a room twice you can take at most `n - 1` of them. Whoever has taken `n` steps and is still not at the door has been somewhere twice, and will go round for ever. Return the room where this walk began.',
      ],
      right: 'There is no choice on the way. So if a room comes up for the second time, everything after it comes up again as well, and the door was not among it. A walk that does arrive meets no room twice and needs fewer than `n` steps.',
      use: 'For a small house, or if you may not write anything down.',
      views: { rooms: ROOMS },
      *steps(input) {
        const { arrows, door } = input, n = arrows.length, draw = theatre(input)
        for (let start = 0; start < n; start++) {
          const way = [start], used = []
          yield { at: 'start', say: start === door ? `Room ${start} has the door itself.` : `Begin in room ${start}.`, vars: { start, steps: 0 }, rooms: draw(start === door ? {} : { now: [start] }) }
          let room = start, steps = 0
          while (room !== door && steps < n) {
            used.push([room, arrows[room]]); room = arrows[room]; steps++; way.push(room)
            if (room !== door && steps < n) yield { at: 'step', say: `Step ${steps}: the arrow leads to ${room}.`, vars: { start, steps }, rooms: draw({ now: [room], good: way.filter((x) => x !== room) }, { good: used.slice(0, -1), now: [used.at(-1)] }) }
          }
          if (room !== door) { yield { at: ['step', 'lost'], say: `That was step ${n}, and there are only ${n} rooms. So you have been somewhere twice. Room ${start} is lost.`, vars: { start, steps }, rooms: draw({ bad: [...new Set(way)] }, { bad: used }) }; return start }
          if (steps) yield { at: 'step', say: `Step ${steps} leads to the door. Room ${start} is fine.`, vars: { start, steps }, rooms: draw({ good: way.filter((x) => x !== door) }, { good: used }) }
        }
        yield { at: 'end', say: 'Every walk has arrived. No room is lost, return -1.', vars: {}, rooms: draw({ good: upTo(n).filter((x) => x !== door) }) }
        return -1
      },
      code: {
        python: `
def first_lost_room(arrows, door):
    n = len(arrows)
    for start in range(n):
        room, steps = start, 0                 #@ start
        while room != door and steps < n:
            room = arrows[room]                #@ step
            steps += 1
        if room != door:
            return start                       #@ lost
    return -1                                  #@ end
`,
        js: `
function firstLostRoom(arrows, door) {
  const n = arrows.length;
  for (let start = 0; start < n; start++) {
    let room = start, steps = 0;               //@ start
    while (room !== door && steps < n) {
      room = arrows[room];                     //@ step
      steps++;
    }
    if (room !== door) {
      return start;                            //@ lost
    }
  }
  return -1;                                   //@ end
}
`,
        java: `
class Solution {
  static int firstLostRoom(int[] arrows, int door) {
    int n = arrows.length;
    for (int start = 0; start < n; start++) {
      int room = start, steps = 0;             //@ start
      while (room != door && steps < n) {
        room = arrows[room];                   //@ step
        steps++;
      }
      if (room != door) {
        return start;                          //@ lost
      }
    }
    return -1;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLostRoom(const vector<int>& arrows, int door) {
  int n = arrows.size();
  for (int start = 0; start < n; start++) {
    int room = start, steps = 0;               //@ start
    while (room != door && steps < n) {
      room = arrows[room];                     //@ step
      steps++;
    }
    if (room != door) {
      return start;                            //@ lost
    }
  }
  return -1;                                   //@ end
}
`,
      },
    },
    {
      id: 'sign-each-room',
      name: 'Write the number of the walk into each room',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each room gets its number once, and no walk goes on from a room that has one. For n rooms that makes n steps and one more look for each walk.',
      idea: [
        'Keep a list `walk` with an entry for each room, empty at first. Only the door is written in from the beginning. Walk from room 0, then from room 1, and so on, and write into each room you pass the number of the room where this walk began.',
        'Stop as soon as you come into a room with a number. If it is **your own**, you have gone round in a ring, and the room where you began is the answer. If it is **another one**, an earlier walk was here and did arrive, or it is the door. So this walk arrives too.',
        'A room that has a number before its own walk begins needs no walk.',
      ],
      right: 'The walks begin in the order of the numbers, and the first one that does not arrive ends everything. So all earlier numbers belong to walks that have arrived, and whoever meets one follows the same arrows to the door. The room returned is the first one that does not arrive, as all smaller ones do.',
      use: 'Whenever each point has one arrow, or each node knows only its parent. It is short, and it stops at the first mistake.',
      views: { rooms: { ...ROOMS, label: 'beside each room: the number of the walk' } },
      *steps(input) {
        const { arrows, door } = input, n = arrows.length, picture = theatre(input), walk = Array(n).fill(null)
        const draw = (tone, paths) => picture(tone, paths, Object.fromEntries(upTo(n).filter((x) => x !== door && walk[x] !== null).map((x) => [x, `${walk[x]}`])))
        const fine = () => upTo(n).filter((x) => walk[x] !== null && x !== door)
        walk[door] = n
        yield { at: 'door', say: `No room has a number yet. Only the door in room ${door} is written in.`, vars: {}, rooms: draw() }
        for (let start = 0; start < n; start++) {
          if (walk[start] !== null) { yield { at: 'start', say: start === door ? `Room ${start} is the door. Go on.` : `Room ${start} has a number already, so it is fine. Go on.`, vars: { start }, rooms: draw({ good: fine() }) }; continue }
          const before = fine(), own = [], used = []
          let room = start
          while (walk[room] === null) {
            walk[room] = start; own.push(room)
            yield { at: 'sign', say: room === start ? `Room ${start} is empty. Begin here and write ${start}.` : `On to room ${room}. It is empty, write ${start}.`, vars: { start, room }, rooms: draw({ good: before, pair: own.slice(0, -1), now: [room] }, { pair: [...used] }) }
            used.push([room, arrows[room]]); room = arrows[room]
          }
          if (walk[room] === start) { yield { at: ['own', 'lost'], say: `The arrow leads to room ${room}, and there stands ${start}, our own number. We go round in a ring. Return ${start}.`, vars: { start, room }, rooms: draw({ good: before, bad: own }, { bad: used }) }; return start }
          yield { at: 'own', say: room === door ? `The arrow leads to room ${room}, the door. This walk has arrived.` : `The arrow leads to room ${room} with the number ${walk[room]}. That walk has arrived, so this one does too.`, vars: { start, room }, rooms: draw({ good: fine() }, { good: used }) }
        }
        yield { at: 'end', say: 'Every room has a number, and every walk has arrived. Return -1.', vars: {}, rooms: draw({ good: fine() }) }
        return -1
      },
      code: {
        python: `
def first_lost_room(arrows, door):
    n = len(arrows)
    walk = [-1] * n
    walk[door] = n                             #@ door

    for start in range(n):
        if walk[start] != -1:                  #@ start
            continue
        room = start
        while walk[room] == -1:
            walk[room] = start                 #@ sign
            room = arrows[room]
        if walk[room] == start:                #@ own
            return start                       #@ lost
    return -1                                  #@ end
`,
        js: `
function firstLostRoom(arrows, door) {
  const n = arrows.length, walk = Array(n).fill(-1);
  walk[door] = n;                              //@ door

  for (let start = 0; start < n; start++) {
    if (walk[start] !== -1) continue;          //@ start
    let room = start;
    while (walk[room] === -1) {
      walk[room] = start;                      //@ sign
      room = arrows[room];
    }
    if (walk[room] === start) {                //@ own
      return start;                            //@ lost
    }
  }
  return -1;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstLostRoom(int[] arrows, int door) {
    int n = arrows.length;
    int[] walk = new int[n];
    Arrays.fill(walk, -1);
    walk[door] = n;                            //@ door

    for (int start = 0; start < n; start++) {
      if (walk[start] != -1) continue;         //@ start
      int room = start;
      while (walk[room] == -1) {
        walk[room] = start;                    //@ sign
        room = arrows[room];
      }
      if (walk[room] == start) {               //@ own
        return start;                          //@ lost
      }
    }
    return -1;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLostRoom(const vector<int>& arrows, int door) {
  int n = arrows.size();
  vector<int> walk(n, -1);
  walk[door] = n;                              //@ door

  for (int start = 0; start < n; start++) {
    if (walk[start] != -1) continue;           //@ start
    int room = start;
    while (walk[room] == -1) {
      walk[room] = start;                      //@ sign
      room = arrows[room];
    }
    if (walk[room] == start) {                 //@ own
      return start;                            //@ lost
    }
  }
  return -1;                                   //@ end
}
`,
      },
    },
    {
      id: 'backwards-from-the-door',
      name: 'Go backwards from the door',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each arrow is turned round once, and each room comes into the queue at most once. So both parts take about n steps. The lists of rooms need more memory than one number for each room.',
      idea: [
        'Turn all arrows round: for each room write down from which rooms an arrow leads to it. Those are the rooms that get here with one step.',
        'Begin at the door. Everybody in its list gets out. The rooms in their lists do too, and so on. Put each newly found room into a queue and look up its list when its turn comes.',
        'When the queue is empty, go through the rooms from 0. The first one that was not found is the answer.',
      ],
      right: 'A room gets to the door exactly if there is a chain of arrows that ends there. Backwards the same chain leads from the door to this room, so the search finds it. And it finds nobody else, as it only ever goes back along arrows.',
      use: 'When you want to know all lost rooms, or how many steps each room is away from the door. The queue then gives the distance too.',
      views: { rooms: ROOMS, queue: { type: 'row', label: 'queue' } },
      *steps(input) {
        const { arrows, door } = input, n = arrows.length, draw = theatre(input), into = upTo(n).map(() => [])
        arrows.forEach((to, room) => into[to].push(room))
        const out = Array(n).fill(false), queue = [door], known = () => queue.filter((x) => x !== door)
        out[door] = true
        yield { at: 'door', say: `Everybody in room ${door} gets out. It is the first in the queue.`, vars: {}, rooms: draw(), queue: { cells: [...queue], at: 0 } }
        for (let i = 0; i < queue.length; i++) {
          const room = queue[i], fresh = into[room].filter((x) => !out[x])
          for (const x of fresh) { out[x] = true; queue.push(x) }
          yield { at: fresh.length ? ['take', 'found'] : 'take', say: fresh.length ? `${fresh.length === 1 ? 'An arrow leads' : 'Arrows lead'} to room ${room} from ${list(fresh)}. ${fresh.length === 1 ? 'That one gets' : 'Those get'} out too.` : `No new room leads to ${room}.`, vars: { room }, rooms: draw({ good: known().filter((x) => x !== room && !fresh.includes(x)), ...(room === door ? {} : { now: [room] }), pair: fresh }, { pair: fresh.map((x) => [x, room]) }), queue: { cells: [...queue], at: i, tone: { pair: upTo(queue.length).slice(queue.length - fresh.length) } } }
        }
        const lost = out.indexOf(false)
        if (lost >= 0) yield { at: 'lost', say: `The queue is at its end. The first room that was not found is ${lost}.`, vars: {}, rooms: draw({ good: known(), bad: upTo(n).filter((x) => !out[x]) }), queue: { cells: [...queue] } }
        else yield { at: 'end', say: 'The queue is at its end, and every room was found. Return -1.', vars: {}, rooms: draw({ good: known() }), queue: { cells: [...queue] } }
        return lost
      },
      code: {
        python: `
def first_lost_room(arrows, door):
    n = len(arrows)
    into = [[] for _ in range(n)]
    for room, to in enumerate(arrows):
        into[to].append(room)

    out = [False] * n
    out[door] = True
    queue = [door]                             #@ door
    for room in queue:                         #@ take
        for other in into[room]:
            if not out[other]:
                out[other] = True              #@ found
                queue.append(other)

    for room in range(n):
        if not out[room]:
            return room                        #@ lost
    return -1                                  #@ end
`,
        js: `
function firstLostRoom(arrows, door) {
  const n = arrows.length, into = Array.from({ length: n }, () => []);
  arrows.forEach((to, room) => into[to].push(room));

  const out = Array(n).fill(false);
  out[door] = true;
  const queue = [door];                        //@ door
  for (let i = 0; i < queue.length; i++) {
    const room = queue[i];                     //@ take
    for (const other of into[room]) {
      if (!out[other]) {
        out[other] = true;                     //@ found
        queue.push(other);
      }
    }
  }
  for (let room = 0; room < n; room++) {
    if (!out[room]) return room;               //@ lost
  }
  return -1;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int firstLostRoom(int[] arrows, int door) {
    int n = arrows.length;
    List<List<Integer>> into = new ArrayList<>();
    for (int i = 0; i < n; i++) into.add(new ArrayList<>());
    for (int i = 0; i < n; i++) into.get(arrows[i]).add(i);

    boolean[] out = new boolean[n];
    out[door] = true;
    List<Integer> queue = new ArrayList<>();
    queue.add(door);                           //@ door
    for (int i = 0; i < queue.size(); i++) {
      int room = queue.get(i);                 //@ take
      for (int other : into.get(room)) {
        if (!out[other]) {
          out[other] = true;                   //@ found
          queue.add(other);
        }
      }
    }
    for (int room = 0; room < n; room++) {
      if (!out[room]) return room;             //@ lost
    }
    return -1;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstLostRoom(const vector<int>& arrows, int door) {
  int n = arrows.size();
  vector<vector<int>> into(n);
  for (int i = 0; i < n; i++) into[arrows[i]].push_back(i);

  vector<bool> out(n, false);
  out[door] = true;
  vector<int> queue = {door};                  //@ door
  for (size_t i = 0; i < queue.size(); i++) {
    int room = queue[i];                       //@ take
    for (int other : into[room]) {
      if (!out[other]) {
        out[other] = true;                     //@ found
        queue.push_back(other);
      }
    }
  }
  for (int room = 0; room < n; room++) {
    if (!out[room]) return room;               //@ lost
  }
  return -1;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Trusts any room that was seen before', js: signWith({ lost: 'false' }) },
    { name: 'Returns the room where the ring closes', js: signWith({ answer: 'room' }) },
    { name: 'Goes on past the door', js: signWith({ door: 'if (arrows[door] === door) walk[door] = n;' }) },
    { name: 'Takes room 0 for the door', js: signWith({ door: 'walk[0] = n;' }) },
    { name: 'Calls any arrow to its own room a mistake', js: signWith({ first: 'const self = arrows.findIndex((to, room) => to === room); if (self >= 0 && arrows[door] === door) return self;' }) },
    { name: 'Looks only for arrows to the own room', js: `
function firstLostRoom(arrows, door) {
  return arrows.findIndex((to, room) => to === room && room !== door);
}
` },
    { name: 'Returns only rooms that lie in a ring', js: `
function firstLostRoom(arrows, door) {
  const n = arrows.length, walk = Array(n).fill(-1);
  walk[door] = n;
  let best = n;
  for (let start = 0; start < n; start++) {
    let room = start;
    while (walk[room] === -1) { walk[room] = start; room = arrows[room]; }
    if (walk[room] === start && room !== door) {
      const first = room;
      do { best = Math.min(best, room); room = arrows[room]; } while (room !== first);
    }
  }
  return best === n ? -1 : best;
}
` },
    { name: 'Joins the rooms and forgets the direction', js: `
function firstLostRoom(arrows, door) {
  const up = arrows.map((_, i) => i);
  const top = (x) => { while (up[x] !== x) { up[x] = up[up[x]]; x = up[x]; } return x; };
  arrows.forEach((to, room) => { up[top(room)] = top(to); });
  return arrows.findIndex((_, room) => top(room) !== top(door));
}
` },
  ],
  mistakes: [
    { title: 'Seen is not the same as good', text: 'With only “been here” in each room you cannot tell an earlier walk from your own. Your own trace means a ring, an earlier one means that all is well. So write down which walk it was.', wrong: 'Trusts any room that was seen before', shows: { arrows: [0, 1], door: 0 } },
    { title: 'The arrow at the door', text: 'Every room has an arrow, the one with the door too. Whoever follows it goes round for ever, though everybody would have got out. Mark the door before the first walk.', wrong: 'Goes on past the door', shows: { arrows: [1, 0], door: 0 } },
    { title: 'Lost rooms outside the ring', text: 'A way can lead into a ring from outside. These rooms are just as lost as those in the ring, and one of them may have the smallest number. Return where the walk began, not where it was noticed.', wrong: 'Returns the room where the ring closes', shows: { arrows: [1, 1, 2], door: 2 } },
    { title: 'Calling the next room', text: 'A function that calls itself for the next room reads well, but a row of 100,000 rooms makes 100,000 calls inside each other. Python and Java give up long before. A loop needs no more lines.' },
  ],
  questions: [
    { q: 'What is this check good for?', a: 'Many programs give a tree as a list with the parent of each node, or choose one arrow for each point. Whether that really is a tree with the right root, this check says in a few lines.' },
    { q: 'Do I need the direction of the arrows at all?', a: 'Surprisingly not, if you leave out the arrow at the door. A group of `k` rooms with the door has `k - 1` arrows then, so it is a tree, and all of it leads to the door. Every other group has a ring. But with the arrow at the door this is no longer true.' },
    { q: 'Does it work without extra memory?', a: 'Yes, if you may change `arrows`: write the number of the walk in place of the arrow, for example as a negative number. Without writing anything, only the slow walk is left.' },
    { q: 'And if a room has several arrows?', a: 'Then there is a choice, and you have to say what you want to know. Is there some way to the door? Go backwards from it. Do you arrive whatever you choose? Then no way may lead into a ring.' },
  ],
  related: ['points-that-never-run-in-a-circle', 'is-this-network-a-tree', 'longest-loop-of-single-arrows', 'cheapest-arrows-from-one-source', 'is-it-a-spanning-tree'],
}

/** One long row to the door through rooms in any order. The `ring` rooms with the largest numbers make a ring of their own. */
function row(r, n, ring) {
  const line = n - ring, order = [...r.shuffle(upTo(line)), ...r.shuffle(upTo(ring).map((i) => line + i))], arrows = Array(n)
  order.forEach((room, i) => { arrows[room] = i < line ? order[Math.max(0, i - 1)] : order[i === line ? n - 1 : i - 1] })
  return { arrows, door: order[0] }
}
/** Each room leads to one that is earlier in a mixed order. The arrow at the door goes anywhere. `rings` of the rooms begin a ring of two instead. */
function branches(r, n, rings) {
  const order = r.shuffle(upTo(n)), arrows = Array(n)
  order.forEach((room, i) => { arrows[room] = order[i ? r.int(0, i - 1) : r.int(0, n - 1)] })
  for (let k = 0; k < rings; k++) {
    const i = 1 + 2 * k + (n > 20 ? n >> 7 : r.int(0, Math.max(0, n - 3 - 2 * k)))
    if (i + 1 < n) { arrows[order[i]] = order[i + 1]; arrows[order[i + 1]] = order[i] }
  }
  return { arrows, door: order[0] }
}
// The good way with one thing changed, for the answers that are wrong
function signWith({ first = '', door = 'walk[door] = n;', lost = 'walk[room] === start', answer = 'start' }) {
  return `
function firstLostRoom(arrows, door) {
  const n = arrows.length, walk = Array(n).fill(-1);
  ${first}
  ${door}
  for (let start = 0; start < n; start++) {
    if (walk[start] !== -1) continue;
    let room = start;
    while (walk[room] === -1) { walk[room] = start; room = arrows[room]; }
    if (${lost}) return ${answer};
  }
  return -1;
}
`
}
