const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const crates = (from, to) => (from === to ? `crate ${to + 1} alone` : `crates ${from + 1} to ${to + 1}`)
const upper = (s) => s[0].toUpperCase() + s.slice(1)

// A cheapest plan as a list of [first, last], counted from 0, out of the place where each last ride begins.
const plan = (begins, n) => { const rides = []; for (let i = n; i > 0; i = begins[i]) rides.unshift([begins[i], i - 1]); return rides }
const spans = (rides) => Object.fromEntries(rides.map((ride, i) => [`ride ${i + 1}`, ride]))

export default {
  rank: 19028,
  title: 'Cut a row into pieces, pay the largest of each',
  also: ['minimize sum of maximum of segments', 'cut the sequence', 'partition array with sum limit and minimum cost'],
  level: 'very hard',
  sections: ['sliding-window', 'heaps'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'sliding window', 'monotonic stack', 'heap'],
  topics: ['heaps', 'queues'],
  about: 'Crates go up with a lift in a fixed order, and each ride costs as much as its heaviest crate. Where do you end each ride?',

  task: [
    'Crates stand in a row, and a rented lift takes them up to the attic. They go in exactly this order: each ride takes the next crates of the row, as many as you like, at least one. `weights` has the weight of each crate in kilograms.',
    'Together the crates of one ride may weigh `limit` kilograms at most. Each ride costs as many coins as its **heaviest** crate has kilograms. How many rides there are makes no difference to the price.',
    'Return the lowest price for taking up all crates, or `-1` if one of them is too heavy for the lift.',
  ],
  call: {
    name: 'cheapestRides',
    takes: {
      weights: { type: 'int[]', label: 'Weights of the crates', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
      limit: { type: 'long', label: 'Most that one ride can carry', min: 1, max: 100000000000 },
    },
    gives: 'long',
  },
  examples: [
    { in: { weights: [2, 7, 1, 8, 3, 7, 5, 5], limit: 17 }, out: 20, why: 'Four rides: 2 alone, then 7, 1, 8, then 3 alone, then 7, 5, 5. They cost 2 + 8 + 3 + 7. Three rides would do, but the cheapest plan with three costs 22.' },
    { in: { weights: [2, 9, 4, 1], limit: 20 }, out: 9, why: 'All four weigh 16 together, so one ride is enough. It costs as much as the 9.' },
    { in: { weights: [6, 8, 3], limit: 7 }, out: -1, why: 'The crate of 8 never gets up.' },
  ],
  limits: [
    { is: '1 to 100,000 crates', so: 'For each crate there can be 100,000 places where its ride began. That makes 5 billion in all, and not all of them can be looked at.' },
    { is: 'Weights from 1 to 1,000,000', so: 'The price can reach 100 billion, and so can the sum of a ride. Both need 64 bits.' },
    { is: 'Limit from 1 to 100,000,000,000', so: 'It can be so small that no crate fits, and so large that all of them go up at once.' },
  ],
  hints: [
    'Call price[i] the lowest price for the first i crates. The last ride ends with crate i. Where can it have begun, and what does it cost then?',
    'The price never falls when a crate is added. So among all beginnings with the same heaviest crate the earliest one is best. How many different heaviest crates are there?',
    'Only crates heavier than all behind them can be the heaviest of the last ride. Keep them in a queue from heavy to light. Each makes one offer. Put the offers into a heap, and throw out void ones when they come to the top.',
  ],
  asks: {
    views: { weights: { type: 'row', label: 'weights of the crates, a frame for each ride', bars: true, index: false } },
    *steps({ weights }) {
      const draw = (say, rides = [], tone = {}) => ({ say, weights: { cells: weights, span: spans(rides), tone } })
      yield draw('Eight crates, and a ride can carry 17. They go up from left to right.')
      yield draw('2, 7, 1 and 8 weigh 18 together. That is too much for one ride.', [[0, 3]], { bad: range(0, 4) })
      yield draw('Filling up each ride makes three of them. Their heaviest crates cost 7 + 8 + 7 = 22.', [[0, 2], [3, 4], [5, 7]], { pair: [1, 3, 5] })
      yield draw('One ride more is cheaper: 2 + 8 + 3 + 7 = 20. Return 20.', [[0, 0], [1, 3], [4, 4], [5, 7]], { good: [0, 3, 4, 5] })
    },
  },
  hidden: [
    { name: 'One crate', in: { weights: [5], limit: 5 }, breaks: 'Asking for less than the limit. A crate that weighs exactly as much may go up.', catches: ['Stays below the limit'] },
    { name: 'One is too heavy', in: { weights: [4, 9, 2], limit: 8 }, breaks: 'Leaving out the crate that does not fit and adding up the rest. If one stays down, the answer is -1.', catches: ['Skips a crate that is too heavy'] },
    { name: 'Only the light one fits', in: { weights: [1, 2], limit: 1 }, breaks: 'Returning the price of the crates that got up. One of them stays down, so there is no price at all.', catches: ['Skips a crate that is too heavy'] },
    { name: 'Full to the kilogram', in: { weights: [7, 9], limit: 16 }, breaks: 'A comparison that is one too strict. 7 + 9 = 16 is allowed, and one ride for 9 is enough.', catches: ['Stays below the limit'] },
    { name: 'The third one waits', in: { weights: [5, 3, 7, 8], limit: 22 }, breaks: 'Filling up the rides from the front. The 7 would fit into the first one and make it dearer, and the ride with the 8 is paid anyway.', catches: ['Fills up each ride'] },
    { name: 'The same from behind', in: { weights: [8, 7, 3, 5], limit: 22 }, breaks: 'Making the last ride as long as possible. With the 7 in it costs 7, without it 5.', catches: ['Makes the last ride as long as possible'] },
    { name: 'A heavier one comes', in: { weights: [3, 1, 8, 7], limit: 22 }, breaks: 'Keeping the offer of a crate that a later one outweighs. The 1 is the heaviest of no ride that goes on to the 8.', catches: ['Keeps the offers of outweighed crates'] },
    { name: 'The ride gets too heavy', in: { weights: [7, 8, 7, 5], limit: 11 }, breaks: 'Keeping offers that begin too early. No two of these crates fit into one ride, so the price is 27.', catches: ['Keeps offers that begin too early'] },
    { name: 'All alike', in: { weights: [6, 6, 6, 6, 6, 6, 6], limit: 13 }, breaks: 'Code that gets mixed up by equal weights. Two fit into a ride, so there are four rides for 6 each.' },
    { name: 'Forty crates', make: (r) => ({ weights: r.ints(40, 1, 20), limit: 30 }), breaks: 'Small mistakes that need a longer row, such as an offer that is thrown out one crate too late.', catches: ['Fills up each ride', 'Keeps offers that begin too early'] },
    { name: 'Two or three per ride', size: 100000, make: (r, n) => ({ weights: r.ints(n, 400000, 1000000), limit: 2500000 }), breaks: 'Adding up in 32 bits. The price is beyond 20 billion here.', catches: ['Adds up in 32 bits', 'Fills up each ride'] },
    { name: 'Each one alone', size: 100000, make: (r, n) => ({ weights: range(0, n).map(() => 1000000), limit: 1000000 }), want: ({ weights }) => weights.length * 1000000, breaks: 'Adding up in 32 bits. This is the highest price of all, 100 billion.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, long rides', size: 100000, make: (r, n) => ({ weights: r.ints(n, 1, 1000000), limit: 150000 * n }), breaks: 'Looking at every place where a ride can begin. About 30,000 crates fit into each ride.', catches: ['every-beginning'] },
    { name: 'Largest size, lighter and lighter', size: 100000, make: (r, n) => ({ weights: range(0, n).map((i) => 1000000 - 9 * i), limit: 100000000000 }), want: ({ weights }) => weights[0], breaks: 'Going through the whole queue for each crate. No crate is ever outweighed here, so the queue keeps all of them.', catches: ['every-beginning'] },
    { name: 'Largest size, heavier and heavier', size: 100000, make: (r, n) => ({ weights: range(0, n).map((i) => 10 * i + 10), limit: 5 * n * n }), breaks: 'Long rides in which only the last crate counts. Each crate pushes out the one before, so the queue never holds more than one.', catches: ['every-beginning'] },
  ],
  random: (r, n = null) => (n ? { weights: r.ints(n, 1, 1000000), limit: 100000 * n + 1000000 } : { weights: r.ints(r.int(1, 8), 1, 9), limit: r.int(7, 22) }),
  worst: (n) => ({ weights: range(0, n).map((i) => 1000000 - 9 * i), limit: 100000000000 }),

  approaches: [
    {
      id: 'every-beginning',
      name: 'Try each beginning of the last ride',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each crate the loop goes back as far as the limit allows. With short rides that is quick. If all 100,000 crates fit together, it makes 5 billion steps.',
      idea: [
        'Work out the lowest price for the first crate, for the first two, and so on. The last ride ends with the newest crate. Go back from there, crate by crate, and let the ride begin earlier each time.',
        'On the way keep the sum and the heaviest crate. The price for a beginning is the lowest price for everything before it, which is known already, plus the heaviest crate of the ride. Stop when the sum gets too large.',
      ],
      right: 'Every plan has a last ride, and it begins somewhere. What comes before it is a plan for fewer crates, and the cheapest one of these is known. All beginnings that the limit allows are tried, so the lowest price is among them.',
      use: 'When only few crates fit into a ride, whatever the number of crates.',
      views: { weights: { type: 'row', label: 'weights, a frame for the best last ride', bars: true, index: false }, price: { type: 'row', label: 'lowest price for the first 0, 1, 2, … crates', index: false } },
      *steps({ weights, limit }) {
        const n = weights.length, price = [0], begins = [0]
        const draw = (at, say, vars, rides, tone, tonePrice) => ({ at, say, vars, weights: { cells: weights, span: rides, tone }, price: { cells: range(0, n + 1).map((i) => price[i] ?? ''), tone: tonePrice } })
        yield draw('start', `No crate, no price. A ride can carry ${limit}.`, {}, {}, {}, { now: [0] })
        for (let i = 0; i < n; i++) {
          let best = Infinity, total = 0, heaviest = 0, first = i, tried = 0
          for (let j = i; j >= 0; j--) {
            total += weights[j]
            if (total > limit) break
            tried++
            heaviest = Math.max(heaviest, weights[j])
            if (price[j] + heaviest < best) { best = price[j] + heaviest; first = j }
          }
          if (!tried) { yield draw('never', `Crate ${i + 1} weighs ${weights[i]}, more than the ${limit} that the lift can carry. Return -1.`, {}, {}, { bad: [i] }, {}); return -1 }
          price.push(best); begins.push(first)
          yield draw(['ride', 'price'], `${i === 0 ? 'The ride begins at crate 1' : tried === 1 ? `Only a ride with crate ${i + 1} alone is light enough` : `${tried} beginnings are light enough, and best is ${crates(first, i)}`}: ${price[first]} + ${best - price[first]} = ${best}.`, { best }, { ride: [first, i] }, { now: [i], good: range(first, i) }, { now: [i + 1], good: [first] })
        }
        const rides = plan(begins, n)
        yield draw('end', `All crates for ${price[n]}. Followed back, that is ${rides.length === 1 ? 'one ride' : `${rides.length} rides`}.`, {}, spans(rides), {}, { good: [n] })
        return price[n]
      },
      code: {
        python: `
def cheapest_rides(weights, limit):
    price = [0]                                        #@ start
    for i in range(len(weights)):
        best, total, heaviest = float('inf'), 0, 0
        for first in range(i, -1, -1):
            total += weights[first]
            if total > limit:
                break
            heaviest = max(heaviest, weights[first])
            best = min(best, price[first] + heaviest)  #@ ride
        if total > limit and first == i:
            return -1                                  #@ never
        price.append(best)                             #@ price
    return price[-1]                                   #@ end
`,
        js: `
function cheapestRides(weights, limit) {
  const price = [0];                                   //@ start
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] > limit) return -1;                 //@ never
    let best = Infinity, total = 0, heaviest = 0;
    for (let first = i; first >= 0; first--) {
      total += weights[first];
      if (total > limit) break;
      if (weights[first] > heaviest) heaviest = weights[first];
      if (price[first] + heaviest < best) best = price[first] + heaviest;  //@ ride
    }
    price.push(best);                                  //@ price
  }
  return price[weights.length];                        //@ end
}
`,
        java: `
class Solution {
  static long cheapestRides(int[] weights, long limit) {
    int n = weights.length;
    long[] price = new long[n + 1];                    //@ start
    for (int i = 0; i < n; i++) {
      if (weights[i] > limit) return -1;               //@ never
      long best = Long.MAX_VALUE, total = 0;
      int heaviest = 0;
      for (int first = i; first >= 0; first--) {
        total += weights[first];
        if (total > limit) break;
        heaviest = Math.max(heaviest, weights[first]);
        best = Math.min(best, price[first] + heaviest);  //@ ride
      }
      price[i + 1] = best;                             //@ price
    }
    return price[n];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

long long cheapestRides(vector<int> weights, long long limit) {
  int n = weights.size();
  vector<long long> price(n + 1, 0);                   //@ start
  for (int i = 0; i < n; i++) {
    if (weights[i] > limit) return -1;                 //@ never
    long long best = LLONG_MAX, total = 0;
    int heaviest = 0;
    for (int first = i; first >= 0; first--) {
      total += weights[first];
      if (total > limit) break;
      heaviest = max(heaviest, weights[first]);
      best = min(best, price[first] + heaviest);       //@ ride
    }
    price[i + 1] = best;                               //@ price
  }
  return price[n];                                     //@ end
}
`,
      },
    },
    {
      id: 'queue-and-heap',
      name: 'One offer for each possible heaviest crate',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each crate enters the queue once and leaves it once, and it brings at most one offer into the heap. That is about 17 steps per offer, 2 million for 100,000 crates.',
      idea: [
        'Two things hold: the lowest price never falls from crate to crate, and a longer last ride never has a lighter heaviest crate. So beginnings with the same heaviest crate can be taken together, and the earliest of them is the best.',
        'Only a crate with nothing at least as heavy behind it can be the heaviest of the last ride. Keep these in a queue, from heavy to light. A new crate pushes out all that are not heavier, and joins at the end.',
        'Its ride begins right behind the crate before it in the queue. This gives an offer for the heap: the price up to there plus its weight. Only for the first crate of the queue the ride begins as early as the limit allows, so its price is worked out anew each time.',
        'An offer is void when its crate was pushed out, or when the ride is too heavy by now. Don’t search for these. Just throw away the top of the heap as long as it is void.',
      ],
      right: 'Cut the possible beginnings into groups by the heaviest crate of the ride. Each group belongs to one crate in the queue, and its members all lie behind the crate before it. In a group the heaviest crate is the same, and the price before the ride is lowest at the earliest beginning. So one offer per group is enough. An offer does not change while its crate and the one before it stay in the queue, and if one of them goes, it is void for good. So nothing in the heap ever has to be corrected.',
      use: 'When a table looks back over a window and the largest value in it is part of the price. Queue and heap take over what the inner loop did.',
      views: { weights: { type: 'row', label: 'weights, a frame for the heaviest last ride', bars: true, index: false }, offers: { type: 'grid', label: 'crates that can be the heaviest' }, price: { type: 'row', label: 'lowest price for the first 0, 1, 2, … crates', index: false } },
      *steps({ weights, limit }) {
        const n = weights.length, price = [0], begins = [0]
        const view = (at, say, vars, span, tone, queue, list, good, tonePrice) => ({
          at, say, vars,
          weights: { cells: weights, span, tone },
          offers: { rows: queue.length ? [queue.map((q) => weights[q]), list.map((o) => o[1] + 1), list.map((o) => o[0])] : [[''], [''], ['']], left: ['kg', 'from', 'price'], tone: good < 0 ? {} : { good: [0, 1, 2].map((r) => [r, good]) } },
          price: { cells: range(0, n + 1).map((i) => price[i] ?? ''), tone: tonePrice },
        })
        if (Math.max(...weights) > limit) { yield view('never', `The heaviest crate weighs ${Math.max(...weights)}, and the lift can carry only ${limit}. Return -1.`, {}, {}, { bad: [weights.indexOf(Math.max(...weights))] }, [], [], -1, {}); return -1 }
        yield view('start', `No crate, no price. A ride can carry ${limit}. Below there will be a column for each crate that can be the heaviest.`, {}, {}, {}, [], [], -1, { now: [0] })
        let queue = [], start = 0, total = 0, offers = []
        const gone = new Set(), order = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]
        for (let i = 0; i < n; i++) {
          const marks = new Set(), said = []
          total += weights[i]
          const left = start
          while (total > limit) { total -= weights[start++]; marks.add('window') }
          if (start > left) said.push(`${start - left === 1 ? `crate ${start} is` : `crates ${left + 1} ${start - left === 2 ? 'and' : 'to'} ${start} are`} too far back now`)
          const out = []
          while (queue.length && weights[queue.at(-1)] <= weights[i]) { const q = queue.pop(); gone.add(q); out.unshift(weights[q]); marks.add('drop') }
          if (out.length) said.push(`it pushes out ${out.length === 1 ? `the ${out[0]}` : `${out.slice(0, -1).join(', ')} and ${out.at(-1)}`}`)
          if (queue.length) { offers.push([price[queue.at(-1) + 1] + weights[i], queue.at(-1), i]); offers.sort(order); marks.add('offer') }
          queue.push(i)
          while (queue[0] < start) { queue.shift(); marks.add('leave') }
          while (offers.length && (offers[0][1] < start || gone.has(offers[0][2]))) { offers.shift(); marks.add('void') }
          marks.add('full')
          const list = queue.map((q, at) => { const from = at ? queue[at - 1] + 1 : start; return [price[from] + weights[q], from] })
          let best = 0
          list.forEach((o, at) => { if (o[0] < list[best][0]) best = at })
          if (offers.length) marks.add('best')
          price.push(list[best][0]); begins.push(list[best][1])
          yield view([...marks], `Crate ${i + 1} weighs ${weights[i]}${said.length ? `: ${said.join(', and ')}` : ''}. ${list.length === 1 ? 'One offer' : `Best of ${list.length} offers`}: ${price[list[best][1]]} + ${weights[queue[best]]} = ${list[best][0]}.`, { start, total }, { ride: [start, i] }, { now: [i], pair: queue.slice(0, -1) }, queue, list, best, { now: [i + 1], good: [list[best][1]] })
        }
        const rides = plan(begins, n)
        yield view('end', `The lowest price for all crates is ${price[n]}, with ${rides.length === 1 ? 'one ride' : `${rides.length} rides`}.`, {}, spans(rides), {}, queue, queue.map((q, at) => { const from = at ? queue[at - 1] + 1 : start; return [price[from] + weights[q], from] }), -1, { good: [n] })
        return price[n]
      },
      code: {
        python: `
from collections import deque
from heapq import heappop, heappush

def cheapest_rides(weights, limit):
    if max(weights) > limit:
        return -1                                      #@ never
    price = [0]                                        #@ start
    queue = deque()               # can be the heaviest, from heavy to light
    gone = [False] * len(weights)
    offers = []                   # (price, crate before the ride, heaviest crate)
    start = total = 0             # the ride may begin at start
    for i, weight in enumerate(weights):
        total += weight
        while total > limit:
            total -= weights[start]                    #@ window
            start += 1                                 #@ window
        while queue and weights[queue[-1]] <= weight:
            gone[queue.pop()] = True                   #@ drop
        if queue:
            offer = price[queue[-1] + 1] + weight      #@ offer
            heappush(offers, (offer, queue[-1], i))    #@ offer
        queue.append(i)
        while queue[0] < start:
            queue.popleft()                            #@ leave
        while offers and (offers[0][1] < start or gone[offers[0][2]]):
            heappop(offers)                            #@ void
        best = price[start] + weights[queue[0]]        #@ full
        if offers:
            best = min(best, offers[0][0])             #@ best
        price.append(best)
    return price[-1]                                   #@ end
`,
        js: `
function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const last = heap.pop();
  if (!heap.length) return;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}

function cheapestRides(weights, limit) {
  for (const weight of weights) if (weight > limit) return -1;  //@ never
  const price = [0];                                   //@ start
  const queue = [];            // can be the heaviest, from heavy to light
  const gone = new Array(weights.length).fill(false);
  const offers = [];           // [price, crate before the ride, heaviest crate]
  let head = 0, start = 0, total = 0;  // the ride may begin at start
  for (let i = 0; i < weights.length; i++) {
    total += weights[i];
    while (total > limit) total -= weights[start++];   //@ window
    while (queue.length > head && weights[queue[queue.length - 1]] <= weights[i]) {
      gone[queue.pop()] = true;                        //@ drop
    }
    if (queue.length > head) {
      const before = queue[queue.length - 1];          //@ offer
      push(offers, [price[before + 1] + weights[i], before, i]);  //@ offer
    }
    queue.push(i);
    while (queue[head] < start) head++;                //@ leave
    while (offers.length && (offers[0][1] < start || gone[offers[0][2]])) {
      pop(offers);                                     //@ void
    }
    let best = price[start] + weights[queue[head]];    //@ full
    if (offers.length) best = Math.min(best, offers[0][0]);  //@ best
    price.push(best);
  }
  return price[weights.length];                        //@ end
}
`,
        java: `
import java.util.ArrayDeque;
import java.util.PriorityQueue;

class Solution {
  static long cheapestRides(int[] weights, long limit) {
    int n = weights.length;
    for (int weight : weights) if (weight > limit) return -1;  //@ never
    long[] price = new long[n + 1];                    //@ start
    ArrayDeque<Integer> queue = new ArrayDeque<>();  // can be the heaviest
    boolean[] gone = new boolean[n];
    // {price, crate before the ride, heaviest crate}
    PriorityQueue<long[]> offers = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    int start = 0;                                     // the ride may begin here
    long total = 0;
    for (int i = 0; i < n; i++) {
      total += weights[i];
      while (total > limit) total -= weights[start++];  //@ window
      while (!queue.isEmpty() && weights[queue.peekLast()] <= weights[i]) {
        gone[queue.pollLast()] = true;                 //@ drop
      }
      if (!queue.isEmpty()) {
        int before = queue.peekLast();                 //@ offer
        offers.add(new long[] {price[before + 1] + weights[i], before, i});  //@ offer
      }
      queue.addLast(i);
      while (queue.peekFirst() < start) queue.pollFirst();  //@ leave
      while (!offers.isEmpty()
          && (offers.peek()[1] < start || gone[(int) offers.peek()[2]])) {
        offers.poll();                                 //@ void
      }
      long best = price[start] + weights[queue.peekFirst()];  //@ full
      if (!offers.isEmpty()) best = Math.min(best, offers.peek()[0]);  //@ best
      price[i + 1] = best;
    }
    return price[n];                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

long long cheapestRides(vector<int> weights, long long limit) {
  int n = weights.size();
  if (*max_element(weights.begin(), weights.end()) > limit) return -1;  //@ never
  vector<long long> price(n + 1, 0);                   //@ start
  deque<int> falling;              // can be the heaviest, from heavy to light
  vector<char> gone(n, 0);
  // price, crate before the ride, heaviest crate
  using Offer = tuple<long long, int, int>;
  priority_queue<Offer, vector<Offer>, greater<Offer>> offers;
  int start = 0;                   // the ride may begin here
  long long total = 0;
  for (int i = 0; i < n; i++) {
    total += weights[i];
    while (total > limit) total -= weights[start++];   //@ window
    while (!falling.empty() && weights[falling.back()] <= weights[i]) {
      gone[falling.back()] = 1;                        //@ drop
      falling.pop_back();                              //@ drop
    }
    if (!falling.empty()) {
      int before = falling.back();                     //@ offer
      offers.push({price[before + 1] + weights[i], before, i});  //@ offer
    }
    falling.push_back(i);
    while (falling.front() < start) falling.pop_front();  //@ leave
    while (!offers.empty()
           && (get<1>(offers.top()) < start || gone[get<2>(offers.top())])) {
      offers.pop();                                    //@ void
    }
    long long best = price[start] + weights[falling.front()];  //@ full
    if (!offers.empty()) best = min(best, get<0>(offers.top()));  //@ best
    price[i + 1] = best;
  }
  return price[n];                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills up each ride',
      js: `
function cheapestRides(weights, limit) {
  let price = 0, total = 0, heaviest = 0;
  for (const weight of weights) {
    if (weight > limit) return -1;
    if (total + weight > limit) {
      price += heaviest;
      total = 0;
      heaviest = 0;
    }
    total += weight;
    heaviest = Math.max(heaviest, weight);
  }
  return price + heaviest;
}
`,
    },
    {
      name: 'Makes the last ride as long as possible',
      js: `
function cheapestRides(weights, limit) {
  const price = [0], queue = [];
  let head = 0, start = 0, total = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] > limit) return -1;
    total += weights[i];
    while (total > limit) total -= weights[start++];
    while (queue.length > head && weights[queue[queue.length - 1]] <= weights[i]) queue.pop();
    queue.push(i);
    while (queue[head] < start) head++;
    price.push(price[start] + weights[queue[head]]);
  }
  return price[weights.length];
}
`,
    },
    {
      name: 'Stays below the limit',
      js: `
function cheapestRides(weights, limit) {
  const price = [0];
  for (let i = 0; i < weights.length; i++) {
    let best = Infinity, total = 0, heaviest = 0;
    for (let first = i; first >= 0; first--) {
      total += weights[first];
      if (total >= limit) break;
      heaviest = Math.max(heaviest, weights[first]);
      best = Math.min(best, price[first] + heaviest);
    }
    if (best === Infinity) return -1;
    price.push(best);
  }
  return price[weights.length];
}
`,
    },
    {
      name: 'Skips a crate that is too heavy',
      js: `
function cheapestRides(weights, limit) {
  const price = [0];
  for (let i = 0; i < weights.length; i++) {
    let best = Infinity, total = 0, heaviest = 0;
    for (let first = i; first >= 0; first--) {
      total += weights[first];
      if (total > limit) break;
      heaviest = Math.max(heaviest, weights[first]);
      best = Math.min(best, price[first] + heaviest);
    }
    price.push(best === Infinity ? price[i] : best);
  }
  return price[weights.length];
}
`,
    },
    {
      name: 'Keeps the offers of outweighed crates',
      js: `
function cheapestRides(weights, limit) {
  const price = [0], queue = [];
  let offers = [], start = 0, total = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] > limit) return -1;
    total += weights[i];
    while (total > limit) total -= weights[start++];
    while (queue.length && weights[queue[queue.length - 1]] <= weights[i]) queue.pop();
    if (queue.length) {
      const before = queue[queue.length - 1];
      offers.push([price[before + 1] + weights[i], before]);
    }
    queue.push(i);
    while (queue[0] < start) queue.shift();
    offers = offers.filter((offer) => offer[1] >= start);
    let best = price[start] + weights[queue[0]];
    for (const offer of offers) best = Math.min(best, offer[0]);
    price.push(best);
  }
  return price[weights.length];
}
`,
    },
    {
      name: 'Keeps offers that begin too early',
      js: `
