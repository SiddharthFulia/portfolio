const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const signed = (x) => (x < 0 ? `−${-x}` : `${x}`)
const plus = (a, b) => `${signed(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`
const dayList = (list) => `${list.length === 1 ? 'day' : 'days'} ${list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`}`
// Heap of places, the one with the largest entry in the table on top
function put(heap, x, best) {
  let i = heap.push(x) - 1
  while (i && best[heap[i]] > best[heap[(i - 1) >> 1]]) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function take(heap, best) {
  const last = heap.pop()
  if (!heap.length) return
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && best[heap[kid]] > best[heap[first]]) first = kid
    if (first === i) return
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
// The days of a best season, for the last picture
function pathOf(days, k, best, end) {
  const path = [end]
  for (let i = end; ;) {
    const need = best[i] - days[i], before = range(Math.max(0, i - k), i).findLast((j) => best[j] === need)
    if (need === 0 || before === undefined) return path
    path.unshift(i = before)
  }
}

export default {
  rank: 4023,
  title: 'Best picks at most k apart',
  also: ['constrained subsequence sum', 'maximum subsequence sum with limited gaps', 'largest sum of picks with distance at most k'],
  level: 'hard',
  sections: ['dp-sequences', 'stacks-and-queues'],
  parts: { 'sliding-window': 'window-with-a-table', 'dp-sequences': 'house-robber', 'stacks-and-queues': 'monotonic-stack' },
  tags: ['sliding window', 'queue', 'dynamic programming', 'heap'],
  topics: ['queues', 'heaps', 'arrays'],
  about: 'Choose values from a list with the largest sum. From one pick to the next it may be at most k places.',

  task: [
    'A potter may put up her stall on a market on any day of the season. The list `days` says what she would take home on each day after all costs. On a quiet day that is a loss, so the number is negative.',
    'She may begin and end her season when she likes. In between she must not stay away for long, or she loses her place: from one day at the stall to the next it may be at most `k` days. With `k` = 1 she comes every day, with `k` = 3 she can leave out two days in a row.',
    'She comes on at least one day. Return the largest sum she can take home.',
  ],
  call: {
    name: 'bestSeason',
    takes: {
      days: { type: 'int[]', label: 'What each day brings', min: -10000, max: 10000, least: 1, upTo: 200000, most: 10 },
      k: { type: 'int', label: 'Days to the next one at most k', min: 1, max: 200000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { days: [-1, 5, -9, 6, -7, -3, -2, 4, -6], k: 3 }, out: 13, why: 'Counted from 0, the days 1, 3, 6 and 7 bring 5 + 6 − 2 + 4 = 13. From day 3 to day 7 it is too far, so she has to come once in between, and day 6 costs the least.' },
    { in: { days: [3, -8, 2], k: 1 }, out: 3, why: 'With k = 1 she can’t leave out the 8 she loses. Coming only on the first day is better than all three days.' },
    { in: { days: [-4, -6, -2, -7, -3], k: 2 }, out: -2, why: 'Every day is a loss, but she has to come once. The third day costs the least.' },
  ],
  limits: [
    { is: '1 to 200,000 days', so: 'For each day, up to 200,000 earlier ones can be the day before it at the stall. Trying all pairs takes billions of steps.' },
    { is: 'Each day from -10,000 to 10,000', so: 'The sum stays between -10,000 and 2,000,000,000 and just fits into 32 bits.' },
    { is: 'k from 1 to 200,000', so: 'It can be larger than the list. Then she may leave out as many days as she likes.' },
  ],
  hints: [
    'Fix the last day at the stall. What would you like to know about the days before it, so that one addition gives the best season that ends here?',
    'The day before the last one is among the k days in front of it. Of these you want the one with the best season. And when is it better to have no day before at all?',
    'So every entry asks for the largest of the last k entries. If a newer entry is at least as large as an older one, can the older one ever be needed again?',
  ],
  asks: {
    views: { days: { type: 'row', label: 'what each day brings' } },
    *steps({ days }) {
      const draw = (say, tone = {}, span = {}) => ({ say, days: { cells: days, tone, span } })
      yield draw('Nine days. Three of them bring something, the others cost.', { good: [1, 3, 7], bad: [0, 2, 4, 5, 6, 8] })
      yield draw('Counted from 0, days 1 and 3 are two days apart. With k = 3 she may leave out the day between.', { good: [1, 3], gone: [2] })
      yield draw('From day 3 to day 7 it is four days. That is too long to stay away.', { bad: [3, 7], gone: [4, 5, 6] }, { 'too long': [3, 7] })
      yield draw('So she comes once in between. Day 6 costs only 2, the least of the three.', { good: [3, 7], now: [6], gone: [4, 5] })
      yield draw('Day 0 and day 8 only cost, and nobody asks for them. 5 + 6 − 2 + 4 = 13.', { good: [1, 3, 6, 7], gone: [0, 2, 4, 5, 8] })
    },
  },
  hidden: [
    { name: 'One day with a loss', in: { days: [-5], k: 1 }, breaks: 'Staying at home for the whole season. She has to come once, so the answer is below zero.', catches: ['Stays at home all season'] },
    { name: 'A bad day in front', in: { days: [-8, 3, 4], k: 3 }, breaks: 'Going on from a sum below zero. Beginning anew on the second day is better.', catches: ['Drags old losses along'] },
    { name: 'The best day is too far back', in: { days: [10, -9, -9, -9, 2], k: 2 }, breaks: 'Remembering the best sum so far without looking when it was. From the first 10 to the 2 at the end it is four days, and that is too long.', catches: ['Forgets how long she stayed away'] },
    { name: 'Exactly k days later', in: { days: [5, -9, -9, 4], k: 3 }, breaks: 'A window that is one day too short. Three days are allowed, so 5 and 4 go together.', catches: ['Comes back one day too early'] },
    { name: 'One day more than k', in: { days: [5, -9, -9, 8], k: 2 }, breaks: 'Counting the free days instead of the distance. With k = 2 only one day can be left out.', catches: ['Counts k free days'] },
    { name: 'An early end', in: { days: [7, 3, -6, -6, -6], k: 2 }, breaks: 'Reading the answer at the last day. The best season ends on the second day.', catches: ['Reads the answer at the last day'] },
    { name: 'Every single day', in: { days: [2, -1, 3, -9, 4, 1], k: 1 }, breaks: 'A queue that is empty with k = 1. Here it is the largest sum of neighbours: 4 + 1.', catches: ['Comes back one day too early', 'Forgets how long she stayed away'] },
    { name: 'k longer than the season', in: { days: [3, -1, 2, -4], k: 10 }, breaks: 'Reaching in front of the list. She may pick what she likes, so 3 and 2.' },
    { name: 'Largest size, short breaks', size: 200000, make: (r, n) => ({ days: r.ints(n, -10000, 5000), k: 4 }), breaks: 'Small slips that need many days: seasons break off and begin anew thousands of times.', catches: ['Forgets how long she stayed away', 'Counts k free days', 'Drags old losses along'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Looking through 100,000 earlier days for each of the 200,000.', catches: ['look-back-k-days'] },
    { name: 'Largest size, gains only', size: 200000, make: (r, n) => ({ days: Array(n).fill(10000), k: n }), want: ({ days }) => days.length * 10000, breaks: 'A queue that keeps everything, or a walk back to the beginning for every day.', catches: ['look-back-k-days'] },
    { name: 'Largest size, one good day, then losses', size: 200000, make: (r, n) => ({ days: [10000, ...Array(n - 1).fill(-1)], k: n >> 1 }), want: () => 10000, breaks: 'A queue that grows to 100,000 entries: each day is a little worse than the one before.', catches: ['look-back-k-days', 'Reads the answer at the last day'] },
    { name: 'Largest size, losses only', size: 200000, make: (r, n) => ({ days: r.shuffle([-2, ...r.ints(n - 1, -10000, -3)]), k: 3 }), want: () => -2, breaks: 'An answer that begins at 0. The smallest loss is the best there is.', catches: ['Stays at home all season'] },
  ],
  random: (r, n = r.int(1, 10)) => (n > 12 ? { days: r.ints(n, -10000, 10000), k: n >> 1 } : { days: r.ints(n, -9, r.pick([1, 5, 9])), k: r.int(1, 4) }),
  worst: (n) => ({ days: Array.from({ length: n }, (_, i) => (i ? -1 - (i % 3) : 10000)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'look-back-k-days',
      name: 'Look back over the last k days',
      time: 'O(n · k)', space: 'O(n)',
      cost: 'For each day up to k earlier entries are read. With 200,000 days and k at half of that, this is 15 billion reads.',
      idea: [
        'Let `best[i]` be the largest sum of a season whose last day is `i`. She earns `days[i]` on that day. The day before it at the stall lies at most `k` days back, and up to there she had some best season too.',
        'So take the largest of the last `k` entries and add `days[i]`. If all of them are below zero, take none: the season begins on day `i`. The answer is the largest entry of the whole table.',
      ],
      right: 'Cut the last day off a best season. What is left is a season that ends on one of the `k` days before, and it has to be a best one for that day, or a better one could be put in its place. All these days are tried, and so is the season of one day.',
      use: 'When k is small. It is also the shortest way to see what the other two have to do.',
      views: { days: { type: 'row', label: 'what each day brings' }, best: { type: 'row', label: 'best: largest sum that ends on this day' } },
      *steps({ days, k }) {
        const n = days.length, best = []
        const cells = () => range(0, n).map((i) => best[i] ?? null)
        for (let i = 0; i < n; i++) {
          const window = range(Math.max(0, i - k), i), top = window.reduce((t, j) => Math.max(t, best[j]), 0), from = top > 0 ? window.find((j) => best[j] === top) : undefined
          best.push(days[i] + top)
          const say = !i ? `Day 0 has nothing before it. The sum is ${signed(days[0])}.` : from === undefined ? `Before day ${i} all sums are below 1, so begin anew: ${signed(days[i])}.` : `The best of the last ${window.length} is ${top}, on day ${from}. ${plus(top, days[i])} = ${signed(best[i])}.`
          yield { at: ['look', ...(window.length ? ['read'] : []), ...(from === undefined ? [] : ['take']), 'add'], say, vars: { k, top }, days: { cells: days, span: window.length ? { window: [window[0], i - 1] } : {}, tone: { now: [i] } }, best: { cells: cells(), tone: { pair: window.filter((j) => j !== from), good: from === undefined ? [] : [from], now: [i] } } }
        }
        const answer = Math.max(...best), end = best.indexOf(answer), path = pathOf(days, k, best, end)
        yield { at: 'end', say: `The largest entry is ${signed(answer)}, on day ${end}. She comes on ${path.length > 8 ? `${path.length} days` : dayList(path)}.`, vars: { k }, days: { cells: days, tone: { good: path } }, best: { cells: cells(), tone: { good: [end] } } }
        return answer
      },
      code: {
        python: `
