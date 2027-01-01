const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, x) => a + x, 0)
const timesOf = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const an = (n) => (/^(8|11$|18$|11\d{3}$|18\d{3}$)/.test(`${n}`) ? 'an' : 'a')
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// [price, how often], the best first: sold more often, then the lower price
const ranked = (list) => { const many = new Map(); for (const p of list) many.set(p, (many.get(p) ?? 0) + 1); return [...many].sort((a, b) => b[1] - a[1] || a[0] - b[0]) }
const takings = (pairs) => sum(pairs.map(([p, m]) => p * m))
const product = (pairs) => pairs.map(([p, m]) => (m === 1 ? `${p}` : `${m} · ${p}`)).join(' + ')
// The same rows in each way: the sales with the window, and the sums so far
const sales = (prices, first, end, tone = {}) => ({ cells: prices, span: end >= first ? { window: [first, end] } : {}, tone: { gone: range(0, first), ...tone } })
const answers = (n, k, done) => { const cells = range(0, n - k + 1).map((i) => done[i] ?? null); return { cells, tone: done.length ? { good: [done.length - 1] } : {} } }

export default {
  rank: 4034,
  title: 'Sum of the x most frequent values in every window',
  also: ['x-sum of all k-long subarrays', 'sliding window top x by frequency', 'two ordered sets with a running sum'],
  level: 'very hard',
  sections: ['heaps', 'hashing'],
  parts: { 'sliding-window': 'counts-in-a-window', heaps: 'top-k', hashing: 'frequency-counting' },
  tags: ['sliding window', 'heap', 'hash map', 'fenwick tree', 'sorting'],
  topics: ['arrays', 'heaps', 'hash-tables', 'fenwick-trees'],
  about: 'For every k neighbours, only the x most frequent values stay, each with all its copies. Add up what stays, window by window.',

  task: [
    'A kiosk writes down the price of each sale. After every sale the owner looks at the last `k` of them and asks what the best sellers brought in.',
    'The best sellers are the `x` prices that occur most often among these `k` sales. If two prices occur equally often, the **lower** one goes first. If there are fewer than `x` different prices, all of them count. Each best seller counts with all its sales in the window. Return the sum for each stretch of `k` neighbours, from left to right. `k` is never larger than the number of sales, and `x` never larger than `k`.',
  ],
  call: {
    name: 'bestSellers',
    takes: {
      prices: { type: 'int[]', label: 'Price of each sale', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 10 },
      k: { type: 'int', label: 'Sales in a window, k', min: 1, max: 50000, most: 10 },
      x: { type: 'int', label: 'Best sellers, x', min: 1, max: 50000, most: 10 },
    },
    gives: 'long[]',
    valid: ({ prices, k, x }) => (k > prices.length ? `Sales in a window, k: there are only ${prices.length} sales, so k can be ${prices.length} at most.` : x > k ? `Best sellers, x: a window has ${k} sales, so x can be ${k} at most.` : undefined),
  },
  examples: [
    { in: { prices: [4, 2, 4, 7, 2, 7, 7, 3, 3], k: 5, x: 2 }, out: [12, 18, 23, 23, 20], why: 'The first five sales hold two 2, two 4 and one 7, so 4 + 8 stay. In the third window 7 comes three times, 2 and 4 once. The lower one of these goes first: 21 + 2.' },
    { in: { prices: [5, 5, 8], k: 2, x: 2 }, out: [10, 13], why: 'The first window has only one price. Both of its sales count.' },
    { in: { prices: [6, 9, 9, 6], k: 4, x: 1 }, out: [12], why: 'Both prices come twice. The lower one is the best seller, although 9 would bring in more.' },
  ],
  limits: [
    { is: '1 to 50,000 sales, k from 1 to their number', so: 'With k = 25,000 there are 25,001 windows. Reading each of them anew is more than 600 million steps, and the sorting comes on top.' },
    { is: 'x from 1 to k', so: 'x can be large too. Searching the best sellers one by one in each window is no way out.' },
    { is: 'Prices up to 1,000,000,000', so: 'The sum of a window can reach 50,000,000,000,000 and does not fit into 32 bits.' },
  ],
  hints: [
    'From one window to the next one sale goes out and one comes in. How many prices change how often they occur?',
    'Two at most. Split the prices into two groups, the `x` best and all others, and keep the sum of the first one. Which price can change its group when one count grows or shrinks by 1?',
    'Only the weakest of the kept ones and the strongest of the others stand at the border. Which data structure shows you these two at once, and what happens there to a price whose count has changed?',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'price of each sale', index: false }, order: { type: 'map', label: 'price and how often, best first' } },
    *steps({ prices, k, x }) {
      const draw = (say, first, look = 'good') => { const pairs = first === undefined ? [] : ranked(prices.slice(first, first + k)), top = pairs.slice(0, x).map(([p]) => p); return { say, prices: first === undefined ? { cells: prices } : sales(prices, first, first + k - 1, { gone: [], [look]: range(first, first + k).filter((i) => top.includes(prices[i])) }), order: { pairs, tone: { [look]: top } } } }
      yield draw('Nine sales. We look at five neighbours at a time and keep two prices.')
      yield draw('In the first window 2 and 4 come twice, 7 once. 2 and 4 stay: 4 + 8 = 12.', 0)
      yield draw('One sale further on, 7 has caught up and 4 has lost one. 2 and 7 stay: 4 + 14 = 18.', 1)
      yield draw('Now 7 comes three times. 2 and 4 come once each, and the lower price goes first: 21 + 2 = 23.', 2)
      yield draw('The 4 goes out, a 3 comes in. 2 is still the lower one, so the sum stays 23.', 3)
      yield draw('In the last window 3 and 7 come twice: 6 + 14 = 20. Return all five sums.', 4)
    },
  },
  hidden: [
    { name: 'One sale', in: { prices: [3], k: 1, x: 1 }, breaks: 'Waiting for a second window before a sum is written down.' },
    { name: 'Each price once', in: { prices: [9, 1, 5, 7], k: 4, x: 2 }, breaks: 'Taking the higher price among equals. 1 and 5 stay here, not 9 and 7.', catches: ['Puts the higher price first', 'Keeps what brought in most'] },
    { name: 'Cheap, but often', in: { prices: [2, 2, 2, 8, 9], k: 5, x: 1 }, breaks: 'Going by money. The 2 brought in only 6, but it was sold most often.', catches: ['Keeps what brought in most', 'Counts each price once'] },
    { name: 'Fewer prices than x', in: { prices: [4, 4, 4, 6, 4], k: 3, x: 3 }, breaks: 'Insisting on three prices. There are one or two in each window, and all of them count.', catches: ['Wants x different prices', 'Counts each price once'] },
    { name: 'Best without a new sale', in: { prices: [3, 3, 8, 8, 5], k: 4, x: 1 }, breaks: 'Moving a price up only when it is sold. In the second window 8 is the best seller, because a 3 has gone out.', catches: ['Moves prices up only when they are sold'] },
    { name: 'The last sale of a price goes out', in: { prices: [1, 7, 7, 9, 7, 2], k: 4, x: 2 }, breaks: 'Keeping a price that is no longer in the window. The place of the 1 is free, and the 9 that waited takes it.', catches: ['Forgets to take old sales out', 'Moves prices up only when they are sold'] },
    { name: 'More than 32 bits', in: { prices: [1000000000, 1000000000, 1000000000, 7], k: 3, x: 1 }, breaks: 'A sum in 32 bits. The first window brings in 3,000,000,000.', catches: ['Counts in 32 bits'] },
    { name: 'Two prices take turns', in: { prices: [1, 2, 1, 2, 1, 2, 1], k: 3, x: 1 }, breaks: 'A price that is in both groups for a moment. At each step the two change places, and the sum has to follow.', catches: ['Forgets to take old sales out'] },
    { name: 'Largest size, two prices', size: 50000, make: (r, n) => ({ prices: range(0, n).map((i) => (i % 2 ? 1000000000 : 1)), k: 2 * (n >> 2) + 1, x: 1 }), breaks: 'Too much work when two prices change places in every step, over 25,001 sales.', catches: ['sort-every-window'] },
    { name: 'Largest size, more than there are', size: 50000, make: (r, n) => ({ prices: r.list(n, () => r.int(1, 40) * 25000000), k: n >> 1, x: n >> 1 }), breaks: 'Filling up a group that can never be full. There are 40 prices, and all of them are kept.', catches: ['sort-every-window'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Counting and sorting each of 25,001 windows anew. About 1,000 prices occur, many of them equally often.', catches: ['sort-every-window'] },
    { name: 'Largest size, all different', size: 50000, make: (r, n) => ({ prices: r.shuffle(range(0, n).map((i) => 1000000000 - i * 3)), k: n >> 1, x: Math.max(1, n >> 2) }), breaks: 'Going through the kept prices to find the weakest. 12,500 are kept all the time, and each one occurs once.', catches: ['sort-every-window'] },
  ],
  random: (r, n = r.int(1, 9)) => {
    if (n > 12) return { prices: r.list(n, () => r.int(1, Math.ceil(n / 50)) * 900000), k: n >> 1, x: Math.max(1, Math.floor(n / 250)) }
    const k = r.int(1, n)
    return { prices: r.ints(n, 1, r.pick([3, 5, 9])), k, x: r.int(1, Math.min(k, 3)) }
  },
  worst: (n) => ({ prices: range(0, n).map((i) => 1 + ((i * i) % 97) * 1000 + (i % 5)), k: Math.max(1, n >> 1), x: Math.max(1, n >> 4) }),

  approaches: [
    {
      id: 'sort-every-window',
      name: 'Count and sort every window',
      time: 'O(n · k · log k)', space: 'O(k)',
      cost: 'Each of the n − k + 1 windows is read once and its prices are sorted. With k = 25,000 that is more than 600 million readings alone.',
      idea: [
        'For each window count how often every price occurs. Sort the prices: the most frequent one first, and among equals the lower one.',
        'Add up the first `x` of this list, each price times its number of sales.',
      ],
      right: 'The order of the list is exactly the order the task asks for. It never leaves a question open, because no two entries have the same price. So the first x entries are the best sellers, or all entries if there are fewer.',
      use: 'For one window, for short lists, and to check the quick ways.',
      views: { prices: { type: 'row', label: 'price of each sale' }, order: { type: 'map', label: 'price and how often, best first' }, sums: { type: 'row', label: 'sum for each window' } },
      *steps({ prices, k, x }) {
        const n = prices.length, done = []
        yield { at: 'begin', say: `There ${n - k + 1 === 1 ? 'is one window' : `are ${n - k + 1} windows`} of ${k === 1 ? 'one sale' : `${k} sales`}.`, vars: { x }, prices: { cells: prices }, order: { pairs: [] }, sums: answers(n, k, done) }
        for (let first = 0; first + k <= n; first++) {
          const pairs = ranked(prices.slice(first, first + k)), top = pairs.slice(0, x), names = top.map(([p]) => p)
          done.push(takings(top))
          yield { at: ['count', 'sort', 'add'], say: `${names.length < x ? `Only ${names.length === 1 ? 'one price is' : `${names.length} prices are`} there, so all sales count` : `Best first: ${and(names)}`}. ${top.length === 1 && top[0][1] === 1 ? `The sum is ${done.at(-1)}.` : `${product(top)} = ${done.at(-1)}.`}`, vars: { x, sum: done.at(-1) }, prices: sales(prices, first, first + k - 1, { good: range(first, first + k).filter((i) => names.includes(prices[i])) }), order: { pairs, tone: { good: names } }, sums: answers(n, k, done) }
        }
        yield { at: 'end', say: 'Every window has its sum.', vars: {}, prices: { cells: prices }, order: { pairs: [] }, sums: answers(n, k, done) }
        return done
      },
      code: {
        python: `
from collections import Counter

def best_sellers(prices, k, x):
    result = []                                      #@ begin
    for first in range(len(prices) - k + 1):
        counts = Counter(prices[first:first + k])    #@ count
        order = sorted(counts.items(), key=lambda entry: (-entry[1], entry[0]))   #@ sort
        result.append(sum(price * many for price, many in order[:x]))   #@ add
    return result                                    #@ end
`,
        js: `
function bestSellers(prices, k, x) {
  const result = [];                                 //@ begin
  for (let first = 0; first + k <= prices.length; first++) {
    const counts = new Map();                        //@ count
    for (let i = first; i < first + k; i++) {        //@ count
      counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);  //@ count
    }
    const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);  //@ sort
    let sum = 0;                                     //@ add
    for (const [price, many] of order.slice(0, x)) sum += price * many;  //@ add
    result.push(sum);                                //@ add
  }
  return result;                                     //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static long[] bestSellers(int[] prices, int k, int x) {
    long[] result = new long[prices.length - k + 1]; //@ begin
    for (int first = 0; first < result.length; first++) {
      Map<Integer, Integer> counts = new HashMap<>();  //@ count
      for (int i = first; i < first + k; i++) counts.merge(prices[i], 1, Integer::sum);  //@ count
      List<int[]> order = new ArrayList<>();         //@ sort
      counts.forEach((price, many) -> order.add(new int[] {price, many}));  //@ sort
      order.sort((a, b) -> a[1] != b[1] ? b[1] - a[1] : a[0] - b[0]);  //@ sort
      for (int i = 0; i < Math.min(x, order.size()); i++) {  //@ add
        result[first] += (long) order.get(i)[0] * order.get(i)[1];  //@ add
      }
    }
    return result;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> bestSellers(const vector<int>& prices, int k, int x) {
  vector<long long> result;                          //@ begin
  for (int first = 0; first + k <= (int)prices.size(); first++) {
    unordered_map<int, int> counts;                  //@ count
    for (int i = first; i < first + k; i++) counts[prices[i]]++;  //@ count
    vector<pair<int, int>> order;                    //@ sort
    for (auto [price, many] : counts) order.push_back({-many, price});  //@ sort
    sort(order.begin(), order.end());                //@ sort
    long long sum = 0;                               //@ add
    for (int i = 0; i < min(x, (int)order.size()); i++) {  //@ add
      sum -= (long long)order[i].first * order[i].second;  //@ add
    }
    result.push_back(sum);                           //@ add
  }
  return result;                                     //@ end
}
`,
      },
    },
    {
      id: 'all-cases-in-one-row',
      name: 'All cases in one row, and a Fenwick tree',
      time: 'O(n · log n)', space: 'O(n)',
      cost: 'There are exactly n cases, sorted once. Each sale that comes or goes switches two of them, and each window asks once: about five walks of 16 steps per sale.',
      idea: [
        'A case is a price together with a number of sales, such as “7, sold twice”. Over the whole list only n cases can ever occur: the first sale of a price makes the case “once” possible, its second one “twice”, and so on. Sort them all beforehand, the best first.',
        'At any time each price in the window is in one case. So switch this case on and all others off. When a sale comes in, its price moves from one case to another: one light goes off, one goes on.',
        'The answer is the sum of the first `x` lights. A **Fenwick tree** over the row keeps the number of lights and their money for stretches of 1, 2, 4, 8 and so on. Walk down from the longest stretch and take each one that does not hold too many lights.',
      ],
      right: [
        'The row is sorted in the order of the task, and it never changes. So the first x lights are the best sellers in every window.',
        'A price occurs in a window at most as often as in the whole list, so every case that is needed has its place in the row. The walk takes the longest beginning of the row that has at most x lights. Further dark places add nothing.',
      ],
      use: 'When all values are known beforehand. It needs no ordered set, which some languages do not have, and works for any order that can be sorted once.',
      views: { prices: { type: 'row', label: 'price of each sale' }, cases: { type: 'grid', label: 'all cases, best first: price, times sold' }, sums: { type: 'row', label: 'sum for each window' } },
      *steps({ prices, k, x }) {
        const n = prices.length, done = [], seen = new Map(), all = prices.map((p) => { const m = (seen.get(p) ?? 0) + 1; seen.set(p, m); return [p, m] }).sort((a, b) => b[1] - a[1] || a[0] - b[0])
        const rows = [all.map(([p]) => p), all.map(([, m]) => m)]
        const lit = (list) => { const now = ranked(list); return all.flatMap(([p, m], c) => (now.some(([q, t]) => q === p && t === m) ? [c] : [])) }
        const both = (list) => list.flatMap((c) => [[0, c], [1, c]])
        yield { at: 'order', say: `All ${n} cases, the best first. ${n > 1 ? `On the left “${all[0][0]}, sold ${timesOf(all[0][1])}”, on the right “${all.at(-1)[0]}, sold ${timesOf(all.at(-1)[1])}”.` : ''} All lights are off.`.replace('  ', ' '), vars: { x }, prices: { cells: prices }, cases: { rows }, sums: answers(n, k, done) }
        for (let i = 0; i < n; i++) {
          const first = Math.max(0, i - k + 1), window = prices.slice(first, i + 1), on = lit(window), full = i >= k - 1, top = on.slice(0, x)
          const now = window.filter((p) => p === prices[i]).length
          if (full) done.push(sum(top.map((c) => all[c][0] * all[c][1])))
          yield { at: ['come', ...(i >= k ? ['go'] : []), ...(full ? ['ask'] : [])], say: `${i >= k ? (prices[i - k] === prices[i] ? `${an(prices[i]) === 'an' ? 'An' : 'A'} ${prices[i]} comes in and ${an(prices[i])} ${prices[i]} goes out, so its light ends where it was` : `The ${prices[i]} comes in, the ${prices[i - k]} goes out`) : `The ${prices[i]} comes in and is there ${timesOf(now)}`}.${full ? ` The first ${top.length === 1 ? 'light makes' : `${top.length} lights make`} ${top.length === 1 && all[top[0]][1] === 1 ? '' : `${product(top.map((c) => all[c]))} = `}${done.at(-1)}.` : ''}`, vars: { x }, prices: sales(prices, first, i, { now: [i], ...(i >= k ? { bad: [i - k], gone: range(0, i - k) } : {}) }), cases: { rows, tone: full ? { good: both(top), pair: both(on.slice(x)) } : { pair: both(on) } }, sums: answers(n, k, done) }
        }
        yield { at: 'end', say: 'Every window has its sum.', vars: {}, prices: { cells: prices }, cases: { rows }, sums: answers(n, k, done) }
        return done
      },
      code: {
        python: `
def best_sellers(prices, k, x):
    n, seen, cases = len(prices), {}, []             #@ order
    for price in prices:                             #@ order
        seen[price] = seen.get(price, 0) + 1         #@ order
        cases.append((-seen[price], price))          #@ order
    places = {price: [0] * (many + 1) for price, many in seen.items()}   #@ order
    for place, (minus, price) in enumerate(sorted(cases)):   #@ order
        places[price][-minus] = place + 1            #@ order
    lights, money = [0] * (n + 1), [0] * (n + 1)     #@ order
    counts = dict.fromkeys(seen, 0)                  #@ order

    def switch(price, many, by):
        place = places[price][many]                  #@ come
        while 0 < place <= n:                        #@ come
            lights[place] += by                      #@ come
            money[place] += by * price * many        #@ come
            place += place & -place                  #@ come

    def change(price, by):
        switch(price, counts[price], -1)             #@ come
        counts[price] += by                          #@ come
        switch(price, counts[price], 1)              #@ come

    def first_lights():
        place = total = 0                            #@ ask
        left, step = x, 1 << n.bit_length()          #@ ask
        while step:                                  #@ ask
            if place + step <= n and lights[place + step] <= left:   #@ ask
                place += step                        #@ ask
                left -= lights[place]                #@ ask
                total += money[place]                #@ ask
            step >>= 1                               #@ ask
        return total                                 #@ ask

    result = []
    for i, price in enumerate(prices):
        change(price, 1)                             #@ come
        if i >= k:
            change(prices[i - k], -1)                #@ go
        if i >= k - 1:
            result.append(first_lights())            #@ ask
    return result                                    #@ end
`,
        js: `
function bestSellers(prices, k, x) {
  const n = prices.length, places = new Map(), cases = [];  //@ order
  for (const price of prices) {                      //@ order
    if (!places.has(price)) places.set(price, [0]);  //@ order
    cases.push([price, places.get(price).push(0) - 1]);  //@ order
  }
  cases.sort((a, b) => b[1] - a[1] || a[0] - b[0]);  //@ order
  cases.forEach(([price, many], i) => { places.get(price)[many] = i + 1; });  //@ order
  const lights = new Array(n + 1).fill(0), money = new Array(n + 1).fill(0);  //@ order
  const counts = new Map();                          //@ order

  const switchLight = (price, many, by) => {
    let place = places.get(price)[many];             //@ come
    for (; place > 0 && place <= n; place += place & -place) {  //@ come
      lights[place] += by;                           //@ come
      money[place] += by * price * many;             //@ come
    }
  };
  const change = (price, by) => {
    const old = counts.get(price) || 0;              //@ come
    switchLight(price, old, -1);                     //@ come
    switchLight(price, old + by, 1);                 //@ come
    counts.set(price, old + by);                     //@ come
  };
  const firstLights = () => {
    let place = 0, left = x, sum = 0;                //@ ask
    for (let step = 1 << 16; step > 0; step >>= 1) { //@ ask
      if (place + step <= n && lights[place + step] <= left) {  //@ ask
        place += step;                               //@ ask
        left -= lights[place];                       //@ ask
        sum += money[place];                         //@ ask
      }
    }
    return sum;                                      //@ ask
  };

  const result = [];
  for (let i = 0; i < n; i++) {
    change(prices[i], 1);                            //@ come
    if (i >= k) change(prices[i - k], -1);           //@ come go
    if (i >= k - 1) result.push(firstLights());      //@ come ask
  }
  return result;                                     //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static long[] bestSellers(int[] prices, int k, int x) {
    int n = prices.length;                           //@ order
    Map<Integer, Integer> seen = new HashMap<>();    //@ order
    int[][] cases = new int[n][];                    //@ order
    for (int i = 0; i < n; i++) {                    //@ order
      cases[i] = new int[] {prices[i], seen.merge(prices[i], 1, Integer::sum)};  //@ order
    }
    Arrays.sort(cases, (a, b) -> a[1] != b[1] ? b[1] - a[1] : a[0] - b[0]);  //@ order
    Map<Integer, int[]> places = new HashMap<>();    //@ order
    seen.forEach((price, many) -> places.put(price, new int[many + 1]));  //@ order
    for (int i = 0; i < n; i++) places.get(cases[i][0])[cases[i][1]] = i + 1;  //@ order
    long[] lights = new long[n + 1], money = new long[n + 1];  //@ order
    Map<Integer, Integer> counts = new HashMap<>();  //@ order
    long[] result = new long[n - k + 1];             //@ order
    for (int i = 0; i < n; i++) {
      change(places, counts, lights, money, prices[i], 1);  //@ come
      if (i >= k) change(places, counts, lights, money, prices[i - k], -1);  //@ come go
      if (i >= k - 1) result[i - k + 1] = firstLights(lights, money, x);  //@ come ask
    }
    return result;                                   //@ end
  }

  static void change(Map<Integer, int[]> places, Map<Integer, Integer> counts,
      long[] lights, long[] money, int price, int by) {
    int old = counts.getOrDefault(price, 0);         //@ come
    counts.put(price, old + by);                     //@ come
    int[] mine = places.get(price);                  //@ come
    flip(lights, money, mine[old], -1, (long) price * old);  //@ come
    flip(lights, money, mine[old + by], 1, (long) price * (old + by));  //@ come
  }

  static void flip(long[] lights, long[] money, int place, int by, long worth) {
    for (; place > 0 && place < lights.length; place += place & -place) {  //@ come
      lights[place] += by;                           //@ come
      money[place] += by * worth;                    //@ come
    }
  }

  static long firstLights(long[] lights, long[] money, int x) {
    int place = 0;                                   //@ ask
    long left = x, sum = 0;                          //@ ask
    for (int step = 1 << 16; step > 0; step >>= 1) { //@ ask
      if (place + step < lights.length && lights[place + step] <= left) {  //@ ask
        place += step;                               //@ ask
        left -= lights[place];                       //@ ask
        sum += money[place];                         //@ ask
      }
    }
    return sum;                                      //@ ask
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> bestSellers(const vector<int>& prices, int k, int x) {
  int n = prices.size();                             //@ order
  unordered_map<int, vector<int>> places;            //@ order
  vector<pair<int, int>> cases;                      //@ order
  for (int price : prices) {                         //@ order
    vector<int>& mine = places[price];               //@ order
    if (mine.empty()) mine.push_back(0);             //@ order
    cases.push_back({-(int)mine.size(), price});     //@ order
    mine.push_back(0);                               //@ order
  }
  sort(cases.begin(), cases.end());                  //@ order
  for (int i = 0; i < n; i++) places[cases[i].second][-cases[i].first] = i + 1;  //@ order
  vector<long long> lights(n + 1, 0), money(n + 1, 0), result;  //@ order
  unordered_map<int, int> counts;                    //@ order

  auto flip = [&](int price, int many, int by) {
    int place = places[price][many];                 //@ come
    for (; place > 0 && place <= n; place += place & -place) {  //@ come
      lights[place] += by;                           //@ come
      money[place] += (long long)by * price * many;  //@ come
    }
  };
  auto change = [&](int price, int by) {
    int old = counts[price];                         //@ come
    counts[price] = old + by;                        //@ come
    flip(price, old, -1);                            //@ come
    flip(price, old + by, 1);                        //@ come
  };
  auto firstLights = [&]() {
    long long left = x, sum = 0;                     //@ ask
    int place = 0;                                   //@ ask
    for (int step = 1 << 16; step > 0; step >>= 1) { //@ ask
      if (place + step <= n && lights[place + step] <= left) {  //@ ask
        place += step;                               //@ ask
        left -= lights[place];                       //@ ask
        sum += money[place];                         //@ ask
      }
    }
    return sum;                                      //@ ask
  };

  for (int i = 0; i < n; i++) {
    change(prices[i], 1);                            //@ come
    if (i >= k) change(prices[i - k], -1);           //@ come go
    if (i >= k - 1) result.push_back(firstLights()); //@ come ask
  }
  return result;                                     //@ end
}
`,
      },
    },
    {
      id: 'two-shelves',
      name: 'Two shelves and a sum in step',
      time: 'O(n · log n)', space: 'O(n)',
      cost: 'Each sale is a change when it comes in and another one when it goes out. A change moves a few cards between two ordered groups, and each move costs about log n steps.',
      idea: [
        'Keep a card for each price in the window, with the number of its sales. The `x` best cards stand on the shelf “kept”, all others on the shelf “waiting”, and one number holds the sum of the first shelf.',
        'When the count of a price changes, take its card away from its shelf. Then put it on the kept shelf with the new count, and hand the weakest card of this shelf over to the waiting one. At last, while there is room on the kept shelf, take the strongest waiting card.',
        'Every card that comes to the kept shelf or leaves it changes the sum at once. Where no ordered set is at hand, a heap for each shelf will do: old cards stay in it, and are thrown away when they come to the top and are no longer true.',
      ],
      right: [
        'Before a change every kept card is better than every waiting one. Taking one card away does not change that. After the new card has joined the kept shelf, its weakest card goes over, so again all cards left there are better than all waiting ones, wherever the new card belongs.',
        'Now at most one place is free, and the strongest waiting card is the right one for it. If there are fewer cards than places, all are kept. So the kept shelf holds the best sellers after each change, and the sum follows every single move.',
      ],
      use: 'The way to keep for a border that moves: the largest x, the middle value, the cheapest half. It needs no knowledge of what comes later.',
      views: { prices: { type: 'row', label: 'price of each sale' }, kept: { type: 'map', label: 'kept: price, how often' }, waiting: { type: 'map', label: 'waiting: price, how often' }, sums: { type: 'row', label: 'sum for each window' } },
      *steps({ prices, k, x }) {
        const n = prices.length, done = []
        let before = []
        yield { at: 'begin', say: 'Both shelves are empty.', vars: { sum: 0 }, prices: { cells: prices }, kept: { pairs: [] }, waiting: { pairs: [] }, sums: answers(n, k, done) }
        for (let i = 0; i < n; i++) {
          for (const goes of i >= k ? [true, false] : [false]) {
            const first = i - k + 1, a = goes ? Math.max(0, first) : Math.max(0, first), b = goes ? i - 1 : i, price = goes ? prices[i - k] : prices[i]
            const pairs = ranked(prices.slice(a, b + 1)), kept = pairs.slice(0, x), waiting = pairs.slice(x), names = kept.map(([p]) => p), old = before.slice(0, x).map(([p]) => p), many = pairs.find(([p]) => p === price)?.[1] ?? 0
            const up = names.filter((p) => !old.includes(p)), down = old.filter((p) => !names.includes(p) && pairs.some(([q]) => q === p))
            // Does the card of this price, or another one, come from the waiting shelf at the end?
            const rest = before.filter(([p]) => p !== price), stay = old.filter((p) => p !== price), joined = many ? [...rest.filter(([p]) => stay.includes(p)), [price, many]].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, -1) : rest.filter(([p]) => stay.includes(p)), fill = joined.length < Math.min(x, pairs.length)
            const total = takings(kept), full = !goes && i >= k - 1
            if (full) done.push(total)
            const head = goes ? `The oldest sale, ${an(price)} ${price}, goes out. ${many ? `${price} is left ${timesOf(many)}.` : `No ${price} is left.`}` : `${an(price) === 'an' ? 'An' : 'A'} ${price} comes in and is there ${timesOf(many)}.`
            const move = up.length && down.length ? `${and(up)} moves up, and ${and(down)} has to wait.` : up.length ? (up[0] === price ? 'There is room, so it is kept.' : `${and(up)} moves up into the free place.`) : down.length ? `${and(down)} has to wait.` : names.includes(price) ? 'It stays where it is.' : many ? 'It has to wait.' : 'The kept ones stay.'
            yield { at: ['change', ...(goes ? ['go'] : []), ...(many ? ['join'] : []), ...(fill ? ['fill'] : []), ...(full ? ['note'] : [])], say: `${head} ${move}${full ? ` Note ${total}.` : ''}`, vars: { sum: total }, prices: sales(prices, a, b, goes ? { bad: [i - k], gone: range(0, i - k) } : { now: [i] }), kept: { pairs: kept, tone: { good: up, ...(names.includes(price) && !up.includes(price) ? { now: [price] } : {}) } }, waiting: { pairs: waiting, tone: { bad: down, ...(waiting.some(([p]) => p === price) && !down.includes(price) ? { now: [price] } : {}) } }, sums: answers(n, k, done) }
            before = pairs
          }
        }
        yield { at: 'end', say: 'Every window has its sum.', vars: {}, prices: { cells: prices }, kept: { pairs: [] }, waiting: { pairs: [] }, sums: answers(n, k, done) }
        return done
      },
      code: {
        python: `
from heapq import heappop, heappush

def best_sellers(prices, k, x):
    counts, chosen = {}, set()                       #@ begin
    kept, waiting = [], []  # weakest on top, strongest on top  #@ begin
    total, result = 0, []                            #@ begin

    def change(price, by):
        nonlocal total
        old = counts.get(price, 0)                   #@ change
        if price in chosen:                          #@ change
            chosen.remove(price)
            total -= old * price
        now = counts[price] = old + by               #@ change
        if now > 0:                                  #@ change
            chosen.add(price)                        #@ join
            total += now * price                     #@ join
            heappush(kept, (now, -price))            #@ join
            while True:  # skip cards that are no longer true  #@ join
                many, minus = heappop(kept)          #@ join
                if -minus in chosen and counts[-minus] == many:   #@ join
                    break                            #@ join
            chosen.remove(-minus)                    #@ join
            total += many * minus                    #@ join
            heappush(waiting, (-many, -minus))       #@ join
        while len(chosen) < x and waiting:
            minus, other = heappop(waiting)
            if other not in chosen and counts[other] == -minus:
                chosen.add(other)                    #@ fill
                total -= minus * other               #@ fill
                heappush(kept, (-minus, -other))     #@ fill

    for i, price in enumerate(prices):
        if i >= k:
            change(prices[i - k], -1)                #@ go
        change(price, 1)
        if i >= k - 1:
            result.append(total)                     #@ note
    return result                                    #@ end
`,
        js: `
class Heap {
  constructor(before) {
    this.before = before;
    this.list = [];
  }
  push(card) {
    const list = this.list;
    let i = list.push(card) - 1;
    while (i > 0 && this.before(card, list[(i - 1) >> 1])) {
      list[i] = list[(i - 1) >> 1];
      i = (i - 1) >> 1;
    }
    list[i] = card;
  }
  pop() {
    const list = this.list, top = list[0], card = list.pop();
    if (!list.length) return top;
    let i = 0;
    while (2 * i + 1 < list.length) {
      let child = 2 * i + 1;
      if (child + 1 < list.length && this.before(list[child + 1], list[child])) child++;
      if (!this.before(list[child], card)) break;
      list[i] = list[child];
      i = child;
    }
    list[i] = card;
    return top;
  }
}

function bestSellers(prices, k, x) {
  const better = (a, b) => (a[1] !== b[1] ? a[1] > b[1] : a[0] < b[0]);
  const kept = new Heap((a, b) => better(b, a)), waiting = new Heap(better);  //@ begin
  const counts = new Map(), chosen = new Set(), result = [];  //@ begin
  let sum = 0;                                       //@ begin

  const change = (price, by) => {
    const old = counts.get(price) || 0, now = old + by;  //@ change
    if (chosen.delete(price)) sum -= old * price;    //@ change
    counts.set(price, now);                          //@ change
    if (now > 0) {                                   //@ change
      chosen.add(price);                             //@ join
      sum += now * price;                            //@ join
      kept.push([price, now]);                       //@ join
      let card = kept.pop();                         //@ join
      // Skip cards that are no longer true
      while (!chosen.has(card[0]) || counts.get(card[0]) !== card[1]) card = kept.pop();  //@ join
      chosen.delete(card[0]);                        //@ join
      sum -= card[0] * card[1];                      //@ join
      waiting.push(card);                            //@ join
    }
    while (chosen.size < x && waiting.list.length) {
      const card = waiting.pop();
      if (chosen.has(card[0]) || counts.get(card[0]) !== card[1]) continue;
      chosen.add(card[0]);                           //@ fill
      sum += card[0] * card[1];                      //@ fill
      kept.push(card);                               //@ fill
    }
  };

  for (let i = 0; i < prices.length; i++) {
    if (i >= k) change(prices[i - k], -1);           //@ go
    change(prices[i], 1);
    if (i >= k - 1) result.push(sum);                //@ note
  }
  return result;                                     //@ end
}
`,
        java: `
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.TreeSet;

class Solution {
  static final Comparator<int[]> BEST_FIRST =
      (a, b) -> a[1] != b[1] ? Integer.compare(b[1], a[1]) : Integer.compare(a[0], b[0]);

  static class Shelves {
    final TreeSet<int[]> kept = new TreeSet<>(BEST_FIRST);
    final TreeSet<int[]> waiting = new TreeSet<>(BEST_FIRST);
    final Map<Integer, Integer> counts = new HashMap<>();
    final int x;
    long sum = 0;

    Shelves(int x) {
      this.x = x;
    }

    void change(int price, int by) {
      int old = counts.getOrDefault(price, 0), now = old + by; //@ change
      int[] card = {price, old};                     //@ change
      if (kept.remove(card)) sum -= (long) old * price; //@ change
      else waiting.remove(card);                     //@ change
      counts.put(price, now);                        //@ change
      if (now > 0) {                                 //@ change
        kept.add(new int[] {price, now});            //@ join
        sum += (long) now * price;                   //@ join
        int[] weakest = kept.pollLast();             //@ join
        sum -= (long) weakest[0] * weakest[1];       //@ join
        waiting.add(weakest);                        //@ join
      }
      while (kept.size() < x && !waiting.isEmpty()) {
        int[] strongest = waiting.pollFirst();       //@ fill
        kept.add(strongest);                         //@ fill
        sum += (long) strongest[0] * strongest[1];   //@ fill
      }
    }
  }

  static long[] bestSellers(int[] prices, int k, int x) {
    Shelves shelves = new Shelves(x);                //@ begin
    long[] result = new long[prices.length - k + 1]; //@ begin
    for (int i = 0; i < prices.length; i++) {
      if (i >= k) shelves.change(prices[i - k], -1); //@ go
      shelves.change(prices[i], 1);
      if (i >= k - 1) result[i - k + 1] = shelves.sum;  //@ note
    }
    return result;                                   //@ end
  }
}
`,
        cpp: `
#include <set>
#include <unordered_map>
#include <vector>
using namespace std;

vector<long long> bestSellers(const vector<int>& prices, int k, int x) {
  set<pair<int, int>> kept, waiting;  // (-sales, price): the best comes first  //@ begin
  unordered_map<int, int> counts;                    //@ begin
  vector<long long> result;                          //@ begin
  long long sum = 0;                                 //@ begin
  auto worth = [](pair<int, int> card) { return -(long long)card.first * card.second; };

  auto change = [&](int price, int by) {
    int old = counts[price], now = old + by;         //@ change
    if (kept.erase({-old, price})) sum -= (long long)old * price;  //@ change
    else waiting.erase({-old, price});               //@ change
    counts[price] = now;                             //@ change
    if (now > 0) {                                   //@ change
      kept.insert({-now, price});                    //@ join
      sum += (long long)now * price;                 //@ join
      pair<int, int> weakest = *kept.rbegin();       //@ join
      kept.erase(weakest);                           //@ join
      sum -= worth(weakest);                         //@ join
      waiting.insert(weakest);                       //@ join
    }
    while ((int)kept.size() < x && !waiting.empty()) {
      pair<int, int> strongest = *waiting.begin();   //@ fill
      waiting.erase(strongest);                      //@ fill
      kept.insert(strongest);                        //@ fill
      sum += worth(strongest);                       //@ fill
    }
  };

  for (int i = 0; i < (int)prices.size(); i++) {
    if (i >= k) change(prices[i - k], -1);           //@ go
    change(prices[i], 1);
    if (i >= k - 1) result.push_back(sum);           //@ note
  }
  return result;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts the higher price first',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  for (let i = 0; i < prices.length; i++) {
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (i >= k) {
      const left = counts.get(prices[i - k]) - 1;
      if (left) counts.set(prices[i - k], left);
      else counts.delete(prices[i - k]);
    }
    if (i < k - 1) continue;
    const order = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    result.push(order.slice(0, x).reduce((sum, [price, many]) => sum + price * many, 0));
  }
  return result;
}
`,
    },
    {
      name: 'Keeps what brought in most',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  for (let i = 0; i < prices.length; i++) {
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (i >= k) {
      const left = counts.get(prices[i - k]) - 1;
      if (left) counts.set(prices[i - k], left);
      else counts.delete(prices[i - k]);
    }
    if (i < k - 1) continue;
    const order = [...counts].map(([price, many]) => price * many).sort((a, b) => b - a);
    result.push(order.slice(0, x).reduce((sum, money) => sum + money, 0));
  }
  return result;
}
`,
    },
    {
      name: 'Counts each price once',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  for (let i = 0; i < prices.length; i++) {
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (i >= k) {
      const left = counts.get(prices[i - k]) - 1;
      if (left) counts.set(prices[i - k], left);
      else counts.delete(prices[i - k]);
    }
    if (i < k - 1) continue;
    const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    result.push(order.slice(0, x).reduce((sum, [price]) => sum + price, 0));
  }
  return result;
}
`,
    },
    {
      name: 'Wants x different prices',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  for (let i = 0; i < prices.length; i++) {
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (i >= k) {
      const left = counts.get(prices[i - k]) - 1;
      if (left) counts.set(prices[i - k], left);
      else counts.delete(prices[i - k]);
    }
    if (i < k - 1) continue;
    const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    result.push(order.length < x ? 0 : order.slice(0, x).reduce((sum, [price, many]) => sum + price * many, 0));
  }
  return result;
}
`,
    },
    {
      name: 'Forgets to take old sales out',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  for (let i = 0; i < prices.length; i++) {
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (i < k - 1) continue;
    const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    result.push(order.slice(0, x).reduce((sum, [price, many]) => sum + price * many, 0));
  }
  return result;
}
`,
    },
    {
      name: 'Moves prices up only when they are sold',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  let kept = [];
  const order = (a, b) => counts.get(b) - counts.get(a) || a - b;
  for (let i = 0; i < prices.length; i++) {
    if (i >= k) {
      counts.set(prices[i - k], counts.get(prices[i - k]) - 1);
      kept = kept.filter((price) => counts.get(price) > 0);
    }
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (!kept.includes(prices[i])) kept.push(prices[i]);
    kept.sort(order);
    if (kept.length > x) kept.pop();
    if (i >= k - 1) result.push(kept.reduce((sum, price) => sum + price * counts.get(price), 0));
  }
  return result;
}
`,
    },
    {
      name: 'Counts in 32 bits',
      js: `
function bestSellers(prices, k, x) {
  const result = [], counts = new Map();
  for (let i = 0; i < prices.length; i++) {
    counts.set(prices[i], (counts.get(prices[i]) || 0) + 1);
    if (i >= k) {
      const left = counts.get(prices[i - k]) - 1;
      if (left) counts.set(prices[i - k], left);
      else counts.delete(prices[i - k]);
    }
    if (i < k - 1) continue;
    const order = [...counts].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    result.push(order.slice(0, x).reduce((sum, [price, many]) => (sum + price * many) | 0, 0));
  }
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'The wrong one among equals', text: 'The order has two parts that point in different directions: the larger count first, but the lower price first. Whoever sorts both parts downwards gets other best sellers as soon as two prices are sold equally often.', wrong: 'Puts the higher price first', shows: { prices: [9, 1, 5, 7], k: 4, x: 2 } },
    { title: 'Looking only at the price that is sold', text: 'A price can become a best seller without being sold, because another one loses a sale. So after each sale that goes out, the strongest waiting price has to be looked at too.', wrong: 'Moves prices up only when they are sold', shows: { prices: [3, 3, 8, 8, 5], k: 4, x: 1 } },
    { title: 'Changing the count first', text: 'The place of a card on its shelf depends on its count. If you change the count while the card is still there, it can no longer be found, or it stands in the wrong place. Take it out with the old count, and put it in with the new one.' },
    { title: 'Insisting on x prices', text: 'With fewer than x prices in the window all of them are kept. The loop that fills up the shelf has to stop when nobody is waiting.', wrong: 'Wants x different prices', shows: { prices: [4, 4, 4, 6, 4], k: 3, x: 3 } },
  ],
  questions: [
    { q: 'Why hand the weakest card over each time, even if there is room?', a: 'It saves cases. The new card may belong on either shelf, and after this step the two shelves are in order for sure. If there is room, the strongest waiting card comes back at once, often the same one.' },
    { q: 'How do the heaps know that a card is out of date?', a: 'A card in a heap carries its count. When it comes to the top, compare it with the count the price has now and with the shelf it is on. If either is different, throw the card away. Each card is thrown away once at most.' },
    { q: 'Do I need both shelves?', a: 'With one ordered set of all cards the border would have to be found anew for every window, by walking over x cards. The second shelf keeps the border itself at hand, and with it the sum.' },
    { q: 'What if only the number of best sellers matters, not the money?', a: 'Then it is the smaller one of x and the number of different prices in the window, and counting the kinds is enough.' },
  ],
  related: ['k-most-frequent-values', 'cost-to-even-out-every-window', 'most-frequent-value-in-every-window', 'middle-of-every-window', 'different-values-in-every-window'],
}
