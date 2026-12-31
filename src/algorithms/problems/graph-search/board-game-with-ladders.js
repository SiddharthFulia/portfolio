const WIDE = 6
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const aNumber = (k) => (/^8|^1[18]$/.test(k) ? `an ${k}` : `a ${k}`)
const throwsOf = (k) => (k === 1 ? '1 throw' : `${k} throws`)
// The way over the board: from the lowest row upwards, one row to the right, the next one to the left
const spot = (n, field) => {
  const wide = Math.min(n, WIDE), row = Math.floor(field / wide)
  return [Math.ceil(n / wide) - 1 - row, row % 2 ? wide - 1 - (field % wide) : field % wide]
}
const boardOf = (n, text) => {
  const rows = Array.from({ length: Math.ceil(n / Math.min(n, WIDE)) }, () => Array(Math.min(n, WIDE)).fill(''))
  for (const field of upTo(n)) { const [r, c] = spot(n, field); rows[r][c] = text(field) }
  return rows
}
const board = (jumps, tone = {}, taken = []) => {
  const n = jumps.length
  return { rows: boardOf(n, (f) => (jumps[f] === f ? f : `${f}→${jumps[f]}`)), tone: Object.fromEntries(Object.entries(tone).map(([k, fields]) => [k, fields.map((f) => spot(n, f))])), arrows: taken.map((f) => [spot(n, f), spot(n, jumps[f])]) }
}
const counts = (best, tone = {}) => {
  const n = best.length
  return { rows: boardOf(n, (f) => (best[f] === Infinity ? '' : best[f])), tone: Object.fromEntries(Object.entries(tone).map(([k, fields]) => [k, fields.map((f) => spot(n, f))])) }
}
const reach = (jumps, field) => upTo(6).map((d) => field + d + 1).filter((f) => f < jumps.length)
// A board without anything on it but these ladders and slides
const plain = (n, pairs) => { const jumps = upTo(n); for (const [a, b] of pairs) jumps[a] = b; return jumps }
// Two halves, and in each of them landings with six ladders or slides behind them. The only way leads up and down between the halves.
const zigzag = (n) => {
  const parts = Math.floor((n - 1) / 7), jumps = upTo(n)
  if (parts < 2) return jumps
  const order = []
  for (let a = 0, b = parts - 1; a <= b; a++, b--) order.push(a, ...(b > a ? [b] : []))
  order.forEach((part, k) => { for (let d = 1; d <= 6; d++) jumps[7 * part + d] = 7 * part; jumps[7 * part + 1 + (k % 6)] = k + 1 < order.length ? 7 * order[k + 1] : n - 1 })
  return jumps
}