function cheapestRides(weights, limit) {
  const price = [0], queue = [], gone = [];
  let offers = [], start = 0, total = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] > limit) return -1;
    total += weights[i];
    while (total > limit) total -= weights[start++];
    while (queue.length && weights[queue[queue.length - 1]] <= weights[i]) gone[queue.pop()] = true;
    if (queue.length) {
      const before = queue[queue.length - 1];
      offers.push([price[before + 1] + weights[i], i]);
    }
    queue.push(i);
    while (queue[0] < start) queue.shift();
    offers = offers.filter((offer) => !gone[offer[1]]);
    let best = price[start] + weights[queue[0]];
    for (const offer of offers) best = Math.min(best, offer[0]);
    price.push(best);
  }
  return price[weights.length];
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function cheapestRides(weights, limit) {
  const price = [0];
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] > limit) return -1;
    let best = 2147483647, total = 0, heaviest = 0;
    for (let first = i; first >= 0; first--) {
      total = (total + weights[first]) | 0;
      if (total > limit || total < 0) break;
      heaviest = Math.max(heaviest, weights[first]);
      best = Math.min(best, (price[first] + heaviest) | 0);
    }
    price.push(best);
  }
  return price[weights.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Filling up each ride', text: 'Few rides are not the aim, a low price is. A crate that would still fit may be better off with a heavier one in the next ride, where it costs nothing extra.', wrong: 'Fills up each ride', shows: { weights: [5, 3, 7, 8], limit: 22 } },
    { title: 'Always beginning as early as possible', text: 'The early beginning is best only among rides with the same heaviest crate. One crate more can bring a new heaviest one, and that may cost more than it saves.', wrong: 'Makes the last ride as long as possible', shows: { weights: [8, 7, 3, 5], limit: 22 } },
    { title: 'Forgetting to throw out offers', text: 'An offer is void for two reasons: a later crate outweighs its heaviest one, or the ride became too heavy for the lift. Both have to be checked before the top of the heap is used.', wrong: 'Keeps the offers of outweighed crates', shows: { weights: [3, 1, 8, 7], limit: 22 } },
    { title: 'Leaving out the crate that does not fit', text: 'If a crate alone is heavier than the limit, there is no last ride for it, and its price must not be taken over from the crate before. Check that first and return -1.', wrong: 'Skips a crate that is too heavy', shows: { weights: [4, 9, 2], limit: 8 } },
  ],
  questions: [
    { q: 'Why does the lowest price never fall when a crate is added?', a: 'Take the cheapest plan for one crate more and leave its last crate out. No ride gets heavier, and no ride gets dearer, so the shorter row costs no more than that.' },
    { q: 'Can I do without the heap?', a: 'Yes. A queue that can tell its smallest entry can be built from two stacks, and then all of it takes n steps. Or use a sorted tree and delete the void offers at once. The heap with late deletion is the shortest of the three in most languages.' },
    { q: 'What if each ride has a fixed price on top?', a: 'Add it to every offer, the rest stays. The two facts behind the method still hold: the price never falls, and a longer ride is never cheaper than a shorter one with the same heaviest crate.' },
    { q: 'Why may an offer stay in the heap although it is void?', a: 'It does no harm as long as it is not on top, because only the top is used. When it gets there, one look at its two crates tells that it is void. Each offer is thrown out once at most, so this costs little.' },
    { q: 'What if the number of rides is limited as well?', a: 'Then the price needs a second number, the rides so far, and the table gets one row for each of them. The same queue works within each row.' },
  ],
  related: ['largest-value-in-every-window', 'cut-into-the-fewest-palindromes', 'most-pieces-with-growing-sums', 'can-a-text-be-cut-into-words', 'cheapest-tickets-for-travel-days'],
}
