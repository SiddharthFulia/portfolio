const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumsOf = (profits) => profits.reduce((sums, x) => [...sums, sums.at(-1) + x], [0])
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

/** The places where a best period may begin (lower than all before) and end (higher than all behind). */
function cornersOf(sums) {
  const low = [], high = []
  sums.forEach((s, i) => { if (!i || s < sums[low.at(-1)]) low.push(i) })
  for (let i = sums.length - 1; i >= 0; i--) if (!high.length || sums[i] > sums[high[0]]) high.unshift(i)
  return { low, high }
}

/** The line of the sums so far, and in it the rectangle from place a to place b. Its two other corners are points as well. */
function line(sums, { tone = {}, box } = {}) {
  const points = sums.map((s, i) => [i, s]), n = points.length, drawn = box && sums[box[1]] > sums[box[0]], [a, b] = drawn ? box : [0, 0]
  points.push([a, sums[b]], [b, sums[a]])
  // Without a rectangle both lie on place 0 and have its colour
  const tones = drawn ? tone : Object.fromEntries(Object.entries(tone).map(([t, at]) => [t, at.includes(0) ? [...at, n, n + 1] : at]))
  return { points, lines: range(1, n).map((i) => [i - 1, i]), tone: tones, ...(drawn && { shape: { of: [a, n, b, n + 1], tone: 'good' } }) }
}

/** What every start is worth with every end. Only pairs that have been worked out are written down. */
const table = (sums, low, high, seen, tone = {}) => ({
  top: high.map(String), left: low.map((a) => `from ${a}`), tone,
  rows: low.map((a, i) => high.map((b, k) => (seen.has(`${i},${k}`) ? (sums[b] - sums[a]) * (b - a) : ''))),
})

/** The best worth of all periods up to so many days. Enough for hills of 5 days with long losses between them. */
const bestOfShort = (profits, days) => Math.max(...profits.slice(0, days), ...range(1, days + 1).map((k) => {
  let sum = 0, top = -Infinity
  profits.forEach((x, i) => { sum += x - (i >= k ? profits[i - k] : 0); if (i >= k - 1 && sum > top) top = sum })
  return top * k
}))

