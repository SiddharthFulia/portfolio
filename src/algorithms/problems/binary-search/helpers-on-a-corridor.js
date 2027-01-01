const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const roomsOf = (list) => (list.length === 1 ? `room ${list[0]}` : `rooms ${and(list)}`)
const seconds = (n) => (n === 1 ? '1 second' : `${n} seconds`)
const NAMES = 'ABCDEFGH'

const ends = (helpers, rooms) => [Math.min(helpers[0], rooms[0]), Math.max(helpers.at(-1), rooms.at(-1))]
// the seconds one helper needs for all rooms from place a to place b
const way = (h, a, b) => { const left = Math.max(0, h - a), right = Math.max(0, b - h); return left + right + Math.min(left, right) }
// helpers with the same place share one arrow
const standing = (helpers) => { const at = {}; for (const x of new Set(helpers)) at[helpers.flatMap((h, i) => (h === x ? [NAMES[i]] : [])).join('')] = x; return at }
const hall = (helpers, rooms, more = {}) => { const [from, to] = ends(helpers, rooms); return { from, to: Math.max(to, from + 1), points: rooms, at: standing(helpers), span: {}, tone: {}, ...more } }

// who visits what when everybody has `time` seconds: [{ h, first, turn, reach, done: [rooms], from, to }]
function walk(helpers, rooms, time) {
  const out = []
  let r = 0
  for (const h of helpers) {
    if (r === rooms.length) break
    const gap = h - rooms[r]
    if (gap > time) { out.push({ h, gap, stuck: rooms[r], done: [] }); break }
    const leftFirst = h + time - 2 * gap, rightFirst = h + Math.floor((time - gap) / 2), reach = gap > 0 ? Math.max(leftFirst, rightFirst) : h + time
    const before = r
    while (r < rooms.length && rooms[r] <= reach) r++
    const done = rooms.slice(before, r)
    out.push({ h, gap, first: rooms[before], turn: gap <= 0 ? 'none' : leftFirst >= rightFirst ? 'left' : 'right', reach, done, span: [Math.min(h, done[0] ?? h), Math.max(h, done.at(-1) ?? h)] })
  }
  return { trips: out, seen: r }
}
const spansOf = (trips) => Object.fromEntries(trips.flatMap((t, i) => (t.done.length ? [[NAMES[i], t.span]] : [])))
const places = (r, n, top) => { const seen = new Set(); while (seen.size < Math.min(n, top + 1)) seen.add(r.int(0, top)); return [...seen].sort((a, b) => a - b) }
const rising = (list) => [...list].sort((a, b) => a - b)

