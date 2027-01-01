const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const text = (x) => `${x}`.replace('-', '−')
const weeksOf = (n) => `${n} ${n === 1 ? 'week' : 'weeks'}`
const added = (list) => list.map((x, i) => (i ? (x < 0 ? ` − ${-x}` : ` + ${x}`) : text(x))).join('')
// Running sums over the year and k − 1 weeks of the next one
const sumsOf = (profit, k) => { const sums = [0]; for (let e = 1; e < profit.length + k; e++) sums.push(sums[e - 1] + profit[(e - 1) % profit.length]); return sums }
// The sums as a line of hills: what lies behind `last` is pale, `climb` is [from, to, tone]
const hills = (sums, last = sums.length - 1, climb) => ({ points: sums.map((s, i) => [i, s]), lines: [...sums.slice(1).map((_, i) => (climb && climb[0] === i && climb[1] === i + 1 ? climb : i < last ? [i, i + 1] : [i, i + 1, 'gone'])), ...(climb && climb[1] - climb[0] > 1 ? [climb] : [])] })
// The weeks in a circle
const circle = (list) => ({
  nodes: list,
  edges: list.length === 1 ? [] : list.length === 2 ? [[0, 1]] : range(0, list.length).map((i) => [i, (i + 1) % list.length]),
  pos: range(0, list.length).map((i) => { const a = (2 * Math.PI * i) / list.length - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }),
})
const links = (list) => list.slice(1).map((b, i) => [list[i], b])

