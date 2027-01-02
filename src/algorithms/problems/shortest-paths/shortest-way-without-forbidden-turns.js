const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[0, 1, 3], [1, 2, 2], [2, 3, 4], [3, 5, 1], [2, 4, 2], [4, 2, 3], [1, 4, 9]]
const spots = (doors) => (String(doors) === String(FIRST) ? { pos: [[0, 1], [1.1, 1], [2.3, 0.2], [3.5, 0.2], [2.3, 1.9], [4.6, 0.2]] } : {})
const picture = (n, doors) => ({ nodes: range(0, n), edges: doors, ...spots(doors) })
const pairs = (walk) => walk.slice(1).map((r, i) => [walk[i], r])
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const cap = (says) => says[0].toUpperCase() + says.slice(1)
// Walks along doors, as rows for the ghost: count rows of about so many rooms
function walks(r, n, doors, count, least, most) {
  const exits = range(0, n).map(() => []), list = []
  for (const [a, b] of doors) exits[a].push(b)
  while (list.length < count) {
    const row = [r.pick(doors)[0]], size = r.int(least, most)
    while (row.length < size && exits[row.at(-1)].length) row.push(r.pick(exits[row.at(-1)]))
    if (row.length > 1) list.push(row)
  }
  return list
}
// Layers of five rooms. Every room has a door to each room of the next layer
function layers(n, pick) {
  const doors = []
  for (let a = 0; a < n; a++) for (let b = (Math.floor(a / 5) + 1) * 5; b < Math.min(n, (Math.floor(a / 5) + 2) * 5); b++) doors.push([a, b, pick(a, b)])
  return doors
}
// A fixed sequence of numbers that looks like chance, for the worst input
const mixed = (k) => { let x = (k + 1) * 2654435761 % 4294967296; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; return (x ^ (x >>> 13)) >>> 0 }
// The best solution with some lines changed, for the wrong answers
const changed = ({ rows = 'rows', back = 'state < n ? r : after[rest[state]][door]', inside = 'if (wakes[rest[longer]]) wakes[longer] = true;', key = 'state', goal = 'room[state] === goal' }) => `
function quietWalk(n, doors, rows, start, goal) {
  const exits = Array.from({ length: n }, () => []), seconds = exits.map(() => []);
  for (const [a, b, s] of doors) { exits[a].push(b); seconds[a].push(s); }
  const room = exits.map((_, r) => r), after = exits.map((e) => e.map(() => -1)), wakes = exits.map(() => false);
  for (const row of ${rows}) {
    let state = row[0], i = 1;
    for (; i < row.length; i++) {
      const door = exits[room[state]].indexOf(row[i]);
      if (door < 0) break;
      if (after[state][door] < 0) { after[state][door] = room.length; room.push(row[i]); after.push(exits[row[i]].map(() => -1)); wakes.push(false); }
      state = after[state][door];
    }
    if (i === row.length) wakes[state] = true;
  }
  const rest = room.map(() => -1), order = exits.map((_, r) => r);
  for (const state of order) exits[room[state]].forEach((r, door) => {
    const longer = after[state][door], next = state < n ? r : after[rest[state]][door];
    if (longer < 0) after[state][door] = ${back};
    else { rest[longer] = next; ${inside} order.push(longer); }
  });
  const best = room.map(() => Infinity), heap = [[0, start]];
  best[start] = 0;
  while (heap.length) {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      for (let k; (k = 2 * i + 1) < heap.length; i = k) { if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= last[0]) break; heap[i] = heap[k]; }
      heap[i] = last;
    }
    const [time, state] = top;
    if (${goal}) return time;
    if (time > best[${key}]) continue;
    exits[room[state]].forEach((r, door) => {
      const next = after[state][door], t = time + seconds[room[state]][door];
      if (wakes[next] || t >= best[${key === 'state' ? 'next' : 'room[next]'}]) return;
      best[${key === 'state' ? 'next' : 'room[next]'}] = t;
      let i = heap.push(0) - 1;
      for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > t; i = up) heap[i] = heap[up];
      heap[i] = [t, next];
    });
  }
  return -1;
}
`

