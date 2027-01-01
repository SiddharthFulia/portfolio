const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const totalsOf = (pays) => pays.reduce((s, x) => (s.push(s.at(-1) + x), s), [0])
const paysOf = (totals) => totals.slice(1).map((x, i) => x - totals[i])
const falling = (xs) => xs.sort((a, b) => b - a)
const hours = (k) => (k === 1 ? '1 hour' : `${k} hours`)
const plus = (a, b) => `${a} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`
const or = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs.at(-1)}`)
const BEST = { type: 'row', label: 'most for k hours' }
const TOTALS = { bakery: { type: 'row', label: 'bakery, total for x hours' }, florist: { type: 'row', label: 'florist, total for x hours' }, best: BEST }
const PAYS = { bakery: { type: 'row', label: 'bakery, pay of each single hour', index: false }, florist: { type: 'row', label: 'florist, pay of each single hour', index: false }, best: BEST }
const filled = (best, all, tone = 'now') => ({ cells: range(0, all).map((k) => best[k] ?? ''), tone: { [tone]: [best.length - 1] } })
// The most for k hours, the bakery with x of them
function shareOf(bakery, florist, k) {
  let x = Math.max(0, k - florist.length + 1)
  for (let y = x; y <= Math.min(k, bakery.length - 1); y++) if (bakery[y] + florist[k - y] > bakery[x] + florist[k - x]) x = y
  return x
}

// The usual mistakes differ in one line each. This is what they share
const walk = ({ more = 'i < n || j < m', take = 'j === m || (i < n && bakery[i + 1] - bakery[i] >= florist[j + 1] - florist[j])', total = 'bakery[i] + florist[j]' }) => `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1, best = [0];
  let i = 0, j = 0;
  while (${more}) {
    if (${take}) i++;
    else j++;
    best.push(${total});
  }
  return best;
}
`

export default {
  rank: 3014,
  title: 'Share k hours between two shops',
  known: ['max-plus convolution', 'Minkowski sum'],
  also: ['add two concave functions', 'maximum convolution of concave arrays', 'split k between two diminishing returns', 'merge the steps of two tables'],
  level: 'medium',
  sections: ['dp-advanced', 'greedy'],
  parts: { 'two-pointers': 'two-walkers', 'dp-advanced': 'dp-optimisation', greedy: 'best-first' },
  tags: ['two pointers', 'greedy', 'dynamic programming', 'binary search'],
  topics: ['arrays', 'sorting'],
  about: 'You get tired in both shops, so each hour pays less than the one before. Find the best share for every number of hours.',

  task: [
    'On a long weekend you can help in two shops. `bakery[x]` is what you earn in the bakery if you work there for x hours in all, and `florist[x]` is the same for the florist. Both lists begin with 0 for 0 hours.',
    'You get tired. In each shop the next hour never brings more than the hour before it. It may even cost you something, and then the total falls.',
    'Return a list with the most you can earn in exactly k hours, for every k from 0 to all hours of both shops together. You can share the hours as you like, but no shop has work for longer than its list goes.',
  ],
  call: {
    name: 'bestTotals',
    takes: {
      bakery: { type: 'int[]', label: 'Bakery, total for x hours', min: -50000000, max: 50000000, least: 1, upTo: 100001, most: 6 },
      florist: { type: 'int[]', label: 'Florist, total for x hours', min: -50000000, max: 50000000, least: 1, upTo: 100001, most: 6 },
    },
    gives: 'int[]',
    valid: ({ bakery, florist }) => {
      for (const [name, totals] of [['bakery', bakery], ['florist', florist]]) {
        if (totals[0] !== 0) return `The list of the ${name} has to begin with 0, for 0 hours.`
        for (let x = 1; x < totals.length; x++) {
          const pay = totals[x] - totals[x - 1]
          if (Math.abs(pay) > 500) return `In the ${name} a single hour brings between -500 and 500.`
          if (x > 1 && pay > totals[x - 1] - totals[x - 2]) return `In the ${name} hour ${x} brings more than hour ${x - 1}. That is not allowed.`
        }
      }
      return undefined
    },
  },
  examples: [
    { in: { bakery: [0, 9, 15, 16, 14], florist: [0, 7, 14, 17] }, out: [0, 9, 16, 23, 29, 32, 33, 31], why: 'For 3 hours the best share is 1 in the bakery and 2 at the florist, 9 + 14 = 23. For 7 hours you have to work everywhere to the end, 14 + 17 = 31.' },
    { in: { bakery: [0, 3, 6, 9], florist: [0, 8] }, out: [0, 8, 11, 14, 17], why: 'The first hour is best spent at the florist. All others bring 3 each in the bakery.' },
    { in: { bakery: [0, -2, -5], florist: [0, 4, 3] }, out: [0, 4, 3, 1, -2], why: 'From the second hour on every hour costs something. But k hours have to be worked, so the total falls.' },
  ],
  limits: [
    { is: 'Each shop has work for 0 to 100,000 hours', met: ({ bakery }) => bakery.length === 100001, so: 'There are about 10 billion ways to put a number of bakery hours and a number of florist hours together.' },
    { is: 'A single hour brings between -500 and 500', met: ({ bakery, florist }) => bakery.at(-1) === 50000000 && florist.at(-1) === -50000000, so: 'A total can be negative, so 0 is no safe start when you look for the largest one.' },
  ],
  hints: [
    'The lists hold totals. Write down next to them what each single hour brings. What do you notice about these numbers from left to right?',
    'You have worked some hours in each shop and add one more. Which two single hours are the only ones to choose from?',
    'Each shop offers its best hours first. So what would the k best-paid hours of both shops together look like, and can you really work exactly these?',
  ],
  asks: {
    views: TOTALS,
    *steps({ bakery, florist }) {
      const all = bakery.length + florist.length - 1, out = [0, 9, 16, 23, 29, 32, 33, 31]
      const draw = (say, a, b, best) => ({ say, bakery: { cells: bakery, tone: a }, florist: { cells: florist, tone: b }, best: { cells: range(0, all).map((k) => (best.includes(k) ? out[k] : '')), tone: { good: best.slice(-1) } } })
      yield draw('In the bakery 2 hours make 15 in all, at the florist they make 14. The numbers above a list count the hours.', { now: [2] }, { now: [2] }, [])
      yield draw('You get tired: the hours in the bakery bring 9, then 6, then 1, and the fourth costs 2.', { now: [1, 2, 3, 4] }, {}, [])
      yield draw('Take k = 3. All three hours in the bakery make 16, and all three at the florist make 17.', { pair: [3] }, { pair: [3] }, [])
      yield draw('One hour in the bakery and two at the florist make 9 + 14 = 23. No other share of 3 hours is better.', { good: [1] }, { good: [2] }, [3])
      yield draw('For 7 hours both shops are worked to the end, also the hour that costs something: 14 + 17 = 31.', { good: [4] }, { good: [3] }, [3, 7])
      yield draw('Return the most for every number of hours from 0 to 7.', {}, {}, range(0, all))
    },
  },
  hidden: [
    { name: 'No work anywhere', in: { bakery: [0], florist: [0] }, breaks: 'Looking at the first hour without asking whether there is one. Only 0 hours are possible, and the answer is [0].' },
    { name: 'Only the florist has work', in: { bakery: [0], florist: [0, 5, 8] }, breaks: 'Ending the walk as soon as one shop has no hours left. Here that is so from the beginning.', catches: ['Ends when one shop has no hours left'] },
    { name: 'The higher total misleads', in: { bakery: [0, 9, 10], florist: [0, 6, 12] }, breaks: 'Comparing the totals 10 and 6 for the second hour. What counts is what the hour adds, and that is 1 against 6.', catches: ['Compares the totals, not the next hours', 'Works in one shop as long as it can'] },
    { name: 'The first hours are the good ones', in: { bakery: [0, 10, 10], florist: [0, 10, 10] }, breaks: 'Staying in one shop. The second hour there brings nothing, and the first one in the other shop brings 10.', catches: ['Works in one shop as long as it can', 'Compares the totals, not the next hours'] },
    { name: 'Every hour costs something', in: { bakery: [0, -1, -4], florist: [0, -2] }, breaks: 'Starting the search for the largest total with 0. Every true total is below that, but k hours have to be worked.', catches: ['Begins with 0 as the best total', 'Keeps the total when an hour costs something', 'Takes an hour for 0 in a shop without work'] },
    { name: 'A last hour that costs something', in: { bakery: [0, 5, 2], florist: [0, 4] }, breaks: 'Counting the next hour of a shop without work as 0. That looks better than -3, but there is no such hour.', catches: ['Takes an hour for 0 in a shop without work', 'Keeps the total when an hour costs something'] },
    { name: 'The same pay everywhere', in: { bakery: [0, 4, 8], florist: [0, 4, 8] }, breaks: 'A comparison that does not know what to do with equal hours. Either shop is right, but one of them has to move on.', catches: ['Ends when one shop has no hours left'] },
    { name: 'Long work against a single hour', size: 100000, make: (r, n) => ({ bakery: totalsOf(falling(r.ints(n, -500, 500))), florist: [0, 120] }), breaks: 'Code that expects lists of equal length. One shop has 100,000 hours and the other a single one, somewhere in the middle.', catches: ['Ends when one shop has no hours left'] },
    { name: 'Largest size, one pays and one costs', size: 100000, make: (r, n) => ({ bakery: totalsOf(Array(n).fill(500)), florist: totalsOf(Array(n).fill(-500)) }), want: ({ bakery }) => { const n = bakery.length - 1; return range(0, 2 * n + 1).map((k) => 500 * Math.min(k, 2 * n - k)) }, breaks: 'Trying every share for every k. That is 10 billion sums, and only the florist is left when the bakery is used up.', catches: ['every-share', 'Keeps the total when an hour costs something'] },
    { name: 'Largest size, every hour pays 500', size: 100000, make: (r, n) => ({ bakery: totalsOf(Array(n).fill(500)), florist: totalsOf(Array(n).fill(500)) }), want: ({ bakery }) => range(0, 2 * bakery.length - 1).map((k) => 500 * k), breaks: 'Trying every share for every k. All shares are equally good here, so no early stop helps either.', catches: ['every-share'] },
    { name: 'Largest size, every hour costs 500', size: 100000, make: (r, n) => ({ bakery: totalsOf(Array(n).fill(-500)), florist: totalsOf(Array(n).fill(-500)) }), want: ({ bakery }) => range(0, 2 * bakery.length - 1).map((k) => (k ? -500 * k : 0)), breaks: 'Starting the search for the largest total with a number that seems small enough, such as -1,000,000. Here the totals go down to -100,000,000.', catches: ['every-share', 'Keeps the total when an hour costs something'] },
    { name: 'Largest size, the shops take turns', size: 100000, make: (r, n) => { const pay = (t) => 500 - Math.floor((1000 * t) / (2 * n - 1)); return { bakery: totalsOf(range(0, n).map((i) => pay(2 * i))), florist: totalsOf(range(0, n).map((i) => pay(2 * i + 1))) } }, want: ({ bakery }) => { const n = bakery.length - 1; return totalsOf(range(0, 2 * n).map((t) => 500 - Math.floor((1000 * t) / (2 * n - 1)))) }, breaks: 'Filling one shop first. Here the two shops pay nearly the same all the way down, and the best share is always half and half.', catches: ['every-share', 'Works in one shop as long as it can'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Trying every share for every k. 100,000 hours in each shop give 10 billion sums.', catches: ['every-share', 'Compares the totals, not the next hours'] },
  ],
  random: (r, n) => {
    const shop = (k, low, high) => totalsOf(falling(r.ints(k, low, high)))
    return n === undefined ? { bakery: shop(r.int(0, 4), -4, 9), florist: shop(r.int(0, 4), -4, 9) } : { bakery: shop(n, -500, 500), florist: shop(n, -500, 500) }
  },
  worst: (n) => ({ bakery: totalsOf(falling(range(0, n).map((i) => ((i * 37) % 901) - 400))), florist: totalsOf(falling(range(0, n).map((i) => ((i * 53) % 801) - 300))) }),

  approaches: [
    {
      id: 'every-share',
      name: 'Try every share for every k',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'Each number of bakery hours meets each number of florist hours once, for the k that they make together. With 100,000 hours in both shops that is 10 billion sums.',
      idea: [
        'Take one k after the other. If x of the hours go to the bakery, k - x are left for the florist, and the two lists tell you at once what that makes.',
        'Try every x for which both shops have enough work, and keep the largest sum.',
      ],
      right: 'A share of k hours is fixed by the number of hours in the bakery. All possible numbers are tried, so the best one is among them. That the pay falls from hour to hour is not used at all.',
      use: 'For lists of some thousand entries, and whenever a later hour may pay more than an earlier one. Then there is no quicker way in general.',
      views: TOTALS,
      *steps({ bakery, florist }) {
        const n = bakery.length - 1, m = florist.length - 1, best = []
        yield { at: 'begin', say: 'For each k try all ways to share the hours between the two shops.', vars: {}, bakery: { cells: bakery }, florist: { cells: florist }, best: { cells: range(0, n + m + 1).map(() => '') } }
        for (let k = 0; k <= n + m; k++) {
          const xs = range(Math.max(0, k - m), Math.min(n, k) + 1), x = shareOf(bakery, florist, k), total = bakery[x] + florist[k - x]
          best.push(total)
          yield { at: ['share', 'better', 'keep'], say: `${hours(k)}: ${or(xs.map((y) => plus(bakery[y], florist[k - y])))}. ${xs.length > 1 ? `The most is ${total}, with ${x} in the bakery.` : `There is no other way, so ${total}.`}`, vars: { k, x, most: total }, bakery: { cells: bakery, tone: { pair: xs.filter((y) => y !== x), good: [x] } }, florist: { cells: florist, tone: { pair: xs.map((y) => k - y).filter((y) => y !== k - x), good: [k - x] } }, best: filled(best, n + m + 1) }
        }
        yield { at: 'end', say: `Every k from 0 to ${n + m} has its best total.`, vars: {}, bakery: { cells: bakery }, florist: { cells: florist }, best: { cells: best } }
        return best
      },
      code: {
        python: `
