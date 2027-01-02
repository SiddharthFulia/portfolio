const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const totals = (widths) => widths.reduce((t, w) => [...t, t.at(-1) + w], [0])
const some = (d) => (d === 0 ? 'exactly full' : d < 0 ? `${-d} too narrow` : `${d} too wide`)
const cube = (d) => Math.abs(d) ** 3
const LINES = { type: 'intervals', label: 'the lines, up to this piece' }
// The pieces on their lines, one line below the other. from[i] is the number of pieces in front of the line that ends with piece i
const hung = (widths, room, from, end, tone = 'kept') => {
  const lines = []
  for (let i = end; i > 0; i = from[i]) lines.unshift([from[i], i])
  const bars = [], row = []
  lines.forEach(([a, b], r) => { let x = 0; for (const w of widths.slice(a, b)) { bars.push([x, x + w, `${w}`]); row.push(r); x += w } })
  return { bars, row, at: { line: room }, tone: { [tone]: range(0, bars.length) } }
}
const table = (widths, rows, tone) => ({ rows: [widths, ...rows], top: range(1, widths.length + 1), tone })

export default {
  rank: 19033,
  title: 'Hang the washing on lines that are nearly full',
  known: ['quadrangle inequality', 'Monge arrays'],
  also: ['dynamic programming with decision monotonicity', 'optimal line breaking with cubic cost', 'decision queue with binary search'],
  level: 'very hard',
  sections: ['dp-advanced', 'binary-search'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'binary search', 'queue'],
  topics: [],
  about: 'Washing hangs in a fixed order, and each line should be exactly full. Too short and too wide both cost. Find the cheapest plan.',

  task: [
    'You take the washing out of the basket piece by piece and hang it side by side. `widths` holds the width of each piece, in this order. Whenever you like, you begin a new line, and there are as many lines as you want.',
    'Every line should be exactly `room` wide. If the pieces on a line are together `d` too narrow or `d` too wide, it costs d · d · d. That goes for the last line as well.',
    'Return the lowest cost for the whole basket.',
  ],
  call: {
    name: 'lowestCost',
    takes: {
      widths: { type: 'int[]', label: 'Widths of the pieces', min: 1, max: 1000, least: 1, upTo: 120000, most: 8 },
      room: { type: 'int', label: 'Width of a full line', min: 1, max: 100000, most: 30 },
    },
    gives: 'long',
  },
  examples: [
    { in: { widths: [2, 3, 3, 2, 6, 4, 7], room: 10 }, out: 17, why: 'The lines hold 2 + 3 + 3, then 2 + 6, then 4 + 7. They are 2 too narrow, 2 too narrow and 1 too wide. That costs 8 + 8 + 1.' },
    { in: { widths: [9, 3], room: 5 }, out: 72, why: 'The first piece alone is 4 too wide and costs 64. The second one is 2 too narrow and costs 8. On one line both would be 7 too wide, which costs 343.' },
    { in: { widths: [4, 1, 2], room: 8 }, out: 1, why: 'All three on one line take 7. That is the last line, and it pays for its missing 1 as well.' },
  ],
  limits: [
    { is: '1 to 120,000 pieces', so: 'For each piece that ends a line, every earlier one could begin it. That makes 7.2 billion pairs.' },
    { is: 'Widths from 1 to 1,000', so: 'All pieces can be 120 million wide together. The cube of that has 25 digits, too many for 64 bits. Nobody hangs such a line, but your code may compare it.' },
    { is: 'room from 1 to 100,000', so: 'The answer itself stays below 10¹⁵, which a `long` holds, and a decimal number of 64 bits still holds it exactly.' },
  ],
  hints: [
    'Say you know the lowest cost for the first 1, 2, 3 … pieces. Then the lowest cost for one more only needs a try of every place where the last line can begin. Why is that too slow?',
    'Take two places where the last line can begin, and let the line get longer piece by piece. The line that began earlier is always the wider one. Which of the two gets expensive faster, once both are too wide?',
    'If the later beginning is at least as good once, it stays so for all further ends. So each beginning is the best for one stretch of ends. Keep these stretches in order, and find with a binary search where a new one begins.',
  ],
  asks: {
    views: { lines: { type: 'intervals', label: 'the lines, one below the other' } },
    *steps({ widths, room }) {
      const put = (say, ends, tone) => ({ say, lines: hung(widths, room, Object.fromEntries(ends.map((e, k) => [e, k ? ends[k - 1] : 0])), 7, tone) })
      yield put('Seven pieces in a fixed order, and a line should be 10 wide. All on one line are 27 wide. 17 · 17 · 17 is a lot.', [7], 'bad')
      yield put('Two lines can be exactly full. But then the last piece hangs alone, 3 too narrow, and costs 3 · 3 · 3 = 27.', [4, 6, 7], 'now')
      yield put('Lines that are 2 too narrow, 2 too narrow and 1 too wide cost 8 + 8 + 1. Nothing is cheaper, so return 17.', [3, 5, 7], 'good')
    },
  },
  hidden: [
    { name: 'One narrow piece, a wide line', in: { widths: [1], room: 100000 }, breaks: 'Cubes in 32 bits. This line is 99,999 too narrow, and the cube of that has 15 digits.', catches: ['Cubes in 32 bits', 'Lets the last line go free'] },
    { name: 'A little too wide', in: { widths: [5, 3, 4], room: 11 }, breaks: 'Never hanging more than fits. All three are 1 too wide and cost 1. Without the last one the line is 3 too narrow, and the last one hangs alone.', catches: ['Never hangs more than fits', 'Keeps the sign of the cube'] },
    { name: 'Less now, better later', in: { widths: [8, 4, 4], room: 11 }, breaks: 'Making the first line as full as possible. 8 + 4 is only 1 too wide, but then a 4 hangs alone. The 8 alone and both 4s together cost 27 + 27.', catches: ['Fills each line as well as it can'] },
    { name: 'The last line counts', in: { widths: [6, 5, 2], room: 11 }, breaks: 'Forgetting the last line. 6 + 5 is exactly full, but the 2 alone would cost 729. All three together cost 8.', catches: ['Lets the last line go free', 'Fills each line as well as it can'] },
    { name: 'Worse first, then better', in: { widths: [3, 4, 3, 2], room: 8 }, breaks: 'Moving the beginning on only while the next one is at least as good. The one behind the next may still be better.', catches: ['Moves the beginning on while that helps'] },
    { name: 'Wider than a line', in: { widths: [7, 12, 9], room: 1 }, breaks: 'Expecting that each piece fits. Here none does, and each hangs on a line of its own.', catches: ['Keeps the sign of the cube'] },
    { name: 'By chance, three thousand pieces', size: 3000, make: (r, n) => ({ widths: r.ints(n, 1, 1000), room: 2600 }), breaks: 'Filling each line as well as possible. A little less here leaves room for a wide piece there.', catches: ['Fills each line as well as it can'] },
    { name: 'Largest size, by chance', size: 120000, make: 'random', breaks: 'Trying every beginning for every end. That makes 7.2 billion pairs.', catches: ['every-beginning'] },
    { name: 'Largest size, narrow pieces, wide lines', size: 120000, make: (r, n) => ({ widths: r.ints(n, 1, 2), room: 100000 }), breaks: 'Looking back only as long as the line is not far too wide. Here more than 60,000 pieces fit on a line, so that saves next to nothing.', catches: ['every-beginning'] },
    { name: 'Largest size, all as wide as possible', size: 120000, make: (r, n) => ({ widths: Array(n).fill(1000), room: 1500 }), want: ({ widths }) => Math.ceil(widths.length / 2) * 125000000, breaks: 'Cubes in 64 bits. All pieces but one on a single line would be 120 million wide, and the cube of that comes out as some small or negative number.', catches: ['every-beginning'] },
    { name: 'Largest size, every line exactly full', size: 120000, make: (r, n) => ({ widths: Array(n).fill(1), room: Math.max(1, Math.floor(n / 120)) }), want: () => 0, breaks: 'Two beginnings that cost the same, again and again. If a tie is broken one way here and another way there, the stretches get out of order.', catches: ['every-beginning'] },
    { name: 'Largest size, wider and wider', size: 120000, make: (r, n) => ({ widths: range(0, n).map((i) => 1 + Math.floor((i * 999) / Math.max(1, n - 1))), room: 50000 }), breaks: 'A fixed number of pieces for a line. At first it holds thousands of them, in the end only fifty.', catches: ['every-beginning'] },
  ],
  random: (r, n) => (n ? { widths: r.ints(n, 1, 1000), room: 100000 } : { widths: r.ints(r.int(1, 8), 1, r.pick([4, 9])), room: r.int(1, 16) }),
  worst: (n) => ({ widths: range(0, n).map((i) => 1 + (i * 7919) % 1000), room: 100000 }),

  approaches: [
    {
      id: 'every-beginning',
      name: 'Try every beginning of the last line',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The line that ends with piece i can begin in i places. For 120,000 pieces that makes 7.2 billion tries.',
      idea: [
        'Look at the basket up to some piece. This piece ends a line, and only one thing is open: with which piece does that line begin? Everything in front of it is the same question with fewer pieces.',
        'So go through the pieces from first to last. For each one try every beginning of its line: the lowest cost of all pieces in front, plus the cost of the line. The smallest sum is the lowest cost up to this piece.',
        'The width of a line comes from two sums that are worked out once: all pieces up to its end, minus all pieces in front of it.',
      ],
      right: 'The cost of the earlier lines and the cost of the last one are added and do not influence each other. So for a given beginning, the cheapest way to hang the pieces in front is always best. As every beginning is tried, the cheapest plan is among them.',
      use: 'For up to some thousand pieces, and with any cost, whatever its formula is.',
      views: { lines: LINES, table: { type: 'grid', label: 'pieces: width, cost if a line began here, best' } },
      *steps({ widths, room }) {
        const n = widths.length, total = totals(widths), best = [0], from = [0], row = Array(n).fill('')
        for (let i = 1; i <= n; i++) {
          const tries = range(0, i).map((j) => best[j] + cube(total[i] - total[j] - room)), low = Math.min(...tries), j = tries.indexOf(low), d = total[i] - total[j] - room
          best.push(low); from.push(j); row[i - 1] = low
          yield { at: ['end', 'try'], say: `A line ends with piece ${i}. ${i === 1 ? 'It also begins there' : `Of ${i} beginnings the cheapest is piece ${j + 1}`}: the line is ${some(d)}. ${best[j]} + ${cube(d)} = ${low}.`, vars: { i }, lines: hung(widths, room, from, i), table: table(widths, [range(0, n).map((k) => tries[k] ?? ''), [...row]], { now: [[0, i - 1]], pair: [[1, j]], kept: [[2, i - 1]] }) }
        }
        yield { at: 'done', say: `After the last piece the lowest cost is ${best[n]}.`, vars: {}, lines: hung(widths, room, from, n, 'good'), table: table(widths, [Array(n).fill(''), [...row]], { good: [[2, n - 1]] }) }
        return best[n]
      },
      code: {
        python: `
def lowest_cost(widths, room):
    n = len(widths)
    total = [0]                                  # width of the first 0, 1, 2 ... pieces
    for w in widths:
        total.append(total[-1] + w)
    best = [0] * (n + 1)
    for i in range(1, n + 1):                    #@ end
        best[i] = min(best[j] + abs(total[i] - total[j] - room) ** 3 for j in range(i))    #@ try
    return best[n]                               #@ done
`,
        js: `
function lowestCost(widths, room) {
  const n = widths.length;
  const total = [0];                             // width of the first 0, 1, 2 ... pieces
  for (const w of widths) total.push(total[total.length - 1] + w);
  const best = new Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {                 //@ end
    best[i] = Infinity;
    for (let j = 0; j < i; j++) {
      const d = Math.abs(total[i] - total[j] - room);                  //@ try
      const cost = best[j] + d * d * d;          //@ try
      if (cost < best[i]) best[i] = cost;        //@ try
    }
  }
  return best[n];                                //@ done
}
`,
        java: `
class Solution {
  static long lowestCost(int[] widths, int room) {
    int n = widths.length;
    long[] total = new long[n + 1];              // width of the first 0, 1, 2 ... pieces
    for (int i = 0; i < n; i++) total[i + 1] = total[i] + widths[i];
    double[] best = new double[n + 1];           // a cube may need more than 64 bits
    for (int i = 1; i <= n; i++) {               //@ end
      best[i] = Double.MAX_VALUE;
      for (int j = 0; j < i; j++) {
        double d = Math.abs(total[i] - total[j] - room);               //@ try
        best[i] = Math.min(best[i], best[j] + d * d * d);              //@ try
      }
    }
    return (long) best[n];                       //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

long long lowestCost(const vector<int>& widths, int room) {
  int n = widths.size();
  vector<double> total(n + 1, 0);                // width of the first 0, 1, 2 ... pieces
  for (int i = 0; i < n; i++) total[i + 1] = total[i] + widths[i];
  vector<double> best(n + 1, 0);                 // a cube may need more than 64 bits
  for (int i = 1; i <= n; i++) {                 //@ end
    best[i] = 1e30;
    for (int j = 0; j < i; j++) {
      double d = fabs(total[i] - total[j] - room);                     //@ try
      best[i] = min(best[i], best[j] + d * d * d);                     //@ try
    }
  }
  return best[n];                                //@ done
}
`,
      },
    },
    {
      id: 'stretches',
      name: 'Keep a stretch of ends for each beginning',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each beginning enters the queue once and leaves it at most once. One binary search finds where its stretch begins. 120,000 pieces need about 2 million comparisons.',
      idea: [
        'Compare two beginnings of the last line while the line grows. The one that begins earlier is always wider by the same amount, and the cube gets steeper the further a line is from being full. So the earlier one loses ground with every further piece. Once the later one is at least as good, it stays so.',
        'So write above each end which beginning is best among those known so far. That gives stretches: the earliest beginning first, the latest one last.',
        'The front stretch names the best beginning for the next piece, and so its lowest cost is known. With that the piece behind it becomes a new beginning. It can only be best at the far end of the strip. If it is not worth it for the very last piece, it never is.',
        'Otherwise take away every stretch at the back that the new one beats from its first end on. In the last stretch that is left, a binary search finds the end from which the new one is better.',
      ],
      right: 'For beginnings a < b the line from a is wider by a fixed w. By how much its cost lies above that of the line from b is a function f(x + w) − f(x), where x is how much too wide the line from b is. As the cube of the amount only gets steeper to both sides, this difference never falls while x grows. So the order of two beginnings changes at most once, and always in favour of the later one. That is why each has one stretch, the stretches lie in order, and the border can be found by halving.',
      use: 'When a list is cut into pieces and the cost of a piece grows faster and faster with its length: squares, cubes, any curve that bends upwards. For squares alone there is also a way with straight lines.',
      views: { lines: LINES, table: { type: 'grid', label: 'pieces: width, where its line begins, best' } },
      *steps({ widths, room }) {
        const n = widths.length, total = totals(widths), best = [0], from = [0], cost = (j, i) => best[j] + cube(total[i] - total[j] - room), row = Array(n).fill('')
        const starts = [0], since = [1]
        let front = 0
        // Above each end the piece with which the best line begins, among the beginnings that are known
        const strip = (i) => range(1, n + 1).map((e) => (e <= i ? from[e] : starts.findLast((_, k) => k >= front && (since[k] <= e || k === front))) + 1)
        yield { at: 'begin', say: 'Only one beginning is known so far. So every line begins with piece 1, wherever it ends.', vars: {}, lines: hung(widths, room, [0, 0], 0), table: table(widths, [strip(0), [...row]], { pair: range(0, n).map((c) => [1, c]) }) }
        for (let i = 1; i <= n; i++) {
          const at = []
          if (front + 1 < starts.length && since[front + 1] === i) { front++; at.push('front') }
          const j = starts[front], d = total[i] - total[j] - room
          best.push(cost(j, i)); from.push(j); row[i - 1] = best[i]; at.push('cost')
          since[front] = i + 1
          let rest = '', found = 0
          if (i < n) {
            if (cost(i, n) > cost(starts.at(-1), n)) rest = ` To begin with piece ${i + 1} is not worth it, not even for the last end.`
            else {
              while (starts.length > front && cost(i, since.at(-1)) <= cost(starts.at(-1), since.at(-1))) { starts.pop(); since.pop(); if (!at.includes('pop')) at.push('pop') }
              at.push(starts.length === front ? 'alone' : 'search')
              found = starts.length === front ? i + 1 : range(since.at(-1), n + 1).find((e) => cost(i, e) <= cost(starts.at(-1), e))
              starts.push(i); since.push(found)
              rest = ` To begin with piece ${i + 1} is best from end ${found} on.`
            }
          }
          yield { at, say: `Piece ${i} ends a line that begins with piece ${j + 1} and is ${some(d)}: ${best[j]} + ${cube(d)} = ${best[i]}.${rest}`, vars: { i }, lines: hung(widths, room, from, i), table: table(widths, [strip(i), [...row]], { now: [[1, i - 1]], kept: [[2, i - 1]], pair: found ? range(found, n + 1).map((e) => [1, e - 1]) : [], gone: range(0, i - 1).map((c) => [1, c]) }) }
        }
        yield { at: 'done', say: `The lowest cost up to the last piece is ${best[n]}.`, vars: {}, lines: hung(widths, room, from, n, 'good'), table: table(widths, [strip(n), [...row]], { good: [[2, n - 1]], gone: range(0, n).map((c) => [1, c]) }) }
        return best[n]
      },
      code: {
        python: `
def lowest_cost(widths, room):
    n = len(widths)
    total = [0]                          # width of the first 0, 1, 2 ... pieces
    for w in widths:
        total.append(total[-1] + w)
    best = [0] * (n + 1)

    def cost(j, i):                      # the last line has j pieces in front and ends with i
        d = abs(total[i] - total[j] - room)
        return best[j] + d * d * d

    starts, since, front = [0], [1], 0   #@ begin
    for i in range(1, n + 1):
        if front + 1 < len(starts) and since[front + 1] == i:
            front += 1                   #@ front
        best[i] = cost(starts[front], i)                     #@ cost
        since[front] = i + 1             # what is left of this stretch
        if i == n or cost(i, n) > cost(starts[-1], n):
            continue                     # never the best one
        while len(starts) > front and cost(i, since[-1]) <= cost(starts[-1], since[-1]):
            starts.pop()                 #@ pop
            since.pop()                  #@ pop
        if len(starts) == front:
            since.append(i + 1)          #@ alone
        else:                            # where does i get better than the last one?
            low, high, j = since[-1], n, starts[-1]            #@ search
            a, b = total[i] + room, total[j] + room
            while low < high:
                mid = (low + high) // 2
                x, y = abs(total[mid] - a), abs(total[mid] - b)
                if best[i] + x * x * x <= best[j] + y * y * y:
                    high = mid
                else:
                    low = mid + 1
            since.append(low)            #@ search
        starts.append(i)
    return best[n]                       #@ done
`,
        js: `
function lowestCost(widths, room) {
  const n = widths.length;
  const total = [0];                     // width of the first 0, 1, 2 ... pieces
  for (const w of widths) total.push(total[total.length - 1] + w);
  const best = new Array(n + 1).fill(0);
  function cost(j, i) {                  // the last line has j pieces in front and ends with i
    const d = Math.abs(total[i] - total[j] - room);
    return best[j] + d * d * d;
  }

  const starts = [0], since = [1];       //@ begin
  let front = 0;                         //@ begin
  for (let i = 1; i <= n; i++) {
    if (front + 1 < starts.length && since[front + 1] === i) front++;  //@ front
    best[i] = cost(starts[front], i);    //@ cost
    since[front] = i + 1;                // what is left of this stretch
    // Never the best one?
    if (i === n || cost(i, n) > cost(starts.at(-1), n)) continue;
    while (starts.length > front
      && cost(i, since.at(-1)) <= cost(starts.at(-1), since.at(-1))) {
      starts.pop();                      //@ pop
      since.pop();                       //@ pop
    }
    if (starts.length === front) {
      since.push(i + 1);                 //@ alone
    } else {                             // where does i get better than the last one?
      let low = since.at(-1), high = n;  //@ search
      const last = starts.at(-1);        //@ search
      while (low < high) {
        const mid = (low + high) >> 1;
        if (cost(i, mid) <= cost(last, mid)) high = mid;
        else low = mid + 1;
      }
      since.push(low);                   //@ search
    }
    starts.push(i);
  }
  return best[n];                        //@ done
}
`,
        java: `
class Solution {
  static long[] total;                   // width of the first 0, 1, 2 ... pieces
  static double[] best;                  // a cube may need more than 64 bits
  static int width;

  static double cost(int j, int i) {     // the last line has j pieces in front and ends with i
    double d = Math.abs(total[i] - total[j] - width);
    return best[j] + d * d * d;
  }

  static long lowestCost(int[] widths, int room) {
    int n = widths.length;
    total = new long[n + 1];
    best = new double[n + 1];
    width = room;
    for (int i = 0; i < n; i++) total[i + 1] = total[i] + widths[i];
    int[] starts = new int[n + 1], since = new int[n + 1];
    since[0] = 1;                        //@ begin
    int front = 0, size = 1;             //@ begin
    for (int i = 1; i <= n; i++) {
      if (front + 1 < size && since[front + 1] == i) front++;          //@ front
      best[i] = cost(starts[front], i);  //@ cost
      since[front] = i + 1;              // what is left of this stretch
      // Never the best one?
      if (i == n || cost(i, n) > cost(starts[size - 1], n)) continue;
      while (size > front
          && cost(i, since[size - 1]) <= cost(starts[size - 1], since[size - 1])) {
        size--;                          //@ pop
      }
      int low = i + 1;
      if (size == front) {
        since[size] = low;               //@ alone
      } else {                           // where does i get better than the last one?
        low = since[size - 1];           //@ search
        int high = n, last = starts[size - 1];               //@ search
        while (low < high) {
          int mid = (low + high) / 2;
          if (cost(i, mid) <= cost(last, mid)) high = mid;
          else low = mid + 1;
        }
      }
      starts[size] = i;
      since[size++] = low;
    }
    return (long) best[n];               //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

long long lowestCost(const vector<int>& widths, int room) {
  int n = widths.size();
  vector<double> total(n + 1, 0);        // width of the first 0, 1, 2 ... pieces
  for (int i = 0; i < n; i++) total[i + 1] = total[i] + widths[i];
  vector<double> best(n + 1, 0);         // a cube may need more than 64 bits
  auto cost = [&](int j, int i) {        // the last line has j pieces in front and ends with i
    double d = fabs(total[i] - total[j] - room);
    return best[j] + d * d * d;
  };

  vector<int> starts = {0}, since = {1};                     //@ begin
  size_t front = 0;                      //@ begin
  for (int i = 1; i <= n; i++) {
    if (front + 1 < starts.size() && since[front + 1] == i) front++;   //@ front
    best[i] = cost(starts[front], i);    //@ cost
    since[front] = i + 1;                // what is left of this stretch
    // Never the best one?
    if (i == n || cost(i, n) > cost(starts.back(), n)) continue;
    while (starts.size() > front
           && cost(i, since.back()) <= cost(starts.back(), since.back())) {
      starts.pop_back();                 //@ pop
      since.pop_back();                  //@ pop
    }
    if (starts.size() == front) {
      since.push_back(i + 1);            //@ alone
    } else {                             // where does i get better than the last one?
      int low = since.back(), high = n, last = starts.back();                    //@ search
      while (low < high) {
        int mid = (low + high) / 2;
        if (cost(i, mid) <= cost(last, mid)) high = mid;
        else low = mid + 1;
      }
      since.push_back(low);              //@ search
    }
    starts.push_back(i);
  }
  return best[n];                        //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fills each line as well as it can',
      js: `
function lowestCost(widths, room) {
  let sum = 0, width = 0;
  for (const w of widths) {
    if (width > 0 && Math.abs(width + w - room) >= Math.abs(width - room)) {
      sum += Math.abs(width - room) ** 3;
      width = 0;
    }
    width += w;
  }
  return sum + Math.abs(width - room) ** 3;
}
`,
    },
    {
      name: 'Never hangs more than fits',
      js: `
function lowestCost(widths, room) {
  const n = widths.length, best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 1; i <= n; i++) {
    let width = 0;
    for (let j = i - 1; j >= 0; j--) {
      width += widths[j];
      if (width > room && j < i - 1) break;
      best[i] = Math.min(best[i], best[j] + Math.abs(width - room) ** 3);
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Lets the last line go free',
      js: `
function lowestCost(widths, room) {
  const n = widths.length, best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 1; i <= n; i++) {
    let width = 0;
    for (let j = i - 1; j >= 0; j--) {
      width += widths[j];
      if (width > 2 * room + 1000) break;
      best[i] = Math.min(best[i], best[j] + (i === n && width <= room ? 0 : Math.abs(width - room) ** 3));
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Moves the beginning on while that helps',
      js: `
function lowestCost(widths, room) {
  const n = widths.length, total = [0], best = [0];
  for (const w of widths) total.push(total[total.length - 1] + w);
  const cost = (j, i) => best[j] + Math.abs(total[i] - total[j] - room) ** 3;
  let j = 0;
  for (let i = 1; i <= n; i++) {
    while (j + 1 < i && cost(j + 1, i) <= cost(j, i)) j++;
    best.push(cost(j, i));
  }
  return best[n];
}
`,
    },
    {
      name: 'Keeps the sign of the cube',
      js: `
function lowestCost(widths, room) {
  const n = widths.length, best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 1; i <= n; i++) {
    let width = 0;
    for (let j = i - 1; j >= 0; j--) {
      width += widths[j];
      if (width > 2 * room + 1000) break;
      best[i] = Math.min(best[i], best[j] + (room - width) ** 3);
    }
  }
  return best[n];
}
`,
    },
    {
      name: 'Cubes in 32 bits',
      js: `
function lowestCost(widths, room) {
  const n = widths.length, best = new Array(n + 1).fill(Infinity);
  best[0] = 0;
  for (let i = 1; i <= n; i++) {
    let width = 0;
    for (let j = i - 1; j >= 0; j--) {
      width += widths[j];
      if (width > 2 * room + 1000) break;
      const d = Math.abs(width - room);
      best[i] = Math.min(best[i], best[j] + Math.imul(Math.imul(d, d), d));
    }
  }
  return best[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Each line as full as it can be', text: 'A line that is nearly full now can leave the next piece alone. 8 + 4 costs 1, and the 4 behind it 343. Giving the 8 a line of its own costs 27, and the two 4s together cost 27 as well.', wrong: 'Fills each line as well as it can', shows: { widths: [8, 4, 4], room: 11 } },
    { title: 'Stopping when the line is full', text: 'Being too wide is no worse than being too narrow. A line with one more piece may be the cheaper one.', wrong: 'Never hangs more than fits', shows: { widths: [5, 3, 4], room: 11 } },
    { title: 'Carrying on from the last best beginning', text: 'The best beginning never moves back, and that is true. But on the way forward it can get worse first and then better. Whoever looks only one step ahead stays where the first step goes up.', wrong: 'Moves the beginning on while that helps', shows: { widths: [3, 4, 3, 2], room: 8 } },
    { title: 'A cube keeps its sign', text: 'With `room` minus the width, a line that is too wide gets a negative cost and looks like a present. Take the amount first, then the cube.', wrong: 'Keeps the sign of the cube', shows: { widths: [5, 3, 4], room: 11 } },
    { title: 'Numbers that are too large', text: 'The cube of 99,999 needs about 50 bits. And the code also compares lines that nobody would hang, with up to all pieces on one of them: that can go far beyond 64 bits. Decimal numbers are right here, because every cost below 2⁵³ stays exact, and the best plan never costs more.' },
  ],
  questions: [
    { q: 'Why does the trick with straight lines not work here?', a: 'For squares, (end − begin − room)² can be split into a part for the end, a part for the begin and one product of both. So each beginning becomes a straight line. A cube with an amount around it can’t be split like that. What is left is that the difference of two beginnings only goes one way, and that is enough.' },
    { q: 'Does it work for other costs as well?', a: 'For every cost that bends upwards on both sides of the full line, such as d · d, d · d · d · d or also plain d. It fails for a cost that flattens out, such as the square root of d. There an earlier beginning can win again later.' },
    { q: 'Is it not enough to look only at lines that are not far too wide?', a: 'With wide pieces it is: then few of them fit on a line. But with pieces of width 1 or 2 and a line of 100,000, each end has tens of thousands of beginnings that could be right, and that for 120,000 ends.' },
    { q: 'How do I get the lines themselves?', a: 'Write down for each piece which beginning was best when it ended a line. From the last piece go to its beginning, from there to the piece in front of it, and so on.' },
    { q: 'Is there a way without a queue?', a: 'Yes, by halving the list. Work out the left half, let it offer its beginnings to all ends of the right half, and then do the right half. As the best beginning never moves back, this offer takes n log n steps, and the whole way n log² n.' },
  ],
  related: ['lines-of-a-paragraph-with-even-edges', 'cut-a-row-into-pieces-pay-the-largest-of-each', 'cheapest-jumps-with-a-squared-price'],
}