export default {
  rank: 8015,
  title: 'Helpers on a corridor',
  known: ['binary search on the answer'],
  also: ['cover points with walkers in minimal time', 'disk heads reading tracks', 'walk left then right or right then left'],
  level: 'hard',
  sections: ['greedy', 'two-pointers'],
  parts: { 'binary-search': 'smallest-and-largest' },
  tags: ['binary search', 'greedy', 'two pointers'],
  topics: ['searching'],
  about: 'Helpers stand on a long corridor and have to look into every room. They all set off at once. How soon can every room have been visited?',

  task: [
    'On a long corridor stand a few helpers. `helpers` lists their places and `rooms` the places of the rooms that somebody has to look into, both in rising order. Several helpers can stand at the same place.',
    'All helpers set off at the same time. Each walks one place per second, in any direction, and may turn around as often as he likes. A room is visited as soon as any helper is at its place, and looking in takes no time.',
    'Return the smallest number of seconds after which every room can have been visited.',
  ],
  call: {
    name: 'allVisited',
    takes: {
      helpers: { type: 'int[]', label: 'Places of the helpers', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 4 },
      rooms: { type: 'int[]', label: 'Places of the rooms', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'int',
    valid({ helpers, rooms }) {
      if (helpers.some((x, i) => i && x < helpers[i - 1])) return 'The helpers have to be in rising order.'
      if (rooms.some((x, i) => i && x <= rooms[i - 1])) return 'The rooms have to be in rising order, and no place may come twice.'
    },
  },
  examples: [
    { in: { helpers: [7, 19], rooms: [0, 1, 7, 13, 21, 22] }, out: 12, why: 'The helper at 7 walks left to 0 and needs 7 seconds. The one at 19 first goes right to 22 and then back to 13. That is 3 + 9 = 12 seconds.' },
    { in: { helpers: [1, 14], rooms: [0, 5, 6, 11, 13] }, out: 7, why: 'The helper at 1 takes one step to 0 and then six to the right. The other one only needs 3 seconds for 13 and 11.' },
    { in: { helpers: [10], rooms: [5, 6, 12] }, out: 9, why: 'He goes to 12 first and then to 5: 2 + 7 = 9 seconds. The other way round it would be 5 + 7 = 12.' },
  ],
  limits: [
    { is: '1 to 100,000 helpers and 1 to 100,000 rooms', so: 'You cannot try which helper takes which rooms. One walk along both lists is fast.' },
    { is: 'Places from 0 to 1,000,000,000', so: 'The answer can be 1.5 billion seconds. Trying one second after the other takes too long, and the sum of two such times no longer fits into 32 bits.' },
  ],
  hints: [
    'Suppose the helpers have 12 seconds. Is that enough? This is easier to answer than how long they need, and if 12 is enough, so is 13.',
    'Somebody has to visit the room farthest to the left. Why should that be the helper farthest to the left?',
    'He has to go left by a certain distance and wants to get as far right as he can. There are only two sensible ways to spend his time. Work out both, and take the one that reaches further.',
  ],
  asks: {
    views: { hall: { type: 'line', label: 'corridor with rooms (dots) and helpers' } },
    *steps({ helpers, rooms }) {
      const near = (c, tone) => hall(helpers, rooms, { span: c, tone })
      yield { say: 'Six rooms on a corridor, and two helpers, A at place 7 and B at place 19. They set off at the same time.', vars: { time: 0 }, hall: hall(helpers, rooms) }
      yield { say: 'A already stands at a room. After 7 steps to the left he has been at 1 and at 0 as well.', vars: { time: 7 }, hall: near({ A: [0, 7] }, { good: [0, 1, 7] }) }
      yield { say: 'If B goes left first, he is at 13 after 6 seconds and at 22 after 15. That is a long way back.', vars: { time: 15 }, hall: near({ B: [13, 22] }, { bad: [13, 21, 22] }) }
      yield { say: 'The shorter side first is better: at 22 after 3 seconds and at 13 after 12.', vars: { time: 12 }, hall: near({ B: [13, 22] }, { now: [13, 21, 22] }) }
      yield { say: 'After 12 seconds every room has been visited. It cannot be done in 11, so the answer is 12.', vars: { time: 12 }, hall: near({ A: [0, 7], B: [13, 22] }, { good: rooms }) }
    },
  },
  hidden: [
    { name: 'A room right where he stands', in: { helpers: [5], rooms: [5] }, breaks: 'Beginning the search at one second. Nobody has to move, so the answer is 0.' },
    { name: 'One helper in the middle', in: { helpers: [50], rooms: [10, 90] }, breaks: 'Thinking that the length of the corridor is always enough. He walks 40 places twice and 40 once, 120 in all.', catches: ['Ends the search at the length of the corridor', 'Forgets the way back'] },
    { name: 'One step to the left, then far right', in: { helpers: [3], rooms: [1, 3, 11] }, breaks: 'Always going to the right first. Two steps left and ten right make 12, the other way round it is 18.', catches: ['Always goes right first'] },
    { name: 'One step to the right, then far left', in: { helpers: [10], rooms: [0, 1, 11] }, breaks: 'Always going to the left first. One step right and eleven left make 12, the other way round it is 21.', catches: ['Always goes left first'] },
    { name: 'The nearest helper is busy', in: { helpers: [4, 11], rooms: [0, 7, 12] }, breaks: 'Giving each room to the helper who stands nearest. Room 7 is nearer to 4, but that helper has to go to 0.', catches: ['Gives each room to the nearest helper'] },
    { name: 'Half a second too few', in: { helpers: [7], rooms: [3, 4, 9] }, breaks: 'Rounding half a step up. In 7 seconds he could go 1.5 places to the right before he has to turn, and that does not reach 9.', catches: ['Rounds half a step up'] },
    { name: 'Three at the same place', in: { helpers: [5, 5, 5], rooms: [0, 5, 9] }, breaks: 'Sending all three the same way. One goes left and one goes right, and nobody has to turn.', catches: ['Gives each room to the nearest helper'] },
    { name: 'More helpers than rooms', in: { helpers: [1, 2, 3, 40], rooms: [39] }, breaks: 'Going on after all rooms are done, past the end of the list. It may also be that the last helper is the one who is needed.' },
    { name: 'One helper for everything', size: 100000, make: (r, n) => { const rooms = places(r, n, 1000000000); rooms[0] = 0; rooms[rooms.length - 1] = 1000000000; return { helpers: [499999999], rooms } }, want: () => 1499999999, breaks: 'A top end that is too low, or a sum of two times that no longer fits into 32 bits.', catches: ['table', 'Ends the search at the length of the corridor'] },
    { name: 'Everybody at the left end', size: 100000, make: (r, n) => { const rooms = places(r, n, 1000000000); rooms[rooms.length - 1] = 1000000000; return { helpers: Array(n).fill(0), rooms } }, want: () => 1000000000, breaks: 'Trying one second after the other, a billion times.', catches: ['table'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Trying every way to share out the rooms.', catches: ['table', 'Gives each room to the nearest helper'] },
    { name: 'Largest size, two crowds', size: 100000, make: (r, n) => ({ helpers: rising([...range(0, n >> 1).map(() => r.int(0, 300000000)), ...range((n >> 1) + 1, n).map(() => r.int(700000000, 1000000000)), 1000000000]), rooms: places(r, n, 1000000000) }), breaks: 'Believing that helpers and rooms are spread alike. Most rooms in the middle fall to two helpers.', catches: ['table'] },
  ],
  random(r, n) {
    if (n > 8) return { helpers: rising(r.ints(Math.max(1, n), 0, 1000000000)), rooms: places(r, n, 1000000000) }
    const top = r.pick([12, 30])
    return { helpers: rising(r.ints(n ?? r.int(1, 4), 0, top)), rooms: places(r, n ?? r.int(1, 7), top) }
  },

  approaches: [
    {
      id: 'table',
      name: 'Share out the rooms with a table',
      time: 'O(h · m²)', space: 'O(m)',
      growth: false,
      cost: 'h helpers and m rooms. For each helper every stretch of rooms is tried. 100 of each make half a million stretches, 100,000 of each far too many.',
      idea: [
        'Nobody has to walk past a colleague: two helpers who would cross can swap what they still have to do. So the helper farthest to the left takes the first few rooms, the next one the rooms after that, and so on. Somebody may also get none.',
        'For a stretch of rooms the time of one helper is known: the way to the left end, the way to the right end, and the shorter of the two once more, because he comes back from there.',
        'Now fill a table. The best time for the first rooms and one more helper tries every place where his stretch can begin. What counts is the slower one: the helpers before him, or he himself.',
      ],
      right: 'In some best plan the stretches lie side by side in the order of the helpers. The table tries every beginning of the last stretch and takes the best time for everything before it, which is known already. So no plan of that kind is left out.',
      use: 'For a few dozen helpers and rooms, or when every helper has a speed of his own. Then a simple walk from left to right does not work any more.',
      views: { hall: { type: 'line', label: 'corridor with rooms (dots) and helpers' }, best: { type: 'grid', label: 'best time for the first so many rooms', look: 'table' } },
      *steps({ helpers, rooms }) {
        const m = rooms.length, rowsShown = [[0, ...Array(m).fill('–')]], who = ['nobody']
        const table = (tone = {}) => ({ rows: rowsShown.map((row) => [...row]), left: [...who], top: range(0, m + 1).map(String), tone })
        yield { at: 'begin', say: 'Without a helper only “no room at all” is possible, in 0 seconds.', vars: {}, hall: hall(helpers, rooms), best: table({ now: [[0, 0]] }) }
        let best = [0, ...Array(m).fill(Infinity)], from = Array(m + 1).fill(null).map(() => [])
        for (const [i, h] of helpers.entries()) {
          const longer = [...best], plan = from.map((p) => [...p])
          rowsShown.push(Array(m + 1).fill(''))
          rowsShown.at(-1)[0] = 0
          who.push(i ? `to ${NAMES[i]}` : 'A')
          for (const last of range(0, m)) {
            let pick = null
            for (const first of range(0, last + 1)) {
              const t = Math.max(best[first], way(h, rooms[first], rooms[last]))
              if (t < longer[last + 1]) { longer[last + 1] = t; pick = first; plan[last + 1] = [...from[first], [i, first, last]] }
            }
            rowsShown.at(-1)[last + 1] = longer[last + 1]
            if (!i && last < m - 1) continue
            if (pick === null) {
              // columns in which nothing changes come in one step
              const same = last + 1 < m && range(0, last + 2).every((first) => Math.max(best[first], way(h, rooms[first], rooms[last + 1])) >= longer[last + 2])
              if (same) continue
            }
            const t = longer[last + 1], own = pick === null ? null : way(h, rooms[pick], rooms[last])
            yield { at: ['rest', 'way', 'take'], say: !i ? `${NAMES[i]} alone. The further the stretch goes to the right, the longer it takes: ${m > 1 ? `${seconds(longer[1])} for the first room, ` : ''}${seconds(t)} for ${m > 1 ? `all ${m}` : 'the only one'}.` : pick === null ? `${NAMES[i]} cannot help with ${last ? `the first ${last + 1} rooms. Their times from the row above stay` : 'the first room alone. Its time from the row above stays'}.` : `The first ${last + 1 === 1 ? 'room' : `${last + 1} rooms`}: ${NAMES[i]} takes ${roomsOf(rooms.slice(pick, last + 1))} in ${own}. ${pick ? `The ${pick === 1 ? 'one' : pick} before ${pick === 1 ? 'takes' : 'take'} ${best[pick]}. The slower of the two: ${t}.` : 'Nothing is left for the others.'}`, vars: {}, hall: hall(helpers, rooms, { span: Object.fromEntries(plan[last + 1].map(([w, a, b]) => [NAMES[w], [Math.min(helpers[w], rooms[a]), Math.max(helpers[w], rooms[b])]])), tone: { kept: pick === null ? rooms.slice(0, last + 1) : rooms.slice(0, pick), now: pick === null ? [] : rooms.slice(pick, last + 1) } }), best: table(!i ? { now: range(1, m + 1).map((c) => [1, c]) } : { now: pick === null ? range(1, last + 2).map((c) => [i + 1, c]) : [[i + 1, last + 1]], kept: pick === null ? range(1, last + 2).map((c) => [i, c]) : [[i, pick]] }) }
          }
          best = longer
          from = plan
        }
        yield { at: 'done', say: `With all helpers the ${m === 1 ? 'room is' : `${m} rooms are`} visited after ${seconds(best[m])}.`, vars: {}, hall: hall(helpers, rooms, { span: Object.fromEntries(from[m].map(([w, a, b]) => [NAMES[w], [Math.min(helpers[w], rooms[a]), Math.max(helpers[w], rooms[b])]])), tone: { good: rooms } }), best: table({ good: [[helpers.length, m]] }) }
        return best[m]
      },
      code: {
        python: `
from math import inf

def all_visited(helpers, rooms):
    m = len(rooms)
    best = [0] + [inf] * m                           #@ begin
    for h in helpers:
        longer = best[:]                             #@ rest
        for first in range(m):
            for last in range(first, m):
                time = max(best[first], way(h, rooms[first], rooms[last]))   #@ way
                longer[last + 1] = min(longer[last + 1], time)   #@ take
        best = longer
    return best[m]                                   #@ done

def way(h, start, end):
    left, right = max(0, h - start), max(0, end - h)
    return left + right + min(left, right)
`,
        js: `
function allVisited(helpers, rooms) {
  const m = rooms.length;
  let best = [0, ...new Array(m).fill(Infinity)];    //@ begin
  for (const h of helpers) {
    const longer = best.slice();                     //@ rest
    for (let first = 0; first < m; first++) {
      for (let last = first; last < m; last++) {
        const time = Math.max(best[first], way(h, rooms[first], rooms[last]));   //@ way
        longer[last + 1] = Math.min(longer[last + 1], time);   //@ take
      }
    }
    best = longer;
  }
  return best[m];                                    //@ done
}

function way(h, start, end) {
  const left = Math.max(0, h - start), right = Math.max(0, end - h);
  return left + right + Math.min(left, right);
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int allVisited(int[] helpers, int[] rooms) {
    int m = rooms.length;
    int[] best = new int[m + 1];
    Arrays.fill(best, 1, m + 1, Integer.MAX_VALUE);  //@ begin
    for (int h : helpers) {
      int[] longer = best.clone();                   //@ rest
      for (int first = 0; first < m; first++) {
        for (int last = first; last < m; last++) {
          int time = Math.max(best[first], way(h, rooms[first], rooms[last]));   //@ way
          longer[last + 1] = Math.min(longer[last + 1], time);   //@ take
        }
      }
      best = longer;
    }
    return best[m];                                  //@ done
  }

  static int way(int h, int start, int end) {
    int left = Math.max(0, h - start), right = Math.max(0, end - h);
    return left + right + Math.min(left, right);
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int way(int h, int start, int end) {
  int left = max(0, h - start), right = max(0, end - h);
  return left + right + min(left, right);
}

int allVisited(const vector<int>& helpers, const vector<int>& rooms) {
  int m = rooms.size();
  vector<int> best(m + 1, INT_MAX);                  //@ begin
  best[0] = 0;                                       //@ begin
  for (int h : helpers) {
    vector<int> longer = best;                       //@ rest
    for (int first = 0; first < m; first++) {
      for (int last = first; last < m; last++) {
        int time = max(best[first], way(h, rooms[first], rooms[last]));   //@ way
        longer[last + 1] = min(longer[last + 1], time);   //@ take
      }
    }
    best = longer;
  }
  return best[m];                                    //@ done
}
`,
      },
    },
    {
      id: 'guess-and-walk',
      name: 'Guess the time and go from left to right',
      time: 'O((h + m) · log V)', space: 'O(1)',
      growth: false,
      cost: 'h helpers, m rooms, and V is twice the length of the corridor. About 31 guesses for a length of a billion, and each one goes once along both lists: some 6 million steps.',
      idea: [
        'Guess a time and ask whether it is enough. Go through the helpers from left to right, and always look at the first room that nobody has visited yet.',
        'If that room lies to the left of the helper, he has to go there, as everybody else stands even further away. If he is too slow for it, the time is not enough.',
        'How far does he get to the right besides? Say the room is `gap` places away. If he goes left first, `time − 2 · gap` are left to the right of his place. If he goes right first, he has to turn after half of `time − gap`. The better one counts. Without a room on his left he can use all his time to the right.',
        'All rooms up to there are done, and the next helper begins with the first one after them.',
      ],
      right: 'The first open room has to be visited by somebody, and the helper farthest to the left is as good as anybody for it: what he cannot reach on the left nobody can, and a helper further right is of more use on the right. After that he goes as far as the time allows, which leaves the fewest rooms for the others. More time never makes a plan impossible, so the time may be halved.',
      use: 'When everybody works at the same time and the last one to finish counts. Ask whether a given time is enough, and the plan is often found in a single walk.',
      views: { time: { type: 'line', label: 'seconds' }, hall: { type: 'line', label: 'corridor with rooms (dots) and helpers' } },
      *steps({ helpers, rooms }) {
        const [from, to] = ends(helpers, rooms), top = 2 * (to - from)
        let lo = 0, hi = top, round = 0
        const line = (points, at, tone = {}) => ({ from: 0, to: Math.max(1, top), points: [...new Set(points)], at, span: lo < hi ? { open: [lo, hi] } : {}, tone })
        yield { at: 'begin', say: `The corridor is ${to - from} long. One helper alone gets through it in ${seconds(top)}, so the answer lies between 0 and ${top}.`, vars: { lo, hi }, time: line([lo, hi], lo < hi ? { lo, hi } : { lo }), hall: hall(helpers, rooms) }
        while (lo < hi) {
          const guess = Math.floor((lo + hi) / 2), { trips, seen } = walk(helpers, rooms, guess), ok = seen === rooms.length
          round++
          const count = (i) => trips.slice(0, i + 1).reduce((s, t) => s + t.done.length, 0)
          if (round < 4) for (const [i, t] of trips.entries()) {
            const name = NAMES[i], shown = { span: spansOf(trips.slice(0, i + 1)), tone: { kept: rooms.slice(0, count(i - 1)), now: t.done, ...(t.stuck === undefined ? {} : { bad: rooms.slice(count(i)) }) } }
            const say = t.stuck !== undefined ? `${name} should go to room ${t.stuck}, but that is ${t.gap} places away.` : t.turn === 'none' ? `${name} has no open room on his left. He goes right, up to ${t.reach}.` : t.turn === 'left' ? `${name} goes left to ${t.first} first and has ${guess - 2 * t.gap} seconds for the right side. He gets to ${t.reach}.` : `${name} needs ${t.gap} for room ${t.first}. Before that, half of the other ${guess - t.gap} ${guess - t.gap === 1 ? 'second' : 'seconds'} goes to the right: up to ${t.reach}.`
            yield { at: i ? (t.stuck !== undefined ? ['gap', 'stuck'] : ['gap', t.turn === 'none' ? 'free' : 'turn', 'visit']) : ['guess', ...(t.stuck !== undefined ? ['gap', 'stuck'] : ['gap', t.turn === 'none' ? 'free' : 'turn', 'visit'])], say: `${i ? '' : `Are ${seconds(guess)} enough? `}${say}`, vars: { guess }, time: line([lo, guess, hi], { guess }, { now: [guess] }), hall: hall(helpers, rooms, shown) }
          }
          if (ok) hi = guess
          else lo = guess + 1
          const open = rooms.slice(seen)
          yield { at: round < 4 ? (ok ? 'down' : 'up') : ['guess', ok ? 'down' : 'up'], say: `${round < 4 ? '' : `Now ${seconds(guess)}. `}${ok ? `All rooms are visited${trips.length < helpers.length ? `, and ${trips.length === 1 ? 'A did it alone' : `${NAMES[trips.length]} is not even needed`}` : ''}. So ${guess} is enough, and hi comes down.` : `${open.length === 1 ? 'Room' : 'Rooms'} ${and(open)} ${open.length === 1 ? 'stays' : 'stay'} open. So it takes at least ${lo}.`}`, vars: { guess, lo, hi }, time: line([lo, guess, hi], lo < hi ? { lo, hi } : { lo }, { [ok ? 'good' : 'bad']: [guess] }), hall: hall(helpers, rooms, { span: spansOf(trips), tone: { good: ok ? rooms : [], kept: ok ? [] : rooms.slice(0, seen), bad: open } }) }
        }
        const { trips } = walk(helpers, rooms, lo)
        yield { at: 'done', say: `lo and hi have met at ${lo}. With one second less some room would stay open.`.replace(' With one second less some room would stay open.', lo ? ' With one second less some room would stay open.' : ' Nobody has to move.'), vars: { lo, hi }, time: line([lo], { lo }, { good: [lo] }), hall: hall(helpers, rooms, { span: spansOf(trips), tone: { good: rooms } }) }
        return lo
      },
      code: {
        python: `
def all_visited(helpers, rooms):
    start, end = min(helpers[0], rooms[0]), max(helpers[-1], rooms[-1])
    lo, hi = 0, 2 * (end - start)                    #@ begin
    while lo < hi:
        guess = (lo + hi) // 2                       #@ guess
        if enough(helpers, rooms, guess):
            hi = guess                               #@ down
        else:
            lo = guess + 1                           #@ up
    return lo                                        #@ done

def enough(helpers, rooms, time):
    r, m = 0, len(rooms)
    for h in helpers:
        gap = h - rooms[r]                           #@ gap
        if gap > time:
            return False                             #@ stuck
        if gap > 0:
            reach = h + max(time - 2 * gap, (time - gap) // 2)   #@ turn
        else:
            reach = h + time                         #@ free
        while rooms[r] <= reach:                     #@ visit
            r += 1
            if r == m:
                return True
    return False
`,
        js: `
function allVisited(helpers, rooms) {
  const start = Math.min(helpers[0], rooms[0]);
  const end = Math.max(helpers[helpers.length - 1], rooms[rooms.length - 1]);
  let lo = 0, hi = 2 * (end - start);                //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);         //@ guess
    if (enough(helpers, rooms, guess)) hi = guess;   //@ down
    else lo = guess + 1;                             //@ up
  }
  return lo;                                         //@ done
}

function enough(helpers, rooms, time) {
  let r = 0;
  for (const h of helpers) {
    const gap = h - rooms[r];                        //@ gap
    if (gap > time) return false;                    //@ stuck
    let reach = h + time;                            //@ free
    if (gap > 0) {
      reach = h + Math.max(time - 2 * gap, Math.floor((time - gap) / 2));   //@ turn
    }
    while (rooms[r] <= reach) {                      //@ visit
      if (++r === rooms.length) return true;
    }
  }
  return false;
}
`,
        java: `
class Solution {
  static int allVisited(int[] helpers, int[] rooms) {
    long start = Math.min(helpers[0], rooms[0]);
    long end = Math.max(helpers[helpers.length - 1], rooms[rooms.length - 1]);
    long lo = 0, hi = 2 * (end - start);             //@ begin
    while (lo < hi) {
      long guess = (lo + hi) / 2;                    //@ guess
      if (enough(helpers, rooms, guess)) hi = guess;   //@ down
      else lo = guess + 1;                           //@ up
    }
    return (int) lo;                                 //@ done
  }

  static boolean enough(int[] helpers, int[] rooms, long time) {
    int r = 0;
    for (int h : helpers) {
      long gap = h - rooms[r];                       //@ gap
      if (gap > time) return false;                  //@ stuck
      long reach = h + time;                         //@ free
      if (gap > 0) {
        reach = h + Math.max(time - 2 * gap, (time - gap) / 2);   //@ turn
      }
      while (rooms[r] <= reach) {                    //@ visit
        if (++r == rooms.length) return true;
      }
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool enough(const vector<int>& helpers, const vector<int>& rooms, long long time) {
  size_t r = 0;
  for (int h : helpers) {
    long long gap = h - rooms[r];                    //@ gap
    if (gap > time) return false;                    //@ stuck
    long long reach = h + time;                      //@ free
    if (gap > 0) {
      reach = h + max(time - 2 * gap, (time - gap) / 2);   //@ turn
    }
    while (rooms[r] <= reach) {                      //@ visit
      if (++r == rooms.size()) return true;
    }
  }
  return false;
}

int allVisited(const vector<int>& helpers, const vector<int>& rooms) {
  long long start = min(helpers[0], rooms[0]);
  long long end = max(helpers.back(), rooms.back());
  long long lo = 0, hi = 2 * (end - start);          //@ begin
  while (lo < hi) {
    long long guess = (lo + hi) / 2;                 //@ guess
    if (enough(helpers, rooms, guess)) hi = guess;   //@ down
    else lo = guess + 1;                             //@ up
  }
  return lo;                                         //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives each room to the nearest helper',
      js: `
function allVisited(helpers, rooms) {
  const first = new Map(), last = new Map();
  let i = 0;
  for (const room of rooms) {
    while (i + 1 < helpers.length && (helpers[i + 1] === helpers[i] || Math.abs(helpers[i + 1] - room) < Math.abs(helpers[i] - room))) i++;
    if (!first.has(i)) first.set(i, room);
    last.set(i, room);
  }
  let answer = 0;
  for (const [k, a] of first) {
    const left = Math.max(0, helpers[k] - a), right = Math.max(0, last.get(k) - helpers[k]);
    answer = Math.max(answer, left + right + Math.min(left, right));
  }
  return answer;
}
`,
    },
    {
      name: 'Always goes left first',
      js: `
function allVisited(helpers, rooms) {
  const enough = (time) => {
    let r = 0;
    for (const h of helpers) {
      const gap = Math.max(0, h - rooms[r]);
      if (gap > time) return false;
      const reach = Math.max(h + time - 2 * gap, h - gap);
      while (rooms[r] <= reach) if (++r === rooms.length) return true;
    }
    return false;
  };
  let lo = 0, hi = 3 * (Math.max(helpers[helpers.length - 1], rooms[rooms.length - 1]) - Math.min(helpers[0], rooms[0]));
  while (lo < hi) { const g = Math.floor((lo + hi) / 2); if (enough(g)) hi = g; else lo = g + 1; }
  return lo;
}
`,
    },
    {
      name: 'Always goes right first',
      js: `
function allVisited(helpers, rooms) {
  const enough = (time) => {
    let r = 0;
    for (const h of helpers) {
      const gap = h - rooms[r];
      if (gap > time) return false;
      const reach = gap > 0 ? h + Math.floor((time - gap) / 2) : h + time;
      while (rooms[r] <= reach) if (++r === rooms.length) return true;
    }
    return false;
  };
  let lo = 0, hi = 3 * (Math.max(helpers[helpers.length - 1], rooms[rooms.length - 1]) - Math.min(helpers[0], rooms[0]));
  while (lo < hi) { const g = Math.floor((lo + hi) / 2); if (enough(g)) hi = g; else lo = g + 1; }
  return lo;
}
`,
    },
    {
      name: 'Forgets the way back',
      js: `
function allVisited(helpers, rooms) {
  let i = 0, answer = 0;
  for (const room of rooms) {
    while (i + 1 < helpers.length && Math.abs(helpers[i + 1] - room) <= Math.abs(helpers[i] - room)) i++;
    answer = Math.max(answer, Math.abs(helpers[i] - room));
  }
  return answer;
}
`,
    },
    {
      name: 'Rounds half a step up',
      js: `
function allVisited(helpers, rooms) {
  const enough = (time) => {
    let r = 0;
    for (const h of helpers) {
      const gap = h - rooms[r];
      if (gap > time) return false;
      const reach = gap > 0 ? h + Math.max(time - 2 * gap, Math.round((time - gap) / 2)) : h + time;
      while (rooms[r] <= reach) if (++r === rooms.length) return true;
    }
    return false;
  };
  let lo = 0, hi = 2 * (Math.max(helpers[helpers.length - 1], rooms[rooms.length - 1]) - Math.min(helpers[0], rooms[0]));
  while (lo < hi) { const g = Math.floor((lo + hi) / 2); if (enough(g)) hi = g; else lo = g + 1; }
  return lo;
}
`,
    },
    {
      name: 'Ends the search at the length of the corridor',
      js: `
function allVisited(helpers, rooms) {
  const enough = (time) => {
    let r = 0;
    for (const h of helpers) {
      const gap = h - rooms[r];
      if (gap > time) return false;
      const reach = gap > 0 ? h + Math.max(time - 2 * gap, Math.floor((time - gap) / 2)) : h + time;
      while (rooms[r] <= reach) if (++r === rooms.length) return true;
    }
    return false;
  };
  let lo = 0, hi = Math.max(helpers[helpers.length - 1], rooms[rooms.length - 1]) - Math.min(helpers[0], rooms[0]);
  while (lo < hi) { const g = Math.floor((lo + hi) / 2); if (enough(g)) hi = g; else lo = g + 1; }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving each room to the nearest helper', text: 'Near is not the same as free. The helper at 4 is closest to room 7, but he has to go to 0 as well. It is faster if the one from 11 comes over.', wrong: 'Gives each room to the nearest helper', shows: { helpers: [4, 11], rooms: [0, 7, 12] } },
    { title: 'Knowing only one way to turn', text: 'A helper with rooms on both sides walks one of the two sides twice. That should be the shorter one, and which side it is can differ from helper to helper.', wrong: 'Always goes left first', shows: { helpers: [10], rooms: [0, 1, 11] } },
    { title: 'Forgetting the way back', text: 'In 7 seconds a helper cannot be 7 places to the left and also 7 places to the right. Only without rooms on his left does he have the whole time for the right side.', wrong: 'Forgets the way back', shows: { helpers: [7, 19], rooms: [0, 1, 7, 13, 21, 22] } },
    { title: 'Rounding half a step up', text: 'If 3 seconds are left for going right and coming back, he gets one place far and not two. Rooms lie on whole places, so round down.', wrong: 'Rounds half a step up', shows: { helpers: [7], rooms: [3, 4, 9] } },
    { title: 'A top end that is too low', text: 'The length of the corridor is not always enough. A helper in the middle walks one half twice, which makes one and a half times the length.', wrong: 'Ends the search at the length of the corridor', shows: { helpers: [50], rooms: [10, 90] } },
  ],
  questions: [
    { q: 'Why can the helper farthest to the left not leave the first room to somebody else?', a: 'He can, but it never helps. Whoever else goes there has a longer way and passes his place. Then the two can swap their tasks, and nobody finishes later.' },
    { q: 'Why are two ways to turn enough?', a: 'He has to reach one place on the left and one on the right. Turning more often only repeats a part of the way. So he goes to one end first and then to the other.' },
    { q: 'Why is twice the length always enough?', a: 'Even a single helper can go to one end, which takes at most the whole length, and then to the other end.' },
    { q: 'What if each helper has a speed of his own?', a: 'Then the order from left to right no longer settles who takes what, as a fast one may better serve both sides. For small numbers the table still works, with each way divided by the speed.' },
    { q: 'What if the lists are not in order?', a: 'Sort both first. Sorting 100,000 places costs less than the walks that follow.' },
  ],
  related: ['match-sizes-to-wishes', 'largest-distance-between-k-places', 'raise-the-weakest-place-with-k-new-lamps', 'split-a-list-so-the-largest-part-is-small'],
}