export default {
  rank: 4024,
  title: 'Best stretch of at most k neighbours on a ring',
  also: ['maximum sum circular subarray with length limit', 'max sum of max k sub-sequence', 'largest sum of at most k neighbours in a circle'],
  level: 'hard',
  sections: ['arrays', 'stacks-and-queues'],
  parts: { 'sliding-window': 'monotonic-queue', arrays: 'best-subarray', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['prefix sums', 'queue', 'sliding window', 'remainders'],
  topics: ['arrays', 'queues'],
  about: 'Numbers of both signs stand in a ring. Find the largest sum of a stretch that has at least one and at most k of them.',

  task: [
    'An ice cream stand earns money in some weeks and loses some in others. The list `profit` gives the result of each week of the year, and every year is the same. So behind the last week comes the first one again.',
    'The town gives a permit for some weeks in a row, for at least one and for `k` at most. It may begin in any week and run over New Year. Return the largest total that can be earned with one permit. You have to take one, even if every week brings a loss. `k` is never larger than the number of weeks.',
  ],
  call: {
    name: 'bestPermit',
    takes: {
      profit: { type: 'int[]', label: 'Result of each week', min: -1000000000, max: 1000000000, least: 1, upTo: 200000, most: 8 },
      k: { type: 'int', label: 'Weeks at most k', min: 1, max: 200000, most: 8 },
    },
    gives: 'long',
    valid: ({ profit, k }) => (k > profit.length ? `Weeks at most k: the year has only ${weeksOf(profit.length)} here, so k can be ${profit.length} at most.` : undefined),
  },
  examples: [
    { in: { profit: [4, -1, 3, -6, 2, -3, 5], k: 3 }, out: 9, why: 'The last week and the first one: 5 + 4 = 9. With −1 and 3 behind them it would be 11, but that is a permit of four weeks.' },
    { in: { profit: [-3, -8, -2, -5], k: 2 }, out: -2, why: 'Every week brings a loss. The smallest one is a single week with −2.' },
    { in: { profit: [7, -2, 9, 3], k: 1 }, out: 9, why: 'With one week only the best one counts.' },
  ],
  limits: [
    { is: '1 to 200,000 weeks, k from 1 to their number', so: 'With k = 100,000 there are 20 billion permits. Even adding up each one in a single step takes too long.', met: ({ profit, k }) => profit.length === 200000 && k >= 100000 },
    { is: 'Each week from -1,000,000,000 to 1,000,000,000', so: 'A total can reach 200,000,000,000,000. That does not fit into 32 bits.' },
  ],
  hints: [
    'Draw the running total of the weeks as a line of hills, a bit more than one year long. What is the profit of a permit in this drawing?',
    'It is a climb: the height at the end without the height at the beginning. For a fixed end you look for the lowest point among the last `k`. What do two neighbouring ends have in common?',
    'If a later point is as low as an earlier one or lower, the earlier one will never be the best beginning again. Which points do you still have to keep, and in what order do they stand?',
  ],
  asks: {
    views: { ring: { type: 'graph', directed: true, label: 'result of each week' } },
    *steps({ profit }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, ring: { ...circle(profit), tone, paths } })
      yield draw('Seven weeks in a ring, the first one on top. A permit may have three weeks at most.')
      yield draw('4 − 1 + 3 = 6 is a permit of three weeks inside the year.', { pair: [0, 1, 2] }, { pair: links([0, 1, 2]) })
      yield draw('Over New Year: 5 in the last week and 4 in the first make 9. Two weeks are allowed too.', { good: [6, 0] }, { good: links([6, 0]) })
      yield draw('5 + 4 − 1 + 3 = 11 would be more, but these are four weeks.', { bad: [6, 0, 1, 2] }, { bad: links([6, 0, 1, 2]) })
      yield draw('5, 4 and 3 alone is not possible. The weeks have to follow each other.', { bad: [6, 0, 2] })
      yield draw('No permit earns more than 9, so return 9.', { good: [6, 0] }, { good: links([6, 0]) })
    },
  },
  hidden: [
    { name: 'One week', in: { profit: [-1000000000], k: 1 }, breaks: 'Taking no permit and returning 0. At least one week has to be taken, and it costs 1,000,000,000.', catches: ['Allows a permit of no week'] },
    { name: 'Losses all year', in: { profit: [-4, -9, -3, -7], k: 3 }, breaks: 'Filling the permit up to three weeks. Each further week makes the loss larger.', catches: ['Allows a permit of no week', 'Always takes k weeks'] },
    { name: 'Over New Year', in: { profit: [5, -9, -9, -9, 6], k: 2 }, breaks: 'Ending the year with its last week. 6 and 5 are neighbours.', catches: ['Ends at New Year'] },
    { name: 'Four good weeks, a permit for two', in: { profit: [3, 3, 3, 3, -1], k: 2 }, breaks: 'Forgetting the limit, or looking back one week too far. Two weeks make 6.', catches: ['Forgets the limit', 'Lets one week too many in'] },
    { name: 'The whole year', in: { profit: [2, 3, 4], k: 3 }, breaks: 'Counting a week twice. The whole ring makes 9, and a fourth week would be one of these three again.', catches: ['Lets one week too many in'] },
    { name: 'The first week drags along', in: { profit: [5, -4, 6, 3, -9, -9], k: 3 }, breaks: 'Dropping the first week when the permit is too long, and nothing else. Without the 5 the −4 behind it has to go too.', catches: ['Drops only the oldest week'] },
    { name: 'The worst stretch is no help', in: { profit: [6, -1, 6, -1, 6, -20], k: 2 }, breaks: 'The whole year without its worst stretch. What is left has five weeks, and two are allowed.', catches: ['Forgets the limit'] },
    { name: 'More than 32 bits', in: { profit: [1000000000, 1000000000, 1000000000, -1], k: 3 }, breaks: 'A total in 32 bits. Three weeks make 3,000,000,000.', catches: ['Counts in 32 bits'] },
    { name: 'Largest size, one good month', size: 200000, make: (r, n) => { const profit = r.ints(n, -1000000000, -1); [500000000, -400000000, 600000000, 300000000].forEach((x, i) => { profit[((n >> 1) + i) % n] = x }); return { profit, k: 3 } }, want: () => 900000000, breaks: 'Losing only the oldest week, always taking three, or counting a fourth. There are losses all around four weeks in the middle, and the last two of these are best.', catches: ['Drops only the oldest week', 'Lets one week too many in', 'Always takes k weeks', 'Forgets the limit'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying each beginning with up to 100,000 weeks.', catches: ['from-every-week', 'Counts in 32 bits'] },
    { name: 'Largest size, good weeks only', size: 200000, make: (r, n) => ({ profit: Array(n).fill(1000000000), k: n }), want: ({ k }) => k * 1000000000, breaks: 'Searching the lowest point anew each time. The line only climbs, so all 200,000 points have to be kept.', catches: ['from-every-week', 'Lets one week too many in', 'Counts in 32 bits'] },
    { name: 'Largest size, bad weeks only', size: 200000, make: (r, n) => ({ profit: r.shuffle(range(0, n).map((i) => (i ? -r.int(2, 1000000000) : -1))), k: n }), want: () => -1, breaks: 'Keeping an old point although the line falls. One single week with −1 is the best.', catches: ['from-every-week', 'Allows a permit of no week', 'Always takes k weeks'] },
  ],
  random: (r, n = r.int(1, 8)) => (n > 10 ? { profit: r.ints(n, -1000000000, 1000000000), k: n >> 1 } : { profit: r.ints(n, -9, r.pick([9, 9, 4])), k: r.int(1, n) }),
  worst: (n) => ({ profit: Array.from({ length: n }, (_, i) => ((i * 7919) % 2003) - 1000), k: n }),

  approaches: [
    {
      id: 'from-every-week',
      name: 'Try every beginning and every length',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'For each of the n beginnings up to k weeks are added. Seven weeks and k = 3 make 21 permits, the largest case makes up to 40 billion.',
      idea: 'Let the permit begin in each week once. Add one week after the other, at most `k`, and compare the total after each of them with the best one so far.',
      right: 'A permit is fixed by its first week and its length, and every pair of the two is tried. The total only needs one addition for each further week. As `k` is not larger than the ring, no week is added twice.',
      use: 'For small `k`, and to check a quicker way.',
      views: { ring: { type: 'graph', directed: true, label: 'result of each week' }, totals: { type: 'row', label: 'total after 1, 2, 3 … weeks', index: false } },
      *steps({ profit, k }) {
        const n = profit.length
        let best = -Infinity
        yield { at: 'begin', say: `Each of the ${weeksOf(n)} is the first week of a permit once. Up to ${k} ${k === 1 ? 'is' : 'are'} allowed.`, vars: { k }, ring: circle(profit), totals: { cells: [] } }
        for (let first = 0; first < n; first++) {
          const totals = []
          for (let j = 0; j < k; j++) totals.push((totals.at(-1) ?? 0) + profit[(first + j) % n])
          const top = Math.max(...totals), size = totals.indexOf(top) + 1, better = top > best, weeks = range(0, size).map((j) => (first + j) % n)
          best = Math.max(best, top)
          yield { at: 'add', say: `Begin with ${text(profit[first])}: the best total is ${size === 1 ? text(top) : `${added(weeks.map((i) => profit[i]))} = ${text(top)}`}.${better ? ' No permit was better so far.' : ''}`, vars: { k, best }, ring: { ...circle(profit), tone: { [better ? 'good' : 'kept']: weeks, pair: range(size, k).map((j) => (first + j) % n) }, paths: { [better ? 'good' : 'pair']: links(weeks) } }, totals: { cells: totals, tone: { [better ? 'good' : 'kept']: [size - 1] } } }
        }
        yield { at: 'end', say: `All beginnings are tried. The best permit earns ${text(best)}.`, vars: { k, best }, ring: circle(profit), totals: { cells: [] } }
        return best
      },
      code: {
        python: `
def best_permit(profit, k):
    n, best = len(profit), profit[0]                 #@ begin
    for first in range(n):
        total = 0                                    #@ add
        for step in range(k):                        #@ add
            total += profit[(first + step) % n]      #@ add
            best = max(best, total)                  #@ add
    return best                                      #@ end
`,
        js: `
function bestPermit(profit, k) {
  const n = profit.length;                           //@ begin
  let best = profit[0];                              //@ begin
  for (let first = 0; first < n; first++) {
    let total = 0;                                   //@ add
    for (let step = 0; step < k; step++) {           //@ add
      total += profit[(first + step) % n];           //@ add
      if (total > best) best = total;                //@ add
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long bestPermit(int[] profit, int k) {
    int n = profit.length;                           //@ begin
    long best = profit[0];                           //@ begin
    for (int first = 0; first < n; first++) {
      long total = 0;                                //@ add
      for (int step = 0; step < k; step++) {         //@ add
        total += profit[(first + step) % n];         //@ add
        if (total > best) best = total;              //@ add
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long bestPermit(const vector<int>& profit, int k) {
  int n = profit.size();                             //@ begin
  long long best = profit[0];                        //@ begin
  for (int first = 0; first < n; first++) {
    long long total = 0;                             //@ add
    for (int step = 0; step < k; step++) {           //@ add
      total += profit[(first + step) % n];           //@ add
      if (total > best) best = total;                //@ add
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'lowest-in-blocks',
      name: 'Running sums in blocks of k',
      time: 'O(n)', space: 'O(n)',
      cost: 'At most 2n sums, two passes for the blocks and one for the answer. Each step is an addition or a comparison.',
      idea: [
        'Write down the running sums of the weeks, for one year and `k − 1` weeks more. A permit then earns the sum at its end without the sum at its beginning. So for each end the **lowest** of the `k` sums before it is wanted.',
        'Cut the row of sums into blocks of `k`. Note for each place the lowest sum from the beginning of its block up to there, and the lowest one from there to the end of its block.',
        'Any `k` neighbouring sums touch two blocks at most: the end of one and the beginning of the next. So the smaller of two notes is the lowest of all of them.',
      ],
      right: [
        'A permit of at most k weeks that ends at place e begins at one of the k places before it. Running on into the next year shows each permit over New Year as a stretch in one piece. As it has at most k weeks, no week is in it twice.',
        'Of these k places the first ones lie in one block up to its end, which the note “from here to the end” covers. The rest begins with a new block, and the note “from the beginning to here” covers it. If all lie in one block, both notes say the same.',
      ],
      use: 'When the width is fixed and known beforehand. It needs only plain arrays, and the two passes can be split among several workers block by block.',
      views: { sums: { type: 'row', label: 'running sums' }, front: { type: 'row', label: 'lowest since the block began', index: false }, back: { type: 'row', label: 'lowest up to the end of the block', index: false } },
      *steps({ profit, k }) {
        const sums = sumsOf(profit, k), m = sums.length, n = profit.length, front = [...sums], back = [...sums], blocks = range(0, Math.ceil(m / k))
        for (let i = 1; i < m; i++) if (i % k) front[i] = Math.min(front[i], front[i - 1])
        for (let i = m - 2; i >= 0; i--) if ((i + 1) % k) back[i] = Math.min(back[i], back[i + 1])
        const none = Array(m).fill(null), ends = { pair: blocks.filter((b) => b % 2 === 0).flatMap((b) => range(b * k, Math.min(m, (b + 1) * k))) }
        yield { at: 'sums', say: `Add up the weeks, ${k > 1 ? `and ${weeksOf(k - 1)} of the next year as well` : 'once around the year'}. A permit earns the difference of two sums.`, vars: { k }, sums: { cells: sums }, front: { cells: none }, back: { cells: none } }
        yield { at: 'front', say: `Cut the row into blocks of ${k}. From left to right, note the lowest sum since the block began.`, vars: { k }, sums: { cells: sums, tone: ends }, front: { cells: front, tone: ends }, back: { cells: none } }
        yield { at: 'back', say: 'The same from right to left: the lowest sum from each place to the end of its block.', vars: { k }, sums: { cells: sums, tone: ends }, front: { cells: front, tone: ends }, back: { cells: back, tone: ends } }
        let best = profit[0]
        for (let e = 1; e < m; e++) {
          const two = e >= k, low = two ? Math.min(front[e - 1], back[e - k]) : front[e - 1], gain = sums[e] - low, better = gain > best || e === 1
          best = Math.max(best, gain)
          yield { at: ['look', ...(two ? ['both'] : []), 'best'], say: `${two && k > 1 ? (back[e - k] === front[e - 1] ? `Both notes say ${text(low)}.` : `The lower one of ${text(back[e - k])} and ${text(front[e - 1])} is ${text(low)}.`) : `The lowest sum before is ${text(low)}.`} The permit earns ${text(sums[e])} − ${low < 0 ? `(${text(low)})` : low} = ${text(gain)}${better && e > 1 ? ', the best so far' : ''}.${e > n && better ? ' It runs over New Year.' : ''}`, vars: { k, low, best }, sums: { cells: sums, span: { before: [Math.max(0, e - k), e - 1] }, tone: { now: [e], good: [range(Math.max(0, e - k), e).find((i) => sums[i] === low)] } }, front: { cells: front, tone: { pair: [e - 1] } }, back: { cells: back, tone: { pair: two ? [e - k] : [] } } }
        }
        yield { at: 'end', say: `All ends are seen. The best permit earns ${text(best)}.`, vars: { k, best }, sums: { cells: sums }, front: { cells: front }, back: { cells: back } }
        return best
      },
      code: {
        python: `
def best_permit(profit, k):
    n, m, sums = len(profit), len(profit) + k, [0]   #@ sums
    for e in range(1, m):                            #@ sums
        sums.append(sums[-1] + profit[(e - 1) % n])  #@ sums
    front, back = sums[:], sums[:]
    for i in range(1, m):                            #@ front
        if i % k != 0:                               #@ front
            front[i] = min(front[i], front[i - 1])   #@ front
    for i in range(m - 2, -1, -1):                   #@ back
        if (i + 1) % k != 0:                         #@ back
            back[i] = min(back[i], back[i + 1])      #@ back
    best = profit[0]
    for e in range(1, m):
        low = front[e - 1]                           #@ look
        if e >= k:                                   #@ look
            low = min(low, back[e - k])              #@ both
        best = max(best, sums[e] - low)              #@ best
    return best                                      #@ end
`,
        js: `
function bestPermit(profit, k) {
  const n = profit.length, m = n + k, sums = [0];    //@ sums
  for (let e = 1; e < m; e++) sums.push(sums[e - 1] + profit[(e - 1) % n]);  //@ sums
  const front = [...sums], back = [...sums];
  for (let i = 1; i < m; i++) {                      //@ front
    if (i % k !== 0) front[i] = Math.min(front[i], front[i - 1]);  //@ front
  }
  for (let i = m - 2; i >= 0; i--) {                 //@ back
    if ((i + 1) % k !== 0) back[i] = Math.min(back[i], back[i + 1]);  //@ back
  }
  let best = profit[0];
  for (let e = 1; e < m; e++) {
    let low = front[e - 1];                          //@ look
    if (e >= k) low = Math.min(low, back[e - k]);    //@ look both
    best = Math.max(best, sums[e] - low);            //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static long bestPermit(int[] profit, int k) {
    int n = profit.length, m = n + k;                //@ sums
    long[] sums = new long[m];                       //@ sums
    for (int e = 1; e < m; e++) sums[e] = sums[e - 1] + profit[(e - 1) % n];  //@ sums
    long[] front = sums.clone(), back = sums.clone();
    for (int i = 1; i < m; i++) {                    //@ front
      if (i % k != 0) front[i] = Math.min(front[i], front[i - 1]);  //@ front
    }
    for (int i = m - 2; i >= 0; i--) {               //@ back
      if ((i + 1) % k != 0) back[i] = Math.min(back[i], back[i + 1]);  //@ back
    }
    long best = profit[0];
    for (int e = 1; e < m; e++) {
      long low = front[e - 1];                       //@ look
      if (e >= k) low = Math.min(low, back[e - k]);  //@ look both
      best = Math.max(best, sums[e] - low);          //@ best
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestPermit(const vector<int>& profit, int k) {
  int n = profit.size(), m = n + k;                  //@ sums
  vector<long long> sums(m, 0);                      //@ sums
  for (int e = 1; e < m; e++) sums[e] = sums[e - 1] + profit[(e - 1) % n];  //@ sums
  vector<long long> front = sums, back = sums;
  for (int i = 1; i < m; i++) {                      //@ front
    if (i % k != 0) front[i] = min(front[i], front[i - 1]);  //@ front
  }
  for (int i = m - 2; i >= 0; i--) {                 //@ back
    if ((i + 1) % k != 0) back[i] = min(back[i], back[i + 1]);  //@ back
  }
  long long best = profit[0];
  for (int e = 1; e < m; e++) {
    long long low = front[e - 1];                    //@ look
    if (e >= k) low = min(low, back[e - k]);         //@ look both
    best = max(best, sums[e] - low);                 //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'queue-of-low-points',
      name: 'A queue of low points',
      time: 'O(n)', space: 'O(n)',
      cost: 'There are n + k sums. Each goes into the queue once and out of it once at most, so the loop inside the loop does not make it slower.',
      idea: [
        'Draw the running sums as a line of hills, over New Year into the next `k − 1` weeks. A permit is a climb from an earlier point to a later one, at most `k` steps long. For each end you need the lowest point within reach.',
        'Keep the points that can still become the lowest in a queue. A point that is not lower than the newest one is out: the newest one lies longer in reach. So the heights in the queue rise from front to back.',
        'At the front stands the lowest point. If it is more than `k` steps back, it leaves, and the next one in the queue takes its place.',
      ],
      right: [
        'Two points a and b with a earlier and not lower than b: for every end behind b the beginning b gives at least as much, and it drops out of reach later. So a is never needed again, and throwing it away costs nothing.',
        'The lowest point in reach itself is never thrown away as long as it is in reach, because no later point within the window is as low. And nothing in front of it stays, since everything older and not lower went when it came. So it stands at the front.',
      ],
      use: 'The way to keep. Running sums turn “sum of a stretch” into “difference of two points”, and the queue adds “not further back than k”. It works on the fly, too, when the weeks come in one by one.',
      views: { hills: { type: 'plane', label: 'running sum after each week' }, queue: { type: 'queue', label: 'low points in reach: their heights' } },
      *steps({ profit, k }) {
        const sums = sumsOf(profit, k), n = profit.length, queue = [0]
        let best = profit[0]
        const cells = () => queue.map((i) => sums[i])
        yield { at: 'begin', say: 'The line begins at height 0. This is the first low point.', vars: { k, best }, hills: { ...hills(sums, 0), tone: { now: [0] } }, queue: { cells: cells() } }
        for (let e = 1; e < sums.length; e++) {
          const old = queue[0] < e - k ? queue.shift() : undefined, from = queue[0], gain = sums[e] - sums[from], better = gain > best || e === 1
          best = Math.max(best, gain)
          const out = queue.filter((i) => sums[i] >= sums[e]), first = `${old === undefined ? '' : `The low point at ${text(sums[old])} is more than ${weeksOf(k)} back and leaves. `}From ${text(sums[from])} up to ${text(sums[e])}: the permit earns ${text(gain)}.`, low = [...queue]
          if (!out.length) queue.push(e)
          yield { at: ['sum', ...(old === undefined ? [] : ['old']), 'look', ...(out.length ? [] : ['push'])], say: `${first}${better && e > 1 ? ` The best so far${e > n ? ', over New Year' : ''}.` : ''}`, vars: { k, best }, hills: { ...hills(sums, e, [from, e, better ? 'good' : 'pair']), tone: { [better ? 'good' : 'pair']: [from], now: [e], kept: low.filter((i) => i !== from), gone: old === undefined ? [] : [old] } }, queue: { cells: cells() } }
          if (!out.length) continue
          while (queue.length && sums[queue.at(-1)] >= sums[e]) queue.pop()
          queue.push(e)
          yield { at: ['pop', 'push'], say: `${text(sums[e])} is ${out.every((i) => sums[i] > sums[e]) ? 'lower than' : 'as low as'} ${out.map((i) => text(sums[i])).join(' and ')} and stays in reach longer. So ${out.length === 1 ? 'the older point' : `these ${out.length} points`} can go.`, vars: { k, best }, hills: { ...hills(sums, e), tone: { now: [e], bad: out, kept: queue.filter((i) => i !== e) } }, queue: { cells: cells() } }
        }
        yield { at: 'end', say: `The line is at its end. The best climb was ${text(best)}.`, vars: { best }, hills: { ...hills(sums) }, queue: { cells: [] } }
        return best
      },
      code: {
        python: `
from collections import deque

def best_permit(profit, k):
    n, sums, queue = len(profit), [0], deque([0])    #@ begin
    best = profit[0]                                 #@ begin
    for end in range(1, n + k):
        sums.append(sums[-1] + profit[(end - 1) % n])   #@ sum
        if queue[0] < end - k:                       #@ sum
            queue.popleft()                          #@ old
        best = max(best, sums[end] - sums[queue[0]]) #@ look
        while queue and sums[queue[-1]] >= sums[end]:
            queue.pop()                              #@ pop
        queue.append(end)                            #@ push
    return best                                      #@ end
`,
        js: `
function bestPermit(profit, k) {
  const n = profit.length, sums = [0], queue = [0];  //@ begin
  let head = 0, best = profit[0];                    //@ begin
  for (let end = 1; end < n + k; end++) {
    sums.push(sums[end - 1] + profit[(end - 1) % n]);  //@ sum
    if (queue[head] < end - k) head++;               //@ sum old
    best = Math.max(best, sums[end] - sums[queue[head]]);  //@ look
    while (queue.length > head && sums[queue[queue.length - 1]] >= sums[end]) {
      queue.pop();                                   //@ pop
    }
    queue.push(end);                                 //@ push
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static long bestPermit(int[] profit, int k) {
    int n = profit.length;                           //@ begin
    long[] sums = new long[n + k];                   //@ begin
    ArrayDeque<Integer> queue = new ArrayDeque<>();  //@ begin
    queue.add(0);                                    //@ begin
    long best = profit[0];                           //@ begin
    for (int end = 1; end < n + k; end++) {
      sums[end] = sums[end - 1] + profit[(end - 1) % n];  //@ sum
      if (queue.peekFirst() < end - k) queue.pollFirst();  //@ sum old
      best = Math.max(best, sums[end] - sums[queue.peekFirst()]);  //@ look
      while (!queue.isEmpty() && sums[queue.peekLast()] >= sums[end]) {
        queue.pollLast();                            //@ pop
      }
      queue.addLast(end);                            //@ push
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

long long bestPermit(const vector<int>& profit, int k) {
  int n = profit.size();                             //@ begin
  vector<long long> sums(n + k, 0);                  //@ begin
  deque<int> queue = {0};                            //@ begin
  long long best = profit[0];                        //@ begin
  for (int end = 1; end < n + k; end++) {
    sums[end] = sums[end - 1] + profit[(end - 1) % n];  //@ sum
    if (queue.front() < end - k) queue.pop_front();  //@ sum old
    best = max(best, sums[end] - sums[queue.front()]);  //@ look
    while (!queue.empty() && sums[queue.back()] >= sums[end]) {
      queue.pop_back();                              //@ pop
    }
    queue.push_back(end);                            //@ push
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets the limit',
      js: `
function bestPermit(profit, k) {
  let high = 0, low = 0, best = -Infinity, worst = Infinity, all = 0;
  for (const x of profit) {
    high = Math.max(high + x, x);
    low = Math.min(low + x, x);
    best = Math.max(best, high);
    worst = Math.min(worst, low);
    all += x;
  }
  return best < 0 ? best : Math.max(best, all - worst);
}
`,
    },
    {
      name: 'Ends at New Year',
      js: `
function bestPermit(profit, k) {
  const sums = [0], queue = [0];
  let head = 0, best = -Infinity;
  for (let end = 1; end <= profit.length; end++) {
    sums.push(sums[end - 1] + profit[end - 1]);
    if (queue[head] < end - k) head++;
    best = Math.max(best, sums[end] - sums[queue[head]]);
    while (queue.length > head && sums[queue[queue.length - 1]] >= sums[end]) queue.pop();
    queue.push(end);
  }
  return best;
}
`,
    },
    {
      name: 'Drops only the oldest week',
      js: `
function bestPermit(profit, k) {
  const n = profit.length;
  let first = 0, total = 0, best = -Infinity;
  for (let i = 0; i < n + k - 1; i++) {
    if (total < 0) {
      total = 0;
      first = i;
    }
    total += profit[i % n];
    if (i - first + 1 > k) total -= profit[first++ % n];
    best = Math.max(best, total);
  }
  return best;
}
`,
    },
    {
      name: 'Always takes k weeks',
      js: `
function bestPermit(profit, k) {
  const n = profit.length;
  let total = 0;
  for (let i = 0; i < k; i++) total += profit[i];
  let best = total;
  for (let i = 1; i < n; i++) {
    total += profit[(i + k - 1) % n] - profit[i - 1];
    best = Math.max(best, total);
  }
  return best;
}
`,
    },
    {
      name: 'Allows a permit of no week',
      js: `
function bestPermit(profit, k) {
  const n = profit.length, sums = [0], queue = [0];
  let head = 0, best = 0;
  for (let end = 1; end < n + k; end++) {
    sums.push(sums[end - 1] + profit[(end - 1) % n]);
    if (queue[head] < end - k) head++;
    best = Math.max(best, sums[end] - sums[queue[head]]);
    while (queue.length > head && sums[queue[queue.length - 1]] >= sums[end]) queue.pop();
    queue.push(end);
  }
  return best;
}
`,
    },
    {
      name: 'Lets one week too many in',
      js: `
function bestPermit(profit, k) {
  const n = profit.length, sums = [0], queue = [0];
  let head = 0, best = -Infinity;
  for (let end = 1; end <= 2 * n; end++) {
    sums.push(sums[end - 1] + profit[(end - 1) % n]);
    if (queue[head] < end - k - 1) head++;
    best = Math.max(best, sums[end] - sums[queue[head]]);
    while (queue.length > head && sums[queue[queue.length - 1]] >= sums[end]) queue.pop();
    queue.push(end);
  }
  return best;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function bestPermit(profit, k) {
  const n = profit.length, sums = [0], queue = [0];
  let head = 0, best = -2147483648;
  for (let end = 1; end < n + k; end++) {
    sums.push((sums[end - 1] + profit[(end - 1) % n]) | 0);
    if (queue[head] < end - k) head++;
    best = Math.max(best, (sums[end] - sums[queue[head]]) | 0);
    while (queue.length > head && sums[queue[queue.length - 1]] >= sums[end]) queue.pop();
    queue.push(end);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'The whole ring without its worst stretch', text: 'This trick finds the best stretch of a ring when its length is free. With a limit it fails: what is left may be far too long, and nothing in the trick knows how long it is.', wrong: 'Forgets the limit', shows: { profit: [6, -1, 6, -1, 6, -20], k: 2 } },
    { title: 'Shortening from the front by one', text: 'A running total that loses its oldest week when it gets too long still holds the loss behind it. In 5, −4, 6, 3 the last three weeks make 5, but 6 and 3 alone make 9. So all beginnings within reach have to be compared.', wrong: 'Drops only the oldest week', shows: { profit: [5, -4, 6, 3, -9, -9], k: 3 } },
    { title: 'Starting the best total with 0', text: 'If all weeks bring a loss, 0 means no permit at all, and that is not allowed. Begin with the first week, or with something smaller than any total.', wrong: 'Allows a permit of no week', shows: { profit: [-5], k: 1 } },
    { title: 'Mixing up points and weeks', text: 'A permit of `k` weeks has `k + 1` points in the line of sums. So the beginning may lie at `end − k`, but not one further back.', wrong: 'Lets one week too many in', shows: { profit: [3, 3, 3, 3, -1], k: 2 } },
  ],
  questions: [
    { q: 'Why is it enough to go k − 1 weeks into the next year?', a: 'A permit that begins in the last week of the year ends there or up to k − 1 weeks later. One that begins later begins in the new year, and the same one was seen in the old year already.' },
    { q: 'Why not a heap for the lowest sum?', a: 'That works too: put in every sum with its place, and throw the top away while it is too old. Each step then costs about log n instead of a fixed number of steps.' },
    { q: 'What if the permit needs at least m weeks?', a: 'Let a point into the queue only when it lies m steps back. Then the front is the lowest of the points between k and m steps back.' },
    { q: 'How do I find out which weeks these are?', a: 'Keep the end and the front of the queue whenever the best total grows. The permit begins with the week after that point, both taken modulo the number of weeks.' },
  ],
  related: ['largest-sum-in-a-ring', 'largest-value-in-every-window', 'shortest-stretch-with-negatives-and-enough-sum', 'best-picks-at-most-k-apart', 'replace-each-value-by-the-next-k-in-a-ring'],
}