def best_season(days, k):
    best = []
    for i, gain in enumerate(days):
        top = 0                                  #@ look
        for j in range(max(0, i - k), i):        #@ look
            if best[j] > top:                    #@ read
                top = best[j]                    #@ take
        best.append(top + gain)                  #@ add
    return max(best)                             #@ end
`,
        js: `
function bestSeason(days, k) {
  const best = [];
  let answer = -Infinity;
  for (let i = 0; i < days.length; i++) {
    let top = 0;                                     //@ look
    for (let j = Math.max(0, i - k); j < i; j++) {   //@ look
      if (best[j] > top) top = best[j];              //@ read take
    }
    best.push(top + days[i]);                        //@ add
    if (best[i] > answer) answer = best[i];          //@ add
  }
  return answer;                                     //@ end
}
`,
        java: `
class Solution {
  static int bestSeason(int[] days, int k) {
    int[] best = new int[days.length];
    int answer = Integer.MIN_VALUE;
    for (int i = 0; i < days.length; i++) {
      int top = 0;                                   //@ look
      for (int j = Math.max(0, i - k); j < i; j++) { //@ look
        if (best[j] > top) top = best[j];            //@ read take
      }
      best[i] = top + days[i];                       //@ add
      answer = Math.max(answer, best[i]);            //@ add
    }
    return answer;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int bestSeason(const vector<int>& days, int k) {
  int n = days.size(), answer = INT_MIN;
  vector<int> best(n);
  for (int i = 0; i < n; i++) {
    int top = 0;                                     //@ look
    for (int j = max(0, i - k); j < i; j++) {        //@ look
      if (best[j] > top) top = best[j];              //@ read take
    }
    best[i] = top + days[i];                         //@ add
    answer = max(answer, best[i]);                   //@ add
  }
  return answer;                                     //@ end
}
`,
      },
    },
    {
      id: 'heap-of-seasons',
      name: 'A heap with the best season on top',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each day is put into the heap at most once and thrown away at most once, in about log n steps each.',
      idea: [
        'The table stays the same, only the question “which of the last `k` entries is the largest?” is answered by a heap. On top lies the best season so far.',
        'If its last day is more than `k` days ago, it is of no use for this day, nor for any later one. So throw it away and look at the next. What is old but not on top may stay in the heap, nobody reads it there.',
        'Entries of 0 or less are not put in at all. An empty heap then means: begin anew.',
      ],
      right: 'When the top is fresh enough, no other fresh entry is larger, because the heap holds them all. What is thrown away is too old, and it only gets older. So each day gets the largest of the last `k` entries, or nothing if none of them is above zero.',
      use: 'When you have a heap at hand and the speed is enough. It also works if the limit `k` is another one for each day, as long as the first allowed day never moves back.',
      views: { days: { type: 'row', label: 'what each day brings' }, best: { type: 'row', label: 'best: largest sum that ends on this day' }, heap: { type: 'heap', label: 'sums to go on from, largest on top' } },
      *steps({ days, k }) {
        const n = days.length, best = [], heap = []
        const cells = () => range(0, n).map((i) => best[i] ?? null)
        for (let i = 0; i < n; i++) {
          const at = [], says = [], gone = []
          while (heap.length && heap[0] < i - k) { gone.push(heap[0]); take(heap, best) }
          if (gone.length) { at.push('old'); says.push(`The ${best[gone[0]]} of day ${gone[0]} is ${i - gone[0]} days old, away with it.`) }
          const from = heap[0], top = heap.length ? best[from] : 0
          best.push(days[i] + top)
          at.push('add')
          says.push(heap.length ? `On top lies ${top}, from day ${from}. ${plus(top, days[i])} = ${signed(best[i])}.` : `${i ? 'The heap is empty, begin anew' : 'Day 0 begins'}: ${signed(days[i])}.`)
          if (best[i] > 0) { put(heap, i, best); at.push('store') } else says.push('Nothing to go on from.')
          yield { at, say: says.join(' '), vars: { k }, days: { cells: days, span: i ? { window: [Math.max(0, i - k), i - 1] } : {}, tone: { now: [i] } }, best: { cells: cells(), tone: { good: from === undefined ? [] : [from], now: [i], bad: gone } }, heap: { cells: heap.map((j) => best[j]), tone: { now: heap.includes(i) ? [heap.indexOf(i)] : [], gone: range(0, heap.length).filter((p) => heap[p] < i - k) } } }
        }
        const answer = Math.max(...best), end = best.indexOf(answer)
        yield { at: 'end', say: `The largest entry of the table is ${signed(answer)}.`, vars: { k }, days: { cells: days, tone: { good: pathOf(days, k, best, end) } }, best: { cells: cells(), tone: { good: [end] } }, heap: { cells: heap.map((j) => best[j]) } }
        return answer
      },
      code: {
        python: `
from heapq import heappop, heappush

def best_season(days, k):
    heap, answer = [], days[0]
    for i, gain in enumerate(days):
        while heap and heap[0][1] < i - k:
            heappop(heap)                        #@ old
        top = -heap[0][0] if heap else 0         #@ add
        best = top + gain                        #@ add
        answer = max(answer, best)               #@ add
        if best > 0:
            heappush(heap, (-best, i))           #@ store
    return answer                                #@ end
`,
        js: `
function bestSeason(days, k) {
  const best = [], heap = [];   // the heap holds days, the best one is on top
  let answer = days[0];
  for (let i = 0; i < days.length; i++) {
    while (heap.length && heap[0] < i - k) take(heap, best);   //@ old
    best.push(days[i] + (heap.length ? best[heap[0]] : 0));    //@ add
    if (best[i] > answer) answer = best[i];                    //@ add
    if (best[i] > 0) put(heap, i, best);                       //@ store
  }
  return answer;                                               //@ end
}

function put(heap, day, best) {
  let i = heap.length;
  while (i > 0 && best[heap[(i - 1) >> 1]] < best[day]) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = day;
}

function take(heap, best) {
  const day = heap.pop(), size = heap.length;
  if (size === 0) return;
  let i = 0;
  for (let kid = 1; kid < size; kid = 2 * i + 1) {
    if (kid + 1 < size && best[heap[kid + 1]] > best[heap[kid]]) kid++;
    if (best[heap[kid]] <= best[day]) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = day;
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static int bestSeason(int[] days, int k) {
    int[] best = new int[days.length];
    // The heap holds days, the best one is on top
    PriorityQueue<Integer> heap = new PriorityQueue<>((a, b) -> best[b] - best[a]);
    int answer = days[0];
    for (int i = 0; i < days.length; i++) {
      while (!heap.isEmpty() && heap.peek() < i - k) heap.poll();  //@ old
      best[i] = days[i] + (heap.isEmpty() ? 0 : best[heap.peek()]);  //@ add
      answer = Math.max(answer, best[i]);                          //@ add
      if (best[i] > 0) heap.add(i);                                //@ store
    }
    return answer;                                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int bestSeason(const vector<int>& days, int k) {
  priority_queue<pair<int, int>> heap;   // sum and its last day
  int n = days.size(), answer = days[0];
  for (int i = 0; i < n; i++) {
    while (!heap.empty() && heap.top().second < i - k) heap.pop();  //@ old
    int best = days[i] + (heap.empty() ? 0 : heap.top().first);     //@ add
    answer = max(answer, best);                                     //@ add
    if (best > 0) heap.push({best, i});                             //@ store
  }
  return answer;                                                    //@ end
}
`,
      },
    },
    {
      id: 'queue-of-candidates',
      name: 'A queue of days worth going on from',
      time: 'O(n)', space: 'O(k)',
      cost: 'Every day enters the queue once and leaves it once, at the front or at the back. That is at most two moves for each day, whatever k is.',
      idea: [
        'Keep only days that may still be asked for. If a later day has a sum that is at least as large, an earlier one is done: it is no better and will be too old sooner.',
        'So the days in the queue have falling sums from front to back. A new sum pushes out all smaller or equal ones at the back and then stands there itself. At the front is the largest sum, and it leaves when it is more than `k` days old.',
        'Sums of 0 or less stay out. If the queue is empty, the season begins anew.',
      ],
      right: 'Of the last `k` sums, take the largest, and the latest one if there are several. Nothing after it pushes it out, and everything before it in the queue was larger and is too old by now. So it stands at the front, and each entry of the table gets what the slow way finds by looking.',
      use: 'Whenever an entry asks for the largest or smallest of the last k entries: the cheapest way over stones with a limited step, or the best time for the next rest.',
      views: { days: { type: 'row', label: 'what each day brings' }, best: { type: 'row', label: 'best: largest sum that ends on this day' }, queue: { type: 'queue', label: 'days to go on from, best in front' } },
      *steps({ days, k }) {
        const n = days.length, best = [], queue = []
        const cells = () => range(0, n).map((i) => best[i] ?? null)
        let answer = -Infinity
        for (let i = 0; i < n; i++) {
          const at = [], says = [], old = []
          while (queue.length && queue[0] < i - k) old.push(queue.shift())
          if (old.length) { at.push('old'); says.push(`Day ${old[0]} is too long ago and leaves at the front.`) }
          const from = queue[0], top = queue.length ? best[from] : 0
          best.push(days[i] + top)
          answer = Math.max(answer, best[i])
          at.push('add')
          says.push(from === undefined ? `${i ? 'The queue is empty, begin anew' : 'Day 0 begins'}: ${signed(days[i])}.` : `Go on from day ${from}: ${plus(top, days[i])} = ${signed(best[i])}.`)
          const out = []
          if (best[i] > 0) {
            while (queue.length && best[queue.at(-1)] <= best[i]) out.unshift(queue.pop())
            if (out.length) { at.push('push'); says.push(`${dayList(out)[0].toUpperCase()}${dayList(out).slice(1)} ${out.length === 1 ? 'has' : 'have'} no more than that, out at the back.`) }
            queue.push(i); at.push('store')
          } else says.push('No day to go on from, it stays out.')
          yield { at, say: says.join(' '), vars: { k, answer }, days: { cells: days, span: i ? { window: [Math.max(0, i - k), i - 1] } : {}, tone: { now: [i] } }, best: { cells: cells(), tone: { good: from === undefined || out.includes(from) ? [] : [from], now: [i], bad: [...old, ...out] } }, queue: { cells: [...queue], tone: { now: queue.includes(i) ? [queue.length - 1] : [], good: queue.length && queue[0] !== i ? [0] : [] } } }
        }
        const end = best.indexOf(answer), path = pathOf(days, k, best, end)
        yield { at: 'end', say: `The largest sum on the way was ${signed(answer)}${path.length > 8 ? '' : `, with ${dayList(path)}`}.`, vars: { k, answer }, days: { cells: days, tone: { good: path } }, best: { cells: cells(), tone: { good: [end] } }, queue: { cells: [...queue] } }
        return answer
      },
      code: {
        python: `
from collections import deque

def best_season(days, k):
    queue, best, answer = deque(), [], days[0]
    for i, gain in enumerate(days):
        if queue and queue[0] < i - k:
            queue.popleft()                      #@ old
        top = best[queue[0]] if queue else 0     #@ add
        best.append(top + gain)                  #@ add
        answer = max(answer, best[i])            #@ add
        if best[i] > 0:
            while queue and best[queue[-1]] <= best[i]:
                queue.pop()                      #@ push
            queue.append(i)                      #@ store
    return answer                                #@ end
`,
        js: `
function bestSeason(days, k) {
  const queue = [], best = [];
  let front = 0, answer = days[0];
  for (let i = 0; i < days.length; i++) {
    if (front < queue.length && queue[front] < i - k) front++;  //@ old
    const top = front < queue.length ? best[queue[front]] : 0;  //@ add
    best.push(top + days[i]);                                   //@ add
    if (best[i] > answer) answer = best[i];                     //@ add
    if (best[i] > 0) {
      while (queue.length > front && best[queue[queue.length - 1]] <= best[i]) {
        queue.pop();                                            //@ push
      }
      queue.push(i);                                            //@ store
    }
  }
  return answer;                                                //@ end
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static int bestSeason(int[] days, int k) {
    ArrayDeque<Integer> queue = new ArrayDeque<>();
    int[] best = new int[days.length];
    int answer = days[0];
    for (int i = 0; i < days.length; i++) {
      if (!queue.isEmpty() && queue.peekFirst() < i - k) queue.pollFirst();  //@ old
      int top = queue.isEmpty() ? 0 : best[queue.peekFirst()];  //@ add
      best[i] = top + days[i];                                  //@ add
      answer = Math.max(answer, best[i]);                       //@ add
      if (best[i] > 0) {
        while (!queue.isEmpty() && best[queue.peekLast()] <= best[i]) {
          queue.pollLast();                                     //@ push
        }
        queue.addLast(i);                                       //@ store
      }
    }
    return answer;                                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

int bestSeason(const vector<int>& days, int k) {
  int n = days.size(), answer = days[0];
  deque<int> queue;
  vector<int> best(n);
  for (int i = 0; i < n; i++) {
    if (!queue.empty() && queue.front() < i - k) queue.pop_front();  //@ old
    int top = queue.empty() ? 0 : best[queue.front()];          //@ add
    best[i] = top + days[i];                                    //@ add
    answer = max(answer, best[i]);                              //@ add
    if (best[i] > 0) {
      while (!queue.empty() && best[queue.back()] <= best[i]) {
        queue.pop_back();                                       //@ push
      }
      queue.push_back(i);                                       //@ store
    }
  }
  return answer;                                                //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets how long she stayed away',
      js: `
function bestSeason(days, k) {
  let top = 0, answer = -Infinity;
  for (const gain of days) {
    const sum = top + gain;
    answer = Math.max(answer, sum);
    top = Math.max(top, sum);
  }
  return answer;
}
`,
    },
    {
      name: 'Drags old losses along',
      js: `
function bestSeason(days, k) {
  const queue = [], best = [];
  let front = 0;
  for (let i = 0; i < days.length; i++) {
    while (front < queue.length && queue[front] < i - k) front++;
    best.push(days[i] + (front < queue.length ? best[queue[front]] : 0));
    while (queue.length > front && best[queue[queue.length - 1]] <= best[i]) queue.pop();
    queue.push(i);
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Stays at home all season',
      js: `
function bestSeason(days, k) {
  const queue = [], best = [];
  let front = 0, answer = 0;
  for (let i = 0; i < days.length; i++) {
    while (front < queue.length && queue[front] < i - k) front++;
    best.push(days[i] + (front < queue.length ? best[queue[front]] : 0));
    answer = Math.max(answer, best[i]);
    if (best[i] <= 0) continue;
    while (queue.length > front && best[queue[queue.length - 1]] <= best[i]) queue.pop();
    queue.push(i);
  }
  return answer;
}
`,
    },
    {
      name: 'Counts k free days',
      js: `
function bestSeason(days, k) {
  const queue = [], best = [];
  let front = 0;
  for (let i = 0; i < days.length; i++) {
    while (front < queue.length && queue[front] < i - k - 1) front++;
    best.push(days[i] + (front < queue.length ? best[queue[front]] : 0));
    if (best[i] <= 0) continue;
    while (queue.length > front && best[queue[queue.length - 1]] <= best[i]) queue.pop();
    queue.push(i);
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Comes back one day too early',
      js: `
function bestSeason(days, k) {
  const queue = [], best = [];
  let front = 0;
  for (let i = 0; i < days.length; i++) {
    while (front < queue.length && queue[front] <= i - k) front++;
    best.push(days[i] + (front < queue.length ? best[queue[front]] : 0));
    if (best[i] <= 0) continue;
    while (queue.length > front && best[queue[queue.length - 1]] <= best[i]) queue.pop();
    queue.push(i);
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Reads the answer at the last day',
      js: `
function bestSeason(days, k) {
  const queue = [], best = [];
  let front = 0;
  for (let i = 0; i < days.length; i++) {
    while (front < queue.length && queue[front] < i - k) front++;
    best.push(days[i] + (front < queue.length ? best[queue[front]] : 0));
    if (best[i] <= 0) continue;
    while (queue.length > front && best[queue[queue.length - 1]] <= best[i]) queue.pop();
    queue.push(i);
  }
  return best[days.length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'One best sum without its day', text: 'The largest sum so far may end too long ago. If you only keep the number, you can’t see that, and the next best one is lost as well. In 10, −9, −9, −9, 2 with `k` = 2 the 10 and the 2 don’t go together.', wrong: 'Forgets how long she stayed away', shows: { days: [10, -9, -9, -9, 2], k: 2 } },
    { title: 'Always adding the entry before', text: 'A sum below zero makes every later day worse. Then the season had better begin today. Put only sums above zero into the queue, or compare the top with 0.', wrong: 'Drags old losses along', shows: { days: [-8, 3, 4], k: 3 } },
    { title: 'An answer that begins at 0', text: 'If all days bring a loss, 0 would mean that she never comes, and that is not allowed. Begin with the first day, or with a number that is smaller than any sum.', wrong: 'Stays at home all season', shows: { days: [-5], k: 1 } },
    { title: 'Mixing up distance and free days', text: 'From day 3 to day 6 it is three days, but only two are free in between. The rule speaks of the distance, so the earliest day before `i` is `i − k`.', wrong: 'Counts k free days', shows: { days: [5, -9, -9, 8], k: 2 } },
  ],
  questions: [
    { q: 'Why does the newer day win when both sums are equal?', a: 'Both can be used now, but the older one gets too old first. So the newer one can do all the older one can, and one of them is enough.' },
    { q: 'What does k = 1 mean?', a: 'Then she comes every day from the first to the last, and the question is for the largest sum of neighbours. The queue holds one day at most, and the code becomes the well-known walk that drops a sum below zero.' },
    { q: 'Does she always come on all days with a gain between her first and her last one?', a: 'Yes. Coming on one more day never makes a distance longer, so a day that brings something can always be added. Only the losses have to be chosen with care, as bridges.' },
    { q: 'How do I find the days themselves?', a: 'Note for each day which day stood at the front of the queue when its entry was made. From the day with the largest sum follow these notes back until a season began anew.' },
  ],
  related: ['largest-value-in-every-window', 'largest-sum-without-neighbours', 'split-a-hike-into-few-even-stages', 'largest-sum-of-k-neighbours'],
}