export default {
  rank: 443,
  title: 'A board game with ladders and slides',
  known: ['breadth-first search'],
  also: ['snakes and ladders', 'chutes and ladders'],
  level: 'medium',
  tags: ['breadth-first search', 'graph', 'queue'],
  topics: ['graph-traversal', 'graphs', 'queues'],
  about: 'Suppose the die always shows what you wish for. With how few throws do you get to the last field, and which ladder is better left alone?',

  task: [
    'A board has the fields `0` to `n - 1`. You stand on field 0 and want to get to field `n - 1`. With each throw of the die you go 1 to 6 fields ahead, and since you are a lucky person, you may choose the number.',
    '`jumps[i]` says what happens when you land on field `i`. If it is another field, a ladder or a slide begins here and takes you there at once. If it is `i` itself, nothing happens and you stay. Each throw takes you over **one** ladder or slide at most: where it ends you stop, even if another one begins there.',
    'Return the fewest throws to the last field, or -1 if you can never get there. Nothing begins on the first and on the last field.',
  ],
  call: {
    name: 'fewestThrows',
    takes: { jumps: { type: 'int[]', label: 'Where each field leads', min: 0, max: 1999, least: 2, upTo: 2000, most: 36 } },
    gives: 'int',
    valid({ jumps }) {
      const n = jumps.length, off = jumps.findIndex((to) => to >= n)
      if (off >= 0) return `With ${n} fields the last one is ${n - 1}, so field ${off} cannot lead to ${jumps[off]}.`
      if (jumps[0] !== 0 || jumps[n - 1] !== n - 1) return `Nothing begins on the first and the last field: the list starts with 0 and ends with ${n - 1}.`
    },
  },
  examples: [
    { in: { jumps: plain(30, [[3, 8], [8, 27], [14, 6], [28, 20]]) }, out: 3, why: 'Go 2 fields, then 6: you land on 8 and climb to 27. One more throw takes you to 29. Whoever takes the ladder on field 3 stops on 8 and needs longer.' },
    { in: { jumps: [0, 0, 0, 0, 0, 0, 0, 7, 8] }, out: -1, why: 'Fields 1 to 6 all have a slide back to field 0, and no throw takes you over all six. So you never get away.' },
    { in: { jumps: [0, 1, 2, 3, 4, 5, 6, 7] }, out: 2, why: 'There are no ladders and no slides. The goal is 7 fields away, one more than a single throw can do.' },
  ],
  limits: [
    { is: '2 to 2,000 fields', so: 'From each field there are only six throws. So there are at most 12,000 different moves, however many rows of throws there may be.' },
    { is: 'A slide may be the only way to go on', met: ({ jumps }) => jumps.length === 22 && jumps.some((to, i) => to && to < i) },
  ],
  hints: [
    'The highest field after a throw is not always the best one. What do you miss if you always take the ladder you can get?',
    'Which fields can you stand on after exactly one throw? And which new ones after two, if you go on from each of those?',
    'Go through the fields in the order in which you can reach them, with a queue. For each of them look at six landings, and go on from the place where the ladder or slide ends.',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'the board, 3→8: from field 3 you go on to 8', look: 'table' } },
    *steps({ jumps }) {
      const draw = (say, tone, taken) => ({ say, board: board(jumps, tone, taken) })
      yield draw('You start on field 0, down on the left. The way goes right, then up and back to the left, and so on to 29.', { now: [0], good: [29] })
      yield draw('Two ladders go up: from 3 to 8 and from 8 to 27. Two slides go down: from 14 to 6 and from 28 to 20.', { pair: [3, 8, 14, 28] }, [3, 8, 14, 28])
      yield draw('You choose the number on the die. From 0 you can land on 1 to 6. On 3 the ladder takes you to 8.', { now: [0], pair: [1, 2, 3, 4, 5, 6, 8] }, [3])
      yield draw('Now you stand on 8, at the foot of the long ladder. But you came by a ladder, so you stop here: one per throw.', { now: [8], bad: [27] })
      yield draw('Better: throw a 2 and stand on field 2. That looks worse than 8.', { now: [2], kept: [0] })
      yield draw('But now a 6 takes you to 8 by the die. You land there, so you climb to 27.', { now: [27], kept: [0, 2], pair: [8] }, [8])
      yield draw('A 2 takes you to the last field. That makes 3 throws, and there is no shorter way. Return 3.', { good: [29], kept: [0, 2, 27] })
    },
  },
  cases: [
    { name: 'Two fields', in: { jumps: [0, 1] } },
    { name: 'The goal is six fields away', in: { jumps: [0, 1, 2, 3, 4, 5, 6] } },
    { name: 'A ladder right to the goal', in: { jumps: plain(20, [[4, 19]]) } },
    { name: 'A slide where the ladder ends', in: { jumps: plain(16, [[5, 12], [12, 1], [13, 2]]) } },
    { name: 'Two ladders in a row', in: { jumps: plain(18, [[2, 9], [9, 17]]) } },
    { name: 'Two ladders within one throw', in: { jumps: plain(14, [[2, 6], [6, 11]]) } },
    { name: 'A short ladder after a longer one', in: { jumps: plain(10, [[3, 7], [7, 8]]) } },
    { name: 'Down a slide to get on', in: { jumps: zigzag(22) } },
    { name: 'Slides that go round in a circle', in: { jumps: [0, 4, 5, 1, 2, 1, 3, 1, 8, 9] } },
    { name: 'A long board with nothing on it', in: { jumps: upTo(100) } },
  ],
  large: [200, 2000],
  random(r, n) {
    const size = n || r.int(2, 24), often = r.pick([0.1, 0.25, 0.45]), far = r.pick([8, 20, size])
    return { jumps: upTo(size).map((i) => (i && i < size - 1 && r.chance(often) ? r.int(Math.max(0, i - far), Math.min(size - 1, i + (r.chance(0.5) ? far : 0))) : i)) }
  },
  worst: (n) => ({ jumps: zigzag(Math.max(2, n)) }),

  approaches: [
    {
      id: 'improve-until-nothing-changes',
      name: 'Improve the numbers until nothing changes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A round looks at 6 throws from each of the n fields. With ladders and slides that lead up and down in turn, it can take about n / 14 rounds until the last number is right.',
      idea: [
        'Write a number on each field: the fewest throws with which you have reached it so far. Field 0 gets a 0, all others are still empty.',
        'Then go through the fields from the first to the last and try the six throws from each. If you arrive somewhere with fewer throws than the number there says, correct it.',
        'One round is not always enough. A slide leads back to a field you have dealt with already, and its better number has to be passed on too. So repeat the round until nothing changes any more.',
      ],
      right: 'A number is only written when there is a way with this many throws, so it is never too small. After the first round all fields that are one throw away are right, after the second all that are two throws away, and so on. When a round changes nothing, no throw leads to a better number anywhere, so all are right.',
      use: 'When you do not want to think about the order. It also works if the throws cost different amounts, which the rings of the other way cannot do.',
      views: { board: { type: 'grid', label: 'the board, with ladders and slides', look: 'table' }, best: { type: 'grid', label: 'the same board: fewest throws so far', look: 'table' } },
      *steps({ jumps }) {
        const n = jumps.length, best = Array(n).fill(Infinity)
        best[0] = 0
        let round = 0, changed = true, idle = []
        const quiet = () => (idle.length ? `Field${idle.length > 1 ? 's' : ''} ${idle.length > 2 ? `${idle[0]} to ${idle.at(-1)}` : list(idle)} change${idle.length > 1 ? '' : 's'} nothing. ` : '')
        yield { at: 'begin', say: `Wanted are the fewest throws to field ${n - 1}. You stand on field 0 without a throw, so it gets a 0.`, vars: { round }, board: board(jumps, { now: [0] }), best: counts(best, { now: [0] }) }
        while (changed) {
          changed = false
          round++
          idle = []
          for (const field of upTo(n)) {
            const fresh = [], better = [], taken = []
            for (const land of best[field] < Infinity ? reach(jumps, field) : []) {
              const end = jumps[land]
              if (best[field] + 1 >= best[end]) continue
              ;(best[end] === Infinity ? fresh : better).push(end)
              if (end !== land) taken.push(land)
              best[end] = best[field] + 1
            }
            if (!fresh.length && !better.length) { idle.push(field); continue }
            changed = true
            const k = best[field] + 1
            const news = [fresh.length && `${list(fresh)} get${fresh.length > 1 ? '' : 's'} ${aNumber(k)}`, better.length && `${list(better)} improve${better.length > 1 ? '' : 's'} to ${k}`].filter(Boolean).join(', ')
            yield { at: ['try', 'better'], say: `Round ${round}. ${quiet()}From ${field} with ${throwsOf(k - 1)}: ${news}.`, vars: { round }, board: board(jumps, { now: [field], pair: reach(jumps, field) }, taken), best: counts(best, { now: [field], good: fresh, pair: better }) }
            idle = []
          }
          if (idle.length === n) yield { at: 'again', say: `Round ${round} has changed nothing, so all numbers are right.`, vars: { round }, board: board(jumps), best: counts(best) }
        }
        const answer = best[n - 1] === Infinity ? -1 : best[n - 1]
        yield { at: 'end', say: answer < 0 ? `Field ${n - 1} is still empty: no row of throws leads there. Return -1.` : `Field ${n - 1} says ${answer}, so return ${answer}.`, vars: { round }, board: board(jumps, answer < 0 ? { bad: [n - 1] } : { good: [n - 1] }), best: counts(best, answer < 0 ? { bad: [n - 1] } : { good: [n - 1] }) }
        return answer
      },
      code: {
        python: `
def fewest_throws(jumps):
    n = len(jumps)
    best = [float("inf")] * n
    best[0] = 0                                #@ begin
    changed = True
    while changed:                             #@ again
        changed = False
        for field in range(n):
            for land in range(field + 1, min(field + 7, n)):       #@ try
                end = jumps[land]              #@ try
                if best[field] + 1 < best[end]:
                    best[end] = best[field] + 1          #@ better
                    changed = True
    return -1 if best[n - 1] == float("inf") else best[n - 1]      #@ end
`,
        js: `
function fewestThrows(jumps) {
  const n = jumps.length, best = Array(n).fill(Infinity);
  best[0] = 0;                                 //@ begin
  let changed = true;
  while (changed) {                            //@ again
    changed = false;
    for (let field = 0; field < n; field++) {
      for (let land = field + 1; land <= field + 6 && land < n; land++) {     //@ try
        const end = jumps[land];               //@ try
        if (best[field] + 1 < best[end]) {
          best[end] = best[field] + 1;         //@ better
          changed = true;
        }
      }
    }
  }
  return best[n - 1] === Infinity ? -1 : best[n - 1];    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestThrows(int[] jumps) {
    int n = jumps.length, never = 1_000_000;
    int[] best = new int[n];
    Arrays.fill(best, never);
    best[0] = 0;                               //@ begin
    boolean changed = true;
    while (changed) {                          //@ again
      changed = false;
      for (int field = 0; field < n; field++) {
        for (int land = field + 1; land <= field + 6 && land < n; land++) {   //@ try
          int end = jumps[land];               //@ try
          if (best[field] + 1 < best[end]) {
            best[end] = best[field] + 1;       //@ better
            changed = true;
          }
        }
      }
    }
    return best[n - 1] >= never ? -1 : best[n - 1];      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestThrows(const vector<int>& jumps) {
  int n = jumps.size(), never = 1000000;
  vector<int> best(n, never);
  best[0] = 0;                                 //@ begin
  bool changed = true;
  while (changed) {                            //@ again
    changed = false;
    for (int field = 0; field < n; field++) {
      for (int land = field + 1; land <= field + 6 && land < n; land++) {     //@ try
        int end = jumps[land];                 //@ try
        if (best[field] + 1 < best[end]) {
          best[end] = best[field] + 1;         //@ better
          changed = true;
        }
      }
    }
  }
  return best[n - 1] >= never ? -1 : best[n - 1];        //@ end
}
`,
      },
    },
    {
      id: 'rings-from-the-start',
      name: 'Go outwards in rings, throw by throw',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each of the n fields is taken from the queue at most once, and there are 6 throws from it. So there are never more than 6 · n moves to look at.',
      idea: [
        'All throws count the same. So the fields can be sorted by the number of throws: first all you can reach with one, then the new ones that need two, and so on. That is a breadth-first search, and the board is its graph.',
        'A queue does the sorting by itself. Take the first field from it, try the six landings and follow the ladder or slide if there is one. An end that has no number yet gets one more than the current field and goes to the back of the queue.',
        'A field that has a number keeps it. As soon as the last field gets its number, you are done.',
      ],
      right: 'The fields leave the queue in the order of their throws. So when a field gets its number, no field with fewer throws is still waiting that could lead there. The first number is the smallest one and never has to be corrected. The queue holds only places where you really stand after a throw, that is why the foot of a ladder is not one of them.',
      use: 'The usual choice, here and always when each step costs the same and the fewest steps are wanted.',
      views: { board: { type: 'grid', label: 'the board, with ladders and slides', look: 'table' }, best: { type: 'grid', label: 'the same board: fewest throws', look: 'table' }, queue: { type: 'row', label: 'the queue of fields', index: false } },
      *steps({ jumps }) {
        const n = jumps.length, best = Array(n).fill(Infinity), queue = [0], done = []
        best[0] = 0
        const draw = (at, say, tone, numbers, taken) => ({ at, say, board: board(jumps, tone, taken), best: counts(best, { kept: done, ...numbers }), queue: { cells: queue.slice(done.length + (at === 'begin' ? 0 : 1)), tone: {} } })
        yield draw('begin', `Wanted are the fewest throws to field ${n - 1}. Field 0 needs none. It is the first one in the queue.`, { now: [0] }, { now: [0] })
        for (const field of queue) {
          const fresh = [], taken = [], k = best[field] + 1
          for (const land of reach(jumps, field)) {
            const end = jumps[land]
            if (best[end] < Infinity) continue
            best[end] = k
            fresh.push(end)
            if (end !== land) taken.push(land)
            if (end === n - 1) {
              yield draw(['take', 'found'], `Take ${field}, reached with ${throwsOf(k - 1)}. One more ${end === land ? 'takes' : `lands on ${land} and takes`} you to the last field: ${k}. Return ${k}.`, { now: [field], good: [end] }, { now: [field], good: [end] }, end === land ? [] : [land])
              return k
            }
            queue.push(end)
          }
          const text = taken.length ? ` ${taken.length > 2 ? `${taken.length} landings lead on by a ladder or slide` : taken.map((f) => `${f} leads on to ${jumps[f]}`).join(', ')}.` : ''
          yield draw(['take', ...(fresh.length ? ['new'] : [])], `Take ${field}, reached with ${throwsOf(k - 1)}.${text} ${fresh.length ? `New: ${list(fresh)} get${fresh.length > 1 ? '' : 's'} ${aNumber(k)}.` : 'All places you can get to from here have a number already.'}`, { now: [field], pair: reach(jumps, field) }, { now: [field], good: fresh }, taken)
          done.push(field)
        }
        yield { at: 'never', say: `The queue is empty and field ${n - 1} has no number. You can never get there: -1.`, board: board(jumps, { bad: [n - 1] }), best: counts(best, { kept: done, bad: [n - 1] }), queue: { cells: [], tone: {} } }
        return -1
      },
      code: {
        python: `
from collections import deque

def fewest_throws(jumps):
    n = len(jumps)
    best = [-1] * n
    best[0] = 0                                #@ begin
    queue = deque([0])                         #@ begin
    while queue:
        field = queue.popleft()                #@ take
        for land in range(field + 1, min(field + 7, n)):
            end = jumps[land]                  #@ take
            if best[end] < 0:
                best[end] = best[field] + 1    #@ new
                if end == n - 1:               #@ found
                    return best[end]           #@ found
                queue.append(end)              #@ new
    return -1                                  #@ never
`,
        js: `
function fewestThrows(jumps) {
  const n = jumps.length, best = Array(n).fill(-1);
  best[0] = 0;                                 //@ begin
  const queue = [0];                           //@ begin
  for (const field of queue) {                 //@ take
    for (let land = field + 1; land <= field + 6 && land < n; land++) {
      const end = jumps[land];                 //@ take
      if (best[end] < 0) {
        best[end] = best[field] + 1;           //@ new
        if (end === n - 1) return best[end];   //@ found
        queue.push(end);                       //@ new
      }
    }
  }
  return -1;                                   //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestThrows(int[] jumps) {
    int n = jumps.length;
    int[] best = new int[n];
    Arrays.fill(best, -1);
    best[0] = 0;                               //@ begin
    Deque<Integer> queue = new ArrayDeque<>();
    queue.add(0);                              //@ begin
    while (!queue.isEmpty()) {
      int field = queue.poll();                //@ take
      for (int land = field + 1; land <= field + 6 && land < n; land++) {
        int end = jumps[land];                 //@ take
        if (best[end] < 0) {
          best[end] = best[field] + 1;         //@ new
          if (end == n - 1) return best[end];  //@ found
          queue.add(end);                      //@ new
        }
      }
    }
    return -1;                                 //@ never
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

int fewestThrows(const vector<int>& jumps) {
  int n = jumps.size();
  vector<int> best(n, -1);
  best[0] = 0;                                 //@ begin
  queue<int> line;
  line.push(0);                                //@ begin
  while (!line.empty()) {
    int field = line.front();                  //@ take
    line.pop();
    for (int land = field + 1; land <= field + 6 && land < n; land++) {
      int end = jumps[land];                   //@ take
      if (best[end] < 0) {
        best[end] = best[field] + 1;           //@ new
        if (end == n - 1) return best[end];    //@ found
        line.push(end);                        //@ new
      }
    }
  }
  return -1;                                   //@ never
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always goes to the highest field it can get',
      js: `
function fewestThrows(jumps) {
  const goal = jumps.length - 1;
  let field = 0, throws = 0;
  while (field < goal) {
    const next = Math.max(...jumps.slice(field + 1, field + 7));
    if (next <= field) return -1;
    field = next;
    throws++;
  }
  return throws;
}
`,
    },
    {
      name: 'Climbs the next ladder in the same throw',
      js: `
function fewestThrows(jumps) {
  const n = jumps.length, best = Array(n).fill(-1), queue = [0];
  best[0] = 0;
  for (const field of queue) for (let land = field + 1; land <= field + 6 && land < n; land++) {
    let end = land;
    for (let k = 0; k < n && jumps[end] !== end; k++) end = jumps[end];
    if (best[end] < 0) { best[end] = best[field] + 1; queue.push(end); }
  }
  return best[n - 1];
}
`,
    },
    {
      name: 'Never uses a slide',
      js: `
function fewestThrows(jumps) {
  const n = jumps.length, best = Array(n).fill(-1), queue = [0];
  best[0] = 0;
  for (const field of queue) for (let land = field + 1; land <= field + 6 && land < n; land++) {
    const end = jumps[land];
    if (end >= land && best[end] < 0) { best[end] = best[field] + 1; queue.push(end); }
  }
  return best[n - 1];
}
`,
    },
    {
      name: 'May stay at the foot of a ladder or slide',
      js: `
function fewestThrows(jumps) {
  const n = jumps.length, best = Array(n).fill(-1), queue = [0];
  best[0] = 0;
  for (const field of queue) for (let land = field + 1; land <= field + 6 && land < n; land++) {
    for (const end of [land, jumps[land]]) if (best[end] < 0) { best[end] = best[field] + 1; queue.push(end); }
  }
  return best[n - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking every ladder you can get', text: 'A ladder can take you past the foot of a much longer one. What looks best now may cost throws later. Only looking at all fields in the order of their throws is safe.', wrong: 'Always goes to the highest field it can get', shows: { jumps: plain(18, [[2, 9], [9, 17]]) } },
    { title: 'Riding on in the same throw', text: 'If a ladder ends where another one begins, you stop there. The next throw takes you away from it, not up it. In the code: look into `jumps` once per throw, not in a loop.', wrong: 'Climbs the next ladder in the same throw', shows: { jumps: plain(18, [[4, 9], [9, 17]]) } },
    { title: 'Leaving out the slides', text: 'Going down looks like a loss. But a slide can take you to the only place from which a ladder leads on. So treat ladders and slides alike.', wrong: 'Never uses a slide', shows: { jumps: zigzag(22) } },
    { title: 'Entering the foot into the queue', text: 'You never stand on a field whose ladder or slide you have just taken. So the place where it ends goes into the queue, not the field where the die took you. Do not mark that field as seen either: another ladder may end there.', wrong: 'May stay at the foot of a ladder or slide', shows: { jumps: [0, 0, 0, 0, 0, 0, 0, 7] } },
  ],
  questions: [
    { q: 'How is this a graph?', a: 'Each field is a point, and each of the six throws an arrow to the place where you end up. Ladders and slides only bend an arrow to another point. After that it is the plain question for the shortest way.' },
    { q: 'Can the program run round in circles?', a: 'No, though the slides may do so. A field that has a number is never entered into the queue again, so there are at most n turns.' },
    { q: 'How do I find out which numbers to throw?', a: 'Write down for each field from which one you came. From the last field go back along these notes to field 0 and turn the list round. The difference to the landing field is the number on the die.' },
    { q: 'What if the real board numbers its fields to and fro?', a: 'Then turn row and column into the field number first, with one small function. The search does not need to know what the board looks like.' },
    { q: 'And if the die is a real one that I cannot choose?', a: 'Then you ask how many throws it takes on average. That is a different problem: each field gets the average of the six fields behind it plus one, and because of the slides that is a system of equations.' },
  ],
  related: ['walk-a-graph-in-rings', 'fewest-links-between-two-points', 'fewest-jumps-to-the-end', 'word-ladder'],
}
