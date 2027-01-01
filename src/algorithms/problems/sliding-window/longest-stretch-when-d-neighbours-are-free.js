const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, x) => a + x, 0)
const daysOf = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
// What the voucher takes off when it begins on each day
const blocksOf = (prices, voucher) => range(0, prices.length - voucher + 1).map((i) => sum(prices.slice(i, i + voucher)))
// The dearest of the blocks a … b, as a place
const dearest = (blocks, a, b) => range(a, b + 1).reduce((top, i) => (blocks[i] > blocks[top] ? i : top), a)
// The trip and, in green, the days that cost nothing
const trip = (prices, first, end, free, tone = {}) => ({ cells: prices, span: end > first ? { trip: [first, end - 1] } : {}, tone: { good: free, gone: range(0, first), ...tone } })

export default {
  rank: 4025,
  title: 'Longest stretch when d neighbours are free',
  also: ['longest subarray with one free block', 'longest interval after clearing d neighbours', 'window with a maximum of block sums'],
  level: 'hard',
  sections: ['stacks-and-queues'],
  parts: { 'sliding-window': 'longest-window', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['sliding window', 'queue', 'prefix sums', 'sparse table'],
  topics: ['arrays', 'queues'],
  about: 'Each day has a price, and d days in a row of your choice cost nothing. Find the longest stretch of days your money pays for.',

  task: [
    'You want to travel with a rented camper van, some days in a row. The list `prices` says what the van costs on each day of the season, and you pay for every day of your trip.',
    'You also hold a voucher: `voucher` days in a row of your choice cost nothing. They may lie anywhere in the trip. The voucher works once, and a trip that is not longer than the voucher is free altogether. You can spend `money` at most. Return the number of days of the longest trip. The voucher never has more days than the season.',
  ],
  call: {
    name: 'longestTrip',
    takes: {
      prices: { type: 'int[]', label: 'Price of each day', min: 1, max: 1000000000, least: 1, upTo: 200000, most: 10 },
      voucher: { type: 'int', label: 'Free days in a row', min: 1, max: 200000, most: 10 },
      money: { type: 'long', label: 'Money', min: 0, max: 100000000000000, most: 999 },
    },
    gives: 'int',
    valid: ({ prices, voucher }) => (voucher > prices.length ? `Free days in a row: the season has only ${daysOf(prices.length)} here, so the voucher can have ${prices.length} at most.` : undefined),
  },
  examples: [
    { in: { prices: [8, 9, 7, 2, 1, 5, 3, 1, 2], voucher: 2, money: 6 }, out: 6, why: 'The last six days cost 14. The voucher takes off 5 + 3, and 6 are left to pay. With the 7 before them it would be 21 − 9 = 12.' },
    { in: { prices: [30, 20, 40], voucher: 3, money: 1 }, out: 3, why: 'The voucher covers the whole season.' },
    { in: { prices: [4, 4, 4, 4, 4], voucher: 1, money: 10 }, out: 3, why: 'Three days with one of them free cost 8. A fourth day would make it 12.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'There are 20 billion trips. Even with one step for each of them that takes too long.' },
    { is: 'Prices up to 1,000,000,000, money up to 100,000,000,000,000', so: 'The price of a trip does not fit into 32 bits.' },
    { is: 'The voucher has from 1 day up to all of them', so: 'Trying every place of the voucher for a trip is too slow as well.' },
  ],
  hints: [
    'Fix the trip for a moment. Where do you put the voucher?',
    'On its dearest block of `voucher` neighbours. If a trip is too dear, a longer one around it is too dear as well. So a window that moves its two ends will do, if it always knows its dearest block.',
    'The blocks that lie in the window come in on the right and go out on the left. Which of them can never be the dearest again once a dearer one has come in behind them?',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'price of each day', index: false } },
    *steps({ prices, money }) {
      const n = prices.length
      yield { say: `Nine days with their prices. You have ${money}, and two days in a row are free.`, prices: { cells: prices } }
      yield { say: 'The dearest two days make 17, but next to them only dear days are left: no third day can be paid.', prices: { ...trip(prices, 0, 3, [0, 1]), tone: { good: [0, 1], bad: [2] } } }
      yield { say: 'These five days cost 12. The voucher is best on 5 and 3, so 4 are left to pay.', prices: trip(prices, 3, 8, [5, 6], { gone: [] }) }
      yield { say: 'The next day adds 2. That makes 6, and the money is just enough.', prices: trip(prices, 3, n, [5, 6], { gone: [] }) }
      yield { say: 'One day more in front: now the voucher is better on 7 and 2, but 12 are left to pay.', prices: trip(prices, 2, n, [2, 3], { gone: [], bad: range(4, n) }) }
      yield { say: 'No trip is longer, so return 6.', prices: trip(prices, 3, n, [5, 6], { gone: [] }) }
    },
  },
  hidden: [
    { name: 'One day', in: { prices: [7], voucher: 1, money: 0 }, breaks: 'A loop that waits for a second day, or a money of 0 taken for nothing to do. The only day is free.' },
    { name: 'No money at all', in: { prices: [6, 2, 5, 1], voucher: 3, money: 0 }, breaks: 'Shrinking a trip of three days because its price is above 0. The voucher pays for all of it.', catches: ['Charges trips that are shorter than the voucher'] },
    { name: 'Dear days on their own', in: { prices: [9, 9, 9, 1, 2, 1, 2, 1], voucher: 2, money: 4 }, breaks: 'Fixing the voucher on the dearest block of the season first. The longest trip lies elsewhere.', catches: ['Puts the voucher on the dearest block of all'] },
    { name: 'The block has left', in: { prices: [50, 50, 3, 3, 3, 3, 3], voucher: 2, money: 6 }, breaks: 'Taking off the 100 of the first two days when the trip has moved on. They are not in it any more.', catches: ['Never lets go of an old block'] },
    { name: 'Long after the dear days', in: { prices: [3, 3, 2, 2, 2, 2, 2, 2], voucher: 2, money: 4 }, breaks: 'Taking 6 off for ever. The two dear days have left long ago, and every later block is worth 4.', catches: ['Never lets go of an old block'] },
    { name: 'Half of the block has left', in: { prices: [9, 9, 2, 2, 2, 2], voucher: 2, money: 2 }, breaks: 'Keeping a block whose first day is already outside. The voucher would pay for a day you do not take.', catches: ['Keeps a block one day too long', 'Never lets go of an old block'] },
    { name: 'The dear days in the middle', in: { prices: [1, 1, 9, 9, 1, 1], voucher: 2, money: 4 }, breaks: 'Putting the voucher on the last days of the trip. In the middle it saves 18.', catches: ['Puts the voucher at the end of the trip'] },
    { name: 'Equal blocks', in: { prices: [5, 1, 5, 1, 5, 1, 5], voucher: 2, money: 7 }, breaks: 'Blocks of the same sum. When the older one leaves, the newer one has to be there.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Walking on from every first day. Trips of about 100,000 days can be paid here.', catches: ['from-every-day', 'Adds up in 32 bits'] },
    { name: 'Largest size, the same price', size: 200000, make: (r, n) => ({ prices: Array(n).fill(1000000000), voucher: n >> 1, money: (n >> 1) * 1000000000 }), want: ({ prices: { length: n } }) => 2 * (n >> 1), breaks: 'Walking on from every first day. All days together cost 200,000,000,000,000, the voucher pays half of that, and no walk ends before the season does.', catches: ['from-every-day'] },
    { name: 'Largest size, prices that fall', size: 200000, make: (r, n) => ({ prices: Array.from({ length: n }, (_, i) => (n - i) * 5), voucher: Math.min(10, n), money: n * n }), breaks: 'Searching the dearest block anew each time. Every block is cheaper than the one before, so none of them can be forgotten.', catches: ['from-every-day', 'Never lets go of an old block', 'Puts the voucher at the end of the trip'] },
    { name: 'Largest size, dear at the front', size: 200000, make: (r, n) => ({ prices: Array.from({ length: n }, (_, i) => (i < n >> 2 ? r.int(900000000, 1000000000) : r.int(1, 1000))), voucher: Math.max(1, n >> 3), money: 500 * (n >> 1) }), breaks: 'Going where the voucher saves most. There the trip is not much longer than the voucher.', catches: ['from-every-day', 'Puts the voucher on the dearest block of all', 'Never lets go of an old block'] },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n > 10) return { prices: r.ints(n, 1, 1000000000), voucher: Math.max(1, n >> 4), money: Math.min(100000000000000, n * 230000000) }
    return { prices: r.ints(n, 1, r.pick([3, 9])), voucher: r.int(1, Math.min(n, r.pick([2, 3, 9]))), money: r.int(0, 15) }
  },
  worst: (n) => ({ prices: Array.from({ length: n }, (_, i) => 1000 + ((i * 7919) % 2003)), voucher: Math.max(1, n >> 4), money: n * 900 }),

  approaches: [
    {
      id: 'from-every-day',
      name: 'Try every first day',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each first day the walk goes as far as the money lasts. If that is half of the season, 200,000 days make 15 billion steps.',
      idea: [
        'Let the trip begin on each day once and walk on day by day. Keep the price of all days so far, the price of the last `voucher` days, and the largest value the second one has had: this is the dearest block in the trip.',
        'What you pay is the first number minus the third. As soon as it is more than your money, stop.',
      ],
      right: 'One day more makes the days to pay no cheaper: whatever the voucher covers in the longer trip, in the shorter one it saves at most the same, so the rest cannot be dearer there. So after the first trip that is too dear, no longer one from this day can be paid.',
      use: 'For short seasons, and to check a quicker way.',
      views: { prices: { type: 'row', label: 'price of each day, green: free', index: false } },
      *steps({ prices, voucher, money }) {
        const n = prices.length, blocks = blocksOf(prices, voucher)
        let best = 0
        yield { at: 'begin', say: `Each of the ${daysOf(n)} begins a trip once. ${voucher === 1 ? 'One day is' : `${voucher} days in a row are`} free.`, vars: { money, best }, prices: { cells: prices } }
        for (let first = 0; first < n; first++) {
          const free = (end) => { if (end - first <= voucher) return range(first, end); const i = dearest(blocks, first, end - voucher); return range(i, i + voucher) }
          const pay = (end) => sum(prices.slice(first, end)) - sum(free(end).map((i) => prices[i]))
          let end = first
          while (end < n && pay(end + 1) <= money) end++
          best = Math.max(best, end - first)
          yield { at: 'walk', say: `From ${first ? 'this day' : 'the first day'} on, ${daysOf(end - first)} can be paid: ${pay(end)} without the free ones. ${end < n ? `One more would make it ${pay(end + 1)}.` : 'Then the season is over.'}`, vars: { money, best }, prices: trip(prices, first, end, free(end), { bad: end < n ? [end] : [] }) }
        }
        yield { at: 'end', say: `All first days are tried. The longest trip has ${daysOf(best)}.`, vars: { best }, prices: { cells: prices } }
        return best
      },
      code: {
        python: `
def longest_trip(prices, voucher, money):
    n, best = len(prices), 0                         #@ begin
    for first in range(n):
        total = block = dearest = 0                  #@ walk
        for end in range(first, n):                  #@ walk
            total += prices[end]                     #@ walk
            block += prices[end]                     #@ walk
            if end - first >= voucher:               #@ walk
                block -= prices[end - voucher]       #@ walk
            dearest = max(dearest, block)            #@ walk
            if total - dearest > money:              #@ walk
                break
            best = max(best, end - first + 1)        #@ walk
    return best                                      #@ end
`,
        js: `
function longestTrip(prices, voucher, money) {
  const n = prices.length;                           //@ begin
  let best = 0;                                      //@ begin
  for (let first = 0; first < n; first++) {
    let total = 0, block = 0, dearest = 0;           //@ walk
    for (let end = first; end < n; end++) {          //@ walk
      total += prices[end];                          //@ walk
      block += prices[end];                          //@ walk
      if (end - first >= voucher) block -= prices[end - voucher];  //@ walk
      dearest = Math.max(dearest, block);            //@ walk
      if (total - dearest > money) break;            //@ walk
      best = Math.max(best, end - first + 1);        //@ walk
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestTrip(int[] prices, int voucher, long money) {
    int n = prices.length, best = 0;                 //@ begin
    for (int first = 0; first < n; first++) {
      long total = 0, block = 0, dearest = 0;        //@ walk
      for (int end = first; end < n; end++) {        //@ walk
        total += prices[end];                        //@ walk
        block += prices[end];                        //@ walk
        if (end - first >= voucher) block -= prices[end - voucher];  //@ walk
        dearest = Math.max(dearest, block);          //@ walk
        if (total - dearest > money) break;          //@ walk
        best = Math.max(best, end - first + 1);      //@ walk
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestTrip(const vector<int>& prices, int voucher, long long money) {
  int n = prices.size(), best = 0;                   //@ begin
  for (int first = 0; first < n; first++) {
    long long total = 0, block = 0, dearest = 0;     //@ walk
    for (int end = first; end < n; end++) {          //@ walk
      total += prices[end];                          //@ walk
      block += prices[end];                          //@ walk
      if (end - first >= voucher) block -= prices[end - voucher];  //@ walk
      dearest = max(dearest, block);                 //@ walk
      if (total - dearest > money) break;            //@ walk
      best = max(best, end - first + 1);             //@ walk
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'window-and-table',
      name: 'A window and a table of the dearest blocks',
      time: 'O(n · log n)', space: 'O(n · log n)',
      cost: 'The table has up to 18 rows for 200,000 days, and each entry is one comparison. After that the ends move 2n steps at most, each with two looks into the table.',
      idea: [
        'For each day write down what the voucher takes off if it begins there. Call this a block. Above this row build further ones: the dearest of 2 neighbouring blocks, of 4, of 8 and so on, each row from the one before.',
        'Now move a window. Each day comes in on the right. While the trip is too dear, its first day goes. The dearest of any run of blocks is the larger one of two entries that together cover the run.',
        'Running sums give the price of all days of the trip in one step.',
      ],
      right: [
        'If a trip can be paid, every shorter trip inside it can be paid too. So when the last day moves on, the earliest first day that works can only move on as well, and the window never has to go back.',
        'A run of m blocks is covered by its first p and its last p blocks, where p is the largest power of two up to m. They overlap, but for a maximum that does no harm.',
      ],
      use: 'When you have many questions about the dearest block of different stretches, in any order. For a window that only moves on it is more than needed.',
      views: { prices: { type: 'row', label: 'price of each day, green: free' }, table: { type: 'grid', label: 'dearest of 1, 2, 4, 8 blocks from here on' } },
      *steps({ prices, voucher, money }) {
        const n = prices.length, blocks = blocksOf(prices, voucher), table = [blocks], top = blocks.map((_, i) => i)
        const draw = (rows = table) => ({ rows: rows.map((r) => [...r]), top, left: rows.map((_, i) => 2 ** i) })
        yield { at: 'blocks', say: `For each beginning of the voucher: what it takes off. The first block is worth ${blocks[0]}.`, vars: { money }, prices: trip(prices, 0, 0, range(0, voucher)), table: { ...draw(), tone: { good: [[0, 0]] } } }
        for (let half = 1; 2 * half <= blocks.length; half *= 2) {
          const last = table.at(-1), next = range(0, blocks.length - 2 * half + 1).map((i) => Math.max(last[i], last[i + half]))
          table.push(next)
          yield { at: 'double', say: `The dearest of ${2 * half} blocks: each entry is the larger one of two in the row above, ${half} apart.`, vars: { money }, prices: { cells: prices }, table: { ...draw(), tone: { now: next.map((_, i) => [table.length - 1, i]), pair: [[table.length - 2, 0], [table.length - 2, half]] } } }
        }
        let first = 0, best = 0
        for (let end = 1; end <= n; end++) {
          const old = first
          const state = () => {
            if (end - first <= voucher) return { off: sum(prices.slice(first, end)), free: range(first, end), cells: [] }
            const i = dearest(blocks, first, end - voucher), m = end - voucher - first + 1, k = Math.floor(Math.log2(m))
            return { off: blocks[i], free: range(i, i + voucher), cells: [[k, first], [k, end - voucher - 2 ** k + 1]] }
          }
          const pay = () => sum(prices.slice(first, end)) - state().off
          const before = pay()
          while (end - first > voucher && pay() > money) first++
          const { off, free, cells } = state(), better = end - first > best
          best = Math.max(best, end - first)
          const head = `The ${prices[end - 1]} comes in. `
          const tail = end - first <= voucher ? `${end - first === 1 ? 'The one day is' : `${end - first === 2 ? 'Both' : `All ${end - first}`} days are`} free.` : `The voucher takes off ${off}, ${pay()} ${pay() === 1 ? 'is' : 'are'} left to pay.`
          yield { at: ['come', ...(first > old ? ['leave'] : []), 'best'], say: `${head}${first > old ? `${before} to pay is too much, so the first ${first - old === 1 ? 'day goes' : `${first - old} days go`}. ` : ''}${tail}${better ? '' : ` The longest trip still has ${daysOf(best)}.`}`, vars: { money, best }, prices: trip(prices, first, end, free, {}), table: { ...draw(), tone: { good: cells } } }
        }
        yield { at: 'end', say: `The season is over. The longest trip has ${daysOf(best)}.`, vars: { best }, prices: { cells: prices }, table: draw() }
        return best
      },
      code: {
        python: `
def longest_trip(prices, voucher, money):
    n, sums = len(prices), [0]                       #@ blocks
    for price in prices:                             #@ blocks
        sums.append(sums[-1] + price)                #@ blocks
    table = [[sums[i + voucher] - sums[i] for i in range(n - voucher + 1)]]  #@ blocks
    half = 1
    while 2 * half <= len(table[0]):
        last = table[-1]                             #@ double
        table.append(list(map(max, last, last[half:])))  #@ double
        half *= 2                                    #@ double

    def to_pay(first, end):
        if end - first <= voucher:                   #@ come
            return 0
        size = end - voucher - first + 1
        row = table[size.bit_length() - 1]
        other = end - voucher + 1 - (1 << (size.bit_length() - 1))
        return sums[end] - sums[first] - max(row[first], row[other])

    first = best = 0
    for end in range(1, n + 1):
        while to_pay(first, end) > money:            #@ come
            first += 1                               #@ leave
        best = max(best, end - first)                #@ best
    return best                                      #@ end
`,
        js: `
function longestTrip(prices, voucher, money) {
  const n = prices.length, sums = [0], blocks = [];  //@ blocks
  for (const price of prices) sums.push(sums[sums.length - 1] + price);  //@ blocks
  for (let i = 0; i + voucher <= n; i++) blocks.push(sums[i + voucher] - sums[i]);  //@ blocks
  const table = [blocks];                            //@ blocks
  for (let half = 1; 2 * half <= blocks.length; half *= 2) {
    const last = table[table.length - 1], next = []; //@ double
    for (let i = 0; i + half < last.length; i++) {   //@ double
      next.push(Math.max(last[i], last[i + half]));  //@ double
    }
    table.push(next);                                //@ double
  }
  const toPay = (first, end) => {
    if (end - first <= voucher) return 0;            //@ come
    const size = end - voucher - first + 1, k = 31 - Math.clz32(size);
    const off = Math.max(table[k][first], table[k][end - voucher + 1 - (1 << k)]);
    return sums[end] - sums[first] - off;
  };
  let first = 0, best = 0;
  for (let end = 1; end <= n; end++) {
    while (toPay(first, end) > money) first++;       //@ come leave
    best = Math.max(best, end - first);              //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestTrip(int[] prices, int voucher, long money) {
    int n = prices.length, count = n - voucher + 1;  //@ blocks
    long[] sums = new long[n + 1];                   //@ blocks
    for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + prices[i];  //@ blocks
    int rows = 32 - Integer.numberOfLeadingZeros(count);  //@ blocks
    long[][] table = new long[rows][];               //@ blocks
    table[0] = new long[count];                      //@ blocks
    for (int i = 0; i < count; i++) table[0][i] = sums[i + voucher] - sums[i];  //@ blocks
    for (int k = 1; k < rows; k++) {
      int half = 1 << (k - 1);                       //@ double
      table[k] = new long[count - 2 * half + 1];     //@ double
      for (int i = 0; i < table[k].length; i++) {    //@ double
        table[k][i] = Math.max(table[k - 1][i], table[k - 1][i + half]);  //@ double
      }
    }
    int first = 0, best = 0;
    for (int end = 1; end <= n; end++) {
      while (toPay(table, sums, first, end, voucher) > money) first++;  //@ come leave
      best = Math.max(best, end - first);            //@ best
    }
    return best;                                     //@ end
  }

  static long toPay(long[][] table, long[] sums, int first, int end, int voucher) {
    if (end - first <= voucher) return 0;            //@ come
    int k = 31 - Integer.numberOfLeadingZeros(end - voucher - first + 1);
    long off = Math.max(table[k][first], table[k][end - voucher + 1 - (1 << k)]);
    return sums[end] - sums[first] - off;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestTrip(const vector<int>& prices, int voucher, long long money) {
  int n = prices.size();                             //@ blocks
  vector<long long> sums(n + 1, 0), blocks;          //@ blocks
  for (int i = 0; i < n; i++) sums[i + 1] = sums[i] + prices[i];  //@ blocks
  for (int i = 0; i + voucher <= n; i++) blocks.push_back(sums[i + voucher] - sums[i]);  //@ blocks
  vector<vector<long long>> table = {blocks};        //@ blocks
  for (size_t half = 1; 2 * half <= blocks.size(); half *= 2) {
    const vector<long long>& last = table.back();    //@ double
    vector<long long> next(last.size() - half);      //@ double
    for (size_t i = 0; i < next.size(); i++) next[i] = max(last[i], last[i + half]);  //@ double
    table.push_back(next);                           //@ double
  }
  auto toPay = [&](int first, int end) -> long long {
    if (end - first <= voucher) return 0;            //@ come
    int k = 31 - __builtin_clz(end - voucher - first + 1);
    long long off = max(table[k][first], table[k][end - voucher + 1 - (1 << k)]);
    return sums[end] - sums[first] - off;
  };
  int first = 0, best = 0;
  for (int end = 1; end <= n; end++) {
    while (toPay(first, end) > money) first++;       //@ come leave
    best = max(best, end - first);                   //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'window-and-queue',
      name: 'A window with a queue of dear blocks',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each day comes in once and goes out once at most. The same holds for the blocks in the queue, so all loops together make a few steps per day.',
      idea: [
        'Move the two ends of the trip as before: a day comes in on the right, and while the trip is too dear, a day goes out on the left.',
        'Each new day also completes a block, its last `voucher` days. Keep the blocks in a queue, but first throw out every older block at the back that is not dearer than the new one. So the queue falls from front to back, and the dearest block of the trip stands at its front.',
        'When the first day of the trip goes and the front block began on that day, this block goes too.',
      ],
      right: [
        'A block that is thrown out lies further left than the new one and is not dearer. It leaves the trip earlier, and as long as it is inside, the new one is inside as well. So it is never missed.',
        'The others stand in the order of their places and fall in price. So the front is the dearest, and it is also the next one to leave. As the trip gets one day shorter at a time, at most one block leaves with each day.',
      ],
      use: 'For every window whose condition needs the largest or smallest of something, even if this something is a stretch itself, as here the block.',
      views: { prices: { type: 'row', label: 'price of each day, green: free' }, queue: { type: 'queue', label: 'blocks that can still be the dearest' } },
      *steps({ prices, voucher, money }) {
        const n = prices.length, blocks = blocksOf(prices, voucher), queue = []
        let first = 0, total = 0, best = 0
        const cells = () => queue.map((i) => blocks[i]), free = (end) => (end - first <= voucher ? range(first, end) : range(queue[0], queue[0] + voucher))
        yield { at: 'begin', say: 'The trip is still empty.', vars: { money, total, best }, prices: { cells: prices }, queue: { cells: [] } }
        for (let end = 1; end <= n; end++) {
          const start = end - voucher, out = []
          total += prices[end - 1]
          if (start >= 0) { while (queue.length && blocks[queue.at(-1)] <= blocks[start]) out.push(queue.pop()); queue.push(start) }
          const pay = () => (end - first <= voucher ? 0 : total - blocks[queue[0]]), dear = pay() > money
          if (!dear) best = Math.max(best, end - first)
          const block = start < 0 ? '' : ` The block ${voucher === 1 ? '' : `${prices.slice(start, end).join(' + ')} = `}${blocks[start]} joins the queue${out.length ? `, and ${out.reverse().map((i) => blocks[i]).join(' and ')} ${out.length === 1 ? 'goes' : 'go'}` : ''}.`
          yield { at: ['come', ...(start < 0 ? [] : ['block', ...(out.length ? ['weak'] : []), 'push']), ...(dear ? [] : ['best'])], say: `The ${prices[end - 1]} comes in.${block} ${end - first <= voucher ? 'So far the whole trip is free.' : `${total} − ${blocks[queue[0]]} = ${pay()} to pay${dear ? ': too much.' : '.'}`}`, vars: { money, total, best }, prices: trip(prices, first, end, free(end), { now: [end - 1].filter((i) => !free(end).includes(i)) }), queue: { cells: cells(), tone: { good: [0].filter(() => queue.length), now: queue.length > 1 ? [queue.length - 1] : [] } } }
          if (!dear) continue
          const old = first
          let gone = 0
          while (pay() > money) { total -= prices[first]; first++; if (queue[0] < first) { queue.shift(); gone++ } }
          best = Math.max(best, end - first)
          yield { at: ['leave', ...(gone ? ['old'] : []), 'best'], say: `The ${prices.slice(old, first).join(', then ')} ${first - old === 1 ? 'goes' : 'go'} out on the left${gone ? `, and with ${gone === 1 ? 'it the block that began there' : `them ${gone} blocks that began there`}` : ''}. Now ${end - first <= voucher ? 'the rest is free' : `${total} − ${blocks[queue[0]]} = ${pay()}, and that can be paid`}.`, vars: { money, total, best }, prices: trip(prices, first, end, free(end), { bad: range(old, first), gone: range(0, old) }), queue: { cells: cells(), tone: { good: [0] } } }
        }
        yield { at: 'end', say: `The season is over. The longest trip has ${daysOf(best)}.`, vars: { best }, prices: { cells: prices }, queue: { cells: [] } }
        return best
      },
      code: {
        python: `
from collections import deque

def longest_trip(prices, voucher, money):
    queue = deque()  # first day and price of a block    @ begin
    first = total = block = best = 0                 #@ begin
    for end, price in enumerate(prices):
        total += price                               #@ come
        block += price                               #@ come
        if end >= voucher:                           #@ come
            block -= prices[end - voucher]           #@ come
        if end >= voucher - 1:                       #@ come
            while queue and queue[-1][1] <= block:   #@ block
                queue.pop()                          #@ weak
            queue.append((end - voucher + 1, block)) #@ push
        while end - first >= voucher and total - queue[0][1] > money:
            total -= prices[first]                   #@ leave
            first += 1                               #@ leave
            if queue[0][0] < first:                  #@ leave
                queue.popleft()                      #@ old
        best = max(best, end - first + 1)            #@ best
    return best                                      #@ end
`,
        js: `
function longestTrip(prices, voucher, money) {
  const blocks = [], queue = [];  // queue: first days of blocks    @ begin
  let head = 0, first = 0, total = 0, block = 0, best = 0;  //@ begin
  for (let end = 0; end < prices.length; end++) {
    total += prices[end];                            //@ come
    block += prices[end];                            //@ come
    if (end >= voucher) block -= prices[end - voucher];  //@ come
    if (end >= voucher - 1) {                        //@ come
      blocks.push(block);                            //@ block
      while (queue.length > head && blocks[queue[queue.length - 1]] <= block) {  //@ block
        queue.pop();                                 //@ weak
      }
      queue.push(end - voucher + 1);                 //@ push
    }
    while (end - first >= voucher && total - blocks[queue[head]] > money) {
      total -= prices[first++];                      //@ leave
      if (queue[head] < first) head++;               //@ leave old
    }
    best = Math.max(best, end - first + 1);          //@ best
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestTrip(int[] prices, int voucher, long money) {
    int n = prices.length, head = 0, tail = 0, first = 0, best = 0;  //@ begin
    int[] queue = new int[n];  // first days of blocks    @ begin
    long[] blocks = new long[n];                     //@ begin
    long total = 0, block = 0;                       //@ begin
    for (int end = 0; end < n; end++) {
      total += prices[end];                          //@ come
      block += prices[end];                          //@ come
      if (end >= voucher) block -= prices[end - voucher];  //@ come
      int start = end - voucher + 1;                 //@ come
      if (start >= 0) {                              //@ come
        blocks[start] = block;                       //@ block
        while (tail > head && blocks[queue[tail - 1]] <= block) {  //@ block
          tail--;                                    //@ weak
        }
        queue[tail++] = start;                       //@ push
      }
      while (end - first >= voucher && total - blocks[queue[head]] > money) {
        total -= prices[first++];                    //@ leave
        if (queue[head] < first) head++;             //@ leave old
      }
      best = Math.max(best, end - first + 1);        //@ best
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

int longestTrip(const vector<int>& prices, int voucher, long long money) {
  deque<pair<int, long long>> queue;  // first day and price of a block    @ begin
  long long total = 0, block = 0;                    //@ begin
  int first = 0, best = 0;                           //@ begin
  for (int end = 0; end < (int)prices.size(); end++) {
    total += prices[end];                            //@ come
    block += prices[end];                            //@ come
    if (end >= voucher) block -= prices[end - voucher];  //@ come
    if (end >= voucher - 1) {                        //@ come
      while (!queue.empty() && queue.back().second <= block) {  //@ block
        queue.pop_back();                            //@ weak
      }
      queue.push_back({end - voucher + 1, block});   //@ push
    }
    while (end - first >= voucher && total - queue.front().second > money) {
      total -= prices[first++];                      //@ leave
      if (queue.front().first < first) queue.pop_front();  //@ leave old
    }
    best = max(best, end - first + 1);               //@ best
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts the voucher on the dearest block of all',
      js: `
function longestTrip(prices, voucher, money) {
  let block = 0, top = -1, at = 0;
  for (let end = 0; end < prices.length; end++) {
    block += prices[end];
    if (end >= voucher) block -= prices[end - voucher];
    if (end >= voucher - 1 && block > top) {
      top = block;
      at = end - voucher + 1;
    }
  }
  const left = prices.map((p, i) => (i >= at && i < at + voucher ? 0 : p));
  let first = 0, total = 0, best = 0;
  for (let end = 0; end < left.length; end++) {
    total += left[end];
    while (total > money) total -= left[first++];
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Puts the voucher at the end of the trip',
      js: `
function longestTrip(prices, voucher, money) {
  let first = 0, total = 0, best = 0;
  for (let end = 0; end < prices.length; end++) {
    if (end >= voucher) total += prices[end - voucher];
    while (end - first >= voucher && total > money) total -= prices[first++];
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Never lets go of an old block',
      js: `
function longestTrip(prices, voucher, money) {
  let first = 0, total = 0, block = 0, top = 0, best = 0;
  for (let end = 0; end < prices.length; end++) {
    total += prices[end];
    block += prices[end];
    if (end >= voucher) block -= prices[end - voucher];
    top = Math.max(top, block);
    while (end - first >= voucher && total - top > money) total -= prices[first++];
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Keeps a block one day too long',
      js: `
function longestTrip(prices, voucher, money) {
  const blocks = [], queue = [];
  let head = 0, first = 0, total = 0, block = 0, best = 0;
  for (let end = 0; end < prices.length; end++) {
    total += prices[end];
    block += prices[end];
    if (end >= voucher) block -= prices[end - voucher];
    if (end >= voucher - 1) {
      blocks.push(block);
      while (queue.length > head && blocks[queue[queue.length - 1]] <= block) queue.pop();
      queue.push(end - voucher + 1);
    }
    while (end - first >= voucher && total - blocks[queue[head]] > money) {
      total -= prices[first++];
      if (queue[head] < first - 1) head++;
    }
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Charges trips that are shorter than the voucher',
      js: `
function longestTrip(prices, voucher, money) {
  const blocks = [], queue = [];
  let head = 0, first = 0, total = 0, block = 0, best = 0;
  for (let end = 0; end < prices.length; end++) {
    total += prices[end];
    block += prices[end];
    if (end >= voucher) block -= prices[end - voucher];
    if (end >= voucher - 1) {
      blocks.push(block);
      while (queue.length > head && blocks[queue[queue.length - 1]] <= block) queue.pop();
      queue.push(end - voucher + 1);
    }
    while (total - (queue.length > head ? blocks[queue[head]] : 0) > money) {
      total -= prices[first++];
      if (queue.length > head && queue[head] < first) head++;
    }
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function longestTrip(prices, voucher, money) {
  const blocks = [], queue = [];
  let head = 0, first = 0, total = 0, block = 0, best = 0;
  for (let end = 0; end < prices.length; end++) {
    total = (total + prices[end]) | 0;
    block = (block + prices[end]) | 0;
    if (end >= voucher) block = (block - prices[end - voucher]) | 0;
    if (end >= voucher - 1) {
      blocks.push(block);
      while (queue.length > head && blocks[queue[queue.length - 1]] <= block) queue.pop();
      queue.push(end - voucher + 1);
    }
    while (end - first >= voucher && total - blocks[queue[head]] > money) {
      total = (total - prices[first++]) | 0;
      if (queue[head] < first) head++;
    }
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing the free days first', text: 'The dearest block of the whole season may have only dear days around it. The voucher belongs to a trip: for each trip take its own dearest block.', wrong: 'Puts the voucher on the dearest block of all', shows: { prices: [9, 9, 9, 1, 2, 1, 2, 1], voucher: 2, money: 4 } },
    { title: 'A block that is half outside', text: 'A block counts only as long as its **first** day is in the trip. So it has to leave together with this day, not one day later and not when its last day goes.', wrong: 'Keeps a block one day too long', shows: { prices: [9, 9, 2, 2, 2, 2], voucher: 2, money: 2 } },
    { title: 'Remembering only the largest number', text: 'One variable for the dearest block is enough while the trip only grows. When days go out on the left, you need the next best one, and it has to be kept beforehand.', wrong: 'Never lets go of an old block', shows: { prices: [50, 50, 3, 3, 3, 3, 3], voucher: 2, money: 6 } },
    { title: 'Short trips', text: 'While the trip is shorter than the voucher, no whole block lies in it, and the queue is empty. Such a trip costs nothing, so do not shorten it.', wrong: 'Charges trips that are shorter than the voucher', shows: { prices: [6, 2, 5, 1], voucher: 3, money: 0 } },
  ],
  questions: [
    { q: 'Do I need a loop to shorten the trip?', a: 'Not for the longest one. If you take out one day for each day that is too much, the window never gets smaller than the best trip so far, and at the end its length is the answer.' },
    { q: 'What if the free days need not be neighbours?', a: 'Then you need the sum of the dearest days in the window, not of a block. Two ordered groups do that, the free days and the paid ones, and each step moves a few values between them.' },
    { q: 'What if I have two vouchers?', a: 'A window is not enough any more, because the two blocks must not overlap and the best pair is not made of the two dearest ones. Each window then needs a table that can join two parts, such as a segment tree.' },
    { q: 'Why may an older block of the same price go?', a: 'The new one lies further right, so it stays in the trip at least as long. For the price it makes no difference which of the two is free.' },
  ],
  related: ['largest-value-in-every-window', 'longest-stretch-with-bounded-spread', 'shortest-stretch-with-enough-sum', 'best-picks-at-most-k-apart', 'smallest-value-in-a-fixed-range'],
}
