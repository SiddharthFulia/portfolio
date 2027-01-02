const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const NAMES = 'ABCDEFGH'
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const mins = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
const tours = (n) => (n === 1 ? '1 tour' : `${n} tours`)
const nameOf = (tour) => tour.map((i) => NAMES[i]).join('') || 'none'
// All tours of a length through the open rooms, each as a list of places
const toursOf = (rooms, open, length) => upTo(2 ** open.length).map((m) => open.filter((_, k) => m >> k & 1)).filter((t) => t.reduce((s, i) => s + rooms[i], 0) === length)
const listed = (all) => (all.length > 8 ? [...all.slice(0, 7).map(nameOf), `${all.length - 7} more`] : all.map(nameOf))
// The rooms with their names, and below them the answers that are known
const plan = (rooms, left, tone) => ({ rows: [rooms, left], top: rooms.map((_, i) => NAMES[i]), left: ['minutes', 'tours left'], tone })

export default {
  rank: 515,
  title: 'Ways to a sum with one number left out',
  also: ['how many selections have this sum', 'count subsets with a given sum', 'knapsack with one item removed', 'undo a step of the knapsack table'],
  level: 'medium',
  tags: ['dynamic programming', 'counting', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Count the selections of numbers that add up to exactly S. How many of them are left if one number is taken away, for each number?',

  task: [
    'A small museum offers tours that last exactly `time` minutes. A tour goes through some of the rooms, in the order in which they lie. `rooms[i]` says how many minutes room `i` takes. Two rooms of the same length are still two different rooms.',
    'Every day another room is closed for cleaning. Return a list with one number for each room: how many different tours can be offered on the day on which this room is closed.',
  ],
  call: {
    name: 'toursLeft',
    takes: {
      rooms: { type: 'int[]', label: 'Minutes for each room', min: 1, max: 100, least: 1, upTo: 50, most: 6 },
      time: { type: 'int', label: 'Length of a tour', min: 1, max: 2500, most: 9 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { rooms: [2, 3, 5, 2], time: 7 }, out: [1, 2, 1, 1], why: 'Call the rooms A, B, C and D. The tours of 7 minutes are AC, CD and ABD. Without A only CD is left, without B there are AC and CD, without C only ABD, and without D only AC.' },
    { in: { rooms: [4, 4, 4], time: 4 }, out: [2, 2, 2], why: 'Each room is a tour of its own. If one is closed, the other two are left.' },
    { in: { rooms: [6, 1], time: 7 }, out: [0, 0], why: 'The only tour needs both rooms, so neither may be closed.' },
  ],
  limits: [
    { is: '1 to 50 rooms', so: 'With 50 rooms there are 2⁵⁰ selections, more than a million billion. The answers can get so large that they need 64 bits.' },
    { is: '1 to 100 minutes for each room' },
    { is: 'A tour of 1 to 2,500 minutes', so: 'One row with an entry for each length has at most 2,501 numbers. Building it once for all 50 rooms takes about 125,000 additions.' },
  ],
  hints: [
    'First count the tours with all rooms open. How many tours of `s` minutes are there, if you know the numbers for one room less?',
    'Keep one row: for each length from 0 to `time` the number of tours. Does the finished row depend on the order in which you put the rooms in?',
    'Any room could have been the last one that was put in. What did this last step do to the entry for `s` minutes, and in which direction do you have to go to take it back?',
  ],
  asks: {
    views: { rooms: { type: 'grid', label: 'the rooms of the museum' } },
    *steps({ rooms }) {
      const none = rooms.map(() => ''), draw = (say, places, tone = 'good', left = none, gone = []) => ({ say, rooms: plan(rooms, left, { gone: gone.map((i) => [0, i]), [tone]: places.map((i) => [0, i]) }) })
      yield draw('Four rooms that take 2, 3, 5 and 2 minutes. A tour has to last exactly 7 minutes.', [])
      yield draw('A and C make 2 + 5 = 7 minutes. That is one tour.', [0, 2])
      yield draw('B and C together take 8 minutes. That is no tour, not even a shortened one.', [1, 2], 'bad')
      yield draw('C and D make 7 as well. D is as long as A, but it is another room, so this is a second tour.', [2, 3])
      yield draw('The third one goes through A, B and D: 2 + 3 + 2 = 7. More tours do not exist.', [0, 1, 3])
      yield draw('Now A is closed. Of the three tours only C and D is left, so the first answer is 1.', [2, 3], 'good', [1, '', '', ''], [0])
      yield draw('The same question for each room: with B closed 2 tours are left, with C or D closed 1. Return [1, 2, 1, 1].', [], 'good', [1, 2, 1, 1])
    },
  },
  hidden: [
    { name: 'Only one room', in: { rooms: [3], time: 3 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The shortest tour', in: { rooms: [1, 1, 2], time: 1 }, breaks: 'Code that closes all rooms of the same length at once.', catches: ['Closes all rooms of the same length at once'] },
    { name: 'All rooms together are too short', in: { rooms: [2, 1, 3], time: 9 }, breaks: 'Code that takes away the entry of the full row, where the room is still in.', catches: ['Takes away the entry of the full row, where the room is still in', 'Walks from left to right, so a tour can visit a room twice'] },
    { name: 'A room that fits into no tour', in: { rooms: [2, 9, 4, 3], time: 6 }, breaks: 'Code that walks from left to right, so a tour can visit a room twice.', catches: ['Takes away the entry of the full row, where the room is still in', 'Walks from left to right, so a tour can visit a room twice'] },
    { name: 'The same length six times', in: { rooms: [1, 1, 1, 1, 1, 1], time: 3 }, breaks: 'Code that closes all rooms of the same length at once.', catches: ['Takes away the entry of the full row, where the room is still in', 'Closes all rooms of the same length at once', 'Walks from left to right, so a tour can visit a room twice'] },
    { name: 'A room twice as long as another', in: { rooms: [2, 4, 1, 3], time: 6 }, breaks: 'Code that takes away the entry of the full row, where the room is still in.', catches: ['Takes away the entry of the full row, where the room is still in', 'Walks from left to right, so a tour can visit a room twice'] },
    { name: 'One room is in every tour', in: { rooms: [5, 1, 2, 1], time: 7 }, breaks: 'Code that walks from left to right, so a tour can visit a room twice.', catches: ['Takes away the entry of the full row, where the room is still in', 'Walks from left to right, so a tour can visit a room twice'] },
    { name: 'A short room and a long tour', in: { rooms: [1, 2, 3, 4, 5], time: 9 }, breaks: 'Code that takes away the entry of the full row, where the room is still in.', catches: ['Takes away the entry of the full row, where the room is still in', 'Walks from left to right, so a tour can visit a room twice'] },
    { name: 'Two short and two long rooms', in: { rooms: [2, 2, 3, 3], time: 5 }, breaks: 'Code that closes all rooms of the same length at once.', catches: ['Closes all rooms of the same length at once'] },
    { name: 'Random, size 50', size: 50, make: 'random', breaks: 'Ways that are right but too slow. “Try every selection of rooms” runs out of time here.', catches: ['every-selection', 'Takes away the entry of the full row, where the room is still in', 'Closes all rooms of the same length at once', 'Walks from left to right, so a tour can visit a room twice', 'Counts with 32 bits'] },
    { name: 'Hardest, size 50', size: 50, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every selection of rooms” runs out of time here.', catches: ['every-selection', 'Takes away the entry of the full row, where the room is still in', 'Walks from left to right, so a tour can visit a room twice', 'Counts with 32 bits'] },
  ],
  random: (r, n) => {
    if (n) { const rooms = r.ints(n, 1, 100); return { rooms, time: Math.floor(rooms.reduce((s, x) => s + x, 0) / 2) || 1 } }
    return { rooms: r.ints(r.int(1, 6), 1, r.pick([3, 5, 7])), time: r.int(1, 9) }
  },
  worst: (n) => ({ rooms: upTo(n).map((i) => 100 - ((i * 7) % 50)), time: n * 50 }),

  approaches: [
    {
      id: 'every-selection',
      name: 'Try every selection of rooms',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'n is the number of rooms. Each of them is in a selection or not, that makes 2ⁿ selections, and adding up the minutes takes up to n steps. 20 rooms already give a million selections.',
      idea: [
        'Go through all selections of rooms, from none to all of them. Add up the minutes of each one. If the sum is `time`, it is a tour.',
        'Such a tour can still be offered on every day on which none of its rooms is closed. So each room that is **not** part of it gets one more tour on its count.',
      ],
      right: 'Every tour is a selection, and every selection is looked at once. On the day room `i` is closed exactly those tours are left that do not go through `i`, and exactly those have added 1 to its count.',
      use: 'For up to 20 rooms, or when the tours themselves are to be listed. It is also a good check for the faster ways.',
      views: { rooms: { type: 'grid', label: 'one selection, and tours left without a room' } },
      *steps({ rooms, time }) {
        const n = rooms.length, left = Array(n).fill(0), size = 2 ** n, brief = n > 4
        const draw = (at, say, vars, tour = [], tone = 'pair', grew = []) => ({ at, say, vars, rooms: plan(rooms, left, { [tone]: tour.map((i) => [0, i]), good: [...(tone === 'good' ? tour.map((i) => [0, i]) : []), ...grew.map((i) => [1, i])] }) })
        yield draw('start', `${size} selections are possible with ${n === 1 ? '1 room' : `${n} rooms`}. The lower row counts for each room the tours that do not need it.`, {})
        let found = 0, missed = 0
        for (let m = 0; m < size; m++) {
          const tour = upTo(n).filter((i) => m >> i & 1), sum = tour.reduce((s, i) => s + rooms[i], 0)
          if (sum !== time) {
            missed++
            if (!brief) yield draw('sum', tour.length ? `${nameOf(tour)}: ${tour.length > 1 ? `${tour.map((i) => rooms[i]).join(' + ')} = ` : ''}${mins(sum)}, ${sum > time ? 'too long' : 'too short'} for ${time}. No tour.` : `No room at all takes 0 minutes. That is no tour of ${mins(time)}.`, { sum }, tour, 'bad')
            continue
          }
          const others = upTo(n).filter((i) => !tour.includes(i))
          others.forEach((i) => left[i]++)
          found++
          yield draw(others.length ? ['sum', 'count'] : 'sum', `${nameOf(tour)}: ${tour.length > 1 ? `${tour.map((i) => rooms[i]).join(' + ')} = ` : ''}${time}, a tour. ${others.length ? `It does not need ${spoken(others.map((i) => NAMES[i]))}, so ${others.length > 1 ? 'these rooms get' : 'this room gets'} one more.` : 'It needs every room, so nobody gets a tour more.'}`, { sum }, tour, 'good', others)
        }
        yield draw('end', `${brief ? `${missed} selections had another length. ` : ''}${found ? `${tours(found)[0].toUpperCase()}${tours(found).slice(1)} in all. Below each room stands how many of them are left without it.` : 'There is no tour of this length, with or without a closed room.'}`, {}, [], 'pair', upTo(n))
        return left
      },
      code: {
        python: `
def tours_left(rooms, time):
    n = len(rooms)
    left = [0] * n                                   #@ start
    for tour in range(2 ** n):
        inside = [tour >> i & 1 for i in range(n)]
        if sum(rooms[i] for i in range(n) if inside[i]) == time:   #@ sum
            for i in range(n):
                if not inside[i]:
                    left[i] += 1                     #@ count
    return left                                      #@ end
`,
        js: `
function toursLeft(rooms, time) {
  const n = rooms.length, left = new Array(n).fill(0);   //@ start
  for (let tour = 0; tour < 2 ** n; tour++) {
    let sum = 0;
    for (let i = 0; i < n; i++) if (tour >> i & 1) sum += rooms[i];   //@ sum
    if (sum !== time) continue;
    for (let i = 0; i < n; i++) if (!(tour >> i & 1)) left[i]++;      //@ count
  }
  return left;                                       //@ end
}
`,
        java: `
class Solution {
  static long[] toursLeft(int[] rooms, int time) {
    int n = rooms.length;
    long[] left = new long[n];                       //@ start
    for (long tour = 0; tour < 1L << n; tour++) {
      int sum = 0;
      for (int i = 0; i < n; i++) if ((tour >> i & 1) == 1) sum += rooms[i];   //@ sum
      if (sum != time) continue;
      for (int i = 0; i < n; i++) if ((tour >> i & 1) == 0) left[i]++;         //@ count
    }
    return left;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> toursLeft(const vector<int>& rooms, int time) {
  int n = rooms.size();
  vector<long long> left(n, 0);                      //@ start
  for (long long tour = 0; tour < 1LL << n; tour++) {
    int sum = 0;
    for (int i = 0; i < n; i++) if (tour >> i & 1) sum += rooms[i];   //@ sum
    if (sum != time) continue;
    for (int i = 0; i < n; i++) if (!(tour >> i & 1)) left[i]++;      //@ count
  }
  return left;                                       //@ end
}
`,
      },
    },
    {
      id: 'count-anew-for-each-room',
      name: 'Count the lengths anew for each closed room',
      time: 'O(n² · T)', space: 'O(T)', growth: false,
      cost: 'n is the number of rooms and T the length of a tour. One count goes through a row of T + 1 entries for each open room, and there is one count for each closed room.',
      idea: [
        'Forget which rooms a tour has, remember only how long it is. An entry `ways[s]` says: so many tours of `s` minutes go through the rooms put in so far. Without any room there is one tour, the empty one with 0 minutes.',
        'A new room of `x` minutes leaves all old tours as they are and gives each one a twin that also goes through it. So `ways[s]` grows by the old `ways[s - x]`. Go from the longest length down, then `ways[s - x]` is still the old number. Do all this once for each closed room, without that room.',
      ],
      right: 'A tour of `s` minutes either leaves out the newest room, then it was counted before, or it goes through it. Then the rest of it is a tour of `s - x` minutes through the earlier rooms. No tour belongs to both groups, so the two numbers may be added.',
      use: 'When only one room is ever closed, or a few of them. For all rooms the same additions are made again and again.',
      views: { rooms: { type: 'grid', label: 'rooms and tours left' }, table: { type: 'grid', label: 'tours of each length, a row for each open room' }, behind: { type: 'set', label: 'the tours this number counts' } },
      *steps({ rooms, time }) {
        const n = rooms.length, left = Array(n).fill(''), all = upTo(time + 1)
        const draw = (at, say, vars, closed, rows, names, { tone = {}, arrows = [], show, mark = {} } = {}) => ({ at, say, vars, rooms: plan(rooms, left, { gone: closed === null ? [] : [[0, closed]], ...mark }), table: { rows, top: all, left: names, tone, arrows }, ...(show && { behind: { cells: listed(show), tone: { good: listed(show) } } }) })
        let last
        for (let closed = 0; closed < n; closed++) {
          const open = upTo(n).filter((i) => i !== closed), names = ['start', ...open.map((i) => NAMES[i])]
          const full = [all.map((s) => (s ? 0 : 1))]
          for (const i of open) { const old = full.at(-1); full.push(old.map((c, s) => c + (s >= rooms[i] ? old[s - rooms[i]] : 0))) }
          const rows = full.map((row, k) => (k && !closed ? all.map(() => '') : row)), count = full.at(-1)[time], found = toursOf(rooms, open, time)
          if (!closed) {
            yield draw(['close', 'begin'], 'Close A first. Without any room there is one tour, the empty one of 0 minutes. Every other length has none.', { closed: 'A' }, 0, rows, names, { tone: { good: [[0, 0]] }, show: [[]] })
            for (const [k, i] of open.entries()) {
              const x = rooms[i], old = full[k], hits = all.filter((s) => s >= x && old[s - x]).reverse()
              rows[k + 1] = [...old]
              if (!hits.length) yield draw('add', `Room ${NAMES[i]} takes ${mins(x)}. No tour so far is short enough to get it as well, so the row stays as it was.`, { closed: 'A', x }, 0, rows, names, { tone: { now: all.map((s) => [k + 1, s]) } })
              for (const [h, s] of hits.entries()) {
                rows[k + 1][s] = full[k + 1][s]
                yield draw('add', `${h ? '' : `Room ${NAMES[i]}, ${mins(x)}. `}Length ${s}: ${old[s] ? `${tours(old[s])} without ${NAMES[i]}, plus` : `none without ${NAMES[i]}, but`} ${old[s - x]} of ${mins(s - x)} that can take ${NAMES[i]} too. That makes ${full[k + 1][s]}.`, { closed: 'A', x, s }, 0, rows, names, { tone: { pair: [[k, s], [k, s - x]], good: [[k + 1, s]] }, arrows: [[[k, s], [k + 1, s]], [[k, s - x], [k + 1, s]]], show: toursOf(rooms, open.slice(0, k + 1), s) })
              }
            }
          }
          left[closed] = count
          yield draw(closed ? ['close', 'note'] : 'note', closed ? `Close ${NAMES[closed]} and fill a new table with the other rooms. Its last entry says ${count}.` : `All open rooms are in. The last entry says ${count}: with A closed, ${count === 1 ? '1 tour is' : `${count} tours are`} left.`, { closed: NAMES[closed] }, closed, rows, names, { tone: { good: [[rows.length - 1, time]] }, show: found, mark: { good: [[1, closed]] } })
          last = [rows, names]
        }
        yield draw('end', n > 1 ? `Each table was filled from the beginning, although ${n > 2 ? 'most of its rooms are' : 'much of it is'} the same. The answers are ${spoken(left)}.` : `There is only one room, so the only answer is ${left[0]}.`, {}, null, ...last, { mark: { good: left.map((_, i) => [1, i]) } })
        return left
      },
      code: {
        python: `
def tours_left(rooms, time):
    left = []
    for closed in range(len(rooms)):                 #@ close
        ways = [1] + [0] * time                      #@ begin
        for i, x in enumerate(rooms):
            if i == closed:
                continue
            for s in range(time, x - 1, -1):
                ways[s] += ways[s - x]               #@ add
        left.append(ways[time])                      #@ note
    return left                                      #@ end
`,
        js: `
function toursLeft(rooms, time) {
  const left = [];
  for (let closed = 0; closed < rooms.length; closed++) {   //@ close
    const ways = new Array(time + 1).fill(0);
    ways[0] = 1;                                     //@ begin
    for (let i = 0; i < rooms.length; i++) {
      if (i === closed) continue;
      for (let s = time; s >= rooms[i]; s--) {
        ways[s] += ways[s - rooms[i]];               //@ add
      }
    }
    left.push(ways[time]);                           //@ note
  }
  return left;                                       //@ end
}
`,
        java: `
class Solution {
  static long[] toursLeft(int[] rooms, int time) {
    long[] left = new long[rooms.length];
    for (int closed = 0; closed < rooms.length; closed++) {   //@ close
      long[] ways = new long[time + 1];
      ways[0] = 1;                                   //@ begin
      for (int i = 0; i < rooms.length; i++) {
        if (i == closed) continue;
        for (int s = time; s >= rooms[i]; s--) {
          ways[s] += ways[s - rooms[i]];             //@ add
        }
      }
      left[closed] = ways[time];                     //@ note
    }
    return left;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> toursLeft(const vector<int>& rooms, int time) {
  vector<long long> left;
  for (size_t closed = 0; closed < rooms.size(); closed++) {   //@ close
    vector<long long> ways(time + 1, 0);
    ways[0] = 1;                                     //@ begin
    for (size_t i = 0; i < rooms.size(); i++) {
      if (i == closed) continue;
      for (int s = time; s >= rooms[i]; s--) {
        ways[s] += ways[s - rooms[i]];               //@ add
      }
    }
    left.push_back(ways[time]);                      //@ note
  }
  return left;                                       //@ end
}
`,
      },
    },
    {
      id: 'take-the-room-out-again',
      name: 'Count once, then take each room out again',
      time: 'O(n · T)', space: 'O(T)', growth: false,
      cost: 'n is the number of rooms and T the length of a tour. Putting a room in costs one walk along the row, and taking it out costs another one. That is 2 · n walks, not n².',
      idea: [
        'Put all rooms into one row. Its numbers are the same whatever the order of the rooms was, because a tour does not know which of its rooms was put in first. So you may pretend that any room came last, and take back only this last step.',
        'Say this room takes `x` minutes. The tours of `s` minutes with it are the room itself and a tour of `s - x` minutes **without** it. So `without[s] = ways[s] - without[s - x]`. Go from the short lengths to the long ones: then `without[s - x]` is ready when it is needed.',
      ],
      right: 'The tours of `s` minutes fall into two groups. Those that go through the room lose it and become exactly the tours of `s - x` minutes that never had it. Taking their number away leaves those without the room. For lengths below `x` no tour can go through it, so there the old number stays, and from there each further entry is right as well.',
      use: 'Whenever a row of counts is known and one item has to go again. It needs sums that can be taken back: for the best value of a packed bag it does not work, since a maximum forgets what was second.',
      views: { rooms: { type: 'grid', label: 'rooms and tours left' }, rows: { type: 'grid', label: 'tours of each length, in minutes' }, behind: { type: 'set', label: 'tours of this length, faint with the closed room' } },
      *steps({ rooms, time }) {
        const n = rooms.length, left = Array(n).fill(''), all = upTo(time + 1), blank = all.map(() => '')
        let ways = all.map((s) => (s ? 0 : 1)), without = blank, name = ''
        const draw = (at, say, vars, tone = {}, arrows = [], mark = {}, length, shut) => {
          const found = length === undefined ? [] : toursOf(rooms, upTo(n), length), names = listed(found), off = found.slice(0, 7).filter((t) => t.includes(shut)).map(nameOf)
          return { at, say, vars, rooms: plan(rooms, left, mark), rows: { rows: [ways, without], top: all, left: ['all', name], tone, arrows }, behind: { cells: names, tone: { good: names, gone: off } } }
        }
        yield draw('begin', 'First count with all rooms open. Without any room there is one tour, the empty one of 0 minutes.', {}, { good: [[0, 0]] })
        for (const [i, x] of rooms.entries()) {
          const old = ways
          ways = old.map((c, s) => c + (s >= x ? old[s - x] : 0))
          const grew = all.filter((s) => ways[s] !== old[s])
          yield draw('put', `Put in ${NAMES[i]}, ${mins(x)}. ${grew.length ? `Each old tour gets a twin that is ${x} longer. The coloured lengths grow.` : 'It is longer than every tour may be, so nothing changes.'}`, { x }, { good: grew.map((s) => [0, s]) }, [], { now: [[0, i]] })
        }
        yield draw('put', `With all rooms open there ${ways[time] === 1 ? 'is' : 'are'} ${tours(ways[time])} of ${mins(time)}. The upper row stays now. For each closed room, the lower row takes one room out of it.`, {}, { good: [[0, time]] }, [], {}, time)
        for (const [i, x] of rooms.entries()) {
          const me = NAMES[i], shut = { gone: [[0, i]] }, low = Math.min(x, time + 1)
          name = `no ${me}`
          without = blank.map((_, s) => (s < low ? ways[s] : ''))
          yield draw('copy', x > time ? `Close ${me}, ${mins(x)}. It is in none of these tours, so all numbers stay.` : `Close ${me}. A tour shorter than ${mins(x)} cannot go through it, so ${low === 1 ? 'the first number stays' : `the first ${low} numbers stay`}.`, { x }, { pair: all.slice(0, low).map((s) => [0, s]), now: all.slice(0, low).map((s) => [1, s]) }, [], shut)
          const full = all.map(() => 0)
          for (const s of all) full[s] = ways[s] - (s >= x ? full[s - x] : 0)
          const need = new Set()
          for (let s = time; s >= x; s -= x) need.add(s)
          const later = all.filter((s) => s >= x)
          if (!i) {
            for (const s of later) {
              without = without.map((c, t) => (t === s ? full[s] : c))
              yield draw('take', `Length ${s}: ${ways[s] === 1 ? '1 tour' : `${ways[s] || 'no'} tours`} in all. With ${me} the rest lasts ${s - x} and must be without ${me}: ${full[s - x] || 'none'}. So ${ways[s]} − ${full[s - x]} = ${full[s]}.`, { x, s }, { pair: [[0, s], [1, s - x]], good: [[1, s]] }, [[[0, s], [1, s]], [[1, s - x], [1, s]]], shut, s, i)
            }
          } else if (later.length) {
            without = full
            const chain = [...need].sort((a, b) => a - b)
            yield draw('take', `In the same way for the longer ones: each number above minus the one ${x} further left below. For ${time} that is ${ways[time]} − ${full[time - x]} = ${full[time]}.`, { x }, { pair: [[0, time], [1, time - x]], good: [[1, time]] }, chain.map((s) => [[1, s - x], [1, s]]), shut, time, i)
          }
          left[i] = full[time]
        }
        name = ''
        without = blank
        yield draw(['note', 'end'], `One count for all rooms, and one walk along the row for each closed room. The answers are ${spoken(left)}.`, {}, {}, [], { good: left.map((_, i) => [1, i]) })
        return left
      },
      code: {
        python: `
def tours_left(rooms, time):
    ways = [1] + [0] * time                          #@ begin
    for x in rooms:
        for s in range(time, x - 1, -1):
            ways[s] += ways[s - x]                   #@ put
    left = []
    for x in rooms:
        without = ways[:]                            #@ copy
        for s in range(x, time + 1):
            without[s] -= without[s - x]             #@ take
        left.append(without[time])                   #@ note
    return left                                      #@ end
`,
        js: `
function toursLeft(rooms, time) {
  const ways = new Array(time + 1).fill(0);
  ways[0] = 1;                                       //@ begin
  for (const x of rooms) {
    for (let s = time; s >= x; s--) ways[s] += ways[s - x];   //@ put
  }
  const left = [];
  for (const x of rooms) {
    const without = ways.slice();                    //@ copy
    for (let s = x; s <= time; s++) without[s] -= without[s - x];   //@ take
    left.push(without[time]);                        //@ note
  }
  return left;                                       //@ end
}
`,
        java: `
class Solution {
  static long[] toursLeft(int[] rooms, int time) {
    long[] ways = new long[time + 1];
    ways[0] = 1;                                     //@ begin
    for (int x : rooms) {
      for (int s = time; s >= x; s--) ways[s] += ways[s - x];   //@ put
    }
    long[] left = new long[rooms.length];
    for (int i = 0; i < rooms.length; i++) {
      long[] without = ways.clone();                 //@ copy
      int x = rooms[i];
      for (int s = x; s <= time; s++) without[s] -= without[s - x];   //@ take
      left[i] = without[time];                       //@ note
    }
    return left;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> toursLeft(const vector<int>& rooms, int time) {
  vector<long long> ways(time + 1, 0);
  ways[0] = 1;                                       //@ begin
  for (int x : rooms) {
    for (int s = time; s >= x; s--) ways[s] += ways[s - x];   //@ put
  }
  vector<long long> left;
  for (int x : rooms) {
    vector<long long> without = ways;                //@ copy
    for (int s = x; s <= time; s++) without[s] -= without[s - x];   //@ take
    left.push_back(without[time]);                   //@ note
  }
  return left;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes away the entry of the full row, where the room is still in',
      js: `
function toursLeft(rooms, time) {
  const ways = new Array(time + 1).fill(0);
  ways[0] = 1;
  for (const x of rooms) for (let s = time; s >= x; s--) ways[s] += ways[s - x];
  return rooms.map((x) => ways[time] - (x <= time ? ways[time - x] : 0));
}
`,
    },
    {
      name: 'Closes all rooms of the same length at once',
      js: `
function toursLeft(rooms, time) {
  return rooms.map((closed) => {
    const ways = new Array(time + 1).fill(0);
    ways[0] = 1;
    for (const x of rooms) if (x !== closed) for (let s = time; s >= x; s--) ways[s] += ways[s - x];
    return ways[time];
  });
}
`,
    },
    {
      name: 'Walks from left to right, so a tour can visit a room twice',
      js: `
function toursLeft(rooms, time) {
  return rooms.map((_, closed) => {
    const ways = new Array(time + 1).fill(0);
    ways[0] = 1;
    rooms.forEach((x, i) => { if (i !== closed) for (let s = x; s <= time; s++) ways[s] += ways[s - x]; });
    return ways[time];
  });
}
`,
    },
    {
      name: 'Counts with 32 bits',
      why: 'It needs more than 30 rooms until a number gets that large, and only the two longest tests have so many.',
      js: `
function toursLeft(rooms, time) {
  const ways = new Array(time + 1).fill(0);
  ways[0] = 1;
  for (const x of rooms) for (let s = time; s >= x; s--) ways[s] = ways[s] + ways[s - x] | 0;
  return rooms.map((x) => {
    const without = ways.slice();
    for (let s = x; s <= time; s++) without[s] = without[s] - without[s - x] | 0;
    return without[time];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Subtracting from the full row', text: '`ways[time - x]` also counts tours that already go through the closed room. With it they would visit the room twice, so they never were part of `ways[time]`, and too much is taken away.', wrong: 'Takes away the entry of the full row, where the room is still in', shows: { rooms: [2, 2, 1], time: 4 } },
    { title: 'Closing a length and not a room', text: 'Two rooms of 4 minutes are two rooms. If one is closed, the other one is still open. Compare the places in the list, not the minutes.', wrong: 'Closes all rooms of the same length at once', shows: { rooms: [4, 4], time: 4 } },
    { title: 'Going in the wrong direction', text: 'Putting in goes from the long lengths to the short ones, taking out the other way round. Putting in from the left lets a room be visited again and again, because `ways[s - x]` has already seen it.', wrong: 'Walks from left to right, so a tour can visit a room twice', shows: { rooms: [1, 5], time: 2 } },
    { title: 'Counting with 32 bits', text: 'With 50 rooms a single entry can be larger than a million million. An `int` in Java or C++ ends at about 2 billion and then goes on with wrong numbers, also below zero.' },
  ],
  questions: [
    { q: 'What if I only want to know how many selections have the sum?', a: 'Then stop after the first half of the last way. When all numbers are put in, `ways[S]` is the number of selections that add up to exactly S. The second half only takes single numbers out again.' },
    { q: 'What happens with numbers that are 0?', a: 'A 0 changes no sum, but it can be chosen or not, so it doubles every entry. To take it out, halve the row. The subtraction would not work: `without[s]` would need itself.' },
    { q: 'Can I take an item out of the table for the most valuable bag?', a: 'No. There each entry is the larger one of two numbers, and the smaller one is forgotten. A sum can be taken back, a maximum cannot. One way out is to fill one table for the items in front of it and one for those behind, and to join the two.' },
    { q: 'Does it work if the counts are only kept as remainders?', a: 'Yes. Subtract as before and add the modulus if the result is below 0. Only the division for a 0 needs care: there you multiply by the inverse of 2.' },
    { q: 'Why may I pretend that a room was put in last?', a: 'Because every entry counts selections, and a selection is the same whatever order the rooms were put in. Try it with two rooms: both orders give the same row.' },
  ],
  related: ['plus-or-minus-for-each-number', 'can-some-numbers-reach-the-sum', 'ways-to-pay-an-amount'],
}
