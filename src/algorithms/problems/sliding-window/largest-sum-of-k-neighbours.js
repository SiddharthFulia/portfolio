const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const plus = (xs) => xs.map((x, i) => (i && x < 0 ? `(${x})` : x)).join(' + ')
const total = (xs) => xs.reduce((a, b) => a + b, 0)
const less = (a, b) => `${a} − ${b < 0 ? `(${b})` : b}`

export default {
  rank: 128,
  title: 'Largest sum of k neighbours',
  also: ['maximum sum subarray of size k', 'fixed size sliding window', 'moving sum'],
  level: 'easy',
  sections: ['arrays'],
  tags: ['sliding window', 'prefix sums'],
  topics: ['arrays'],
  about: 'Find the largest total of exactly k numbers that stand next to each other in a list.',

  task: [
    'A market stall can be rented for `k` days in a row, not more and not fewer. `profit` says for each day what it would earn. A negative number is a day with a loss.',
    'Return the largest total that `k` neighbouring days can bring. It may be negative, if there is nothing better.',
  ],
  call: {
    name: 'bestDays',
    takes: {
      profit: { type: 'int[]', label: 'Profit per day', min: -10000, max: 10000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Days k', min: 1, max: 100000, most: 10 },
    },
    gives: 'int',
    valid: ({ profit, k }) => (k > profit.length ? `Days k: there are only ${profit.length} days, so k can be ${profit.length} at most.` : undefined),
  },
  examples: [
    { in: { profit: [3, -2, 7, 4, -1, 6, 2], k: 3 }, out: 10, why: 'The days 2 to 4 bring 7 + 4 + (-1) = 10. The three best days, 7, 6 and 4, would make 17, but they are not neighbours.' },
    { in: { profit: [-4, -1, -6], k: 2 }, out: -5, why: 'Every choice is a loss, and -5 is the smallest one. Renting for a single day is not possible.' },
    { in: { profit: [1, 2, 9, 8], k: 2 }, out: 17, why: 'The best days are the last ones.' },
  ],
  limits: [
    { is: '1 to 100,000 days, k from 1 to their number', so: 'With k at half of the list, adding up each stretch anew takes 2.5 billion additions.', met: ({ profit, k }) => profit.length === 100000 && k === 50000 },
    { is: 'Each profit between -10,000 and 10,000', so: 'The largest total is a billion and fits into 32 bits.' },
  ],
  hints: [
    'Write down the sums of the first two stretches in full. Which numbers do they have in common?',
    'Only one number is new and only one is gone. How do you get from one sum to the next without adding everything again?',
  ],
  asks: {
    views: { profit: { type: 'row', label: 'profit' } },
    *steps({ profit, k }) {
      const draw = (say, tone = {}, days) => ({ say, vars: { k }, profit: { cells: profit, tone, span: days ? { days } : {} } })
      yield draw('Seven days with their profit. The days with -2 and -1 would bring a loss.')
      yield draw('You choose three days in a row. The first three bring 3 + (-2) + 7 = 8.', { pair: [0, 1, 2] }, [0, 2])
      yield draw('Picking the best days one by one does not count. 7, 4 and 6 do not stand side by side.', { bad: [2, 3, 5] })
      yield draw('Leaving out the loss is not allowed either. 7 and 4 are only two days, and k is 3.', { bad: [2, 3] }, [2, 3])
      yield draw('7 + 4 + (-1) = 10 is the most that three neighbours bring. Return this total.', { good: [2, 3, 4] }, [2, 4])
    },
  },
  cases: [
    { name: 'One day', in: { profit: [6], k: 1 } },
    { name: 'All days', in: { profit: [2, -5, 4], k: 3 } },
    { name: 'k is 1', in: { profit: [3, 9, 5], k: 1 } },
    { name: 'The best days come first', in: { profit: [9, 9, 1, 1, 8], k: 2 } },
    { name: 'The best days come last', in: { profit: [0, 3, 1, 7, 9], k: 2 } },
    { name: 'Only losses', in: { profit: [-3, -8, -2, -9], k: 1 } },
    { name: 'The same every day', in: { profit: [5, 5, 5, 5], k: 2 } },
    { name: 'A high day that leaves', in: { profit: [20, 0, 0, 7, 8, 9], k: 3 } },
    { name: 'Largest and smallest values', in: { profit: [-10000, 10000, 10000, -10000], k: 2 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ profit: n > 10 ? r.ints(n, -10000, 10000) : r.ints(n, r.pick([-9, -20, 0]), r.pick([-1, 9, 30]) + 1), k: n > 10 ? n >> 3 : r.int(1, n) }),
  worst: (n) => ({ profit: Array.from({ length: n }, (_, i) => ((i * 7919) % 20001) - 10000), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'add-each-stretch',
      name: 'Add up each stretch',
      time: 'O(n · k)', space: 'O(1)',
      growth: false,
      cost: 'There are n − k + 1 stretches with k additions each. For small k that is little, for k near n / 2 it is about n² / 4.',
      idea: ['Take every day on which the rent could begin, one after the other. Add up the k days from there on, and keep the largest total you have met.'],
      right: 'A stretch of k days is fixed by its first day, and every possible first day is tried. The last one is `n − k`, because k days still have to fit behind it.',
      use: 'When k is small, or to check the quicker ways with a few random lists.',
      views: { profit: { type: 'row', label: 'profit' } },
      *steps({ profit, k }) {
        let best = -Infinity
        for (let start = 0; start + k <= profit.length; start++) {
          const days = profit.slice(start, start + k), sum = total(days), more = sum > best
          best = Math.max(best, sum)
          yield { at: more ? ['sum', 'best', 'more'] : ['sum', 'best'], say: `${k > 6 ? `The ${k} days from day ${start} on make ${sum}` : k === 1 ? `Day ${start} alone brings ${sum}` : `${plus(days)} = ${sum}`}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { start, sum, best }, profit: { cells: profit, at: { start }, span: { days: [start, start + k - 1] }, tone: { [more ? 'good' : 'pair']: span(start, start + k) } } }
        }
        yield { at: 'end', say: `No other stretch of ${k} fits. The largest total is ${best}.`, vars: { best }, profit: { cells: profit } }
        return best
      },
      code: {
        python: `
def best_days(profit, k):
    best = None
    for start in range(len(profit) - k + 1):
        total = sum(profit[i] for i in range(start, start + k))   #@ sum
        if best is None or total > best:           #@ best
            best = total                           #@ more
    return best                                    #@ end
`,
        js: `
function bestDays(profit, k) {
  let best = -Infinity;
  for (let start = 0; start + k <= profit.length; start++) {
    let sum = 0;                                           //@ sum
    for (let i = start; i < start + k; i++) sum += profit[i];   //@ sum
    if (sum > best) best = sum;                            //@ best more
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int bestDays(int[] profit, int k) {
    int best = Integer.MIN_VALUE;
    for (int start = 0; start + k <= profit.length; start++) {
      int sum = 0;                                               //@ sum
      for (int i = start; i < start + k; i++) sum += profit[i];  //@ sum
      best = Math.max(best, sum);                                //@ best more
    }
    return best;                                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int bestDays(const vector<int>& profit, int k) {
  int best = INT_MIN, n = profit.size();
  for (int start = 0; start + k <= n; start++) {
    int sum = 0;                                                 //@ sum
    for (int i = start; i < start + k; i++) sum += profit[i];    //@ sum
    best = max(best, sum);                                       //@ best more
  }
  return best;                                                   //@ end
}
`,
      },
    },
    {
      id: 'running-totals',
      name: 'Subtract two running totals',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to write down the running totals and one to subtract. The list of totals has n + 1 entries.',
      idea: ['Like a cash book: write down after each day how much has been earned since the beginning. The entry before the first day is 0.', 'What was earned from one evening to another is the difference of the two entries. So the total of k days is one subtraction.'],
      right: 'The entry after day 6 contains the days 0 to 6, the entry after day 3 the days 0 to 3. If you subtract them, the common days cancel out and exactly the days 4 to 6 remain. That holds for losses as well.',
      use: 'When there are questions about many stretches of different length. The totals are written down once and serve them all.',
      views: { profit: { type: 'row', label: 'profit' }, totals: { type: 'row', label: 'earned before each day', index: true } },
      *steps({ profit, k }) {
        const totals = [0], n = profit.length
        yield { at: 'zero', say: 'Before the first day nothing has been earned. That is the entry 0.', vars: { k }, profit: { cells: profit }, totals: { cells: totals, tone: { now: [0] } } }
        for (let i = 0; i < n; i++) {
          totals.push(totals[i] + profit[i])
          yield { at: 'total', say: `Day ${i} brings ${profit[i]}. Since the beginning that makes ${totals[i + 1]}.`, vars: { k, i }, profit: { cells: profit, at: { i }, tone: { now: [i], kept: span(0, i) } }, totals: { cells: totals, tone: { now: [i + 1] } } }
        }
        let best = -Infinity
        for (let end = k; end <= n; end++) {
          const sum = totals[end] - totals[end - k], more = sum > best
          best = Math.max(best, sum)
          yield { at: more ? ['part', 'best', 'more'] : ['part', 'best'], say: `${k === 1 ? `Day ${end - 1}` : `Days ${end - k} to ${end - 1}`}: ${less(totals[end], totals[end - k])} = ${sum}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { k, end, sum, best }, profit: { cells: profit, span: { days: [end - k, end - 1] }, tone: { [more ? 'good' : 'pair']: span(end - k, end) } }, totals: { cells: totals, tone: { pair: [end - k], now: [end] } } }
        }
        yield { at: 'end', say: `All stretches of ${k} are done. The largest total is ${best}.`, vars: { best }, profit: { cells: profit }, totals: { cells: totals } }
        return best
      },
      code: {
        python: `
def best_days(profit, k):
    totals = [0]                                      #@ zero
    for x in profit:
        totals.append(totals[-1] + x)                 #@ total
    best = None
    for end in range(k, len(totals)):
        part = totals[end] - totals[end - k]          #@ part
        if best is None or part > best:               #@ best
            best = part                               #@ more
    return best                                       #@ end
`,
        js: `
function bestDays(profit, k) {
  const totals = [0];                                 //@ zero
  for (const x of profit) totals.push(totals.at(-1) + x);   //@ total
  let best = -Infinity;
  for (let end = k; end < totals.length; end++) {
    const part = totals[end] - totals[end - k];       //@ part
    best = Math.max(best, part);                      //@ best more
  }
  return best;                                        //@ end
}
`,
        java: `
class Solution {
  static int bestDays(int[] profit, int k) {
    int n = profit.length;
    int[] totals = new int[n + 1];                                 //@ zero
    for (int i = 0; i < n; i++) totals[i + 1] = totals[i] + profit[i];   //@ total
    int best = Integer.MIN_VALUE;
    for (int end = k; end <= n; end++) {
      int part = totals[end] - totals[end - k];                    //@ part
      best = Math.max(best, part);                                 //@ best more
    }
    return best;                                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int bestDays(const vector<int>& profit, int k) {
  vector<int> totals = {0};                                        //@ zero
  for (int x : profit) totals.push_back(totals.back() + x);        //@ total
  int best = INT_MIN;
  for (int end = k; end < (int)totals.size(); end++) {
    int part = totals[end] - totals[end - k];                      //@ part
    best = max(best, part);                                        //@ best more
  }
  return best;                                                     //@ end
}
`,
      },
    },
    {
      id: 'one-in-one-out',
      name: 'One comes in, one goes out',
      time: 'O(n)', space: 'O(1)',
      cost: 'The first sum takes k additions. Each further one takes one addition and one subtraction, however large k is.',
      idea: [
        'Add up the first k days. Then push the frame one day to the right. All days but two are the same as before: the one on the right is new, the one on the left is gone.',
        'So add the new one, subtract the old one, and you have the next total. Compare it with the best one each time.',
      ],
      right: 'The sum starts with exactly the days in the frame, and every push changes it by exactly the two days that change. So it is right at every place, and since the frame stands at every possible place once, the best total is among those compared.',
      use: 'The usual choice for a frame of fixed length. The same trick keeps an average or a count up to date. For a set of letters, count how often each one is in the frame, because the one that goes out may be there twice.',
      views: { profit: { type: 'row', label: 'profit' } },
      *steps({ profit, k }) {
        let sum = total(profit.slice(0, k)), best = sum
        yield { at: 'first', say: `${k > 6 ? `Add up the first ${k} days: ${sum}` : k === 1 ? `The first frame holds one day: ${sum}` : `Add up the first ${k} days: ${plus(profit.slice(0, k))} = ${sum}`}. That is the best total so far.`, vars: { sum, best }, profit: { cells: profit, span: { frame: [0, k - 1] }, tone: { good: span(0, k) } } }
        for (let i = k; i < profit.length; i++) {
          const out = profit[i - k], old = sum
          sum += profit[i] - out
          const more = sum > best
          best = Math.max(best, sum)
          yield { at: ['push', 'best'], say: `Day ${i} comes in with ${profit[i]}, day ${i - k} goes out with ${out}: ${plus([old, profit[i]])} − ${out < 0 ? `(${out})` : out} = ${sum}${more ? ', a new best.' : `. The best stays ${best}.`}`, vars: { i, sum, best }, profit: { cells: profit, at: { i }, span: { frame: [i - k + 1, i] }, tone: { gone: span(0, i - k), bad: [i - k], ...(more ? { good: span(i - k + 1, i + 1) } : { now: [i] }) } } }
        }
        yield { at: 'end', say: `The frame has reached the last day. The largest total is ${best}.`, vars: { best }, profit: { cells: profit } }
        return best
      },
      code: {
        python: `
def best_days(profit, k):
    total = best = sum(profit[i] for i in range(k))   #@ first
    for i in range(k, len(profit)):
        total += profit[i] - profit[i - k]    #@ push
        best = max(best, total)               #@ best
    return best                               #@ end
`,
        js: `
function bestDays(profit, k) {
  let sum = 0;                                //@ first
  for (let i = 0; i < k; i++) sum += profit[i];   //@ first
  let best = sum;                             //@ first
  for (let i = k; i < profit.length; i++) {
    sum += profit[i] - profit[i - k];         //@ push
    best = Math.max(best, sum);               //@ best
  }
  return best;                                //@ end
}
`,
        java: `
class Solution {
  static int bestDays(int[] profit, int k) {
    int sum = 0;                                    //@ first
    for (int i = 0; i < k; i++) sum += profit[i];   //@ first
    int best = sum;                                 //@ first
    for (int i = k; i < profit.length; i++) {
      sum += profit[i] - profit[i - k];             //@ push
      best = Math.max(best, sum);                   //@ best
    }
    return best;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestDays(const vector<int>& profit, int k) {
  int sum = 0;                                      //@ first
  for (int i = 0; i < k; i++) sum += profit[i];     //@ first
  int best = sum;                                   //@ first
  for (int i = k; i < (int)profit.size(); i++) {
    sum += profit[i] - profit[i - k];               //@ push
    best = max(best, sum);                          //@ best
  }
  return best;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the k best days from anywhere',
      js: `
function bestDays(profit, k) {
  return [...profit].sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Begins with 0 as the best total',
      js: `
function bestDays(profit, k) {
  let sum = 0, best = 0;
  for (let i = 0; i < profit.length; i++) {
    sum += profit[i];
    if (i >= k) sum -= profit[i - k];
    if (i >= k - 1) best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Leaves out the last stretch',
      js: `
function bestDays(profit, k) {
  let sum = 0;
  for (let i = 0; i < k; i++) sum += profit[i];
  let best = sum;
  for (let i = k; i < profit.length - 1; i++) {
    sum += profit[i] - profit[i - k];
    best = Math.max(best, sum);
  }
  return best;
}
`,
    },
    {
      name: 'Takes fewer than k days if that is better',
      js: `
function bestDays(profit, k) {
  let best = -Infinity;
  for (let start = 0; start < profit.length; start++) {
    let sum = 0;
    for (let i = start; i < Math.min(start + k, profit.length); i++) {
      sum += profit[i];
      best = Math.max(best, sum);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Picking the best days', text: 'Sorting the days and taking the best k solves another task. Here the days have to follow each other, so a bad day between two good ones has to be paid for.', wrong: 'Adds the k best days from anywhere', shows: { profit: [8, 1, 8], k: 2 } },
    { title: 'Starting the best total at 0', text: 'If every stretch makes a loss, 0 is larger than all of them and is returned, although no stretch brings it. Start with the first real total.', wrong: 'Begins with 0 as the best total', shows: { profit: [-2, -3, -4], k: 2 } },
    { title: 'Stopping one day early', text: 'The last frame ends on the last day. A loop that runs to `n − 1` without that day never looks at it, and just the last days may be the best.', wrong: 'Leaves out the last stretch', shows: { profit: [1, 1, 6], k: 2 } },
    { title: 'Comparing before the frame is full', text: 'If the best total is updated from the first day on, sums of fewer than k days get into the comparison. Compare only when k days are in the frame.', wrong: 'Takes fewer than k days if that is better', shows: { profit: [9, -5, 1], k: 2 } },
  ],
  questions: [
    { q: 'What is the difference between this and the largest sum of any stretch?', a: 'Here the length is fixed, so the frame only slides. If any length is allowed, you have to decide at each number whether to go on or to begin again, and that needs another idea.' },
    { q: 'Which day goes out when day i comes in?', a: 'Day `i − k`. The frame that ends at day i covers the days `i − k + 1` to `i`, which are k days, and the one before them has just left.' },
    { q: 'Does the sliding sum work with decimal numbers?', a: 'It does, but small rounding errors add up over many steps, because the same sum is changed again and again. For long lists, add up anew from time to time, or work in whole cents.' },
    { q: 'How do I get the largest average of k neighbours?', a: 'Divide the largest total by k at the very end. All stretches have the same length, so the one with the largest total also has the largest average.' },
  ],
  related: ['shortest-stretch-with-enough-sum', 'largest-value-in-every-window'],
}
