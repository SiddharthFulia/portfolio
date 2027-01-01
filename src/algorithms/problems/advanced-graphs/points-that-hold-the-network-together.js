const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
// The museum of the first sample: a triangle and a square that share room 0, and two rooms behind them
const SPOTS = { '[[3,5],[0,3],[0,6],[5,0],[6,2],[4,1],[2,7],[7,0],[2,4]]': [[1.1, 1], [4.3, 2.1], [3.2, 1], [0, 0], [4.3, 0.6], [0, 2], [2.15, 0], [2.15, 2]] }
const spotsOf = (doors) => SPOTS[JSON.stringify(doors)]
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const nearOf = (n, doors) => { const near = upTo(n).map(() => []); for (const [a, b] of doors) { near[a].push(b); near[b].push(a) } return near }
// Everybody who can be reached from one room while another one is closed
function around(near, from, closed) {
  const seen = [from]
  for (const x of seen) for (const y of near[x]) if (y !== closed && !seen.includes(y)) seen.push(y)
  return seen.sort((a, b) => a - b)
}

export default {
  rank: 318,
  title: 'Points that hold the network together',
  known: ['articulation points', 'Tarjan’s algorithm for cut vertices'],
  also: ['cut vertices', 'single point of failure in a network'],
  level: 'hard',
  sections: ['graph-search'],
  tags: ['graph', 'depth-first search', 'tree', 'stack'],
  topics: ['graph-traversal', 'graphs'],
  about: 'A museum has many rooms with doors between them. Which rooms can never be closed, because others could no longer be reached?',

  task: [
    'A museum has `n` rooms, numbered from 0 to `n - 1`. A door `[a, b]` joins rooms `a` and `b`, and visitors may walk through it in both directions.',
    'A room is to be repainted, so nobody can walk through it for a while. For most rooms that does not matter. But a room is **indispensable** if closing it cuts off two other rooms from each other that are connected now.',
    'Return the numbers of all indispensable rooms, in any order. The closed room itself does not count as cut off. Between two rooms there is one door at most.',
  ],
  call: {
    name: 'indispensableRooms',
    takes: {
      n: { type: 'int', label: 'Rooms', min: 1, max: 10000, most: 9 },
      doors: { type: 'int[][]', label: 'Doors (between, and)', min: 0, max: 9999, least: 0, upTo: 12000, most: 12 },
    },
    gives: 'int[]',
    valid({ n, doors }) {
      if (doors.some((d) => d.length !== 2)) return 'Each door needs two rooms, such as [0, 3].'
      if (doors.some(([a, b]) => a === b)) return 'A door has to join two different rooms.'
      const far = doors.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no room ${far}. With ${n} ${n === 1 ? 'room' : 'rooms'} the last one is ${n - 1}.`
      if (new Set(doors.map(([a, b]) => Math.min(a, b) * 65536 + Math.max(a, b))).size < doors.length) return 'Between two rooms there may be only one door.'
    },
  },
  same: 'any order',
  examples: [
    { in: { n: 8, doors: [[3, 5], [0, 3], [0, 6], [5, 0], [6, 2], [4, 1], [2, 7], [7, 0], [2, 4]] }, out: [0, 2, 4], why: 'Without 0, rooms 3 and 5 are cut off from the others. Without 2, it is 4 and 1. Without 4, room 1 is alone.' },
    { in: { n: 5, doors: [[1, 4], [4, 0], [0, 2], [2, 3], [3, 1]] }, out: [], why: 'All rooms lie on one circle. Whichever is closed, the others are still joined by the rest of the circle.' },
    { in: { n: 5, doors: [[2, 0], [2, 4], [1, 2], [0, 4]] }, out: [2], why: 'Room 1 can only be reached over 2. Room 3 has no door, but it was not connected before either.' },
  ],
  limits: [
    { is: '1 to 10,000 rooms, 0 to 12,000 doors', so: 'One search for each room is about 300 million steps. That still works, but takes seconds. One walk takes a few thousandths of a second.' },
    { is: 'The rooms need not all be connected', met: ({ n, doors }) => n > 1 && doors.length < n - 1 },
  ],
  hints: [
    'Close a room and look at its neighbours only. What does it mean if they can all still reach each other?',
    'Walk through the museum and number the rooms as you enter them. When you leave a branch: could anybody in it get past this room to an earlier one?',
    'The room in which you start needs a rule of its own, because there is nobody earlier. In how many branches did you have to set out from it?',
  ],
  asks: {
    views: { net: { type: 'graph', label: 'rooms, and the doors that are open' }, answer: { type: 'row', label: 'indispensable rooms', index: false } },
    *steps({ n, doors }) {
      const nodes = upTo(n), pos = spotsOf(doors)
      const draw = (say, tone = {}, found = [], shut, paths = {}) => ({ say, net: { nodes, edges: doors.filter((d) => !d.includes(shut)), pos, tone: { ...tone, ...(shut === undefined ? {} : { gone: [shut] }) }, paths }, answer: { cells: found, tone: { good: upTo(found.length) } } })
      yield draw('Eight rooms of a museum. Each line is a door, and you can walk through it in both directions.')
      yield draw('Wanted are the rooms that can never be closed: without them, other rooms are cut off from each other.')
      yield draw('Close room 6. From 0 to 2 there is still the way over 7, and nobody is cut off. So 6 is not indispensable.', { pair: [0, 7, 2] }, [], 6, { pair: [[0, 7], [7, 2]] })
      yield draw('Close room 0. Now 3 and 5 are on their own, and nobody gets from them to the others. So 0 is indispensable.', { bad: [3, 5], pair: [1, 2, 4, 6, 7] }, [0], 0)
      yield draw('Yet no single door at 0 is that important: behind each there is a detour. Rooms and doors are two different questions.', { now: [0] }, [0], undefined, { pair: [[0, 3], [3, 5], [5, 0], [0, 6], [6, 2], [2, 7], [7, 0]] })
      yield draw('Close room 2, and 4 and 1 are cut off. Close room 4, and 1 is alone. Both are indispensable.', { bad: [1, 4] }, [0, 2, 4], 2)
      yield draw('Close room 1. The others do not notice, as nobody passes through it. A room at the end is never indispensable.', { pair: [0, 2, 3, 4, 5, 6, 7] }, [0, 2, 4], 1)
      yield draw('The answer is 0, 2 and 4, in any order.', { good: [0, 2, 4] }, [0, 2, 4])
    },
  },
  hidden: [
    { name: 'One room', in: { n: 1, doors: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'Two rooms', in: { n: 2, doors: [[1, 0]] }, breaks: 'Code that has no rule of its own for the start.', catches: ['Has no rule of its own for the start'] },
    { name: 'A row of rooms', in: { n: 5, doors: [[3, 1], [1, 0], [0, 4], [4, 2]] }, breaks: 'Code that takes all rooms with three doors or more.', catches: ['Takes all rooms with three doors or more'] },
    { name: 'One hall in the middle', in: { n: 6, doors: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4]] }, breaks: 'Code that has no rule of its own for the start.', catches: ['Has no rule of its own for the start'] },
    { name: 'The start is one of several branches', in: { n: 5, doors: [[0, 1], [0, 2], [1, 3], [3, 0], [2, 4], [4, 0]] }, breaks: 'Code that takes only the ends of doors that have no detour.', catches: ['Takes only the ends of doors that have no detour'] },
    { name: 'The start has many doors into one circle', in: { n: 5, doors: [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4]] }, breaks: 'Code that takes all rooms with three doors or more, or that has no rule of its own for the start.', catches: ['Takes all rooms with three doors or more', 'Has no rule of its own for the start'] },
    { name: 'Two circles that touch in one room', in: { n: 6, doors: [[0, 1], [1, 3], [3, 0], [3, 2], [2, 5], [5, 3], [4, 5], [2, 4]] }, breaks: 'Code that asks for a low that is larger than the number, or that takes only the ends of doors that have no detour.', catches: ['Takes all rooms with three doors or more', 'Takes only the ends of doors that have no detour', 'Has no rule of its own for the start', 'Asks for a low that is larger than the number'] },
    { name: 'Two museums', in: { n: 8, doors: [[0, 2], [2, 4], [4, 0], [4, 6], [1, 3], [3, 5], [5, 7], [7, 3]] }, breaks: 'Code that asks for a low that is larger than the number, or that has no rule of its own for the start.', catches: ['Has no rule of its own for the start', 'Asks for a low that is larger than the number'] },
    { name: 'Two halves with one door between them', in: { n: 6, doors: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 3]] }, breaks: 'Code that asks for a low that is larger than the number, or that has no rule of its own for the start.', catches: ['Has no rule of its own for the start', 'Asks for a low that is larger than the number'] },
    { name: 'Two parts without a door between them', in: { n: 6, doors: [[0, 1], [1, 2], [3, 4], [4, 5]] }, breaks: 'A walk that only begins in room 0 and never sees the other part of the museum.', catches: ['Takes all rooms with three doors or more', 'Has no rule of its own for the start'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Close each room and look around” runs out of time here.', catches: ['close-each-room', 'Takes all rooms with three doors or more', 'Has no rule of its own for the start', 'Asks for a low that is larger than the number'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Close each room and look around” runs out of time here in JavaScript and Python.', catches: ['close-each-room: js, python', 'Takes all rooms with three doors or more', 'Has no rule of its own for the start', 'Asks for a low that is larger than the number'], near: ['close-each-room: java, cpp'] },
  ],
  random(r, n) {
    if (n) {
      // Circles of all sizes that touch in one room or are joined by a door
      const mix = r.shuffle(upTo(n)), doors = new Map(), add = (i, j) => { if (i !== j) doors.set(Math.min(i, j) * n + Math.max(i, j), [mix[i], mix[j]]) }
      for (let i = 1; i < n;) {
        const k = Math.min(n - i, r.int(1, 30)), from = r.int(Math.max(0, i - 200), i - 1)
        if (!r.chance(0.02)) add(from, i)
        for (let j = 1; j < k; j++) add(i + j - 1, i + j)
        if (k > 1 && r.chance(0.7)) add(i + k - 1, r.chance(0.5) ? from : i)
        i += k
      }
      for (let tries = 0; tries < 9 * n && doors.size < Math.floor(1.2 * n); tries++) { const a = r.int(0, n - 1); add(a, Math.max(0, a - r.int(2, 12))) }
      return { n, doors: r.shuffle([...doors.values()]).slice(0, 12000) }
    }
    const size = r.int(2, 9), pairs = []
    for (let a = 0; a < size; a++) for (let b = a + 1; b < size; b++) pairs.push(r.chance(0.5) ? [a, b] : [b, a])
    return { n: size, doors: r.shuffle(pairs).slice(0, r.int(1, Math.min(12, size + 2))) }
  },
  // One long row of rooms, whose last quarter is closed to a circle
  worst(n) {
    const doors = upTo(n - 1).map((i) => [i, i + 1]), from = n - Math.ceil(n / 4)
    if (n - 1 - from > 1) doors.push([n - 1, from])
    return { n, doors }
  },

  approaches: [
    {
      id: 'close-each-room',
      name: 'Close each room and look around',
      time: 'O(n · (n + m))', space: 'O(n + m)',
      cost: 'One search for each of the n rooms, and a search can touch all n rooms and all m doors.',
      idea: [
        'Try it out: close a room, start at one of its neighbours, and see how far you get without the closed room.',
        'If all other neighbours are found, closing it harms nobody. If one of them is not found, it is cut off from the first one, and the room is indispensable. A room with fewer than two neighbours needs no search, as nobody can pass through it.',
      ],
      right: 'It is enough to look at the neighbours. Every way through the closed room comes in from one neighbour and leaves to another one. If these still reach each other, every such way has a detour.',
      use: 'For up to a few thousand rooms, and to check a faster solution. Every step follows from the question directly.',
      views: { net: { type: 'graph', label: 'one room is closed' }, answer: { type: 'row', label: 'indispensable', index: false } },
      *steps({ n, doors }) {
        const nodes = upTo(n), pos = spotsOf(doors), near = nearOf(n, doors), found = []
        const draw = (at, say, tone = {}, shut) => ({ at, say, net: { nodes, edges: doors.filter((d) => !d.includes(shut)), pos, tone: { ...tone, ...(shut === undefined ? {} : { gone: [shut] }) } }, answer: { cells: found, tone: { good: upTo(found.length) } } })
        yield draw('begin', 'Wanted are the rooms whose closing cuts off others. Close them one after the other, and look whether their neighbours still find each other.')
        for (const x of nodes) {
          if (near[x].length < 2) {
            yield draw('few', near[x].length ? `Close ${x}. It has only one neighbour, so nobody passes through it. It is not indispensable.` : `Close ${x}. It has no doors at all, so nobody misses it.`, { pair: near[x] }, x)
            continue
          }
          const [first, ...others] = near[x], seen = around(near, first, x), lost = others.filter((y) => !seen.includes(y))
          if (lost.length) found.push(x)
          yield draw(['search', lost.length ? 'found' : 'look'], `Close ${x}. From its neighbour ${first} you get ${seen.length > 1 ? `to ${list(seen.filter((y) => y !== first))}` : 'nowhere'}. ${lost.length ? `Neighbour${lost.length > 1 ? 's' : ''} ${list(lost)} ${lost.length > 1 ? 'are' : 'is'} not among them, so ${x} is indispensable.` : `All other neighbours are among them: ${list(others)}. So nobody is cut off.`}`, { pair: seen, now: [first], bad: lost }, x)
        }
        yield draw('end', found.length ? `Every room was closed once. Indispensable ${found.length === 1 ? 'is' : 'are'} ${list(found)}.` : 'Every room was closed once, and nobody was ever cut off. The list is empty.', { good: found })
        return found
      },
      code: {
        python: `
def indispensable_rooms(n, doors):
    near = [[] for _ in range(n)]
    for a, b in doors:
        near[a].append(b)
        near[b].append(a)

    answer = []                                #@ begin
    for closed in range(n):                    #@ begin
        if len(near[closed]) < 2:              #@ few
            continue                           #@ few
        first = near[closed][0]
        seen = {closed, first}                 #@ search
        line = [first]
        for room in line:                      #@ search
            for other in near[room]:
                if other not in seen:
                    seen.add(other)
                    line.append(other)
        if any(other not in seen for other in near[closed]):   #@ found look
            answer.append(closed)              #@ found
    return answer                              #@ end
`,
        js: `
function indispensableRooms(n, doors) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of doors) {
    near[a].push(b);
    near[b].push(a);
  }

  const answer = [];                           //@ begin
  for (let closed = 0; closed < n; closed++) { //@ begin
    if (near[closed].length < 2) continue;     //@ few
    const first = near[closed][0];
    const seen = Array(n).fill(false);
    seen[closed] = seen[first] = true;         //@ search
    const line = [first];
    for (const room of line) {                 //@ search
      for (const other of near[room]) {
        if (!seen[other]) {
          seen[other] = true;
          line.push(other);
        }
      }
    }
    if (near[closed].some((other) => !seen[other])) {   //@ found look
      answer.push(closed);                     //@ found
    }
  }
  return answer;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] indispensableRooms(int n, int[][] doors) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] door : doors) {
      near.get(door[0]).add(door[1]);
      near.get(door[1]).add(door[0]);
    }

    List<Integer> answer = new ArrayList<>();  //@ begin
    for (int closed = 0; closed < n; closed++) {   //@ begin
      if (near.get(closed).size() < 2) continue;   //@ few
      int first = near.get(closed).get(0);
      boolean[] seen = new boolean[n];
      seen[closed] = seen[first] = true;       //@ search
      Deque<Integer> line = new ArrayDeque<>(List.of(first));
      while (!line.isEmpty()) {                //@ search
        for (int other : near.get(line.poll())) {
          if (!seen[other]) {
            seen[other] = true;
            line.add(other);
          }
        }
      }
      for (int other : near.get(closed)) {
        if (!seen[other]) {                    //@ found look
          answer.add(closed);                  //@ found
          break;
        }
      }
    }
    return answer.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> indispensableRooms(int n, const vector<vector<int>>& doors) {
  vector<vector<int>> near(n);
  for (const auto& door : doors) {
    near[door[0]].push_back(door[1]);
    near[door[1]].push_back(door[0]);
  }

  vector<int> answer;                          //@ begin
  for (int closed = 0; closed < n; closed++) { //@ begin
    if (near[closed].size() < 2) continue;     //@ few
    int first = near[closed][0];
    vector<bool> seen(n, false);
    seen[closed] = seen[first] = true;         //@ search
    vector<int> line{first};
    for (size_t i = 0; i < line.size(); i++) { //@ search
      for (int other : near[line[i]]) {
        if (!seen[other]) {
          seen[other] = true;
          line.push_back(other);
        }
      }
    }
    for (int other : near[closed]) {
      if (!seen[other]) {                      //@ found look
        answer.push_back(closed);              //@ found
        break;
      }
    }
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'who-gets-past-this-room',
      name: 'One walk: who gets past this room?',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The walk comes into every room once, so n steps, and from every room it tries each door once. That makes two looks at each of the m doors.',
      idea: [
        'Walk as deep as you can, and go back only when no door leads to a new room. The rooms get numbers in the order in which you enter them. All that you find from a room before you go back is a **branch** of this room.',
        'For each room keep `low`, the smallest number that it or its branches can reach over a door that the walk did not use. When you leave a room, it hands its `low` on to the one before.',
        'Back in a room, look at the branch you have just left. If its `low` is smaller than the number of this room, somebody in the branch gets past it to an earlier room. If not, all of them depend on this room, and it is indispensable. Only for the start another rule holds: it is indispensable if it has two branches or more.',
      ],
      right: 'Two branches of the same room are never joined by a door, or the walk would have gone from one into the other. So if the room is closed, a branch can only be saved by a door to an earlier room, and `low` knows whether there is one. Before the start there is nobody, therefore its branches always fall apart when it is closed, and a single one cannot.',
      use: 'The usual way for networks of any size. In the same walk you can find the links that hold the network together: then `low` has to be larger than the number.',
      views: { net: { type: 'graph', label: 'next to each room: number / low' }, path: { type: 'stack', label: 'the way from the start to here' }, answer: { type: 'row', label: 'indispensable', index: false } },
      *steps({ n, doors }) {
        const nodes = upTo(n), pos = spotsOf(doors), near = nearOf(n, doors), number = Array(n).fill(0), low = Array(n).fill(0), path = [], done = []
        const key = new Set()
        let count = 0
        const draw = (at, say, tone = {}, now = []) => { const found = [...key]; return { at, say, net: { nodes, edges: doors, pos, notes: nodes.map((i) => (number[i] ? `${number[i]} / ${low[i]}` : '')), tone: { gone: done.filter((x) => !key.has(x)), pair: path.filter((x) => !key.has(x)), good: found, ...tone }, paths: { pair: path.slice(1).map((b, i) => [path[i], b]), now } }, path: { cells: path }, answer: { cells: found, tone: { good: upTo(found.length) } } } }
        yield draw('begin', 'Wanted are the rooms whose closing cuts off others. Walk once through the museum and number the rooms as you enter them.')
        const walk = function* (x) {
          number[x] = low[x] = ++count
          const before = path.at(-1)
          let branches = 0
          path.push(x)
          yield draw('enter', count === 1 ? `Start in ${x}, number 1. \`low\` is the smallest number in reach from this room or from its branches, so far 1.` : path.length === 1 ? `Nobody has come to ${x} yet, so start there again, with the number ${count}.` : `Through the door from ${before} to ${x}. It gets the number ${count}, and for now \`low\` is ${count} too.`, { now: [x] })
          for (const y of near[x]) {
            if (!number[y]) {
              yield* walk(y)
              branches++
              const was = low[x]
              low[x] = Math.min(low[x], low[y])
              if (before === undefined) {
                if (branches > 1) key.add(x)
                yield draw(['hand', 'count', ...(branches > 1 ? ['start'] : [])], branches > 1 ? `Back in the start ${x}, and ${y} was branch number ${branches}. No door joins the branches, or the first walk would have found this one too. So ${x} is indispensable.` : `Back in the start ${x} after its first branch. There is nobody earlier, so count branches instead: one is not enough to be indispensable.`, { now: [x] })
              } else if (low[y] >= number[x]) {
                key.add(x)
                yield draw(['hand', 'found'], `Back in ${x}, number ${number[x]}. The branch behind ${y} has \`low\` ${low[y]}: nobody there gets past ${x} to an earlier room. So ${x} is indispensable.`, { now: [x] })
              } else yield draw(['hand', 'test'], `Back in ${x}, number ${number[x]}. The branch behind ${y} has \`low\` ${low[y]}, so it gets past ${x} to an earlier room.${low[x] < was ? ` ${x} takes over the ${low[y]}.` : ''}`, { now: [x] })
            } else if (y !== before && number[y] < number[x]) {
              const was = low[x]
              low[x] = Math.min(low[x], number[y])
              yield draw('back', `${x} has another door, to ${y}, which was entered before with the number ${number[y]}. ${low[x] < was ? `So \`low\` of ${x} becomes ${low[x]}.` : `\`low\` of ${x} is ${was} already.`}`, { now: [x, y] }, [[x, y]])
            }
          }
          path.pop()
          done.push(x)
        }
        for (const s of nodes) if (!number[s]) yield* walk(s)
        const found = [...key].sort((a, b) => a - b)
        yield draw('end', found.length ? `Every room was entered once. Indispensable ${found.length === 1 ? 'is' : 'are'} ${list(found)}.` : 'Every room was entered once, and every branch gets past. No room is indispensable.')
        return found
      },
      code: {
        python: `
def indispensable_rooms(n, doors):
    near = [[] for _ in range(n)]
    for a, b in doors:
        near[a].append(b)
        near[b].append(a)

    number, low = [0] * n, [0] * n             #@ begin
    turn = [0] * n             # which door of a room is next
    count, answer = 0, set()
    for start in range(n):
        path = [] if number[start] else [start]
        branches = 0
        while path:
            at = path[-1]
            before = path[-2] if len(path) > 1 else -1
            if number[at] == 0:
                count += 1
                number[at] = low[at] = count   #@ enter
            if turn[at] < len(near[at]):
                other = near[at][turn[at]]
                turn[at] += 1
                if number[other] == 0:
                    path.append(other)
                elif other != before:          #@ back
                    low[at] = min(low[at], number[other])   #@ back
                continue

            path.pop()
            if before >= 0:
                low[before] = min(low[before], low[at])   #@ hand
                if before == start:
                    branches += 1              #@ count
                elif low[at] >= number[before]:   #@ found test
                    answer.add(before)         #@ found
        if branches > 1:                       #@ start
            answer.add(start)                  #@ start
    return list(answer)                        #@ end
`,
        js: `
function indispensableRooms(n, doors) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of doors) {
    near[a].push(b);
    near[b].push(a);
  }

  const number = Array(n).fill(0), low = Array(n).fill(0);   //@ begin
  const turn = Array(n).fill(0);   // which door of a room is next
  const answer = new Set();
  let count = 0;
  for (let start = 0; start < n; start++) {
    const path = number[start] ? [] : [start];
    let branches = 0;
    while (path.length > 0) {
      const at = path.at(-1), before = path.at(-2) ?? -1;
      if (number[at] === 0) number[at] = low[at] = ++count;   //@ enter
      if (turn[at] < near[at].length) {
        const other = near[at][turn[at]++];
        if (number[other] === 0) {
          path.push(other);
        } else if (other !== before) {         //@ back
          low[at] = Math.min(low[at], number[other]);   //@ back
        }
        continue;
      }

      path.pop();
      if (before < 0) continue;
      low[before] = Math.min(low[before], low[at]);   //@ hand
      if (before === start) branches++;        //@ count
      else if (low[at] >= number[before]) answer.add(before);   //@ found test
    }
    if (branches > 1) answer.add(start);       //@ start
  }
  return [...answer];                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] indispensableRooms(int n, int[][] doors) {
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] door : doors) {
      near.get(door[0]).add(door[1]);
      near.get(door[1]).add(door[0]);
    }

    int[] number = new int[n], low = new int[n];   //@ begin
    int[] turn = new int[n];       // which door of a room is next
    int[] path = new int[n];
    Set<Integer> answer = new HashSet<>();
    int count = 0;
    for (int start = 0; start < n; start++) {
      if (number[start] > 0) continue;
      int length = 1, branches = 0;
      path[0] = start;
      while (length > 0) {
        int at = path[length - 1], before = length > 1 ? path[length - 2] : -1;
        if (number[at] == 0) number[at] = low[at] = ++count;   //@ enter
        if (turn[at] < near.get(at).size()) {
          int other = near.get(at).get(turn[at]++);
          if (number[other] == 0) {
            path[length++] = other;
          } else if (other != before) {        //@ back
            low[at] = Math.min(low[at], number[other]);   //@ back
          }
          continue;
        }

        length--;
        if (before < 0) continue;
        low[before] = Math.min(low[before], low[at]);   //@ hand
        if (before == start) branches++;       //@ count
        else if (low[at] >= number[before]) answer.add(before);   //@ found test
      }
      if (branches > 1) answer.add(start);     //@ start
    }
    return answer.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> indispensableRooms(int n, const vector<vector<int>>& doors) {
  vector<vector<int>> near(n);
  for (const auto& door : doors) {
    near[door[0]].push_back(door[1]);
    near[door[1]].push_back(door[0]);
  }

  vector<int> number(n, 0), low(n, 0);         //@ begin
  vector<size_t> turn(n, 0);       // which door of a room is next
  unordered_set<int> answer;
  int count = 0;
  for (int start = 0; start < n; start++) {
    if (number[start]) continue;
    vector<int> path{start};
    int branches = 0;
    while (!path.empty()) {
      int at = path.back(), before = path.size() > 1 ? path[path.size() - 2] : -1;
      if (number[at] == 0) number[at] = low[at] = ++count;   //@ enter
      if (turn[at] < near[at].size()) {
        int other = near[at][turn[at]++];
        if (number[other] == 0) {
          path.push_back(other);
        } else if (other != before) {          //@ back
          low[at] = min(low[at], number[other]);   //@ back
        }
        continue;
      }

      path.pop_back();
      if (before < 0) continue;
      low[before] = min(low[before], low[at]); //@ hand
      if (before == start) branches++;         //@ count
      else if (low[at] >= number[before]) answer.insert(before);   //@ found test
    }
    if (branches > 1) answer.insert(start);    //@ start
  }
  return vector<int>(answer.begin(), answer.end());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes all rooms with three doors or more',
      js: `
function indispensableRooms(n, doors) {
  const count = Array(n).fill(0);
  for (const [a, b] of doors) { count[a]++; count[b]++; }
  return [...count.keys()].filter((i) => count[i] > 2);
}
`,
    },
    {
      name: 'Takes only the ends of doors that have no detour',
      js: `
function indispensableRooms(n, doors) {
  const near = Array.from({ length: n }, () => []), answer = new Set();
  for (const [a, b] of doors) { near[a].push(b); near[b].push(a); }
  for (const [a, b] of doors) {
    const seen = new Set([a]);
    for (const x of seen) for (const y of near[x]) if (x !== a || y !== b) seen.add(y);
    if (!seen.has(b)) for (const x of [a, b]) if (near[x].length > 1) answer.add(x);
  }
  return [...answer];
}
`,
    },
    {
      name: 'Has no rule of its own for the start',
      js: `
function indispensableRooms(n, doors) {
  const near = Array.from({ length: n }, () => []), number = Array(n).fill(0), low = Array(n).fill(0), answer = new Set();
  for (const [a, b] of doors) { near[a].push(b); near[b].push(a); }
  let count = 0;
  const walk = (at, before) => {
    number[at] = low[at] = ++count;
    for (const other of near[at]) {
      if (other === before) continue;
      if (number[other]) low[at] = Math.min(low[at], number[other]);
      else { walk(other, at); low[at] = Math.min(low[at], low[other]); if (low[other] >= number[at]) answer.add(at); }
    }
  };
  for (let i = 0; i < n; i++) if (!number[i]) walk(i, -1);
  return [...answer];
}
`,
    },
    {
      name: 'Asks for a low that is larger than the number',
      js: `
function indispensableRooms(n, doors) {
  const near = Array.from({ length: n }, () => []), number = Array(n).fill(0), low = Array(n).fill(0), answer = new Set();
  for (const [a, b] of doors) { near[a].push(b); near[b].push(a); }
  let count = 0;
  const walk = (at, before) => {
    let branches = 0;
    number[at] = low[at] = ++count;
    for (const other of near[at]) {
      if (other === before) continue;
      if (number[other]) low[at] = Math.min(low[at], number[other]);
      else { walk(other, at); branches++; low[at] = Math.min(low[at], low[other]); if (before >= 0 && low[other] > number[at]) answer.add(at); }
    }
    if (before < 0 && branches > 1) answer.add(at);
  };
  for (let i = 0; i < n; i++) if (!number[i]) walk(i, -1);
  return [...answer];
}
`,
    },
  ],
  mistakes: [
    { title: 'Judging by the number of doors', text: 'A room with many doors can be harmless if all its neighbours lie on one circle. And in a plain row of rooms, those with two doors are all indispensable.', wrong: 'Takes all rooms with three doors or more', shows: { n: 3, doors: [[0, 1], [1, 2]] } },
    { title: 'Forgetting the special case at the start', text: 'Nobody can get past the start, because nothing was entered earlier. With the normal rule it would always be found. It counts only when the walk had to set out from it at least twice.', wrong: 'Has no rule of its own for the start', shows: { n: 2, doors: [[0, 1]] } },
    { title: 'Looking for doors instead of rooms', text: 'A room in which two circles touch has no critical door, and yet it holds both together. So the critical doors alone do not lead to all indispensable rooms.', wrong: 'Takes only the ends of doors that have no detour', shows: { n: 5, doors: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2]] } },
    { title: 'Being too strict when comparing', text: 'If a branch gets back only to the room itself, it does not help, for just this room is closed. So `low` may be equal to the number. For doors it is the other way round: there it has to be larger.', wrong: 'Asks for a low that is larger than the number', shows: { n: 5, doors: [[0, 1], [1, 2], [2, 3], [3, 1], [0, 4]] } },
    { title: 'Listing a room twice', text: 'A room with several branches can turn out indispensable several times, once for each. Collect the answer in a set, or mark each room with yes or no.' },
  ],
  questions: [
    { q: 'Why is the number of the room behind a door taken, and not its `low`?', a: 'With the `low` of an earlier room you would count a way that leads through this very room. For the doors this does no harm, but for the rooms it does: a branch would seem to get past a room that it has to pass through.' },
    { q: 'How many indispensable rooms can there be?', a: 'At most n - 2. That happens in a row, where only the two ends can be closed. In a connected museum at least two rooms can always be closed, for example the two that lie furthest apart.' },
    { q: 'How do I find out which rooms are cut off?', a: 'When a branch turns out to depend on a room, it consists of all rooms entered since the walk went into this branch. Keep the rooms in a list in the order of entering and leave them there: the branch runs from its first room to the end of the list.' },
    { q: 'What if I want to be safe against two closed rooms at once?', a: 'Then every pair of rooms needs three separate ways between them. That can be tested with the largest flow. For two rooms at a time there are also special walks, but they are much more difficult.' },
  ],
  related: ['links-that-hold-the-network-together', 'strongly-connected-groups', 'walk-a-graph-to-the-end-first'],
}
