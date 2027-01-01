const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const minutes = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const places = (a, b) => (a === b ? `place ${a}` : `the places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
// Heaps of places for the steps: `first(a, b)` says whether place a belongs above place b
function push(heap, place, first) {
  let i = heap.push(place) - 1
  while (i && first(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function pop(heap, first) {
  const last = heap.pop()
  if (!heap.length) return
  heap[0] = last
  for (let i = 0; ;) {
    let top = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && first(heap[kid], heap[top])) top = kid
    if (top === i) return
    ;[heap[i], heap[top]] = [heap[top], heap[i]]
    i = top
  }
}

export default {
  rank: 208,
  title: 'Longest stretch with a bounded spread',
  known: ['monotonic queue'],
  also: ['longest subarray with absolute difference at most a limit', 'longest continuous subarray with bounded difference'],
  level: 'hard',
  sections: ['stacks-and-queues'],
  tags: ['sliding window', 'queue', 'heap'],
  topics: ['queues', 'heaps'],
  about: 'Find the longest run of neighbours in which the largest and the smallest number differ by at most d.',

  task: [
    'A watch writes down once a minute how high above the sea its owner is walking, in metres. The result is the list `heights`. A stretch of the walk is called level if its highest and its lowest value differ by at most `d` metres.',
    'Return how many values the longest level stretch has. A stretch has no gaps. All its values count, not only neighbours and not only the first and the last one.',
  ],
  call: {
    name: 'longestLevel',
    takes: {
      heights: { type: 'int[]', label: 'Heights', min: 0, max: 9000, least: 1, upTo: 100000, most: 10 },
      d: { type: 'int', label: 'Largest spread d', min: 0, max: 9000 },
    },
    gives: 'int',
  },
  examples: [
    { in: { heights: [35, 32, 26, 27, 29, 30, 36, 28], d: 6 }, out: 5, why: 'From 32 to 30 the lowest value is 26 and the highest 32, exactly 6 apart. With the 35 before it the spread would be 9, with the 36 behind it 10.' },
    { in: { heights: [3, 5, 7, 9, 11], d: 4 }, out: 3, why: 'Each step goes up by 2 only, but the steps add up. After three values the spread is 4 already.' },
    { in: { heights: [8, 8, 2, 8], d: 0 }, out: 2, why: 'With d = 0 all values of the stretch have to be equal. The third 8 stands behind a gap.' },
  ],
  limits: [
    { is: '1 to 100,000 values', so: 'On level ground every start could run to the end of the walk. That would be 5 billion steps.' },
    { is: 'Heights from 0 to 9,000 metres', so: 'All values are small whole numbers, so differences are exact.' },
    { is: 'd from 0 to 9,000 metres', so: 'With d = 0 only equal values fit together, with d = 9,000 the whole walk is level.' },
  ],
  hints: [
    'Let a window grow on the right. Which two values decide whether it is still level?',
    'When the window gives up a value on the left, the highest one may go with it. Who is next? Looking through the whole window each time is too slow.',
    'A value that is lower than a later one can never be the highest of the window again. Keep only the values that still can, one queue for the highest and one for the lowest.',
  ],
  asks: {
    views: { heights: { type: 'row', bars: true, label: 'heights' } },
    *steps({ heights, d }) {
      const draw = (say, tone = {}, span = {}, vars = {}) => ({ say, vars: { d, ...vars }, heights: { cells: heights, tone, span } })
      yield draw('Eight heights, one a minute. We look for the longest stretch in which the highest and the lowest are at most 6 metres apart.')
      yield draw('32 and 26 are 6 apart. That is just allowed.', { good: [1, 2] }, { stretch: [1, 2] }, { spread: 6 })
      yield draw('With the 35 before them it is 35 − 26 = 9. Each step is 6 at most, but this stretch is not level.', { bad: [0, 2], pair: [1] }, { stretch: [0, 2] }, { spread: 9 })
      yield draw('The first and the last value alone do not decide either: 35 and 36 are close, but 26 lies between them.', { pair: [0, 6], bad: [2] }, { stretch: [0, 6] }, { spread: 10 })
      yield draw('From 32 to 30 everything lies between 26 and 32. Five values, and no neighbour fits in any more.', { good: [1, 2, 3, 4, 5], bad: [0, 6] }, { stretch: [1, 5] }, { spread: 6 })
      yield draw('No level stretch is longer. Asked for is the number of its values, 5.', { good: [1, 2, 3, 4, 5] }, { stretch: [1, 5] }, { answer: 5 })
    },
  },
  cases: [
    { name: 'One value', in: { heights: [412], d: 0 } },
    { name: 'Flat ground', in: { heights: [7, 7, 7, 7], d: 0 } },
    { name: 'Uphill all the way', in: { heights: [1, 2, 3, 4, 5, 6, 7], d: 3 } },
    { name: 'Downhill all the way', in: { heights: [90, 70, 50, 30, 10], d: 40 } },
    { name: 'A value that goes with both sides', in: { heights: [5, 20, 40, 38, 39], d: 20 } },
    { name: 'One above and one below the first', in: { heights: [10, 14, 6, 10], d: 4 } },
    { name: 'The next lowest is too low as well', in: { heights: [10, 1, 3, 2, 9, 9, 8, 9], d: 5 } },
    { name: 'The best stretch begins before the break', in: { heights: [1, 6, 7, 8, 9, 10, 2], d: 5 } },
    { name: 'The whole walk is level', in: { heights: [20, 22, 19, 21], d: 9000 } },
    { name: 'From the sea to the top', in: { heights: [0, 9000, 0, 9000], d: 8999 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => {
    if (n <= 10) return { heights: r.ints(n, 0, r.pick([6, 12, 20])), d: r.int(0, 8) }
    let h = 4000
    return { heights: r.list(n, () => { h = Math.max(0, Math.min(9000, h + r.int(-9, 9))); return h }), d: 120 }
  },
  worst: (n) => ({ heights: Array.from({ length: n }, (_, i) => 100 + ((i * 7) % 50)), d: 50 }),

  approaches: [
    {
      id: 'from-each-minute',
      name: 'Walk on from each minute',
      time: 'O(n²)', space: 'O(1)',
      cost: 'On fairly level ground each of the n starts runs nearly to the end of the walk. The highest and the lowest value are carried along, so each step is quick.',
      idea: [
        'Begin a stretch at the first value and take in one after the other. Carry the highest and the lowest value so far. When they are more than `d` apart, the stretch has ended before this value.',
        'Then do the same from the second value on, and so forth.',
      ],
      right: 'When a stretch grows, its highest value can only go up and its lowest only down. So the spread never gets smaller, and behind the first value that does not fit nothing can fit any more. Each start gives its longest stretch.',
      use: 'For a few thousand values, or when `d` is so small that every stretch ends soon.',
      views: { heights: { type: 'row', bars: true, label: 'heights' } },
      *steps({ heights, d }) {
        const n = heights.length
        let best = 0
        for (let start = 0; start < n; start++) {
          let high = heights[start], low = high, end = start + 1
          while (end < n && Math.max(high, heights[end]) - Math.min(low, heights[end]) <= d) { high = Math.max(high, heights[end]); low = Math.min(low, heights[end]); end++ }
          const long = end - start, more = long > best, next = heights[end]
          best = Math.max(best, long)
          yield { at: ['widen', 'best'], say: `From place ${start}: ${long === 1 ? `the ${low} stands alone` : `${minutes(long)} between ${low} and ${high}`}. ${end < n ? `With the ${next} it would be ${Math.max(high, next)} − ${Math.min(low, next)} = ${Math.max(high, next) - Math.min(low, next)}, too much.` : 'The walk ends here.'} ${more ? 'The best so far.' : `The best stays ${best}.`}`, vars: { start, high, low, best }, heights: { cells: heights, at: { start }, span: { stretch: [start, end - 1] }, tone: { gone: range(0, start), [more ? 'good' : 'pair']: range(start, end), bad: end < n ? [end] : [] } } }
        }
        yield { at: 'end', say: `Every minute has been a start. The longest level stretch has ${best === 1 ? 'one value' : `${best} values`}.`, vars: { best }, heights: { cells: heights } }
        return best
      },
      code: {
        python: `
def longest_level(heights, d):
    best = 0
    for start in range(len(heights)):
        high = low = heights[start]
        for end in range(start, len(heights)):
            high = max(high, heights[end])       #@ widen
            low = min(low, heights[end])         #@ widen
            if high - low > d:                   #@ widen
                break
            best = max(best, end - start + 1)    #@ best
    return best                                  #@ end
`,
        js: `
function longestLevel(heights, d) {
  let best = 0;
  for (let start = 0; start < heights.length; start++) {
    let high = heights[start], low = heights[start];
    for (let end = start; end < heights.length; end++) {
      if (heights[end] > high) high = heights[end];   //@ widen
      if (heights[end] < low) low = heights[end];     //@ widen
      if (high - low > d) break;                 //@ widen
      if (end - start + 1 > best) best = end - start + 1;   //@ best
    }
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int longestLevel(int[] heights, int d) {
    int best = 0;
    for (int start = 0; start < heights.length; start++) {
      int high = heights[start], low = heights[start];
      for (int end = start; end < heights.length; end++) {
        high = Math.max(high, heights[end]);     //@ widen
        low = Math.min(low, heights[end]);       //@ widen
        if (high - low > d) break;               //@ widen
        best = Math.max(best, end - start + 1);  //@ best
      }
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestLevel(const vector<int>& heights, int d) {
  int best = 0, n = heights.size();
  for (int start = 0; start < n; start++) {
    int high = heights[start], low = heights[start];
    for (int end = start; end < n; end++) {
      high = max(high, heights[end]);            //@ widen
      low = min(low, heights[end]);              //@ widen
      if (high - low > d) break;                 //@ widen
      best = max(best, end - start + 1);         //@ best
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-heaps',
      name: 'Two heaps, one for each end of the spread',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each value goes into both heaps once and comes out of each at most once. Every such move takes about log n steps.',
      idea: [
        'Keep a window and two heaps with its values: one has the highest on top, the other the lowest. The spread is the difference of the two tops.',
        'If it is larger than `d`, no window may hold both tops. The one that stands further left has to go, so the window begins right behind it.',
        'A heap cannot take out a value from its middle. So leave the old ones in, and throw them away only when one comes to the top. For that, the heaps store places.',
      ],
      right: 'All values of the window lie in both heaps, and an old one is removed before it is used as a top. So the two tops are really the highest and the lowest value. A stretch that ends here and contains both of them is not level, so no better start is lost when `left` jumps behind the older one.',
      use: 'When a heap is at hand and you do not want to think up a queue. A sorted map with counts does the same, and it can also give the second highest value.',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, highs: { type: 'row', label: 'heap of the highest, top on the left', index: false }, lows: { type: 'row', label: 'heap of the lowest, top on the left', index: false } },
      *steps({ heights, d }) {
        const n = heights.length, highs = [], lows = [], higher = (a, b) => heights[a] > heights[b], lower = (a, b) => heights[a] < heights[b]
        let left = 0, best = 0
        const heap = (h, chips) => ({ cells: h.map((i) => heights[i]), tone: { gone: range(0, h.length).filter((i) => h[i] < left), ...chips } })
        const draw = (at, say, right, tone, chips) => ({ at, say, vars: { d, left, right, best }, heights: { cells: heights, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } }, highs: heap(highs, chips), lows: heap(lows, chips) })
        for (let right = 0; right < n; right++) {
          push(highs, right, higher)
          push(lows, right, lower)
          let a = heights[highs[0]], b = heights[lows[0]], wide = a - b > d
          if (wide) {
            yield draw('put', `${heights[right]} goes into both heaps. The tops are ${a} and ${b}, and ${a} − ${b} = ${a - b} is more than ${d}.`, right, { pair: range(left, right + 1), bad: [highs[0], lows[0]] }, { bad: [0] })
            const from = left, gone = []
            while (heights[highs[0]] - heights[lows[0]] > d) {
              left = Math.min(highs[0], lows[0]) + 1
              gone.push(heights[left - 1])
              while (highs[0] < left) pop(highs, higher)
              while (lows[0] < left) pop(lows, lower)
            }
            a = heights[highs[0]]; b = heights[lows[0]]
            yield { ...draw(['jump', 'old'], `The older top has to go${gone.length > 1 ? `, again and again: ${gone.slice(0, 4).join(', ')}${gone.length > 4 ? ' …' : ''}` : `, the ${gone[0]}`}. The window begins at place ${left}, and the new tops are ${a} and ${b}.`, right, { gone: range(0, from), bad: range(from, left), pair: range(left, right + 1) }, { good: [0] }) }
          }
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          yield draw(wide ? 'best' : ['put', 'best'], `${wide ? '' : `${heights[right]} goes into both heaps. `}${a} − ${b} = ${a - b} is level. The window has ${long === 1 ? 'one value' : `${long} values`}${more ? ', the most so far.' : `, the best stays ${best}.`}`, right, { [more ? 'good' : 'pair']: range(left, right + 1) }, { good: [0] })
        }
        yield { at: 'end', say: `The walk is over. The longest level stretch has ${best === 1 ? 'one value' : `${best} values`}.`, vars: { best }, heights: { cells: heights } }
        return best
      },
      code: {
        python: `
from heapq import heappush, heappop

def longest_level(heights, d):
    highs, lows = [], []
    left = best = 0
    for right, h in enumerate(heights):
        heappush(highs, (-h, right))             #@ put
        heappush(lows, (h, right))               #@ put
        while -highs[0][0] - lows[0][0] > d:     #@ jump
            left = min(highs[0][1], lows[0][1]) + 1   #@ jump
            while highs[0][1] < left:            #@ old
                heappop(highs)
            while lows[0][1] < left:             #@ old
                heappop(lows)
        best = max(best, right - left + 1)       #@ best
    return best                                  #@ end
`,
        js: `
function longestLevel(heights, d) {
  const makeHeap = (above) => {   // places, the one that is above all others comes first
    const heap = [], swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]]; };
    heap.put = (place) => {
      let i = heap.push(place) - 1;
      for (let up; i > 0 && above(heap[i], heap[up = (i - 1) >> 1]); i = up) swap(i, up);
    };
    heap.dropBefore = (left) => {
      while (heap[0] < left) {
        heap[0] = heap[heap.length - 1];
        heap.pop();
        for (let i = 0, top = 0; ; i = top) {
          for (const kid of [2 * i + 1, 2 * i + 2]) {
            if (kid < heap.length && above(heap[kid], heap[top])) top = kid;
          }
          if (top === i) break;
          swap(i, top);
        }
      }
    };
    return heap;
  };
  const highs = makeHeap((a, b) => heights[a] > heights[b]);
  const lows = makeHeap((a, b) => heights[a] < heights[b]);
  let left = 0, best = 0;
  for (let right = 0; right < heights.length; right++) {
    highs.put(right);                            //@ put
    lows.put(right);                             //@ put
    while (heights[highs[0]] - heights[lows[0]] > d) {   //@ jump
      left = Math.min(highs[0], lows[0]) + 1;    //@ jump
      highs.dropBefore(left);                    //@ old
      lows.dropBefore(left);                     //@ old
    }
    best = Math.max(best, right - left + 1);     //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestLevel(int[] heights, int d) {
    PriorityQueue<Integer> highs =
        new PriorityQueue<>((a, b) -> heights[b] - heights[a]);
    PriorityQueue<Integer> lows =
        new PriorityQueue<>((a, b) -> heights[a] - heights[b]);
    int left = 0, best = 0;
    for (int right = 0; right < heights.length; right++) {
      highs.add(right);                          //@ put
      lows.add(right);                           //@ put
      while (heights[highs.peek()] - heights[lows.peek()] > d) {   //@ jump
        left = Math.min(highs.peek(), lows.peek()) + 1;   //@ jump
        while (highs.peek() < left) highs.poll();         //@ old
        while (lows.peek() < left) lows.poll();           //@ old
      }
      best = Math.max(best, right - left + 1);   //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int longestLevel(const vector<int>& heights, int d) {
  using Entry = pair<int, int>;
  priority_queue<Entry> highs;
  priority_queue<Entry, vector<Entry>, greater<Entry>> lows;
  int left = 0, best = 0, n = heights.size();
  for (int right = 0; right < n; right++) {
    highs.push({heights[right], right});         //@ put
    lows.push({heights[right], right});          //@ put
    while (highs.top().first - lows.top().first > d) {   //@ jump
      left = min(highs.top().second, lows.top().second) + 1;   //@ jump
      while (highs.top().second < left) highs.pop();     //@ old
      while (lows.top().second < left) lows.pop();       //@ old
    }
    best = max(best, right - left + 1);          //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-queues',
      name: 'Two queues that stay in order',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each value goes into each queue once and leaves it at most once, at the front or at the back. The left end makes at most n steps. No sorting, no heap.',
      idea: [
        'Most values of the window can be forgotten. If a value is lower than one that came later, it will never be the highest again, because the later one stays longer. The same holds the other way round for the lowest.',
        'So keep two queues. In one the heights fall from front to back, in the other they rise. A new value first drives out at the back whatever it makes useless, then it lines up. The fronts are the highest and the lowest value of the window.',
        'If the fronts are more than `d` apart, the window gives up values on the left. When such a value is a front, it leaves its queue too, and the next one is ready behind it.',
      ],
      right: 'A value is driven out only by a later one that is at least as high (or as low). Every window from now on that holds the old one holds the later one as well, so the old one is not missed. What is left stands in order, so the fronts are the true highest and lowest. The window gives up only starts for which the spread is too large, and these stay too large when it grows.',
      use: 'The quickest way, and it needs only comparisons. One of the two queues alone answers questions about the largest or smallest value of a moving window.',
      views: { heights: { type: 'row', bars: true, label: 'heights' }, falling: { type: 'queue', label: 'can still be the highest' }, rising: { type: 'queue', label: 'can still be the lowest' } },
      *steps({ heights, d }) {
        const n = heights.length, falling = [], rising = []
        let left = 0, best = 0
        const line = (q, chips) => ({ cells: q.map((i) => heights[i]), tone: chips })
        const draw = (at, say, right, tone, chips) => ({ at, say, vars: { d, left, right, best }, heights: { cells: heights, at: { left, right }, span: { window: [left, right] }, tone: { gone: range(0, left), ...tone } }, falling: line(falling, chips), rising: line(rising, chips) })
        yield { at: 'begin', say: `Wanted is the longest stretch whose highest and lowest value are at most ${d} apart. Two queues will always have these two at the front. Both are empty.`, vars: { d }, heights: { cells: heights }, falling: { cells: [] }, rising: { cells: [] } }
        for (let right = 0; right < n; right++) {
          const h = heights[right], small = [], large = []
          while (falling.length && heights[falling.at(-1)] <= h) small.unshift(heights[falling.pop()])
          while (rising.length && heights[rising.at(-1)] >= h) large.unshift(heights[rising.pop()])
          falling.push(right)
          rising.push(right)
          const some = (list, word, reason = true) => (list.length ? ` ${list.length > 3 ? `${list.length} values` : listed(list)} can no longer be the ${word}${reason ? `, ${h} stays longer` : ''}.` : '')
          const news = `${h} comes in.${some(small, 'highest')}${some(large, 'lowest', !small.length)}`
          let a = heights[falling[0]], b = heights[rising[0]]
          const wide = a - b > d
          if (wide) {
            yield draw('put', `${news} The fronts are ${a} and ${b}: ${a - b} apart, more than ${d}.`, right, { pair: range(left, right + 1), bad: [falling[0], rising[0]] }, { bad: [0] })
            const from = left, out = []
            while (heights[falling[0]] - heights[rising[0]] > d) {
              if (falling[0] === left) out.push(heights[falling.shift()])
              if (rising[0] === left) out.push(heights[rising.shift()])
              left++
            }
            a = heights[falling[0]]; b = heights[rising[0]]
            yield draw('drop', `${places(from, left - 1).replace(/^./, (c) => c.toUpperCase())} ${left - from === 1 ? 'leaves' : 'leave'} the window${out.length ? `, and ${out.length > 4 ? `${out.length} fronts` : listed(out)} ${out.length === 1 ? 'leaves its queue' : 'leave the queues'}` : ''}. The new fronts are ${a} and ${b}.`, right, { gone: range(0, from), bad: range(from, left), pair: range(left, right + 1) }, { good: [0] })
          }
          const long = right - left + 1, more = long > best
          best = Math.max(best, long)
          yield draw(wide ? 'best' : ['put', 'best'], `${wide ? '' : `${news} `}${a} − ${b} = ${a - b} is level. The window has ${long === 1 ? 'one value' : `${long} values`}${more ? ', the most so far.' : `, the best stays ${best}.`}`, right, { [more ? 'good' : 'pair']: range(left, right + 1) }, { good: [0] })
        }
        yield { at: 'end', say: `Every value has been in the window. The longest level stretch has ${best === 1 ? 'one value' : `${best} values`}.`, vars: { best }, heights: { cells: heights } }
        return best
      },
      code: {
        python: `
from collections import deque

def longest_level(heights, d):
    falling, rising = deque(), deque()       #@ begin
    left = best = 0
    for right, h in enumerate(heights):
        while falling and heights[falling[-1]] <= h:   #@ put
            falling.pop()
        while rising and heights[rising[-1]] >= h:     #@ put
            rising.pop()
        falling.append(right)                    #@ put
        rising.append(right)
        while heights[falling[0]] - heights[rising[0]] > d:   #@ drop
            if falling[0] == left:               #@ drop
                falling.popleft()                #@ drop
            if rising[0] == left:                #@ drop
                rising.popleft()                 #@ drop
            left += 1
        best = max(best, right - left + 1)       #@ best
    return best                                  #@ end
`,
        js: `
function longestLevel(heights, d) {
  const falling = [], rising = [];           //@ begin
  let first = 0, second = 0;   // where the fronts of the two queues stand
  let left = 0, best = 0;
  for (let right = 0; right < heights.length; right++) {
    const h = heights[right];
    while (falling.length > first && heights[falling.at(-1)] <= h) falling.pop();   //@ put
    while (rising.length > second && heights[rising.at(-1)] >= h) rising.pop();     //@ put
    falling.push(right);                         //@ put
    rising.push(right);
    while (heights[falling[first]] - heights[rising[second]] > d) {   //@ drop
      if (falling[first] === left) first++;      //@ drop
      if (rising[second] === left) second++;     //@ drop
      left++;
    }
    best = Math.max(best, right - left + 1);     //@ best
  }
  return best;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestLevel(int[] heights, int d) {
    Deque<Integer> falling = new ArrayDeque<>(), rising = new ArrayDeque<>();   //@ begin
    int left = 0, best = 0;
    for (int right = 0; right < heights.length; right++) {
      int h = heights[right];
      while (!falling.isEmpty() && heights[falling.peekLast()] <= h) falling.pollLast();   //@ put
      while (!rising.isEmpty() && heights[rising.peekLast()] >= h) rising.pollLast();      //@ put
      falling.addLast(right);                    //@ put
      rising.addLast(right);
      while (heights[falling.peekFirst()] - heights[rising.peekFirst()] > d) {   //@ drop
        if (falling.peekFirst() == left) falling.pollFirst();   //@ drop
        if (rising.peekFirst() == left) rising.pollFirst();     //@ drop
        left++;
      }
      best = Math.max(best, right - left + 1);   //@ best
    }
    return best;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <vector>
using namespace std;

int longestLevel(const vector<int>& heights, int d) {
  deque<int> falling, rising;                //@ begin
  int left = 0, best = 0, n = heights.size();
  for (int right = 0; right < n; right++) {
    int h = heights[right];
    while (!falling.empty() && heights[falling.back()] <= h) falling.pop_back();   //@ put
    while (!rising.empty() && heights[rising.back()] >= h) rising.pop_back();      //@ put
    falling.push_back(right);                    //@ put
    rising.push_back(right);
    while (heights[falling.front()] - heights[rising.front()] > d) {   //@ drop
      if (falling.front() == left) falling.pop_front();   //@ drop
      if (rising.front() == left) rising.pop_front();     //@ drop
      left++;
    }
    best = max(best, right - left + 1);          //@ best
  }
  return best;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only neighbours',
      js: `
function longestLevel(heights, d) {
  let run = 0, best = 0;
  for (let i = 0; i < heights.length; i++) {
    run = i && Math.abs(heights[i] - heights[i - 1]) <= d ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Measures every value against the first of the stretch',
      js: `
function longestLevel(heights, d) {
  let best = 0;
  for (let i = 0; i < heights.length; i++) {
    let j = i;
    while (j < heights.length && Math.abs(heights[j] - heights[i]) <= d) j++;
    best = Math.max(best, j - i);
  }
  return best;
}
`,
    },
    {
      name: 'Begins anew at the value that makes the spread too large',
      js: `
function longestLevel(heights, d) {
  let high = -Infinity, low = Infinity, run = 0, best = 0;
  for (const h of heights) {
    high = Math.max(high, h);
    low = Math.min(low, h);
    run++;
    if (high - low > d) { high = h; low = h; run = 1; }
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the highest and lowest value of the whole walk',
      js: `
function longestLevel(heights, d) {
  let high = -Infinity, low = Infinity, left = 0, best = 0;
  heights.forEach((h, right) => {
    high = Math.max(high, h);
    low = Math.min(low, h);
    if (high - low > d) left++;
    best = Math.max(best, right - left + 1);
  });
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at the steps instead of the whole', text: 'A gentle climb has only small steps, and still its end lies far above its beginning. The rule is about the highest and the lowest value of the stretch, wherever they stand.', wrong: 'Compares only neighbours', shows: { heights: [3, 5, 7], d: 2 } },
    { title: 'Using the first value as the measure', text: 'One value may lie 4 above the first and another one 4 below it. Each of them is close to the first, but they are 8 apart from each other.', wrong: 'Measures every value against the first of the stretch', shows: { heights: [10, 14, 6], d: 4 } },
    { title: 'Giving up the whole window at a break', text: 'Only the values up to the one that does not go with the new value have to leave. Those behind it stay, and often the longest stretch begins there.', wrong: 'Begins anew at the value that makes the spread too large', shows: { heights: [1, 4, 5, 6, 7], d: 3 } },
    { title: 'Not knowing who comes next', text: 'If the highest value leaves the window, two numbers for highest and lowest are not enough: they still speak of a value that is gone. The queues have the next one ready.', wrong: 'Keeps the highest and lowest value of the whole walk', shows: { heights: [30, 1, 2, 1, 2], d: 5 } },
  ],
  questions: [
    { q: 'Why are three loops inside the main loop still only O(n)?', a: 'Because every round of an inner loop throws out a value or moves the left end, and that can happen at most n times for each queue and for the left end. How unevenly it is spread over the steps does not matter.' },
    { q: 'Why does a value leave when an equal one comes?', a: 'The later one is just as high and stays longer, so the older one is no longer needed. If you keep equal values, the result is the same, but then each of them has to leave at the front one after the other.' },
    { q: 'Can I use a sorted set instead?', a: 'Yes, if it may hold equal values: a `multiset` in C++, or a `TreeMap` with counts in Java. It gives the first and the last value and can remove any value in log n steps, so no old ones stay behind.' },
    { q: 'How do I count all level stretches?', a: 'Add the length of the window after each step instead of comparing it. For each last value, every start inside the window gives a level stretch, and no other start does.' },
    { q: 'What if values need not be neighbours?', a: 'Then it is another and easier task. Sort the values and slide a window over the sorted list. The spread is then the last value of the window less the first one.' },
  ],
  related: ['largest-value-in-every-window', 'longest-stretch-with-at-most-k-kinds', 'middle-value-of-a-stream'],
}
