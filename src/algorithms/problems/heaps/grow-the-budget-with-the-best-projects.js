const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const countOf = (n) => `${n} ${n === 1 ? 'order' : 'orders'}`
const byNeed = (orders) => [...orders].sort((a, b) => a[0] - b[0])
// The money at the end, only to know how long the scale has to be
function moneyAtTheEnd(money, k, orders) {
  const left = [...orders]
  for (let round = 0; round < k; round++) {
    let best = -1
    left.forEach(([need, gain], i) => { if (need <= money && (best < 0 || gain > left[best][1])) best = i })
    if (best < 0) break
    money += left[best][1]
    left.splice(best, 1)
  }
  return money
}
// Two rows, need above gain, one column for each order
const table = (orders, tone = {}) => ({ rows: [orders.map(([need]) => need), orders.map(([, gain]) => gain)], left: ['need', 'gain'], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((i) => [[0, i], [1, i]])])) })
const purse = (orders, money, end) => { const needs = [...new Set(orders.map(([need]) => need))]; return { from: 0, to: Math.max(10, end, ...needs), points: needs, at: { money }, span: { 'in reach': [0, money] }, tone: { pair: needs.filter((x) => x <= money) } } }
const above = (a, b) => a > b
function put(heap, x) {
  let i = heap.push(x) - 1
  while (i && above(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && above(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 560,
  title: 'Grow the budget with the best projects',
  known: ['greedy choice'],
  also: ['maximize capital', 'pick projects with limited capital', 'initial public offering'],
  level: 'hard',
  sections: ['greedy'],
  tags: ['heap', 'greedy', 'sorting'],
  topics: ['heaps', 'greedy-knapsack'],
  about: 'Each project needs a minimum budget and adds a profit. Take on at most k, one after the other, to end with the most money.',

  task: [
    'A carpenter starts with `money` in the till and may take on at most `k` orders this year, one after the other. For order i he has to have at least `orders[i][0]` in the till, his **need**, to buy the wood. When it is done, the customer pays the wood and something on top, his **gain** `orders[i][1]`.',
    'So the need is never spent, it only has to be there, and each order makes the till fuller by its gain. Every order can be done once. Return the most money he can have at the end. Fewer than k orders are allowed.',
  ],
  call: {
    name: 'mostMoney',
    takes: {
      money: { type: 'int', label: 'Money at the start', min: 0, max: 1000000, most: 9999 },
      k: { type: 'int', label: 'Orders at most', min: 0, max: 20000, most: 9 },
      orders: { type: 'int[][]', label: 'Need and gain of each order', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 },
    },
    gives: 'int',
    valid({ orders }) {
      const odd = orders.findIndex((o) => o.length !== 2), high = orders.findIndex((o) => o[1] > 10000)
      if (odd >= 0) return `Order ${odd} has to be two numbers, need and gain.`
      return high >= 0 ? `Order ${high} brings a gain of ${orders[high][1]}. At most 10,000 are allowed.` : undefined
    },
  },
  examples: [
    { in: { money: 2, k: 3, orders: [[5, 4], [0, 1], [9, 9], [2, 3], [12, 10], [3, 2]] }, out: 18, why: 'First the order with gain 3, then the till holds 5. Then gain 4, that makes 9, and with 9 the order with gain 9 is in reach: 18.' },
    { in: { money: 1, k: 5, orders: [[4, 9], [1, 1], [1, 2]] }, out: 13, why: 'The gain of 1 looks small, but without it the till stays at 3 and the order that needs 4 is out of reach.' },
    { in: { money: 3, k: 2, orders: [[4, 50], [5, 60]] }, out: 3, why: 'For both orders the money is missing. So nothing can be done, and the till keeps its 3.' },
  ],
  limits: [
    { is: '0 to 20,000 orders, and k up to 20,000', so: 'Looking through all orders before each choice can take 400 million steps.' },
    { is: 'Money at the start and needs from 0 to 1,000,000', so: 'An order may need nothing at all, and the till may be empty at the start.', met: ({ money, orders }) => money === 1000000 && orders.some(([need]) => need === 1000000) },
    { is: 'Gains from 0 to 10,000', so: 'The till never gets emptier. That is what makes a quick way possible.', met: ({ orders }) => orders.some(([, gain]) => gain === 10000) && orders.some(([, gain]) => gain === 0) },
  ],
  hints: [
    'All orders cost you one of the k chances, whatever they need. Of those you can afford now, which one would you do?',
    'The more money, the more orders are in reach. Can an order that is in reach ever get out of reach again?',
    'So each order comes into reach once, in the order of the needs. Which store gives you the largest gain of all that have come in so far?',
  ],
  asks: {
    views: { orders: { type: 'grid', label: 'orders' }, till: { type: 'line', label: 'money in the till, and the needs as dots' } },
    *steps({ money, orders }) {
      const draw = (say, m, tone = {}) => ({ say, vars: { money: m }, orders: table(orders, tone), till: purse(orders, m, 18) })
      yield draw('Six orders. The till holds 2 at the start, and at most three orders can be done, one after the other.', money)
      yield draw('In reach are those that need 2 or less: gain 1 and gain 3. All others are too expensive for now.', money, { pair: [1, 3], bad: [0, 2, 4, 5] })
      yield draw('He takes the order with gain 3. It needs 2, but these 2 come back. So the till holds 2 + 3 = 5 now, not 3.', 5, { good: [3] })
      yield draw('With 5 more is in reach: also the orders that need 3 and 5. A done order cannot be done again.', 5, { good: [3], pair: [0, 1, 5] })
      yield draw('The largest gain of all is 10. But it needs 12, so it does not count as long as the till holds less.', 5, { bad: [4] })
      yield draw('With gain 4 and then gain 9 he ends at 18. That is the most that three orders can bring.', 18, { good: [0, 2, 3] })
    },
  },
  cases: [
    { name: 'There are no orders', in: { money: 7, k: 3, orders: [] } },
    { name: 'No order may be done', in: { money: 5, k: 0, orders: [[1, 4]] } },
    { name: 'All in reach from the start', in: { money: 20, k: 3, orders: [[8, 8], [1, 9], [3, 6], [15, 1], [4, 2], [16, 3]] } },
    { name: 'Just enough money', in: { money: 4, k: 2, orders: [[4, 3], [7, 5], [8, 50]] } },
    { name: 'k larger than the number of orders', in: { money: 0, k: 9, orders: [[0, 2], [2, 2], [4, 2]] } },
    { name: 'Each one opens the next', in: { money: 1, k: 4, orders: [[4, 1], [1, 1], [3, 1], [2, 1], [5, 1]] } },
    { name: 'An order without a gain', in: { money: 2, k: 2, orders: [[2, 0], [2, 0], [3, 8]] } },
    { name: 'Many come into reach at once', in: { money: 1, k: 3, orders: [[1, 9], [2, 4], [4, 6], [6, 8], [10, 5], [11, 20]] } },
    { name: 'All need the same', in: { money: 3, k: 4, orders: [[3, 6], [3, 3], [3, 8], [3, 4], [3, 9], [3, 2]] } },
    { name: 'Largest numbers', in: { money: 1000000, k: 1, orders: [[1000000, 10000], [0, 9999], [7, 0]] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    if (n) return { money: r.int(0, 100), k: Math.max(1, n >> 1), orders: r.list(n, () => [r.int(0, Math.min(1000000, 40 * n)), r.int(0, 400)]) }
    const high = r.pick([6, 14])
    return { money: r.int(0, 4), k: r.int(0, 5), orders: r.list(r.int(0, 8), () => [r.int(0, high), r.int(0, 9)]) }
  },
  worst: (n) => ({ money: 0, k: n, orders: range(0, n).map((i) => [n - 1 - i, 1 + (i % 7)]) }),

  approaches: [
    {
      id: 'search-before-each-order',
      name: 'Look through all orders before each choice',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'Up to k times all n orders are looked at, also those that are done and those that have been in reach for a long time.',
      idea: [
        'Before each choice go through all orders. Leave out those that are done and those that need more than the till holds. Of the rest take the one with the largest gain, and put its gain into the till.',
        'Stop when k orders are done or nothing is in reach any more.',
      ],
      right: [
        'Why always the largest gain in reach? Take any plan that does something else first. If it does the largest one later, do it now instead: the till is fuller from now on, so everything else stays in reach.',
        'If it never does the largest one, let it take the place of the order that would be next. It brings at least as much, so again the till is never emptier than in the old plan. In both cases the plan got no worse, and this can be repeated for every choice.',
      ],
      use: 'For some hundred orders, or when needs and gains change while the work is going on.',
      views: { orders: { type: 'grid', label: 'orders' }, till: { type: 'line', label: 'money in the till, and the needs as dots' } },
      *steps({ money, k, orders }) {
        const done = [], end = moneyAtTheEnd(money, k, orders), all = range(0, orders.length)
        const draw = (at, say, tone = {}, m = money) => ({ at, say, vars: { money: m, left: k - done.length }, orders: table(orders, { good: done, ...tone }), till: purse(orders, m, end) })
        yield draw('begin', `The till holds ${money}, and up to ${countOf(k)} can be done. Wanted is the most money at the end.`)
        while (done.length < k) {
          const reach = all.filter((i) => !done.includes(i) && orders[i][0] <= money)
          if (!reach.length) {
            yield draw('stop', done.length === orders.length ? 'All orders are done, so nothing is left to choose.' : `Everything that is left needs more than ${money}. No order can be done, so the till stays as it is.`, { bad: all.filter((i) => !done.includes(i)) })
            break
          }
          const best = reach.reduce((a, b) => (orders[b][1] > orders[a][1] ? b : a)), [need, gain] = orders[best]
          const dear = all.filter((i) => !done.includes(i) && !reach.includes(i) && orders[i][1] > gain).sort((a, b) => orders[b][1] - orders[a][1])[0]
          yield draw('search', `Look at all ${orders.length}. With ${money} in the till, ${reach.length === 1 ? 'only one is' : `${reach.length} are`} in reach. The largest gain among them is ${gain}.${dear === undefined ? '' : ` ${orders[dear][1]} would be more, but needs ${orders[dear][0]}.`}`, { pair: reach.filter((i) => i !== best), now: [best], bad: dear === undefined ? [] : [dear] })
          done.push(best)
          money += gain
          yield draw('take', `Do it: it needs ${need}, that is there, and it brings ${gain}. The till goes from ${money - gain} to ${money}.`)
        }
        yield draw('end', `${done.length === k && k ? `${countOf(k)} ${k === 1 ? 'is' : 'are'} done, more are not allowed. ` : ''}The till holds ${money}.`)
        return money
      },
      code: {
        python: `
def most_money(money, k, orders):
    done = [False] * len(orders)                    #@ begin
    for _ in range(k):
        best = -1                                   #@ search
        for i, (need, gain) in enumerate(orders):   #@ search
            if not done[i] and need <= money and (best < 0 or gain > orders[best][1]):
                best = i                            #@ search
        if best < 0:                                #@ stop
            break                                   #@ stop
        done[best] = True                           #@ take
        money += orders[best][1]                    #@ take
    return money                                    #@ end
`,
        js: `
function mostMoney(money, k, orders) {
  const n = orders.length;
  const done = new Array(n).fill(false);            //@ begin
  for (let round = 0; round < k; round++) {
    let best = -1;                                  //@ search
    for (let i = 0; i < n; i++) {                   //@ search
      if (done[i] || orders[i][0] > money) continue;
      if (best < 0 || orders[i][1] > orders[best][1]) best = i;    //@ search
    }
    if (best < 0) break;                            //@ stop
    done[best] = true;                              //@ take
    money += orders[best][1];                       //@ take
  }
  return money;                                     //@ end
}
`,
        java: `
class Solution {
  static int mostMoney(int money, int k, int[][] orders) {
    int n = orders.length;
    boolean[] done = new boolean[n];                //@ begin
    for (int round = 0; round < k; round++) {
      int best = -1;                                //@ search
      for (int i = 0; i < n; i++) {                 //@ search
        if (done[i] || orders[i][0] > money) continue;
        if (best < 0 || orders[i][1] > orders[best][1]) best = i;  //@ search
      }
      if (best < 0) break;                          //@ stop
      done[best] = true;                            //@ take
      money += orders[best][1];                     //@ take
    }
    return money;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int mostMoney(int money, int k, const vector<vector<int>>& orders) {
  int n = orders.size();
  vector<bool> done(n, false);                      //@ begin
  for (int round = 0; round < k; round++) {
    int best = -1;                                  //@ search
    for (int i = 0; i < n; i++) {                   //@ search
      if (done[i] || orders[i][0] > money) continue;
      if (best < 0 || orders[i][1] > orders[best][1]) best = i;    //@ search
    }
    if (best < 0) break;                            //@ stop
    done[best] = true;                              //@ take
    money += orders[best][1];                       //@ take
  }
  return money;                                     //@ end
}
`,
      },
    },
    {
      id: 'heap-of-what-is-in-reach',
      name: 'Sort by need, heap of the gains in reach',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n. After that each order goes into the heap once and comes out at most once, and each of these moves costs about log n.',
      idea: [
        'Sort the orders by their need. As the till only gets fuller, they come into reach from left to right, and none ever drops out again. So a single pointer is enough to know which are in reach.',
        'Whatever comes into reach goes into a **heap** with the largest gain on top. For each choice, first let in all that the till can pay for now, then take the top and add its gain. If the heap is empty, nothing is in reach, and it is over.',
      ],
      right: 'Before each choice the heap holds exactly the orders that are in reach and not done: all with a need up to the money in the till were let in, and only done ones were taken out. So the top is the largest gain in reach. That this choice is never worse than another is shown at the first way: it can be moved to the front of any plan without making the till emptier at any time.',
      use: 'Whenever choices open up one after the other and never close again. The same pair, a sorted list and a heap, plans machines, trains and downloads.',
      views: { orders: { type: 'grid', label: 'orders, sorted by need' }, till: { type: 'line', label: 'money in the till, and the needs as dots' }, heap: { type: 'heap', label: 'gains in reach, the largest on top' } },
      *steps({ money, k, orders }) {
        const sorted = byNeed(orders), n = sorted.length, heap = [], done = [], end = moneyAtTheEnd(money, k, orders)
        let next = 0
        const waiting = () => range(0, next).filter((i) => !done.includes(i))
        const draw = (at, say, tone = {}, heapTone = {}) => ({ at, say, vars: { money, left: k - done.length }, orders: table(sorted, { good: done, pair: waiting(), ...tone }), till: purse(sorted, money, end), heap: { cells: heap, tone: heapTone } })
        yield draw('sort', `Sort the orders by need. Then they come into reach from left to right as the till gets fuller. It holds ${money} now.`)
        while (done.length < k) {
          const from = next
          while (next < n && sorted[next][0] <= money) put(heap, sorted[next++][1])
          const fresh = range(from, next)
          if (fresh.length) yield draw('open', `With ${money} in the till, ${fresh.length === 1 ? `one ${from ? 'more ' : ''}order is` : `${fresh.length} ${from ? 'more ' : ''}orders are`} in reach. Their gains go into the heap${next < n ? `. The next one needs ${sorted[next][0]}` : ', and nothing is left outside'}.`.replace('Their gains go', fresh.length === 1 ? 'Its gain goes' : 'Their gains go'), { now: fresh }, { good: [0] })
          else if (heap.length) yield draw('open', next < n ? `Nothing new comes into reach: the next order needs ${sorted[next][0]}, and the till holds ${money}.` : 'All orders have been in reach already, so nothing new comes in.', {}, { good: [0] })
          if (!heap.length) {
            yield draw('stop', next < n ? `The heap is empty. Nothing is in reach any more, and the next order needs ${sorted[next][0]}. So stop.` : 'The heap is empty and no order is left. So stop.')
            break
          }
          const gain = heap[0], which = waiting().find((i) => sorted[i][1] === gain)
          takeTop(heap)
          done.push(which)
          money += gain
          yield draw('take', `The top is the largest gain in reach, ${gain}. Do this order: the till goes from ${money - gain} to ${money}.`, { good: done.slice(0, -1), now: [which] })
        }
        yield draw('end', `${done.length === k && k ? `${countOf(k)} ${k === 1 ? 'is' : 'are'} done, more are not allowed. ` : ''}The till holds ${money}, and that is the answer.`)
        return money
      },
      code: {
        python: `
import heapq

def most_money(money, k, orders):
    orders = sorted(orders)                         #@ sort
    reach, i = [], 0      # negative gains, so the largest is on top
    for _ in range(k):
        while i < len(orders) and orders[i][0] <= money:      #@ open
            heapq.heappush(reach, -orders[i][1])    #@ open
            i += 1                                  #@ open
        if not reach:                               #@ stop
            break                                   #@ stop
        money += -heapq.heappop(reach)              #@ take
    return money                                    #@ end
`,
        js: `
function mostMoney(money, k, orders) {
  const sorted = [...orders].sort((a, b) => a[0] - b[0]);     //@ sort
  const reach = [];       // gains, the largest on top
  let i = 0;
  for (let round = 0; round < k; round++) {
    while (i < sorted.length && sorted[i][0] <= money) {      //@ open
      add(reach, sorted[i++][1]);                   //@ open
    }
    if (reach.length === 0) break;                  //@ stop
    money += takeLargest(reach);                    //@ take
  }
  return money;                                     //@ end
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] > heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeLargest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (child >= heap.length || heap[child] <= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostMoney(int money, int k, int[][] orders) {
    int[][] sorted = orders.clone();
    Arrays.sort(sorted, (a, b) -> Integer.compare(a[0], b[0]));        //@ sort
    PriorityQueue<Integer> reach = new PriorityQueue<>(Collections.reverseOrder());
    int i = 0;
    for (int round = 0; round < k; round++) {
      while (i < sorted.length && sorted[i][0] <= money) {    //@ open
        reach.add(sorted[i++][1]);                  //@ open
      }
      if (reach.isEmpty()) break;                   //@ stop
      money += reach.poll();                        //@ take
    }
    return money;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

int mostMoney(int money, int k, vector<vector<int>> orders) {
  sort(orders.begin(), orders.end());               //@ sort
  priority_queue<int> reach;    // gains, the largest on top
  size_t i = 0;
  for (int round = 0; round < k; round++) {
    while (i < orders.size() && orders[i][0] <= money) {      //@ open
      reach.push(orders[i++][1]);                   //@ open
    }
    if (reach.empty()) break;                       //@ stop
    money += reach.top();                           //@ take
    reach.pop();                                    //@ take
  }
  return money;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does the cheapest orders first',
      js: `
function mostMoney(money, k, orders) {
  const sorted = [...orders].sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < sorted.length && i < k; i++) {
    if (sorted[i][0] > money) break;
    money += sorted[i][1];
  }
  return money;
}
`,
    },
    {
      name: 'Spends the need as if it did not come back',
      js: `
function mostMoney(money, k, orders) {
  const left = [...orders];
  for (let round = 0; round < k; round++) {
    let best = -1;
    left.forEach(([need, gain], i) => { if (need <= money && gain > need && (best < 0 || gain - need > left[best][1] - left[best][0])) best = i; });
    if (best < 0) break;
    money += left[best][1] - left[best][0];
    left.splice(best, 1);
  }
  return money;
}
`,
    },
    {
      name: 'Chooses only among the orders in reach at the start',
      js: `
function mostMoney(money, k, orders) {
  const gains = orders.filter(([need]) => need <= money).map(([, gain]) => gain).sort((a, b) => b - a);
  return money + gains.slice(0, k).reduce((sum, gain) => sum + gain, 0);
}
`,
    },
    {
      name: 'Goes through the gains once and skips what is too expensive',
      js: `
function mostMoney(money, k, orders) {
  let left = k;
  for (const [need, gain] of [...orders].sort((a, b) => b[1] - a[1])) {
    if (left && need <= money) { money += gain; left--; }
  }
  return money;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting with the cheapest orders', text: 'What an order needs does not matter as soon as the money is there. Every order costs one of the k chances, and a cheap one with a small gain wastes it.', wrong: 'Does the cheapest orders first', shows: { money: 2, k: 1, orders: [[0, 1], [2, 3]] } },
    { title: 'Taking the need out of the till', text: 'The need is money that has to be there, not a price. The customer pays the wood as well. So the till only ever grows by the gain.', wrong: 'Spends the need as if it did not come back', shows: { money: 5, k: 1, orders: [[5, 4]] } },
    { title: 'Never coming back to an order that was too expensive', text: 'Whoever sorts by gain and goes through the list once passes the large orders while the till is still empty. After some smaller ones they would be in reach, but nobody looks at them again.', wrong: 'Goes through the gains once and skips what is too expensive', shows: { money: 1, k: 2, orders: [[2, 9], [1, 1]] } },
    { title: 'Letting orders in only once', text: 'The till grows with each order. So before every choice the pointer has to move on again, not just at the beginning.', wrong: 'Chooses only among the orders in reach at the start', shows: { money: 1, k: 2, orders: [[1, 1], [2, 9]] } },
    { title: 'Forgetting that the heap can be empty', text: 'If nothing is in reach, taking the top fails or gives nonsense. It is also the end: without an order the till does not grow, and then nothing comes into reach later either.' },
  ],
  questions: [
    { q: 'Why does taking the largest gain work here, and not when a bag is packed?', a: 'In a bag each thing uses up room, and a large one can block two others. Here the need is not used up. An order only costs one of the k chances, and all orders cost the same, so the one with the largest gain is never a bad choice.' },
    { q: 'Is it wise to do an order that brings nothing?', a: 'It does no harm and no good. The rule takes it only when nothing better is in reach. As the till does not grow by it, no other order opens, and the answer stays the same.' },
    { q: 'What if an order could also bring a loss?', a: 'Then one could stop earlier: as soon as the largest gain in reach is below zero, no order helps any more. A loss makes the till emptier and never opens anything.' },
    { q: 'Do I need two heaps?', a: 'No. Often a second heap with the smallest need on top is used instead of the sorted list. It does the same job, but all orders are known from the start, so sorting once is simpler and quicker.' },
    { q: 'What if all needs are covered from the start?', a: 'Then the order of the work does not matter, and the k largest gains are the answer. The heap finds just these, because everything comes in at once.' },
  ],
  related: ['fill-a-bag-with-parts-of-items', 'most-things-for-the-money'],
}