export default {
  rank: 16029,
  title: 'Shortest way without forbidden turns',
  known: ['forbidden paths', 'shortest path avoiding forbidden sequences'],
  also: ['turn restrictions', 'Dijkstra over an automaton', 'Aho-Corasick and Dijkstra', 'forbidden subpaths'],
  level: 'very hard',
  sections: ['advanced-strings', 'graph-search'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['shortest path', 'trie', 'string matching', 'heap', 'graph'],
  topics: ['dijkstra-bellman', 'tries', 'kmp', 'heaps'],
  about: 'A ghost wakes up when you walk through certain rows of rooms one directly after the other. Find the quickest quiet way.',

  task: [
    'An old theatre has `n` rooms, and its doors open from one side only. Each entry `[from, to, seconds]` of `doors` leads from one room to another one and says how long that takes. At most 5 doors lead on from any room, and there are never two doors from one room to the same other room.',
    'The theatre has a ghost. Each entry of `rows` is a row of two or more rooms that wakes it up: this happens as soon as somebody walks through all these rooms in this order, **one directly after the other**. What the walk did before does not matter.',
    'Return the fewest seconds you need from room `start` to room `goal` without waking the ghost. You may pass through the same room several times. If there is no such walk, return `-1`.',
  ],
  call: {
    name: 'quietWalk',
    takes: {
      n: { type: 'int', label: 'Rooms', min: 1, max: 20000 },
      doors: { type: 'int[][]', label: 'Doors [from, to, seconds]', min: 0, max: 1000000, least: 0, upTo: 100000, most: 11 },
      rows: { type: 'int[][]', label: 'Rows that wake the ghost', min: 0, max: 19999, least: 0, upTo: 50000, most: 4 },
      start: { type: 'int', label: 'Start', min: 0, max: 19999 },
      goal: { type: 'int', label: 'Goal', min: 0, max: 19999 },
    },
    gives: 'long',
    valid({ n, doors, rows, start, goal }) {
      const count = Array(n).fill(0), seen = new Set()
      for (const door of doors) {
        if (door.length !== 3) return 'Each door needs three numbers: from, to, seconds.'
        const [a, b, seconds] = door
        if (a >= n || b >= n) return `There is no room ${Math.max(a, b)}. The last one is ${n - 1}.`
        if (a === b) return `A door from room ${a} to itself is not possible.`
        if (seconds < 1) return 'Each door needs at least 1 second.'
        if (seen.has(a * n + b)) return `There are two doors from ${a} to ${b}. One is the most.`
        seen.add(a * n + b)
        if (++count[a] > 5) return `More than 5 doors lead on from room ${a}.`
      }
      let total = 0
      for (const row of rows) {
        if (row.length < 2) return 'Each row for the ghost needs at least two rooms.'
        for (const r of row) if (r >= n) return `There is no room ${r}. The last one is ${n - 1}.`
        total += row.length
      }
      if (total > 100000) return 'All rows together have at most 100,000 rooms.'
      if (start >= n || goal >= n) return `There is no room ${Math.max(start, goal)}. The last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 6, doors: FIRST, rows: [[1, 2, 3], [2, 4, 2, 4], [0, 1, 4]], start: 0, goal: 5 }, out: 15, why: 'The walk 0, 1, 2, 3, 5 would take 10 seconds, but it contains 1, 2, 3. So go a round: 0, 1, 2, 4, 2, 3, 5. Now room 3 comes after 4, 2 and not after 1, 2. That takes 3 + 2 + 2 + 3 + 4 + 1 = 15.' },
    { in: { n: 5, doors: [[3, 1, 2], [1, 4, 3], [4, 0, 2], [3, 4, 12], [4, 2, 1], [2, 0, 9]], rows: [[3, 1, 4, 2], [1, 4]], start: 3, goal: 0 }, out: 14, why: 'The walk 3, 1, 4, 0 follows the first row for three rooms and then leaves it. But it contains the whole second row, 1, 4. What is left is 3, 4, 0 for 12 + 2.' },
    { in: { n: 4, doors: [[0, 2, 4], [2, 1, 4], [1, 3, 1]], rows: [[0, 2, 1]], start: 0, goal: 3 }, out: -1, why: 'There is only one way to room 3, and it wakes the ghost.' },
  ],
  limits: [
    { is: '1 to 20,000 rooms and up to 100,000 doors', so: 'One search with a heap is fine, also if each room is visited a few times in different ways.', met: ({ n, doors }) => n === 20000 && doors.length > 99900 },
    { is: 'All rows together have up to 100,000 rooms', so: 'A single row may be that long. You cannot compare the end of your walk with every row at each step.', met: ({ rows }) => rows.reduce((sum, row) => sum + row.length, 0) > 99900 },
    { is: 'Each door takes 1 to 1,000,000 seconds', so: 'The quietest walk may pass more than 100,000 doors. Use 64 bits for the sum.', met: ({ doors }) => doors.some((door) => door[2] === 1000000) && doors.some((door) => door[2] === 1) },
  ],
  hints: [
    'Two walks end in the same room. When is it enough to go on with the quicker one? Only if the same walks are still possible for both from here on.',
    'What matters is the longest end of your walk that is the beginning of some row. All beginnings together are at most 100,000, and two rows that begin alike share them.',
    'If a row breaks off, you need not start from nothing: a shorter end of your walk may be the beginning of another row. Work out this shorter end once for every beginning, short ones first.',
  ],
  asks: {
    views: { rooms: { type: 'graph', label: 'rooms and doors, with seconds', directed: true }, rows: { type: 'items', label: 'rows that wake the ghost' } },
    *steps({ n, doors, rows }) {
      const draw = (says, paths = {}, tone = {}, vars = {}) => ({ say: says, vars, rooms: { ...picture(n, doors), paths, tone }, rows: { cells: rows.map((row) => row.join('-')), tone: {} } })
      yield draw('Six rooms. Every door opens in the direction of its arrow. Go from room 0 to room 5.', {}, { now: [0], good: [5] })
      yield draw('This is the quickest way, 10 seconds. But it goes through 1, 2 and 3 one after the other, and that wakes the ghost.', { bad: pairs([0, 1, 2, 3, 5]) }, {}, { seconds: 10 })
      yield draw('So turn off to room 4 first, and then go back to 2.', { now: pairs([0, 1, 2, 4, 2]) }, { now: [2] }, { seconds: 10 })
      yield draw('Now the last rooms were 2, 4, 2. Going to 4 again is forbidden, but going to 3 is allowed.', { good: pairs([0, 1, 2, 4, 2, 3, 5]) }, {}, { seconds: 15 })
    },
  },
  hidden: [
    { name: 'Start is goal', in: { n: 1, doors: [], rows: [], start: 0, goal: 0 }, breaks: 'Returning -1 because there are no doors at all. Nobody has to walk, so it takes 0.' },
    { name: 'The end of a long row', in: { n: 7, doors: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [6, 1, 1], [0, 6, 5]], rows: [[0, 1, 2, 3, 4]], start: 0, goal: 5 }, breaks: 'Remembering only the last two or three rooms, or closing the door from 3 to 4 for everybody. Over room 6 it takes 10.', catches: ['Remembers only the room before', 'Closes the last door of each row'] },
    { name: 'Quicker, but on the wrong foot', in: { n: 5, doors: [[0, 1, 1], [1, 2, 1], [0, 2, 6], [2, 3, 1], [3, 4, 1]], rows: [[1, 2, 3, 4]], start: 0, goal: 4 }, breaks: 'Keeping only the quickest time for each room. Room 2 is reached in 2 seconds over room 1, but only the slower way over the long door gets on.', catches: ['Keeps one best time for each room'] },
    { name: 'A second row begins inside the first', in: { n: 6, doors: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [2, 5, 1], [0, 3, 20]], rows: [[0, 1, 2, 5], [1, 2, 3]], start: 0, goal: 4 }, breaks: 'Starting from nothing when a row breaks off. After 0, 1, 2 the first row is left, but 1, 2 is the beginning of the second one. The answer is 21.', catches: ['Starts from nothing when a row breaks off'] },
    { name: 'No round helps', in: { n: 4, doors: [[0, 1, 1], [1, 2, 1], [2, 1, 1], [2, 3, 1]], rows: [[0, 1, 2, 3], [1, 2, 1, 2, 3]], start: 0, goal: 3 }, breaks: 'Going round between 1 and 2 to shake off the first row, or going round for ever. After each round the second row is complete at room 3.', catches: ['Starts from nothing when a row breaks off', 'Remembers only the room before'] },
    { name: 'Three rows, one inside the other', in: { n: 6, doors: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2], [4, 5, 2], [0, 3, 30]], rows: [[0, 1, 2, 3, 4, 5], [1, 2, 3, 4], [2, 3], [3, 4, 5]], start: 0, goal: 4 }, breaks: 'Looking only at the longest beginning, or only at the next shorter one. In 0, 1, 2, 3 the shortest row is two steps down.', catches: ['Overlooks a row inside another one', 'Counts the goal only with an empty memory'] },
    { name: 'The short row comes first', in: { n: 6, doors: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [3, 5, 1], [0, 2, 30]], rows: [[1, 2, 3], [0, 1, 2, 3, 4]], start: 0, goal: 5 }, breaks: 'Marking a state as loud only if the longest row is complete. The short one is over after room 3. The answer is 32.', catches: ['Overlooks a row inside another one'] },
    { name: 'The goal is inside a row', in: { n: 5, doors: [[0, 1, 3], [1, 2, 3], [2, 3, 3], [0, 4, 9], [4, 2, 9]], rows: [[0, 1, 2, 3]], start: 0, goal: 2 }, breaks: 'Accepting the goal only with an empty memory. Whoever arrives in room 2 over 1 is at the goal, whatever row could go on from there.', catches: ['Counts the goal only with an empty memory'] },
    { name: 'A row that nobody can walk', in: { n: 5, doors: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 4, 4]], rows: [[0, 2, 3], [1, 2, 4], [3, 3]], start: 0, goal: 4 }, breaks: 'Skipping over a door that does not exist. None of these rows can happen, so the ghost sleeps on.' },
    { name: '60 rooms, many short rows', size: 60, make: (r, n) => { const doors = range(0, n).flatMap((a) => r.shuffle(range(Math.max(0, a - 4), Math.min(n, a + 5)).filter((b) => b !== a)).slice(0, 4).map((b) => [a, b, r.int(1, 30)])); const long = walks(r, n, doors, 2 * n, 4, 6); return { n, doors, rows: [...long, ...long.filter((row, i) => i % 3 === 0 && row.length > 4).map((row) => row.slice(1, 4))], start: 0, goal: n - 1 } }, breaks: 'Being right only when few rows are in the way.', catches: ['Closes the last door of each row'] },
    { name: 'Only the slowest arrival gets on', size: 1000, make: (r, size) => { const n = Math.max(6, size), last = n - 3, half = last >> 1; return { n, doors: [...range(0, last).map((i) => [i, i + 1, 1]), [half, half + 2, 7], ...range(1, last + 1).map((i) => [i, n - 2, 1]), [n - 2, n - 1, 1]], rows: [range(0, last + 1), ...range(1, last).map((i) => [i, n - 2, n - 1])], start: 0, goal: n - 1 } }, want: ({ n }) => n + 4, breaks: 'Keeping the two or five quickest times for each room, or leaving out the long rows. Hundreds of quicker walks reach the last room but one and are stuck.', catches: ['Keeps one best time for each room', 'Closes the last door of each row'] },
    { name: 'Largest size, by chance', size: 20000, make: 'random', breaks: 'Remembering the last 19 rooms of every walk. There are far more such memories than rooms.', catches: ['last-rooms'] },
    { name: 'Largest size, five rooms side by side', size: 20000, make: 'worst', breaks: 'The same, where every step multiplies the number of memories by five.', catches: ['last-rooms'] },
    { name: 'Largest size, half of the doors closed', size: 20000, make: (r, n) => { const x = layers(n, () => r.int(1, 1000)); return { n, doors: x, rows: r.shuffle(x).slice(0, Math.floor(2.5 * n)).map(([a, b]) => [a, b]), start: 0, goal: n - 1 } }, breaks: 'Comparing each step with all 50,000 rows. Every row has two rooms here and closes one door for good.', catches: ['last-rooms'] },
    { name: 'Largest size, one single row', size: 20000, make: (r, n) => ({ n, doors: [[1, 0, 1], [0, 1, 1], ...range(1, n - 1).map((a) => [a, a + 1, 1000000])], rows: [range(0, 5 * n).map((i) => i % 2)], start: 0, goal: n - 1 }), want: ({ n }) => 1 + (n - 2) * 1000000, breaks: 'Shortening the memory step by step whenever the row breaks off. Between the rooms 0 and 1 it can be 100,000 rooms long. The sum also needs more than 32 bits.', catches: ['last-rooms'] },
  ],
  random(r, n) {
    if (n) {
      const doors = range(0, n).flatMap((a) => { const to = new Set(a + 1 < n ? [a + 1] : []); while (to.size < Math.min(5, n - 1)) { const b = r.int(Math.max(0, a - 200), Math.min(n - 1, a + 200)); if (b !== a) to.add(b) } return [...to].map((b) => [a, b, r.int(1, 1000000)]) })
      return { n, doors, rows: walks(r, n, doors, Math.floor(n / 4), 10, 20), start: 0, goal: n - 1 }
    }
    const rooms = r.int(1, 6), all = r.shuffle(range(0, rooms * rooms).map((k) => [Math.floor(k / rooms), k % rooms]).filter(([a, b]) => a !== b)), count = Array(rooms).fill(0)
    // Most of the time there is a cheap way 0, 1, 2 … so that the rows are in the way
    const way = r.chance(0.8) ? range(1, rooms).map((b) => [b - 1, b]) : [], more = all.filter(([a, b]) => !way.length || b !== a + 1)
    const doors = r.shuffle([...way, ...more.slice(0, r.int(0, 11 - way.length))]).filter(([a]) => ++count[a] <= 5).map(([a, b]) => [a, b, b === a + 1 ? r.int(1, 3) : r.int(1, 9)])
    const rows = doors.length ? walks(r, rooms, doors, r.int(0, 3), 2, 5) : []
    if (rows.length && rows[0].length > 3) rows.push(rows[0].slice(1, 3 + r.int(0, 1)))
    return { n: rooms, doors, rows, start: way.length ? 0 : r.int(0, rooms - 1), goal: way.length ? rooms - 1 : r.int(0, rooms - 1) }
  },
  worst(n) {
    const doors = layers(n, (a, b) => 1 + (mixed(a * 7 + b) % 9)), high = Math.max(1, Math.floor(n / 5) - 20)
    const rows = range(0, Math.floor(n / 4)).map((i) => { const first = mixed(i) % high; return range(0, Math.min(20, Math.floor(n / 5))).map((k) => (first + k) * 5 + (mixed(i * 31 + k) % 5)) }).filter((row) => row.length > 1)
    return { n, doors, rows, start: 0, goal: n - 1 }
  },

  approaches: [
    {
      id: 'last-rooms',
      name: 'Remember the last rooms of the walk',
      time: 'O(n · 5ᴷ · K)', space: 'O(n · 5ᴷ · K)', growth: false,
      cost: 'K is the length of the longest row, less one. If five doors lead on from every room, there can be 5ᴷ ways to arrive in one and the same room. With rows of 4 rooms that is 125 memories for each room. Each step is also compared with every row.',
      idea: [
        'Whether the next step wakes the ghost depends on the rooms just behind you. If the longest row has `K + 1` rooms, it is enough to remember the last `K` of them, the one you stand in included.',
        'So search with a heap, but keep a best time for each **memory** in place of one for each room. At every door, write the next room behind the memory and look whether one of the rows ends here. If not, drop the oldest room when the memory is too long, and go on.',
      ],
      right: 'Two walks with the same last K rooms can go on in exactly the same ways, because no row is longer than K rooms and the next one. So the quicker one of them is enough. All times are positive, so the first memory that comes out of the heap in the goal has the shortest time.',
      use: 'For rows of two or three rooms, like the forbidden turns in a navigation system.',
      views: { rooms: { type: 'graph', label: 'rooms, green: the memory', directed: true }, heap: { type: 'items', label: 'waiting memories, seconds' } },
      *steps({ n, doors, rows, start, goal }) {
        const keep = Math.max(1, ...rows.map((row) => row.length - 1)), best = { [start]: 0 }, heap = [[0, [start]]]
        const draw = (at, says, vars, paths = {}, tone = {}) => ({ at, say: says, vars, rooms: { ...picture(n, doors), paths, tone }, heap: { cells: heap.map(([t, memory]) => `${memory.join('-')}: ${t}`), tone: {} } })
        yield draw('keep', rows.length ? `The longest row has ${keep + 1} rooms. So remember the last ${keep} ${keep === 1 ? 'room' : 'rooms'} of a walk.` : 'There are no rows, so the last room is enough.', { keep })
        while (heap.length) {
          heap.sort((x, y) => x[0] - y[0])
          const [time, memory] = heap.shift(), here = memory.at(-1)
          if (here === goal) {
            yield draw('goal', `The memory ${memory.join('-')} comes out with ${time}, and room ${goal} is the goal.`, { keep, time }, { good: pairs(memory) }, { good: memory })
            return time
          }
          if (time > best[memory]) continue
          const on = [], loud = []
          for (const [a, b, s] of doors) {
            if (a !== here) continue
            const walk = [...memory, b], row = rows.find((x) => x.length <= walk.length && String(walk.slice(-x.length)) === String(x))
            if (row) { loud.push([b, row]); continue }
            const next = walk.slice(-keep)
            if (time + s < (best[next] ?? Infinity)) { best[next] = time + s; heap.push([time + s, next]); on.push([b, next, time + s]) }
          }
          const says = [...on.map(([b, next, t]) => `room ${b} makes ${next.join('-')} with ${t}`), ...loud.map(([b, row]) => `room ${b} would wake the ghost with ${row.join('-')}`)]
          yield draw(['take', ...(on.length ? ['on'] : []), ...(loud.length ? ['loud'] : [])], `${memory.join('-')} comes out with ${time}. ${says.length ? `${cap(and(says))}.` : 'No door gives anything new.'}`, { keep, time }, { good: pairs(memory), now: on.map(([b]) => [here, b]), bad: loud.map(([b]) => [here, b]) }, { good: memory.filter((r) => r !== here), now: [here] })
        }
        yield draw('never', `Nothing is waiting any more, and room ${goal} was never reached. The answer is -1.`, { keep })
        return -1
      },
      code: {
        python: `
import heapq


def quiet_walk(n, doors, rows, start, goal):
    exits = [[] for _ in range(n)]
    for a, b, seconds in doors:
        exits[a].append((b, seconds))
    keep = max([1] + [len(row) - 1 for row in rows]) #@ keep
    rows = [tuple(row) for row in rows]
    best = {(start,): 0}
    heap = [(0, (start,))]
    while heap:
        time, memory = heapq.heappop(heap)           #@ take
        if memory[-1] == goal:
            return time                              #@ goal
        if time > best[memory]:
            continue
        for b, seconds in exits[memory[-1]]:
            walk = memory + (b,)
            if any(walk[-len(row):] == row for row in rows):
                continue                             #@ loud
            walk = walk[-keep:]
            if time + seconds < best.get(walk, float("inf")):
                best[walk] = time + seconds          #@ on
                heapq.heappush(heap, (best[walk], walk))       #@ on
    return -1                                        #@ never
`,
        js: `
// A small heap of pairs, the smallest first number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function quietWalk(n, doors, rows, start, goal) {
  const exits = Array.from({ length: n }, () => []);
  for (const [a, b, seconds] of doors) exits[a].push([b, seconds]);
  let keep = 1;
  for (const row of rows) keep = Math.max(keep, row.length - 1);       //@ keep
  const endsHere = (walk, row) => {
    const from = walk.length - row.length;
    return from >= 0 && row.every((room, i) => room === walk[from + i]);
  };
  const best = new Map([[String([start]), 0]]), heap = [[0, [start]]];
  while (heap.length) {
    const [time, memory] = takeLeast(heap);          //@ take
    const here = memory[memory.length - 1];
    if (here === goal) return time;                  //@ goal
    if (time > best.get(String(memory))) continue;
    for (const [b, seconds] of exits[here]) {
      const walk = [...memory, b];
      if (rows.some((row) => endsHere(walk, row))) continue;   //@ loud
      const next = walk.slice(-keep), key = String(next);
      if (time + seconds >= (best.get(key) ?? Infinity)) continue;
      best.set(key, time + seconds);                 //@ on
      add(heap, [time + seconds, next]);             //@ on
    }
  }
  return -1;                                         //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static class Entry {
    final long time;
    final List<Integer> memory;

    Entry(long time, List<Integer> memory) {
      this.time = time;
      this.memory = memory;
    }
  }

  static boolean endsHere(List<Integer> walk, int[] row) {
    int from = walk.size() - row.length;
    if (from < 0) return false;
    for (int i = 0; i < row.length; i++) if (walk.get(from + i) != row[i]) return false;
    return true;
  }

  static long quietWalk(int n, int[][] doors, int[][] rows, int start, int goal) {
    List<List<int[]>> exits = new ArrayList<>();
    for (int r = 0; r < n; r++) exits.add(new ArrayList<>());
    for (int[] door : doors) exits.get(door[0]).add(door);
    int keep = 1;
    for (int[] row : rows) keep = Math.max(keep, row.length - 1);      //@ keep
    Map<List<Integer>, Long> best = new HashMap<>();
    PriorityQueue<Entry> heap = new PriorityQueue<>((x, y) -> Long.compare(x.time, y.time));
    best.put(List.of(start), 0L);
    heap.add(new Entry(0, List.of(start)));
    while (!heap.isEmpty()) {
      Entry top = heap.poll();                       //@ take
      int here = top.memory.get(top.memory.size() - 1);
      if (here == goal) return top.time;             //@ goal
      if (top.time > best.get(top.memory)) continue;
      for (int[] door : exits.get(here)) {
        List<Integer> walk = new ArrayList<>(top.memory);
        walk.add(door[1]);
        boolean loud = false;
        for (int[] row : rows) loud = loud || endsHere(walk, row);
        if (loud) continue;                          //@ loud
        if (walk.size() > keep) walk.remove(0);
        long time = top.time + door[2];
        if (time >= best.getOrDefault(walk, Long.MAX_VALUE)) continue;
        best.put(walk, time);                        //@ on
        heap.add(new Entry(time, walk));             //@ on
      }
    }
    return -1;                                       //@ never
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <map>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long quietWalk(int n, const vector<vector<int>>& doors,
                    const vector<vector<int>>& rows, int start, int goal) {
  vector<vector<pair<int, int>>> exits(n);
  for (const auto& door : doors) exits[door[0]].push_back({door[1], door[2]});
  size_t keep = 1;
  for (const auto& row : rows) keep = max(keep, row.size() - 1);       //@ keep
  auto wakes = [&](const vector<int>& walk) {
    for (const auto& row : rows) {
      if (row.size() > walk.size()) continue;
      if (equal(row.begin(), row.end(), walk.end() - row.size())) return true;
    }
    return false;
  };
  using Entry = pair<long long, vector<int>>;
  map<vector<int>, long long> best;
  priority_queue<Entry, vector<Entry>, greater<>> heap;
  best[{start}] = 0;
  heap.push({0, {start}});
  while (!heap.empty()) {
    auto [time, memory] = heap.top();                //@ take
    heap.pop();
    if (memory.back() == goal) return time;          //@ goal
    if (time > best[memory]) continue;
    for (auto [b, seconds] : exits[memory.back()]) {
      vector<int> walk = memory;
      walk.push_back(b);
      if (wakes(walk)) continue;                     //@ loud
      if (walk.size() > keep) walk.erase(walk.begin());
      auto known = best.find(walk);
      if (known != best.end() && known->second <= time + seconds) continue;
      best[walk] = time + seconds;                   //@ on
      heap.push({time + seconds, walk});             //@ on
    }
  }
  return -1;                                         //@ never
}
`,
      },
    },
    {
      id: 'beginnings',
      name: 'Remember only how much of a row is done',
      time: 'O((n + s) · d · log (n + s))', space: 'O((n + s) · d)', growth: false,
      cost: 's is the number of rooms in all rows together, d the most doors that lead on from a room. There are at most 20,000 rooms and 100,000 beginnings of rows, and each has at most 5 doors. So the heap gets no more than 600,000 entries.',
      idea: [
        'From all you have walked, only one thing matters: the longest end of it that is the beginning of a row. Put all beginnings into a tree of states, where rows that begin alike share their first part. Each room by itself is a state too, for the case that no row has begun.',
        'In a state, each door leads to the longer beginning, if there is one. If not, the row breaks off. Then look what the next shorter beginning at the end of your walk, its **rest**, does at this door. Fill in this table from short to long, and the rest of every state has its doors already. A state also wakes the ghost if its rest does.',
        'Now it is an ordinary search with a heap over the states. Loud states are never entered, and any state in the goal room will do.',
      ],
      right: [
        'A row is complete exactly when it is the end of the walk so far. Then it is also an end of the longest beginning there, or equal to it. So following the rests from the state finds it, and this is what the loud mark was handed on for.',
        'Two walks in the same state can go on in the same ways, because the next state depends only on the state and the door. So the quicker one is enough, and the first state in the goal room that comes out of the heap gives the answer.',
      ],
      use: 'Whenever something must not contain certain patterns: words without forbidden parts, routes without forbidden turns, moves in a game. Put the patterns into a tree with links back, and search or count over its states.',
      views: { rooms: { type: 'graph', label: 'rooms and doors, with seconds', directed: true }, states: { type: 'graph', label: 'beginnings of rows, red: loud', directed: true }, rest: { type: 'grid', label: 'what remains if a beginning breaks off' } },
      *steps({ n, doors, rows, start, goal }) {
        const exits = range(0, n).map(() => []), kids = [], walk = range(0, n).map((r) => [r]), loud = Array(n).fill(false), rest = Array(n).fill(-1)
        for (const [a, b, s] of doors) exits[a].push([b, s])
        const name = (s) => walk[s].join('-'), room = (s) => walk[s].at(-1)
        for (const row of rows) {
          let state = row[0], whole = true
          for (const r of row.slice(1)) {
            if (!exits[room(state)].some(([b]) => b === r)) { whole = false; break }
            kids[state] ??= new Map()
            if (!kids[state].has(r)) { kids[state].set(r, walk.length); walk.push([...walk[state], r]); loud.push(false); rest.push(-1) }
            state = kids[state].get(r)
          }
          if (whole) loud[state] = true
        }
        // Where each state of the tree stands in the picture: its depth, and a line for each end of a row
        const shown = [...range(0, n).filter((s) => kids[s]), ...range(n, walk.length)], line = []
        let free = 0
        const settle = (s) => { const list = [...(kids[s]?.values() ?? [])]; list.forEach(settle); line[s] = list.length ? line[list[0]] : free++ }
        shown.filter((s) => s < n).forEach(settle)
        const at = (s) => shown.indexOf(s), links = shown.flatMap((s) => [...(kids[s]?.values() ?? [])].map((k) => [at(s), at(k)]))
        const reds = () => shown.filter((s) => loud[s]).map(at), long = shown.filter((s) => s >= n)
        const draw = (marks, says, { now = [], lit = [], tone = {}, paths = {}, vars = {}, cells = [] } = {}) => ({
          at: marks, say: says, vars, rooms: { ...picture(n, doors), tone, paths },
          states: { nodes: shown.map(room), edges: links, pos: shown.map((s) => [(walk[s].length - 1) * 1.2, line[s]]), tone: { now: now.map(at).filter((i) => i >= 0), good: lit.map(at).filter((i) => i >= 0), bad: reds() } },
          rest: { rows: long.map((s) => [rest[s] < 0 ? '' : name(rest[s])]), left: long.map(name), top: ['rest'], tone: { now: cells.map((s) => [long.indexOf(s), 0]) } },
        })
        yield draw(long.length ? ['grow'] : [], long.length ? `The rows have ${long.length} beginnings of two or more rooms. Who stands at a red one has walked a whole row.` : 'No row can be walked at all, so the rooms themselves are the only states.')
        // Links, level by level
        for (let depth = 2; long.some((s) => walk[s].length === depth); depth++) {
          const level = long.filter((s) => walk[s].length === depth), turned = []
          for (const s of level) {
            const all = new Map(walk.map((w, i) => [String(w), i]))
            for (let cut = 1; cut < depth; cut++) { const i = all.get(String(walk[s].slice(cut))); if (i !== undefined) { rest[s] = i; break } }
            if (loud[rest[s]] && !loud[s]) { loud[s] = true; turned.push(s) }
          }
          yield draw('link', `When a row breaks off: ${and(level.slice(0, 4).map((s) => `${name(s)} leaves ${name(rest[s])}`))}${level.length > 4 ? ', and so on' : ''}.${turned.length ? ` ${and(turned.map(name))} ends with a whole row, so it is loud as well.` : ''}`, { now: level, cells: level })
        }
        const next = (s, r) => kids[s]?.get(r) ?? (s < n ? r : next(rest[s], r)), best = [], from = [], heap = [[0, start]]
        best[start] = 0
        const trail = (s) => { const list = []; for (; s !== undefined; s = from[s]) list.unshift(room(s)); return list }
        while (heap.length) {
          heap.sort((x, y) => x[0] - y[0])
          const [time, s] = heap.shift(), here = room(s)
          if (here === goal) {
            yield draw('goal', `Room ${goal} comes out of the heap after ${time}. That is the answer.`, { lit: [s], vars: { time }, paths: { good: pairs(trail(s)) }, tone: { good: [goal] } })
            return time
          }
          if (time > best[s]) continue
          const says = [], on = [], red = []
          for (const [b, sec] of exits[here]) {
            const to = next(s, b)
            if (loud[to]) { says.push(`the door to ${b} would wake the ghost`); red.push(b); continue }
            if (time + sec < (best[to] ?? Infinity)) { best[to] = time + sec; from[to] = s; heap.push([time + sec, to]); on.push([b, to]); says.push(`the door to ${b} leads to ${to < n ? `${b} alone` : name(to)}, at ${time + sec}`) }
          }
          yield draw(['take', ...(on.length ? ['on'] : [])], `${s < n ? `Room ${here}, no row begun` : `Room ${here} at the end of ${name(s)}`}, after ${time}. ${says.length ? `${cap(and(says))}.` : 'No door gives anything new.'}`, { now: [s], lit: on.map(([, to]) => to), vars: { time }, tone: { now: [here] }, paths: { now: on.map(([b]) => [here, b]), bad: red.map((b) => [here, b]) } })
        }
        yield draw('never', `The heap is empty, and room ${goal} was never reached. The answer is -1.`)
        return -1
      },
      code: {
        python: `
import heapq


def quiet_walk(n, doors, rows, start, goal):
    exits, times = [[] for _ in range(n)], [[] for _ in range(n)]
    for a, b, seconds in doors:
        exits[a].append(b)
        times[a].append(seconds)
    # The states 0 to n - 1 are the rooms. Each other one is the beginning of a row
    room = list(range(n))
    after = [[-1] * len(e) for e in exits]           # the state behind each door
    loud = [False] * n
    for row in rows:
        state = row[0]
        for r in row[1:]:
            if r not in exits[room[state]]:
                break                                # nobody can walk this row
            door = exits[room[state]].index(r)
            if after[state][door] < 0:
                after[state][door] = len(room)       #@ grow
                room.append(r)
                after.append([-1] * len(exits[r]))
                loud.append(False)
            state = after[state][door]
        else:
            loud[state] = True

    # From short to long: what remains when a beginning breaks off
    rest = [-1] * len(room)
    order = list(range(n))
    for state in order:
        for door, r in enumerate(exits[room[state]]):
            shorter = r if state < n else after[rest[state]][door]
            longer = after[state][door]
            if longer < 0:
                after[state][door] = shorter
            else:
                rest[longer] = shorter               #@ link
                loud[longer] = loud[longer] or loud[shorter]   #@ link
                order.append(longer)

    best = [float("inf")] * len(room)
    best[start] = 0
    heap = [(0, start)]
    while heap:
        time, state = heapq.heappop(heap)            #@ take
        if room[state] == goal:
            return time                              #@ goal
        if time > best[state]:
            continue
        for to, seconds in zip(after[state], times[room[state]]):
            if not loud[to] and time + seconds < best[to]:
                best[to] = time + seconds            #@ on
                heapq.heappush(heap, (time + seconds, to))     #@ on
    return -1                                        #@ never
`,
        js: `
// A small heap of pairs, the smallest first number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLeast(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function quietWalk(n, doors, rows, start, goal) {
  const exits = Array.from({ length: n }, () => []), times = exits.map(() => []);
  for (const [a, b, seconds] of doors) exits[a].push(b), times[a].push(seconds);
  // The states 0 to n - 1 are the rooms. Each other one is the beginning of a row
  const room = exits.map((_, r) => r), loud = room.map(() => false);
  const after = exits.map((list) => list.map(() => -1));       // the state behind each door
  for (const row of rows) {
    let state = row[0], i = 1;
    for (; i < row.length; i++) {
      const door = exits[room[state]].indexOf(row[i]);
      if (door < 0) break;                           // nobody can walk this row
      if (after[state][door] < 0) {
        after[state][door] = room.length;            //@ grow
        room.push(row[i]);
        after.push(exits[row[i]].map(() => -1));
        loud.push(false);
      }
      state = after[state][door];
    }
    if (i === row.length) loud[state] = true;
  }

  // From short to long: what remains when a beginning breaks off
  const rest = room.map(() => -1), order = exits.map((_, r) => r);
  for (const state of order) {
    exits[room[state]].forEach((r, door) => {
      const shorter = state < n ? r : after[rest[state]][door], longer = after[state][door];
      if (longer < 0) { after[state][door] = shorter; return; }
      rest[longer] = shorter;                        //@ link
      loud[longer] = loud[longer] || loud[shorter];  //@ link
      order.push(longer);
    });
  }

  const best = room.map(() => Infinity), heap = [[0, start]];
  best[start] = 0;
  while (heap.length) {
    const [time, state] = takeLeast(heap);           //@ take
    if (room[state] === goal) return time;           //@ goal
    if (time > best[state]) continue;
    after[state].forEach((to, door) => {
      const arrival = time + times[room[state]][door];
      if (loud[to] || arrival >= best[to]) return;
      best[to] = arrival;                            //@ on
      add(heap, [arrival, to]);                      //@ on
    });
  }
  return -1;                                         //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static long quietWalk(int n, int[][] doors, int[][] rows, int start, int goal) {
    List<List<int[]>> exits = new ArrayList<>();
    for (int r = 0; r < n; r++) exits.add(new ArrayList<>());
    for (int[] door : doors) exits.get(door[0]).add(door);
    int most = n, states = n;
    for (int[] row : rows) most += row.length;
    // The states 0 to n - 1 are the rooms. Each other one is the beginning of a row
    int[] room = new int[most], rest = new int[most], order = new int[most];
    int[][] after = new int[most][];                 // the state behind each door
    boolean[] loud = new boolean[most];
    for (int r = 0; r < n; r++) {
      room[r] = order[r] = r;
      after[r] = nothing(exits.get(r).size());
    }
    for (int[] row : rows) {
      int state = row[0], i = 1;
      for (; i < row.length; i++) {
        List<int[]> here = exits.get(room[state]);
        int door = 0;
        while (door < here.size() && here.get(door)[1] != row[i]) door++;
        if (door == here.size()) break;              // nobody can walk this row
        if (after[state][door] < 0) {
          after[state][door] = states;               //@ grow
          room[states] = row[i];
          after[states++] = nothing(exits.get(row[i]).size());
        }
        state = after[state][door];
      }
      if (i == row.length) loud[state] = true;
    }

    // From short to long: what remains when a beginning breaks off
    for (int at = 0, filled = n; at < states; at++) {
      int state = order[at];
      for (int door = 0; door < after[state].length; door++) {
        int shorter = exits.get(room[state]).get(door)[1], longer = after[state][door];
        if (state >= n) shorter = after[rest[state]][door];
        if (longer < 0) {
          after[state][door] = shorter;
          continue;
        }
        rest[longer] = shorter;                      //@ link
        loud[longer] |= loud[shorter];               //@ link
        order[filled++] = longer;
      }
    }

    long[] best = new long[states];
    Arrays.fill(best, Long.MAX_VALUE);
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    best[start] = 0;
    heap.add(new long[] {0, start});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();                      //@ take
      int state = (int) top[1];
      if (room[state] == goal) return top[0];        //@ goal
      if (top[0] > best[state]) continue;
      for (int door = 0; door < after[state].length; door++) {
        int to = after[state][door];
        long arrival = top[0] + exits.get(room[state]).get(door)[2];
        if (loud[to] || arrival >= best[to]) continue;
        best[to] = arrival;                          //@ on
        heap.add(new long[] {arrival, to});          //@ on
      }
    }
    return -1;                                       //@ never
  }

  static int[] nothing(int size) {
    int[] list = new int[size];
    Arrays.fill(list, -1);
    return list;
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <numeric>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long quietWalk(int n, const vector<vector<int>>& doors,
                    const vector<vector<int>>& rows, int start, int goal) {
  vector<vector<pair<int, int>>> exits(n);
  for (const auto& door : doors) exits[door[0]].push_back({door[1], door[2]});
  // The states 0 to n - 1 are the rooms. Each other one is the beginning of a row
  vector<int> room(n);
  iota(room.begin(), room.end(), 0);
  vector<int> order = room;
  vector<vector<int>> after;                         // the state behind each door
  for (const auto& list : exits) after.push_back(vector<int>(list.size(), -1));
  vector<char> loud(n, false);
  for (const auto& row : rows) {
    size_t i = 1;
    int state = row[0];
    for (; i < row.size(); i++) {
      const auto& here = exits[room[state]];
      size_t door = 0;
      while (door < here.size() && here[door].first != row[i]) door++;
      if (door == here.size()) break;                // nobody can walk this row
      if (after[state][door] < 0) {
        after[state][door] = room.size();            //@ grow
        room.push_back(row[i]);
        after.push_back(vector<int>(exits[row[i]].size(), -1));
        loud.push_back(false);
      }
      state = after[state][door];
    }
    if (i == row.size()) loud[state] = true;
  }

  // From short to long: what remains when a beginning breaks off
  vector<int> rest(room.size(), -1);
  for (size_t at = 0; at < order.size(); at++) {
    int state = order[at];
    for (size_t door = 0; door < after[state].size(); door++) {
      int shorter = state < n ? exits[state][door].first : after[rest[state]][door];
      int longer = after[state][door];
      if (longer < 0) {
        after[state][door] = shorter;
        continue;
      }
      rest[longer] = shorter;                        //@ link
      loud[longer] |= loud[shorter];                 //@ link
      order.push_back(longer);
    }
  }

  vector<long long> best(room.size(), LLONG_MAX);
  priority_queue<pair<long long, int>, vector<pair<long long, int>>, greater<>> heap;
  best[start] = 0;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [time, state] = heap.top();                 //@ take
    heap.pop();
    if (room[state] == goal) return time;            //@ goal
    if (time > best[state]) continue;
    for (size_t door = 0; door < after[state].size(); door++) {
      int to = after[state][door];
      long long arrival = time + exits[room[state]][door].second;
      if (loud[to] || arrival >= best[to]) continue;
      best[to] = arrival;                            //@ on
      heap.push({arrival, to});                      //@ on
    }
  }
  return -1;                                         //@ never
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Keeps one best time for each room', js: changed({ key: 'room[state]' }) },
    { name: 'Remembers only the room before', js: changed({ rows: 'rows.filter((x) => x.length <= 3)' }) },
    { name: 'Closes the last door of each row', js: changed({ rows: 'rows.map((x) => x.slice(-2))' }) },
    { name: 'Starts from nothing when a row breaks off', js: changed({ back: 'r' }) },
    { name: 'Overlooks a row inside another one', js: changed({ inside: '' }) },
    { name: 'Counts the goal only with an empty memory', js: changed({ goal: 'state === goal' }) },
  ],
  mistakes: [
    { title: 'One best time for each room', text: 'The quicker walk into a room is not always the better one. If it has most of a row behind it, the next door may be closed for it, while the slower walk may go on.', wrong: 'Keeps one best time for each room', shows: { n: 4, doors: [[0, 1, 2], [1, 2, 2], [0, 2, 7], [2, 3, 5]], rows: [[0, 1, 2, 3]], start: 0, goal: 3 } },
    { title: 'Closing a door for everybody', text: 'A row of three rooms does not close the door between the last two. It closes it only for somebody who comes from the first one.', wrong: 'Closes the last door of each row', shows: { n: 5, doors: [[0, 1, 3], [0, 4, 3], [4, 1, 3], [1, 2, 3]], rows: [[0, 1, 2]], start: 0, goal: 2 } },
    { title: 'Forgetting everything when a row breaks off', text: 'The rooms behind you may be the beginning of another row, or of the same one a little later. Going back to the single room loses this.', wrong: 'Starts from nothing when a row breaks off', shows: { n: 5, doors: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1]], rows: [[0, 1, 2, 4], [1, 2, 3]], start: 0, goal: 3 } },
    { title: 'Overlooking a short row inside a long one', text: 'While you follow a long row, a shorter one can be completed at the same time. So every state must also know whether one of its ends is a whole row.', wrong: 'Overlooks a row inside another one', shows: { n: 5, doors: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2]], rows: [[0, 1, 2, 3], [1, 2]], start: 0, goal: 2 } },
    { title: 'Waiting for the goal with an empty memory', text: 'It does not matter which rows could still go on from the goal. The walk ends there, so every state in the goal room counts.', wrong: 'Counts the goal only with an empty memory', shows: { n: 3, doors: [[0, 1, 6], [1, 2, 6]], rows: [[0, 1, 2]], start: 0, goal: 1 } },
  ],
  questions: [
    { q: 'Why is a table for every state and door needed? Could I follow the rests only when a row breaks off?', a: 'The answers stay right, but it can take very long. In a row like 0, 1, 0, 1, 0, 1 … each state has about half as many rests behind it as it has rooms. In a text the total is small, because there is one walk. Here the search comes to every state anew.' },
    { q: 'What if a room has thousands of doors?', a: 'Then the table gets too large, because every state in this room has an entry for each of them. Most entries just lead to the next room by itself, and only the quickest arrival in this room needs those. So keep the few others for each state, and try the plain doors only once for each room.' },
    { q: 'Can the best walk pass through a room twice?', a: 'Yes, as in the first example. A round can change what is behind you and so open a door. But no state comes twice on a best walk, so it has an end.' },
    { q: 'How do I return the rooms of the walk?', a: 'Note for each state from which state it was reached when its time got better. At the goal go back along these notes and write down the room of each state, then turn the list round.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'many-words-hidden-in-one-text', 'cheapest-hike-with-a-small-bottle', 'ticket-for-k-free-roads', 'the-k-shortest-walks'],
}