def best_totals(bakery, florist):
    n, m = len(bakery) - 1, len(florist) - 1              #@ begin
    best = []                                             #@ begin
    for k in range(n + m + 1):
        most = float("-inf")
        for x in range(max(0, k - m), min(n, k) + 1):
            total = bakery[x] + florist[k - x]            #@ share
            if total > most:                              #@ share
                most = total                              #@ better
        best.append(most)                                 #@ keep
    return best                                           #@ end
`,
        js: `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1;    //@ begin
  const best = [];                                        //@ begin
  for (let k = 0; k <= n + m; k++) {
    let most = -Infinity;
    for (let x = Math.max(0, k - m); x <= Math.min(n, k); x++) {
      const total = bakery[x] + florist[k - x];           //@ share
      if (total > most) most = total;                     //@ share better
    }
    best.push(most);                                      //@ keep
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] bestTotals(int[] bakery, int[] florist) {
    int n = bakery.length - 1, m = florist.length - 1;    //@ begin
    int[] best = new int[n + m + 1];                      //@ begin
    for (int k = 0; k <= n + m; k++) {
      int most = Integer.MIN_VALUE;
      for (int x = Math.max(0, k - m); x <= Math.min(n, k); x++) {
        int total = bakery[x] + florist[k - x];           //@ share
        if (total > most) most = total;                   //@ share better
      }
      best[k] = most;                                     //@ keep
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> bestTotals(const vector<int>& bakery, const vector<int>& florist) {
  int n = bakery.size() - 1, m = florist.size() - 1;      //@ begin
  vector<int> best;                                       //@ begin
  for (int k = 0; k <= n + m; k++) {
    int most = INT_MIN;
    for (int x = max(0, k - m); x <= min(n, k); x++) {
      int total = bakery[x] + florist[k - x];             //@ share
      if (total > most) most = total;                     //@ share better
    }
    best.push_back(most);                                 //@ keep
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'search-the-share',
      name: 'Search where an exchange stops to help',
      time: 'O((n + m) · log n)', space: 'O(n + m)',
      cost: 'For each k the possible numbers of bakery hours are halved until one is left. That takes at most 17 looks for 100,000 hours, so about 3.4 million for all k together.',
      idea: [
        'Fix k and think of a share with x hours in the bakery. Exchange one hour: give up the last one at the florist and work one more in the bakery instead. Does that bring more?',
        'The larger x is, the less the next bakery hour brings, and the more the last florist hour was worth. So up to some x the exchange helps, and from there on it never does again.',
        'Such a border between yes and no is found by halving.',
      ],
      right: 'From x to x + 1 the total grows by the pay of the next bakery hour minus the pay of the last florist hour. With growing x the first of the two never rises and the second never falls. So these changes go down all the time: the total climbs, stays level perhaps, and then falls. Its highest point is the first x where the exchange brings nothing.',
      use: 'When only a few values of k are asked for. Each one costs a single search, and nothing has to be worked out before.',
      views: PAYS,
      *steps({ bakery, florist }) {
        const n = bakery.length - 1, m = florist.length - 1, a = paysOf(bakery), b = paysOf(florist), best = []
        yield { at: 'begin', say: 'Write down what each single hour brings. In both rows the numbers fall, or stay the same.', vars: {}, bakery: { cells: a }, florist: { cells: b }, best: { cells: range(0, n + m + 1).map(() => '') } }
        for (let k = 0; k <= n + m; k++) {
          const from = Math.max(0, k - m), to = Math.min(n, k)
          let x = from
          while (x < to && a[x] > b[k - x - 1]) x++
          const total = bakery[x] + florist[k - x], held = x < to
          best.push(total)
          const share = !k ? '0 hours make 0.' : `${hours(k)}: ${x} in the bakery, ${k - x} at the florist, ${plus(bakery[x], florist[k - x])} = ${total}.`
          yield { at: ['bounds', ...(from < to ? ['look'] : []), 'keep'], say: `${share}${held ? ` One more bakery hour would bring ${a[x]} in place of ${b[k - x - 1]}, so stop there.` : !k ? '' : from === to && from ? ' Nothing else is possible.' : x === k ? ' Every exchange helped.' : ' The bakery has no further hour.'}`, vars: { k, low: x }, bakery: { cells: a, tone: { good: range(0, x), now: held ? [x] : [] } }, florist: { cells: b, tone: { good: range(0, k - x - (held ? 1 : 0)), pair: held ? [k - x - 1] : [] } }, best: filled(best, n + m + 1) }
        }
        yield { at: 'end', say: 'Every k has its share. The hours worked are always the first ones of each row.', vars: {}, bakery: { cells: a }, florist: { cells: b }, best: { cells: best } }
        return best
      },
      code: {
        python: `
def best_totals(bakery, florist):
    n, m = len(bakery) - 1, len(florist) - 1              #@ begin
    best = []                                             #@ begin
    for k in range(n + m + 1):
        low, high = max(0, k - m), min(n, k)              #@ bounds
        while low < high:
            x = (low + high) // 2                         #@ look
            one_more = bakery[x + 1] - bakery[x]          #@ look
            last = florist[k - x] - florist[k - x - 1]    #@ look
            if one_more > last:                           #@ look
                low = x + 1
            else:
                high = x
        best.append(bakery[low] + florist[k - low])       #@ keep
    return best                                           #@ end
`,
        js: `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1;    //@ begin
  const best = [];                                        //@ begin
  for (let k = 0; k <= n + m; k++) {
    let low = Math.max(0, k - m), high = Math.min(n, k);  //@ bounds
    while (low < high) {
      const x = (low + high) >> 1;                        //@ look
      const oneMore = bakery[x + 1] - bakery[x];          //@ look
      const last = florist[k - x] - florist[k - x - 1];   //@ look
      if (oneMore > last) low = x + 1;                    //@ look
      else high = x;
    }
    best.push(bakery[low] + florist[k - low]);            //@ keep
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] bestTotals(int[] bakery, int[] florist) {
    int n = bakery.length - 1, m = florist.length - 1;    //@ begin
    int[] best = new int[n + m + 1];                      //@ begin
    for (int k = 0; k <= n + m; k++) {
      int low = Math.max(0, k - m), high = Math.min(n, k);  //@ bounds
      while (low < high) {
        int x = (low + high) / 2;                         //@ look
        int oneMore = bakery[x + 1] - bakery[x];          //@ look
        int last = florist[k - x] - florist[k - x - 1];   //@ look
        if (oneMore > last) low = x + 1;                  //@ look
        else high = x;
      }
      best[k] = bakery[low] + florist[k - low];           //@ keep
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> bestTotals(const vector<int>& bakery, const vector<int>& florist) {
  int n = bakery.size() - 1, m = florist.size() - 1;      //@ begin
  vector<int> best;                                       //@ begin
  for (int k = 0; k <= n + m; k++) {
    int low = max(0, k - m), high = min(n, k);            //@ bounds
    while (low < high) {
      int x = (low + high) / 2;                           //@ look
      int oneMore = bakery[x + 1] - bakery[x];            //@ look
      int last = florist[k - x] - florist[k - x - 1];     //@ look
      if (oneMore > last) low = x + 1;                    //@ look
      else high = x;
    }
    best.push_back(bakery[low] + florist[k - low]);       //@ keep
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'better-next-hour',
      name: 'Always take the better next hour',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each round adds one hour and one number to the answer, so there are n + m rounds with one comparison each. Apart from the answer only two pointers are kept.',
      idea: [
        'Look at the single hours and not at the totals. In both shops their pay falls from hour to hour, so you have two lists that are sorted already.',
        'Let `i` be the hours worked in the bakery so far and `j` those at the florist. Only two hours can come next, one in each shop. Take the one that brings more.',
        'The answer for the next k is then `bakery[i] + florist[j]`. This is the walk that merges two sorted lists.',
      ],
      right: 'In k hours nobody can earn more than the k best-paid single hours of both shops bring together. The walk takes exactly these, because it always picks the best hour that is left. And they can really be worked: within a shop an earlier hour pays at least as much as a later one, so the best ones are the first ones, without a gap. What is the best share for k stays part of the best share for k + 1.',
      use: 'Whenever two tables whose steps never rise are put together: money on two projects, water from two taps, hours in two shops.',
      views: PAYS,
      *steps({ bakery, florist }) {
        const n = bakery.length - 1, m = florist.length - 1, a = paysOf(bakery), b = paysOf(florist), best = [0]
        let i = 0, j = 0
        const draw = (x, y, tone) => ({ bakery: { cells: a, at: { i: x }, tone: { kept: range(0, i).filter((h) => !tone.good?.[0]?.includes(h)), good: tone.good?.[0] ?? [], now: tone.now?.[0] ?? [] } }, florist: { cells: b, at: { j: y }, tone: { kept: range(0, j).filter((h) => !tone.good?.[1]?.includes(h)), good: tone.good?.[1] ?? [], now: tone.now?.[1] ?? [] } } })
        yield { at: 'begin', say: 'Write down what each single hour brings. Both rows are sorted from large to small already.', vars: { i, j }, ...draw(0, 0, {}), best: filled(best, n + m + 1) }
        while (i < n || j < m) {
          const x = i < n ? a[i] : undefined, y = j < m ? b[j] : undefined, here = y === undefined || (x !== undefined && x >= y), [p, q] = [i, j]
          if (here) i++; else j++
          best.push(bakery[i] + florist[j])
          const why = x === undefined ? `The bakery has no more work, so the next hour is one at the florist for ${y}.` : y === undefined ? `The florist has no more work, so the next hour is one in the bakery for ${x}.` : x === y ? `The next hour brings ${x} in both shops. Take the bakery.` : `The next hour brings ${x} in the bakery and ${y} at the florist. Take the ${here ? 'bakery' : 'florist'}.`
          yield { at: ['next', here ? 'bakery' : 'florist', 'keep'], say: `${why} ${hours(i + j)}: ${plus(bakery[i], florist[j])} = ${best.at(-1)}.`, vars: { i, j }, ...draw(i, j, { good: here ? [[p], []] : [[], [q]], now: here ? [[], y === undefined ? [] : [q]] : [x === undefined ? [] : [p], []] }), best: filled(best, n + m + 1) }
        }
        yield { at: 'end', say: `All ${n + m} hours are taken, the best ones first. Return the totals on the way.`, vars: { i, j }, ...draw(i, j, {}), best: { cells: best } }
        return best
      },
      code: {
        python: `
def best_totals(bakery, florist):
    n, m = len(bakery) - 1, len(florist) - 1              #@ begin
    i, j, best = 0, 0, [0]                                #@ begin
    while i < n or j < m:
        a = bakery[i + 1] - bakery[i] if i < n else float("-inf")  #@ next
        b = florist[j + 1] - florist[j] if j < m else float("-inf")  #@ next
        if a >= b:                                        #@ next
            i += 1                                        #@ bakery
        else:
            j += 1                                        #@ florist
        best.append(bakery[i] + florist[j])               #@ keep
    return best                                           #@ end
`,
        js: `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1;    //@ begin
  const best = [0];                                       //@ begin
  let i = 0, j = 0;                                       //@ begin
  while (i < n || j < m) {
    const a = i < n ? bakery[i + 1] - bakery[i] : -Infinity;  //@ next
    const b = j < m ? florist[j + 1] - florist[j] : -Infinity;  //@ next
    if (a >= b) i++;                                      //@ next bakery
    else j++;                                             //@ florist
    best.push(bakery[i] + florist[j]);                    //@ keep
  }
  return best;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] bestTotals(int[] bakery, int[] florist) {
    int n = bakery.length - 1, m = florist.length - 1;    //@ begin
    int[] best = new int[n + m + 1];                      //@ begin
    int i = 0, j = 0, none = Integer.MIN_VALUE;           //@ begin
    while (i < n || j < m) {
      int a = i < n ? bakery[i + 1] - bakery[i] : none;   //@ next
      int b = j < m ? florist[j + 1] - florist[j] : none; //@ next
      if (a >= b) i++;                                    //@ next bakery
      else j++;                                           //@ florist
      best[i + j] = bakery[i] + florist[j];               //@ keep
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<int> bestTotals(const vector<int>& bakery, const vector<int>& florist) {
  int n = bakery.size() - 1, m = florist.size() - 1;      //@ begin
  vector<int> best = {0};                                 //@ begin
  int i = 0, j = 0;                                       //@ begin
  while (i < n || j < m) {
    int a = i < n ? bakery[i + 1] - bakery[i] : INT_MIN;  //@ next
    int b = j < m ? florist[j + 1] - florist[j] : INT_MIN;  //@ next
    if (a >= b) i++;                                      //@ next bakery
    else j++;                                             //@ florist
    best.push_back(bakery[i] + florist[j]);               //@ keep
  }
  return best;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Compares the totals, not the next hours', js: walk({ take: 'j === m || (i < n && bakery[i + 1] >= florist[j + 1])' }) },
    {
      name: 'Works in one shop as long as it can',
      js: `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1, best = [];
  for (let k = 0; k <= n + m; k++) {
    const inBakery = Math.min(n, k), atFlorist = Math.min(m, k);
    best.push(Math.max(bakery[inBakery] + florist[k - inBakery], bakery[k - atFlorist] + florist[atFlorist]));
  }
  return best;
}
`,
    },
    { name: 'Ends when one shop has no hours left', js: walk({ more: 'i < n && j < m' }) },
    { name: 'Keeps the total when an hour costs something', js: walk({ total: 'Math.max(best[best.length - 1], bakery[i] + florist[j])' }) },
    {
      name: 'Takes an hour for 0 in a shop without work',
      js: `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1, best = [0];
  let i = 0, j = 0;
  while (best.length <= n + m) {
    const a = i < n ? bakery[i + 1] - bakery[i] : 0;
    const b = j < m ? florist[j + 1] - florist[j] : 0;
    best.push(best[best.length - 1] + Math.max(a, b));
    if (a >= b) i++;
    else j++;
  }
  return best;
}
`,
    },
    {
      name: 'Begins with 0 as the best total',
      js: `
function bestTotals(bakery, florist) {
  const n = bakery.length - 1, m = florist.length - 1, best = Array(n + m + 1).fill(0);
  for (let x = 0; x <= n; x++) {
    for (let y = 0; y <= m; y++) best[x + y] = Math.max(best[x + y], bakery[x] + florist[y]);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing totals in place of steps', text: 'The lists hold what all hours so far have brought. For the next hour only the difference to the entry before counts. A shop that began well can have a high total and still offer a poor next hour.', wrong: 'Compares the totals, not the next hours', shows: { bakery: [0, 7, 8], florist: [0, 5] } },
    { title: 'All hours in the better shop', text: 'The shop with the higher total for k hours looks like the best choice. But its late hours are its weakest ones, and the first hours of the other shop may bring much more.', wrong: 'Works in one shop as long as it can', shows: { bakery: [0, 5, 6], florist: [0, 4, 7] } },
    { title: 'The rest is forgotten', text: 'When one shop has no more hours, the other one usually still has some. They all belong into the answer, which has an entry for every k up to the sum of all hours.', wrong: 'Ends when one shop has no hours left', shows: { bakery: [0, 2], florist: [0, 1, 2] } },
    { title: 'An empty shop seems to offer 0', text: 'If a missing hour counts as 0, it beats an hour that costs something, and the walk takes an hour that does not exist. Let it count as less than every real hour.', wrong: 'Takes an hour for 0 in a shop without work', shows: { bakery: [0, 3, 1], florist: [0] } },
    { title: 'The largest total starts at 0', text: 'Totals can be negative here, and then no share ever beats a start of 0. Begin with minus infinity, or with the first share itself.', wrong: 'Begins with 0 as the best total', shows: { bakery: [0, -3], florist: [0] } },
  ],
  questions: [
    { q: 'What if a later hour can pay more than an earlier one?', a: 'Then the walk goes wrong. With totals 0, 1, 10 in one shop and 0, 2, 3 in the other, the best for 2 hours is 10. The walk takes the 2 first and ends at 3. In that case all shares have to be tried, which is O(n · m).' },
    { q: 'How do I find out how the hours are shared?', a: 'After k rounds `i` and `j` are the answer: i hours in the bakery and j at the florist. Write the pair down next to the total if you need it for every k.' },
    { q: 'Does it work with more than two shops?', a: 'Yes. The list you get falls in its steps as well, so you can put the next shop together with it. With many shops, keep the next hour of each one in a heap and take the largest again and again.' },
    { q: 'What changes if I may also work less than k hours?', a: 'Stop as soon as the better of the two next hours costs something. From there on the best total stays the same, so each entry is the largest of all entries up to it.' },
    { q: 'Why do the two lists of steps not have to be sorted first?', a: 'The task says that the next hour never brings more than the one before. So the differences between neighbouring totals already go from large to small, and the merge can begin at once.' },
  ],
  related: ['merge-two-sorted-lists-in-place', 'best-way-along-two-sorted-lists', 'merge-two-texts-letter-by-letter'],
}
