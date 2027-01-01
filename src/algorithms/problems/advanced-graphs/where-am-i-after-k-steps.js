const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const nightsOf = (k) => (k === 1 ? '1 night' : `${k.toLocaleString('en')} nights`)
const arrow = (xs) => xs.join(' → ')
// The first sample: a circle of three with ways into it, and below a circle of two
const SPOTS = { '2,3,5,1,2,0,5,4': [[3.2, 1.95], [0.1, 2.3], [2.1, 1], [1.4, 2.3], [1.1, 0.05], [3.3, 0.2], [4.5, 0.75], [0, 0.85]] }
const VIEWS = (label) => ({ rooms: { type: 'graph', label, directed: true }, ghosts: { type: 'row', label: 'ghost from room 0, 1, 2 … is now in room' } })
// The way in to a circle and the circle itself, for one room
function walkFrom(door, room) {
  const way = []
  while (!way.includes(room)) { way.push(room); room = door[room] }
  return { way, gate: way.indexOf(room) }
}
// The ghost with the longest way before its circle is the one to follow
const follow = (door) => upTo(door.length).reduce((a, b) => (walkFrom(door, b).gate > walkFrom(door, a).gate ? b : a), 0)
function painter(door) {
  const n = door.length, pos = SPOTS[door.join()]
  return (table, now, tone = {}, paths = {}, rowTone = {}) => ({ rooms: { nodes: upTo(n), edges: table.map((to, room) => [room, to]), pos, tone, paths }, ghosts: { cells: [...now], tone: rowTone } })
}

