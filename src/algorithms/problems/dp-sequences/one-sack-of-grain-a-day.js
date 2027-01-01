const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const DOES = ['B', '-', 'S']

// A heap for the drawing that remembers the day of each slip. The smallest price is on top, among equal ones the earliest day.
function slipHeap() {
  const a = [], less = (x, y) => x.price < y.price || (x.price === y.price && x.day < y.day)
  return {
    a,
    push(slip) { a.push(slip); for (let i = a.length - 1; i > 0;) { const up = (i - 1) >> 1; if (!less(a[i], a[up])) break; [a[i], a[up]] = [a[up], a[i]]; i = up } },
    pop() {
      const top = a[0], last = a.pop()
      if (a.length) { a[0] = last; for (let i = 0; ;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < a.length && less(a[c], a[m])) m = c; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m } }
      return top
    },
  }
}

export default {
  rank: 19017,
  title: 'One sack of grain a day',
  also: ['buy low sell high', 'one trade a day with any number of shares', 'no stock left at the end', 'take back a greedy choice'],
  level: 'hard',
  sections: ['greedy', 'heaps'],
  parts: { 'dp-sequences': 'buy-and-sell-stock' },
  tags: ['dynamic programming', 'greedy', 'heap'],
  topics: ['heaps'],
  about: 'A miller knows the prices of the coming days. His cart carries one sack a day, to the market or back. How much can he earn?',

  task: [
    'A miller’s barn is empty. He knows what a sack of grain will cost on each of the coming market days, `prices` in the order of the days. On each day this price is the same for buying and for selling.',
    'His cart makes one trip a day, with one sack. So he can bring home a sack he has bought, or take one out of the barn and sell it, or leave the cart at home.',
    'The barn holds any number of sacks, and he can always pay. After the last day it has to be empty again. Return the most he can earn: what the sales bring minus what he paid. If no trade is worth it, that is 0.',
  ],
  call: {
    name: 'largestGain',
    takes: { prices: { type: 'int[]', label: 'Price of a sack on each day', min: 1, max: 1000000000, least: 2, upTo: 200000, most: 7 } },
    gives: 'long',
  },
  examples: [
    { in: { prices: [9, 1, 2, 8, 3, 5, 7] }, out: 14, why: 'Buy for 1, 2 and 3, sell for 8, 5 and 7. That is 20 minus 6. With never more than one sack in the barn only 11 is possible.' },
    { in: { prices: [10, 20, 60] }, out: 50, why: 'Buy for 10 and sell for 60. Buying for 20 as well is no help, because the cart takes only one sack to the market on the last day.' },
    { in: { prices: [70, 40, 20] }, out: 0, why: 'The price only falls. Whatever he buys has to be sold for less, so the cart stays at home.' },
  ],
  limits: [
    { is: '2 to 200,000 days', so: 'There can be up to 100,000 sacks in the barn. A table of days and sacks has 20 billion entries.' },
    { is: 'Prices from 1 to 1,000,000,000', so: 'The gain can come close to 100,000 times a billion. That needs 64 bits.' },
  ],
  hints: [
    'What do you have to know in the evening to go on? Only how many sacks are in the barn. That gives a table, a right one, but too large.',
    'Go through the days and sell as soon as an earlier, cheaper day is free for buying. Later a better price comes. How could you take the sale back without doing everything again?',
    'Compare three cases for one day: buy, nothing, sell. From each to the next the gain grows by exactly the price of that day. So every day is worth two equal slips, and you choose how many of them you keep.',
  ],
  asks: {
    views: { days: { type: 'grid', label: 'B is buy, S is sell' } },
    *steps({ prices }) {
      const n = prices.length, draw = (say, does, tone = {}) => ({ say, days: { rows: [prices, range(0, n).map((i) => does[i] ?? '')], top: range(1, n + 1), left: ['price', 'do'], tone } })
      yield draw('Seven days with their prices. Each day the cart brings one sack, takes one away, or stays at home.', {})
      yield draw('Buy for 1 on day 2 and sell for 8 on day 4. That brings 7.', { 1: 'B', 3: 'S' }, { pair: [[1, 1], [1, 3]] })
      yield draw('Two sacks in the barn are fine. But on day 4 only one can be sold, so the second has to wait.', { 1: 'B', 2: 'B', 3: 'S' }, { pair: [[1, 1], [1, 2], [1, 3]] })
      yield draw('Selling for 9 on day 1 is not possible, because the barn is still empty.', { 0: 'S' }, { bad: [[1, 0]] })
      yield draw('Buy for 1, 2 and 3, sell for 8, 5 and 7. In the end the barn is empty. 20 - 6 = 14.', { 1: 'B', 2: 'B', 3: 'S', 4: 'B', 5: 'S', 6: 'S' }, { good: [[1, 3], [1, 5], [1, 6]], pair: [[1, 1], [1, 2], [1, 4]] })
    },
  },
  hidden: [
    { name: 'Two days, price falls', in: { prices: [9, 4] }, breaks: 'Taking the dearest day for selling and the cheapest for buying, whatever their order. You cannot sell before you buy.', catches: ['Ignores the order of the days'] },
    { name: 'Two days, price rises', in: { prices: [4, 9] }, breaks: 'A loop that ends one day early. The only trade is on the last day.' },
    { name: 'Always the same price', in: { prices: [5, 5, 5, 5, 5] }, breaks: 'Code that leaves a sack over on an odd number of days. No trade brings anything here.' },
    { name: 'A better day to sell', in: { prices: [2, 3, 7] }, breaks: 'Sticking to the first sale. Selling for 3 brings 1, and then no cheap sack is left for the 7.', catches: ['Never takes a sale back'] },
    { name: 'Two cheap days, two dear days', in: { prices: [1, 2, 8, 9] }, breaks: 'Never having more than one sack. Buy on both cheap days and sell on both dear ones, 14 and not 8.', catches: ['Never has more than one sack'] },
    { name: 'One very dear day', in: { prices: [3, 1, 2, 50] }, breaks: 'Selling everything on the best day. Only one sack can be sold for 50, the one that cost 1.', catches: ['Sells all sacks in one day'] },
    { name: 'Dear days first', in: { prices: [9, 8, 7, 1, 2, 3] }, breaks: 'Pairing cheap and dear days without a look at the dates. After the three dear days only 2 can still be gained.', catches: ['Ignores the order of the days'] },
    { name: 'A gain beyond 32 bits', in: { prices: [1, 1, 1, 1000000000, 1000000000, 1000000000] }, breaks: 'Adding up in 32 bits. Three sacks bring 2,999,999,997, and an `int` ends at 2,147,483,647.', catches: ['Adds up in 32 bits'] },
    { name: 'Three thousand days', make: (r) => ({ prices: r.ints(3000, 1, 1000) }), breaks: 'Small mistakes with equal prices. Each price comes about three times here.', catches: ['Never has more than one sack', 'Never takes a sale back'] },
    { name: 'Largest size, by chance', make: 'random', size: 200000, breaks: 'Searching the whole list for the cheapest day, again and again. That needs a heap.', catches: ['days-and-sacks'] },
    { name: 'Largest size, dearer every day', make: () => ({ prices: range(1, 200001) }), want: () => 10000000000, breaks: 'A table for each number of sacks. In the best plan 100,000 are in the barn at once, and the gain is 100,000 times 100,000.', catches: ['days-and-sacks'] },
    { name: 'Largest gain of all', make: () => ({ prices: range(0, 200000).map((i) => (i < 100000 ? 1 : 1000000000)) }), want: () => 99999999900000, breaks: 'Any sum in 32 bits. Here 100,000 sacks bring 999,999,999 each.', catches: ['days-and-sacks', 'Adds up in 32 bits'] },
  ],
  random: (r, n = null) => ({ prices: n ? r.ints(n, 1, 1000000000) : r.ints(r.int(2, 7), 1, r.pick([4, 9, 30])) }),
  worst: (n) => ({ prices: range(0, n).map((i) => 1 + ((i * 7919) % n)) }),

  approaches: [
    {
      id: 'days-and-sacks',
      name: 'A table of days and sacks',
      time: 'O(n²)', space: 'O(n)',
      cost: 'More than n / 2 sacks can never be sold again in time. So each day has up to n / 2 entries, and for 200,000 days that makes 20 billion.',
      idea: [
        'In the evening only one thing matters for the days to come: how many sacks are in the barn. So keep for each number of sacks the best balance you can have with it. It is below zero as long as more was paid than taken in.',
        'The next day changes this number by at most one. A balance with 2 sacks comes from 2 by doing nothing, from 1 by buying, or from 3 by selling. Take the best of the three. After the last day the entry for the empty barn is the answer.',
      ],
      right: 'Two plans with the same number of sacks in the evening have the same future, whatever happened before. So only the better balance is worth keeping. The three cases for a day are all there are, and the table tries each of them for each number of sacks.',
      use: 'For a few thousand days, and when the rules get more difficult: a toll for each trip, a small barn, two trips a day.',
      views: { table: { type: 'grid', label: 'best balance, by sacks in the barn' } },
      *steps({ prices }) {
        const n = prices.length, most = n >> 1, days = [[0, ...Array(most).fill(-Infinity)]], from = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: range(0, most + 1).map((h) => range(0, n + 1).map((d) => (days[d] && days[d][h] > -Infinity ? days[d][h] : ''))), top: ['', ...prices], left: range(0, most + 1), tone, arrows } })
        yield draw('begin', 'Before the first day the barn is empty, and the balance is 0. The columns are the days with their prices.', {}, { now: [[0, 0]] })
        for (let d = 1; d <= n; d++) {
          const old = days[d - 1], price = prices[d - 1], column = [], how = []
          for (let h = 0; h <= most; h++) {
            let best = old[h], by = h
            if (h > 0 && old[h - 1] - price > best) { best = old[h - 1] - price; by = h - 1 }
            if (h < most && old[h + 1] + price > best) { best = old[h + 1] + price; by = h + 1 }
            column.push(best); how.push(by)
          }
          days.push(column); from.push(how)
          const sold = range(0, most + 1).filter((h) => how[h] > h), bought = range(0, most + 1).filter((h) => how[h] < h && column[h] > -Infinity)
          const arrows = range(0, most + 1).filter((h) => column[h] > -Infinity).map((h) => [[how[h], d - 1], [h, d]])
          const line = sold.length ? `To have ${spoken(sold.map((h) => (h === 0 ? 'none' : h)))} in the barn tonight, selling is best: ${old[sold[0] + 1]} + ${price} = ${column[sold[0]]}.`
            : bought.length ? `To have ${spoken(bought)} in the barn tonight, buying is best: ${old[bought[0] - 1]} - ${price} = ${column[bought[0]]}.` : 'Nothing gets better today.'
          yield draw(['rest', ...(bought.length ? ['buy'] : []), ...(sold.length ? ['sell'] : [])], `Day ${d}, price ${price}. ${line}`, { price }, { now: range(0, most + 1).filter((h) => column[h] > -Infinity).map((h) => [h, d]) }, arrows)
        }
        const way = [[0, n]]
        for (let d = n, h = 0; d > 0; d--) { h = from[d - 1][h]; way.unshift([h, d - 1]) }
        yield draw('end', `The barn has to be empty, so the first row counts: ${days[n][0]}. The way there shows when to buy and sell.`, {}, { good: way }, way.slice(1).map((c, i) => [way[i], c]))
        return days[n][0]
      },
      code: {
        python: `
def largest_gain(prices):
    most = len(prices) // 2
    none = -10**18
    best = [0] + [none] * (most + 1)                   #@ begin
    for price in prices:
        after = best[:]                                #@ rest
        for held in range(most + 1):
            if held > 0 and best[held - 1] - price > after[held]:
                after[held] = best[held - 1] - price   #@ buy
            if best[held + 1] + price > after[held]:
                after[held] = best[held + 1] + price   #@ sell
        best = after
    return best[0]                                     #@ end
`,
        js: `
function largestGain(prices) {
  const most = Math.floor(prices.length / 2);
  let best = new Array(most + 2).fill(-Infinity);      //@ begin
  best[0] = 0;                                         //@ begin
  for (const price of prices) {
    const after = best.slice();                        //@ rest
    for (let held = 0; held <= most; held++) {
      if (held > 0 && best[held - 1] - price > after[held]) {
        after[held] = best[held - 1] - price;          //@ buy
      }
      if (best[held + 1] + price > after[held]) {
        after[held] = best[held + 1] + price;          //@ sell
      }
    }
    best = after;
  }
  return best[0];                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long largestGain(int[] prices) {
    int most = prices.length / 2;
    long[] best = new long[most + 2];                  //@ begin
    Arrays.fill(best, -1_000_000_000_000_000_000L);
    best[0] = 0;                                       //@ begin
    for (int price : prices) {
      long[] after = best.clone();                     //@ rest
      for (int held = 0; held <= most; held++) {
        if (held > 0 && best[held - 1] - price > after[held]) {
          after[held] = best[held - 1] - price;        //@ buy
        }
        if (best[held + 1] + price > after[held]) {
          after[held] = best[held + 1] + price;        //@ sell
        }
      }
      best = after;
    }
    return best[0];                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long largestGain(vector<int> prices) {
  int most = prices.size() / 2;
  vector<long long> best(most + 2, -1000000000000000000LL);  //@ begin
  best[0] = 0;                                         //@ begin
  for (int price : prices) {
    vector<long long> after = best;                    //@ rest
    for (int held = 0; held <= most; held++) {
      if (held > 0 && best[held - 1] - price > after[held]) {
        after[held] = best[held - 1] - price;          //@ buy
      }
      if (best[held + 1] + price > after[held]) {
        after[held] = best[held + 1] + price;          //@ sell
      }
    }
    best = after;
  }
  return best[0];                                      //@ end
}
`,
      },
    },
    {
      id: 'two-slips-a-day',
      name: 'Two slips a day, the smallest one goes',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each day two prices go into a heap and one comes out. With 200,000 days a step in the heap passes at most 18 levels.',
      idea: [
        'Write the price of a day on two slips. Keep both, and it means: sell. Keep one: do nothing. Keep none: buy. From buying to nothing you save the price, from nothing to selling you get it. So each slip you keep is worth its price, no matter which of the two it is.',
        'Now the rules. As many purchases as sales means one slip per day on average, so in the end half of all slips stay. And never selling from an empty barn means the same for each day on the way: of the first k days at most k slips may be kept.',
        'So every day two slips come in and one has to go. Throw away the one with the smallest price. If it belongs to an earlier day, this day changes its mind: from selling to nothing, or from nothing to buying.',
      ],
      right: 'After day k at most k slips may be kept, and k + 1 are in hand, so one has to go. Suppose a best plan keeps the smallest one and throws another away later. Exchange the two: the plan gets no worse, and no earlier day has too many slips, because there were never more in hand than allowed. So the smallest can always go. A plan without any slip buys every day and pays all prices. So the gain is the sum of the kept slips minus the sum of all prices. Each day adds its price twice to the first sum and once to the second, and the smallest slip is lost. So it brings its price minus that slip.',
      use: 'For long lists. The trick with two slips helps whenever a choice has three steps that are equally far apart, such as buy, nothing, sell.',
      views: { days: { type: 'grid', label: 'slips kept: 2 is S, sell. 0 is B, buy' }, slips: { type: 'heap', label: 'slips in hand, smallest on top' } },
      *steps({ prices }) {
        const n = prices.length, kept = [], heap = slipHeap()
        let gain = 0
        const draw = (at, say, vars, dayTone = {}, slipTone = {}) => ({ at, say, vars, days: { rows: [prices, range(0, n).map((i) => kept[i] ?? ''), range(0, n).map((i) => (kept[i] === undefined ? '' : DOES[kept[i]]))], top: range(1, n + 1), left: ['price', 'slips', 'do'], tone: dayTone }, slips: { cells: heap.a.map((s) => s.price), tone: slipTone } })
        yield draw('begin', 'No slip in hand yet. Each day brings two with its price. Keep 2 and you sell, keep 1 and you do nothing, keep 0 and you buy.', { gain })
        for (let i = 0; i < n; i++) {
          const price = prices[i]
          heap.push({ price, day: i })
          heap.push({ price, day: i })
          kept[i] = 2
          const top = heap.a[0]
          yield draw('push', `Day ${i + 1}: two slips with ${price}. Now ${i + 2} are in hand, and ${i + 1} may stay. The smallest is ${top.price}${top.day === i ? '' : `, from day ${top.day + 1}`}.`, { price, gain }, { now: [0, 1, 2].map((r) => [r, i]), pair: top.day === i ? [] : [[1, top.day]] }, { bad: [0], now: heap.a.map((s, k) => (s.day === i && k > 0 ? k : -1)).filter((k) => k > 0) })
          const out = heap.pop()
          kept[out.day]--
          gain += price - out.price
          yield draw('drop', out.day === i
            ? `It goes. Day ${i + 1} keeps one slip, so nothing happens on it, and the gain stays ${gain}.`
            : `It goes: day ${out.day + 1} now ${kept[out.day] ? 'does nothing instead of selling' : 'buys'}, and day ${i + 1} sells. ${price} - ${out.price} = ${price - out.price} more, so ${gain}.`, { price, gain }, { now: [[1, i], [2, i]], pair: out.day === i ? [] : [[1, out.day], [2, out.day]] })
        }
        const of = (k) => range(0, n).filter((i) => kept[i] === k), sum = (k) => of(k).reduce((s, i) => s + prices[i], 0)
        yield draw('end', of(2).length ? `The plan sells for ${sum(2)} and buys for ${sum(0)}. The gain is ${gain}.` : `Every day keeps one slip, so there is no trade. The gain is ${gain}.`, { gain }, { good: of(2).map((i) => [2, i]), pair: of(0).map((i) => [2, i]) })
        return gain
      },
      code: {
        python: `
from heapq import heappop, heappush

def largest_gain(prices):
    slips, gain = [], 0                                #@ begin
    for price in prices:
        heappush(slips, price)                         #@ push
        heappush(slips, price)                         #@ push
        gain += price - heappop(slips)                 #@ drop
    return gain                                        #@ end
`,
        js: `
function largestGain(prices) {
  const slips = [];                                    //@ begin
  let gain = 0;                                        //@ begin

  function push(value) {
    let i = slips.length;
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (slips[up] <= value) break;
      slips[i] = slips[up];
      i = up;
    }
    slips[i] = value;
  }

  function pop() {
    const top = slips[0], value = slips.pop();
    const size = slips.length;
    let i = 0;
    while (2 * i + 1 < size) {
      let child = 2 * i + 1;
      if (child + 1 < size && slips[child + 1] < slips[child]) child++;
      if (slips[child] >= value) break;
      slips[i] = slips[child];
      i = child;
    }
    if (size > 0) slips[i] = value;
    return top;
  }

  for (const price of prices) {
    push(price);                                       //@ push
    push(price);                                       //@ push
    gain += price - pop();                             //@ drop
  }
  return gain;                                         //@ end
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static long largestGain(int[] prices) {
    PriorityQueue<Integer> slips = new PriorityQueue<>();  //@ begin
    long gain = 0;                                     //@ begin
    for (int price : prices) {
      slips.add(price);                                //@ push
      slips.add(price);                                //@ push
      gain += price - slips.poll();                    //@ drop
    }
    return gain;                                       //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

long long largestGain(vector<int> prices) {
  priority_queue<int, vector<int>, greater<int>> slips;  //@ begin
  long long gain = 0;                                  //@ begin
  for (int price : prices) {
    slips.push(price);                                 //@ push
    slips.push(price);                                 //@ push
    gain += price - slips.top();                       //@ drop
    slips.pop();                                       //@ drop
  }
  return gain;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never has more than one sack',
      js: `
function largestGain(prices) {
  let gain = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] > prices[i - 1]) gain += prices[i] - prices[i - 1];
  }
  return gain;
}
`,
    },
    {
      name: 'Never takes a sale back',
      js: `
