const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)

/** The book for the pictures: what stands on each line, and who its neighbours are. */
function bookOf(lines) {
  const n = lines.length, value = [...lines], before = range(-1, n - 1), after = range(1, n + 1)
  const fall = (a, b) => (a >= 0 && b < n && value[a] > value[b] ? 1 : 0)
  const alive = () => { const all = []; for (let a = 0; a < n; a = after[a]) all.push(a); return all }
  return {
    n, value, before, after, fall, alive,
    /** The row with the lines that lie below the one before in red. `tone` names lines, not places in the row. */
    row(tone = {}) {
      const all = alive(), named = Object.values(tone).flat()
      const own = Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map((a) => all.indexOf(a)).filter((i) => i >= 0)]))
      return { cells: all.map((a) => value[a]), ids: all.map((a) => `l${a}`), tone: { ...own, bad: all.flatMap((a, i) => (i && !named.includes(a) && fall(all[i - 1], a) ? [i] : [])) } }
    },
    /** Joins a with the next one. Gives the falls around them before and after. */
    join(a) {
      const p = before[a], b = after[a], q = after[b], old = fall(p, a) + fall(a, b) + fall(b, q)
      value[a] += value[b]
      after[a] = q
      if (q < n) before[q] = a
      return { p, b, q, old, now: fall(p, a) + fall(a, q) }
    },
  }
}
const ROW = { type: 'row', label: 'the lines, red is less than the one before', index: false }

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const FAST = `
function joinsUntilRising(lines) {
  const heap = [], less = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);
  const push = (item) => { let i = heap.push(item) - 1; while (i > 0 && less(item, heap[(i - 1) >> 1])) { heap[i] = heap[(i - 1) >> 1]; i = (i - 1) >> 1; } heap[i] = item; };
  const pop = () => { const top = heap[0], item = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], item)) break; heap[i] = heap[c]; i = c; } heap[i] = item; } return top; };
  const n = lines.length, value = lines.slice(), before = lines.map((_, i) => i - 1), after = lines.map((_, i) => i + 1);
  const pair = new Array(n).fill(Infinity), gone = new Uint8Array(n);
  const fall = (a, b) => a >= 0 && b < n && value[a] > value[b] ? 1 : 0;
  const ticket = (a) => { pair[a] = Infinity; if (after[a] < n) { pair[a] = value[a] + value[after[a]]; push([pair[a], a]); } };
  let falls = 0, joins = 0;
  for (let a = 0; a + 1 < n; a++) { ticket(a); falls += fall(a, a + 1); }
  while (falls > 0 && heap.length) {
    const [total, a] = pop();
    if (pair[a] !== total) continue;
    const p = before[a], b = after[a], q = after[b];
    falls -= fall(p, a) + fall(a, b) + fall(b, q);
    value[a] = total;
    after[a] = q; if (q < n) before[q] = a;
    pair[b] = Infinity; gone[b] = 1;
    falls += fall(p, a) + fall(a, q);
    ticket(a); if (p >= 0) ticket(p);
    joins++;
  }
  return joins;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), FAST)

export default {
  rank: 9036,
  title: 'Merge the lightest neighbours until the row rises',
  known: ['heap with old entries', 'doubly linked list'],
  also: ['minimum pair removal to sort an array', 'merge adjacent pair with the smallest sum', 'lazy deletion in a heap'],
  level: 'very hard',
  sections: ['heaps'],
  parts: { 'linked-lists': 'neighbours-that-change' },
  tags: ['heap', 'linked list', 'simulation'],
  topics: ['heaps', 'linked-lists'],
  about: 'Join the two neighbours with the smallest sum, again and again, until no number is smaller than the one before. How many joins?',

  task: [
    'A shop keeps a book with one line for each day: the cents that were earned, or a negative number if more was spent. The owner wants to show a book in which no line is smaller than the line above it.',
    'As long as some line is smaller than the one above it, two neighbouring lines are joined into one that holds their sum. It is always the pair with the **smallest sum**, and of several such pairs the one nearest to the top.',
    'You get the `lines` from top to bottom. Return how many times two lines are joined. If no line is smaller than the one above it from the beginning, that is 0.',
  ],
  call: {
    name: 'joinsUntilRising',
    takes: { lines: { type: 'int[]', label: 'Cents on each line', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { lines: [4, 5, 8, -2, 6, 8, 10] }, out: 4, why: '-2 and 6 become 4, then 4 and 5 become 9. In 9, 8, 4, 8, 10 two pairs have the sum 12, and the upper one is taken: 9, 12, 8, 10. Now 8 and 10 become 18, and 9, 12, 18 never falls.' },
    { in: { lines: [-6, -6, 0, 9] }, out: 0, why: 'Two equal lines are fine. Only a smaller one below a larger one has to be mended.' },
    { in: { lines: [12, 4, 6] }, out: 2, why: 'Joining 4 and 6 gives 12, 10, and that still falls. One more join leaves a single line with 22.' },
  ],
  limits: [
    { is: '1 to 100,000 lines', so: 'Up to 99,999 joins can be needed. Walking along the whole rest of the book for each of them makes 5 billion steps.' },
    { is: 'Each line between -1,000,000,000 and 1,000,000,000', so: 'A joined line can hold the sum of thousands of days. That does not fit into 32 bits.' },
  ],
  hints: [
    'A join changes one line and its two neighbours. Which sums of pairs have to be worked out anew, and which stay?',
    'Something has to name the smallest sum quickly, and something else the lines above and below after many joins. Which two structures are good at that?',
    'To know when to stop you need not look at the book. Keep the number of places where it falls. Three such places can change in a join: count them before, and count what is left of them afterwards.',
  ],
  asks: {
    views: { book: ROW },
    *steps({ lines }) {
      const book = bookOf(lines), first = book.alive().filter((a) => a && book.fall(a - 1, a))
      yield { say: `${some(lines.length, 'line')}. ${first.length ? `Red is smaller than the line before: ${and(first.map((a) => `${lines[a]} after ${lines[a - 1]}`))}.` : 'No line is smaller than the one before.'}`, vars: { joins: 0 }, book: book.row() }
      for (let joins = 1; ; joins++) {
        const all = book.alive()
        if (!all.some((a, i) => i && book.fall(all[i - 1], a))) break
        const sums = all.slice(1).map((b, i) => book.value[all[i]] + book.value[b]), least = Math.min(...sums), i = sums.indexOf(least), twin = sums.lastIndexOf(least)
        const [x, y] = [book.value[all[i]], book.value[all[i + 1]]]
        if (twin > i) yield { say: `${least} is the smallest sum, and two pairs have it. The one farther in front is joined, ${x} and ${y}.`, book: book.row({ now: [all[i], all[i + 1]], ...(twin > i + 1 ? { pair: [all[twin], all[twin + 1]] } : { pair: [all[twin + 1]] }) }) }
        book.join(all[i])
        yield { say: `${x} + ${y} ${twin > i ? 'gives' : 'is the smallest sum of two neighbours, so they become'} ${least}.`, vars: { joins }, book: book.row({ now: [all[i]] }) }
      }
      yield { say: 'Nothing is red any more. The answer is the number of joins.', book: book.row({ good: book.alive() }) }
    },
  },
  hidden: [
    { name: 'A single line', in: { lines: [-7] }, breaks: 'Asking for the smallest pair when there is none. One line cannot fall.' },
    { name: 'All lines alike', in: { lines: [3, 3, 3, 3] }, breaks: 'Joining equal neighbours. A line has to be smaller than the one before it, equal is not smaller.', catches: ['Takes equal neighbours for a fall'] },
    { name: 'Equal after one join', in: { lines: [5, 2, 3, 9] }, breaks: 'Going on although nothing falls. 2 and 3 become 5, and 5, 5, 9 is in order.', catches: ['Takes equal neighbours for a fall', 'Counts only the fall inside the pair'] },
    { name: 'The smallest pair does not fall', in: { lines: [3, 4, 9, 8] }, breaks: 'Joining the two that are out of order, here 9 and 8. The pair with the smallest sum is 3 and 4, and it comes first.', catches: ['Joins the smallest pair that falls'] },
    { name: 'Three pairs with one sum', in: { lines: [2, 1, 3, 2, 1, 2, 2, 2] }, breaks: 'Taking a lower one of several pairs with the same sum. Three pairs have the sum 3, and the one at the very top goes first.', catches: ['Takes the last of several smallest pairs', 'Compares only the sums in the heap'] },
    { name: 'Equal sums after a join', in: { lines: [4, 2, 3, 3, 3, 3, 3, 3] }, breaks: 'A heap that compares only the sums and gives equal ones in any order. After the first join four pairs have the sum 6.', catches: ['Takes the last of several smallest pairs', 'Compares only the sums in the heap'] },
    { name: 'Both lines still there, one has grown', in: { lines: [7, 4, 2, 5] }, breaks: 'An old sum in the heap. 7 and 4 had the sum 11, but the 4 is a 6 by then, and the pair below really has 11.', catches: ['Uses old sums as long as the line is there'] },
    { name: 'A new fall above the join', in: { lines: [2, 6, 8, -5] }, breaks: 'Counting only the fall between the two joined lines. 8 and -5 become 3, and now the 6 above is larger.', catches: ['Counts only the fall inside the pair'] },
    { name: 'Zeros in between', in: { lines: [7, 0, 0, -3, 0, 2] }, breaks: 'Believing that a join always makes a line larger. With zeros and negative numbers the sum can stay the same or sink.', catches: ['Counts only the fall inside the pair'] },
    { name: 'Sums beyond 32 bits', in: { lines: [700000000, 800000000, 500000000, 900000000, 300000000, 300000000] }, breaks: 'Sums in 32 bits. Three of these lines make more than 2,147,483,647, which turns negative and seems to be the smallest.', catches: ['Adds in 32 bits'] },
    { name: 'Largest size, only the last line falls', size: 100000, make: 'worst', want: ({ lines }) => lines.length - 2, breaks: 'Walking along the whole book before each join. The joins all happen at the front, and the only fall is at the very end.', catches: ['play-it'] },
    { name: 'Largest size, down to one line', size: 100000, make: (r, n) => ({ lines: [1000000000, ...r.ints(n - 1, 1, 9999)] }), want: ({ lines }) => lines.length - 1, breaks: 'Searching the smallest pair anew each time. 99,999 joins are needed, because the first line is larger than all others together.', catches: ['play-it'] },
    { name: 'Largest size, half of the joins', size: 100000, make: (r, n) => ({ lines: range(0, n).map((i) => 600000000 + (i >> 1) * Math.floor(250000000 / (n >> 1)) + (i % 2 ? -1 : 1) * r.int(1, 1000)) }), want: ({ lines }) => lines.length / 2, breaks: 'Going on for as long as the heap holds anything. Here each line is joined once with its partner, and then the book is in order.', catches: ['play-it', 'Adds in 32 bits', 'Joins the smallest pair that falls'] },
    { name: 'Largest size, falling all the way', size: 100000, make: (r, n) => ({ lines: range(0, n).map((i) => 1000000000 - i * 9) }), breaks: 'Sums in 32 bits. Two lines already make nearly 2 billion, and the book is joined into ever larger blocks from the end.', catches: ['play-it', 'Adds in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Searching the smallest pair anew for each join. Large plus and minus are mixed, and nearly all lines are joined in the end.', catches: ['play-it'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ lines: r.ints(n, n > 8 ? -1000000000 : r.pick([-5, 0, 1]), n > 8 ? 1000000000 : 9) }),
  worst: (n) => ({ lines: [-1000000000, ...Array(Math.max(0, n - 3)).fill(1), 3, 2].slice(0, Math.max(n, 3)) }),

  approaches: [
    {
      id: 'play-it',
      name: 'Look through the whole book before each join',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each join looks at all lines that are left, once for a fall and once for the smallest sum. With 100,000 lines and nearly as many joins that is 5 billion lines to read, twice.',
      idea: [
        'Do what the owner does. Is there a line that is smaller than the one before it? Then look at all pairs of neighbours, remember the first one with the smallest sum, and put the sum in the place of the two.',
        'Count the joins and begin again at the top, until no line is out of order.',
      ],
      right: 'It is the rule itself, step by step. A later pair only takes the place of the remembered one if its sum is really smaller, so of several equal ones the one nearest to the top stays.',
      use: 'For a book with a few thousand lines, and to check the faster ways.',
      views: { book: ROW },
      *steps({ lines }) {
        const book = bookOf(lines)
        let joins = 0
        for (;;) {
          const all = book.alive(), reds = all.filter((a, i) => i && book.fall(all[i - 1], a))
          if (!reds.length) break
          const sums = all.slice(1).map((b, i) => book.value[all[i]] + book.value[b]), least = Math.min(...sums), i = sums.indexOf(least)
          const [x, y] = [book.value[all[i]], book.value[all[i + 1]]]
          yield { at: ['look', 'find'], say: `${book.value[reds[0]]} is smaller than the line before it. The sums of neighbours are ${sums.join(', ')}. The smallest is ${least}.`, vars: { joins }, book: book.row({ now: [all[i], all[i + 1]] }) }
          book.join(all[i])
          joins++
          yield { at: 'join', say: `So ${x} and ${y} become ${least}. ${some(all.length - 1, 'line')} ${all.length === 2 ? 'is' : 'are'} left to look through again.`, vars: { joins }, book: book.row({ now: [all[i]] }) }
        }
        yield { at: ['look', 'end'], say: joins ? `No line is smaller than the one before it. It took ${some(joins, 'join')}.` : 'No line is smaller than the one before it. Nothing has to be joined.', vars: { joins }, book: book.row({ good: book.alive() }) }
        return joins
      },
      code: {
        python: `
