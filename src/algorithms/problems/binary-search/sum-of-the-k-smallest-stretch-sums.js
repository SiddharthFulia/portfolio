const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const trips = (n) => (n === 1 ? '1 trip' : `${n} trips`)
const cost = (tolls, a, b) => tolls.slice(a, b + 1).reduce((s, x) => s + x, 0)
// the triangle of all trips: a row for each first station, a column for each last one
const triangle = (tolls) => tolls.map((_, a) => tolls.map((_, b) => (b < a ? '' : cost(tolls, a, b))))
const cellsOf = (n) => range(0, n).flatMap((a) => range(a, n).map((b) => [a, b]))
const axes = (n) => ({ top: range(0, n).map(String), left: range(0, n).map(String) })
const sortedTrips = (tolls) => cellsOf(tolls.length).map(([a, b]) => [cost(tolls, a, b), a, b]).sort((x, y) => x[0] - y[0] || x[1] - y[1])
const equalTolls = ({ tolls, k }) => { let left = k, total = 0; for (let n = 1; left > 0; n++) { const many = Math.min(left, tolls.length - n + 1); total += many * n * tolls[0]; left -= many } return total }

// one walk of the window: for each last station where the window begins, what falls out and what stands in it
function walkOf(tolls, limit) {
  const stops = []
  let left = 0, window = 0, inside = 0, count = 0, total = 0
  tolls.forEach((toll, end) => {
    window += toll
    inside += toll * (end - left + 1)
    const grown = window, full = inside, before = left, out = []
    while (window > limit) { out.push(window); inside -= window; window -= tolls[left]; left++ }
    count += end - left + 1
    total += inside
    stops.push({ end, toll, grown, full, before, left, out, window, inside, count, total, fit: end - left + 1 })
  })
  return { stops, count, total }
}

