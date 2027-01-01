const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const places = (xs) => xs.map((_, i) => i)
const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)

export default {
  rank: 134,
  title: 'Is there a way between two points',
  known: ['reachability', 'graph search'],
  also: ['path exists in a graph', 's-t connectivity', 'flood fill'],
  level: 'easy',
  tags: ['graph', 'depth-first search', 'union-find'],
  topics: ['graph-traversal', 'dsu', 'graphs'],
  about: 'A cat walks through a castle at night. Some doors stand open. Can it get to the bowl of milk?',

  task: [
    'A castle has `n` rooms, numbered from 0 to `n - 1`. All doors are shut at night, except those in the list `open`. The entry `[a, b]` is an open door between the rooms `a` and `b`, and the cat can walk through it both ways.',
    'The cat is in the room `cat`, the milk in the room `bowl`. Return `true` if the cat can get to the milk, through however many rooms, else `false`. If both are in the same room, the answer is `true`.',
  ],
  call: {
    name: 'catGetsMilk',
    takes: {
      n: { type: 'int', label: 'Rooms', min: 1, max: 50000, most: 8 },
      open: { type: 'int[][]', label: 'Open doors', min: 0, max: 49999, least: 0, upTo: 50000, most: 10 },
      cat: { type: 'int', label: 'Room of the cat', min: 0, max: 49999 },
      bowl: { type: 'int', label: 'Room of the bowl', min: 0, max: 49999 },
    },
    gives: 'bool',
    valid({ n, open, cat, bowl }) {
      if (open.some((d) => d.length !== 2)) return 'Each door needs two rooms, such as [0, 3].'
      const far = [...open.flat(), cat, bowl].find((x) => x >= n)
      if (far !== undefined) return `There is no room ${far}. With ${n} rooms the last one is ${n - 1}.`
      const same = open.find(([a, b]) => a === b)
      if (same) return `[${same.join(', ')}]: a door joins two different rooms.`
    },
  },
  examples: [
    { in: { n: 8, open: [[4, 5], [2, 4], [0, 1], [1, 2], [1, 3], [6, 7]], cat: 0, bowl: 5 }, out: true, why: 'From 0 through 1, 2 and 4 to 5. Room 3 is a dead end, but the cat can turn round there.' },
    { in: { n: 5, open: [[0, 1], [1, 2], [3, 4]], cat: 2, bowl: 3 }, out: false, why: 'The cat gets to 1 and 0. No open door leads from these rooms to 3 or 4.' },
    { in: { n: 4, open: [[3, 1], [3, 0]], cat: 1, bowl: 0 }, out: true, why: 'Through room 3. In which order the two rooms of a door are named does not matter.' },
  ],
  limits: [
    { is: '1 to 50,000 rooms', so: 'If you go through the whole list of doors once for each room, this can become 2.5 billion steps.' },
    { is: '0 to 50,000 open doors', so: 'Reading them all once is quick, so sorting them by room first pays off.' },
    { is: 'Some rooms may have no open door at all', met: ({ n, open }) => new Set(open.flat()).size < n },
  ],
  hints: [
    'Which rooms can the cat reach through one door, and which from there? When can you be sure that no more will be added?',
    'The cat must not run in circles. What do you have to write down so that no room is visited twice?',
    'You need the open doors of one room very often. Prepare them, so that you do not search the whole list each time.',
  ],
  asks: {
    views: { castle: { type: 'graph', label: 'rooms and open doors' } },
    *steps({ n, open }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, castle: { nodes: nodesOf(n), edges: open, tone, paths } })
      yield draw('A castle with 8 rooms. The lines are open doors, all others are shut.')
      yield draw('The cat is in 0. The milk is in 5.', { now: [0], pair: [5] })
      yield draw('In 3 the way ends. From there the cat has to go back to 1.', { now: [0], pair: [5], bad: [3] }, { bad: [[0, 1], [1, 3]] })
      yield draw('Through 1, 2 and 4 it gets to the milk. The answer is true, and it does not matter how long the way is.', { good: [0, 1, 2, 4, 5] }, { good: [[0, 1], [1, 2], [2, 4], [4, 5]] })
      yield draw('If the milk were in 6 or 7, the answer would be false. These two are joined only with each other.', { now: [0], bad: [6, 7] })
    },
  },
  cases: [
    { name: 'One room', in: { n: 1, open: [], cat: 0, bowl: 0 } },
    { name: 'The milk is right here', in: { n: 4, open: [[0, 1], [2, 3]], cat: 2, bowl: 2 } },
    { name: 'All doors are shut', in: { n: 3, open: [], cat: 0, bowl: 2 } },
    { name: 'One door', in: { n: 2, open: [[0, 1]], cat: 1, bowl: 0 } },
    { name: 'The doors are named from the far end', in: { n: 6, open: [[4, 5], [3, 4], [2, 3], [1, 2], [0, 1]], cat: 0, bowl: 5 } },
    { name: 'Round and round, but no way out', in: { n: 7, open: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 6], [6, 3]], cat: 1, bowl: 5 } },
    { name: 'Many dead ends', in: { n: 8, open: [[0, 1], [0, 2], [0, 3], [3, 4], [3, 5], [5, 6], [5, 7]], cat: 0, bowl: 7 } },
    { name: 'The same door twice', in: { n: 3, open: [[0, 1], [1, 0]], cat: 0, bowl: 2 } },
    { name: 'The cat sleeps in the same room', in: { n: 2, open: [], cat: 1, bowl: 1 } },
  ],
  large: [2000, 50000],
  random(r, size) {
    const n = size ?? r.int(2, 8), open = r.list(size ?? r.int(0, 9), () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] })
    return { n, open, cat: r.int(0, n - 1), bowl: r.int(0, n - 1) }
  },
  worst: (n) => ({ n, open: nodesOf(n - 1).map((i) => [n - 2 - i, n - 1 - i]), cat: 0, bowl: n - 1 }),

  approaches: [
    {
      id: 'go-through-all-doors-again',
      name: 'Go through all doors until nothing changes',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'With m doors: a round looks at each of them. Every round but the last marks at least one new room, so there can be up to n rounds.',
      idea: [
        'Mark the room of the cat. Then go through the list of doors. If a door has a marked room on one side and an unmarked one on the other, the cat can go through, so mark this room too.',
        'One round is not enough, because a door may come too early in the list, when neither of its rooms is marked yet. So repeat until a whole round changes nothing. Then see whether the bowl stands in a marked room.',
      ],
      right: 'A mark is only ever passed on through an open door, so every marked room can be reached. If a round changes nothing, no door leads from a marked room to an unmarked one. The cat cannot leave the marked rooms then.',
      use: 'With few doors, or if you have only the bare list and want a few lines without any preparation.',
      views: { castle: { type: 'graph', label: 'marked rooms are blue' }, doors: { type: 'row', label: 'the doors in the order of the list' } },
      *steps({ n, open, cat, bowl }) {
        const nodes = nodesOf(n), marked = [cat]
        let round = 0, changed = true
        const draw = (at, say, tone = {}, door = {}, paths = {}) => ({ at, say, vars: { changed }, castle: { nodes, edges: open, tone: { pair: marked, ...tone }, paths }, doors: { cells: open.map(([a, b]) => `${a}–${b}`), tone: door } })
        yield draw('begin', `The cat is in ${cat}. Mark this room.`, { now: [cat] })
        while (changed) {
          changed = false
          round++
          const used = []
          for (const [i, [a, b]] of open.entries()) {
            if (marked.includes(a) === marked.includes(b)) continue
            const [known, fresh] = marked.includes(a) ? [a, b] : [b, a]
            marked.push(fresh)
            used.push(i)
            changed = true
            yield draw(['door', 'mark'], `Round ${round}, door ${a}–${b}: ${known} is marked and ${fresh} is not. The cat can go through, so mark ${fresh}.`, { now: [fresh] }, { now: [i] }, { now: [[a, b]] })
          }
          yield draw(changed ? 'door' : 'stop', changed ? `End of round ${round}. ${used.length === open.length ? 'Every door led' : used.length === 1 ? 'One door led' : `${used.length} doors led`} to a new room, so go through the list once more.` : `Round ${round} changes nothing. No door leads out of the marked rooms any more.`, {}, { good: used })
        }
        const answer = marked.includes(bowl)
        yield draw('end', answer ? `The bowl is in ${bowl}, and this room is marked. The answer is true.` : `The bowl is in ${bowl}, and this room has no mark. The answer is false.`, answer ? { good: [bowl] } : { bad: [bowl] })
        return answer
      },
      code: {
        python: `
def cat_gets_milk(n, open, cat, bowl):
    marked = [False] * n                       #@ begin
    marked[cat] = True                         #@ begin
    changed = True
    while changed:                             #@ stop
        changed = False                        #@ stop
        for a, b in open:                      #@ door
            if marked[a] != marked[b]:         #@ door
                marked[a] = marked[b] = True   #@ mark
                changed = True                 #@ mark
    return marked[bowl]                        #@ end
`,
        js: `
function catGetsMilk(n, open, cat, bowl) {
  const marked = Array(n).fill(false);         //@ begin
  marked[cat] = true;                          //@ begin
  let changed = true;
  while (changed) {                            //@ stop
    changed = false;                           //@ stop
    for (const [a, b] of open) {               //@ door
      if (marked[a] !== marked[b]) {           //@ door
        marked[a] = marked[b] = true;          //@ mark
        changed = true;                        //@ mark
      }
    }
  }
  return marked[bowl];                         //@ end
}
`,
        java: `
class Solution {
  static boolean catGetsMilk(int n, int[][] open, int cat, int bowl) {
    boolean[] marked = new boolean[n];         //@ begin
    marked[cat] = true;                        //@ begin
    boolean changed = true;
    while (changed) {                          //@ stop
      changed = false;                         //@ stop
      for (int[] door : open) {                //@ door
        if (marked[door[0]] != marked[door[1]]) {   //@ door
          marked[door[0]] = marked[door[1]] = true;   //@ mark
          changed = true;                      //@ mark
        }
      }
    }
    return marked[bowl];                       //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool catGetsMilk(int n, const vector<vector<int>>& open, int cat, int bowl) {
  vector<bool> marked(n, false);               //@ begin
  marked[cat] = true;                          //@ begin
  bool changed = true;
  while (changed) {                            //@ stop
    changed = false;                           //@ stop
    for (const auto& door : open) {            //@ door
      if (marked[door[0]] != marked[door[1]]) {   //@ door
        marked[door[0]] = marked[door[1]] = true;   //@ mark
        changed = true;                        //@ mark
      }
    }
  }
  return marked[bowl];                         //@ end
}
`,
      },
    },
    {
      id: 'join-the-rooms',
      name: 'Join the rooms door by door',
      time: 'O(n + m log n)', space: 'O(n)',
      cost: 'For each of the m doors you climb twice. Because each climb shortens the way for the next ones, one takes about log n steps at most on average.',
      idea: [
        'At first treat every room as a part of the castle of its own. Each open door joins two parts into one. When all doors are used, the cat reaches the milk exactly if both are in the same part.',
        'To tell the parts apart, every room points to another one of its part, and the last one, which points to itself, stands for them all. To join two parts, let the last one of the first point to the last one of the second.',
      ],
      right: 'Two parts are joined only if an open door connects them, so within a part the cat can go everywhere. And no open door leads from one part to another in the end, because it would have joined them.',
      use: 'When the same castle is asked about again and again: after the one pass over the doors each question takes only two climbs. New doors can come later too.',
      views: { castle: { type: 'graph', label: 'the doors used so far' }, parts: { type: 'sets', label: 'where each room points to' } },
      *steps({ n, open, cat, bowl }) {
        const parent = nodesOf(n), nodes = nodesOf(n)
        const last = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        // Rooms that a climb has hung higher: the drawing shows them at another place.
        const moved = (was) => { const up = nodes.filter((x) => parent[x] !== was[x]); return up.length ? ` The climb moved ${list(up)} higher up, so the next climb from there is shorter.` : '' }
        const draw = (at, say, k, tone = {}, paths = {}) => ({ at, say, castle: { nodes, edges: open.slice(0, k), tone, paths }, parts: { parent, tone } })
        yield draw('begin', 'No door is used yet. Every room points to itself.', 0)
        for (const [i, [a, b]] of open.entries()) {
          const was = [...parent], [p, q] = [last(a), last(b)], up = moved(was)
          parent[p] = q
          yield draw('join', (p === q ? `Door ${a}–${b}: both rooms lead to ${p}, so they are in one part already.` : `Door ${a}–${b}: ${a === p ? `${a} stands for its part` : `${a} leads to ${p}`}, ${b === q ? `${b} for its own` : `${b} leads to ${q}`}. Let ${p} point to ${q}.`) + up, i + 1, { now: [a, b], good: [p, q].filter((x) => x !== a && x !== b) }, { now: [[a, b]] })
        }
        const was = [...parent], [p, q] = [last(cat), last(bowl)], up = moved(was)
        yield draw('end', (p === q ? `The cat in ${cat} and the bowl in ${bowl} both lead to ${p}. They are in one part: true.` : `The cat in ${cat} leads to ${p}, the bowl in ${bowl} to ${q}. These are different parts: false.`) + up, open.length, p === q ? { good: [cat, bowl, p] } : { bad: [cat, bowl, p, q] })
        return p === q
      },
      code: {
        python: `
def cat_gets_milk(n, open, cat, bowl):
    points_to = list(range(n))                 #@ begin

    def last(room):
        while points_to[room] != room:
            points_to[room] = points_to[points_to[room]]
            room = points_to[room]
        return room

    for a, b in open:                          #@ join
        points_to[last(a)] = last(b)           #@ join

    return last(cat) == last(bowl)             #@ end
`,
        js: `
function catGetsMilk(n, open, cat, bowl) {
  const pointsTo = Array.from({ length: n }, (_, room) => room);   //@ begin

  function last(room) {
    while (pointsTo[room] !== room) {
      pointsTo[room] = pointsTo[pointsTo[room]];
      room = pointsTo[room];
    }
    return room;
  }

  for (const [a, b] of open) {                 //@ join
    pointsTo[last(a)] = last(b);               //@ join
  }

  return last(cat) === last(bowl);             //@ end
}
`,
        java: `
class Solution {
  static boolean catGetsMilk(int n, int[][] open, int cat, int bowl) {
    int[] pointsTo = new int[n];               //@ begin
    for (int i = 0; i < n; i++) pointsTo[i] = i;   //@ begin

    for (int[] door : open) {                  //@ join
      pointsTo[last(pointsTo, door[0])] = last(pointsTo, door[1]);   //@ join
    }

    return last(pointsTo, cat) == last(pointsTo, bowl);   //@ end
  }

  private static int last(int[] pointsTo, int room) {
    while (pointsTo[room] != room) {
      pointsTo[room] = pointsTo[pointsTo[room]];
      room = pointsTo[room];
    }
    return room;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int last(vector<int>& pointsTo, int room) {
  while (pointsTo[room] != room) {
    pointsTo[room] = pointsTo[pointsTo[room]];
    room = pointsTo[room];
  }
  return room;
}

bool catGetsMilk(int n, const vector<vector<int>>& open, int cat, int bowl) {
  vector<int> pointsTo(n);                     //@ begin
  iota(pointsTo.begin(), pointsTo.end(), 0);   //@ begin

  for (const auto& door : open) {              //@ join
    int a = last(pointsTo, door[0]), b = last(pointsTo, door[1]);   //@ join
    pointsTo[a] = b;                           //@ join
  }

  return last(pointsTo, cat) == last(pointsTo, bowl);   //@ end
}
`,
      },
    },
    {
      id: 'walk-from-the-cat',
      name: 'Walk from room to room and remember them',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each room is visited once at most, and each of the m doors is seen from its two sides.',
      idea: [
        'First write a list for each room: where do its open doors lead? Then begin with the cat. Visit a room, and put all rooms behind its doors on a pile, if they were not found before.',
        'Take the next room from the pile and do the same. If the bowl stands in it, you are done. If the pile is empty, all rooms the cat can reach have been visited, and the milk was in none of them.',
        'Mark a room as soon as it goes on the pile. So it gets there only once, even if several doors lead to it.',
      ],
      right: 'Think of any way from the cat to the milk. Its first room is found. And if one of its rooms is visited, the next one is found too, because there is an open door between them. So the search arrives at every room of this way, the bowl included.',
      use: 'The usual choice for a single question. It stops as soon as it visits the room with the milk, and it can be turned into a search that also gives the way.',
      views: { castle: { type: 'graph', label: 'rooms and open doors' }, pile: { type: 'stack', label: 'found, but not visited yet' } },
      *steps({ n, open, cat, bowl }) {
        const near = nodesOf(n).map(() => []), nodes = nodesOf(n), found = new Set([cat]), pile = [cat], seen = []
        for (const [a, b] of open) { near[a].push(b); near[b].push(a) }
        const draw = (at, say, vars, tone = {}, paths = {}) => ({ at, say, vars, castle: { nodes, edges: open, tone: { kept: seen, pair: pile, ...tone }, paths }, pile: { cells: pile, tone: { pair: places(pile) } } })
        yield draw('begin', `List the open doors of each room. The cat is in ${cat}, so this room goes on the pile first.`, {})
        while (pile.length) {
          const room = pile.pop()
          if (room === bowl) { yield draw(['visit', 'look', 'milk'], `Visit ${room}. Here is the milk, so the answer is true.`, { room }, { good: [room] }); return true }
          const fresh = [...new Set(near[room])].filter((x) => !found.has(x))
          for (const other of fresh) { found.add(other); pile.push(other) }
          yield draw(fresh.length ? ['visit', 'look', 'go', 'add'] : ['visit', 'look', 'go'], `Visit ${room}. No milk here. ${fresh.length ? `Behind its doors ${list(fresh)} ${fresh.length === 1 ? 'is new, so it goes' : 'are new, so they go'} on the pile.` : near[room].length ? 'All rooms behind its doors were found before.' : 'It has no open door.'}`, { room }, { now: [room] }, { now: fresh.map((x) => [room, x]) })
          seen.push(room)
        }
        yield draw('end', `The pile is empty. The cat can reach ${seen.length === 1 ? 'only its own room' : `${seen.length} rooms`}, and the milk is not there: false.`, {}, { bad: [bowl] })
        return false
      },
      code: {
        python: `
def cat_gets_milk(n, open, cat, bowl):
    near = [[] for _ in range(n)]              #@ begin
    for a, b in open:                          #@ begin
        near[a].append(b)                      #@ begin
        near[b].append(a)                      #@ begin

    found = [False] * n                        #@ begin
    found[cat] = True                          #@ begin
    pile = [cat]                               #@ begin
    while pile:
        room = pile.pop()                      #@ visit
        if room == bowl: #@ look
            return True                        #@ milk
        for other in near[room]: #@ go
            if not found[other]:               #@ add
                found[other] = True            #@ add
                pile.append(other)             #@ add

    return False                               #@ end
`,
        js: `
function catGetsMilk(n, open, cat, bowl) {
  const near = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of open) {                 //@ begin
    near[a].push(b);                           //@ begin
    near[b].push(a);                           //@ begin
  }

  const found = Array(n).fill(false);          //@ begin
  found[cat] = true;                           //@ begin
  const pile = [cat];                          //@ begin
  while (pile.length > 0) {
    const room = pile.pop();                   //@ visit
    if (room === bowl) return true; //@ look milk
    for (const other of near[room]) { //@ go
      if (!found[other]) {                     //@ add
        found[other] = true;                   //@ add
        pile.push(other);                      //@ add
      }
    }
  }

  return false;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean catGetsMilk(int n, int[][] open, int cat, int bowl) {
    List<List<Integer>> near = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());   //@ begin
    for (int[] door : open) {                  //@ begin
      near.get(door[0]).add(door[1]);          //@ begin
      near.get(door[1]).add(door[0]);          //@ begin
    }

    boolean[] found = new boolean[n];          //@ begin
    found[cat] = true;                         //@ begin
    Deque<Integer> pile = new ArrayDeque<>();  //@ begin
    pile.push(cat);                            //@ begin
    while (!pile.isEmpty()) {
      int room = pile.pop();                   //@ visit
      if (room == bowl) return true; //@ look milk
      for (int other : near.get(room)) { //@ go
        if (!found[other]) {                   //@ add
          found[other] = true;                 //@ add
          pile.push(other);                    //@ add
        }
      }
    }

    return false;                              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool catGetsMilk(int n, const vector<vector<int>>& open, int cat, int bowl) {
  vector<vector<int>> near(n);                 //@ begin
  for (const auto& door : open) {              //@ begin
    near[door[0]].push_back(door[1]);          //@ begin
    near[door[1]].push_back(door[0]);          //@ begin
  }

  vector<bool> found(n, false);                //@ begin
  found[cat] = true;                           //@ begin
  vector<int> pile{cat};                       //@ begin
  while (!pile.empty()) {
    int room = pile.back();                    //@ visit
    pile.pop_back();                           //@ visit
    if (room == bowl) return true; //@ look milk
    for (int other : near[room]) { //@ go
      if (!found[other]) {                     //@ add
        found[other] = true;                   //@ add
        pile.push_back(other);                 //@ add
      }
    }
  }

  return false;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes through the doors only once',
      js: `
function catGetsMilk(n, open, cat, bowl) {
  const marked = new Set([cat]);
  for (const [a, b] of open) {
    if (marked.has(a)) marked.add(b);
    else if (marked.has(b)) marked.add(a);
  }
  return marked.has(bowl);
}
`,
    },
    {
      name: 'Never turns round in a dead end',
      js: `
function catGetsMilk(n, open, cat, bowl) {
  const near = Array.from({ length: n }, () => []), found = new Set();
  for (const [a, b] of open) { near[a].push(b); near[b].push(a); }
  let room = cat;
  while (room !== undefined) {
    if (room === bowl) return true;
    found.add(room);
    room = near[room].filter((x) => !found.has(x)).pop();
  }
  return false;
}
`,
    },
    {
      name: 'Walks through each door in one direction only',
      js: `
function catGetsMilk(n, open, cat, bowl) {
  const near = Array.from({ length: n }, () => []), found = new Set([cat]), pile = [cat];
  for (const [a, b] of open) near[a].push(b);
  while (pile.length) for (const other of near[pile.pop()]) if (!found.has(other)) { found.add(other); pile.push(other); }
  return found.has(bowl);
}
`,
    },
    {
      name: 'Looks for the milk only behind doors',
      js: `
function catGetsMilk(n, open, cat, bowl) {
  const near = Array.from({ length: n }, () => []), found = new Set([cat]), pile = [cat];
  for (const [a, b] of open) { near[a].push(b); near[b].push(a); }
  while (pile.length) for (const other of near[pile.pop()]) if (!found.has(other)) {
    if (other === bowl) return true;
    found.add(other); pile.push(other);
  }
  return false;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the list of doors only once', text: 'If a door between two far rooms stands first in the list, the cat is not near it yet when you read it. Either repeat the round until nothing changes, or go from room to room instead.', wrong: 'Goes through the doors only once', shows: { n: 3, open: [[1, 2], [0, 1]], cat: 0, bowl: 2 } },
    { title: 'Giving up in a dead end', text: 'Going through the next open door each time is not a search. The other doors you passed have to wait somewhere, on a pile or in the calls of a recursion, so that you can come back to them.', wrong: 'Never turns round in a dead end', shows: { n: 4, open: [[0, 1], [0, 2], [0, 3]], cat: 0, bowl: 2 } },
    { title: 'Forgetting that a door works both ways', text: 'The entry `[3, 1]` belongs into the list of 3 and into the list of 1. With only one of them the cat is stuck in rooms that have an open door.', wrong: 'Walks through each door in one direction only', shows: { n: 2, open: [[1, 0]], cat: 0, bowl: 1 } },
    { title: 'Missing the milk in the first room', text: 'If you compare only the rooms behind a door with the bowl, you never check the room where the cat already is. Compare when a room is visited, then the first one needs no rule of its own.', wrong: 'Looks for the milk only behind doors', shows: { n: 2, open: [[0, 1]], cat: 0, bowl: 0 } },
    { title: 'Not marking the visited rooms', text: 'Three rooms with doors in a ring are enough: without marks the search goes round and round and never ends.' },
  ],
  questions: [
    { q: 'A stack or a queue, does it make a difference?', a: 'Not for the answer. The stack goes far into the castle first, the queue looks at the near rooms first. Only if the shortest way is wanted do you need the queue.' },
    { q: 'What if the doors open in one direction only?', a: 'Then write `b` only into the list of `a`, and the search from the cat works as before. Joining parts does not work any more, because a way there no longer means a way back.' },
    { q: 'How do I answer many questions about the same castle?', a: 'Join the rooms once, or walk through each part once and give all its rooms the same number. Two rooms are connected if their numbers are equal, so every further question is a single comparison.' },
    { q: 'Do I need the list of doors for each room?', a: 'For the walk, yes. Without it you would have to go through all doors to find those of one room, and that for every room. That is as slow as the first way here.' },
    { q: 'And if the castle is a grid of cells?', a: 'Then you need no lists, as the neighbours of a cell are known: the ones above, below, left and right. The search itself stays the same.' },
  ],
  related: ['are-two-points-in-one-group', 'fewest-links-between-two-points', 'count-connected-groups', 'walk-a-graph-to-the-end-first'],
}