def joins_until_rising(lines):
    row = list(lines)
    joins = 0
    while any(row[i] > row[i + 1] for i in range(len(row) - 1)):     #@ look
        best = min(range(len(row) - 1), key=lambda i: row[i] + row[i + 1])   #@ find
        row[best:best + 2] = [row[best] + row[best + 1]]   #@ join
        joins += 1                                         #@ join
    return joins                                           #@ end
`,
        js: `
function joinsUntilRising(lines) {
  const row = [...lines];
  let joins = 0;
  while (row.some((x, i) => i > 0 && row[i - 1] > x)) {    //@ look
    let best = 0;                                          //@ find
    for (let i = 1; i + 1 < row.length; i++) {             //@ find
      if (row[i] + row[i + 1] < row[best] + row[best + 1]) best = i;
    }
    row.splice(best, 2, row[best] + row[best + 1]);        //@ join
    joins++;                                               //@ join
  }
  return joins;                                            //@ end
}
`,
        java: `
class Solution {
  static boolean falls(long[] row, int length) {
    for (int i = 0; i + 1 < length; i++) {
      if (row[i] > row[i + 1]) return true;
    }
    return false;
  }

  static int joinsUntilRising(int[] lines) {
    int length = lines.length, joins = 0;
    long[] row = new long[length];
    for (int i = 0; i < length; i++) row[i] = lines[i];
    while (falls(row, length)) {                           //@ look
      int best = 0;                                        //@ find
      for (int i = 1; i + 1 < length; i++) {               //@ find
        if (row[i] + row[i + 1] < row[best] + row[best + 1]) best = i;
      }
      row[best] += row[best + 1];                          //@ join
      length--;                                            //@ join
      System.arraycopy(row, best + 2, row, best + 1, length - best - 1);   //@ join
      joins++;                                             //@ join
    }
    return joins;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int joinsUntilRising(vector<int>& lines) {
  vector<long long> row(lines.begin(), lines.end());
  int joins = 0;
  while (!is_sorted(row.begin(), row.end())) {             //@ look
    size_t best = 0;                                       //@ find
    for (size_t i = 1; i + 1 < row.size(); i++) {          //@ find
      if (row[i] + row[i + 1] < row[best] + row[best + 1]) best = i;
    }
    row[best] += row[best + 1];                            //@ join
    row.erase(row.begin() + best + 1);                     //@ join
    joins++;                                               //@ join
  }
  return joins;                                            //@ end
}
`,
      },
    },
    {
      id: 'tree-of-smallest-sums',
      name: 'A tree that knows the smallest sum of each half',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each join changes three sums, and each of them is carried up through at most 17 levels. For 100,000 lines that stays below 6 million small steps.',
      idea: [
        'Give every line a fixed place at the bottom of a tree. There stands the sum of this line and the next one that is still there. Each node above holds the smaller one of its two children, so the top holds the smallest sum of all.',
        'To find out whose sum that is, walk down again, always to the child with the same number, and to the **left** one if both have it. After a join three places get a new sum: the joined line, the one above it, and the line that has vanished, which gets none.',
        'Two arrows for each line name the neighbours that are still there. And a counter holds the number of falls, so nobody has to look for them.',
      ],
      right: 'After each change every node on the way up is worked out from its children again, so the top is right at any time. Going left as long as the left half holds the same number ends at the smallest place with this sum. A join changes only lines next to the pair. Falls elsewhere stay, so the counter stays right as well.',
      use: 'When sums are changed very often and you do not want a heap to grow with entries that are out of date.',
      views: { book: ROW, least: { type: 'tree', label: 'the smallest sum of each half' } },
      *steps({ lines }) {
        const book = bookOf(lines), { n, value, before, after } = book
        let size = 1, joins = 0, falls = 0
        while (size < n) size *= 2
        const least = Array(2 * size).fill(Infinity)
        const up = () => { for (let i = size - 1; i > 0; i--) least[i] = Math.min(least[2 * i], least[2 * i + 1]) }
        const pairOf = (a) => (after[a] < n ? value[a] + value[after[a]] : Infinity)
        for (let a = 0; a + 1 < n; a++) { least[size + a] = pairOf(a); falls += book.fall(a, a + 1) }
        up()
        const tree = (tone = {}) => ({ cells: least.slice(1).map((x) => (x === Infinity ? '·' : x)), tone })
        yield { at: 'begin', say: `At the bottom stands each line plus the next one. Above stands the smaller one of two. The book falls at ${some(falls, 'place')}.`, vars: { falls, joins }, book: book.row(), least: tree() }
        while (falls > 0) {
          const way = [0]
          let i = 1
          while (i < size) { i = least[2 * i] === least[i] ? 2 * i : 2 * i + 1; way.push(i - 1) }
          const a = i - size, total = least[1], [x, y] = [value[a], value[after[a]]], twin = least.slice(size).filter((s) => s === total).length > 1
          yield { at: 'find', say: `The top says ${total}. Follow it down${twin ? ', to the left where both sides have it' : ''}: it is the sum of ${x} and ${y}.`, vars: { falls, joins }, book: book.row({ now: [a, after[a]] }), least: tree({ now: way }) }
          const { p, b, q, old, now } = book.join(a)
          falls += now - old
          joins++
          least[size + b] = Infinity
          least[size + a] = pairOf(a)
          if (p >= 0) least[size + p] = pairOf(p)
          up()
          const changed = [...(p >= 0 ? [p] : []), a, b].map((c) => size + c - 1)
          yield { at: ['uncount', 'join', 'count', 'put'], say: `${x} and ${y} become ${total}. ${p >= 0 && q < n ? 'Three places at the bottom change' : 'The places next to it change too'}. Falls around the pair: ${old} before, ${now} now.`, vars: { falls, joins }, book: book.row({ now: [a] }), least: tree({ pair: changed }) }
        }
        yield { at: 'end', say: `The counter is 0, so the book never falls. Return ${joins}.`, vars: { falls, joins }, book: book.row({ good: book.alive() }), least: tree() }
        return joins
      },
      code: {
        python: `
def joins_until_rising(lines):
    n, none = len(lines), float('inf')
    value = list(lines)
    before, after = list(range(-1, n - 1)), list(range(1, n + 1))
    size = 1
    while size < n:
        size *= 2
    least = [none] * (2 * size)
    for a in range(n - 1):
        least[size + a] = lines[a] + lines[a + 1]                #@ begin
    for i in range(size - 1, 0, -1):
        least[i] = min(least[2 * i], least[2 * i + 1])           #@ begin

    def fall(a, b):
        return a >= 0 and b < n and value[a] > value[b]

    def put(a, total):
        i = size + a
        least[i] = total                                         #@ put
        while i > 1:
            i //= 2
            left, right = least[2 * i], least[2 * i + 1]
            smaller = left if left <= right else right
            if least[i] == smaller:
                break
            least[i] = smaller

    falls = sum(fall(a, a + 1) for a in range(n - 1))            #@ begin
    joins = 0
    while falls > 0:
        i = 1
        while i < size:
            i = 2 * i if least[2 * i] == least[i] else 2 * i + 1   #@ find
        a = i - size
        p, b, q = before[a], after[a], after[after[a]]
        falls -= fall(p, a) + fall(a, b) + fall(b, q)            #@ uncount
        value[a] += value[b]                                     #@ join
        after[a] = q                                             #@ join
        if q < n:
            before[q] = a
        falls += fall(p, a) + fall(a, q)                         #@ count
        joins += 1                                               #@ count
        put(b, none)
        put(a, value[a] + value[q] if q < n else none)
        if p >= 0:
            put(p, value[p] + value[a])
    return joins                                                 #@ end
`,
        js: `
function joinsUntilRising(lines) {
  const n = lines.length, value = [...lines];
  const before = lines.map((_, a) => a - 1), after = lines.map((_, a) => a + 1);
  let size = 1, falls = 0, joins = 0;
  while (size < n) size *= 2;
  const least = Array(2 * size).fill(Infinity);
  const fall = (a, b) => (a >= 0 && b < n && value[a] > value[b] ? 1 : 0);
  for (let a = 0; a + 1 < n; a++) {
    least[size + a] = lines[a] + lines[a + 1];                   //@ begin
    falls += fall(a, a + 1);                                     //@ begin
  }
  for (let i = size - 1; i > 0; i--) {
    least[i] = Math.min(least[2 * i], least[2 * i + 1]);         //@ begin
  }
  const put = (a, total) => {
    let i = size + a;
    least[i] = total;                                            //@ put
    while (i > 1) {
      i >>= 1;
      const smaller = Math.min(least[2 * i], least[2 * i + 1]);
      if (least[i] === smaller) break;
      least[i] = smaller;
    }
  };
  while (falls > 0) {
    let i = 1;
    while (i < size) i = least[2 * i] === least[i] ? 2 * i : 2 * i + 1;   //@ find
    const a = i - size, p = before[a], b = after[a], q = after[b];
    falls -= fall(p, a) + fall(a, b) + fall(b, q);               //@ uncount
    value[a] += value[b];                                        //@ join
    after[a] = q;                                                //@ join
    if (q < n) before[q] = a;
    falls += fall(p, a) + fall(a, q);                            //@ count
    joins++;                                                     //@ count
    put(b, Infinity);
    put(a, q < n ? value[a] + value[q] : Infinity);
    if (p >= 0) put(p, value[p] + value[a]);
  }
  return joins;                                                  //@ end
}
`,
        java: `
class Solution {
  static final long NONE = Long.MAX_VALUE;
  static long[] value, least;
  static int n, size;

  static int fall(int a, int b) {
    return a >= 0 && b < n && value[a] > value[b] ? 1 : 0;
  }

  static void put(int a, long total) {
    int i = size + a;
    least[i] = total;                                            //@ put
    while (i > 1) {
      i /= 2;
      long smaller = Math.min(least[2 * i], least[2 * i + 1]);
      if (least[i] == smaller) break;
      least[i] = smaller;
    }
  }

  static int joinsUntilRising(int[] lines) {
    n = lines.length;
    size = 1;
    while (size < n) size *= 2;
    value = new long[n];
    least = new long[2 * size];
    java.util.Arrays.fill(least, NONE);
    int[] before = new int[n], after = new int[n];
    for (int a = 0; a < n; a++) {
      value[a] = lines[a];
      before[a] = a - 1;
      after[a] = a + 1;
    }
    int falls = 0, joins = 0;
    for (int a = 0; a + 1 < n; a++) {
      least[size + a] = value[a] + value[a + 1];                 //@ begin
      falls += fall(a, a + 1);                                   //@ begin
    }
    for (int i = size - 1; i > 0; i--) {
      least[i] = Math.min(least[2 * i], least[2 * i + 1]);       //@ begin
    }
    while (falls > 0) {
      int i = 1;
      while (i < size) i = least[2 * i] == least[i] ? 2 * i : 2 * i + 1;   //@ find
      int a = i - size, p = before[a], b = after[a], q = after[b];
      falls -= fall(p, a) + fall(a, b) + fall(b, q);             //@ uncount
      value[a] += value[b];                                      //@ join
      after[a] = q;                                              //@ join
      if (q < n) before[q] = a;
      falls += fall(p, a) + fall(a, q);                          //@ count
      joins++;                                                   //@ count
      put(b, NONE);
      put(a, q < n ? value[a] + value[q] : NONE);
      if (p >= 0) put(p, value[p] + value[a]);
    }
    return joins;                                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int joinsUntilRising(vector<int>& lines) {
  const long long NONE = LLONG_MAX;
  int n = lines.size(), size = 1, falls = 0, joins = 0;
  while (size < n) size *= 2;
  vector<long long> value(lines.begin(), lines.end()), least(2 * size, NONE);
  vector<int> before(n), after(n);
  for (int a = 0; a < n; a++) before[a] = a - 1, after[a] = a + 1;
  auto fall = [&](int a, int b) { return a >= 0 && b < n && value[a] > value[b] ? 1 : 0; };
  for (int a = 0; a + 1 < n; a++) {
    least[size + a] = value[a] + value[a + 1];                   //@ begin
    falls += fall(a, a + 1);                                     //@ begin
  }
  for (int i = size - 1; i > 0; i--) {
    least[i] = min(least[2 * i], least[2 * i + 1]);              //@ begin
  }
  auto put = [&](int a, long long total) {
    int i = size + a;
    least[i] = total;                                            //@ put
    while (i > 1) {
      i /= 2;
      long long smaller = min(least[2 * i], least[2 * i + 1]);
      if (least[i] == smaller) break;
      least[i] = smaller;
    }
  };
  while (falls > 0) {
    int i = 1;
    while (i < size) i = least[2 * i] == least[i] ? 2 * i : 2 * i + 1;   //@ find
    int a = i - size, p = before[a], b = after[a], q = after[b];
    falls -= fall(p, a) + fall(a, b) + fall(b, q);               //@ uncount
    value[a] += value[b];                                        //@ join
    after[a] = q;                                                //@ join
    if (q < n) before[q] = a;
    falls += fall(p, a) + fall(a, q);                            //@ count
    joins++;                                                     //@ count
    put(b, NONE);
    put(a, q < n ? value[a] + value[q] : NONE);
    if (p >= 0) put(p, value[p] + value[a]);
  }
  return joins;                                                  //@ end
}
`,
      },
    },
    {
      id: 'heap-chain-and-counter',
      name: 'A heap of tickets, a chain and a counter of falls',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'At the start there are n - 1 tickets, and each join writes at most two more. So at most 3n tickets go through the heap, each in about 17 steps for 100,000 lines.',
      idea: [
        'Write a ticket for each pair of neighbours: their sum, and the place of the upper line. A heap gives you the ticket with the smallest sum, and among equal ones the one with the smallest place. Two arrows for each line tell who stands above and below.',
        'A join changes the sum with the line above and the one with the line below. **Write new tickets and leave the old ones in the heap.** `pair[a]` holds the sum that is true for line `a` now. If a ticket comes up that says something else, throw it away.',
        'For the end keep the number of falls. Before a join take off the falls above, inside and below the pair, and afterwards add those that are left around the new line. At 0 the book is done.',
      ],
      right: 'The pair with the smallest sum always has its true ticket in the heap, and whatever lies before it there is out of date and is thrown away. Lines keep their place numbers and never change their order, so the smaller number is the pair nearer to the top. All falls that a join can change lie between the line above and the line below the pair, and exactly these are counted anew.',
      use: 'The usual answer whenever things melt with their neighbours in the order of a value that changes.',
      views: { book: ROW, tickets: { type: 'row', label: 'sums in the heap, pale ones are old', index: false } },
      *steps({ lines }) {
        const book = bookOf(lines), { n, value, after } = book, pair = Array(n).fill(null)
        let joins = 0, falls = 0, tickets = []
        const write = (a) => {
          pair[a] = null
          if (after[a] >= n) return []
          pair[a] = value[a] + value[after[a]]
          tickets.push([pair[a], a])
          tickets.sort((x, y) => x[0] - y[0] || x[1] - y[1])
          return [pair[a]]
        }
        const isOld = ([total, a]) => pair[a] !== total
        const heap = (tone = {}) => ({ cells: tickets.map(([total]) => total), ids: tickets.map(([total, a], i) => `${total}@${a}@${tickets.slice(0, i).filter((t) => t[0] === total && t[1] === a).length}`), tone: { ...tone, gone: tickets.flatMap((t, i) => (isOld(t) ? [i] : [])) } })
        for (let a = 0; a + 1 < n; a++) { write(a); falls += book.fall(a, a + 1) }
        yield { at: 'begin', say: `One ticket for each pair of neighbours, ${tickets.length} in all. The book falls at ${some(falls, 'place')}.`, vars: { falls, joins }, book: book.row(), tickets: heap() }
        while (falls > 0) {
          const old = tickets.findIndex((t) => !isOld(t))
          if (old > 0) {
            const away = tickets.slice(0, old).map(([total]) => total)
            tickets = tickets.slice(old)
            yield { at: ['take', 'old'], say: `${and(away)} ${old === 1 ? 'comes up first, but that ticket is' : 'come up first, but these tickets are'} old: the sums have changed since. Away with ${old === 1 ? 'it' : 'them'}.`, vars: { falls, joins }, book: book.row(), tickets: heap() }
          }
          const [total, a] = tickets[0], [x, y] = [value[a], value[after[a]]], twin = tickets.slice(1).some((t) => t[0] === total && !isOld(t))
          yield { at: 'take', say: `The lightest ticket says ${total}. It belongs to ${x} and ${y}${twin ? '. Another pair has the same sum, but it stands farther down' : ''}.`, vars: { falls, joins }, book: book.row({ now: [a, after[a]] }), tickets: heap({ now: [0] }) }
          tickets = tickets.slice(1)
          const { p, b, old: had, now } = book.join(a)
          falls += now - had
          joins++
          pair[a] = pair[b] = null
          if (p >= 0) pair[p] = null
          yield { at: ['uncount', 'join', 'count'], say: `${x} and ${y} become ${total}. Around them the book fell at ${some(had, 'place')}, now at ${now || 'none'}.`, vars: { falls, joins }, book: book.row({ now: [a] }), tickets: heap() }
          const fresh = [...write(a), ...(p >= 0 ? write(p) : [])]
          if (fresh.length) yield { at: 'ticket', say: `${total} has ${fresh.length === 1 ? 'one neighbour' : 'two neighbours'}, so ${fresh.length === 1 ? 'a new ticket is' : 'two new tickets are'} written: ${and(fresh)}.`, book: book.row({ pair: [a] }), tickets: heap({ pair: tickets.flatMap(([, c], i) => (c === a || c === p ? [i] : [])) }) }
        }
        yield { at: 'end', say: `No fall is left${tickets.length ? ', so the other tickets do not matter' : ''}. Return ${joins}.`, vars: { falls, joins }, book: book.row({ good: book.alive() }), tickets: heap() }
        return joins
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def joins_until_rising(lines):
    n, value = len(lines), list(lines)
    before, after = list(range(-1, n - 1)), list(range(1, n + 1))
    pair = [lines[a] + lines[a + 1] for a in range(n - 1)] + [None]   #@ begin
    tickets = [(pair[a], a) for a in range(n - 1)]               #@ begin
    heapify(tickets)

    def fall(a, b):
        return a >= 0 and b < n and value[a] > value[b]

    def write(a):
        pair[a] = None
        if after[a] < n:
            pair[a] = value[a] + value[after[a]]                 #@ ticket
            heappush(tickets, (pair[a], a))                      #@ ticket

    falls = sum(fall(a, a + 1) for a in range(n - 1))            #@ begin
    joins = 0
    while falls > 0:
        total, a = heappop(tickets)                              #@ take
        if pair[a] != total:
            continue                                             #@ old
        p, b, q = before[a], after[a], after[after[a]]
        falls -= fall(p, a) + fall(a, b) + fall(b, q)            #@ uncount
        value[a] = total                                         #@ join
        after[a] = q                                             #@ join
        if q < n:
            before[q] = a
        pair[b] = None                                           #@ join
        falls += fall(p, a) + fall(a, q)                         #@ count
        joins += 1                                               #@ count
        write(a)
        if p >= 0:
            write(p)
    return joins                                                 #@ end
`,
        js: `
function joinsUntilRising(lines) {
  const n = lines.length, value = [...lines], pair = Array(n).fill(null);
  const before = lines.map((_, a) => a - 1), after = lines.map((_, a) => a + 1);
  const tickets = [];
  const first = (x, y) => x[0] < y[0] || (x[0] === y[0] && x[1] < y[1]);
  function push(ticket) {
    let i = tickets.push(ticket) - 1;
    for (let up = (i - 1) >> 1; i > 0 && first(ticket, tickets[up]); up = (i - 1) >> 1) {
      tickets[i] = tickets[up];
      i = up;
    }
    tickets[i] = ticket;
  }
  function pop() {
    const top = tickets[0], ticket = tickets.pop();
    if (tickets.length === 0) return top;
    let i = 0;
    for (let c = 1; c < tickets.length; c = 2 * i + 1) {
      if (c + 1 < tickets.length && first(tickets[c + 1], tickets[c])) c++;
      if (!first(tickets[c], ticket)) break;
      tickets[i] = tickets[c];
      i = c;
    }
    tickets[i] = ticket;
    return top;
  }
  const fall = (a, b) => (a >= 0 && b < n && value[a] > value[b] ? 1 : 0);
  function write(a) {
    pair[a] = null;
    if (after[a] < n) {
      pair[a] = value[a] + value[after[a]];                      //@ ticket
      push([pair[a], a]);                                        //@ ticket
    }
  }

  let falls = 0, joins = 0;
  for (let a = 0; a + 1 < n; a++) {
    write(a);                                                    //@ begin
    falls += fall(a, a + 1);                                     //@ begin
  }
  while (falls > 0) {
    const [total, a] = pop();                                    //@ take
    if (pair[a] !== total) continue;                             //@ old
    const p = before[a], b = after[a], q = after[b];
    falls -= fall(p, a) + fall(a, b) + fall(b, q);               //@ uncount
    value[a] = total;                                            //@ join
    after[a] = q;                                                //@ join
    if (q < n) before[q] = a;
    pair[b] = null;                                              //@ join
    falls += fall(p, a) + fall(a, q);                            //@ count
    joins++;                                                     //@ count
    write(a);
    if (p >= 0) write(p);
  }
  return joins;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long NONE = Long.MAX_VALUE;
  static long[] value, pair;
  static int[] before, after;
  static PriorityQueue<long[]> tickets;

  static int fall(int a, int b) {
    return a >= 0 && b < value.length && value[a] > value[b] ? 1 : 0;
  }

  static void write(int a) {
    pair[a] = NONE;
    if (after[a] < value.length) {
      pair[a] = value[a] + value[after[a]];                      //@ ticket
      tickets.add(new long[] { pair[a], a });                    //@ ticket
    }
  }

  static int joinsUntilRising(int[] lines) {
    int n = lines.length, falls = 0, joins = 0;
    value = new long[n];
    pair = new long[n];
    before = new int[n];
    after = new int[n];
    tickets = new PriorityQueue<>((x, y) -> {
      return x[0] != y[0] ? Long.compare(x[0], y[0]) : Long.compare(x[1], y[1]);
    });
    for (int a = 0; a < n; a++) {
      value[a] = lines[a];
      before[a] = a - 1;
      after[a] = a + 1;
    }
    for (int a = 0; a + 1 < n; a++) {
      write(a);                                                  //@ begin
      falls += fall(a, a + 1);                                   //@ begin
    }
    while (falls > 0) {
      long[] ticket = tickets.poll();                            //@ take
      long total = ticket[0];                                    //@ take
      int a = (int) ticket[1];                                   //@ take
      if (pair[a] != total) continue;                            //@ old
      int p = before[a], b = after[a], q = after[b];
      falls -= fall(p, a) + fall(a, b) + fall(b, q);             //@ uncount
      value[a] = total;                                          //@ join
      after[a] = q;                                              //@ join
      if (q < n) before[q] = a;
      pair[b] = NONE;                                            //@ join
      falls += fall(p, a) + fall(a, q);                          //@ count
      joins++;                                                   //@ count
      write(a);
      if (p >= 0) write(p);
    }
    return joins;                                                //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int joinsUntilRising(vector<int>& lines) {
  typedef pair<long long, int> Ticket;
  const long long NONE = LLONG_MAX;
  int n = lines.size(), falls = 0, joins = 0;
  vector<long long> value(lines.begin(), lines.end()), sum(n, NONE);
  vector<int> before(n), after(n);
  for (int a = 0; a < n; a++) before[a] = a - 1, after[a] = a + 1;
  priority_queue<Ticket, vector<Ticket>, greater<Ticket>> tickets;
  auto fall = [&](int a, int b) { return a >= 0 && b < n && value[a] > value[b] ? 1 : 0; };
  auto write = [&](int a) {
    sum[a] = NONE;
    if (after[a] < n) {
      sum[a] = value[a] + value[after[a]];                       //@ ticket
      tickets.push({sum[a], a});                                 //@ ticket
    }
  };
  for (int a = 0; a + 1 < n; a++) {
    write(a);                                                    //@ begin
    falls += fall(a, a + 1);                                     //@ begin
  }
  while (falls > 0) {
    auto [total, a] = tickets.top();                             //@ take
    tickets.pop();                                               //@ take
    if (sum[a] != total) continue;                               //@ old
    int p = before[a], b = after[a], q = after[b];
    falls -= fall(p, a) + fall(a, b) + fall(b, q);               //@ uncount
    value[a] = total;                                            //@ join
    after[a] = q;                                                //@ join
    if (q < n) before[q] = a;
    sum[b] = NONE;                                               //@ join
    falls += fall(p, a) + fall(a, q);                            //@ count
    joins++;                                                     //@ count
    write(a);
    if (p >= 0) write(p);
  }
  return joins;                                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Joins the smallest pair that falls', js: `
function joinsUntilRising(lines) {
  const row = [...lines];
  for (let joins = 0; ; joins++) {
    let best = -1;
    for (let i = 0; i + 1 < row.length && row.length < 9999; i++) {
      if (row[i] > row[i + 1] && (best < 0 || row[i] + row[i + 1] < row[best] + row[best + 1])) best = i;
    }
    if (best < 0) return joins;
    row.splice(best, 2, row[best] + row[best + 1]);
  }
}
` },
    { name: 'Takes the last of several smallest pairs', js: but(['x[1] < y[1]', 'x[1] > y[1]']) },
    { name: 'Compares only the sums in the heap', js: but([' || (x[0] === y[0] && x[1] < y[1])', '']) },
    { name: 'Takes equal neighbours for a fall', js: but(['value[a] > value[b]', 'value[a] >= value[b]']) },
    { name: 'Uses old sums as long as the line is there', js: but(['if (pair[a] !== total) continue;', 'if (gone[a] || after[a] >= n) continue;'], ['value[a] = total;', 'value[a] += value[b];']) },
    { name: 'Counts only the fall inside the pair', js: but(['falls -= fall(p, a) + fall(a, b) + fall(b, q);', 'falls -= fall(a, b);'], ['falls += fall(p, a) + fall(a, q);', '']) },
    { name: 'Adds in 32 bits', js: but(['value[a] + value[after[a]];', '(value[a] + value[after[a]]) | 0;']) },
  ],
  mistakes: [
    { title: 'Joining the two that are out of order', text: 'It feels natural to mend the place that falls. But the rule names the pair with the smallest sum, wherever it stands, and that pair may be in perfect order.', wrong: 'Joins the smallest pair that falls', shows: { lines: [1, 6, 3] } },
    { title: 'Ties decided by the wrong end', text: 'A heap that compares sums only gives out equal ones in any order. Put the place into the ticket as the second number, so that the upper pair comes first.', wrong: 'Takes the last of several smallest pairs', shows: { lines: [4, -3, 4] } },
    { title: 'Trusting an old ticket', text: 'It is not enough that the line of the ticket still exists. Its value or its neighbour may have changed since the ticket was written. Compare the sum on the ticket with the sum that is true now.', wrong: 'Uses old sums as long as the line is there', shows: { lines: [9, 5, 4, 5] } },
    { title: 'Forgetting the falls next to the pair', text: 'A join can end a fall above or below the pair, and it can make one. Only when all three places are taken off and the two new ones are added does the counter reach 0 at the right moment.', wrong: 'Counts only the fall inside the pair', shows: { lines: [5, 6, -4] } },
    { title: 'Stopping when the heap is empty', text: 'The heap still holds tickets when the book is in order, and the next one would join lines that may stay as they are. Only the falls decide about the end.' },
  ],
  questions: [
    { q: 'Could an old ticket show the right sum by accident?', a: 'Yes, for example when a line with 0 was joined. Then there are two tickets with the same place and the same sum, and both are true. It does not matter which of them is used, and after the join the other one no longer fits.' },
    { q: 'Why not take old tickets out of the heap at once?', a: 'A heap only knows its first entry. To find another one you would have to search for it or keep its position up to date all the time. Throwing it away when it comes up costs each ticket just one removal.' },
    { q: 'Could a sorted set do the work of the heap?', a: 'Yes, in Java a `TreeSet` and in C++ a `set` can remove the old sums directly, and then no outdated entry ever comes up. Python has no such structure in its standard library.' },
    { q: 'Does it always come to an end?', a: 'Yes. Each join takes one line away, and a book with a single line cannot fall. So after n - 1 joins at the latest it is done.' },
  ],
  related: ['join-ropes-at-the-lowest-cost', 'trees-that-take-each-others-water', 'k-stands-on-a-round-market-never-side-by-side', 'drops-that-flow-together'],
}