export default {
  rank: 8022,
  title: 'Sum of the k smallest stretch sums',
  known: ['binary search on the answer', 'sliding window'],
  also: ['total of the first k sorted subarray sums', 'k smallest sums of contiguous parts', 'prefix of the sorted list of range sums'],
  level: 'very hard',
  sections: ['two-pointers', 'arrays'],
  parts: { 'binary-search': 'k-th-of-many' },
  tags: ['binary search', 'two pointers'],
  topics: ['searching', 'arrays'],
  about: 'Sort the sums of all stretches of a list and add up the first k. There are billions of them, so they must be added without being listed.',

  task: [
    'Along a road stand toll stations, and `tolls[i]` is the price at station `i`, counted from 0. A trip passes one or more stations in a row and pays at each of them. So for every first and every last station there is one trip.',
    'Write down what every possible trip costs, the cheapest first. Trips with the same cost are listed one by one. Return what the first `k` of them cost together.',
  ],
  call: {
    name: 'cheapestTrips',
    takes: {
      tolls: { type: 'int[]', label: 'Toll at each station', min: 1, max: 1000, least: 1, upTo: 100000, most: 6 },
      k: { type: 'int', label: 'How many trips, k', min: 1, max: 1000000000, most: 21 },
    },
    gives: 'long',
    valid: ({ tolls, k }) => (k <= (tolls.length * (tolls.length + 1)) / 2 ? undefined : `There are only ${trips((tolls.length * (tolls.length + 1)) / 2)} past ${tolls.length === 1 ? 'one station' : `${tolls.length} stations`}.`),
  },
  examples: [
    { in: { tolls: [2, 1, 3, 1, 2], k: 6 }, out: 12, why: 'In order the 15 costs are 1, 1, 2, 2, 3, 3, 3, 4, 4, 5 and so on. The first six make 12. Only two of the three trips for 3 belong to them.' },
    { in: { tolls: [4, 1, 9], k: 4 }, out: 19, why: 'The six costs are 1, 4, 5, 9, 10 and 14. Two stations together for 5 are cheaper than the last one alone for 9.' },
    { in: { tolls: [2, 2, 2], k: 6 }, out: 20, why: 'All trips count: three for 2, two for 4 and one for 6.' },
  ],
  limits: [
    { is: '1 to 100,000 stations', so: 'They make up to 5 billion trips. Nobody can store or sort that many costs.' },
    { is: 'Tolls from 1 to 1,000', so: 'No toll is 0, so a longer trip from the same station always costs more. The whole road costs 100 million at most.' },
    { is: 'k from 1 to 1,000,000,000, never more than there are trips', so: 'Taking the next cheapest trip k times is too slow as well. The total can reach 5 million billion and needs 64 bits.' },
  ],
  hints: [
    'If you knew the cost of trip number k, all cheaper ones would belong to the answer. So two questions are left: what does this trip cost, and what do all cheaper ones cost together?',
    'For a given limit you can count the trips that cost no more with one walk along the road: for each last station, how far back may the trip begin?',
    'The same walk can add the costs. When the next station comes in, every trip in the window gets dearer by the same toll. At the end think about trips that cost exactly as much as number k.',
  ],
  asks: {
    views: { tolls: { type: 'row', label: 'tolls' }, trips: { type: 'grid', label: 'each trip: row first, column last station', look: 'table' } },
    *steps({ tolls, k }) {
      const n = tolls.length, all = triangle(tolls), none = all.map((row) => row.map(() => '')), base = { ...axes(n), tone: {} }
      yield { say: 'Five toll stations stand along a road, counted from 0. At station 2 a driver pays 3.', vars: { k }, tolls: { cells: tolls, tone: { now: [2] } }, trips: { ...base, rows: none } }
      yield { say: 'The trip from station 1 to station 3 passes three of them and costs 1 + 3 + 1 = 5.', vars: { k }, tolls: { cells: tolls, tone: { now: [1, 2, 3] }, span: { trip: [1, 3] } }, trips: { ...base, rows: none.map((row, a) => row.map((_, b) => (a === 1 && b === 3 ? 5 : ''))), tone: { now: [[1, 3]] } } }
      yield { say: 'There are 15 trips, from 1 for a single station up to 9 for the whole road.', vars: { k }, tolls: { cells: tolls, tone: {}, span: {} }, trips: { ...base, rows: all } }
      yield { say: 'k = 6: take the six cheapest, 1, 1, 2, 2, 3 and 3. A third trip costs 3 too, but it is number 7 and does not count.', vars: { k }, trips: { ...base, rows: all, tone: { good: [[1, 1], [3, 3], [0, 0], [4, 4], [0, 1], [2, 2]], bad: [[3, 4]] } } }
      yield { say: 'Together that is 12. Only this total is asked for, not the trips.', vars: { k, answer: 12 }, trips: { ...base, rows: all, tone: { good: [[1, 1], [3, 3], [0, 0], [4, 4], [0, 1], [2, 2]] } } }
    },
  },
  hidden: [
    { name: 'One station', in: { tolls: [7], k: 1 }, breaks: 'A search whose upper end is never the answer. Only one trip exists, and it costs as much as the whole road.' },
    { name: 'The cheapest one only', in: { tolls: [5, 3, 4, 3], k: 1 }, breaks: 'Adding all trips that cost as much as the last one. Two cost 3, and only one of them is asked for.', catches: ['Adds every trip of the same cost'] },
    { name: 'Equal tolls', in: { tolls: [2, 2, 2, 2], k: 6 }, breaks: 'Taking one trip for 4, or all three of them. Four trips for 2 come first, so two for 4 belong to the answer.', catches: ['Adds the last cost only once', 'Adds every trip of the same cost'] },
    { name: 'A dear station in the middle', in: { tolls: [1, 1, 9, 1, 1], k: 6 }, breaks: 'Taking short trips first. Both trips past two cheap stations cost less than the single dear one.', catches: ['Takes the shortest trips first'] },
    { name: 'Several fall out at once', in: { tolls: [1, 2, 1, 6, 1], k: 7 }, breaks: 'Taking off a toll when a station leaves the window. The whole trip that began there leaves the total.', catches: ['Takes off one toll and not the whole trip'] },
    { name: 'Every trip there is', in: { tolls: [3, 1, 2, 5], k: 10 }, breaks: 'Counting only the longest trip for each last station. All shorter ones inside it count as well.', catches: ['Adds only the longest trip of a window'] },
    { name: 'The highest tolls', in: { tolls: [1000, 1000, 1, 1000], k: 9 }, breaks: 'A table or a search made for small costs. The whole road costs 3,001 here.' },
    { name: 'Two thousand stations', size: 2000, make: (r, n) => ({ tolls: r.ints(n, 1, 1000), k: Math.ceil(n * n * 0.175) }), breaks: 'Short trips first. Among two million trips many long ones past cheap stations come before short ones past dear ones.', catches: ['Takes the shortest trips first'] },
    { name: 'Largest size, few trips', size: 100000, make: (r, n) => ({ tolls: r.ints(n, 1, 1000), k: n }), breaks: 'Writing down the costs of all trips before the first one is added. There are 5 billion, which would fill 40 gigabytes.', catches: ['all-trips'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Taking the next cheapest trip k times. With hundreds of millions of trips even a heap is far too slow.', catches: ['all-trips', 'cheapest-next'] },
    { name: 'Largest size, every toll 1,000', size: 100000, make: (r, n) => ({ tolls: Array(n).fill(1000), k: Math.min(1000000000, (n * (n + 1)) / 2) }), want: equalTolls, breaks: 'A total in 32 bits. Here it is more than 5 million billion, the largest that is possible.', catches: ['all-trips', 'cheapest-next'] },
    { name: 'Largest size, every toll 1', size: 100000, make: (r, n) => ({ tolls: Array(n).fill(1), k: Math.min(999999999, Math.floor((n * n) / 2)) }), want: equalTolls, breaks: 'Mending the ties carelessly. At the border almost 90,000 trips cost the same, and only some of them count.', catches: ['all-trips', 'cheapest-next', 'Adds every trip of the same cost', 'Adds the last cost only once'] },
  ],
  random(r, n = r.int(1, 6)) {
    const all = (n * (n + 1)) / 2
    if (n > 6) return { tolls: r.ints(n, 1, 1000), k: Math.min(1000000000, r.int(Math.ceil(all / 8), Math.ceil(all / 5))) }
    return { tolls: r.ints(n, 1, r.pick([2, 4, 9])), k: r.int(1, all) }
  },
  // tolls without a pattern, and a k that is a fifth of all trips
  worst(n) { return { tolls: range(0, n).map((i) => 1 + ((i * 7919 + 31) % 997)), k: Math.min(1000000000, Math.ceil((n * (n + 1)) / 10)) } },

  approaches: [
    {
      id: 'all-trips',
      name: 'Write down every trip and sort',
      time: 'O(n² log n)', space: 'O(n²)',
      cost: 'n stations make n · (n + 1) / 2 trips. For 2,000 stations that is 2 million costs to sort, for 100,000 it is 5 billion, and there is no room for them.',
      idea: [
        'Start at each station and drive on to the end of the road. After every station you know the cost of one more trip: the cost before plus one toll.',
        'When all costs are written down, sort them and add up the first `k`.',
      ],
      right: 'Each trip has one first and one last station, and both loops together run through every such pair once. So the list holds every cost exactly as often as it occurs. Sorted, its first k entries are what the task asks for, equal costs included.',
      use: 'For a few thousand stations at most, and as a check for the other ways.',
      views: { tolls: { type: 'row', label: 'tolls' }, trips: { type: 'grid', label: 'each trip: row first, column last station', look: 'table' } },
      *steps({ tolls, k }) {
        const n = tolls.length, all = triangle(tolls), base = axes(n)
        yield { at: 'begin', say: `${n === 1 ? 'One station makes' : `${n} stations make`} ${trips((n * (n + 1)) / 2)}. Make room for that many costs.`, vars: { k }, tolls: { cells: tolls }, trips: { ...base, rows: all.map((row) => row.map(() => '')) } }
        for (let a = 0; a < n; a++) yield { at: 'write', say: `From station ${a}: ${all[a].slice(a).join(', ')}. ${a === n - 1 ? 'There is no station behind it.' : a ? 'Again each cost is the one before plus the next toll.' : 'Each cost is the one before plus the next toll.'}`, vars: { k, start: a }, tolls: { cells: tolls, tone: { now: range(a, n) }, span: { trips: [a, n - 1] } }, trips: { ...base, rows: all.map((row, i) => row.map((x) => (i <= a ? x : ''))), tone: { now: range(a, n).map((b) => [a, b]) } } }
        const list = sortedTrips(tolls), first = list.slice(0, k), limit = first.at(-1)[0], ties = list.slice(k).filter(([x]) => x === limit), total = first.reduce((s, [x]) => s + x, 0)
        yield { at: 'sort', say: `Sort them. The cheapest ${k === 1 ? 'one costs' : `${k} cost`} ${k > 9 ? `${first.slice(0, 7).map(([x]) => x).join(', ')} and so on up to ${limit}` : first.map(([x]) => x).join(', ')}.`, vars: { k }, tolls: { cells: tolls, tone: {}, span: {} }, trips: { ...base, rows: all, tone: { good: first.map(([, a, b]) => [a, b]) } } }
        yield { at: 'done', say: `Together that is ${total}. ${ties.length ? `${ties.length === 1 ? 'One more trip costs' : `${ties.length} more trips cost`} ${limit} as well, but the first ${k} are complete.` : 'All others cost more.'}`, vars: { k, total }, trips: { ...base, rows: all, tone: { good: first.map(([, a, b]) => [a, b]), bad: ties.map(([, a, b]) => [a, b]) } } }
        return total
      },
      code: {
        python: `
def cheapest_trips(tolls, k):
    costs = []                                 #@ begin
    for start in range(len(tolls)):
        cost = 0
        for end in range(start, len(tolls)):
            cost += tolls[end]
            costs.append(cost)                 #@ write
    costs.sort()                               #@ sort
    return sum(costs[:k])                      #@ done
`,
        js: `
function cheapestTrips(tolls, k) {
  const n = tolls.length;
  const costs = new Float64Array((n * (n + 1)) / 2);   //@ begin
  let at = 0;
  for (let start = 0; start < n; start++) {
    let cost = 0;
    for (let end = start; end < n; end++) {
      cost += tolls[end];
      costs[at++] = cost;                      //@ write
    }
  }
  costs.sort();                                //@ sort
  let total = 0;
  for (let i = 0; i < k; i++) total += costs[i];   //@ done
  return total;                                //@ done
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long cheapestTrips(int[] tolls, int k) {
    int n = tolls.length;
    long[] costs = new long[n * (n + 1) / 2];    //@ begin
    int at = 0;
    for (int start = 0; start < n; start++) {
      long cost = 0;
      for (int end = start; end < n; end++) {
        cost += tolls[end];
        costs[at++] = cost;                      //@ write
      }
    }
    Arrays.sort(costs);                          //@ sort
    long total = 0;
    for (int i = 0; i < k; i++) total += costs[i];   //@ done
    return total;                                //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long cheapestTrips(const vector<int>& tolls, int k) {
  size_t n = tolls.size();
  vector<long long> costs;
  costs.reserve(n * (n + 1) / 2);              //@ begin
  for (size_t start = 0; start < n; start++) {
    long long cost = 0;
    for (size_t end = start; end < n; end++) {
      cost += tolls[end];
      costs.push_back(cost);                   //@ write
    }
  }
  sort(costs.begin(), costs.end());            //@ sort
  long long total = 0;
  for (int i = 0; i < k; i++) total += costs[i];   //@ done
  return total;                                //@ done
}
`,
      },
    },
    {
      id: 'cheapest-next',
      name: 'Take the cheapest trip k times',
      time: 'O(n + k log n)', space: 'O(n)',
      growth: false,
      cost: 'Each of the k trips comes out of a heap with at most n entries, about 17 levels for 100,000 stations. 100,000 trips are done in a moment, a billion would take minutes.',
      idea: [
        'From one first station the costs rise with every further station. So each row of trips is sorted already, and only its first trip that has not been taken can be the next one.',
        'Keep these candidates in a heap, one for each first station. Take out the cheapest, add it to the total, and put in the trip that goes one station further.',
      ],
      right: 'Any trip that has not been taken costs at least as much as the candidate of its own row, because tolls are never negative. The heap gives the cheapest of all candidates, so no trip outside the heap is cheaper. That makes each trip that comes out the next one in the sorted list.',
      use: 'When k is not much larger than n, or when the trips are wanted one after the other and you do not know yet how many.',
      views: { trips: { type: 'grid', label: 'each trip: row first, column last station', look: 'table' } },
      *steps({ tolls, k }) {
        const n = tolls.length, all = triangle(tolls), base = { ...axes(n), rows: all }, front = range(0, n), taken = []
        const waiting = () => front.flatMap((b, a) => (b < n ? [[a, b]] : []))
        let total = 0
        yield { at: 'begin', say: `Every row rises to the right. So ${n === 1 ? 'the only candidate is the trip past one station' : `the next trip is one of ${n} candidates, the first of each row`}.`, vars: { k, total }, trips: { ...base, tone: { pair: waiting() } } }
        for (let round = 1; round <= k; round++) {
          const [a, b] = waiting().reduce((x, y) => (all[y[0]][y[1]] < all[x[0]][x[1]] ? y : x)), c = all[a][b]
          total += c
          front[a]++
          const more = front[a] < n
          yield { at: ['take', ...(more ? ['next'] : [])], say: `Number ${round}: the cheapest candidate costs ${c}, in row ${a}. ${round === k ? `That makes ${total}.` : more ? `Its place goes to the ${all[a][b + 1]} beside it.` : 'This row is finished.'}`, vars: { k, total }, trips: { ...base, tone: { now: [[a, b]], good: [...taken], pair: waiting() } } }
          taken.push([a, b])
        }
        yield { at: 'done', say: `${k === 1 ? 'One trip is' : `${k} trips are`} taken. Together they cost ${total}.`, vars: { k, total }, trips: { ...base, tone: { good: taken } } }
        return total
      },
      code: {
        python: `
from heapq import heapify, heappop, heappush

def cheapest_trips(tolls, k):
    heap = [(toll, end) for end, toll in enumerate(tolls)]   #@ begin
    heapify(heap)                              #@ begin
    total = 0
    for _ in range(k):
        cost, end = heappop(heap)              #@ take
        total += cost                          #@ take
        if end + 1 < len(tolls):
            heappush(heap, (cost + tolls[end + 1], end + 1))   #@ next
    return total                               #@ done
`,
        js: `
function cheapestTrips(tolls, k) {
  const costs = tolls.slice(), ends = tolls.map((_, i) => i);   //@ begin
  let size = tolls.length, total = 0;

  function sink(at) {
    const cost = costs[at], end = ends[at];
    while (2 * at + 1 < size) {
      let child = 2 * at + 1;
      if (child + 1 < size && costs[child + 1] < costs[child]) child++;
      if (costs[child] >= cost) break;
      costs[at] = costs[child];
      ends[at] = ends[child];
      at = child;
    }
    costs[at] = cost;
    ends[at] = end;
  }

  for (let i = (size >> 1) - 1; i >= 0; i--) sink(i);   //@ begin
  for (let round = 0; round < k; round++) {
    total += costs[0];                         //@ take
    if (ends[0] + 1 < tolls.length) {
      ends[0]++;
      costs[0] += tolls[ends[0]];              //@ next
    } else {
      size--;
      costs[0] = costs[size];
      ends[0] = ends[size];
    }
    sink(0);                                   //@ take
  }
  return total;                                //@ done
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static long cheapestTrips(int[] tolls, int k) {
    PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    for (int i = 0; i < tolls.length; i++) heap.add(new long[] {tolls[i], i});   //@ begin
    long total = 0;
    for (int round = 0; round < k; round++) {
      long[] trip = heap.poll();                 //@ take
      total += trip[0];                          //@ take
      int further = (int) trip[1] + 1;
      if (further < tolls.length) {
        heap.add(new long[] {trip[0] + tolls[further], further});   //@ next
      }
    }
    return total;                                //@ done
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

long long cheapestTrips(const vector<int>& tolls, int k) {
  typedef pair<long long, int> Trip;
  int n = tolls.size();
  priority_queue<Trip, vector<Trip>, greater<Trip>> heap;
  for (int i = 0; i < n; i++) heap.push({tolls[i], i});   //@ begin
  long long total = 0;
  for (int round = 0; round < k; round++) {
    Trip trip = heap.top();                    //@ take
    heap.pop();                                //@ take
    total += trip.first;                       //@ take
    int further = trip.second + 1;
    if (further < n) heap.push({trip.first + tolls[further], further});   //@ next
  }
  return total;                                //@ done
}
`,
      },
    },
    {
      id: 'find-the-border',
      name: 'Find the cost of trip k, then add up to it',
      time: 'O(n log S)', space: 'O(1)',
      cost: 'S is the cost of the whole road, 100 million at most, so 27 guesses are enough. Each one is a walk along the road, so 100,000 stations take about 5 million steps, whatever k is.',
      idea: [
        'Guess a limit and count the trips that cost no more. For each last station the allowed trips are neighbours in the triangle: they begin anywhere between `left` and that station. A window that only moves forward finds `left`. Halve until you have the smallest limit that lets in k trips. That is the cost of trip k.',
        'The same walk can add the costs. Keep in `inside` what all trips that end here cost together. A new station makes each of them dearer by its toll and adds one of its own. When `left` moves on, one whole trip leaves, and its cost is the sum of the window.',
        'The walk for the final limit may let in more than k trips. But one less would let in fewer than k, so all that are too many cost exactly the limit. Take them off.',
      ],
      right: 'A higher limit never lets in fewer trips, so halving finds the smallest limit S with at least k of them. Below S there are fewer than k trips, and all of these belong to the answer. The remaining ones cost exactly S. The walk adds all trips up to S, count − k too many, and every one of these can be a trip for S. So total − (count − k) · S is the sum of the first k, no matter which of the equal trips come first.',
      use: 'When k is huge and the sum of the values in a window only grows with its length. The same plan adds up the k largest, or any sorted list that can be counted but not written down.',
      views: { limit: { type: 'line', label: 'cost of trip k: above lo, up to hi' }, tolls: { type: 'row', label: 'tolls' }, trips: { type: 'grid', label: 'each trip: row first, column last station', look: 'table' } },
      *steps({ tolls, k }) {
        const n = tolls.length, all = triangle(tolls), base = { ...axes(n), rows: all }, whole = cost(tolls, 0, n - 1)
        let lo = 0, hi = whole, tries = 0
        const line = (more = {}) => ({ from: 0, to: whole, points: [lo, hi], at: { lo, hi }, span: { open: [lo, hi] }, tone: {}, ...more })
        const upTo = (limit, last = n - 1) => cellsOf(n).filter(([a, b]) => b <= last && all[a][b] <= limit)
        yield { at: 'begin', say: `Rows rise to the right, columns rise to the top. The cost of trip ${k} lies above 0 and is at most ${whole}, the whole road.`, vars: { k, lo, hi }, limit: line(), tolls: { cells: tolls }, trips: { ...base, tone: {} } }
        while (hi - lo > 1) {
          const guess = Math.floor((lo + hi) / 2), w = walkOf(tolls, guess), was = [lo, hi]
          if (!tries++) {
            yield { at: 'guess', say: `Guess ${guess}. How many trips cost ${guess} or less? Let the last station move from left to right.`, vars: { k, guess, count: 0 }, limit: line({ points: [lo, guess, hi], at: { guess }, tone: { now: [guess] } }), trips: { ...base, tone: {} } }
            for (const s of w.stops) yield { at: ['grow', ...(s.out.length ? ['shrink'] : []), 'count'], say: s.out.length ? `Up to station ${s.end} the window costs ${s.grown}, too much. ${s.left > s.end ? 'Even this station alone is too dear, so no trip ends here.' : `Begin at ${s.left}: ${s.window}. ${s.fit === 1 ? 'Only one trip fits' : `${s.fit} trips fit`}, ${s.count} in all.`}` : `Station ${s.end} comes in, and the window costs ${s.window}. ${s.fit === 1 ? '1 trip ends' : s.fit === 2 ? 'Both trips that end' : `All ${s.fit} trips that end`} here ${s.fit === 1 ? 'and fits' : 'fit'}, ${s.count} in all.`, vars: { k, guess, left: s.left, window: s.window, count: s.count }, tolls: { cells: tolls, tone: { bad: range(s.before, s.left), now: range(s.left, s.end + 1) }, span: s.left <= s.end ? { window: [s.left, s.end] } : {} }, trips: { ...base, tone: { good: [...upTo(guess, s.end - 1), ...range(s.left, s.end + 1).map((a) => [a, s.end])], bad: range(s.before, s.left).map((a) => [a, s.end]) } } }
          }
          const enough = w.count >= k
          if (enough) hi = guess; else lo = guess
          yield { at: [...(tries === 1 ? [] : ['guess']), enough ? 'enough' : 'few'], say: `${tries === 1 ? '' : `Guess ${guess}. `}${w.count === 1 ? '1 trip costs' : `${w.count || 'No'} trips cost`} ${guess} or less. ${enough ? `That is enough for ${k}, so trip ${k} costs ${guess} at most.` : `That is fewer than ${k}, so trip ${k} costs more than ${guess}.`}`, vars: { k, lo, hi, count: w.count }, limit: line({ points: [...new Set([...was, guess])], at: { guess }, tone: { [enough ? 'good' : 'bad']: [guess] } }), tolls: { cells: tolls, tone: {}, span: {} }, trips: { ...base, tone: { [enough ? 'good' : 'bad']: upTo(guess) } } }
        }
        const w = walkOf(tolls, hi), extra = w.count - k
        yield { at: 'again', say: `So trip ${k} costs ${hi}. Walk once more with this limit, and now look at the costs.`, vars: { k, limit: hi, total: 0 }, limit: line({ points: [hi], at: { limit: hi }, tone: { good: [hi] }, span: {} }), trips: { ...base, tone: {} } }
        for (const s of w.stops) yield { at: ['grow', 'inside', ...(s.out.length ? ['leave', 'shrink'] : []), 'total'], say: `Station ${s.end}: ${s.end === s.before ? `one trip, ${s.toll}` : `${s.end - s.before + 1} trips pay ${s.toll} more, ${s.full} together`}. ${s.out.length ? `${s.out.join(' and ')} ${s.out.length > 1 ? 'are' : 'is'} above ${hi}, take ${s.out.length > 1 ? 'them' : 'it'} out. ` : ''}${s.out.length ? `That leaves ${s.inside || 'nothing'}, total` : 'Total'} ${s.total}.`, vars: { left: s.left, window: s.window, inside: s.inside, total: s.total }, tolls: { cells: tolls, tone: { bad: range(s.before, s.left), now: range(s.left, s.end + 1) }, span: s.left <= s.end ? { window: [s.left, s.end] } : {} }, trips: { ...base, tone: { good: upTo(hi, s.end - 1), now: range(s.left, s.end + 1).map((a) => [a, s.end]), bad: range(s.before, s.left).map((a) => [a, s.end]) } } }
        const answer = w.total - extra * hi, ties = upTo(hi).filter(([a, b]) => all[a][b] === hi), dropped = ties.slice(ties.length - extra)
        yield { at: 'repair', say: extra ? `${w.count} trips cost ${w.total}, but only ${k} are asked for. The ${extra === 1 ? 'one' : extra} too many cost${extra === 1 ? 's' : ''} ${hi}${extra === 1 ? '' : ' each'}: ${w.total} − ${extra} · ${hi} = ${answer}.` : `Exactly ${k === 1 ? 'one trip' : `${k} trips`} came in, none too many. The answer is ${answer}.`, vars: { k, count: w.count, total: w.total, answer }, tolls: { cells: tolls, tone: {}, span: {} }, trips: { ...base, tone: { good: upTo(hi).filter((c) => !dropped.includes(c)), bad: dropped } } }
        return answer
      },
      code: {
        python: `
def cheapest_trips(tolls, k):
    lo, hi = 0, sum(tolls)                     #@ begin
    while hi - lo > 1:
        guess = (lo + hi) // 2                 #@ guess
        if walk(tolls, guess)[0] >= k:
            hi = guess                         #@ enough
        else:
            lo = guess                         #@ few
    count, total = walk(tolls, hi)             #@ again
    return total - (count - k) * hi            #@ repair

def walk(tolls, limit):
    left = window = inside = count = total = 0
    for end, toll in enumerate(tolls):
        window += toll                         #@ grow
        inside += toll * (end - left + 1)      #@ inside
        while window > limit:
            inside -= window                   #@ leave
            window -= tolls[left]              #@ shrink
            left += 1                          #@ shrink
        count += end - left + 1                #@ count
        total += inside                        #@ total
    return count, total
`,
        js: `
function cheapestTrips(tolls, k) {
  let lo = 0, hi = 0;                          //@ begin
  for (const toll of tolls) hi += toll;        //@ begin
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);   //@ guess
    if (walk(tolls, guess)[0] >= k) hi = guess;   //@ enough
    else lo = guess;                           //@ few
  }
  const [count, total] = walk(tolls, hi);      //@ again
  return total - (count - k) * hi;             //@ repair
}

function walk(tolls, limit) {
  let left = 0, window = 0, inside = 0, count = 0, total = 0;
  for (let end = 0; end < tolls.length; end++) {
    window += tolls[end];                      //@ grow
    inside += tolls[end] * (end - left + 1);   //@ inside
    while (window > limit) {
      inside -= window;                        //@ leave
      window -= tolls[left];                   //@ shrink
      left++;                                  //@ shrink
    }
    count += end - left + 1;                   //@ count
    total += inside;                           //@ total
  }
  return [count, total];
}
`,
        java: `
class Solution {
  static long cheapestTrips(int[] tolls, int k) {
    long lo = 0, hi = 0;                         //@ begin
    for (int toll : tolls) hi += toll;           //@ begin
    while (hi - lo > 1) {
      long guess = (lo + hi) / 2;                //@ guess
      if (walk(tolls, guess)[0] >= k) hi = guess;   //@ enough
      else lo = guess;                           //@ few
    }
    long[] found = walk(tolls, hi);              //@ again
    return found[1] - (found[0] - k) * hi;       //@ repair
  }

  static long[] walk(int[] tolls, long limit) {
    int left = 0;
    long window = 0, inside = 0, count = 0, total = 0;
    for (int end = 0; end < tolls.length; end++) {
      window += tolls[end];                      //@ grow
      inside += (long) tolls[end] * (end - left + 1);   //@ inside
      while (window > limit) {
        inside -= window;                        //@ leave
        window -= tolls[left];                   //@ shrink
        left++;                                  //@ shrink
      }
      count += end - left + 1;                   //@ count
      total += inside;                           //@ total
    }
    return new long[] {count, total};
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

pair<long long, long long> walk(const vector<int>& tolls, long long limit) {
  int left = 0, n = tolls.size();
  long long window = 0, inside = 0, count = 0, total = 0;
  for (int end = 0; end < n; end++) {
    window += tolls[end];                      //@ grow
    inside += (long long)tolls[end] * (end - left + 1);   //@ inside
    while (window > limit) {
      inside -= window;                        //@ leave
      window -= tolls[left];                   //@ shrink
      left++;                                  //@ shrink
    }
    count += end - left + 1;                   //@ count
    total += inside;                           //@ total
  }
  return {count, total};
}

long long cheapestTrips(const vector<int>& tolls, int k) {
  long long lo = 0, hi = 0;                    //@ begin
  for (int toll : tolls) hi += toll;           //@ begin
  while (hi - lo > 1) {
    long long guess = (lo + hi) / 2;           //@ guess
    if (walk(tolls, guess).first >= k) hi = guess;   //@ enough
    else lo = guess;                           //@ few
  }
  pair<long long, long long> found = walk(tolls, hi);   //@ again
  return found.second - (found.first - k) * hi;   //@ repair
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds every trip of the same cost',
      js: `
function cheapestTrips(tolls, k) {
  const walk = (limit) => {
    let left = 0, window = 0, inside = 0, count = 0, total = 0;
    tolls.forEach((toll, end) => {
      window += toll;
      inside += toll * (end - left + 1);
      while (window > limit) { inside -= window; window -= tolls[left]; left++; }
      count += end - left + 1;
      total += inside;
    });
    return [count, total];
  };
  let lo = 0, hi = tolls.reduce((a, b) => a + b, 0);
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    if (walk(guess)[0] >= k) hi = guess;
    else lo = guess;
  }
  return walk(hi)[1];
}
`,
    },
    {
      name: 'Adds the last cost only once',
      js: `
function cheapestTrips(tolls, k) {
  const walk = (limit) => {
    let left = 0, window = 0, inside = 0, count = 0, total = 0;
    tolls.forEach((toll, end) => {
      window += toll;
      inside += toll * (end - left + 1);
      while (window > limit) { inside -= window; window -= tolls[left]; left++; }
      count += end - left + 1;
      total += inside;
    });
    return [count, total];
  };
  let lo = 0, hi = tolls.reduce((a, b) => a + b, 0);
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    if (walk(guess)[0] >= k) hi = guess;
    else lo = guess;
  }
  return walk(hi - 1)[1] + hi;
}
`,
    },
    {
      name: 'Takes the shortest trips first',
      js: `
function cheapestTrips(tolls, k) {
  let total = 0, left = k;
  for (let length = 1; left > 0; length++) {
    const costs = [];
    let window = 0;
    for (let end = 0; end < tolls.length; end++) {
      window += tolls[end];
      if (end >= length) window -= tolls[end - length];
      if (end >= length - 1) costs.push(window);
    }
    costs.sort((a, b) => a - b);
    for (const cost of costs.slice(0, left)) total += cost;
    left -= Math.min(left, costs.length);
  }
  return total;
}
`,
    },
    {
      name: 'Adds only the longest trip of a window',
      js: `
function cheapestTrips(tolls, k) {
  const walk = (limit) => {
    let left = 0, window = 0, count = 0, total = 0;
    tolls.forEach((toll, end) => {
      window += toll;
      while (window > limit) { window -= tolls[left]; left++; }
      count += end - left + 1;
      total += window;
    });
    return [count, total];
  };
  let lo = 0, hi = tolls.reduce((a, b) => a + b, 0);
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    if (walk(guess)[0] >= k) hi = guess;
    else lo = guess;
  }
  const [count, total] = walk(hi);
  return total - (count - k) * hi;
}
`,
    },
    {
      name: 'Takes off one toll and not the whole trip',
      js: `
function cheapestTrips(tolls, k) {
  const walk = (limit) => {
    let left = 0, window = 0, inside = 0, count = 0, total = 0;
    tolls.forEach((toll, end) => {
      window += toll;
      inside += toll * (end - left + 1);
      while (window > limit) { inside -= tolls[left]; window -= tolls[left]; left++; }
      count += end - left + 1;
      total += inside;
    });
    return [count, total];
  };
  let lo = 0, hi = tolls.reduce((a, b) => a + b, 0);
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    if (walk(guess)[0] >= k) hi = guess;
    else lo = guess;
  }
  const [count, total] = walk(hi);
  return total - (count - k) * hi;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting all ties in', text: 'The smallest limit that lets in k trips often lets in a few more. They all cost the same as trip k, so their number times the limit has to come off again.', wrong: 'Adds every trip of the same cost', shows: { tolls: [2, 1, 3, 1, 2], k: 6 } },
    { title: 'Adding the last cost just once', text: 'Add all cheaper trips and then trip k itself: that is too little when several trips of this cost are among the first k. Count how many places are still free, and fill all of them.', wrong: 'Adds the last cost only once', shows: { tolls: [2, 2, 2, 2], k: 6 } },
    { title: 'Believing that short means cheap', text: 'One dear station can cost more than several cheap ones together. The number of stations says nothing about the order of the costs.', wrong: 'Takes the shortest trips first', shows: { tolls: [1, 1, 9, 1, 1], k: 6 } },
    { title: 'Forgetting what leaves with a station', text: 'When the window begins one station later, a whole trip is gone, the one that began there. Its cost is the sum of the window before the step, not the toll of that station.', wrong: 'Takes off one toll and not the whole trip', shows: { tolls: [1, 2, 1, 6, 1], k: 7 } },
    { title: 'Totals in 32 bits', text: 'The total reaches 5 million billion, far beyond `int`. Turn a toll into a 64-bit number before you multiply it. In JavaScript the answer still fits, since whole numbers are exact up to 9 million billion.' },
  ],
  questions: [
    { q: 'Why does the search end at a cost that really occurs?', a: 'Because the count changes only at costs that occur. Up to S there are at least k trips, up to S − 1 fewer than k. So at least one trip costs exactly S, and in the sorted list it stands at place k.' },
    { q: 'Does this work with tolls of 0 or below?', a: 'With 0 yes: a longer trip is then never cheaper, and that is all the window needs. With negative values no. The sum of a window could fall when it grows, and the count would need sorted running totals instead.' },
    { q: 'Could I use running totals of running totals?', a: 'Yes. With P as running totals, the trips that end at one station cost their number times P at the end, minus the sum of P at their beginnings. That sum comes from a second list of totals. It gives the same numbers as `inside` and takes O(n) space.' },
    { q: 'How do I get the trips from number a to number b?', a: 'Work out the answer for b and for a − 1, and subtract. The sum of the first k behaves like a running total over the sorted list nobody has written down.' },
    { q: 'How many trips can cost the same?', a: 'At most one per last station, because all tolls are above 0 and a later start always makes the trip cheaper. So at most n trips have to be taken off at the end.' },
  ],
  related: ['k-th-smallest-pair-difference', 'k-th-smallest-product-of-two-sorted-lists', 'count-stretches-with-small-product', 'shortest-stretch-with-enough-sum'],
}
