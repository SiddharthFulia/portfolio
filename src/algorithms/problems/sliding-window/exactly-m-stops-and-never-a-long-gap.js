const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs, last = 'and') => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}` : String(xs[0]))
const nightsOf = (n) => (n === 1 ? '1 night' : `${n} nights`)
const signed = (x) => String(x).replace('-', '−')
const plus = (a, b) => `${signed(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`
const harbours = (a, b) => (a === b ? `harbour ${a}` : b === a + 1 ? `harbour ${a} or ${b}` : `the harbours ${a} to ${b}`)
const row = (r, cols) => cols.map((c) => [r, c])
/** Harbours are numbered from 1, as on a sea chart. Place 0 is the start. */
const NUMBERS = (n) => range(1, n + 1)
/** The cheapest trip for one extra price, with everything a picture needs */
function sail(fees, skip, extra) {
  const n = fees.length, total = [0], stays = [0], from = [0], queue = [0], walk = []
  for (let i = 1; i <= n; i++) {
    const left = queue[0] < i - skip - 1
    if (left) queue.shift()
    const j = queue[0]
    total[i] = total[j] + fees[i - 1] + extra; stays[i] = stays[j] + 1; from[i] = j
    walk.push({ i, j, left, waiting: [...queue] })
    while (queue.length && total[queue.at(-1)] >= total[i]) queue.pop()
    queue.push(i)
  }
  const gone = queue[0] < n - skip
  if (gone) queue.shift()
  const last = queue[0], stops = []
  for (let i = last; i; i = from[i]) stops.unshift(i)
  return { total, stays, last, stops, walk }
}

/** Right answers as texts. Some of the wrong ones are one of these with a place changed. */
const DIALLED = `
function cheapestTrip(fees, nights, skip) {
  const n = fees.length;
  if (nights > n || nights < Math.floor(n / (skip + 1))) return -1;
  const dearest = fees.reduce((a, b) => Math.max(a, b), 0);
  const total = new Float64Array(n + 1), stays = new Int32Array(n + 1), queue = new Int32Array(n + 1);
  let low = -dearest, high = dearest * nights, best = 0;
  while (low <= high) {
    const extra = Math.floor((low + high) / 2);
    let head = 0, tail = 1;
    queue[0] = 0;
    for (let i = 1; i <= n; i++) {
      if (queue[head] < i - skip - 1) head++;
      const j = queue[head];
      total[i] = total[j] + fees[i - 1] + extra;
      stays[i] = stays[j] + 1;
      while (tail > head && total[queue[tail - 1]] >= total[i]) tail--;
      queue[tail++] = i;
    }
    if (queue[head] < n - skip) head++;
    const last = queue[head];
    best = Math.max(best, total[last] - extra * nights);
    if (stays[last] > nights) low = extra + 1; else high = extra - 1;
  }
  return best;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), DIALLED)

export default {
  rank: 4040,
  title: 'Exactly m stops and never a long gap',
  known: ['Lagrangian relaxation', "aliens trick", 'monotonic queue'],
  also: ['choose exactly k elements with bounded gaps', 'lambda optimization', 'minimum cost of exactly m picks', 'parametric search over a penalty'],
  level: 'very hard',
  sections: ['dp-sequences', 'binary-search'],
  parts: { 'sliding-window': 'monotonic-queue', 'dp-sequences': 'house-robber', 'binary-search': 'on-the-answer' },
  tags: ['sliding window', 'dynamic programming', 'binary search', 'queue'],
  topics: ['queues', 'searching'],
  about: 'A sailing trip has a fixed number of nights and not enough water to pass many harbours in a row. Find the cheapest stops.',

  task: [
    'You sail along a coast, always in one direction. `fees` says what a night costs in each harbour, in the order in which you come past them.',
    'Your holiday has exactly `nights` nights, and you spend each one in another harbour. The water on board allows you to pass at most `skip` harbours in a row without a stop. This also holds before the first stop and behind the last one.',
    'Return the lowest sum of fees for such a trip, or -1 if there is none. With `skip` = 0 you have to stop everywhere.',
  ],
  call: {
    name: 'cheapestTrip',
    takes: {
      fees: { type: 'int[]', label: 'Fee of each harbour', min: 0, max: 1000000, least: 1, upTo: 80000, most: 9 },
      nights: { type: 'int', label: 'Nights', min: 1, max: 80000, most: 9 },
      skip: { type: 'int', label: 'Harbours passed in a row at most', min: 0, max: 80000, most: 9 },
    },
    gives: 'long',
  },
  examples: [
    { in: { fees: [2, 1, 7, 8, 6, 2, 5, 1], nights: 4, skip: 2 }, out: 10, why: 'Stop in the harbours 2, 5, 6 and 8, counted from 1. That makes 1 + 6 + 2 + 1 = 10. The four cheapest ones, 1, 2, 6 and 8, cost only 6, but between 2 and 6 you would pass three harbours in a row.' },
    { in: { fees: [2, 1, 8, 3, 1], nights: 1, skip: 2 }, out: 8, why: 'With one stop only the harbour in the middle is near enough to both ends, so you have to pay its 8.' },
    { in: { fees: [3, 9, 4, 2, 5, 7, 1], nights: 1, skip: 2 }, out: -1, why: 'One stop cuts the seven harbours into two parts. With six others, one part always has three or more.' },
  ],
  limits: [
    { is: '1 to 80,000 harbours and as many nights', so: 'A table with a row for each night has billions of cells.', met: ({ fees, nights }) => fees.length === 80000 && nights === 80000 },
    { is: 'Fees from 0 to 1,000,000', so: 'The sum can reach 80 billion, far more than 32 bits hold.' },
    { is: 'You may pass 0 to 80,000 harbours in a row', so: 'The window that is looked back on can be as long as the whole coast.' },
  ],
  hints: [
    'Forget the number of nights for a moment. Then one walk along the coast is enough: what does the cheapest trip cost that stops here? Which harbours can the stop before be in, and how do you know the cheapest of them without looking at all?',
    'A row of such numbers for every night would be right, but far too slow. What happens to the cheapest free trip if every harbour gets dearer by the same amount? And if every one gets cheaper?',
    'Search for this extra price by halving. For every extra price, the cheapest total minus `nights` times the extra is never more than the answer. So you need no price that hits the number of nights. Which of these values do you keep?',
  ],
  asks: {
    views: { coast: { type: 'grid', label: 'harbours from 1 on and their fees' } },
    *steps({ fees, nights, skip }) {
      const draw = (say, tone = {}) => ({ say, coast: { rows: [fees], top: NUMBERS(fees.length), left: ['fee'], tone: Object.fromEntries(Object.entries(tone).map(([t, ids]) => [t, ids.map((i) => [0, i - 1])])) } })
      yield draw(`Eight harbours. The trip has ${nights} nights, and at most ${skip} harbours may be passed in a row.`)
      yield draw('The four cheapest harbours cost 2 + 1 + 2 + 1 = 6. But 3, 4 and 5 lie between two stops, one too many.', { pair: [1, 2, 6, 8], bad: [3, 4, 5] })
      yield draw('2, 5 and 8 cost 8, and no gap is too long. But these are only 3 nights.', { bad: [2, 5, 8] })
      yield draw('2, 5, 6 and 7 cost 14. Only harbour 8 is passed at the end, that is allowed. It can be cheaper.', { pair: [2, 5, 6, 7] })
      yield draw('2, 5, 6 and 8 cost 1 + 6 + 2 + 1 = 10. No trip with 4 nights is cheaper, so return 10.', { good: [2, 5, 6, 8] })
    },
  },
  hidden: [
    { name: 'A single harbour', in: { fees: [5], nights: 1, skip: 0 }, breaks: 'Code that needs a stop before this one. Here the only stop comes right behind the start.', catches: ['Takes the gap for the distance'] },
    { name: 'More nights than harbours', in: { fees: [3, 1], nights: 3, skip: 2 }, breaks: 'Returning the sum of all fees. Two harbours cannot fill three nights, so there is no trip.', catches: ['Takes the cheapest harbours'] },
    { name: 'Too few nights', in: { fees: [4, 1, 2, 1, 3, 5], nights: 1, skip: 2 }, breaks: 'Adding up fees without a look at the gaps. One stop cannot serve six harbours when only two may be passed.', catches: ['Takes the cheapest harbours', 'Forgets the way home'] },
    { name: 'A cheap beginning', in: { fees: [1, 2, 9, 8, 7, 9], nights: 2, skip: 3 }, breaks: 'Forgetting the way home. The two cheapest stops lie at the start, and then four harbours would be left to pass.', catches: ['Takes the cheapest harbours', 'Forgets the way home', 'Takes the gap for the distance'] },
    { name: 'All fees equal', in: { fees: [4, 4, 4, 4, 4, 4, 4], nights: 4, skip: 3 }, breaks: 'Waiting for an extra price that gives exactly 4 nights. At −4 all trips cost the same, below it 7 nights are best, above it 1 or 2.', catches: ['Waits for a price that hits the number', 'Tries extra prices only from 0 on'] },
    { name: 'The dear harbours are the only ones', in: { fees: [0, 9, 1, 8, 0], nights: 2, skip: 1 }, breaks: 'Ending the search at the dearest fee. A third night would save all 17, so the extra price has to go up to 17.', catches: ['Takes the cheapest harbours', 'Ends the dial at the dearest fee', 'Forgets the way home', 'Takes the gap for the distance'] },
    { name: 'More nights than you would like', in: { fees: [7, 3, 8, 1, 3, 2, 4, 8], nights: 5, skip: 1 }, breaks: 'Trying extra prices from 0 on. The cheapest trip of all has four nights, and without a discount nobody wants a fifth.', catches: ['Tries extra prices only from 0 on'] },
    { name: 'Gaps of full length', in: { fees: [1, 1, 9, 2, 1, 8, 1, 2], nights: 2, skip: 2 }, breaks: 'Reading the number of passed harbours as the distance to the next stop. The stops 3 and 6 are three apart, with two harbours between them.', catches: ['Takes the cheapest harbours', 'Ends the dial at the dearest fee', 'Forgets the way home', 'Takes the gap for the distance'] },
    { name: 'Free harbours', in: { fees: [0, 0, 0, 0, 0, 0], nights: 3, skip: 2 }, breaks: 'Taking 0 for "no trip found". The trip exists and costs nothing.', catches: ['Waits for a price that hits the number'] },
    { name: 'A stop in every harbour', in: { fees: [6, 0, 3, 9], nights: 4, skip: 0 }, breaks: 'Passing at least one harbour between two stops. Here every one has to be taken.', catches: ['Takes the gap for the distance'] },
    { name: 'Largest size, by chance', size: 80000, make: (r, n) => ({ fees: r.ints(n, 1, 1000000), nights: Math.ceil(n * 0.8), skip: Math.min(20, n) }), breaks: 'A table with a row for each night. 64,000 rows hold three billion cells.', catches: ['Tries extra prices only from 0 on', 'Adds up in 32 bits', 'a-row-for-each-night'] },
    { name: 'Largest size, every second one', size: 80000, make: (r, n) => ({ fees: range(0, n - 1 + (n % 2)).map((i) => (i % 2 ? 1000000 : 0)), nights: (n - 1) >> 1, skip: 1 }), want: ({ nights }) => nights * 1000000, breaks: 'Ending the search for the extra price too early. The dear harbours are forced, and one night more would save 40 billion at once.', catches: ['Takes the cheapest harbours', 'Waits for a price that hits the number', 'Ends the dial at the dearest fee', 'Takes the gap for the distance', 'Adds up in 32 bits', 'a-row-for-each-night'] },
    { name: 'Largest size, a night in each', size: 80000, make: (r, n) => ({ fees: Array(n).fill(1000000), nights: n, skip: 0 }), want: ({ nights }) => nights * 1000000, breaks: 'Adding up in 32 bits. This is the largest sum there can be, 80 billion.', catches: ['Takes the gap for the distance', 'Adds up in 32 bits', 'a-row-for-each-night'] },
    { name: 'Largest size, all fees equal', size: 80000, make: (r, n) => ({ fees: Array(n).fill(999983), nights: Math.ceil(n * 0.7), skip: 5 }), want: ({ nights }) => nights * 999983, breaks: 'Looking for the one extra price with the right number of nights. At −999,983 every trip costs the same, and no other price comes near.', catches: ['Waits for a price that hits the number', 'Tries extra prices only from 0 on', 'Adds up in 32 bits', 'a-row-for-each-night'] },
    { name: 'Largest size, dearer and dearer', size: 80000, make: (r, n) => ({ fees: range(0, n).map((i) => 12 * i), nights: Math.ceil(n * 0.8), skip: n }), want: ({ nights }) => 6 * nights * (nights - 1), breaks: 'A window that never lets anything go. All harbours stay in reach, so looking through it for the cheapest one takes too long.', catches: ['Tries extra prices only from 0 on', 'Adds up in 32 bits', 'a-row-for-each-night'] },
  ],
  random(r, n) {
    if (n) return { fees: r.ints(n, 0, 1000000), nights: Math.ceil(n / 2), skip: 3 }
    const few = r.int(1, 8)
    const skip = r.int(0, 4), least = Math.max(1, Math.floor(few / (skip + 1)))
    return { fees: r.ints(few, 0, r.pick([2, 9, 30])), nights: r.int(0, 2) ? r.int(1, few) : least, skip }
  },
  worst: (n) => ({ fees: range(0, n).map((i) => (i * 7919) % 1000), nights: Math.max(1, n >> 1), skip: n }),

  approaches: [
    {
      id: 'a-row-for-each-night',
      name: 'Fill a row for each night, with a window',
      time: 'O(n · m)', space: 'O(n)', growth: false,
      cost: 'For n harbours and m nights. Each of the m rows has up to n cells, and every cell costs the same little work. With 80,000 harbours and 64,000 nights these are three billion cells.',
      idea: [
        'Ask for more than you need: what does the cheapest trip cost whose night number t is spent in harbour i? One row of a table holds the answers for one t.',
        'The night before was in one of the last `skip + 1` harbours before i. So take the lowest number there, one row higher, and add the fee of i. For the first night there is only the start, with 0.',
        'These harbours are a window that moves on by one with i. A queue keeps only those that can still be the cheapest: a new one throws out all before it that are not cheaper. Then the lowest number always stands at the front.',
        'After the last night at most `skip` harbours may be left. The lowest number among these last cells is the answer.',
      ],
      right: 'Every trip with t nights that ends in i comes out of one with t − 1 nights that ends in reach before i. If the shorter one were not the cheapest for its harbour, it could be exchanged for that one. And the queue throws out only harbours that are no cheaper than a later one. The later one stays in reach longer, so they are never missed.',
      use: 'When there are few nights, up to about a hundred. Then it is short, and it gives the answer for every smaller number of nights as well.',
      views: { table: { type: 'grid', look: 'table', label: 'lowest sum if stop 1, 2, 3 … is in this harbour' } },
      *steps({ fees, nights, skip }) {
        const n = fees.length, rows = [[0, ...Array(n).fill(Infinity)]]
        const cells = (upTo = n) => [fees, ...rows.slice(1).map((r, t) => r.slice(1).map((x, k) => (t === rows.length - 2 && k >= upTo ? '' : x < Infinity ? x : '–')))]
        const show = (tone = {}, upTo) => ({ table: { rows: cells(upTo), top: NUMBERS(n), left: ['fee', ...range(1, rows.length).map((t) => `stop ${t}`)], tone } })
        yield { at: 'begin', say: `Before the first night only the start is possible, and it costs nothing. At most ${skip} ${skip === 1 ? 'harbour' : 'harbours'} may be passed in a row.`, vars: {}, ...show() }
        for (let night = 1; night <= nights; night++) {
          const before = rows.at(-1), now = Array(n + 1).fill(Infinity)
          rows.push(now)
          for (let i = night; i <= n; i++) {
            const from = Math.max(0, i - skip - 1), near = range(from, i), low = Math.min(...near.map((j) => before[j])), j = near.findLast((x) => before[x] === low)
            now[i] = low + fees[i - 1]
            if (night !== 2 || n > 9) continue
            yield { at: [...(i === night ? ['row'] : []), 'enter', ...(from > night - 1 ? ['leave'] : []), 'stay', ...(i === n ? ['down'] : [])], say: `Night 2 in harbour ${i}: the first one was in ${harbours(Math.max(1, from), i - 1)}. ${low < Infinity ? `The lowest sum there is ${low}, and ${low} + ${fees[i - 1]} = ${now[i]}.` : near.length > 1 ? 'None of them can be the first stop.' : 'But that can’t be the first stop.'}`, vars: { night }, ...show({ pair: near.filter((x) => x && x !== j).map((x) => [1, x - 1]), [low < Infinity ? 'kept' : 'bad']: [[1, j - 1]], now: [[2, i - 1]] }, i) }
          }
          const open = range(1, n + 1).filter((i) => now[i] < Infinity)
          if (night !== 2 || n > 9) yield { at: night > n ? ['row', 'down'] : ['row', 'enter', 'stay', 'down'], say: night === 1 ? `The first stop is ${skip ? `one of ${harbours(1, Math.min(n, skip + 1))}` : 'harbour 1'}, and the trip costs its fee so far.` : open.length ? `Stop ${night}: for each harbour take the lowest of the ${skip + 1} cells before it, one row higher, and add its fee.` : `No harbour can be stop ${night}.`, vars: { night }, ...show({ now: row(night, open.map((i) => i - 1)) }) }
        }
        const last = rows.at(-1), ends = range(Math.max(1, n - skip), n + 1), best = Math.min(...ends.map((i) => last[i]))
        yield { at: 'end', say: best < Infinity ? `After the last night at most ${skip} may be passed on the way home. The lowest sum in ${ends.length > 1 ? 'these last cells' : 'the last cell'} is ${best}.` : 'None of the last cells holds a number, so there is no such trip. Return -1.', vars: {}, ...show(best < Infinity ? { pair: row(nights, ends.map((i) => i - 1)), good: [[nights, ends.find((i) => last[i] === best) - 1]] } : { bad: row(nights, ends.map((i) => i - 1)) }) }
        return best < Infinity ? best : -1
      },
      code: {
        python: `
def cheapest_trip(fees, nights, skip):
    n, far = len(fees), float("inf")
    before = [0] + [far] * n                     #@ begin
    for night in range(1, nights + 1):
        row = [far] * (n + 1)                    #@ row
        queue, head = [], 0                      #@ row
        for i in range(night, n + 1):
            while len(queue) > head and before[queue[-1]] >= before[i - 1]:   #@ enter
                queue.pop()
            queue.append(i - 1)                  #@ enter
            if queue[head] < i - skip - 1:       #@ leave
                head += 1
            row[i] = before[queue[head]] + fees[i - 1]   #@ stay
        before = row                             #@ down
    best = min(before[max(0, n - skip):])        #@ end
    return best if best < far else -1            #@ end
`,
        js: `
function cheapestTrip(fees, nights, skip) {
  const n = fees.length, queue = new Int32Array(n + 1);
  let before = new Array(n + 1).fill(Infinity);  //@ begin
  before[0] = 0;                                 //@ begin
  for (let night = 1; night <= nights; night++) {
    const row = new Array(n + 1).fill(Infinity);   //@ row
    let head = 0, tail = 0;                      //@ row
    for (let i = night; i <= n; i++) {
      while (tail > head && before[queue[tail - 1]] >= before[i - 1]) tail--;   //@ enter
      queue[tail++] = i - 1;                     //@ enter
      if (queue[head] < i - skip - 1) head++;    //@ leave
      row[i] = before[queue[head]] + fees[i - 1];   //@ stay
    }
    before = row;                                //@ down
  }
  let best = Infinity;
  for (let i = Math.max(0, n - skip); i <= n; i++) best = Math.min(best, before[i]);   //@ end
  return best < Infinity ? best : -1;            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long cheapestTrip(int[] fees, int nights, int skip) {
    int n = fees.length;
    int[] queue = new int[n + 1];
    long far = Long.MAX_VALUE / 2, best = far;
    long[] before = new long[n + 1];             //@ begin
    Arrays.fill(before, 1, n + 1, far);          //@ begin
    for (int night = 1; night <= nights; night++) {
      long[] row = new long[n + 1];              //@ row
      Arrays.fill(row, far);                     //@ row
      int head = 0, tail = 0;                    //@ row
      for (int i = night; i <= n; i++) {
        while (tail > head && before[queue[tail - 1]] >= before[i - 1]) tail--;   //@ enter
        queue[tail++] = i - 1;                   //@ enter
        if (queue[head] < i - skip - 1) head++;  //@ leave
        row[i] = Math.min(far, before[queue[head]] + fees[i - 1]);   //@ stay
      }
      before = row;                              //@ down
    }
    for (int i = Math.max(0, n - skip); i <= n; i++) best = Math.min(best, before[i]);   //@ end
    return best < far ? best : -1;               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long cheapestTrip(const vector<int>& fees, int nights, int skip) {
  const int n = fees.size();
  const long long far = 1e18;
  vector<int> queue(n + 1);
  vector<long long> before(n + 1, far);          //@ begin
  before[0] = 0;                                 //@ begin
  for (int night = 1; night <= nights; night++) {
    vector<long long> row(n + 1, far);           //@ row
    int head = 0, tail = 0;                      //@ row
    for (int i = night; i <= n; i++) {
      while (tail > head && before[queue[tail - 1]] >= before[i - 1]) tail--;   //@ enter
      queue[tail++] = i - 1;                     //@ enter
      if (queue[head] < i - skip - 1) head++;    //@ leave
      row[i] = min(far, before[queue[head]] + fees[i - 1]);   //@ stay
    }
    swap(before, row);                           //@ down
  }
  long long best = far;
  for (int i = max(0, n - skip); i <= n; i++) best = min(best, before[i]);   //@ end
  return best < far ? best : -1;                 //@ end
}
`,
      },
    },
    {
      id: 'dial-an-extra-price',
      name: 'Turn a dial that makes every night dearer',
      time: 'O(n · log(m · v))', space: 'O(n)', growth: false,
      cost: 'For n harbours, m nights and a dearest fee of v. One walk along the coast takes n steps, and each walk halves the range of extra prices. With the largest numbers 37 walks are enough.',
      idea: [
        'With a free number of nights, one walk is enough: the cheapest trip up to a stop in harbour i costs its fee plus the lowest total among the last `skip + 1` harbours. A queue holds this window.',
        'Now imagine a dial that adds the same **extra price** to every night. The higher it is, the fewer nights the cheapest trip has. Below 0 it is a discount, and trips with many nights win.',
        'For each extra price, take the cheapest trip and subtract the extra price for exactly `nights` nights. What is left can never be more than the answer, because the wanted trip took part in the comparison too.',
        'Turn the dial up when the trip has too many nights, else down, and halve the range each time. The **largest** value you meet is the answer, even if no trip had the right number of nights.',
      ],
      right: [
        'Let e be the extra price. The wanted trip costs the answer plus e for each of its nights, and the cheapest one costs no more. So no value is ever above the answer.',
        'And one value reaches it, because each further night saves no more than the one before. Take the cheapest trip with one night less and the one with one night more than wanted. For some j, stage j + 1 of the longer one lies inside stage j of the shorter one. Swap the rest of the two trips there: no gap gets too long, both now have the wanted number, and together they cost the same. So the answer is at most the average of the two.',
        'If e lies between what the next night saves and what the last one saved, no other number of nights is cheaper than the wanted one. All fees are whole, so a whole e will do.',
      ],
      use: 'When exactly m things have to be chosen and each further one helps less than the last. Check this first, otherwise you only get a lower bound.',
      views: { coast: { type: 'grid', label: 'harbours, with the extra price in the total' }, tries: { type: 'grid', look: 'table', label: 'what each turn of the dial says' } },
      *steps({ fees, nights, skip }) {
        const n = fees.length, top = NUMBERS(n), dearest = Math.max(...fees), tries = []
        const coast = (trip, tone = {}, upTo = n) => ({ rows: [fees, top.map((i) => (trip && i <= upTo ? trip.total[i] : '')), top.map((i) => (trip && i <= upTo ? trip.stays[i] : ''))], top, left: ['fee', 'total', 'nights'], tone })
        const told = () => { const most = Math.max(...tries.map((t) => t[2])); return { rows: [0, 1, 2].map((k) => (tries.length ? tries.map((t) => t[k]) : [''])), left: ['extra', 'nights', 'value'], tone: tries.length ? { good: [[2, tries.findIndex((t) => t[2] === most)]] } : {} } }
        if (nights > n || nights < Math.floor(n / (skip + 1))) { yield { at: 'never', say: nights > n ? `${nights} nights need ${nights} harbours, but there are only ${n}. Return -1.` : `${nightsOf(nights)} cannot do: with gaps of at most ${skip} at least ${Math.floor(n / (skip + 1))} are needed. Return -1.`, vars: {}, coast: coast(null, { bad: row(0, range(0, n)) }), tries: told() }; return -1 }
        let low = -dearest, high = dearest * nights, best = 0, kept = null
        yield { at: 'begin', say: `The extra price lies between ${signed(low)} and ${high}. Below 0 it is a discount. No trip costs less than 0, so best is 0 at first.`, vars: { low, high, best }, coast: coast(null), tries: told() }
        while (low <= high) {
          const extra = Math.floor((low + high) / 2), trip = sail(fees, skip, extra), { total, stays, last, stops } = trip
          if (!tries.length && n < 10) for (const { i, j, left, waiting } of trip.walk) {
            const price = `Harbour ${i} costs ${plus(fees[i - 1], extra)} = ${signed(fees[i - 1] + extra)}`
            yield { at: [...(i === 1 ? ['turn'] : []), ...(left ? ['leave'] : []), 'stay', 'enter'], say: `${price}. ${j ? `The cheapest stop in reach is ${j}, with ${signed(total[j])}. Together ${signed(total[i])}.` : 'It can be reached from the start, which costs nothing.'}`, vars: { low, high, extra, best }, coast: coast(trip, { now: [[1, i - 1]], pair: row(1, waiting.filter((x) => x && x !== j).map((x) => x - 1)), ...(j ? { kept: [[1, j - 1]] } : {}) }, i), tries: told() }
          }
          const value = total[last] - extra * nights, more = stays[last] > nights, was = best
          tries.push([extra, stays[last], value])
          best = Math.max(best, value)
          if (best === value) kept = trip
          const now = `${signed(total[last])} ${extra < 0 ? '+' : '−'} ${nights} · ${Math.abs(extra)} = ${signed(value)}`
          if (more) low = extra + 1; else high = extra - 1
          yield { at: [...(tries.length > 1 || n > 9 ? ['turn'] : []), 'home', 'back', more ? 'up' : 'down'], say: `Extra ${signed(extra)}: the cheapest trip takes ${nightsOf(stays[last])} and costs ${signed(total[last])}. Value ${now}. ${more ? 'Too many nights, so dial up.' : stays[last] < nights ? 'Too few nights, so dial down.' : 'The number is right.'}`, vars: { low, high, extra, best }, coast: coast(trip, { [value > was || best === value ? 'good' : 'now']: [...row(0, stops.map((i) => i - 1)), ...(last ? [[1, last - 1]] : [])] }), tries: told() }
        }
        const hit = tries.some((t) => t[1] === nights && t[2] === best), at = tries.find((t) => t[2] === best)
        yield { at: 'end', say: hit || !at ? `The range is empty. The largest value is ${best}, and that is the lowest sum of fees.` : `No try took ${nightsOf(nights)}. But at ${signed(at[0])} a trip with ${nights} costs as much as the one with ${at[1]}. So ${best} is right.`, vars: { best }, coast: coast(kept), tries: told() }
        return best
      },
      code: {
        python: `
def cheapest_trip(fees, nights, skip):
    n = len(fees)
    if nights > n or nights < n // (skip + 1):
        return -1                                #@ never
    low, high, best = -max(fees), max(fees) * nights, 0   #@ begin
    while low <= high:
        extra = (low + high) // 2                #@ turn
        total, stays = [0] * (n + 1), [0] * (n + 1)
        queue, head = [0], 0                     #@ turn
        for i, fee in enumerate(fees, 1):
            if queue[head] < i - skip - 1:       #@ leave
                head += 1
            j = queue[head]
            here = total[i] = total[j] + fee + extra   #@ stay
            stays[i] = stays[j] + 1              #@ stay
            while len(queue) > head and total[queue[-1]] >= here:   #@ enter
                queue.pop()
            queue.append(i)                      #@ enter
        if queue[head] < n - skip:               #@ home
            head += 1
        last = queue[head]                       #@ home
        best = max(best, total[last] - extra * nights)   #@ back
        if stays[last] > nights:
            low = extra + 1                      #@ up
        else:
            high = extra - 1                     #@ down
    return best                                  #@ end
`,
        js: `
function cheapestTrip(fees, nights, skip) {
  const n = fees.length;
  if (nights > n || nights < Math.floor(n / (skip + 1))) return -1;   //@ never
  let dearest = 0;
  for (const fee of fees) dearest = Math.max(dearest, fee);
  const total = new Float64Array(n + 1), stays = new Int32Array(n + 1);
  const queue = new Int32Array(n + 1);
  let low = -dearest, high = dearest * nights, best = 0;   //@ begin
  while (low <= high) {
    const extra = Math.floor((low + high) / 2);  //@ turn
    let head = 0, tail = 1;                      //@ turn
    queue[0] = 0;                                //@ turn
    for (let i = 1; i <= n; i++) {
      if (queue[head] < i - skip - 1) head++;    //@ leave
      const j = queue[head];
      total[i] = total[j] + fees[i - 1] + extra;   //@ stay
      stays[i] = stays[j] + 1;                   //@ stay
      while (tail > head && total[queue[tail - 1]] >= total[i]) tail--;   //@ enter
      queue[tail++] = i;                         //@ enter
    }
    if (queue[head] < n - skip) head++;          //@ home
    const last = queue[head];                    //@ home
    best = Math.max(best, total[last] - extra * nights);   //@ back
    if (stays[last] > nights) low = extra + 1;   //@ up
    else high = extra - 1;                       //@ down
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static long cheapestTrip(int[] fees, int nights, int skip) {
    int n = fees.length;
    if (nights > n || nights < n / (skip + 1)) return -1;   //@ never
    long dearest = 0;
    for (int fee : fees) dearest = Math.max(dearest, fee);
    long[] total = new long[n + 1];
    int[] stays = new int[n + 1], queue = new int[n + 1];
    long low = -dearest, high = dearest * nights, best = 0;   //@ begin
    while (low <= high) {
      long extra = Math.floorDiv(low + high, 2L);   //@ turn
      int head = 0, tail = 1;                    //@ turn
      queue[0] = 0;                              //@ turn
      for (int i = 1; i <= n; i++) {
        if (queue[head] < i - skip - 1) head++;  //@ leave
        int j = queue[head];
        total[i] = total[j] + fees[i - 1] + extra;   //@ stay
        stays[i] = stays[j] + 1;                 //@ stay
        while (tail > head && total[queue[tail - 1]] >= total[i]) tail--;   //@ enter
        queue[tail++] = i;                       //@ enter
      }
      if (queue[head] < n - skip) head++;        //@ home
      int last = queue[head];                    //@ home
      best = Math.max(best, total[last] - extra * nights);   //@ back
      if (stays[last] > nights) low = extra + 1;   //@ up
      else high = extra - 1;                     //@ down
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long cheapestTrip(const vector<int>& fees, int nights, int skip) {
  const int n = fees.size();
  if (nights > n || nights < n / (skip + 1)) return -1;   //@ never
  const long long dearest = *max_element(fees.begin(), fees.end());
  vector<long long> total(n + 1, 0);
  vector<int> stays(n + 1, 0), queue(n + 1, 0);
  long long low = -dearest, high = dearest * nights, best = 0;   //@ begin
  while (low <= high) {
    const long long extra = (low + high) >> 1;   //@ turn
    int head = 0, tail = 1;                      //@ turn
    queue[0] = 0;                                //@ turn
    for (int i = 1; i <= n; i++) {
      if (queue[head] < i - skip - 1) head++;    //@ leave
      const int j = queue[head];
      total[i] = total[j] + fees[i - 1] + extra;   //@ stay
      stays[i] = stays[j] + 1;                   //@ stay
      while (tail > head && total[queue[tail - 1]] >= total[i]) tail--;   //@ enter
      queue[tail++] = i;                         //@ enter
    }
    if (queue[head] < n - skip) head++;          //@ home
    const int last = queue[head];                //@ home
    best = max(best, total[last] - extra * nights);   //@ back
    if (stays[last] > nights) low = extra + 1;   //@ up
    else high = extra - 1;                       //@ down
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the cheapest harbours', js: `
function cheapestTrip(fees, nights, skip) {
  return [...fees].sort((a, b) => a - b).slice(0, nights).reduce((a, b) => a + b, 0);
}
` },
    { name: 'Waits for a price that hits the number', js: but(['best = Math.max(best, total[last] - extra * nights);', 'if (stays[last] === nights) return total[last] - extra * nights;'], ['return best;', 'return -1;']) },
    { name: 'Tries extra prices only from 0 on', js: but(['let low = -dearest', 'let low = 0']) },
    { name: 'Ends the dial at the dearest fee', js: but(['high = dearest * nights', 'high = dearest']) },
    { name: 'Forgets the way home', js: `
function cheapestTrip(fees, nights, skip) {
  const n = fees.length;
  let before = [0, ...fees.map(() => Infinity)];
  for (let night = 1; night <= nights; night++) {
    const row = before.map(() => Infinity), queue = [];
    let head = 0;
    for (let i = 1; i <= n; i++) {
      while (queue.length > head && before[queue[queue.length - 1]] >= before[i - 1]) queue.pop();
      queue.push(i - 1);
      if (queue[head] < i - skip - 1) head++;
      row[i] = before[queue[head]] + fees[i - 1];
    }
    before = row;
  }
  let best = Infinity;
  for (const sum of before) if (sum < best) best = sum;
  return best < Infinity ? best : -1;
}
` },
    { name: 'Takes the gap for the distance', js: but(['const n = fees.length;', 'const n = fees.length; skip--;']) },
    { name: 'Adds up in 32 bits', js: but(['return best;', 'return best | 0;']) },
  ],
  mistakes: [
    { title: 'Taking the cheapest harbours', text: 'The cheapest ones often lie side by side. Then the gaps elsewhere get too long, and a dear harbour has to come in between. Which one depends on all the others.', wrong: 'Takes the cheapest harbours', shows: { fees: [1, 2, 9, 8, 7], nights: 2, skip: 2 } },
    { title: 'Waiting until the number of nights is right', text: 'While the dial turns, the number of nights may jump from 5 to 3. No extra price gives 4 then, and a search for it ends with empty hands. At the place of the jump trips with 3, 4 and 5 nights cost the same, so the value there is right for 4.', wrong: 'Waits for a price that hits the number', shows: { fees: [3, 3, 3], nights: 2, skip: 2 } },
    { title: 'Forgetting the discount', text: 'Nobody takes more nights than needed as long as each one costs something. If the holiday is long, the extra price has to go below 0. Without that you get the cheapest trip with **at most** the given number of nights.', wrong: 'Tries extra prices only from 0 on', shows: { fees: [2, 5, 4], nights: 2, skip: 3 } },
    { title: 'Ending the dial too early', text: 'One night more can save much more than one fee. In a tight trip every stop is forced, and a single further one sets all of them free. So the dial has to go up to the sum of all nights.', wrong: 'Ends the dial at the dearest fee', shows: { fees: [1, 7, 0, 6, 1], nights: 2, skip: 1 } },
  ],
  questions: [
    { q: 'What if no extra price gives exactly the wanted number of nights?', a: 'Then several numbers of nights cost the same at one extra price, and the walk happens to find another of them. Its value is right all the same: total minus extra price times the wanted nights. That is why the code compares values and never asks for a hit.' },
    { q: 'Why may I halve the range of extra prices?', a: 'When every night gets dearer, a trip with more nights loses more than one with fewer. So the number of nights of the cheapest trip never goes up while the dial goes up. Too many nights always means: further up.' },
    { q: 'Does the dial work for every task with exactly m choices?', a: 'No. Each further choice must help no more than the one before. Think of gloves: one alone is worth nothing, a pair a lot. With an extra price you get none or two, and the value for one glove comes out wrong. Here the swap of two trips proves that it is allowed.' },
    { q: 'Why is a queue needed for the window?', a: 'The window moves on by one harbour and can be 80,000 long. Looking through it again for each stop would take billions of steps. In the queue the totals rise from front to back, so the lowest one is always in front.' },
    { q: 'Can the stops be returned as well?', a: 'Not from the walk alone, because its trip may have another number of nights. Note for each harbour the fewest and the most nights among equally cheap trips, and then go back from the end along stops whose range still holds the nights that are left.' },
  ],
  related: ['best-picks-at-most-k-apart', 'split-a-hike-into-few-even-stages', 'largest-value-in-every-window', 'make-k-groups-of-equal-neighbours-at-the-lowest-cost'],
}
