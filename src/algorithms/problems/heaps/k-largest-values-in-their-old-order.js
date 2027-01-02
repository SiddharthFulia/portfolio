const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (k) => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`
// Is stop a worse than stop b? Fewer points are, and with equal points the one further back on the route.
const worseIn = (points) => (a, b) => points[a] < points[b] || (points[a] === points[b] && a > b)
function sink(heap, worse, i = 0) {
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && worse(heap[kid], heap[first])) first = kid
    if (first === i) return i
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 11011,
  title: 'K largest values in their old order',
  also: ['subsequence of length k with the largest sum', 'top k in original order', 'keep k largest elements', 'heap of indices'],
  level: 'easy',
  sections: ['sorting', 'arrays'],
  parts: { heaps: 'top-k', sorting: 'k-th-largest' },
  tags: ['heap', 'sorting'],
  topics: ['heaps', 'sorting'],
  about: 'A city bus passes its sights in a fixed order and may stop at k of them. Choose the best ones, and name them in the order of the route.',

  task: [
    'A bus with visitors passes the sights of a city, always in the same order. `points[i]` tells how well people liked sight `i`. Some were a disappointment and have negative points. Today there is time for **exactly** `k` stops, and their points together should be as many as possible.',
    'Return the points of the `k` stops in the order in which the bus gets there. If several sights with equally many points could take the last place, the one that comes earlier on the route is chosen.',
  ],
  call: {
    name: 'bestStops',
    takes: {
      points: { type: 'int[]', label: 'Points along the route', min: -10000, max: 10000, least: 1, upTo: 200000, most: 8 },
      k: { type: 'int', label: 'Number of stops', min: 1, max: 200000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ points, k }) => (k > points.length ? `There are only ${points.length} sights on the route.` : undefined),
  },
  examples: [
    { in: { points: [3, 8, -2, 8, 5, 3, 9], k: 5 }, out: [3, 8, 8, 5, 9], why: 'The best are 9, 8, 8 and 5. For the last stop there are two sights with 3 points, and the first one on the route is taken. The bus comes to it before all others.' },
    { in: { points: [5, 12, 5], k: 2 }, out: [5, 12], why: 'The 12 and one of the two 5s. It is the first 5, so it stands in front of the 12.' },
    { in: { points: [-4, 6, -1], k: 2 }, out: [6, -1], why: 'There have to be two stops, so one with negative points is among them. The -1 costs less than the -4.' },
  ],
  limits: [
    { is: '1 to 200,000 sights, and `k` from 1 up to all of them', so: 'Searching the best one k times can take billions of looks.' },
    { is: '-10,000 to 10,000 points for each', so: 'Many sights will have equally many points, so the rule about the earlier one matters.' },
  ],
  hints: [
    'Sorting the points shows which ones are the largest. But what do you lose by that, and what could you sort instead?',
    'Sort the places, or keep them in a heap, and compare by the points behind them. Which of two places wins if the points are equal?',
    'Once you know the k places, how do you get them into the order of the route?',
  ],
  asks: {
    views: { route: { type: 'row', label: 'points along the route' }, stops: { type: 'row', label: 'the stops', index: false } },
    *steps({ points, k }) {
      const draw = (say, tone, stops = []) => ({ say, route: { cells: points, tone }, stops: { cells: stops, tone: { good: range(0, stops.length) } } })
      yield draw(`Seven sights in the order of the route. The bus may stop at ${k} of them.`, {})
      yield draw('The best four are clear: 9, 8, 8 and 5.', { good: [1, 3, 4, 6] })
      yield draw('For the fifth stop there are two sights with 3 points.', { good: [1, 3, 4, 6], pair: [0, 5] })
      yield draw('The one that comes earlier is taken. The other one and the -2 are left out.', { good: [0, 1, 3, 4, 6], bad: [2, 5] })
      yield draw('The answer follows the route: 3, 8, 8, 5, 9. It is not sorted by points.', { good: [0, 1, 3, 4, 6], gone: [2, 5] }, [3, 8, 8, 5, 9])
    },
  },
  hidden: [
    { name: 'One sight', in: { points: [-7], k: 1 }, breaks: 'Leaving out a sight because its points are negative. There has to be one stop.', catches: ['Leaves out negative points'] },
    { name: 'Every sight', in: { points: [2, 9, -4, 7], k: 4 }, breaks: 'Sorting by points. All four are stops, and the route stays as it is.', catches: ['Returns them sorted by points', 'Leaves out negative points'] },
    { name: 'The best one comes last', in: { points: [4, 4, 9], k: 2 }, breaks: 'Walking along and stopping wherever there are at least 4 points. Then both stops are used up before the 9.', catches: ['Stops at the first k that reach the limit'] },
    { name: 'Three equal ones for one place', in: { points: [10, 6, 6, 6], k: 2 }, breaks: 'Taking everything that has as many points as the last one. That would be four stops.', catches: ['Takes all that have as many points as the last one'] },
    { name: 'Equal points before and behind', in: { points: [1, 20, 1, 30, 1], k: 3 }, breaks: 'Taking the last of equal sights. The first 1 counts, so it stands in front.', catches: ['Takes the later one of equal sights'] },
    { name: 'The same points in two places', in: { points: [5, 7, 5], k: 3 }, breaks: 'Looking up the place of a number in the list. For both 5s that finds the first one.', catches: ['Finds equal sights at the same place'] },
    { name: 'Good ones far apart', in: { points: [50, 1, 2, 1, 60], k: 2 }, breaks: 'Believing that the stops have to lie next to each other.', catches: ['Takes k neighbours'] },
    { name: 'Nothing but disappointments', in: { points: [-3, -9, -1, -9, -5], k: 3 }, breaks: 'Comparing the amounts without the minus. The best three are -1, -3 and -5.', catches: ['Leaves out negative points', 'Returns them sorted by points'] },
    { name: 'Most and fewest points', in: { points: [-10000, 10000, 0, -10000], k: 3 }, breaks: 'A start value that is not small enough. One of the two sights with -10,000 points has to be taken.', catches: ['Takes the later one of equal sights', 'Takes all that have as many points as the last one'] },
    { name: 'Largest size, half of them', size: 200000, make: (r, n) => ({ points: r.ints(n, -10000, 10000), k: Math.max(1, n >> 1) }), breaks: 'Going through the whole route for each stop. That makes 20 billion looks.', catches: ['search-k-times', 'Returns them sorted by points'] },
    { name: 'Largest size, all equally good', size: 200000, make: (r, n) => ({ points: range(0, n).map((i) => (i < n - 10 ? 0 : 1)), k: n - Math.min(20, n >> 1) }), want: ({ points, k }) => [...Array(k - 10).fill(0), ...Array(10).fill(1)], breaks: 'Equal points treated in a wrong way. Nearly all have 0 points, and the only better ones are at the very end.', catches: ['search-k-times', 'Takes all that have as many points as the last one', 'Stops at the first k that reach the limit'] },
    { name: 'Largest size, only ten stops', size: 200000, make: (r, n) => ({ points: r.ints(n, -10000, 10000), k: Math.min(10, n) }), breaks: 'Keeping the wrong ten. The one that is thrown out has to be the worst, not the best.', catches: ['Throws out the best in place of the worst', 'Takes k neighbours'] },
    { name: 'Largest size, better and better', size: 200000, make: (r, n) => ({ points: range(0, n).map((i) => Math.floor((i * 20000) / (n - 1)) - 10000), k: Math.max(1, n >> 1) }), want: ({ points, k }) => points.slice(points.length - k), breaks: 'Searching for each stop anew. Each sight is at least as good as all before it, so every one has to come in.', catches: ['search-k-times', 'Throws out the best in place of the worst'] },
  ],
  random(r, n) {
    if (n) return { points: r.ints(n, -10000, 10000), k: Math.max(1, n >> 1) }
    const many = r.int(1, 8), high = r.pick([3, 9, 40])
    return { points: r.ints(many, -high, high), k: r.int(1, many) }
  },
  worst: (n) => ({ points: range(0, n).map((i) => Math.floor((i * 20000) / n) - 10000), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'search-k-times',
      name: 'Search the best sight k times',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each stop takes a walk past all n sights, and k can be as large as n. With 200,000 sights and half as many stops that is 20 billion looks.',
      idea: [
        'Walk along the route and remember the best sight that is not chosen yet. Only one that is really better takes its place, so of equal sights the earlier one stays. Mark it as chosen, and begin again until `k` are marked.',
        'The marks stand at their places along the route. Walk past them once more and write down the points of each marked sight.',
      ],
      right: 'In each round the best of the remaining sights is marked, and the earliest among equal ones. So after k rounds the k best are marked. The last walk goes along the route, so the answer has its order by itself.',
      use: 'For a handful of stops. With ten of them it is as quick as anything else.',
      views: { points: { type: 'row', label: 'points, chosen ones marked' }, stops: { type: 'row', label: 'answer', index: false } },
      *steps({ points, k }) {
        const chosen = []
        for (let round = 1; round <= k; round++) {
          let best = -1
          for (let i = 0; i < points.length; i++) if (!chosen.includes(i) && (best < 0 || points[i] > points[best])) best = i
          const twins = range(best + 1, points.length).filter((i) => points[i] === points[best] && !chosen.includes(i))
          yield { at: ['search', 'mark'], say: `${nth(round)} walk: the best that is not chosen yet has ${points[best]}${twins.length ? ', and the first one with it counts' : ''}. Mark place ${best}, counted from 0.`, vars: { best }, points: { cells: points, tone: { now: [best], good: [...chosen], pair: twins } }, stops: { cells: [] } }
          chosen.push(best)
        }
        const stops = range(0, points.length).filter((i) => chosen.includes(i))
        yield { at: 'collect', say: 'One last walk past the marks, from the beginning of the route to its end.', vars: {}, points: { cells: points, tone: { good: stops } }, stops: { cells: stops.map((i) => points[i]), tone: { good: range(0, k) } } }
        return stops.map((i) => points[i])
      },
      code: {
        python: `
