const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const priceOf = (metres, rents) => metres.map((m, i) => Math.ceil(rents[i] / m))
// A heap of field numbers with the largest field on top
function sink(heap, size, i) {
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && size(heap[kid]) > size(heap[first])) first = kid
    if (first === i) return
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
function add(heap, size, x) {
  let i = heap.push(x) - 1
  for (; i > 0 && size(heap[i]) > size(heap[(i - 1) >> 1]); i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
  return i
}
function takeTop(heap, size) {
  const top = heap[0], last = heap.pop()
  if (heap.length) { heap[0] = last; sink(heap, size, 0) }
  return top
}

export default {
  rank: 11015,
  title: 'Rent k fields at one price per metre',
  also: ['minimum cost to hire k workers', 'same ratio for a whole group', 'k smallest while a limit grows', 'sort by ratio with a max heap'],
  level: 'hard',
  sections: ['sorting', 'greedy'],
  parts: { heaps: 'greedy', greedy: 'sort-and-pair' },
  tags: ['heap', 'greedy', 'sorting'],
  topics: ['heaps'],
  about: 'A festival rents k meadows and has to pay all farmers the same price per square metre. Which ones cost the least together?',

  task: [
    'A festival needs exactly `k` meadows for its tents. Meadow `i` has `metres[i]` square metres, and its farmer wants at least `rents[i]` euros for it.',
    'To be fair, the festival pays **one** price per square metre, in whole euros, and it is the same for all meadows it takes. So a large meadow brings in more than a small one. No farmer whose meadow is taken may get less than he asked for, but he may get more.',
    'Choose the price and the meadows so that the rent of all `k` together is as low as possible, and return this sum.',
  ],
  call: {
    name: 'lowestRent',
    takes: {
      metres: { type: 'int[]', label: 'Square metres', min: 1, max: 10000, least: 1, upTo: 200000, most: 8 },
      rents: { type: 'int[]', label: 'Least rent in euros', min: 1, max: 1000000, least: 1, upTo: 200000, most: 8 },
      k: { type: 'int', label: 'Meadows needed', min: 1, max: 200000 },
    },
    gives: 'long',
    valid({ metres, rents, k }) {
      if (metres.length !== rents.length) return 'Each meadow needs its square metres and its rent.'
      return k > metres.length ? 'The festival cannot take more meadows than there are.' : undefined
    },
  },
  examples: [
    { in: { metres: [20, 50, 10, 30, 40], rents: [97, 150, 85, 88, 160], k: 3 }, out: 450, why: 'At 5 euros per square metre the meadows with 20, 30 and 40 square metres cost 100, 150 and 200 euros. All three farmers get what they asked for or more. At 4 euros the first one would refuse.' },
    { in: { metres: [7, 4], rents: [30, 30], k: 1 }, out: 32, why: 'The small meadow needs 8 euros per square metre and the large one only 5. Still 4 times 8 is less than 7 times 5.' },
    { in: { metres: [12, 12, 12], rents: [12, 24, 50], k: 3 }, out: 180, why: 'All three are needed, so the last farmer decides. He wants 50 euros for 12 square metres, which takes a price of 5 euros for everybody.' },
  ],
  limits: [
    { is: '1 to 200,000 meadows', so: 'Trying each price and sorting the meadows afresh for it would take days.' },
    { is: '1 to 10,000 square metres and 1 to 1,000,000 euros each', so: 'The sum can come close to 2,000,000,000,000,000 and does not fit into 32 bits.' },
    { is: '`k` between 1 and the number of meadows' },
  ],
  hints: [
    'From which price on does a single farmer agree? Work out this number for each meadow. Mind that only whole euros count.',
    'Suppose the price is fixed. Which farmers agree, and which `k` of their meadows do you take?',
    'Now let the price rise from one farmer to the next. With each step one more meadow can be chosen. What happens to your `k` smallest ones, and which of them has to go?',
  ],
  asks: {
    views: { fields: { type: 'grid', label: 'meadows' } },
    *steps({ metres, rents, k }) {
      const n = metres.length, all = range(0, n), column = (is) => is.flatMap((i) => [[0, i], [1, i], [2, i]])
      const draw = (say, price, tone) => ({ say, fields: { rows: [metres, rents, price ? metres.map((m) => m * price) : Array(n).fill('')], left: ['m²', 'asks', 'gets'], tone } })
      yield draw(`Each column is a meadow: its size, and the rent its farmer asks for. The festival needs ${k} of them.`, 0, {})
      const yes = (p) => all.filter((i) => metres[i] * p >= rents[i])
      yield draw('At a price of 3 euros per square metre only two farmers get enough. That is one too few.', 3, { pair: column(yes(3)), bad: all.filter((i) => !yes(3).includes(i)).map((i) => [2, i]) })
      yield draw('At 4 euros three agree. Their meadows cost 200 + 120 + 160 = 480 euros.', 4, { pair: column(yes(4)), bad: all.filter((i) => !yes(4).includes(i)).map((i) => [2, i]) })
      yield draw('At 5 euros the first farmer agrees too. Now 20, 30 and 40 square metres are enough, for 100 + 150 + 200 = 450 euros.', 5, { good: column([0, 3, 4]), bad: [[2, 2]] })
      yield draw('At 9 euros all agree. But even the three smallest cost 90 + 180 + 270 = 540 euros. So 450 is the answer.', 9, { pair: column([0, 2, 3]) })
    },
  },
  hidden: [
    { name: 'One meadow', in: { metres: [6], rents: [20], k: 1 }, breaks: 'Taking 20 euros, or a price of 3. Only whole euros per square metre count, and 3 would be too little.', catches: ['Rounds the price down', 'Calculates with parts of a euro', 'Pays each farmer what he asks for'] },
    { name: 'The price comes out even', in: { metres: [5, 8], rents: [20, 32], k: 2 }, breaks: 'Adding one euro although the division has no rest. 4 euros are exactly enough for both.', catches: ['Adds a euro even without a rest'] },
    { name: 'The smallest meadow is dear', in: { metres: [1, 10, 10], rents: [100, 20, 20], k: 2 }, breaks: 'Taking the smallest meadows. The farmer with 1 square metre would drive the price up to 100 euros.', catches: ['Takes the k smallest meadows'] },
    { name: 'The cheapest price is for a giant', in: { metres: [100, 5, 5], rents: [100, 10, 15], k: 2 }, breaks: 'Taking the meadows with the lowest prices. The large one costs 200 euros, and the two small ones together 30.', catches: ['Takes the k lowest prices'] },
    { name: 'A low rent for very little', in: { metres: [1, 9, 11], rents: [12, 18, 22], k: 2 }, breaks: 'Taking the two lowest rents. 12 euros for one square metre are a high price, and all others would get it too.', catches: ['Takes the k lowest rents', 'Pays each farmer what he asks for'] },
    { name: 'All of them', in: { metres: [3, 8, 2, 6], rents: [10, 10, 9, 10], k: 4 }, breaks: 'Comparing before all `k` meadows are there, or never, because nothing is ever dropped.', catches: ['Calculates with parts of a euro'] },
    { name: 'All at the same price', in: { metres: [30, 10, 20, 40], rents: [60, 20, 40, 80], k: 2 }, breaks: 'Looking at a price once only. At 2 euros four farmers agree, and the two smallest meadows are not the first ones.', catches: ['Takes the k lowest prices', 'Adds a euro even without a rest'] },
    { name: 'More than 32 bits', in: { metres: [1, 10000], rents: [1000000, 10000], k: 2 }, breaks: 'Multiplying in 32 bits. A price of a million for 10,001 square metres is ten billion.', catches: ['Calculates in 32 bits'] },
    { name: 'Middle size, by chance', size: 1200, make: 'random', breaks: 'Anything that is right only for a handful of meadows. Here two different ways are compared.', catches: ['Takes the k lowest prices', 'Takes the k smallest meadows', 'Takes the k lowest rents', 'Rounds the price down'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Sorting the meadows again for every price. There are 200,000 farmers and thousands of prices.', catches: ['every-price-afresh', 'Calculates in 32 bits'] },
    { name: 'Largest size, each new one is smaller', size: 200000, make: 'worst', breaks: 'Moving up a sorted list for each new meadow. Every farmer who agrees brings a smaller meadow than all before him.', catches: ['every-price-afresh'] },
    { name: 'Largest size, all are needed', size: 200000, make: (r, n) => ({ metres: range(0, n).map((i) => (i === n >> 1 ? 1 : 10000)), rents: Array(n).fill(1000000), k: n }), want: ({ metres }) => 1000000 * (10000 * (metres.length - 1) + 1), breaks: 'A sum in 32 bits. One farmer with a single square metre asks for a million, and now all get that price.', catches: ['every-price-afresh', 'Calculates in 32 bits'] },
  ],
  random(r, n = r.int(1, 7)) {
    const big = n > 8, metres = r.ints(n, 1, big ? 10000 : r.pick([6, 20]))
    return { metres, rents: metres.map((m) => Math.min(1000000, Math.max(1, m * r.int(1, big ? 90 : 9) - r.int(0, m - 1)))), k: big ? Math.max(1, Math.floor(n / 3)) : r.int(1, n) }
  },
  worst(n) {
    const metres = range(0, n).map((i) => 10000 - Math.floor((i * 9999) / n))
    return { metres, rents: metres.map((m, i) => m * (1 + Math.floor((i * 99) / n))), k: Math.max(1, n >> 1) }
  },

  approaches: [
    {
      id: 'every-price-afresh',
      name: 'Start afresh for every price',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For each of the n prices all meadows are looked at, and those that agree are sorted. With 200,000 meadows that alone is 40 billion looks.',
      idea: [
        'Each farmer agrees from a certain price on: his rent divided by his square metres, rounded up to whole euros.',
        'Try each of these prices. Collect the meadows whose farmers agree, sort them by size and take the `k` smallest. At a fixed price small meadows are cheap ones. If fewer than `k` agree, this price is too low.',
      ],
      right: 'Take the best choice there is, with its price. Lower the price until one of the chosen farmers would just refuse. The rent does not get higher, and now the price belongs to one of the farmers. So it is enough to try those. For a fixed price the rent only depends on the square metres, and the `k` smallest have the fewest.',
      use: 'To check a faster way on small inputs. It follows the task and is hard to get wrong.',
      views: { fields: { type: 'grid', label: 'meadows: size, and from which price on' } },
      *steps({ metres, rents, k }) {
        const prices = priceOf(metres, rents), n = metres.length, left = ['m²', 'from'], column = (is) => is.flatMap((i) => [[0, i], [1, i]])
        let best = Infinity
        yield { at: 'prices', say: `The price from which each farmer agrees: rent divided by size, rounded up. For the first one that is ${rents[0]} / ${metres[0]}, so ${prices[0]}.`, vars: {}, fields: { rows: [metres, prices], left, tone: { pair: range(0, n).map((i) => [1, i]) } } }
        for (const [i, price] of prices.entries()) {
          const yes = range(0, n).filter((x) => prices[x] <= price), no = range(0, n).filter((x) => prices[x] > price)
          const pick = [...yes].sort((a, b) => metres[a] - metres[b] || a - b).slice(0, k), full = yes.length >= k, rent = price * sum(pick.map((x) => metres[x])), old = best
          if (full) best = Math.min(best, rent)
          yield { at: ['collect', ...(full ? ['compare'] : [])], say: full ? `Price ${price}: ${yes.length === n ? 'all agree' : `${yes.length} agree`}. The smallest ${k === 1 ? 'has' : `${k} have`} ${listed(pick.map((x) => metres[x]))} m², so ${price} times ${sum(pick.map((x) => metres[x]))} is ${rent}${rent < old ? '. That is the lowest so far' : ''}.` : `Price ${price}: only ${yes.length} ${yes.length === 1 ? 'farmer agrees' : 'farmers agree'}, and ${k} are needed.`, vars: { price, ...(best < Infinity ? { best } : {}) }, fields: { rows: [metres, prices], left, tone: { now: [[1, i]], ...(full ? { good: column(pick).filter(([r, c]) => !(r === 1 && c === i)) } : { pair: column(yes).filter(([r, c]) => !(r === 1 && c === i)) }), gone: column(no) } } }
        }
        yield { at: 'end', say: `All prices are tried. The lowest rent is ${best} euros.`, vars: { best }, fields: { rows: [metres, prices], left } }
        return best
      },
      code: {
        python: `
def lowest_rent(metres, rents, k):
    prices = [-(-rent // size) for size, rent in zip(metres, rents)]   #@ prices
    best = float('inf')
    for price in prices:
        sizes = [metres[i] for i in range(len(metres)) if prices[i] <= price]   #@ collect
        sizes.sort()                                     #@ collect
        if len(sizes) >= k:                              #@ collect
            best = min(best, price * sum(sizes[:k]))     #@ compare
    return best                                          #@ end
`,
        js: `
function lowestRent(metres, rents, k) {
  const prices = metres.map((size, i) => Math.ceil(rents[i] / size));   //@ prices
  let best = Infinity;
  for (const price of prices) {
    const sizes = metres.filter((size, i) => prices[i] <= price);   //@ collect
    sizes.sort((a, b) => a - b);                         //@ collect
    if (sizes.length >= k) {                             //@ collect
      const total = sizes.slice(0, k).reduce((sum, size) => sum + size, 0);   //@ compare
      best = Math.min(best, price * total);              //@ compare
    }
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long lowestRent(int[] metres, int[] rents, int k) {
    int n = metres.length;
    int[] prices = new int[n], sizes = new int[n];
    for (int i = 0; i < n; i++) prices[i] = (rents[i] + metres[i] - 1) / metres[i];   //@ prices
    long best = Long.MAX_VALUE;
    for (int price : prices) {
      int count = 0;                                     //@ collect
      for (int i = 0; i < n; i++) {                      //@ collect
        if (prices[i] <= price) sizes[count++] = metres[i];   //@ collect
      }
      Arrays.sort(sizes, 0, count);                      //@ collect
      if (count >= k) {                                  //@ collect
        long total = 0;                                  //@ compare
        for (int i = 0; i < k; i++) total += sizes[i];   //@ compare
        best = Math.min(best, price * total);            //@ compare
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long lowestRent(const vector<int>& metres, const vector<int>& rents, int k) {
  int n = metres.size();
  vector<int> prices(n);
  for (int i = 0; i < n; i++) prices[i] = (rents[i] + metres[i] - 1) / metres[i];   //@ prices
  long long best = LLONG_MAX;
  for (int price : prices) {
    vector<int> sizes;                                   //@ collect
    for (int i = 0; i < n; i++) {                        //@ collect
      if (prices[i] <= price) sizes.push_back(metres[i]);   //@ collect
    }
    sort(sizes.begin(), sizes.end());                    //@ collect
    if ((int)sizes.size() >= k) {                        //@ collect
      long long total = 0;                               //@ compare
      for (int i = 0; i < k; i++) total += sizes[i];     //@ compare
      best = min(best, price * total);                   //@ compare
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'raise-the-price',
      name: 'Raise the price and keep the k smallest',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 200,000 meadows by price takes about 3.5 million comparisons. Then each one goes into the heap once and out of it at most once, through up to 18 levels.',
      idea: [
        'Sort the meadows by the price from which their farmers agree, and let the price rise. Then nobody who has agreed ever refuses again. With each step one more meadow is added to the choice.',
        'You always want the `k` smallest of the choice. Keep them in a heap with the **largest** on top, together with the sum of their square metres. When a new one comes in and there are more than `k`, the largest leaves for good.',
        'Whenever there are `k` of them, price times sum is a possible rent. The lowest of these is the answer.',
      ],
      right: 'A meadow that leaves the heap is larger than `k` others which stay available at every higher price. So it is never needed again, and the heap always holds the `k` smallest of all that agree. That makes the rent at each price as low as it can be. And the best price is one at which some farmer just agrees: if it were higher, it could be lowered without losing anybody.',
      use: 'When a limit rises step by step, more and more things become allowed, and you want the best k of them each time.',
      views: { fields: { type: 'grid', label: 'sorted by the price they need' }, heap: { type: 'heap', label: 'smallest meadows, largest of them on top' } },
      *steps({ metres, rents, k }) {
        const prices = priceOf(metres, rents), n = metres.length, order = range(0, n).sort((a, b) => prices[a] - prices[b] || a - b), left = ['m²', 'from']
        const rows = [order.map((i) => metres[i]), order.map((i) => prices[i])], heap = [], size = (x) => metres[order[x]]
        const column = (xs) => xs.flatMap((x) => [[0, x], [1, x]])
        let best = Infinity, total = 0
        yield { at: [], say: `For each meadow work out the price from which its farmer agrees. Rent divided by size, rounded up to whole euros.`, vars: {}, fields: { rows: [metres, prices], left, tone: { pair: range(0, n).map((i) => [1, i]) } }, heap: { cells: [] } }
        yield { at: 'sort', say: 'Sort the meadows by this price. If it rises, they agree one after the other, from left to right.', vars: {}, fields: { rows, left }, heap: { cells: [] } }
        for (const [x, i] of order.entries()) {
          const price = prices[i], place = add(heap, size, x)
          total += metres[i]
          yield { at: 'add', say: `Price ${price}: the meadow with ${metres[i]} m² can be chosen. Together ${total} m²${heap.length < k ? `, but only ${heap.length} of ${k} meadows` : ''}.`, vars: { price, total, ...(best < Infinity ? { best } : {}) }, fields: { rows, left, tone: { now: column([x]), pair: column(heap.filter((y) => y !== x)), gone: column(range(0, x).filter((y) => !heap.includes(y))) } }, heap: { cells: heap.map(size), tone: { now: [place] } } }
          if (heap.length > k) {
            const out = takeTop(heap, size)
            total -= size(out)
            yield { at: 'drop', say: `That is one too many. The largest, ${size(out)} m², leaves. ${out === x ? 'It was the new one.' : `${total} m² are left.`}`, vars: { price, total, ...(best < Infinity ? { best } : {}) }, fields: { rows, left, tone: { bad: column([out]), pair: column(heap), gone: column(range(0, x).filter((y) => !heap.includes(y) && y !== out)) } }, heap: { cells: heap.map(size) } }
          }
          if (heap.length === k) {
            const rent = price * total, better = rent < best
            best = Math.min(best, rent)
            yield { at: 'compare', say: `${price} euros for ${total} m² make ${rent} euros. ${better ? 'That is the lowest rent so far.' : `The lowest is still ${best}.`}`, vars: { price, total, best }, fields: { rows, left, tone: { [better ? 'good' : 'pair']: column(heap), gone: column(range(0, x + 1).filter((y) => !heap.includes(y))) } }, heap: { cells: heap.map(size), tone: better ? { good: range(0, k) } : {} } }
          }
        }
        yield { at: 'end', say: `Everybody has agreed by now. The lowest rent was ${best} euros.`, vars: { best }, fields: { rows, left }, heap: { cells: heap.map(size) } }
        return best
      },
      code: {
        python: `
from heapq import heappop, heappush

def lowest_rent(metres, rents, k):
    fields = sorted((-(-rent // size), size) for size, rent in zip(metres, rents))   #@ sort
    heap, total, best = [], 0, float('inf')
    for price, size in fields:
        heappush(heap, -size)                            #@ add
        total += size                                    #@ add
        if len(heap) > k:
            total += heappop(heap)                       #@ drop
        if len(heap) == k:
            best = min(best, price * total)              #@ compare
    return best                                          #@ end
`,
        js: `
function lowestRent(metres, rents, k) {
  const fields = metres.map((size, i) => [Math.ceil(rents[i] / size), size]);   //@ sort
  fields.sort((a, b) => a[0] - b[0]);                    //@ sort
  const heap = [];
  let total = 0, best = Infinity;
  for (const [price, size] of fields) {
    add(heap, size);                                     //@ add
    total += size;                                       //@ add
    if (heap.length > k) {
      total -= takeLargest(heap);                        //@ drop
    }
    if (heap.length === k) {
      best = Math.min(best, price * total);              //@ compare
    }
  }
  return best;                                           //@ end
}

function add(heap, size) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] < size) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = size;
}

function takeLargest(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= last) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long lowestRent(int[] metres, int[] rents, int k) {
    int n = metres.length;
    int[][] fields = new int[n][];
    for (int i = 0; i < n; i++) {                        //@ sort
      int price = (rents[i] + metres[i] - 1) / metres[i];   //@ sort
      fields[i] = new int[] {price, metres[i]};          //@ sort
    }
    Arrays.sort(fields, (a, b) -> a[0] - b[0]);          //@ sort
    PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());
    long total = 0, best = Long.MAX_VALUE;
    for (int[] field : fields) {
      heap.add(field[1]);                                //@ add
      total += field[1];                                 //@ add
      if (heap.size() > k) {
        total -= heap.poll();                            //@ drop
      }
      if (heap.size() == k) {
        best = Math.min(best, field[0] * total);         //@ compare
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long lowestRent(const vector<int>& metres, const vector<int>& rents, int k) {
  vector<pair<int, int>> fields;
  for (int i = 0; i < (int)metres.size(); i++) {         //@ sort
    int price = (rents[i] + metres[i] - 1) / metres[i];  //@ sort
    fields.push_back({price, metres[i]});                //@ sort
  }
  sort(fields.begin(), fields.end());                    //@ sort
  priority_queue<int> heap;
  long long total = 0, best = LLONG_MAX;
  for (auto [price, size] : fields) {
    heap.push(size);                                     //@ add
    total += size;                                       //@ add
    if ((int)heap.size() > k) {
      total -= heap.top();                               //@ drop
      heap.pop();                                        //@ drop
    }
    if ((int)heap.size() == k) {
      best = min(best, price * total);                   //@ compare
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the k lowest prices',
      js: `
function lowestRent(metres, rents, k) {
  const fields = metres.map((size, i) => [Math.ceil(rents[i] / size), size]);
  fields.sort((a, b) => a[0] - b[0]);
  const taken = fields.slice(0, k);
  return taken[k - 1][0] * taken.reduce((sum, field) => sum + field[1], 0);
}
`,
    },
    {
      name: 'Takes the k smallest meadows',
      js: `
function lowestRent(metres, rents, k) {
  const fields = metres.map((size, i) => [Math.ceil(rents[i] / size), size]);
  fields.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  let price = 0, total = 0;
  for (const field of fields.slice(0, k)) { price = Math.max(price, field[0]); total += field[1]; }
  return price * total;
}
`,
    },
    {
      name: 'Takes the k lowest rents',
      js: `
function lowestRent(metres, rents, k) {
  const fields = metres.map((size, i) => [rents[i], size]);
  fields.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let price = 0, total = 0;
  for (const [rent, size] of fields.slice(0, k)) { price = Math.max(price, Math.ceil(rent / size)); total += size; }
  return price * total;
}
`,
    },
    {
      name: 'Pays each farmer what he asks for',
      js: `
function lowestRent(metres, rents, k) {
  return [...rents].sort((a, b) => a - b).slice(0, k).reduce((sum, rent) => sum + rent, 0);
}
`,
    },
    ...[
      ['Rounds the price down', 'Math.floor(rents[i] / size)'],
      ['Adds a euro even without a rest', 'Math.floor(rents[i] / size) + 1'],
      ['Calculates with parts of a euro', 'rents[i] / size', 'price * total', 'Math.ceil(best - 1e-9)'],
      ['Calculates in 32 bits', 'Math.ceil(rents[i] / size)', 'Math.imul(price, total)'],
    ].map(([name, price, rent = 'price * total', end = 'best']) => ({
      name,
      js: `
function lowestRent(metres, rents, k) {
  const fields = metres.map((size, i) => [${price}, size]);
  fields.sort((a, b) => a[0] - b[0]);
  const heap = [];
  let total = 0, best = Infinity;
  for (const [price, size] of fields) {
    add(heap, size);
    total += size;
    if (heap.length > k) total -= takeLargest(heap);
    if (heap.length === k) best = Math.min(best, ${rent});
  }
  return ${end};
}

function add(heap, size) {
  let i = heap.length;
  while (i > 0 && heap[(i - 1) >> 1] < size) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = size;
}

function takeLargest(heap) {
  const top = heap[0], last = heap.pop();
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= last) break;
    heap[i] = heap[child];
    i = child;
  }
  if (heap.length > 0) heap[i] = last;
  return top;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Taking the lowest prices', text: 'A farmer with a low price per square metre can have a huge meadow, and you pay for all of it. A higher price for small meadows is often less money in the end.', wrong: 'Takes the k lowest prices', shows: { metres: [100, 5, 5], rents: [100, 10, 15], k: 2 } },
    { title: 'Taking the lowest rents', text: 'What a farmer asks for is not what he gets. If he wants 12 euros for a single square metre, all others get 12 euros per square metre as well.', wrong: 'Takes the k lowest rents', shows: { metres: [1, 9, 11], rents: [12, 18, 22], k: 2 } },
    { title: 'Rounding in the wrong direction', text: '88 euros for 30 square metres are 2.93 per square metre. At 2 euros the farmer gets 60 and says no. So round up, but only if there is a rest. In whole numbers that is `(rent + size - 1) / size`.', wrong: 'Rounds the price down', shows: { metres: [6], rents: [20], k: 1 } },
    { title: 'The heap the wrong way round', text: 'You want to keep the small meadows, so the large ones have to be at hand to be thrown out. In Python and Java the top of a heap is the smallest, so turn the order round.' },
  ],
  questions: [
    { q: 'What if the new meadow is the one that leaves at once?', a: 'Then the `k` meadows are the same as before, only at a higher price. That cannot be lower than what you had, so comparing it does no harm. An extra check is not needed.' },
    { q: 'What changes if the price may have cents, or any fraction?', a: 'Nothing in the idea. The price of a farmer is then the exact quotient. Compare two of them by multiplying crosswise, so that no digits get lost, and divide only once at the end.' },
    { q: 'Several farmers agree from the same price on. Does their order matter?', a: 'No. In between, the heap may not hold the best `k` for this price yet, so some of the rents are too high. After the last one of them it does, and only the lowest rent counts.' },
    { q: 'Can I see which meadows to take?', a: 'Remember the price of the best rent. Then go through all meadows that agree at this price, and take the `k` smallest. That is one more walk and no change to the main loop.' },
  ],
  related: ['grow-the-budget-with-the-best-projects', 'k-points-closest-to-the-origin', 'courses-before-their-deadline', 'which-server-takes-the-task', 'k-th-largest-in-a-stream'],
}