export default {
  rank: 3020,
  title: 'Stretch with the largest sum times length',
  also: ['maximum sum times length subarray', 'largest rectangle between two staircases', 'monotone matrix search', 'divide and conquer with a monotone best partner'],
  level: 'very hard',
  sections: ['arrays', 'dp-advanced'],
  parts: { 'two-pointers': 'ends-of-a-stretch', arrays: 'best-subarray', 'dp-advanced': 'dp-optimisation' },
  tags: ['two pointers', 'prefix sums', 'divide and conquer'],
  topics: ['arrays', 'divide-conquer'],
  about: 'A period is worth its profit times its number of days. Find the best one, which is neither the longest nor the richest.',

  task: [
    'A stall writes down its profit for each day. `profits[i]` is what it earned on day `i`, and it is below 0 when the day brought a loss.',
    'A period is one day or several days in a row. It is worth its whole profit times its number of days, so a good time that lasts counts more than one lucky day.',
    'Return the largest worth that any period has. When every single day brought a loss, that is below 0.',
  ],
  call: {
    name: 'bestWorth',
    takes: { profits: { type: 'int[]', label: 'Profit of each day', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 } },
    gives: 'long',
  },
  examples: [
    { in: { profits: [-1, -1, -2, 6, -1, -1, -2] }, out: 12, why: 'The day with 6 and the two days behind it earn 6 - 1 - 1 = 4. Three days make 4 · 3 = 12. The best day alone is worth only 6.' },
    { in: { profits: [2, 1, -1, 3] }, out: 20, why: 'All four days together earn 5, and 5 · 4 = 20.' },
    { in: { profits: [-4, -2, -7] }, out: -2, why: 'Every day loses. The best period is the second day alone, because a longer one loses more and counts it more often.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'That makes 20 billion periods, too many to look at each.' },
    { is: 'Profits from -10,000 to 10,000', so: 'The answer can be 400 trillion. 32 bits do not hold that, but JavaScript still counts it exactly.' },
  ],
  hints: [
    'Write down the sum of all profits before each day, and behind the last one. Draw these sums as points. Then a period is a rectangle between two points, and you look for its largest area.',
    'Which points can be the lower left corner of the best rectangle? If an earlier point lies as low or lower, it is the better corner. The same holds for the upper right corner, seen from the other end.',
    'Take two possible starts. The later one lies lower. Can its best end lie before the best end of the earlier start? Find that out, and then look at the start in the middle first.',
  ],
  asks: {
    views: { profits: { type: 'row', label: 'profits' } },
    *steps({ profits }) {
      const show = (a, b, tone) => ({ cells: profits, span: { period: [a, b] }, tone: { [tone]: range(a, b + 1) } })
      yield { say: 'Seven days of a stall. Only one of them brought money.', profits: { cells: profits } }
      yield { say: 'The day with 6 alone is worth 6 · 1 = 6.', profits: show(3, 3, 'now') }
      yield { say: 'With the next day it earns only 5, but in two days: 5 · 2 = 10. That is more.', profits: show(3, 4, 'now') }
      yield { say: 'All seven days together lose 2. That is worth -2 · 7 = -14, so longer is not always better.', profits: show(0, 6, 'bad') }
      yield { say: 'The best period takes three days: 4 · 3 = 12. Return 12.', profits: show(3, 5, 'good') }
    },
  },
  hidden: [
    { name: 'One day with a loss', in: { profits: [-3] }, breaks: 'Beginning with a best worth of 0. A period needs one day at least, and this one loses 3.', catches: ['Returns 0 when every day loses'] },
    { name: 'Losses and a day without profit', in: { profits: [-5, 0, -2] }, breaks: 'Treating 0 like a loss or like nothing at all. The middle day alone is worth 0, and that is the most.' },
    { name: 'A loss that pays off', in: { profits: [-1, 3, -1] }, breaks: 'Believing that either the best sum or the whole row wins. Two days that earn 2 are worth 4, and both of these are worth 3.', catches: ['Takes the period with the best sum', 'Compares only the best sum and the whole row'] },
    { name: 'The first day is worth its loss', in: { profits: [-5, 9, 7] }, breaks: 'Beginning anew when the first two days are worth less than the second one alone. With the third day all three are worth 33.', catches: ['Goes on only while the worth grows', 'Starts only at the lowest place so far'] },
    { name: 'A start above the lowest place', in: { profits: [2, -3, 3] }, breaks: 'Starting where the sum so far is lowest. Two places earlier the profit is smaller, but the period has three days.', catches: ['Starts only at the lowest place so far', 'Takes the period with the best sum'] },
    { name: 'Worse, and then better again', in: { profits: [6, 10, -6, -1] }, breaks: 'Moving the end on only as long as the worth grows. It goes 6, 32, 30 and then 36.', catches: ['Stops at the first end that is worse'] },
    { name: 'The same sums again and again', in: { profits: [4, -4, 4, -4, 4] }, breaks: 'Keeping the first of several equal sums as the best. The profit is always 4, but it can take one day, three or five.', catches: ['Takes the period with the best sum'] },
    { name: 'Good days at both ends', in: { profits: [9, -5, -6, 5] }, breaks: 'Stepping round a loss in the middle. All four days earn only 3, and still nothing is worth more than 3 · 4 = 12.', catches: ['Goes on only while the worth grows', 'Starts only at the lowest place so far', 'Stops at the first end that is worse'] },
    { name: 'A day without profit in between', in: { profits: [1, 0, 1] }, breaks: 'Leaving out a 0 because it adds nothing. It adds a day, and three days that earn 2 are worth 6.' },
    { name: 'Nothing but one good day', in: { profits: [-9, -8, 9, -8, -9] }, breaks: 'Making a period longer just because length counts. Every neighbour takes nearly everything away.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Looking at every period. Nobody can say beforehand where the best one lies.', catches: ['every-period', 'Takes the period with the best sum', 'Multiplies in 32 bits'] },
    { name: 'Largest size, every day the most', size: 200000, make: (r, n) => ({ profits: Array(n).fill(10000) }), want: ({ profits }) => 10000 * profits.length ** 2, breaks: 'Multiplying in 32 bits. All days together are worth 400 trillion.', catches: ['every-period', 'Multiplies in 32 bits'] },
    { name: 'Largest size, every day the largest loss', size: 200000, make: (r, n) => ({ profits: Array(n).fill(-10000) }), want: () => -10000, breaks: 'Trying every period although all of them lose, or answering 0.', catches: ['every-period'] },
    { name: 'Largest size, a thousand small hills', size: 200000, make: (r, n) => ({ profits: range(0, n).map((i) => (i % 200 < 5 ? r.int(1, 60) : -30)) }), want: ({ profits }) => bestOfShort(profits, 15), breaks: 'Trying all starts that are lower than everything before: here that is nearly every place. Or climbing to the next top, because each hill has a best period of its own.', catches: ['every-period', 'only-the-corners'] },
    { name: 'Largest size, down, up and down', size: 200000, make: (r, n) => { const up = Math.min(10, n >> 2), all = n >> 1; return { profits: range(0, n).map((i) => (i >= (n - up) >> 1 && i < ((n - up) >> 1) + up ? Math.ceil(all / up) : -1)) } }, want: () => 50005 ** 2, breaks: 'Comparing 100,000 starts with 100,000 ends. Each start has another best end, one step before the last one.', catches: ['every-period', 'only-the-corners', 'Multiplies in 32 bits'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n > 20) return { profits: r.ints(n, -10000, 10000) }
    const most = r.pick([2, 5, 9]), down = r.pick([0, 1, 3])
    return { profits: r.list(n, () => Math.max(-most, r.int(-most, most) - down)) }
  },
  worst: (n) => ({ profits: range(0, n).map((i) => (i === n >> 1 ? 1 : -1)) }),

  approaches: [
    {
      id: 'every-period',
      name: 'Try every period',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With the sums ready, each period takes one subtraction and one multiplication. But n days have n · (n + 1) / 2 periods, for 200,000 days about 20 billion.',
      idea: [
        'Write down the sum of all profits before each day, beginning with 0. Then a period from place `a` to place `b` earns `sums[b] - sums[a]` and takes `b - a` days.',
        'Go through all pairs of places and keep the largest product.',
      ],
      right: 'Every period begins at one place and ends at a later one, and all these pairs are tried. What lies between two places is the difference of their sums, since everything before the first place is in both.',
      use: 'For a few thousand days, and to check the quicker ways.',
      views: { line: { type: 'plane', label: 'profit so far after 0, 1, 2 … days' }, ends: { type: 'row', label: 'worth with each end' } },
      *steps({ profits }) {
        const sums = sumsOf(profits), n = profits.length
        let best = -Infinity
        yield { at: 'sums', say: `The sums so far begin with 0 and end with ${sums[n]}. Two places in this line are a period.`, vars: {}, line: line(sums), ends: { cells: sums.map(() => '') } }
        for (let a = 0; a < n; a++) {
          const worth = range(a + 1, n + 1).map((b) => (sums[b] - sums[a]) * (b - a)), top = Math.max(...worth), b = a + 1 + worth.indexOf(top), better = top > best
          best = Math.max(best, top)
          yield { at: ['pair', 'best'], say: `From place ${a} the best end is ${b}: ${some(b - a, 'day')} with a profit of ${sums[b] - sums[a]} ${b - a === 1 ? 'is' : 'are'} worth ${top}.${better ? '' : ` Not more than ${best}.`}`, vars: { a, best }, line: line(sums, { box: [a, b], tone: { now: [a], pair: [b] } }), ends: { cells: [...range(0, a + 1).map(() => ''), ...worth], tone: { [better ? 'good' : 'now']: [b] } } }
        }
        yield { at: 'done', say: `All periods are tried. The best worth is ${best}.`, vars: { best }, line: line(sums), ends: { cells: sums.map(() => '') } }
        return best
      },
      code: {
        python: `
def best_worth(profits):
    sums = [0]                                      #@ sums
    for profit in profits:
        sums.append(sums[-1] + profit)              #@ sums
    best = profits[0]
    for a in range(len(profits)):
        for b in range(a + 1, len(sums)):           #@ pair
            worth = (sums[b] - sums[a]) * (b - a)   #@ pair
            if worth > best:                        #@ best
                best = worth                        #@ best
    return best                                     #@ done
`,
        js: `
function bestWorth(profits) {
  const sums = [0];                                 //@ sums
  for (const profit of profits) sums.push(sums[sums.length - 1] + profit);   //@ sums
  let best = profits[0];
  for (let a = 0; a < profits.length; a++) {
    for (let b = a + 1; b < sums.length; b++) {     //@ pair
      const worth = (sums[b] - sums[a]) * (b - a);  //@ pair
      if (worth > best) best = worth;               //@ best
    }
  }
  return best;                                      //@ done
}
`,
        java: `
class Solution {
  static long bestWorth(int[] profits) {
    int n = profits.length;
    long[] sums = new long[n + 1];                  //@ sums
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + profits[i];   //@ sums
    long best = profits[0];
    for (int a = 0; a < n; a++) {
      for (int b = a + 1; b <= n; b++) {            //@ pair
        long worth = (sums[b] - sums[a]) * (b - a); //@ pair
        if (worth > best) best = worth;             //@ best
      }
    }
    return best;                                    //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long bestWorth(const vector<int>& profits) {
  int n = profits.size();
  vector<long long> sums(n + 1);                    //@ sums
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + profits[i];   //@ sums
  long long best = profits[0];
  for (int a = 0; a < n; a++) {
    for (int b = a + 1; b <= n; b++) {              //@ pair
      long long worth = (sums[b] - sums[a]) * (b - a);   //@ pair
      if (worth > best) best = worth;               //@ best
    }
  }
  return best;                                      //@ done
}
`,
      },
    },
    {
      id: 'only-the-corners',
      name: 'Try only starts and ends that can win',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Finding the corners takes two walks. By chance there are only a few hundred of 200,000 places left. But when the line falls nearly all the time, every place stays, and so do 20 billion pairs.',
      idea: [
        'A period is a rectangle between two points of the line: as wide as its days and as high as its profit. Its worth is the area.',
        'A start is useless when an earlier place lies as low or lower, because from there the rectangle gets wider and not less high. So only places that are lower than all before them stay. For the ends it is the other way round: only places that are higher than all behind them.',
        'If no day brought money, the best day alone is the answer, and nothing of this is needed.',
      ],
      right: 'Some day brings money, so the best worth is above 0, and its rectangle has a real height. Moving its start to an earlier place that is not higher makes it wider and at least as high, which would be better still. So the best start is lower than all places before it. In the same way the best end is higher than all places behind it.',
      use: 'When the profits go up and down without a direction. Then few corners are left, and this is as quick as the best way.',
      views: { line: { type: 'plane', label: 'profit so far after 0, 1, 2 … days' }, table: { type: 'grid', label: 'worth of each start with each end', look: 'table' } },
      *steps({ profits }) {
        const top = Math.max(...profits), sums = sumsOf(profits), { low, high } = cornersOf(sums), seen = new Set()
        if (top <= 0) {
          yield { at: 'loss', say: `No day brought money. The best period is the best day alone, and that is ${top}.`, vars: {}, line: line(sums), table: table(sums, [0], [0], seen) }
          return top
        }
        yield { at: ['sums', 'low'], say: `Starts are the places lower than all before them: ${low.join(', ')}.`, vars: {}, line: line(sums, { tone: { now: low } }), table: table(sums, low, high, seen) }
        yield { at: 'high', say: `Ends are the places higher than all behind them: ${high.join(', ')}.`, vars: {}, line: line(sums, { tone: { now: low.filter((i) => !high.includes(i)), pair: high } }), table: table(sums, low, high, seen) }
        let best = 0
        for (const [i, a] of low.entries()) {
          const ends = high.map((b, k) => [b, k]).filter(([b]) => b > a), worth = ends.map(([b]) => (sums[b] - sums[a]) * (b - a)), most = Math.max(...worth, 0)
          ends.forEach(([, k]) => seen.add(`${i},${k}`))
          best = Math.max(best, most)
          const k = worth.indexOf(most), b = ends[k]?.[0]
          yield { at: ends.length ? ['pair', 'best'] : 'start', say: !ends.length ? `Behind place ${a} there is no end any more.` : b === undefined ? `No end lies higher than place ${a}, so nothing is earned from here.` : `From place ${a} the best end is ${b}: ${some(b - a, 'day')} and a profit of ${sums[b] - sums[a]} are worth ${most}.`, vars: { best }, line: line(sums, { box: b === undefined ? undefined : [a, b], tone: { now: [a], pair: high.filter((e) => e !== a) } }), table: table(sums, low, high, seen, { now: ends.filter((_, j) => j !== k).map(([, e]) => [i, e]), good: k < 0 ? [] : [[i, ends[k][1]]] }) }
        }
        yield { at: 'done', say: `${some(seen.size, 'pair')} ${seen.size === 1 ? 'was' : 'were'} enough. The best worth is ${best}.`, vars: { best }, line: line(sums), table: table(sums, low, high, seen) }
        return best
      },
      code: {
        python: `
def best_worth(profits):
    if max(profits) <= 0:
        return max(profits)                                     #@ loss
    sums, low, high = [0], [], []
    for profit in profits:
        sums.append(sums[-1] + profit)                          #@ sums
    for place in range(len(sums)):
        if not low or sums[place] < sums[low[-1]]:
            low.append(place)                                   #@ low
    for place in range(len(profits), -1, -1):
        if not high or sums[place] > sums[high[-1]]:
            high.append(place)                                  #@ high
    best = 0
    for a in low:                                               #@ start
        for b in high:
            if b <= a:
                break
            best = max(best, (sums[b] - sums[a]) * (b - a))     #@ pair best
    return best                                                 #@ done
`,
        js: `
function bestWorth(profits) {
  let most = profits[0];
  for (const profit of profits) if (profit > most) most = profit;
  if (most <= 0) return most;                                   //@ loss
  const sums = [0], low = [], high = [], n = profits.length;
  for (const profit of profits) sums.push(sums[sums.length - 1] + profit);   //@ sums
  for (let i = 0; i <= n; i++) {
    if (!low.length || sums[i] < sums[low[low.length - 1]]) low.push(i);   //@ low
  }
  for (let i = n; i >= 0; i--) {
    if (!high.length || sums[i] > sums[high[high.length - 1]]) high.push(i);   //@ high
  }
  let best = 0;
  for (const a of low) {                                        //@ start
    for (const b of high) {
      if (b <= a) break;
      const worth = (sums[b] - sums[a]) * (b - a);              //@ pair
      if (worth > best) best = worth;                           //@ best
    }
  }
  return best;                                                  //@ done
}
`,
        java: `
class Solution {
  static long bestWorth(int[] profits) {
    int n = profits.length, lows = 0, highs = 0;
    int most = profits[0];
    for (int profit : profits) most = Math.max(most, profit);
    if (most <= 0) return most;                                 //@ loss
    long[] sums = new long[n + 1];
    int[] low = new int[n + 1], high = new int[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + profits[i];   //@ sums
    for (int i = 0; i <= n; i++) {
      if (lows == 0 || sums[i] < sums[low[lows - 1]]) low[lows++] = i;   //@ low
    }
    for (int i = n; i >= 0; i--) {
      if (highs == 0 || sums[i] > sums[high[highs - 1]]) high[highs++] = i;   //@ high
    }
    long best = 0;
    for (int i = 0; i < lows; i++) {
      int a = low[i];                                           //@ start
      for (int k = 0; k < highs && high[k] > a; k++) {
        long worth = (sums[high[k]] - sums[a]) * (high[k] - a); //@ pair
        if (worth > best) best = worth;                         //@ best
      }
    }
    return best;                                                //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestWorth(const vector<int>& profits) {
  int n = profits.size(), most = *max_element(profits.begin(), profits.end());
  if (most <= 0) return most;                                   //@ loss
  vector<long long> sums(n + 1);
  vector<int> low, high;
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + profits[i];   //@ sums
  for (int i = 0; i <= n; i++) {
    if (low.empty() || sums[i] < sums[low.back()]) low.push_back(i);   //@ low
  }
  for (int i = n; i >= 0; i--) {
    if (high.empty() || sums[i] > sums[high.back()]) high.push_back(i);   //@ high
  }
  long long best = 0;
  for (int a : low) {                                           //@ start
    for (int b : high) {
      if (b <= a) break;
      long long worth = (sums[b] - sums[a]) * (b - a);          //@ pair
      if (worth > best) best = worth;                           //@ best
    }
  }
  return best;                                                  //@ done
}
`,
      },
    },
    {
      id: 'the-middle-start-first',
      name: 'The middle start first, it halves the ends',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each round halves the starts, so there are at most 18 rounds. In one round the ends are shared out among the starts, and only the ends at a border are looked at twice. That makes about 200,000 steps in a round.',
      idea: [
        'Keep the starts and ends that can win. From left to right both go down like stairs, and the best end never moves back: a later start has its best end at the same place or farther right.',
        'So take the start in the middle and try all ends. Starts before it need only the ends up to its best one, and starts behind it only the ends from there on.',
        'Do the same with both halves, until every start has found its best end.',
      ],
      right: 'Take a start and two ends, where the second end lies `w` days later and `h` lower. Going from the first end to the second wins `w` days and loses `h` in height. What is won is `w` times the height of the rectangle, what is lost is `h` times its width, and a corner `w · h` is lost for every start alike. A later start lies lower, so its rectangle is higher and narrower: it wins more and loses less. So if the later end is the better one for some start, it is better for every later start too.',
      use: 'Whenever the best partner only moves in one direction. The same halving makes many large tables quicker in which each row asks for its best column.',
      views: { line: { type: 'plane', label: 'profit so far after 0, 1, 2 … days' }, table: { type: 'grid', label: 'worth of each start with each end', look: 'table' } },
      *steps({ profits }) {
        const top = Math.max(...profits), sums = sumsOf(profits), { low, high } = cornersOf(sums), seen = new Set(), won = []
        if (top <= 0) {
          yield { at: 'loss', say: `No day brought money. The best period is the best day alone, and that is ${top}.`, vars: {}, line: line(sums), table: table(sums, [0], [0], seen) }
          return top
        }
        yield { at: ['sums', 'low', 'high'], say: `Starts that can win are ${low.join(', ')}, each lower than all before. Ends are ${high.join(', ')}, each higher than all behind.`, vars: {}, line: line(sums, { tone: { now: low.filter((i) => !high.includes(i)), pair: high } }), table: table(sums, low, high, seen) }
        let best = 0
        const todo = [[0, low.length - 1, 0, high.length - 1]], skipped = []
        while (todo.length) {
          const [first, last, left, right] = todo.pop()
          if (first > last) continue
          const middle = (first + last) >> 1, a = low[middle], worth = range(left, right + 1).map((k) => (sums[high[k]] - sums[a]) * (high[k] - a)), most = Math.max(...worth), partner = left + worth.indexOf(most), b = high[partner]
          range(left, right + 1).forEach((k) => seen.add(`${middle},${k}`))
          won.push([middle, partner])
          best = Math.max(best, most)
          const before = middle > first, behind = middle < last
          for (let i = first; i <= last; i++) for (let k = left; k <= right; k++) if ((i < middle && k > partner) || (i > middle && k < partner)) skipped.push([i, k])
          const rule = before && behind ? `Starts before ${a} need no end behind ${b}, later starts none before it.` : before ? `Starts before ${a} need no end behind ${b}.` : behind ? `Starts behind ${a} need no end before ${b}.` : ''
          yield { at: ['middle', 'try', 'split'], say: `${left === right ? `For start ${a} only end ${b} is left` : `Start ${a} with the ends ${high[left]} to ${high[right]}: ${b} is the best`}, worth ${most}. ${rule}`.trim(), vars: { best }, line: line(sums, { box: [a, b], tone: { now: [a], pair: high.slice(left, right + 1).filter((e) => e !== a) } }), table: table(sums, low, high, seen, { now: range(left, right + 1).filter((k) => k !== partner).map((k) => [middle, k]), good: won, gone: skipped }) }
          todo.push([first, middle - 1, left, partner], [middle + 1, last, partner, right])
        }
        yield { at: 'done', say: `Every start has found its best end, with ${seen.size} of ${low.length * high.length} pairs. The best worth is ${best}.`, vars: { best }, line: line(sums), table: table(sums, low, high, seen, { good: won, gone: skipped }) }
        return best
      },
      code: {
        python: `
def best_worth(profits):
    if max(profits) <= 0:
        return max(profits)                                     #@ loss
    sums, low, high = [0], [], []
    for profit in profits:
        sums.append(sums[-1] + profit)                          #@ sums
    for place in range(len(sums)):
        if not low or sums[place] < sums[low[-1]]:
            low.append(place)                                   #@ low
    for place in range(len(profits), -1, -1):
        if not high or sums[place] > sums[high[-1]]:
            high.append(place)                                  #@ high
    high.reverse()

    best, todo = 0, [(0, len(low) - 1, 0, len(high) - 1)]
    while todo:
        first, last, left, right = todo.pop()
        if first > last:
            continue
        middle = (first + last) // 2                            #@ middle
        a, most, partner = low[middle], None, left              #@ middle
        ground = sums[a]
        for k in range(left, right + 1):
            b = high[k]                                         #@ try
            worth = (sums[b] - ground) * (b - a)                #@ try
            if most is None or worth > most:
                most, partner = worth, k                        #@ try
        best = max(best, most)
        todo.append((first, middle - 1, left, partner))         #@ split
        todo.append((middle + 1, last, partner, right))         #@ split
    return best                                                 #@ done
`,
        js: `
function bestWorth(profits) {
  let top = profits[0];
  for (const profit of profits) if (profit > top) top = profit;
  if (top <= 0) return top;                                     //@ loss
  const sums = [0], low = [], high = [], n = profits.length;
  for (const profit of profits) sums.push(sums[sums.length - 1] + profit);   //@ sums
  for (let i = 0; i <= n; i++) {
    if (!low.length || sums[i] < sums[low[low.length - 1]]) low.push(i);   //@ low
  }
  for (let i = n; i >= 0; i--) {
    if (!high.length || sums[i] > sums[high[high.length - 1]]) high.push(i);   //@ high
  }
  high.reverse();

  let best = 0;
  const todo = [[0, low.length - 1, 0, high.length - 1]];
  while (todo.length > 0) {
    const [first, last, left, right] = todo.pop();
    if (first > last) continue;
    const middle = (first + last) >> 1, a = low[middle];        //@ middle
    let most = -Infinity, partner = left;                       //@ middle
    for (let k = left; k <= right; k++) {
      const worth = (sums[high[k]] - sums[a]) * (high[k] - a);  //@ try
      if (worth > most) {
        most = worth;                                           //@ try
        partner = k;                                            //@ try
      }
    }
    if (most > best) best = most;
    todo.push([first, middle - 1, left, partner]);              //@ split
    todo.push([middle + 1, last, partner, right]);              //@ split
  }
  return best;                                                  //@ done
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static long bestWorth(int[] profits) {
    int n = profits.length, lows = 0, highs = 0;
    int top = profits[0];
    for (int profit : profits) top = Math.max(top, profit);
    if (top <= 0) return top;                                   //@ loss
    long[] sums = new long[n + 1];
    int[] low = new int[n + 1], high = new int[n + 1];
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + profits[i];   //@ sums
    for (int i = 0; i <= n; i++) {
      if (lows == 0 || sums[i] < sums[low[lows - 1]]) low[lows++] = i;   //@ low
    }
    for (int i = n; i >= 0; i--) {
      if (highs == 0 || sums[i] > sums[high[highs - 1]]) high[highs++] = i;   //@ high
    }
    for (int i = 0, k = highs - 1; i < k; i++, k--) {
      int other = high[i];
      high[i] = high[k];
      high[k] = other;
    }

    long best = 0;
    ArrayDeque<int[]> todo = new ArrayDeque<>();
    todo.push(new int[] {0, lows - 1, 0, highs - 1});
    while (!todo.isEmpty()) {
      int[] part = todo.pop();
      int first = part[0], last = part[1], left = part[2], right = part[3];
      if (first > last) continue;
      int middle = (first + last) / 2, a = low[middle], partner = left;   //@ middle
      long most = Long.MIN_VALUE;                               //@ middle
      for (int k = left; k <= right; k++) {
        long worth = (sums[high[k]] - sums[a]) * (high[k] - a); //@ try
        if (worth > most) {
          most = worth;                                         //@ try
          partner = k;                                          //@ try
        }
      }
      best = Math.max(best, most);
      todo.push(new int[] {first, middle - 1, left, partner});  //@ split
      todo.push(new int[] {middle + 1, last, partner, right});  //@ split
    }
    return best;                                                //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Part {
  int first, last, left, right;
};

long long bestWorth(const vector<int>& profits) {
  int n = profits.size(), top = *max_element(profits.begin(), profits.end());
  if (top <= 0) return top;                                     //@ loss
  vector<long long> sums(n + 1);
  vector<int> low, high;
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + profits[i];   //@ sums
  for (int i = 0; i <= n; i++) {
    if (low.empty() || sums[i] < sums[low.back()]) low.push_back(i);   //@ low
  }
  for (int i = n; i >= 0; i--) {
    if (high.empty() || sums[i] > sums[high.back()]) high.push_back(i);   //@ high
  }
  reverse(high.begin(), high.end());

  long long best = 0;
  vector<Part> todo = {{0, (int)low.size() - 1, 0, (int)high.size() - 1}};
  while (!todo.empty()) {
    auto [first, last, left, right] = todo.back();
    todo.pop_back();
    if (first > last) continue;
    int middle = (first + last) / 2, a = low[middle], partner = left;   //@ middle
    long long most = LLONG_MIN;                                 //@ middle
    for (int k = left; k <= right; k++) {
      long long worth = (sums[high[k]] - sums[a]) * (high[k] - a);   //@ try
      if (worth > most) {
        most = worth;                                           //@ try
        partner = k;                                            //@ try
      }
    }
    best = max(best, most);
    todo.push_back({first, middle - 1, left, partner});         //@ split
    todo.push_back({middle + 1, last, partner, right});         //@ split
  }
  return best;                                                  //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the period with the best sum',
      js: `
function bestWorth(profits) {
  let sum = 0, days = 0, most = -Infinity, best = 0;
  for (const profit of profits) {
    if (sum <= 0) { sum = profit; days = 1; } else { sum += profit; days++; }
    if (sum > most) { most = sum; best = sum * days; }
  }
  return best;
}
`,
    },
    {
      name: 'Compares only the best sum and the whole row',
      js: `
function bestWorth(profits) {
  let sum = 0, days = 0, most = -Infinity, best = 0, all = 0;
  for (const profit of profits) {
    all += profit;
    if (sum < 0 || days === 0) { sum = profit; days = 1; } else { sum += profit; days++; }
    if (sum > most || (sum === most && sum * days > best)) { most = sum; best = sum * days; }
  }
  return Math.max(best, all * profits.length);
}
`,
    },
    {
      name: 'Goes on only while the worth grows',
      js: `
function bestWorth(profits) {
  let sum = 0, days = 0, best = -Infinity;
  for (const profit of profits) {
    if (days > 0 && (sum + profit) * (days + 1) > profit) { sum += profit; days++; } else { sum = profit; days = 1; }
    best = Math.max(best, sum * days);
  }
  return best;
}
`,
    },
    {
      name: 'Returns 0 when every day loses',
      js: `
function bestWorth(profits) {
  const sums = [0];
  let best = 0;
  for (const profit of profits) {
    sums.push(sums[sums.length - 1] + profit);
    const b = sums.length - 1;
    for (let a = 0; a < b; a++) best = Math.max(best, (sums[b] - sums[a]) * (b - a));
  }
  return best;
}
`,
    },
    {
      name: 'Starts only at the lowest place so far',
      js: `
function bestWorth(profits) {
  let sum = 0, low = 0, start = 0, best = -Infinity;
  profits.forEach((profit, i) => {
    sum += profit;
    best = Math.max(best, profit, (sum - low) * (i + 1 - start));
    if (sum < low) { low = sum; start = i + 1; }
  });
  return best;
}
`,
    },
    {
      name: 'Stops at the first end that is worse',
      js: `
function bestWorth(profits) {
  const top = profits.reduce((a, b) => Math.max(a, b)), sums = [0], low = [], high = [];
  if (top <= 0) return top;
  for (const profit of profits) sums.push(sums[sums.length - 1] + profit);
  for (let i = 0; i < sums.length; i++) if (!low.length || sums[i] < sums[low[low.length - 1]]) low.push(i);
  for (let i = sums.length - 1; i >= 0; i--) if (!high.length || sums[i] > sums[high[high.length - 1]]) high.push(i);
  high.reverse();
  const worth = (a, k) => (sums[high[k]] - sums[a]) * (high[k] - a);
  let k = 0, best = 0;
  for (const a of low) {
    while (k + 1 < high.length && (high[k] <= a || worth(a, k + 1) >= worth(a, k))) k++;
    best = Math.max(best, worth(a, k));
  }
  return best;
}
`,
    },
    {
      name: 'Multiplies in 32 bits',
      js: `
function bestWorth(profits) {
  const top = profits.reduce((a, b) => Math.max(a, b)), sums = [0], low = [], high = [];
  if (top <= 0) return top;
  for (const profit of profits) sums.push(sums[sums.length - 1] + profit);
  for (let i = 0; i < sums.length; i++) if (!low.length || sums[i] < sums[low[low.length - 1]]) low.push(i);
  for (let i = sums.length - 1; i >= 0; i--) if (!high.length || sums[i] > sums[high[high.length - 1]]) high.push(i);
  high.reverse();
  let best = 0;
  function halve(first, last, left, right) {
    if (first > last) return;
    const middle = (first + last) >> 1, a = low[middle];
    let most = -Infinity, partner = left;
    for (let k = left; k <= right; k++) {
      const worth = Math.imul(sums[high[k]] - sums[a], high[k] - a);
      if (worth > most) { most = worth; partner = k; }
    }
    best = Math.max(best, most);
    halve(first, middle - 1, left, partner);
    halve(middle + 1, last, partner, right);
  }
  halve(0, low.length - 1, 0, high.length - 1);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the best sum only', text: 'A day with a small loss makes the profit smaller and the period longer, and the product may grow. So days that lower the sum belong to the best period as long as the length makes up for it.', wrong: 'Takes the period with the best sum', shows: { profits: [-1, 3, -1] } },
    { title: 'Deciding day by day', text: 'For the best sum you may drop everything before today as soon as it does not help. Here the days before look useless today and pay off later, when more profit comes that their number multiplies.', wrong: 'Goes on only while the worth grows', shows: { profits: [-5, 9, 7] } },
    { title: 'Stopping at the first worse end', text: 'For one start the worth can fall and rise again from end to end. The best ends of all starts move in one direction, but on the way to each of them you have to try all that are left.', wrong: 'Stops at the first end that is worse', shows: { profits: [6, 10, -6, -1] } },
    { title: 'Keeping only the lowest start', text: 'The lowest place gives the most height and not always the largest area. A higher one farther left can win by its width, so all places that are lower than everything before have to stay.', wrong: 'Starts only at the lowest place so far', shows: { profits: [2, -3, 3] } },
  ],
  questions: [
    { q: 'Why does a row without any profit need a case of its own?', a: 'The rule for the corners says that a wider rectangle is better. That is true only when its height is above 0. When every day loses, a longer period loses more and multiplies it by more days, so the best single day wins.' },
    { q: 'What is the difference to the largest sum of a stretch?', a: 'There one number tells all you need about the days so far, the best sum that ends today. Here two things count, sum and length, and a period that is worse today can be the better one tomorrow. So no single number is enough.' },
    { q: 'Why is the best end never farther left for a later start?', a: 'A later start lies lower. Its rectangles are higher and narrower, so days count more for it and height counts less. Ends farther right offer just that: more days for less height.' },
    { q: 'Does this work with other products, such as width times height squared?', a: 'The halving works as soon as the best partner moves in one direction only. For another formula you have to prove that first, with two starts and two ends as above. Without it the halving can miss the best pair.' },
  ],
  related: ['largest-sum-of-a-stretch', 'pairs-whose-sum-beats-everything-between-them', 'stretch-whose-sum-comes-closest-to-a-goal', 'two-walls-that-hold-the-most-water'],
}