def best_stops(points, k):
    chosen = [False] * len(points)
    for _ in range(k):
        best = -1                                        #@ search
        for i in range(len(points)):                     #@ search
            if not chosen[i] and (best < 0 or points[i] > points[best]):   #@ search
                best = i                                 #@ search
        chosen[best] = True                              #@ mark
    return [points[i] for i in range(len(points)) if chosen[i]]   #@ collect
`,
        js: `
function bestStops(points, k) {
  const chosen = Array(points.length).fill(false);
  for (let round = 0; round < k; round++) {
    let best = -1;                                       //@ search
    for (let i = 0; i < points.length; i++) {            //@ search
      if (!chosen[i] && (best < 0 || points[i] > points[best])) best = i;   //@ search
    }
    chosen[best] = true;                                 //@ mark
  }
  return points.filter((_, i) => chosen[i]);             //@ collect
}
`,
        java: `
class Solution {
  static int[] bestStops(int[] points, int k) {
    boolean[] chosen = new boolean[points.length];
    for (int round = 0; round < k; round++) {
      int best = -1;                                     //@ search
      for (int i = 0; i < points.length; i++) {          //@ search
        if (!chosen[i] && (best < 0 || points[i] > points[best])) best = i;   //@ search
      }
      chosen[best] = true;                               //@ mark
    }
    int[] stops = new int[k];                            //@ collect
    int count = 0;                                       //@ collect
    for (int i = 0; i < points.length; i++) {            //@ collect
      if (chosen[i]) stops[count++] = points[i];         //@ collect
    }
    return stops;                                        //@ collect
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bestStops(const vector<int>& points, int k) {
  int n = points.size();
  vector<char> chosen(n, 0);
  for (int round = 0; round < k; round++) {
    int best = -1;                                       //@ search
    for (int i = 0; i < n; i++) {                        //@ search
      if (!chosen[i] && (best < 0 || points[i] > points[best])) best = i;   //@ search
    }
    chosen[best] = 1;                                    //@ mark
  }
  vector<int> stops;                                     //@ collect
  for (int i = 0; i < n; i++) {                          //@ collect
    if (chosen[i]) stops.push_back(points[i]);           //@ collect
  }
  return stops;                                          //@ collect
}
`,
      },
    },
    {
      id: 'sort-the-places-twice',
      name: 'Sort the places, twice',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'All n places are sorted by their points, and the chosen k once more by their number. For 200,000 sights that is about 5 million comparisons in all.',
      idea: [
        'Do not sort the points but the **places** 0, 1, 2 and so on. Compare two of them by their points, the larger first, and with equal points by the place, the smaller first.',
        'The first `k` places of this list are the stops. Now sort these k by their number. That is the order of the route, and the points can be written down.',
      ],
      right: 'The first sorting follows the rule of the task exactly: more points first, then earlier on the route. So its first k entries are the right stops. Because places were sorted and not points, each one still knows where it belongs, and the second sorting brings it back there.',
      use: 'The shortest way to write, and quick enough in nearly every case.',
      views: { points: { type: 'row', label: 'points' }, places: { type: 'row', label: 'places', index: false }, stops: { type: 'row', label: 'answer', index: false } },
      *steps({ points, k }) {
        const n = points.length, worse = worseIn(points), places = range(0, n).sort((a, b) => (worse(a, b) ? 1 : -1)), few = places.slice(0, k), back = [...few].sort((a, b) => a - b)
        const row = (list, tone = {}) => ({ cells: list.map((i) => `#${i}`), tone })
        yield { at: 'number', say: 'Write down the places, counted from 0. They will be sorted, and the points stay where they are.', vars: {}, points: { cells: points }, places: row(range(0, n)), stops: { cells: [] } }
        yield { at: 'by-points', say: `Sort them by their points, best first: ${places.slice(0, 7).map((i) => points[i]).join(', ')}${n > 7 ? ' and so on' : ''}. Of equal ones the smaller place is in front.`, vars: {}, points: { cells: points }, places: row(places) }
        yield { at: 'cut', say: `Keep the first ${k === 1 ? 'one' : k}. ${k < n ? 'The others are no stops.' : 'These are all there are.'}`, vars: {}, points: { cells: points, tone: { good: few, gone: places.slice(k) } }, places: row(places, { good: range(0, k), gone: range(k, n) }) }
        yield { at: 'by-place', say: 'Sort these by the place. Now they stand as the bus gets to them.', vars: {}, points: { cells: points, tone: { good: few, gone: places.slice(k) } }, places: row(back, { good: range(0, k) }) }
        yield { at: 'write', say: 'Write down the points for each place.', vars: {}, points: { cells: points, tone: { good: few } }, places: row(back), stops: { cells: back.map((i) => points[i]), tone: { good: range(0, k) } } }
        return back.map((i) => points[i])
      },
      code: {
        python: `
def best_stops(points, k):
    places = list(range(len(points)))                    #@ number
    places.sort(key=lambda i: (-points[i], i))           #@ by-points
    stops = places[:k]                                   #@ cut
    stops.sort()                                         #@ by-place
    return [points[i] for i in stops]                    #@ write
`,
        js: `
function bestStops(points, k) {
  const places = points.map((_, i) => i);                //@ number
  places.sort((a, b) => points[b] - points[a] || a - b);   //@ by-points
  const stops = places.slice(0, k);                      //@ cut
  stops.sort((a, b) => a - b);                           //@ by-place
  return stops.map((i) => points[i]);                    //@ write
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestStops(int[] points, int k) {
    List<Integer> places = new ArrayList<>();            //@ number
    for (int i = 0; i < points.length; i++) places.add(i);   //@ number
    places.sort((a, b) -> points[a] != points[b] ? points[b] - points[a] : a - b);   //@ by-points
    List<Integer> stops = new ArrayList<>(places.subList(0, k));   //@ cut
    Collections.sort(stops);                             //@ by-place
    return stops.stream().mapToInt(i -> points[i]).toArray();   //@ write
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> bestStops(const vector<int>& points, int k) {
  vector<int> places(points.size());                     //@ number
  iota(places.begin(), places.end(), 0);                 //@ number
  sort(places.begin(), places.end(), [&](int a, int b) {   //@ by-points
    return points[a] != points[b] ? points[a] > points[b] : a < b;   //@ by-points
  });                                                    //@ by-points
  places.resize(k);                                      //@ cut
  sort(places.begin(), places.end());                    //@ by-place
  for (int& place : places) place = points[place];       //@ write
  return places;                                         //@ write
}
`,
      },
    },
    {
      id: 'a-heap-with-k-places',
      name: 'A heap with only k places',
      time: 'O(n log k)', space: 'O(k)',
      cost: 'Each sight is compared with the top of the heap, and at most sinks through log k levels. With ten stops most sights cost a single look.',
      idea: [
        'Drive along the route once and always keep the `k` best places so far. For a new sight only one question matters: is it better than the **worst** of those? So the worst one has to be quick to find, and a heap with the worst on top does that.',
        'If the new sight is better, it takes the place of the top. With equal points it is not better, because it comes later.',
        'At the end the heap holds the k places in an order of its own. Sort them by number, and read off the points.',
      ],
      right: 'When a sight is thrown out or not let in, there are k others that are better. So it cannot be among the k best, and nothing that is still to come changes that. What remains at the end are k sights that were never beaten by k others, and these are the stops.',
      use: 'When k is small, or when the values come one after another and cannot all be kept.',
      views: { points: { type: 'row', label: 'points' }, heap: { type: 'heap', label: 'points·place, the worst on top' }, stops: { type: 'row', label: 'answer', index: false } },
      *steps({ points, k }) {
        const n = points.length, worse = worseIn(points), heap = range(0, k), cells = () => heap.map((i) => `${points[i]}·${i}`)
        for (let i = (k >> 1) - 1; i >= 0; i--) sink(heap, worse, i)
        yield { at: 'first', say: `The first ${k === 1 ? 'sight goes' : `${k} sights go`} into the heap. On top is the worst: ${points[heap[0]]} points at place ${heap[0]}, counted from 0.`, vars: {}, points: { cells: points, tone: { good: range(0, k) } }, heap: { cells: cells(), tone: { now: [0] } }, stops: { cells: [] } }
        for (let i = k; i < n; i++) {
          const top = heap[0], better = points[i] > points[top]
          let at = 0
          if (better) { heap[0] = i; at = sink(heap, worse) }
          yield { at: ['look', ...(better ? ['swap'] : [])], say: better ? `${points[i]} at place ${i} is better than the ${points[top]} on top, so it takes its place. Now ${points[heap[0]]}·${heap[0]} is the worst.` : points[i] === points[top] ? `${points[i]} at place ${i} has as many points as the top, but comes later. It stays out.` : `${points[i]} at place ${i} is worse than the ${points[top]} on top. It stays out.`, vars: { i }, points: { cells: points, tone: { now: [i], good: [...heap].filter((x) => x !== i), gone: range(0, i).filter((x) => !heap.includes(x)) } }, heap: { cells: cells(), tone: better ? { now: [at] } : { pair: [0] } } }
        }
        const back = [...heap].sort((a, b) => a - b)
        yield { at: 'back', say: 'Sort the places in the heap by their number and read off the points.', vars: {}, points: { cells: points, tone: { good: back, gone: range(0, n).filter((x) => !heap.includes(x)) } }, heap: { cells: cells() }, stops: { cells: back.map((i) => points[i]), tone: { good: range(0, k) } } }
        return back.map((i) => points[i])
      },
      code: {
        python: `
from heapq import heapify, heapreplace

def best_stops(points, k):
    heap = [(points[i], -i) for i in range(k)]           #@ first
    heapify(heap)                                        #@ first
    for i in range(k, len(points)):
        if points[i] > heap[0][0]:                       #@ look
            heapreplace(heap, (points[i], -i))           #@ swap
    stops = sorted(-place for _, place in heap)          #@ back
    return [points[i] for i in stops]                    #@ back
`,
        js: `
function bestStops(points, k) {
  const heap = [];                                       //@ first
  for (let i = 0; i < k; i++) heap.push(i);              //@ first
  for (let i = (k >> 1) - 1; i >= 0; i--) sink(i);       //@ first
  for (let i = k; i < points.length; i++) {
    if (points[i] > points[heap[0]]) {                   //@ look
      heap[0] = i;                                       //@ swap
      sink(0);                                           //@ swap
    }
  }
  heap.sort((a, b) => a - b);                            //@ back
  return heap.map((i) => points[i]);                     //@ back

  function worse(a, b) {
    return points[a] < points[b] || (points[a] === points[b] && a > b);
  }
  function sink(i) {
    const place = heap[i];
    while (2 * i + 1 < k) {
      let child = 2 * i + 1;
      if (child + 1 < k && worse(heap[child + 1], heap[child])) child++;
      if (worse(place, heap[child])) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = place;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestStops(int[] points, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>(   //@ first
        (a, b) -> points[a] != points[b] ? points[a] - points[b] : b - a);   //@ first
    for (int i = 0; i < k; i++) heap.add(i);             //@ first
    for (int i = k; i < points.length; i++) {
      if (points[i] > points[heap.peek()]) {             //@ look
        heap.poll();                                     //@ swap
        heap.add(i);                                     //@ swap
      }
    }
    return heap.stream().sorted().mapToInt(i -> points[i]).toArray();   //@ back
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

vector<int> bestStops(const vector<int>& points, int k) {
  auto better = [&](int a, int b) {                      //@ first
    return points[a] != points[b] ? points[a] > points[b] : a < b;   //@ first
  };                                                     //@ first
  priority_queue<int, vector<int>, decltype(better)> heap(better);   //@ first
  for (int i = 0; i < k; i++) heap.push(i);              //@ first
  for (int i = k; i < (int)points.size(); i++) {
    if (points[i] > points[heap.top()]) {                //@ look
      heap.pop();                                        //@ swap
      heap.push(i);                                      //@ swap
    }
  }
  vector<int> stops;                                     //@ back
  for (; !heap.empty(); heap.pop()) stops.push_back(heap.top());   //@ back
  sort(stops.begin(), stops.end());                      //@ back
  for (int& stop : stops) stop = points[stop];           //@ back
  return stops;                                          //@ back
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns them sorted by points',
      js: `
function bestStops(points, k) {
  return [...points].sort((a, b) => b - a).slice(0, k);
}
`,
    },
    {
      name: 'Takes all that have as many points as the last one',
      js: `
function bestStops(points, k) {
  const last = [...points].sort((a, b) => b - a)[k - 1];
  return points.filter((x) => x >= last);
}
`,
    },
    {
      name: 'Stops at the first k that reach the limit',
      js: `
function bestStops(points, k) {
  const last = [...points].sort((a, b) => b - a)[k - 1];
  return points.filter((x) => x >= last).slice(0, k);
}
`,
    },
    {
      name: 'Takes the later one of equal sights',
      js: `
function bestStops(points, k) {
  const places = points.map((_, i) => i).sort((a, b) => points[a] - points[b] || a - b);
  return places.slice(points.length - k).sort((a, b) => a - b).map((i) => points[i]);
}
`,
    },
    {
      name: 'Finds equal sights at the same place',
      js: `
function bestStops(points, k) {
  const first = new Map();
  points.forEach((x, i) => { if (!first.has(x)) first.set(x, i); });
  const best = [...points].sort((a, b) => b - a).slice(0, k);
  return best.map((x) => first.get(x)).sort((a, b) => a - b).map((i) => points[i]);
}
`,
    },
    {
      name: 'Leaves out negative points',
      js: `
function bestStops(points, k) {
  const places = points.map((_, i) => i).sort((a, b) => points[b] - points[a] || a - b);
  return places.slice(0, k).sort((a, b) => a - b).map((i) => points[i]).filter((x) => x >= 0);
}
`,
    },
    {
      name: 'Throws out the best in place of the worst',
      js: `
function bestStops(points, k) {
  const places = points.map((_, i) => i).sort((a, b) => points[a] - points[b] || a - b);
  return places.slice(0, k).sort((a, b) => a - b).map((i) => points[i]);
}
`,
    },
    {
      name: 'Takes k neighbours',
      js: `
function bestStops(points, k) {
  let sum = 0, best = 0, most = -Infinity;
  for (let i = 0; i < points.length; i++) {
    sum += points[i];
    if (i >= k) sum -= points[i - k];
    if (i >= k - 1 && sum > most) {
      most = sum;
      best = i - k + 1;
    }
  }
  return points.slice(best, best + k);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting where the values came from', text: 'After sorting the points nobody knows their places any more. Sort the places, or put the place into the heap together with the points.', wrong: 'Returns them sorted by points', shows: { points: [2, 9, -4, 7], k: 4 } },
    { title: 'Filtering by the smallest value that counts', text: 'Taking everything that reaches the k-th value is right only if that value occurs once. With equal values at the limit there are too many stops.', wrong: 'Takes all that have as many points as the last one', shows: { points: [10, 6, 6, 6], k: 2 } },
    { title: 'And cutting that off after k', text: 'Then the count is right, but sights that just reach the limit can use up the stops before a much better one comes.', wrong: 'Stops at the first k that reach the limit', shows: { points: [4, 4, 9], k: 2 } },
    { title: 'Looking up the place by the value', text: 'A search for the 5 finds the first 5 each time. If a value occurs twice, one place is used twice and the other never.', wrong: 'Finds equal sights at the same place', shows: { points: [5, 7, 5], k: 3 } },
  ],
  questions: [
    { q: 'Why is the worst one on top of the heap, when I want the best ones?', a: 'Because only the worst of the kept ones is ever in danger. A new sight has to beat it, and nobody else. The best ones sit safely at the bottom until the end.' },
    { q: 'Can I do it without the second sorting?', a: 'Yes. Mark the chosen places in a list of n fields and walk along it once. That takes n steps in place of k log k, which is better when k is close to n.' },
    { q: 'What if any choice among equal sights were allowed?', a: 'Then there would be several right answers, for 5, 12, 5 and two stops both 5, 12 and 12, 5. Many versions of this task allow that. Here the rule about the earlier one makes the answer unique.' },
  ],
  related: ['k-th-largest-number', 'k-most-frequent-values', 'k-th-largest-in-a-stream', 'k-points-closest-to-the-origin'],
}
