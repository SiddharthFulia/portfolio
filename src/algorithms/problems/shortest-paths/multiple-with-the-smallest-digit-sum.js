const beadsOf = (k) => (k === 1 ? '1 bead' : `${k} beads`)
const spaced = (s) => String(s).replace(/\B(?=(\d{3})+$)/g, ',')
// How many zeros one can write behind a 1 until the remainder 1 comes back. For a prime p it is at most p - 1.
const ring = (p) => { let x = 10 % p, k = 1; while (x > 1) { x = (x * 10) % p; k++ } return x === 1 ? k : 0 }
const isPrime = (p) => { for (let d = 2; d * d <= p; d++) if (p % d === 0) return false; return p > 1 }
// The largest prime up to n for which the zeros lead through all remainders
const longRing = (n) => { for (let p = Math.max(7, n); p > 7; p--) if (isPrime(p) && ring(p) === p - 1) return p; return 7 }
// The frame with its rows from above, each with as many beads as the digit says
const frame = (x, tone) => { const digits = [...String(x).padStart(4, '0')].map(Number); return { rows: digits.map((digit) => Array.from({ length: 7 }, (_, i) => (i < digit ? '●' : ''))), left: ['1000', '100', '10', '1'], tone: { [tone]: digits.flatMap((digit, row) => Array.from({ length: digit }, (_, i) => [row, i])) } } }
// The remainders that are reached, with their beads
const counts = (beads) => beads.map((count, r) => [r, count]).filter((pair) => pair[1] < Infinity)
// The best solution with some lines changed, for the wrong answers
const changed = ({ free = 'if (beads[r] < beads[up]) { beads[up] = beads[r]; line.unshift(up); }', more = 'beads[r] + 1 < beads[next]' }) => `
function fewestBeads(m) {
  const beads = Array(m).fill(Infinity), line = [1];
  beads[1] = 1;
  while (line.length) {
    const r = line.shift(), up = (r * 10) % m, next = (r + 1) % m;
    if (r === 0) return beads[0];
    ${free}
    if (${more}) { beads[next] = beads[r] + 1; line.push(next); }
  }
}
`

