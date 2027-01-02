const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (xs) => [...xs].sort((a, b) => a - b)
function sink(heap, i = 0) {
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] < heap[first]) first = kid
    if (first === i) return
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
const pools = { north: { type: 'row', label: 'north pool', index: false }, south: { type: 'row', label: 'south pool', index: false }, best: { type: 'row', label: 'on the board', index: false } }
// The wrong answers are the two fingers with one place changed
const fingers = ({ go = 'best.length < k && (i < north.length || j < south.length)', step = 'if (j === south.length || (i < north.length && north[i] <= south[j])) best.push(north[i++]);\n    else best.push(south[j++]);', end = 'best' }) => `
function bestTimes(north, south, k) {
  const best = [];
  let i = 0, j = 0;
  while (${go}) {
    ${step}
  }
  return ${end};
}
`

export default {
  rank: 11009,
  title: 'First k values of two sorted lists',
  also: ['merge two sorted arrays and take k', 'k smallest of two sorted arrays', 'partial merge', 'top k from two lists'],
  level: 'easy',
  sections: ['sorting', 'two-pointers'],
  parts: { heaps: 'sort-and-merge', 'two-pointers': 'side-by-side' },
  tags: ['heap', 'two pointers', 'sorting'],
  topics: ['heaps', 'sorting'],
  about: 'A race is swum in two pools, and each hands in its times in order. Put the k best times of both on the board, without touching the rest.',

  task: [
    'A club holds its swimming race in two pools at the same time. `north` and `south` are the times from the two pools in seconds, each list already in order with the fastest first. One of them or both may be empty.',
    'Return the `k` best times of both pools together, the fastest first. A time that was swum several times appears just as often. If fewer than `k` people swam, return all times.',
  ],
  call: {
    name: 'bestTimes',
    takes: {
      north: { type: 'int[]', label: 'Times from the north pool', min: 1, max: 1000000, least: 0, upTo: 100000, most: 6 },
      south: { type: 'int[]', label: 'Times from the south pool', min: 1, max: 1000000, least: 0, upTo: 100000, most: 6 },
      k: { type: 'int', label: 'Places on the board', min: 1, max: 200000, most: 14 },
    },
    gives: 'int[]',
    valid: ({ north, south }) => ([north, south].some((list) => list.some((x, i) => i && x < list[i - 1])) ? 'Both lists have to be in order, the smallest number first.' : undefined),
  },
  examples: [
    { in: { north: [31, 35, 35, 48], south: [29, 35, 52], k: 5 }, out: [29, 31, 35, 35, 35], why: 'The best time comes from the south pool, the second from the north. Three people swam 35 seconds, two in one pool and one in the other, and all three get a place.' },
    { in: { north: [40], south: [44, 51, 58], k: 3 }, out: [40, 44, 51], why: 'After the 40 nothing is left from the north pool. The other two places go to the south pool.' },
    { in: { north: [], south: [33, 36], k: 4 }, out: [33, 36], why: 'Nobody swam in the north pool. Only two people took part, so two places stay empty.' },
  ],
  limits: [
    { is: '0 to 100,000 times from each pool', so: 'Sorting both lists again works, but it throws away that they are in order already.' },
    { is: '`k` from 1 to 200,000', so: 'With a small k nearly all times may stay unread. It can also be larger than the number of swimmers.' },
    { is: 'Each time from 1 to 1,000,000 seconds', so: 'Everything fits into 32 bits.' },
  ],
  hints: [
    'Which two times can be the best of all? You do not have to look at any other.',
    'After you have put one of them on the board, one new candidate takes its place. Which one?',
    'Keep one finger on each list. What do you do when one of them has reached the end, and what when both have?',
  ],
  asks: {
    views: pools,
    *steps({ north, south, k }) {
      const draw = (say, a, b, best, tone = {}) => ({ say, north: { cells: north, tone: a }, south: { cells: south, tone: b }, best: { cells: best, tone } })
      yield draw('Two pools, and each list begins with its fastest time.', { now: [0] }, { now: [0] }, [])
      yield draw(`The board has ${k} places. The best time of all is the 29 from the south pool.`, {}, { good: [0] }, [29], { now: [0] })
      yield draw('Then comes the 31 from the north pool.', { good: [0] }, { good: [0] }, [29, 31], { now: [1] })
      yield draw('Three people swam 35 seconds. Each of them gets a place, equal times are not merged.', { good: [0, 1, 2] }, { good: [0, 1] }, [29, 31, 35, 35, 35], { now: [2, 3, 4] })
      yield draw('The board is full. The 48 and the 52 are not needed.', { good: [0, 1, 2], bad: [3] }, { good: [0, 1], bad: [2] }, [29, 31, 35, 35, 35], { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'Nobody swam', in: { north: [], south: [], k: 3 }, breaks: 'Reading the first time of an empty list, or filling the board with zeros.', catches: ['Fills empty places with 0'] },
    { name: 'One place', in: { north: [2, 3], south: [1], k: 1 }, breaks: 'Beginning with the north pool, because it was named first.', catches: ['Writes one pool behind the other'] },
    { name: 'Two best ones and one place', in: { north: [33, 40], south: [33, 35], k: 1 }, breaks: 'Giving both of them a place. Two people swam 33 seconds, but the board has room for one time only.', catches: ['Puts two equal times on the board at once'] },
    { name: 'One pool is through', in: { north: [25, 26], south: [30, 41, 42], k: 4 }, breaks: 'Stopping as soon as one list is used up. Two places are still free, and the south pool has times for them.', catches: ['Stops when one pool is through'] },
    { name: 'The same with the pools changed', in: { north: [1, 71, 72], south: [50], k: 3 }, breaks: 'Taking care of an empty south pool only. Here it is the south pool that ends first.', catches: ['Stops when one pool is through'] },
    { name: 'More places than swimmers', in: { north: [22, 39], south: [28], k: 7 }, breaks: 'Filling up the board with zeros, or reading behind the end of both lists.', catches: ['Fills empty places with 0'] },
    { name: 'The same time in both pools', in: { north: [45, 50], south: [45, 47], k: 3 }, breaks: 'Moving both fingers when the times are equal. Then only one of the two 45s gets a place.', catches: ['Moves on in both pools when the times are equal', 'Shows each time only once'] },
    { name: 'Equal times for the last place', in: { north: [20, 45], south: [45, 47], k: 2 }, breaks: 'Writing both 45s on the board in one step. Only one place is left, so the answer gets one time too many.', catches: ['Puts two equal times on the board at once'] },
    { name: 'Two equal times in one pool', in: { north: [34, 34, 60], south: [38], k: 3 }, breaks: 'Keeping each time once. Both 34s belong on the board.', catches: ['Shows each time only once'] },
    { name: 'All good times in one pool', in: { north: [90, 91, 92], south: [30, 31, 32, 33], k: 4 }, breaks: 'Giving half of the places to each pool. All four go to the south pool here.', catches: ['Gives half of the places to each pool', 'Writes one pool behind the other'] },
    { name: 'From two digits to three', in: { north: [98, 105], south: [99, 110], k: 3 }, breaks: 'Sorting numbers as text. Then 105 comes before 98.', catches: ['Sorts the numbers as text'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Small mistakes at equal times. In 100,000 places there are thousands of them.', catches: ['Moves on in both pools when the times are equal', 'Shows each time only once', 'Gives half of the places to each pool'] },
    { name: 'Largest size, every time there is', size: 100000, make: (r, n) => ({ north: rising(r.ints(n, 1, 1000000)), south: rising(r.ints(n, 1, 1000000)), k: 2 * n }), breaks: 'Stopping too early. The board has exactly as many places as there are swimmers.', catches: ['Stops when one pool is through', 'Shows each time only once'] },
    { name: 'Largest size, all equal', size: 100000, make: (r, n) => ({ north: Array(n).fill(1000000), south: Array(n).fill(1000000), k: n + 2 * (n >> 2) + 1 - (n % 2) }), want: ({ k }) => Array(k).fill(1000000), breaks: 'Losing equal times, or writing them in pairs. All 200,000 people were equally fast, and the number of places is odd.', catches: ['Moves on in both pools when the times are equal', 'Puts two equal times on the board at once', 'Shows each time only once'] },
    { name: 'Largest size, one pool far ahead', size: 100000, make: (r, n) => ({ north: rising(r.ints(n, 500001, 1000000)), south: rising(r.ints(n, 1, 500000)), k: n + 1 }), breaks: 'Forgetting the other pool after one of them is through. The last place goes to the north pool.', catches: ['Stops when one pool is through', 'Writes one pool behind the other'] },
  ],
  random(r, n) {
    if (n) return { north: rising(r.ints(n, 1, 1000000)), south: rising(r.ints(n, 1, 1000000)), k: n }
    const high = r.pick([12, 30, 120]), low = high - 11
    return { north: rising(r.ints(r.int(0, 6), low, high)), south: rising(r.ints(r.int(0, 6), low, high)), k: r.int(1, 9) }
  },
  worst: (n) => ({ north: range(0, n).map((i) => 2 * i + 1), south: range(0, n).map((i) => 2 * i + 2), k: 2 * n }),

  approaches: [
    {
      id: 'sort-everything',
      name: 'One list of everything, sorted',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'All n times are copied and sorted, even if the board has only three places. For 200,000 times that is some 3 million comparisons.',
      idea: [
        'Write all times of both pools into one list and sort it. The k best ones stand in front then.',
        'Cut the list off after `k` values. If it is shorter than that, take all of it.',
      ],
      right: 'The new list holds every time exactly as often as it was swum. After sorting no time behind the cut is better than one before it, so the first k are the best.',
      use: 'When the lists are short, or when nobody has sorted them before. It is over in two lines.',
      views: { all: { type: 'row', label: 'all times', index: false } },
      *steps({ north, south, k }) {
        const all = [...north, ...south], sorted = rising(all), n = all.length
        yield { at: 'join', say: north.length ? 'Copy the times of the north pool into a new list.' : 'The north pool has no times to copy.', vars: {}, all: { cells: north, tone: { pair: range(0, north.length) } } }
        yield { at: 'join', say: n ? `Write the south pool behind the north pool. That makes ${n === 1 ? '1 time' : `${n} times`}.` : 'Both lists are empty, and so is the new one.', vars: {}, all: { cells: all, tone: { pair: range(north.length, n) } } }
        yield { at: 'sort', say: n > 1 ? 'Sort the whole list again. That both halves were in order is not used.' : 'There is nothing to sort.', vars: {}, all: { cells: sorted } }
        yield { at: 'cut', say: n > k ? `Keep the first ${k === 1 ? 'one' : k}. All the others were sorted for nothing.` : 'The list is not longer than the board, so all of it stays.', vars: {}, all: { cells: sorted, tone: { good: range(0, Math.min(k, n)), gone: range(k, n) } } }
        return sorted.slice(0, k)
      },
      code: {
        python: `
def best_times(north, south, k):
    times = north + south                                #@ join
    times.sort()                                         #@ sort
    return times[:k]                                     #@ cut
`,
        js: `
function bestTimes(north, south, k) {
  const times = [...north, ...south];                    //@ join
  times.sort((a, b) => a - b);                           //@ sort
  return times.slice(0, k);                              //@ cut
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTimes(int[] north, int[] south, int k) {
    int[] times = Arrays.copyOf(north, north.length + south.length);   //@ join
    System.arraycopy(south, 0, times, north.length, south.length);   //@ join
    Arrays.sort(times);                                  //@ sort
    return Arrays.copyOf(times, Math.min(k, times.length));   //@ cut
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> bestTimes(const vector<int>& north, const vector<int>& south, int k) {
  vector<int> times = north;                             //@ join
  times.insert(times.end(), south.begin(), south.end());   //@ join
  sort(times.begin(), times.end());                      //@ sort
  if ((int)times.size() > k) times.resize(k);            //@ cut
  return times;                                          //@ cut
}
`,
      },
    },
    {
      id: 'heap-of-everything',
      name: 'One heap, and take k times off',
      time: 'O(n + k log n)', space: 'O(n)', growth: false,
      cost: 'Making a heap of n times takes about n steps. Each place on the board then costs up to 17 levels, so a small k is much cheaper than sorting.',
      idea: [
        'Sorting puts all times in order, but only the first `k` are wanted. A heap does less: it keeps the smallest on top and leaves the rest roughly as it is.',
        'Put all times into a heap, take the top off and write it on the board. Repeat this until the board is full or the heap is empty.',
      ],
      right: 'The top of a heap is the smallest value in it. So the first one taken is the best time of all, the second the best of the rest, and so on. Equal times are separate entries, and none gets lost.',
      use: 'For the k smallest of a list that is not sorted. Here it reads all times, although the two lists could save that.',
      views: { heap: { type: 'heap', label: 'heap with all times' }, best: pools.best },
      *steps({ north, south, k }) {
        const heap = [...north, ...south], best = []
        for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i)
        yield { at: 'build', say: heap.length ? `All times go into one heap, in no special order. The best one, ${heap[0]}, is on top.` : 'There are no times, so the heap is empty.', vars: {}, heap: { cells: [...heap], tone: heap.length ? { now: [0] } : {} }, best: { cells: [] } }
        while (best.length < k && heap.length) {
          const top = heap[0], last = heap.pop()
          if (heap.length) { heap[0] = last; sink(heap) }
          best.push(top)
          yield { at: 'take', say: `Take the ${top} off for place ${best.length}. ${heap.length ? `The next best, ${heap[0]}, comes up.` : 'The heap is empty now.'}`, vars: {}, heap: { cells: [...heap], tone: heap.length ? { now: [0] } : {} }, best: { cells: [...best], tone: { now: [best.length - 1] } } }
        }
        yield { at: 'end', say: best.length === k ? `The board is full.${heap.length ? ' What is left in the heap was never put in order.' : ''}` : 'Everybody is on the board, and some places stay free.', vars: {}, heap: { cells: [...heap], tone: { gone: range(0, heap.length) } }, best: { cells: [...best], tone: { good: range(0, best.length) } } }
        return best
      },
      code: {
        python: `
from heapq import heapify, heappop

def best_times(north, south, k):
    heap = north + south                                 #@ build
    heapify(heap)                                        #@ build
    best = []
    while heap and len(best) < k:
        best.append(heappop(heap))                       #@ take
    return best                                          #@ end
`,
        js: `
function bestTimes(north, south, k) {
  const heap = [...north, ...south], best = [];          //@ build
  for (let i = (heap.length >> 1) - 1; i >= 0; i--) sink(heap, i, heap[i]);   //@ build
  while (heap.length > 0 && best.length < k) {
    best.push(heap[0]);                                  //@ take
    const last = heap.pop();                             //@ take
    if (heap.length > 0) sink(heap, 0, last);            //@ take
  }
  return best;                                           //@ end
}

function sink(heap, i, x) {
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (heap[child] >= x) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] bestTimes(int[] north, int[] south, int k) {
    List<Integer> all = new ArrayList<>();               //@ build
    for (int time : north) all.add(time);                //@ build
    for (int time : south) all.add(time);                //@ build
    PriorityQueue<Integer> heap = new PriorityQueue<>(all);   //@ build
    int[] best = new int[Math.min(k, all.size())];
    for (int i = 0; i < best.length; i++) {
      best[i] = heap.poll();                             //@ take
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> bestTimes(const vector<int>& north, const vector<int>& south, int k) {
  vector<int> all = north, best;                         //@ build
  all.insert(all.end(), south.begin(), south.end());     //@ build
  priority_queue<int, vector<int>, greater<int>> heap(all.begin(), all.end());   //@ build
  while (!heap.empty() && (int)best.size() < k) {
    best.push_back(heap.top());                          //@ take
    heap.pop();                                          //@ take
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'a-finger-on-each-list',
      name: 'A finger on each list',
      time: 'O(k)', space: 'O(1)', growth: false,
      cost: 'Each place on the board costs one comparison and one step of a finger. For three places that is three comparisons, however long the lists are.',
      idea: [
        'Both lists are in order, so the best time of all stands at one of the two fronts. Put a finger on each front and compare.',
        'The faster time goes on the board, and its finger moves on by one. The other finger stays, because its time has not been used.',
        'When one list is through, the other one gives all that is still needed. When both are through, stop, even if places are free.',
      ],
      right: 'Behind a finger stand only times that are on the board already. The time under it is the fastest of those that are left in its pool. So the faster one of the two is the fastest of everything that is left, and that is the time for the next place.',
      use: 'Whenever two lists are in order and you need them together or only the beginning. With a hundred lists you hold a hundred fingers, and then a heap says which one is next.',
      views: pools,
      *steps({ north, south, k }) {
        const best = []
        let i = 0, j = 0
        const draw = (tone = {}) => ({ north: { cells: north, at: i < north.length ? { i } : {}, tone: { gone: range(0, i), ...tone.north } }, south: { cells: south, at: j < south.length ? { j } : {}, tone: { gone: range(0, j), ...tone.south } }, best: { cells: [...best], tone: tone.best ?? {} } })
        yield { at: 'begin', say: 'Put one finger on the first time of each pool. Nothing else can be the best.', vars: {}, ...draw() }
        while (best.length < k && (i < north.length || j < south.length)) {
          const a = north[i], b = south[j], first = b === undefined || (a !== undefined && a <= b)
          const picture = draw(first ? { north: { now: [i] } } : { south: { now: [j] } })
          best.push(first ? a : b)
          const why = a === undefined ? `The north pool is through, so ${b} comes next` : b === undefined ? `The south pool is through, so ${a} comes next` : a === b ? `${a} and ${b} are equal. Only the one from the north gets place ${best.length}` : `${Math.min(a, b)} is faster than ${Math.max(a, b)}, so it gets place ${best.length}`
          if (first) i++
          else j++
          yield { at: ['compare', first ? 'north' : 'south'], say: `${why}. Its finger moves on.`, vars: {}, ...picture, north: { ...picture.north, at: i < north.length ? { i } : {} }, south: { ...picture.south, at: j < south.length ? { j } : {} }, best: { cells: [...best], tone: { now: [best.length - 1] } } }
        }
        yield { at: 'end', say: best.length === k ? `The board is full. ${north.length + south.length - k ? 'The times to the right of the fingers were never read.' : 'Every time was needed.'}` : 'Both lists are through, so the board stays shorter.', vars: {}, ...draw({ best: { good: range(0, best.length) } }) }
        return best
      },
      code: {
        python: `
def best_times(north, south, k):
    best, i, j = [], 0, 0                                #@ begin
    while len(best) < k and (i < len(north) or j < len(south)):
        if j == len(south) or (i < len(north) and north[i] <= south[j]):   #@ compare
            best.append(north[i])                        #@ north
            i += 1                                       #@ north
        else:
            best.append(south[j])                        #@ south
            j += 1                                       #@ south
    return best                                          #@ end
`,
        js: `
function bestTimes(north, south, k) {
  const best = [];                                       //@ begin
  let i = 0, j = 0;                                      //@ begin
  while (best.length < k && (i < north.length || j < south.length)) {
    if (j === south.length || (i < north.length && north[i] <= south[j])) {   //@ compare
      best.push(north[i++]);                             //@ north
    } else {
      best.push(south[j++]);                             //@ south
    }
  }
  return best;                                           //@ end
}
`,
        java: `
class Solution {
  static int[] bestTimes(int[] north, int[] south, int k) {
    int[] best = new int[Math.min(k, north.length + south.length)];   //@ begin
    int i = 0, j = 0;                                    //@ begin
    for (int place = 0; place < best.length; place++) {
      if (j == south.length || (i < north.length && north[i] <= south[j])) {   //@ compare
        best[place] = north[i++];                        //@ north
      } else {
        best[place] = south[j++];                        //@ south
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> bestTimes(const vector<int>& north, const vector<int>& south, int k) {
  vector<int> best;                                      //@ begin
  size_t i = 0, j = 0;                                   //@ begin
  while ((int)best.size() < k && (i < north.size() || j < south.size())) {
    if (j == south.size() || (i < north.size() && north[i] <= south[j])) {   //@ compare
      best.push_back(north[i++]);                        //@ north
    } else {
      best.push_back(south[j++]);                        //@ south
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Moves on in both pools when the times are equal', js: fingers({ step: 'if (north[i] === south[j]) {\n      best.push(north[i]);\n      i++;\n      j++;\n    } else if (j === south.length || (i < north.length && north[i] < south[j])) best.push(north[i++]);\n    else best.push(south[j++]);' }) },
    { name: 'Puts two equal times on the board at once', js: fingers({ step: 'if (i < north.length && north[i] === south[j]) {\n      best.push(north[i++]);\n      best.push(south[j++]);\n    } else if (j === south.length || (i < north.length && north[i] < south[j])) best.push(north[i++]);\n    else best.push(south[j++]);' }) },
    { name: 'Stops when one pool is through', js: fingers({ go: 'best.length < k && i < north.length && j < south.length' }) },
    { name: 'Fills empty places with 0', js: fingers({ end: 'Array.from({ length: k }, (_, place) => best[place] ?? 0)' }) },
    {
      name: 'Shows each time only once',
      js: `
function bestTimes(north, south, k) {
  return [...new Set([...north, ...south])].sort((a, b) => a - b).slice(0, k);
}
`,
    },
    {
      name: 'Writes one pool behind the other',
      js: `
function bestTimes(north, south, k) {
  return [...north, ...south].slice(0, k);
}
`,
    },
    {
      name: 'Gives half of the places to each pool',
      js: `
function bestTimes(north, south, k) {
  const half = Math.ceil(k / 2);
  return [...north.slice(0, half), ...south.slice(0, k - half)].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Sorts the numbers as text',
      js: `
function bestTimes(north, south, k) {
  return [...north, ...south].sort().slice(0, k);
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving both fingers at once', text: 'Two equal times are two swimmers. Put one on the board and move only its finger, then the other one has its turn in the next step. Writing both down at once is no way out, because there may be only one place left.', wrong: 'Moves on in both pools when the times are equal', shows: { north: [45, 50], south: [45, 47], k: 3 } },
    { title: 'Stopping with the shorter list', text: 'A loop that runs only while both fingers stand on a time leaves places free. The rest of the longer list still belongs to the race.', wrong: 'Stops when one pool is through', shows: { north: [25, 26], south: [30, 41, 42], k: 4 } },
    { title: 'A board that is always k long', text: 'If you make the answer with room for k times at the start, the places nobody needs keep their zeros. Make it only as long as there are swimmers.', wrong: 'Fills empty places with 0', shows: { north: [22, 39], south: [28], k: 7 } },
    { title: 'Sorting without a comparison', text: 'In JavaScript `sort()` compares numbers as texts, so 105 comes before 98. Give it `(a, b) => a - b`.', wrong: 'Sorts the numbers as text', shows: { north: [98, 105], south: [99, 110], k: 3 } },
  ],
  questions: [
    { q: 'Is there a way that needs less than k steps?', a: 'To find out how many of the k times come from the north pool, yes. That number can be found by halving, in about 17 steps. But the board still has to be written, and that takes k steps again.' },
    { q: 'What changes with many lists?', a: 'You keep one finger on each of them. Comparing all fingers for each place gets slow, so the times under the fingers go into a heap. It holds one entry for each list and never more.' },
    { q: 'Which of two equal times goes first?', a: 'For the numbers it makes no difference. If names belong to the times, `<=` lets the north pool go first. That keeps the order of the input, which is often wanted.' },
  ],
  related: ['merge-two-sorted-lists-in-place', 'many-sorted-lists-into-one', 'k-smallest-pair-sums', 'sort-a-nearly-sorted-list'],
}
