const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 102,
  title: 'Pair sum in a sorted list',
  also: ['two sum sorted', 'pair with target sum in a sorted array'],
  level: 'easy',
  tags: ['two pointers', 'binary search'],
  topics: ['arrays', 'searching'],
  about: 'Find two numbers in a sorted list that add up to a target, without storing a second list.',

  task: [
    'You have a voucher over `target` and want to spend it to the last coin on exactly two things. `prices` lists what is for sale, from cheap to dear. Equal prices may occur.',
    'Return the places of two different entries whose prices add up to `target`, counted from 0. If several pairs fit, any of them is right. If none does, return an empty list. Use the order of the list, and only a fixed amount of extra memory.',
  ],
  call: {
    name: 'spendExactly',
    takes: {
      prices: { type: 'int[]', label: 'Prices in order', min: 0, max: 1000000, least: 2, upTo: 100000, most: 8 },
      target: { type: 'int', label: 'Target', min: 0, max: 2000000 },
    },
    gives: 'int[]',
    valid: ({ prices }) => (prices.some((x, i) => i && x < prices[i - 1]) ? 'Prices: write them in rising order.' : undefined),
  },
  examples: [
    { in: { prices: [2, 3, 8, 11, 15, 17, 20], target: 25 }, out: [2, 5], why: 'The prices at the places 2 and 5 are 8 and 17, and 8 + 17 = 25.' },
    { in: { prices: [2, 7, 9], target: 14 }, out: [], why: 'Two things for 7 each would do, but there is only one. The possible sums are 9, 11 and 16.' },
    { in: { prices: [4, 6, 6, 30], target: 12 }, out: [1, 2], why: 'The price 6 stands there twice, so both may be bought.' },
  ],
  limits: [
    { is: '2 to 100,000 prices', so: 'Two loops would look at 5 billion pairs. The order of the list saves nearly all of them.' },
    { is: 'Each price between 0 and 1,000,000, the target up to 2,000,000', so: 'Two prices together never exceed 2,000,000, which fits into 32 bits.' },
  ],
  hints: [
    'Hold one price. In a sorted list you do not have to walk to find out whether its partner exists.',
    'Now look at the cheapest and the dearest together. If they cost too much, which of the two can never be part of an answer?',
    'Each such look rules out one price for good. Do that from both ends until the sum fits or the ends meet.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'prices' } },
    *steps({ prices, target }) {
      const draw = (say, tone = {}) => ({ say, vars: { target }, prices: { cells: prices, tone } })
      yield draw(`Seven prices from cheap to dear, and a voucher over ${target}.`)
      yield draw('Two things have to cost exactly that much. 3 and 20 make 23, so 2 would be left over.', { bad: [1, 6] })
      yield draw('It has to be two, not three. 2, 8 and 15 make 25, but that does not count.', { bad: [0, 2, 4] })
      yield draw('8 and 17 make 25. That is a pair.', { good: [2, 5] })
      yield draw('Return the places, not the prices: 2 and 5. If no pair fits, return an empty list.', { good: [2, 5] })
    },
  },
  cases: [
    { name: 'Two prices that fit', in: { prices: [5, 9], target: 14 } },
    { name: 'Two prices that do not fit', in: { prices: [5, 9], target: 10 } },
    { name: 'All the same', in: { prices: [3, 3, 3, 3], target: 6 } },
    { name: 'Neighbours beside the middle', in: { prices: [1, 20, 21, 45, 60, 90], target: 41 } },
    { name: 'Only the cheap ones fit', in: { prices: [1, 2, 3, 50, 60, 70], target: 4 } },
    { name: 'The first and the last', in: { prices: [1, 10, 100, 1000], target: 1001 } },
    { name: 'Half of the target, once', in: { prices: [1, 4, 50, 97], target: 100 } },
    { name: 'Nothing is free', in: { prices: [1, 2, 3], target: 0 } },
    { name: 'Largest prices', in: { prices: [0, 999999, 1000000, 1000000], target: 2000000 } },
  ],
  large: [1000, 100000],
  same: (got, want, { prices, target }) => (want.length ? got.length === 2 && got[0] !== got[1] && prices[got[0]] + prices[got[1]] === target : got.length === 0),
  random(r, n = r.int(2, 8)) {
    const prices = r.ints(n, 0, n > 8 ? 1000000 : 30).sort((a, b) => a - b)
    return { prices, target: r.chance(0.6) ? prices[r.int(0, Math.floor(n / 2) - 1)] + prices[r.int(Math.floor(n / 2), n - 1)] : r.chance(0.5) ? 2 * r.pick(prices) : r.int(0, 60) }
  },
  worst: (n) => ({ prices: span(0, n).map((i) => 2 * i), target: 2 * n - 1 }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Add up every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each price is added to every later one. For n prices these are n · (n − 1) / 2 sums.',
      idea: ['Take the first price and add each of the later ones to it, one at a time. Then take the second price, and so on. The order of the list is not used at all.'],
      right: 'All pairs of two different places are tried, the smaller place always first. So a pair that fits cannot be missed, and a price is never added to itself.',
      use: 'As a first version, or when the list is short and not sorted.',
      views: { prices: { type: 'row', label: 'prices' } },
      *steps({ prices, target }) {
        for (let i = 0; i < prices.length; i++) {
          for (let j = i + 1; j < prices.length; j++) {
            const sum = prices[i] + prices[j], hit = sum === target
            yield { at: hit ? ['add', 'found'] : 'add', say: hit ? `${prices[i]} + ${prices[j]} = ${sum}. That fits, so the answer is ${i} and ${j}.` : `${prices[i]} + ${prices[j]} = ${sum}, ${sum < target ? `${target - sum} too little` : `${sum - target} too much`}.`, vars: { i, j, sum, target }, prices: { cells: prices, at: { i, j }, tone: { gone: span(0, i), now: [i], [hit ? 'good' : 'bad']: hit ? [i, j] : [j] } } }
            if (hit) return [i, j]
          }
        }
        yield { at: 'none', say: `No two prices make ${target}. Return an empty list.`, vars: { target }, prices: { cells: prices, tone: { gone: span(0, prices.length) } } }
        return []
      },
      code: {
        python: `
def spend_exactly(prices, target):
    for i in range(len(prices)):
        for j in range(i + 1, len(prices)):
            if prices[i] + prices[j] == target:     #@ add
                return [i, j]                       #@ found
    return []                                       #@ none
`,
        js: `
function spendExactly(prices, target) {
  for (let i = 0; i < prices.length; i++) {
    for (let j = i + 1; j < prices.length; j++) {
      if (prices[i] + prices[j] === target) {       //@ add
        return [i, j];                              //@ found
      }
    }
  }
  return [];                                        //@ none
}
`,
        java: `
class Solution {
  static int[] spendExactly(int[] prices, int target) {
    for (int i = 0; i < prices.length; i++) {
      for (int j = i + 1; j < prices.length; j++) {
        if (prices[i] + prices[j] == target) {      //@ add
          return new int[]{i, j};                   //@ found
        }
      }
    }
    return new int[0];                              //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> spendExactly(const vector<int>& prices, int target) {
  int n = prices.size();
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (prices[i] + prices[j] == target) {        //@ add
        return {i, j};                              //@ found
      }
    }
  }
  return {};                                        //@ none
}
`,
      },
    },
    {
      id: 'halve-for-the-partner',
      name: 'Search the partner by halving',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'For each price one binary search among the later ones. That takes at most 17 looks in a list of 100,000.',
      idea: ['Hold one price. Its partner has to cost exactly `target` minus this price, so there is only one value to look for.', 'The list is sorted, so look into the middle of the part behind the held price. Too cheap means the partner stands farther right, too dear means farther left. Halve the part until it is found or empty.'],
      right: 'A price in the middle that is too cheap proves the same for all prices before it, and one that is too dear for all prices after it. So the half that is thrown away cannot hold the partner. Searching only behind the held price keeps it from finding itself.',
      use: 'When there are only a few prices to hold but a very long list to search, for example two lists of different length.',
      views: { prices: { type: 'row', label: 'prices' } },
      *steps({ prices, target }) {
        for (let i = 0; i < prices.length; i++) {
          const need = target - prices[i]
          let lo = i + 1, hi = prices.length - 1
          yield { at: 'hold', say: lo <= hi ? `Hold ${prices[i]}. The partner has to cost ${need}. Search among the places ${lo} to ${hi}.` : `Hold ${prices[i]}. Nothing stands behind it, so there is nobody to search for.`, vars: { i, need, target }, prices: { cells: prices, at: { i }, tone: { gone: span(0, i), now: [i] } } }
          while (lo <= hi) {
            const mid = (lo + hi) >> 1, p = prices[mid]
            const draw = (at, say, tone) => ({ at, say, vars: { i, need, target, lo, mid, hi }, prices: { cells: prices, at: { i, mid }, span: { search: [lo, hi] }, tone: { gone: span(0, i), now: [i], ...tone } } })
            if (p === need) {
              yield draw(['look', 'found'], `The middle, place ${mid}, costs ${p}. That is the partner. The answer is ${i} and ${mid}.`, { good: [i, mid] })
              return [i, mid]
            }
            yield draw(['look', p < need ? 'right' : 'left'], p < need ? `The middle, place ${mid}, costs only ${p}. All before it are no dearer, so go on to the right of it.` : `The middle, place ${mid}, costs ${p}, too much. All behind it are no cheaper, so go on to the left of it.`, { bad: [mid] })
            if (p < need) lo = mid + 1
            else hi = mid - 1
          }
        }
        yield { at: 'none', say: `Every price was held and none has a partner for ${target}.`, vars: { target }, prices: { cells: prices, tone: { gone: span(0, prices.length) } } }
        return []
      },
      code: {
        python: `
def spend_exactly(prices, target):
    for i, price in enumerate(prices):
        need = target - price                 #@ hold
        lo, hi = i + 1, len(prices) - 1       #@ hold
        while lo <= hi:
            mid = (lo + hi) // 2              #@ look
            if prices[mid] == need:
                return [i, mid]               #@ found
            if prices[mid] < need:
                lo = mid + 1                  #@ right
            else:
                hi = mid - 1                  #@ left
    return []                                 #@ none
`,
        js: `
function spendExactly(prices, target) {
  for (let i = 0; i < prices.length; i++) {
    const need = target - prices[i];               //@ hold
    let lo = i + 1, hi = prices.length - 1;        //@ hold
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;                  //@ look
      if (prices[mid] === need) return [i, mid];   //@ found
      if (prices[mid] < need) lo = mid + 1;        //@ right
      else hi = mid - 1;                           //@ left
    }
  }
  return [];                                       //@ none
}
`,
        java: `
class Solution {
  static int[] spendExactly(int[] prices, int target) {
    for (int i = 0; i < prices.length; i++) {
      int need = target - prices[i];                          //@ hold
      int lo = i + 1, hi = prices.length - 1;                 //@ hold
      while (lo <= hi) {
        int mid = (lo + hi) / 2;                              //@ look
        if (prices[mid] == need) return new int[]{i, mid};    //@ found
        if (prices[mid] < need) lo = mid + 1;                 //@ right
        else hi = mid - 1;                                    //@ left
      }
    }
    return new int[0];                                        //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> spendExactly(const vector<int>& prices, int target) {
  int n = prices.size();
  for (int i = 0; i < n; i++) {
    int need = target - prices[i];                 //@ hold
    int lo = i + 1, hi = n - 1;                    //@ hold
    while (lo <= hi) {
      int mid = (lo + hi) / 2;                     //@ look
      if (prices[mid] == need) return {i, mid};    //@ found
      if (prices[mid] < need) lo = mid + 1;        //@ right
      else hi = mid - 1;                           //@ left
    }
  }
  return {};                                       //@ none
}
`,
      },
    },
    {
      id: 'close-in',
      name: 'Close in from both ends',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each sum rules out one price, so after n − 1 sums at the latest the ends have met. Two places are stored.',
      idea: [
        'Add the cheapest and the dearest price. If the sum is too small, the cheapest one is out and `lo` moves up. If it is too large, the dearest one is out and `hi` moves down.',
        'Picture all sums in a table, with a row for each left price and a column for each right one. Ruling out a price means crossing out its whole row or column. So one look at the corner of the table settles many sums at once.',
      ],
      right: 'If the sum is too small, the price at `lo` was just added to the dearest partner it can still have. With any other it would make even less, so its whole row of sums is too small. For the price at `hi` and a sum that is too large, the same holds for its column. Only sums that cannot fit are ever crossed out.',
      use: 'Whenever the list is sorted. No map, no copy, and it stops as soon as a pair fits.',
      views: { prices: { type: 'row', label: 'prices' }, sums: { type: 'grid', label: 'all sums: left price down, right price across' } },
      *steps({ prices, target }) {
        const n = prices.length, rows = prices.map((a, i) => prices.map((b, j) => (j > i ? a + b : '')))
        let lo = 0, hi = n - 1
        const cells = (f) => rows.flatMap((row, i) => row.flatMap((_, j) => (j > i && f(i, j) ? [[i, j]] : [])))
        const draw = (at, say, tone, table) => ({ at, say, vars: { lo, hi, sum: lo < hi ? prices[lo] + prices[hi] : '', target }, prices: { cells: prices, at: { lo, hi }, tone: { gone: span(0, n).filter((i) => i < lo || i > hi), ...tone } }, sums: { rows, top: prices, left: prices, tone: { gone: cells((i, j) => i < lo || j > hi), ...table } } })
        yield draw('start', `The cheapest and the dearest. In the table their sum stands in the upper right corner.`, { pair: [lo, hi] }, { now: [[lo, hi]] })
        while (lo < hi) {
          const a = prices[lo], b = prices[hi], sum = a + b
          if (sum === target) {
            yield draw('found', `${a} + ${b} = ${sum}. That fits, so the answer is ${lo} and ${hi}.`, { good: [lo, hi] }, { good: [[lo, hi]] })
            return [lo, hi]
          }
          yield sum < target
            ? draw('small', `${a} + ${b} = ${sum} is too little. ${b} is the dearest partner left for ${a}, so ${a} is out, and its row with it.`, { bad: [lo], pair: [hi] }, { bad: cells((i, j) => i === lo && j <= hi) })
            : draw('large', `${a} + ${b} = ${sum} is too much. ${a} is the cheapest partner left for ${b}, so ${b} is out, and its column with it.`, { pair: [lo], bad: [hi] }, { bad: cells((i, j) => j === hi && i >= lo) })
          if (sum < target) lo++
          else hi--
        }
        yield draw('none', `The ends have met and every sum is crossed out. No pair makes ${target}.`, { gone: span(0, n) }, { gone: cells(() => true) })
        return []
      },
      code: {
        python: `
def spend_exactly(prices, target):
    lo, hi = 0, len(prices) - 1             #@ start
    while lo < hi:
        total = prices[lo] + prices[hi]
        if total == target:
            return [lo, hi]                 #@ found
        if total < target:
            lo += 1                         #@ small
        else:
            hi -= 1                         #@ large
    return []                               #@ none
`,
        js: `
function spendExactly(prices, target) {
  let lo = 0, hi = prices.length - 1;       //@ start
  while (lo < hi) {
    const sum = prices[lo] + prices[hi];
    if (sum === target) return [lo, hi];    //@ found
    if (sum < target) lo++;                 //@ small
    else hi--;                              //@ large
  }
  return [];                                //@ none
}
`,
        java: `
class Solution {
  static int[] spendExactly(int[] prices, int target) {
    int lo = 0, hi = prices.length - 1;                 //@ start
    while (lo < hi) {
      int sum = prices[lo] + prices[hi];
      if (sum == target) return new int[]{lo, hi};      //@ found
      if (sum < target) lo++;                           //@ small
      else hi--;                                        //@ large
    }
    return new int[0];                                  //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> spendExactly(const vector<int>& prices, int target) {
  int lo = 0, hi = (int)prices.size() - 1;  //@ start
  while (lo < hi) {
    int sum = prices[lo] + prices[hi];
    if (sum == target) return {lo, hi};     //@ found
    if (sum < target) lo++;                 //@ small
    else hi--;                              //@ large
  }
  return {};                                //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets both ends stand on the same price',
      js: `
function spendExactly(prices, target) {
  let lo = 0, hi = prices.length - 1;
  while (lo <= hi) {
    const sum = prices[lo] + prices[hi];
    if (sum === target) return [lo, hi];
    if (sum < target) lo++; else hi--;
  }
  return [];
}
`,
    },
    {
      name: 'Moves both ends after a miss',
      js: `
function spendExactly(prices, target) {
  let lo = 0, hi = prices.length - 1;
  while (lo < hi) {
    if (prices[lo] + prices[hi] === target) return [lo, hi];
    lo++;
    hi--;
  }
  return [];
}
`,
    },
    {
      name: 'Tries only prices that stand side by side',
      js: `
function spendExactly(prices, target) {
  for (let i = 0; i + 1 < prices.length; i++) {
    if (prices[i] + prices[i + 1] === target) return [i, i + 1];
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Buying the same thing twice', text: 'With `lo <= hi` in the loop, both ends may come to stand on one price, and it is added to itself. The loop has to end when the ends meet.', wrong: 'Lets both ends stand on the same price', shows: { prices: [1, 5, 8], target: 10 } },
    { title: 'Moving both ends at once', text: 'A sum that is too small says something about the cheap price only. The dear one may still be needed, so it has to stay where it is.', wrong: 'Moves both ends after a miss', shows: { prices: [1, 2, 9], target: 11 } },
    { title: 'Staying with neighbours', text: 'The two prices need not stand side by side. A cheap one and a dear one can make the sum as well as two of middle size.', wrong: 'Tries only prices that stand side by side', shows: { prices: [3, 5, 9], target: 12 } },
    { title: 'Using it on a list that is not sorted', text: 'Then a step of `lo` may lead to a cheaper price, and nothing is ruled out any more. Sort first, or use a map if the old places are asked for.' },
  ],
  questions: [
    { q: 'Why is no pair skipped when the ends move?', a: 'Because a price goes only after it was added to the best partner it could still have. If even the dearest partner is not enough, no other one is. The table of sums shows it: each step takes out a row or a column in which every sum is on the wrong side.' },
    { q: 'What is better here, a hash map or two pointers?', a: 'Both need one walk. For a sorted list the two pointers win, because they store nothing. For a list in any order the map wins, because sorting costs more than the walk.' },
    { q: 'How do I find all pairs?', a: 'After a hit, note the pair, move both ends and go on. If equal prices should not give the same pair again, step over them on both sides. If every pair of places counts, that is not enough: take every place of the one price with every place of the other, or, if both prices are the same, every two of its places. Then go on behind them. That can be about n²/2 pairs.' },
    { q: 'Does it work with negative numbers?', a: 'Yes. Only the order matters: a step of `lo` makes the sum larger or leaves it, a step of `hi` makes it smaller or leaves it. That is true for any numbers.' },
  ],
  related: ['pair-with-given-sum', 'three-numbers-with-sum-zero', 'two-walls-that-hold-the-most-water'],
}