export default {
  rank: 467,
  title: 'Where am I after k steps',
  known: ['functional graph', 'binary lifting'],
  also: ['k-th successor in a functional graph', 'follow one arrow k times'],
  level: 'medium',
  tags: ['binary lifting', 'graph', 'cycle finding', 'simulation', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'In a castle every room has one secret door. Each night each ghost goes through it. Where are they all after very many nights?',

  task: [
    'A castle has n rooms, numbered from 0, and in each of them there lives a ghost. Every room has exactly one secret door that can only be used in one direction. The one in room `i` leads to room `door[i]`. It may even lead back into the same room.',
    'Each night, at midnight, every ghost goes through the door of the room in which it is. Several ghosts may be in one room.',
    'Return a list that says for each ghost where it is after `nights` nights. Entry `i` belongs to the ghost that began in room `i`. The number of nights can be so large that you cannot go through them one by one.',
  ],
  call: {
    name: 'roomsAfter',
    takes: {
      door: { type: 'int[]', label: 'Where each door leads', min: 0, max: 49999, least: 1, upTo: 50000, most: 9 },
      nights: { type: 'long', label: 'Nights', min: 0, max: 1000000000000000, most: 40 },
    },
    gives: 'int[]',
    valid({ door }) {
      const far = door.find((to) => to >= door.length)
      if (far !== undefined) return `There is no room ${far}. With ${door.length} rooms the last one is ${door.length - 1}.`
    },
  },
  examples: [
    { in: { door: [2, 3, 5, 1, 2, 0, 5, 4], nights: 5 }, out: [5, 3, 0, 1, 5, 2, 0, 2], why: 'The ghost from room 7 goes 7 → 4 → 2 → 5 → 0 → 2. The one from room 1 goes to and fro between 1 and 3.' },
    { in: { door: [1, 2, 3, 4, 4], nights: 2 }, out: [2, 3, 4, 4, 4], why: 'The door of room 4 leads back into room 4. Whoever gets there stays.' },
    { in: { door: [3, 0, 1, 2], nights: 30 }, out: [2, 3, 0, 1], why: 'All four rooms form one circle. After 28 nights every ghost is at home again, and 2 more nights follow.' },
  ],
  limits: [
    { is: '1 to 50,000 rooms', so: 'There are 50,000 ghosts to be followed. For each one there is time for a few dozen steps, not for thousands.' },
    { is: '0 to 1,000,000,000,000,000 nights', so: 'Going from night to night would take weeks for a single ghost, and there may be 50,000. The number does not fit into 32 bits.' },
  ],
  hints: [
    'If you know for each room where two nights lead: how do you find out where four nights lead, without looking at the doors again?',
    'Any number of nights can be put together from 1, 2, 4, 8 and so on. For 5 nights take one and four.',
    'There is another way too. With only n rooms, what must happen to a ghost after n nights at the latest?',
  ],
  asks: {
    views: VIEWS('each arrow is a door'),
    *steps({ door, nights }) {
      const paint = painter(door), home = upTo(door.length)
      let now = home
      yield { say: 'Eight rooms. From each one exactly one arrow leads away: that is its secret door.', ...paint(door, now) }
      yield { say: 'In each room there is one ghost, so at first ghost 0 is in room 0, ghost 1 in room 1, and so on.', ...paint(door, now, {}, {}, { now: home }) }
      now = now.map((r) => door[r])
      yield { say: 'First night: all go through their doors at the same time. Ghosts 0 and 4 meet in room 2, that is allowed.', ...paint(door, now, { now: [2] }, { now: [[0, 2], [4, 2]] }, { now: [0, 4] }) }
      yield { say: 'Only the direction of the arrow counts. From room 2 nobody gets back to room 4.', ...paint(door, now, { bad: [4] }, { bad: [[4, 2]] }) }
      for (let k = 1; k < nights; k++) now = now.map((r) => door[r])
      yield { say: `After ${nights} nights ghost 7 has gone 7 → 4 → 2 → 5 → 0 → 2, so it is in room 2.`, ...paint(door, now, { good: [2] }, { now: [[7, 4], [4, 2], [2, 5], [5, 0], [0, 2]] }, { good: [7] }) }
      yield { say: 'The answer is the whole list, one room for each ghost, in the order of the rooms where they began.', ...paint(door, now, {}, {}, { good: home }) }
    },
  },
  hidden: [
    { name: 'One room', in: { door: [0], nights: 1000 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No night at all', in: { door: [1, 2, 0, 0], nights: 0 }, breaks: 'Code that lets the ghosts run on until they are in a circle.', catches: ['Lets the ghosts run on until they are in a circle'] },
    { name: 'One night', in: { door: [1, 2, 0, 0, 3], nights: 1 }, breaks: 'Code that lets the ghosts run on until they are in a circle.', catches: ['Lets the ghosts run on until they are in a circle'] },
    { name: 'Nobody ever leaves', in: { door: [0, 1, 2, 3], nights: 7 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'All doors lead to one room', in: { door: [3, 3, 3, 3, 3], nights: 40 }, breaks: 'Code that forgets the way into the circle.', catches: ['Forgets the way into the circle', 'Takes the remainder by the number of rooms'] },
    { name: 'Still on the way to the circle', in: { door: [1, 2, 3, 4, 5, 6, 6], nights: 4 }, breaks: 'Code that forgets the way into the circle, or that lets the ghosts run on until they are in a circle.', catches: ['Forgets the way into the circle', 'Lets the ghosts run on until they are in a circle'] },
    { name: 'A long way before a circle of two', in: { door: [1, 2, 3, 4, 3], nights: 6 }, breaks: 'Code that writes the doubled plan into the old one.', catches: ['Writes the doubled plan into the old one', 'Forgets the way into the circle', 'Takes the remainder by the number of rooms'] },
    { name: 'Circles of 2, 3 and 4 rooms', in: { door: [1, 0, 3, 4, 2, 6, 7, 8, 5], nights: 1007 }, breaks: 'Code that takes the remainder by the number of rooms.', catches: ['Writes the doubled plan into the old one', 'Takes the remainder by the number of rooms'] },
    { name: 'Two ways into the same circle', in: { door: [1, 2, 3, 4, 0, 0, 5, 3], nights: 99 }, breaks: 'Code that writes the doubled plan into the old one, or that takes the remainder by the number of rooms.', catches: ['Writes the doubled plan into the old one', 'Takes the remainder by the number of rooms'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Go from night to night” runs out of time here.', catches: ['night-by-night', 'Writes the doubled plan into the old one', 'Forgets the way into the circle', 'Takes the remainder by the number of rooms', 'Lets the ghosts run on until they are in a circle'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Go from night to night” runs out of time here.', catches: ['night-by-night', 'Writes the doubled plan into the old one', 'Forgets the way into the circle', 'Takes the remainder by the number of rooms', 'Lets the ghosts run on until they are in a circle'] },
  ],
  random(r, n) {
    const size = n || r.int(1, 9), names = r.shuffle(upTo(size)), door = Array(size)
    upTo(size).forEach((i) => { door[names[i]] = names[r.chance(n ? 0.999 : 0.6) ? Math.max(0, i - 1) : r.int(0, size - 1)] })
    return { door, nights: n === 1000 ? 500 : n ? 999999999999999 - r.int(0, 99) : r.pick([r.int(1, 6), r.int(1, 12), r.int(20, 40)]) }
  },
  // One long corridor that ends in a circle
  worst: (n) => ({ door: upTo(n).map((i) => (i + 1 < n ? i + 1 : n >> 1)), nights: 1000000000000000 }),

  approaches: [
    {
      id: 'night-by-night',
      name: 'Go from night to night',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'Every one of the n ghosts takes k steps, one for each night. With 10¹⁵ nights this would never end.',
      idea: [
        'Write down for each ghost in which room it is. At first this is its own room. Then do what the ghosts do: every night look up for each one where the door of its room leads.',
        'You need only the rooms of the last night to find those of the next one.',
      ],
      right: 'It is just what the question describes. After each round the list holds the right rooms, so it does so after the last one.',
      use: 'When there are few nights. It is also good for checking the quick ways on small castles.',
      views: VIEWS('each arrow is a door'),
      *steps({ door, nights }) {
        const paint = painter(door), hero = follow(door)
        let now = upTo(door.length)
        const draw = (at, say, left, tone = {}, paths = {}, rowTone = {}) => ({ at, say, vars: { left }, ...paint(door, now, tone, paths, rowTone) })
        yield draw('begin', `Every ghost is in its own room, and ${nightsOf(nights)} lie ahead. Keep an eye on ghost ${hero}.`, nights, { now: [hero] }, {}, { now: [hero] })
        for (let k = 1; k <= nights; k++) {
          const before = now[hero]
          now = now.map((r) => door[r])
          yield draw('night', `Night ${k}: all go through their doors. Ghost ${hero} goes from ${before} to ${now[hero]}.`, nights - k, { now: [now[hero]] }, { now: [[before, now[hero]]] }, { now: [hero] })
        }
        yield draw('end', `No night is left. The list says where each ghost is now.`, 0, {}, {}, { good: upTo(door.length) })
        return now
      },
      code: {
        python: `
def rooms_after(door, nights):
    now = list(range(len(door)))               #@ begin
    for _ in range(nights):
        now = [door[room] for room in now]     #@ night
    return now                                 #@ end
`,
        js: `
function roomsAfter(door, nights) {
  let now = [...door.keys()];                  //@ begin
  for (let night = 0; night < nights; night++) {
    now = now.map((room) => door[room]);       //@ night
  }
  return now;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] roomsAfter(int[] door, long nights) {
    int[] now = new int[door.length];
    for (int i = 0; i < now.length; i++) now[i] = i;   //@ begin
    for (long night = 0; night < nights; night++) {
      for (int i = 0; i < now.length; i++) now[i] = door[now[i]];   //@ night
    }
    return now;                                //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> roomsAfter(const vector<int>& door, long long nights) {
  vector<int> now(door.size());
  iota(now.begin(), now.end(), 0);             //@ begin
  for (long long night = 0; night < nights; night++) {
    for (int& room : now) room = door[room];   //@ night
  }
  return now;                                  //@ end
}
`,
      },
    },
    {
      id: 'double-the-plan',
      name: 'Make a plan for 2, 4, 8 nights out of one',
      time: 'O(n · log k)', space: 'O(n)',
      growth: false,
      cost: 'k is the number of nights. Each round halves it, so for 10¹⁵ nights there are 50 rounds. In each one every room is looked up twice at most.',
      idea: [
        'The list `door` is a plan for one night: it says for each room where you are one night later. Put this plan behind itself, and you have a plan for two nights: from room `i` go to `door[i]`, and from there on to `door[door[i]]`.',
        'Do it again with the new plan, and you have one for four nights, then eight, and so on. After 50 times it covers more than 10¹⁵ nights.',
        'Now put the nights together from these. If the number that is left is odd, send every ghost along the plan once. Then halve the number and double the plan. For 5 nights that means: once with the plan for 1, not with the one for 2, once with the one for 4.',
      ],
      right: 'It does not matter in which order the pieces are walked: first one night and then four gives the same room as first four and then one, since every night uses the same doors. So any number of nights can be split into 1, 2, 4, 8 … as in its binary form.',
      use: 'For almost everything of this kind. It is short, and it works in the same way when something is added up on the way, for example the length of each corridor.',
      views: VIEWS('arrows: the plan (none: same room again)'),
      *steps({ door, nights }) {
        const paint = painter(door), hero = follow(door), home = upTo(door.length)
        let now = home, plan = door, left = nights, covers = 1
        const draw = (at, say, tone = {}, paths = {}, rowTone = {}) => ({ at, say, vars: { left, 'plan for': nightsOf(covers) }, ...paint(plan, now, tone, paths, rowTone) })
        yield draw('begin', `All ghosts are at home, ${nightsOf(nights)} ${nights === 1 ? 'lies' : 'lie'} ahead. The doors are a plan for 1 night: follow an arrow once, and one night has gone by.`, {}, {}, { now: [hero] })
        while (left > 0) {
          if (left % 2) {
            const before = now[hero]
            now = now.map((r) => plan[r])
            yield draw('use', `${left} is odd, so use this plan once: every ghost follows an arrow. Ghost ${hero} gets from ${before} to ${now[hero]}${covers > 1 ? `, that is ${nightsOf(covers)} in one go` : ''}.`, { good: [now[hero]] }, { good: [[before, now[hero]]] }, { good: [hero] })
          }
          const rest = Math.floor(left / 2)
          if (!rest) { left = 0; break }
          const middle = plan[hero], old = left
          plan = plan.map((r) => plan[r])
          left = rest
          covers *= 2
          yield draw('double', `${old % 2 ? '' : `${old} is even: nobody moves. `}Put the plan behind itself: ${hero} led to ${middle}, and ${middle} to ${plan[hero]}. The new arrow goes from ${hero} straight to ${plan[hero]} and stands for ${nightsOf(covers)}. ${left === 1 ? '1 such piece is' : `${left.toLocaleString('en')} such pieces are`} left.`, { now: [hero, plan[hero]] }, { now: [[hero, plan[hero]]] })
        }
        yield draw('end', 'Nothing is left, so all ghosts have arrived.', {}, {}, { good: home })
        return now
      },
      code: {
        python: `
def rooms_after(door, nights):
    now = list(range(len(door)))               #@ begin
    plan = door                                #@ begin
    while nights > 0:
        if nights % 2 == 1:
            now = [plan[room] for room in now] #@ use
        plan = [plan[room] for room in plan]   #@ double
        nights //= 2                           #@ double
    return now                                 #@ end
`,
        js: `
function roomsAfter(door, nights) {
  let now = [...door.keys()];                  //@ begin
  let plan = door;                             //@ begin
  while (nights > 0) {
    if (nights % 2 === 1) now = now.map((room) => plan[room]);   //@ use
    const old = plan;
    plan = old.map((room) => old[room]);       //@ double
    nights = Math.floor(nights / 2);           //@ double
  }
  return now;                                  //@ end
}
`,
        java: `
class Solution {
  static int[] roomsAfter(int[] door, long nights) {
    int n = door.length;
    int[] now = new int[n], plan = door;       //@ begin
    for (int i = 0; i < n; i++) now[i] = i;    //@ begin
    while (nights > 0) {
      if (nights % 2 == 1) {
        for (int i = 0; i < n; i++) now[i] = plan[now[i]];   //@ use
      }
      int[] twice = new int[n];
      for (int i = 0; i < n; i++) twice[i] = plan[plan[i]];   //@ double
      plan = twice;
      nights /= 2;                             //@ double
    }
    return now;                                //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

vector<int> roomsAfter(const vector<int>& door, long long nights) {
  vector<int> now(door.size()), plan = door;   //@ begin
  iota(now.begin(), now.end(), 0);             //@ begin
  while (nights > 0) {
    if (nights % 2 == 1) {
      for (int& room : now) room = plan[room]; //@ use
    }
    vector<int> twice = plan;
    for (int& room : twice) room = plan[room]; //@ double
    plan = twice;
    nights /= 2;                               //@ double
  }
  return now;                                  //@ end
}
`,
      },
    },
    {
      id: 'find-the-circles',
      name: 'Find the circles and count with remainders',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every room is walked through once to find the circles and once more on the way back from them. How many nights there are does not matter.',
      idea: [
        'There are only n rooms, so sooner or later every ghost comes into a room where it has been before. From then on it goes round in a **circle**. Whole rounds change nothing, so only the remainder counts: in a circle of 3 rooms, 5 nights are the same as 2.',
        'Other rooms lie on a way into a circle. So begin at each room of the circle and go **against** the arrows. `way` holds the rooms you have come through: `way[d]` is d nights away from the circle.',
        'A ghost at distance `depth` with fewer nights than that is still on this way, `nights` places nearer to the circle. All others get into the circle and have `nights - depth` nights left there.',
      ],
      right: 'Each room has one arrow that leads away, so there is only one way on, and once a room comes back everything repeats. Going backwards from the circles reaches every other room exactly once, because each of them has just one next room.',
      use: 'When there are very many rooms, or when you need to know the circles anyway. Otherwise the plan that is doubled is quicker to write.',
      views: VIEWS('violet: circles, orange: in focus'),
      *steps({ door, nights }) {
        const n = door.length, paint = painter(door), behind = upTo(n).map((r) => upTo(n).filter((x) => door[x] === r)), result = Array(n).fill('?'), done = [], ring = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}, rowTone = {}) => ({ at, say, vars, ...paint(door, result, { kept: done, ...tone }, { kept: ring, ...paths }, rowTone) })
        const rounds = (k, len) => `${k.toLocaleString('en')} = ${Math.floor(k / len).toLocaleString('en')} · ${len} + ${k % len}`
        yield draw('begin', 'A ghost that comes into a room for the second time goes round in a circle from then on. So find the circles first.')
        for (const start of upTo(n)) {
          if (result[start] !== '?') continue
          const { way, gate } = walkFrom(door, start), circle = way.slice(gate), len = circle.length
          yield draw('walk', `Begin in room ${start}: ${way.length > 7 ? `${arrow(way.slice(0, 3))} → … → ${arrow([...way.slice(-2), circle[0]])}` : arrow([...way, circle[0]])}. Room ${circle[0]} is there twice. ${len === 1 ? 'Its door leads back into it' : `So ${len > 6 ? `${len} rooms` : list(circle)} form a circle`}.`, { length: len }, { now: circle }, { now: way.map((r) => [r, door[r]]) })
          circle.forEach((r, i) => { result[r] = circle[(i + nights) % len] })
          done.push(...circle)
          ring.push(...circle.map((r) => [r, door[r]]))
          yield draw('round', len === 1 ? `Whoever is in room ${circle[0]} stays there.` : `${rounds(nights, len)}. Whole rounds change nothing, so each ghost in this circle goes ${nights % len === 1 ? '1 room' : `${nights % len} rooms`} on.`, { length: len, steps: nights % len }, {}, {}, { good: circle })
          for (const [i, entry] of circle.entries()) {
            const from = [entry], stack = behind[entry].filter((r) => !circle.includes(r)).map((r) => [r, 1])
            while (stack.length) {
              const [r, depth] = stack.pop(), left = nights - depth
              from[depth] = r
              result[r] = left < 0 ? from[-left] : circle[(i + left) % len]
              yield draw(left < 0 ? ['back', 'near'] : ['back', 'far'], left < 0 ? `Room ${r} is ${nightsOf(depth)} away from the circle, but there are only ${nights}. So this ghost is still on the way, in room ${result[r]}.` : `Room ${r} is ${nightsOf(depth)} away from ${entry}. ${left ? `${left === 1 ? '1 is' : `${left.toLocaleString('en')} are`} left there, and ${rounds(left, len)}. ${left % len ? `So go ${left % len} on from ${entry}: room ${result[r]}` : `Only whole rounds, so it is in room ${entry}`}.` : `No night is left then, so this ghost is in room ${entry}.`}`, { depth, length: len }, { now: [r], good: [result[r]] }, { now: upTo(depth).map((d) => [from[d + 1], from[d]]) }, { now: [r] })
              stack.push(...behind[r].map((x) => [x, depth + 1]))
            }
          }
        }
        yield draw('end', 'Every room has had its turn. The list is complete.', {}, {}, {}, { good: upTo(n) })
        return result
      },
      code: {
        python: `
def rooms_after(door, nights):
    n = len(door)
    behind = [[] for _ in range(n)]            # from which rooms one gets here
    for room, to in enumerate(door):
        behind[to].append(room)
    result = [-1] * n                          #@ begin
    seen = [False] * n
    way = [0] * (n + 1)

    for room in range(n):
        if result[room] >= 0:
            continue
        while not seen[room]:                  #@ walk
            seen[room] = True
            room = door[room]                  #@ walk
        circle = [room]
        while door[circle[-1]] != room:
            circle.append(door[circle[-1]])
        length = len(circle)
        for i, r in enumerate(circle):
            result[r] = circle[(i + nights) % length]   #@ round

        for i, gate in enumerate(circle):
            stack = [(r, 1) for r in behind[gate] if result[r] < 0]
            while stack:
                r, depth = stack.pop()
                way[depth] = r                 #@ back
                if nights < depth:
                    result[r] = way[depth - nights]   #@ near
                else:
                    result[r] = circle[(i + nights - depth) % length]   #@ far
                stack.extend((x, depth + 1) for x in behind[r])
    return result                              #@ end
`,
        js: `
function roomsAfter(door, nights) {
  const behind = door.map(() => []);           // from which rooms one gets here
  door.forEach((to, room) => behind[to].push(room));
  const result = Array(door.length).fill(-1);  //@ begin
  const seen = Array(door.length).fill(false), way = [];

  for (let start = 0; start < door.length; start++) {
    if (result[start] >= 0) continue;
    let room = start;
    while (!seen[room]) {                      //@ walk
      seen[room] = true;
      room = door[room];                       //@ walk
    }
    const circle = [room];
    while (door[circle.at(-1)] !== room) circle.push(door[circle.at(-1)]);
    const length = circle.length;
    circle.forEach((r, i) => {
      result[r] = circle[(i + nights) % length];   //@ round
    });

    circle.forEach((gate, i) => {
      const stack = behind[gate].filter((r) => result[r] < 0).map((r) => [r, 1]);
      while (stack.length) {
        const [r, depth] = stack.pop();
        way[depth] = r;                        //@ back
        if (nights < depth) result[r] = way[depth - nights];   //@ near
        else result[r] = circle[(i + nights - depth) % length];   //@ far
        for (const x of behind[r]) stack.push([x, depth + 1]);
      }
    });
  }
  return result;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] roomsAfter(int[] door, long nights) {
    int n = door.length;
    List<List<Integer>> behind = new ArrayList<>();   // from which rooms one gets here
    for (int i = 0; i < n; i++) behind.add(new ArrayList<>());
    for (int i = 0; i < n; i++) behind.get(door[i]).add(i);
    int[] result = new int[n], way = new int[n + 1];
    Arrays.fill(result, -1);                   //@ begin
    boolean[] seen = new boolean[n];

    for (int start = 0; start < n; start++) {
      if (result[start] >= 0) continue;
      int room = start;
      while (!seen[room]) {                    //@ walk
        seen[room] = true;
        room = door[room];                     //@ walk
      }
      List<Integer> circle = new ArrayList<>(List.of(room));
      for (int r = door[room]; r != room; r = door[r]) circle.add(r);
      int length = circle.size();
      for (int i = 0; i < length; i++) {
        result[circle.get(i)] = circle.get((int) ((i + nights) % length));   //@ round
      }

      for (int i = 0; i < length; i++) {
        Deque<int[]> stack = new ArrayDeque<>();
        for (int r : behind.get(circle.get(i))) {
          if (result[r] < 0) stack.push(new int[] {r, 1});
        }
        while (!stack.isEmpty()) {
          int r = stack.peek()[0], depth = stack.pop()[1];
          way[depth] = r;                      //@ back
          if (nights < depth) result[r] = way[depth - (int) nights];   //@ near
          else result[r] = circle.get((int) ((i + nights - depth) % length));   //@ far
          for (int x : behind.get(r)) stack.push(new int[] {x, depth + 1});
        }
      }
    }
    return result;                             //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> roomsAfter(const vector<int>& door, long long nights) {
  int n = door.size();
  vector<vector<int>> behind(n);               // from which rooms one gets here
  for (int i = 0; i < n; i++) behind[door[i]].push_back(i);
  vector<int> result(n, -1), way(n + 1);       //@ begin
  vector<bool> seen(n, false);

  for (int start = 0; start < n; start++) {
    if (result[start] >= 0) continue;
    int room = start;
    while (!seen[room]) {                      //@ walk
      seen[room] = true;
      room = door[room];                       //@ walk
    }
    vector<int> circle = {room};
    for (int r = door[room]; r != room; r = door[r]) circle.push_back(r);
    int length = circle.size();
    for (int i = 0; i < length; i++) {
      result[circle[i]] = circle[(i + nights) % length];   //@ round
    }

    for (int i = 0; i < length; i++) {
      vector<pair<int, int>> stack;
      for (int r : behind[circle[i]]) if (result[r] < 0) stack.push_back({r, 1});
      while (!stack.empty()) {
        auto [r, depth] = stack.back();
        stack.pop_back();
        way[depth] = r;                        //@ back
        if (nights < depth) result[r] = way[depth - nights];   //@ near
        else result[r] = circle[(i + nights - depth) % length];   //@ far
        for (int x : behind[r]) stack.push_back({x, depth + 1});
      }
    }
  }
  return result;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes the doubled plan into the old one',
      js: `
function roomsAfter(door, nights) {
  let now = [...door.keys()];
  const plan = [...door];
  while (nights > 0) {
    if (nights % 2 === 1) now = now.map((room) => plan[room]);
    for (let i = 0; i < plan.length; i++) plan[i] = plan[plan[i]];
    nights = Math.floor(nights / 2);
  }
  return now;
}
`,
    },
    {
      name: 'Forgets the way into the circle',
      js: `
function roomsAfter(door, nights) {
  return door.map((_, start) => {
    const seen = new Map();
    let room = start;
    for (let k = 0; !seen.has(room) && k < 60; k++) { seen.set(room, k); room = door[room]; }
    let left = nights % (seen.size - (seen.get(room) ?? 0));
    for (room = start; left > 0; left--) room = door[room];
    return room;
  });
}
`,
    },
    {
      name: 'Takes the remainder by the number of rooms',
      js: `
function roomsAfter(door, nights) {
  let now = [...door.keys()], plan = door;
  for (let left = nights % door.length; left > 0; left >>= 1) {
    if (left & 1) now = now.map((room) => plan[room]);
    const old = plan;
    plan = old.map((room) => old[room]);
  }
  return now;
}
`,
    },
    {
      name: 'Lets the ghosts run on until they are in a circle',
      js: `
function roomsAfter(door, nights) {
  return door.map((_, start) => {
    const way = [];
    let room = start;
    while (!way.includes(room) && way.length < 60) { way.push(room); room = door[room]; }
    const gate = Math.max(0, way.indexOf(room)), length = way.length - gate;
    return way[gate + ((((nights - gate) % length) + length) % length)];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing the plan while you read it', text: 'If you write the new entries into the same list, later ones already read doubled entries and jump too far. Build a new list and swap the two at the end.', wrong: 'Writes the doubled plan into the old one', shows: { door: [1, 2, 3, 0], nights: 2 } },
    { title: 'Taking the remainder from the start', text: 'Only inside the circle do whole rounds change nothing. The nights on the way there have to be taken off first, and only what is left may be divided.', wrong: 'Forgets the way into the circle', shows: { door: [1, 2, 1], nights: 2 } },
    { title: 'Dividing by the number of rooms', text: 'The circle is often shorter than the castle, and there can be several of different length. With 4 rooms and a circle of 3, a ghost is back after 3 nights, not after 4.', wrong: 'Takes the remainder by the number of rooms', shows: { door: [1, 2, 0, 3], nights: 4 } },
    { title: 'Forgetting that few nights may not be enough', text: 'If the way to the circle is longer than the nights allow, the ghost is still on it. This case needs its own line, or a negative number gets into the remainder.', wrong: 'Lets the ghosts run on until they are in a circle', shows: { door: [1, 2, 3, 3], nights: 1 } },
  ],
  questions: [
    { q: 'What is a functional graph?', a: 'A network in which exactly one arrow leads away from each point, as with a function that gives one result for each input. Every connected part of it looks the same: one circle, and trees whose arrows lead into it.' },
    { q: 'What if I have different numbers of nights for different ghosts?', a: 'Then keep all plans, for 1, 2, 4, 8 nights and so on, instead of only the last one. Each question picks the ones it needs. That takes 50 lists. The way over the circles needs no more room than before.' },
    { q: 'How do I find out how long a ghost needs to be back in its room?', a: 'If its room lies in a circle, exactly as many nights as the circle has rooms. If not, it never comes back.' },
    { q: 'When are all ghosts back home at the same time?', a: 'Only if there is no way into a circle, so that every room has exactly one door that leads to it. Then it happens after the least common multiple of all circle lengths.' },
    { q: 'Is this the same as a power of a matrix?', a: 'Yes, a very simple one. Write the doors as a table with a single 1 in each row, and k nights are the k-th power. Because of these single ones, a list is enough and doubling takes n steps instead of n³.' },
  ],
  related: ['state-after-a-billion-steps', 'k-th-node-above', 'strongly-connected-groups'],
}