function largestGain(prices) {
  const free = [];
  let gain = 0;
  for (const price of prices) {
    let low = 0;
    for (let i = 1; i < free.length; i++) if (free[i] < free[low]) low = i;
    if (free.length && free[low] < price) {
      gain += price - free[low];
      free[low] = free[free.length - 1];
      free.pop();
    } else {
      free.push(price);
    }
  }
  return gain;
}
`,
    },
    {
      name: 'Ignores the order of the days',
      js: `
function largestGain(prices) {
  const sorted = [...prices].sort((a, b) => a - b), n = sorted.length;
  let gain = 0;
  for (let i = 0; i < Math.floor(n / 2); i++) gain += sorted[n - 1 - i] - sorted[i];
  return gain;
}
`,
    },
    {
      name: 'Sells all sacks in one day',
      js: `
function largestGain(prices) {
  let highest = 0, gain = 0;
  for (let i = prices.length - 1; i >= 0; i--) {
    if (prices[i] > highest) highest = prices[i];
    gain += highest - prices[i];
  }
  return gain;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function largestGain(prices) {
  const slips = [];
  let gain = 0;
  const push = (v) => { let i = slips.push(v) - 1; while (i > 0 && slips[(i - 1) >> 1] > v) { slips[i] = slips[(i - 1) >> 1]; i = (i - 1) >> 1; } slips[i] = v; };
  const pop = () => {
    const top = slips[0], v = slips.pop(), n = slips.length;
    let i = 0;
    while (2 * i + 1 < n) {
      let c = 2 * i + 1;
      if (c + 1 < n && slips[c + 1] < slips[c]) c++;
      if (slips[c] >= v) break;
      slips[i] = slips[c];
      i = c;
    }
    if (n) slips[i] = v;
    return top;
  };
  for (const price of prices) {
    push(price);
    push(price);
    gain = (gain + price - pop()) | 0;
  }
  return gain;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up every rise', text: 'With never more than one sack the sum of all rises is the best you can do. Here the barn has room for many, and then two cheap days in a row can serve two dear days later on.', wrong: 'Never has more than one sack', shows: { prices: [1, 2, 8, 9] } },
    { title: 'Treating a sale as final', text: 'If a price leaves the heap when you sell and today’s price does not go in, a better day later can’t undo the sale. Today has to stay open: first for doing nothing instead, then for buying.', wrong: 'Never takes a sale back', shows: { prices: [10, 20, 60] } },
    { title: 'Selling everything on the best day', text: 'Only one sack can be sold a day. Whoever plans all purchases against the highest later price sells the same day several times.', wrong: 'Sells all sacks in one day', shows: { prices: [10, 20, 60] } },
    { title: 'Sorting the prices', text: 'The cheap half against the dear half gives a gain that is too large as soon as a dear day comes before the cheap ones. The order of the days is what makes this question difficult.', wrong: 'Ignores the order of the days', shows: { prices: [70, 40, 20] } },
  ],
  questions: [
    { q: 'Why do two slips go in, and not one?', a: 'A day can change its mind twice. It begins with selling, and when a better use turns up it goes to doing nothing, then to buying. Each of these steps costs its price once more. With a single slip a day that sold could never become a day that buys.' },
    { q: 'How do I find out what to do on each day?', a: 'Put the number of the day on the slips as well. In the end count how many slips of each day are still in the heap: two means sell, one means nothing, none means buy.' },
    { q: 'What if each trip costs a toll?', a: 'Then the steps are no longer equal. From buying to nothing you save the price and the toll, from nothing to selling you get the price without the toll. So one slip carries the price plus the toll and the other the price minus the toll, and the rest stays as it is.' },
    { q: 'What if the barn has room for three sacks only?', a: 'Then there is a second rule, a lower bound on the slips that are kept, and throwing away the smallest can break it. The table still works, and with only four rows it is quick.' },
    { q: 'Does an odd number of days matter?', a: 'No. There are always as many purchases as sales, so with an odd number at least one day is without a trade. The slips take care of it, since exactly one per day is thrown away.' },
  ],
  related: ['buy-and-sell-as-often-as-you-like', 'at-most-k-trades', 'buy-and-sell-with-a-pause', 'fewest-stops-for-fuel'],
}