export default {
  rank: 16011,
  title: 'Multiple with the smallest digit sum',
  known: ['0-1 BFS'],
  also: ['zero-one breadth-first search over remainders', 'smallest digit sum of a multiple', 'shortest path modulo m'],
  level: 'hard',
  sections: ['number-theory', 'graph-search'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['breadth-first search', 'shortest path', 'remainders'],
  topics: ['graph-traversal', 'dijkstra-bellman'],
  about: 'Show a multiple of m on a counting frame with as few beads as possible. The number may be thousands of digits long, but its remainder is small.',

  task: [
    'A counting frame has a row for the ones, above it one for the tens, then one for the hundreds and so on, as many rows as you like. To show a number, push as many beads to the left in each row as the digit there says. For 302 these are three beads for the hundreds and two for the ones, five in all.',
    'You are given a whole number `m`. You may choose which **positive** multiple of `m` the frame shows, and `m` itself is one of them. Return the fewest beads with which this is possible.',
  ],
  call: {
    name: 'fewestBeads',
    takes: { m: { type: 'int', label: 'Number m', min: 2, max: 100000, most: 19 } },
    gives: 'int',
  },
  examples: [
    { in: { m: 7 }, out: 2, why: 'The frame shows 1,001, which is 143 times 7. With one bead it can only show 1, 10, 100 and so on, and 7 divides none of them.' },
    { in: { m: 18 }, out: 9, why: 'The number 18 itself needs nine beads, and no multiple of it gets by with fewer.' },
    { in: { m: 16 }, out: 1, why: 'The number 10,000 is 625 times 16, and it needs a single bead.' },
  ],
  limits: [
    { is: 'm is between 2 and 100,000', so: 'There are at most 100,000 remainders, however long the numbers get. The multiple itself can have tens of thousands of digits, so it fits into no type of number.' },
  ],
  hints: [
    'Going through the multiples of m does not work, as the best one can be enormous. What about a number do you have to know in order to tell whether m divides it?',
    'Build the number on the frame. There are two moves: push one more bead in the row of ones, or shift everything up by one row. What does each cost, and what does it do to the remainder?',
    'So the remainders are places, and the moves are roads with cost 1 or 0. You look for the cheapest way from remainder 1 to remainder 0. What can you do with free roads that saves you the heap?',
  ],
  asks: {
    views: { shown: { type: 'grid', label: 'the frame, one row for each digit' } },
    *steps() {
      yield { say: 'Here m is 7. The number 7 itself needs seven beads in the row of ones.', shown: frame(7, 'now') }
      yield { say: 'For 14 it is one bead for the ten and four for the ones, five in all.', shown: frame(14, 'now') }
      yield { say: 'For 21 three beads are enough. Is there a multiple with only two?', shown: frame(21, 'now') }
      yield { say: 'One bead shows 1, 10, 100, 1,000 and so on. None of them is a multiple of 7.', shown: frame(100, 'bad') }
      yield { say: 'The number 1,001 is 143 times 7, and it needs two beads. So the answer is 2.', shown: frame(1001, 'good') }
    },
  },
  hidden: [
    { name: 'The smallest m', in: { m: 2 }, breaks: 'Counting the beads of m itself. The 2 needs two of them, but the 10 is a multiple, too, and needs one.', catches: ['Counts the beads of m itself'] },
    { name: 'Nine for every multiple', in: { m: 9 }, breaks: 'Waiting for a shift that leads somewhere. For 9 a shift never changes the remainder, and only new beads lead on.' },
    { name: 'Shifting costs nothing', in: { m: 125 }, breaks: 'Paying for each shift as for a bead. The number 1,000 needs one bead, not four.', catches: ['Pays for each shift'] },
    { name: 'A hundred trillion and one', in: { m: 29 }, breaks: 'Looking through the first multiples only. The best one is 100,000,000,000,001, far behind the first thousand.', catches: ['Looks through the first 1,000 multiples'] },
    { name: 'Fewer moves, but more beads', in: { m: 28 }, breaks: 'Searching by the number of moves. It finds 2,100 first, with three beads. But 100,100 needs only two.', catches: ['Puts shifts at the back of the line'] },
    { name: 'Found again with fewer beads', in: { m: 23 }, breaks: 'Keeping the first count for each remainder. Some are reached with a new bead first and later, over free shifts, with fewer.', catches: ['Keeps the first count for each remainder'] },
    { name: 'A long row of zeros', in: { m: 47 }, breaks: 'Stopping after a few rounds. The best number is a 1, then 22 zeros, and a 1.', catches: ['Stops after five rounds'] },
    { name: 'Nine in two rows', in: { m: 99 }, breaks: 'Paying for the shift between the two rows. Each multiple of 99 needs 18 beads, not 19.', catches: ['Pays for each shift'] },
    { name: 'Largest size, one bead', size: 100000, make: (r, n) => ({ m: Math.max(10, 10 ** (String(n).length - 1)) }), want: () => 1, breaks: 'Paying for each shift as for a bead. It takes five of them from 1 to 100,000.', catches: ['Pays for each shift'] },
    { name: 'Largest size, nine in each row', size: 100000, make: (r, n) => ({ m: Math.max(9, 10 ** (String(n).length - 1) - 1) }), want: ({ m }) => 9 * String(m).length, breaks: 'Paying for the shifts. No multiple of 99,999 needs fewer than 45 beads, and nearly all remainders are visited before.', catches: ['Pays for each shift'] },
    { name: 'Largest size, a ring of zeros', size: 100000, make: (r, n) => ({ m: longRing(n) }), want: () => 2, breaks: 'Going over all remainders in rounds. The zeros lead through 99,988 remainders one after the other, and a round follows them for a few steps only.', catches: ['rounds', 'Looks through the first 1,000 multiples'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Following a single way with all shifts first. It wanders through many remainders and collects beads on the way.', catches: ['Follows a single way'] },
  ],
  random: (r, n) => ({ m: n ? r.int(Math.max(2, n - (n >> 3)), n) : r.int(2, 19) }),
  worst: (n) => ({ m: longRing(n) }),

  approaches: [
    {
      id: 'rounds',
      name: 'Rounds over all remainders',
      time: 'O(m²)', space: 'O(m)',
      cost: 'A round looks at m remainders. When the shifts lead through all of them in one long ring, the number of rounds grows with m as well: billions of steps for 100,000.',
      idea: [
        'Whether `m` divides a number can be seen from its remainder, so forget the number and keep only that. Pushing one more bead for the ones turns remainder `r` into `(r + 1) % m`. Shifting all beads up by one row turns it into `(10 · r) % m` and needs no new bead.',
        'For each remainder, note the fewest beads known so far: 1 for the remainder 1, which is the frame with one bead, and ∞ for the others. In each round try both moves from every remainder. When a round changes nothing, the answer stands at remainder 0.',
      ],
      right: [
        'Every number can be built from its first digit on: push the beads of a digit, shift, push those of the next. So the cheapest way is never dearer than the digit sum of the best multiple.',
        'And it is never cheaper. Each push adds one bead to the count. If a row has nine already, the tenth turns them into one bead in the next row, and the frame then shows fewer beads than were counted, not more.',
      ],
      use: 'As the first version, to see the remainders as places with roads between them. For small m it is enough.',
      views: { beads: { type: 'map', label: 'remainder, and its fewest beads' }, found: { type: 'map', label: 'remainder, and a number that leaves it' } },
      *steps({ m }) {
        const beads = Array(m).fill(Infinity), found = new Map([[1, '1']])
        const draw = (at, say, vars, fresh = []) => { const tone = { now: fresh.filter((r) => r), good: fresh.filter((r) => !r) }; return { at, say, vars, beads: { pairs: counts(beads), tone }, found: { pairs: [...found].sort((a, b) => a[0] - b[0]), tone } } }
        beads[1] = 1
        yield draw('begin', `One bead shows the 1, and it leaves remainder 1. Nothing is known about the other remainders yet.`, {}, [1])
        for (let round = 1, changed = true; changed; round++) {
          const better = new Set()
          changed = false
          for (let r = 0; r < m; r++) {
            if (beads[r] === Infinity) continue
            const up = (r * 10) % m, next = (r + 1) % m
            if (beads[r] < beads[up]) { beads[up] = beads[r]; found.set(up, `${found.get(r)}0`); better.add(up); changed = true }
            if (beads[r] + 1 < beads[next]) { beads[next] = beads[r] + 1; found.set(next, String(BigInt(found.get(r)) + 1n)); better.add(next); changed = true }
          }
          yield draw(changed ? ['round', 'better'] : ['round', 'still'], changed ? `Round ${round}: both moves from every remainder. ${better.size === 1 ? `Only remainder ${[...better][0]} gets` : `${better.size} remainders get`} fewer beads. ${beads[0] === Infinity ? 'Remainder 0 is not reached yet.' : `For remainder 0 it is ${beadsOf(beads[0])} now.`}` : `Round ${round} changes nothing. All counts are final.`, { changed }, [...better])
        }
        yield draw('end', `At remainder 0 stands ${beads[0]}, for example with the number ${spaced(found.get(0))}. So the answer is ${beads[0]}.`, {}, [0])
        return beads[0]
      },
      code: {
        python: `
def fewest_beads(m):
    beads = [float("inf")] * m                       #@ begin
    beads[1] = 1                                     #@ begin
    changed = True
    while changed:
        changed = False                              #@ still
        for r in range(m):                           #@ round
            up = r * 10 % m                          #@ round
            if beads[r] < beads[up]:                 #@ round
                beads[up] = beads[r]
                changed = True                       #@ better
            more = (r + 1) % m                       #@ round
            if beads[r] + 1 < beads[more]:           #@ round
                beads[more] = beads[r] + 1
                changed = True                       #@ better
    return beads[0]                                  #@ end
`,
        js: `
function fewestBeads(m) {
  const beads = Array(m).fill(Infinity);             //@ begin
  beads[1] = 1;                                      //@ begin
  let changed = true;
  while (changed) {
    changed = false;                                 //@ still
    for (let r = 0; r < m; r++) {                    //@ round
      const up = (r * 10) % m;                       //@ round
      if (beads[r] < beads[up]) {                    //@ round
        beads[up] = beads[r];
        changed = true;                              //@ better
      }
      const more = (r + 1) % m;                      //@ round
      if (beads[r] + 1 < beads[more]) {              //@ round
        beads[more] = beads[r] + 1;
        changed = true;                              //@ better
      }
    }
  }
  return beads[0];                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBeads(int m) {
    int[] beads = new int[m];
    Arrays.fill(beads, 1_000_000);                   //@ begin
    beads[1] = 1;                                    //@ begin
    boolean changed = true;
    while (changed) {
      changed = false;                               //@ still
      for (int r = 0; r < m; r++) {                  //@ round
        int up = r * 10 % m;                         //@ round
        if (beads[r] < beads[up]) {                  //@ round
          beads[up] = beads[r];
          changed = true;                            //@ better
        }
        int more = (r + 1) % m;                      //@ round
        if (beads[r] + 1 < beads[more]) {            //@ round
          beads[more] = beads[r] + 1;
          changed = true;                            //@ better
        }
      }
    }
    return beads[0];                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestBeads(int m) {
  vector<int> beads(m, 1000000);                     //@ begin
  beads[1] = 1;                                      //@ begin
  bool changed = true;
  while (changed) {
    changed = false;                                 //@ still
    for (int r = 0; r < m; r++) {                    //@ round
      int up = r * 10 % m;                           //@ round
      if (beads[r] < beads[up]) {                    //@ round
        beads[up] = beads[r];
        changed = true;                              //@ better
      }
      int more = (r + 1) % m;                        //@ round
      if (beads[r] + 1 < beads[more]) {              //@ round
        beads[more] = beads[r] + 1;
        changed = true;                              //@ better
      }
    }
  }
  return beads[0];                                   //@ end
}
`,
      },
    },
    {
      id: 'heap',
      name: 'Nearest remainder first, with a heap',
      time: 'O(m log m)', space: 'O(m)',
      cost: 'Each remainder has two moves, so at most 200,000 entries go into the heap, and each takes up to 17 steps there.',
      idea: [
        'Remainders are places and moves are roads: one costs a bead, the other nothing. No road costs less than nothing, so the usual method for shortest ways works. Always go on from the remainder with the fewest beads.',
        'A heap holds the pairs of beads and remainder. When remainder 0 comes out of it, the count is final, and you can stop.',
      ],
      right: 'The pair on top has the fewest beads of all that are waiting. Every other way to this remainder would have to go on from one of those, and no move takes a bead away. So its count cannot get smaller any more. As in the rounds, a way counts each push, and the best multiple can be built with just its digit sum.',
      use: 'When the moves cost different amounts, for example if the digits had prices.',
      views: { beads: { type: 'map', label: 'remainder, and its fewest beads' }, heap: { type: 'heap', label: 'beads: remainder' } },
      *steps({ m }) {
        const beads = Array(m).fill(Infinity), found = new Map([[1, '1']]), heap = []
        const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
        const push = (pair) => { let i = heap.push(pair) - 1; while (i && less(heap[i], heap[(i - 1) >> 1])) { [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]; i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && less(heap[kid + 1], heap[kid])) kid++; if (kid >= heap.length || !less(heap[kid], heap[i])) break; [heap[i], heap[kid]] = [heap[kid], heap[i]]; i = kid } } return top }
        const draw = (at, say, vars, tone) => ({ at, say, vars, beads: { pairs: counts(beads), tone }, heap: { cells: heap.map(([count, r]) => `${count}: ${r}`) } })
        beads[1] = 1
        push([1, 1])
        yield draw('begin', 'One bead shows the 1, so remainder 1 goes into the heap with the count 1.', {}, { now: [1] })
        while (heap.length) {
          const [count, r] = pop()
          if (count > beads[r]) { yield draw(['take', 'old'], `On top is remainder ${r} with ${beadsOf(count)}. It was reached with ${beads[r]} in the meantime, so this entry is old.`, { count, r }, { bad: [r] }); continue }
          if (r === 0) { yield draw(['take', 'end'], `Remainder 0 is on top, with ${beadsOf(count)}. The number could be ${spaced(found.get(0))}. The answer is ${count}.`, { count, r }, { good: [0] }); return count }
          const up = (r * 10) % m, more = (r + 1) % m, gains = [], free = count < beads[up]
          if (free) { beads[up] = count; found.set(up, `${found.get(r)}0`); push([count, up]); gains.push(`Shifting leads to remainder ${up} with ${count}`) }
          const paid = count + 1 < beads[more]
          if (paid) { beads[more] = count + 1; found.set(more, String(BigInt(found.get(r)) + 1n)); push([count + 1, more]); gains.push(`${free ? 'one' : 'One'} more bead leads to ${more} with ${count + 1}`) }
          yield draw(['take', 'look', ...(free ? ['free'] : []), ...(paid ? ['paid'] : [])], `Take remainder ${r} with ${beadsOf(count)}. ${gains.length ? `${gains.join(', and ')}.` : 'Neither move gives anything new.'}`, { count, r, up, more }, { now: [r], pair: [...(free ? [up] : []), ...(paid ? [more] : [])] })
        }
        return -1
      },
      code: {
        python: `
import heapq


def fewest_beads(m):
    beads = [float("inf")] * m                       #@ begin
    beads[1] = 1                                     #@ begin
    heap = [(1, 1)]                                  #@ begin
    while heap:
        count, r = heapq.heappop(heap)               #@ take
        if count > beads[r]:
            continue                                 #@ old
        if r == 0:
            return count                             #@ end
        up, more = r * 10 % m, (r + 1) % m           #@ look
        if count < beads[up]:
            beads[up] = count                        #@ free
            heapq.heappush(heap, (count, up))        #@ free
        if count + 1 < beads[more]:
            beads[more] = count + 1                  #@ paid
            heapq.heappush(heap, (count + 1, more))  #@ paid
`,
        js: `
class Heap {
  cells = [];
  less(i, j) {
    const a = this.cells[i], b = this.cells[j];
    return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  }
  swap(i, j) { [this.cells[i], this.cells[j]] = [this.cells[j], this.cells[i]]; }
  push(pair) {
    let i = this.cells.push(pair) - 1;
    for (let up; i && this.less(i, (up = (i - 1) >> 1)); i = up) this.swap(i, up);
  }
  pop() {
    const top = this.cells[0], last = this.cells.pop();
    if (!this.cells.length) return top;
    this.cells[0] = last;
    for (let i = 0, kid; (kid = 2 * i + 1) < this.cells.length; i = kid) {
      if (kid + 1 < this.cells.length && this.less(kid + 1, kid)) kid++;
      if (!this.less(kid, i)) break;
      this.swap(i, kid);
    }
    return top;
  }
}

function fewestBeads(m) {
  const beads = Array(m).fill(Infinity);             //@ begin
  const heap = new Heap();
  beads[1] = 1;                                      //@ begin
  heap.push([1, 1]);                                 //@ begin
  while (heap.cells.length) {
    const [count, r] = heap.pop();                   //@ take
    if (count > beads[r]) continue;                  //@ old
    if (r === 0) return count;                       //@ end
    const up = (r * 10) % m, more = (r + 1) % m;     //@ look
    if (count < beads[up]) {
      beads[up] = count;                             //@ free
      heap.push([count, up]);                        //@ free
    }
    if (count + 1 < beads[more]) {
      beads[more] = count + 1;                       //@ paid
      heap.push([count + 1, more]);                  //@ paid
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBeads(int m) {
    int[] beads = new int[m];
    Arrays.fill(beads, Integer.MAX_VALUE);           //@ begin
    beads[1] = 1;                                    //@ begin
    PriorityQueue<int[]> heap =
        new PriorityQueue<>((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);
    heap.add(new int[] {1, 1});                      //@ begin
    while (!heap.isEmpty()) {
      int[] top = heap.poll();                       //@ take
      int count = top[0], r = top[1];                //@ take
      if (count > beads[r]) continue;                //@ old
      if (r == 0) return count;                      //@ end
      int up = r * 10 % m, more = (r + 1) % m;       //@ look
      if (count < beads[up]) {
        beads[up] = count;                           //@ free
        heap.add(new int[] {count, up});             //@ free
      }
      if (count + 1 < beads[more]) {
        beads[more] = count + 1;                     //@ paid
        heap.add(new int[] {count + 1, more});       //@ paid
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int fewestBeads(int m) {
  vector<int> beads(m, INT_MAX);                     //@ begin
  beads[1] = 1;                                      //@ begin
  priority_queue<pair<int, int>, vector<pair<int, int>>, greater<>> heap;
  heap.push({1, 1});                                 //@ begin
  while (!heap.empty()) {
    auto [count, r] = heap.top();                    //@ take
    heap.pop();                                      //@ take
    if (count > beads[r]) continue;                  //@ old
    if (r == 0) return count;                        //@ end
    int up = r * 10 % m, more = (r + 1) % m;         //@ look
    if (count < beads[up]) {
      beads[up] = count;                             //@ free
      heap.push({count, up});                        //@ free
    }
    if (count + 1 < beads[more]) {
      beads[more] = count + 1;                       //@ paid
      heap.push({count + 1, more});                  //@ paid
    }
  }
  return -1;
}
`,
      },
    },
    {
      id: 'free-moves-first',
      name: 'A line where free moves go to the front',
      time: 'O(m)', space: 'O(m)',
      cost: 'At most two entries for each remainder, and each is put in and taken out in one step. That is about 200,000 steps for the largest m.',
      idea: [
        'The roads cost only 0 or 1, so the counts that wait at any time differ by 1 at most. That needs no heap. A plain line is enough if it is kept in order.',
        'Take a remainder from the front. Shifting costs nothing, so the new remainder is just as near and goes to the **front**. One more bead makes it dearer by 1 than anything in front, so this one goes to the **back**.',
        'As soon as remainder 0 stands in front, its count is the answer.',
      ],
      right: [
        'The line is always sorted by beads: first those with the count k, then those with k + 1. Putting an entry with k to the front or one with k + 1 to the back keeps it so. So the front is the nearest remainder, as with a heap, and its count is final.',
        'A remainder may stand in the line twice, first with k + 1 and then, by a free shift, with k. The better entry is taken first, and the other one finds nothing left to improve.',
      ],
      use: 'Whenever each step costs either nothing or the same fixed amount: walls to break, turns to count, letters to change.',
      views: { beads: { type: 'map', label: 'remainder, and its fewest beads' }, line: { type: 'queue', label: 'line of remainders, the front first' }, found: { type: 'map', label: 'remainder, and a number that leaves it' } },
      *steps({ m }) {
        const beads = Array(m).fill(Infinity), line = [1], found = new Map([[1, '1']])
        const draw = (at, say, vars, tone) => ({ at, say, vars, beads: { pairs: counts(beads), tone }, line: { cells: [...line] }, found: { pairs: [...found].sort((a, b) => a[0] - b[0]), tone } })
        beads[1] = 1
        yield draw('begin', 'The frame with one bead shows 1. So the line begins with remainder 1.', {}, { now: [1] })
        while (line.length) {
          const r = line.shift(), count = beads[r]
          if (r === 0) { yield draw(['take', 'end'], `Remainder 0 stands in front, reached with ${beadsOf(count)}, for example by ${spaced(found.get(0))}. The answer is ${count}.`, { r }, { good: [0] }); return count }
          const up = (r * 10) % m, more = (r + 1) % m, free = count < beads[up], gains = []
          if (free) { beads[up] = count; found.set(up, `${found.get(r)}0`); line.unshift(up); gains.push(`A shift gives ${spaced(found.get(up))} with remainder ${up}, to the front`) }
          const paid = count + 1 < beads[more]
          if (paid) { beads[more] = count + 1; found.set(more, String(BigInt(found.get(r)) + 1n)); line.push(more); gains.push(`${free ? 'a' : 'A'} bead more gives ${spaced(found.get(more))} with remainder ${more}, to the back`) }
          yield draw(['take', 'look', ...(free ? ['free'] : []), ...(paid ? ['paid'] : [])], `Take ${r} from the front (${beadsOf(count)}). ${gains.length ? `${gains.join('; ')}.` : 'Both moves lead to remainders that have as few beads already.'}`, { r, up, more }, { now: [r], pair: [...(free ? [up] : []), ...(paid ? [more] : [])].filter((x) => x !== r) })
        }
        return -1
      },
      code: {
        python: `
from collections import deque


def fewest_beads(m):
    beads = [float("inf")] * m                       #@ begin
    beads[1] = 1                                     #@ begin
    line = deque([1])                                #@ begin
    while line:
        r = line.popleft()                           #@ take
        if r == 0:
            return beads[0]                          #@ end
        up, more = r * 10 % m, (r + 1) % m           #@ look
        if beads[r] < beads[up]:
            beads[up] = beads[r]                     #@ free
            line.appendleft(up)                      #@ free
        if beads[r] + 1 < beads[more]:
            beads[more] = beads[r] + 1               #@ paid
            line.append(more)                        #@ paid
`,
        js: `
function fewestBeads(m) {
  const beads = Array(m).fill(Infinity);             //@ begin
  beads[1] = 1;                                      //@ begin
  // Begins in the middle, with room for the front on its left and for the back on its right
  const line = new Int32Array(4 * m + 2);
  let front = 2 * m, back = 2 * m;
  line[back++] = 1;                                  //@ begin
  while (front < back) {
    const r = line[front++];                         //@ take
    if (r === 0) return beads[0];                    //@ end
    const up = (r * 10) % m, more = (r + 1) % m;     //@ look
    if (beads[r] < beads[up]) {
      beads[up] = beads[r];                          //@ free
      line[--front] = up;                            //@ free
    }
    if (beads[r] + 1 < beads[more]) {
      beads[more] = beads[r] + 1;                    //@ paid
      line[back++] = more;                           //@ paid
    }
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBeads(int m) {
    int[] beads = new int[m];
    Arrays.fill(beads, Integer.MAX_VALUE);           //@ begin
    beads[1] = 1;                                    //@ begin
    ArrayDeque<Integer> line = new ArrayDeque<>();
    line.add(1);                                     //@ begin
    while (!line.isEmpty()) {
      int r = line.pollFirst();                      //@ take
      if (r == 0) return beads[0];                   //@ end
      int up = r * 10 % m, more = (r + 1) % m;       //@ look
      if (beads[r] < beads[up]) {
        beads[up] = beads[r];                        //@ free
        line.addFirst(up);                           //@ free
      }
      if (beads[r] + 1 < beads[more]) {
        beads[more] = beads[r] + 1;                  //@ paid
        line.addLast(more);                          //@ paid
      }
    }
    return -1;
  }
}
`,
        cpp: `
#include <climits>
#include <deque>
#include <vector>
using namespace std;

int fewestBeads(int m) {
  vector<int> beads(m, INT_MAX);                     //@ begin
  beads[1] = 1;                                      //@ begin
  deque<int> line = {1};                             //@ begin
  while (!line.empty()) {
    int r = line.front();                            //@ take
    line.pop_front();                                //@ take
    if (r == 0) return beads[0];                     //@ end
    int up = r * 10 % m, more = (r + 1) % m;         //@ look
    if (beads[r] < beads[up]) {
      beads[up] = beads[r];                          //@ free
      line.push_front(up);                           //@ free
    }
    if (beads[r] + 1 < beads[more]) {
      beads[more] = beads[r] + 1;                    //@ paid
      line.push_back(more);                          //@ paid
    }
  }
  return -1;
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts the beads of m itself', js: `
function fewestBeads(m) {
  return [...String(m)].reduce((all, digit) => all + Number(digit), 0);
}
` },
    { name: 'Looks through the first 1,000 multiples', js: `
function fewestBeads(m) {
  let best = Infinity;
  for (let k = 1; k <= 1000; k++) best = Math.min(best, [...String(k * m)].reduce((all, digit) => all + Number(digit), 0));
  return best;
}
` },
    { name: 'Follows a single way', js: `
function fewestBeads(m) {
  const seen = Array(m).fill(false);
  let r = 1, count = 1;
  while (r !== 0) {
    seen[r] = true;
    const up = (r * 10) % m;
    if (!seen[up]) r = up;
    else { r = (r + 1) % m; count++; }
  }
  return count;
}
` },
    { name: 'Pays for each shift', js: changed({ free: 'if (beads[r] + 1 < beads[up]) { beads[up] = beads[r] + 1; line.push(up); }' }) },
    { name: 'Puts shifts at the back of the line', js: changed({ free: 'if (beads[up] === Infinity) { beads[up] = beads[r]; line.push(up); }', more: 'beads[next] === Infinity' }) },
    { name: 'Keeps the first count for each remainder', js: changed({ free: 'if (beads[up] === Infinity) { beads[up] = beads[r]; line.unshift(up); }', more: 'beads[next] === Infinity' }) },
    { name: 'Stops after five rounds', js: `
function fewestBeads(m) {
  const beads = Array(m).fill(Infinity);
  beads[1] = 1;
  for (let round = 0; round < 5; round++) {
    for (let r = 0; r < m; r++) {
      const up = (r * 10) % m, next = (r + 1) % m;
      beads[up] = Math.min(beads[up], beads[r]);
      beads[next] = Math.min(beads[next], beads[r] + 1);
    }
  }
  return beads[0];
}
` },
  ],
  mistakes: [
    { title: 'Searching through the multiples', text: 'For m = 17 the best multiple is 100,000,001, and for larger m it can have thousands of digits. There is no good bound up to which you could search. The remainders have one: there are only m of them.', wrong: 'Looks through the first 1,000 multiples', shows: { m: 17 } },
    { title: 'Following one way only', text: 'A shift is free, so it looks right to shift as long as this gives a new remainder. But a bead pushed earlier may lead to 0 much sooner. Free moves are tried first, and the other move has to wait in the line, not be forgotten.', wrong: 'Follows a single way', shows: { m: 13 } },
    { title: 'Counting moves instead of beads', text: 'The usual search by steps finds the way with the fewest moves. A shift is a move, but it needs no bead. So shifts must not count as a step: they go to the front.', wrong: 'Puts shifts at the back of the line', shows: { m: 14 } },
    { title: 'Settling a remainder when it enters the line', text: 'A remainder can be put at the back with k + 1 beads and then be found again over a free shift with k. Compare the counts instead of asking whether it has been seen.', wrong: 'Keeps the first count for each remainder', shows: { m: 19 } },
  ],
  questions: [
    { q: 'What happens when a row has nine beads already?', a: 'A tenth one turns into a single bead in the next row: 9 + 1 = 10. The search counts ten beads for it, while the frame shows one. So such a way is counted too dear, never too cheap, and the cheapest way does without it.' },
    { q: 'How do I get the multiple itself?', a: 'Remember for each remainder from which one you came and with which move. Go back from remainder 0 to 1 and write the moves down in the other order. Each run of pushes is a digit, each shift ends one.' },
    { q: 'How long can the best number get?', a: 'For m = 99,989 it is a 1, then 49,993 zeros, and a 1. No type of number holds that, and no search through the multiples would get there. The remainder never needs more than five digits.' },
    { q: 'How large can the answer be?', a: 'The number m is a multiple of itself, and below 100,000 it has at most five digits. So 45 beads are always enough, and 99,999 is the only m that needs all of them.' },
  ],
  related: ['fewest-walls-to-break', 'shortest-path-in-a-weighted-graph', 'fewest-links-between-two-points'],
}
