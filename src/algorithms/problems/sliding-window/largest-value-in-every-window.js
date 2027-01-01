const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// A heap of [value, place], the largest value on top, for drawing and for the steps
const before = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])
function push(heap, entry) {
  let i = heap.push(entry) - 1
  while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function pop(heap) {
  const last = heap.pop()
  if (!heap.length) return
  heap[0] = last
  for (let i = 0; ;) {
    let top = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[top])) top = kid
    if (top === i) return
    ;[heap[i], heap[top]] = [heap[top], heap[i]]
    i = top
  }
}

export default {
  rank: 73,
  title: 'Largest value in every window',
  known: ['monotonic queue'],
  also: ['sliding window maximum', 'maximum of each subarray of size k', 'moving maximum'],
  level: 'hard',
  sections: ['arrays', 'stacks-and-queues'],
  tags: ['sliding window', 'queue', 'heap'],
  topics: ['queues', 'heaps'],
  about: 'A window of k places moves over a list. Give the largest number inside at every place where it stops.',

  task: [
    'A thermometer writes one value per minute into `nums`. The display beside it always shows the highest of the last `k` values.',
    'Return what the display shows, beginning with the moment at which `k` values are there for the first time, and then after every further minute. For n values these are n − k + 1 numbers.',
  ],
  call: {
    name: 'windowMaxima',
    takes: {
      nums: { type: 'int[]', label: 'Values', min: -10000, max: 10000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Window k', min: 1, max: 100000, most: 10 },
    },
    gives: 'int[]',
    valid: ({ nums, k }) => (k > nums.length ? `Window k: the list has only ${nums.length} ${nums.length === 1 ? 'value' : 'values'}, so k can be ${nums.length} at most.` : undefined),
  },
  examples: [
    { in: { nums: [4, 9, 6, 2, 5, 1, 8], k: 3 }, out: [9, 9, 6, 5, 8], why: 'The 9 counts for two windows. When it has left, the 6 is the largest, although a higher value was there before.' },
    { in: { nums: [-3, -5, -1], k: 1 }, out: [-3, -5, -1], why: 'A window of one place shows each value itself. Below zero, the largest is the one closest to zero.' },
    { in: { nums: [7, 7, 3, 2], k: 2 }, out: [7, 7, 3], why: 'When the first 7 leaves, the second one is still there.' },
  ],
  limits: [
    { is: '1 to 100,000 values, k from 1 to their number', so: 'With k at half of the list, looking through each window takes 2.5 billion steps.', met: ({ nums, k }) => nums.length === 100000 && k === 50000 },
    { is: 'Each value between -10,000 and 10,000', so: 'Do not use 0 as a first value for the largest one. All values may be below it.' },
  ],
  hints: [
    'It is easy to update the largest value when a number comes in. What is the difficulty when one goes out?',
    'Look at a value that has a larger one to its right. Can it ever be shown again while both are in the window?',
    'It leaves first and is smaller, so it can be forgotten at once. What is left then stands in falling order, and the largest is always at the front.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, shown: { type: 'row', label: 'wanted', index: false } },
    *steps({ nums }) {
      const draw = (say, window, tone, cells = []) => ({ say, nums: { cells: nums, tone, span: window ? { window } : {} }, shown: { cells, tone: { good: cells.length ? [cells.length - 1] : [] } } })
      yield draw('Seven values come in one after the other. The window always covers three of them.', null, {})
      yield draw('The first full window holds 4, 9 and 6. Its largest value is 9.', [0, 2], { good: [1] }, [9])
      yield draw('Each step brings one value in and lets one go. 9, 6 and 2: the largest is still 9.', [1, 3], { good: [1], gone: [0] }, [9, 9])
      yield draw('Now the 9 is out and does not count any more. Of 6, 2 and 5 the largest is 6.', [2, 4], { good: [2], bad: [1], gone: [0] }, [9, 9, 6])
      yield draw('5 for the next window, 8 for the last. Seven values and a width of three make five numbers.', [4, 6], { good: [6], gone: [0, 1, 2, 3] }, [9, 9, 6, 5, 8])
    },
  },
  cases: [
    { name: 'One value', in: { nums: [5], k: 1 } },
    { name: 'The window covers all', in: { nums: [3, 8, 2, 6], k: 4 } },
    { name: 'Falling values', in: { nums: [9, 7, 5, 3, 1], k: 2 } },
    { name: 'Rising values', in: { nums: [1, 3, 5, 7, 9], k: 3 } },
    { name: 'All the same', in: { nums: [4, 4, 4, 4], k: 2 } },
    { name: 'All below zero', in: { nums: [-7, -2, -9, -4, -8], k: 2 } },
    { name: 'The largest leaves, smaller ones follow', in: { nums: [10, 3, 5, 4, 2, 1], k: 3 } },
    { name: 'Largest and smallest values', in: { nums: [-10000, 10000, -10000, -10000], k: 2 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    return { nums: r.ints(n, n > 10 ? -10000 : r.pick([-9, 0]), n > 10 ? 10000 : r.pick([4, 30])), k: n > 10 ? n >> 3 : r.int(1, Math.min(n, 5)) }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => 10000 - Math.floor((i * 20000) / n)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'search-each-window',
      name: 'Look through each window',
      time: 'O(n · k)', space: 'O(1)',
      growth: false,
      cost: 'There are n − k + 1 windows, and in each one k values are looked at. Besides the answer nothing is stored.',
      idea: ['For every place at which the window can stand, walk over its k values and remember the largest. Then move the window one place on and begin again from nothing.'],
      right: 'Each window is looked at completely and on its own, exactly as the task describes it. There is nothing that could be left over from an earlier window.',
      use: 'When k is small, say up to 10. Then it is even faster than the cleverer ways.',
      views: { nums: { type: 'row', label: 'nums' }, shown: { type: 'row', label: 'largest of each window', index: false } },
      *steps({ nums, k }) {
        const shown = []
        for (let start = 0; start + k <= nums.length; start++) {
          let top = start
          for (let i = start; i < start + k; i++) if (nums[i] > nums[top]) top = i
          const more = `${k === 1 ? 'The window holds only' : 'Look at'} ${nums.slice(start, start + k).join(', ')}`
          yield { at: 'search', say: `${more.length > 90 ? `Look at the ${k} values from place ${start} on` : more}. ${k === 1 ? '' : `The largest is ${nums[top]}.`}`.trim(), vars: { start, best: nums[top] }, nums: { cells: nums, span: { window: [start, start + k - 1] }, tone: { gone: span(0, start), pair: span(start, start + k), good: [top] } }, shown: { cells: shown } }
          shown.push(nums[top])
          yield { at: 'store', say: `Write down ${nums[top]}${start + k < nums.length ? ' and move the window one place on.' : '. That was the last window.'}`, vars: { start, best: nums[top] }, shown: { cells: shown, tone: { good: [shown.length - 1] } } }
        }
        yield { at: 'end', say: `Every window has been looked through. That makes ${shown.length} ${shown.length === 1 ? 'number' : 'numbers'}.`, vars: {}, nums: { cells: nums }, shown: { cells: shown } }
        return shown
      },
      code: {
        python: `
def window_maxima(nums, k):
    shown = []
    for start in range(len(nums) - k + 1):
        best = max(nums[i] for i in range(start, start + k))   #@ search
        shown.append(best)                    #@ store
    return shown                              #@ end
`,
        js: `
function windowMaxima(nums, k) {
  const shown = [];
  for (let start = 0; start + k <= nums.length; start++) {
    let best = nums[start];                                //@ search
    for (let i = start + 1; i < start + k; i++) {          //@ search
      if (nums[i] > best) best = nums[i];                  //@ search
    }
    shown.push(best);                                      //@ store
  }
  return shown;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] windowMaxima(int[] nums, int k) {
    int[] shown = new int[nums.length - k + 1];
    for (int start = 0; start < shown.length; start++) {
      int best = nums[start];                              //@ search
      for (int i = start + 1; i < start + k; i++) {        //@ search
        if (nums[i] > best) best = nums[i];                //@ search
      }
      shown[start] = best;                                 //@ store
    }
    return shown;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> windowMaxima(const vector<int>& nums, int k) {
  vector<int> shown;
  for (int start = 0; start + k <= (int)nums.size(); start++) {
    auto from = nums.begin() + start;
    int best = *max_element(from, from + k);               //@ search
    shown.push_back(best);                                 //@ store
  }
  return shown;                                            //@ end
}
`,
      },
    },
    {
      id: 'heap-with-old-values',
      name: 'A heap that throws old values out late',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each value goes into the heap once and comes out at most once, for log n steps each. Old values may lie in it for a long time, so it can grow to n entries.',
      idea: [
        'A heap has its largest value on top, so the answer for each window can be read off. New values are easy to put in. Taking out the value that leaves the window is not, because it may lie anywhere in the heap.',
        'So do not take it out. Store the place with each value, and only when an old one is on top, throw it away. Below the top, old values do no harm.',
      ],
      right: 'All values of the window are in the heap, some older ones as well. The top is at least as large as each of them. If the top is old, it goes, and the next one comes up. The first top that lies in the window is therefore the largest value of the window.',
      use: 'When you have a heap at hand and n log n is fast enough. The trick of throwing away late helps wherever a heap cannot delete.',
      views: { nums: { type: 'row', label: 'nums' }, heap: { type: 'heap', label: 'heap of values' }, shown: { type: 'row', label: 'largest of each window', index: false } },
      *steps({ nums, k }) {
        const heap = [], shown = []
        const old = (i) => span(0, heap.length).filter((h) => heap[h][1] <= i - k)
        const draw = (at, say, i, tone, more = {}) => {
          const left = Math.max(0, i - k + 1)
          return { at, say, vars: { i, left }, nums: { cells: nums, at: { i }, span: { window: [left, i] }, tone: { gone: span(0, left), ...tone } }, heap: { cells: heap.map((h) => h[0]), tone: { gone: old(i), ...more } }, shown: { cells: shown, tone: at === 'show' ? { good: [shown.length - 1] } : {} } }
        }
        for (let i = 0; i < nums.length; i++) {
          push(heap, [nums[i], i])
          yield draw('put', `${nums[i]} goes into the heap, together with its place ${i}.${heap[0][1] === i && heap.length > 1 ? ' It is the largest and rises to the top.' : ''}`, i, { now: [i] }, { now: [heap.findIndex((h) => h[1] === i)] })
          if (i < k - 1) continue
          while (heap[0][1] <= i - k) {
            yield draw('old', `On top is ${heap[0][0]} from place ${heap[0][1]}. That is outside the window, so throw it away.`, i, { bad: [heap[0][1]] }, { bad: [0] })
            pop(heap)
          }
          shown.push(heap[0][0])
          yield draw('show', `On top is ${heap[0][0]} from place ${heap[0][1]}, inside the window. That is what the display shows.`, i, { good: [heap[0][1]] }, { good: [0] })
        }
        yield { at: 'end', say: `All values were read. ${heap.length === 1 ? 'One value is' : `${heap.length} values are`} left in the heap, nobody needs them any more.`, vars: {}, nums: { cells: nums }, shown: { cells: shown } }
        return shown
      },
      code: {
        python: `
from heapq import heappush, heappop

def window_maxima(nums, k):
    heap, shown = [], []
    for i, value in enumerate(nums):
        heappush(heap, (-value, -i))          #@ put
        if i < k - 1:
            continue
        while -heap[0][1] <= i - k:           #@ old
            heappop(heap)                     #@ old
        shown.append(-heap[0][0])             #@ show
    return shown                              #@ end
`,
        js: `
function windowMaxima(nums, k) {
  const heap = [], shown = [];   // places, the largest value on top
  const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]]; };
  const larger = (a, b) => nums[heap[a]] > nums[heap[b]];
  const push = (place) => {
    let i = heap.push(place) - 1;
    for (let up; i > 0 && larger(i, up = (i - 1) >> 1); i = up) swap(i, up);
  };
  const pop = () => {
    const last = heap.pop();
    if (!heap.length) return;
    heap[0] = last;
    for (let i = 0; ;) {
      let top = i;
      for (const kid of [2 * i + 1, 2 * i + 2]) {
        if (kid < heap.length && larger(kid, top)) top = kid;
      }
      if (top === i) return;
      swap(i, top);
      i = top;
    }
  };
  for (let i = 0; i < nums.length; i++) {
    push(i);                                  //@ put
    if (i < k - 1) continue;
    while (heap[0] <= i - k) pop();           //@ old
    shown.push(nums[heap[0]]);                //@ show
  }
  return shown;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] windowMaxima(int[] nums, int k) {
    PriorityQueue<Integer> heap =
        new PriorityQueue<>((a, b) -> Integer.compare(nums[b], nums[a]));
    int[] shown = new int[nums.length - k + 1];
    for (int i = 0; i < nums.length; i++) {
      heap.add(i);                                //@ put
      if (i < k - 1) continue;
      while (heap.peek() <= i - k) heap.poll();   //@ old
      shown[i - k + 1] = nums[heap.peek()];       //@ show
    }
    return shown;                                 //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <utility>
#include <vector>
using namespace std;

vector<int> windowMaxima(const vector<int>& nums, int k) {
  priority_queue<pair<int, int>> heap;
  vector<int> shown;
  for (int i = 0; i < (int)nums.size(); i++) {
    heap.push({nums[i], i});                      //@ put
    if (i < k - 1) continue;
    while (heap.top().second <= i - k) heap.pop();   //@ old
    shown.push_back(heap.top().first);            //@ show
  }
  return shown;                                   //@ end
}
`,
      },
    },
    {
      id: 'falling-queue',
      name: 'A queue in falling order',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each value enters the queue once and leaves it once, at the front or at the back, so there are at most 2n steps. At most k values wait at a time. The JavaScript version only moves a mark past the front, so its list can get longer.',
      idea: [
        'Keep only the values that can still be shown. When a new value comes in, all smaller ones that wait before it are useless: they leave the window earlier and are never the largest again. Throw them out at the back of the queue, then put the new one there.',
        'What remains falls from front to back. The largest value of the window is at the front. Before you read it, check whether it is still inside, and if not, take it off.',
      ],
      right: 'A value is only thrown out at the back when a larger or equal one comes in that stays longer. From then on, every window that holds the smaller one holds the other as well, so the smaller one is not missed. Whatever is still in the queue is in falling order, and so its front is the largest of all candidates.',
      use: 'The usual choice, and worth learning: the same queue finds smallest values, and it speeds up many tables of dynamic programming.',
      views: { nums: { type: 'row', label: 'nums' }, queue: { type: 'queue', label: 'values that can still be shown' }, shown: { type: 'row', label: 'largest of each window', index: false } },
      *steps({ nums, k }) {
        let queue = []
        const shown = []
        const draw = (at, say, i, tone, more = {}) => {
          const left = Math.max(0, i - k + 1)
          return { at, say, vars: { i, left }, nums: { cells: nums, at: { i }, span: { window: [left, i] }, tone: { gone: span(0, left), kept: queue.filter((q) => q >= left), ...tone } }, queue: { cells: queue.map((q) => nums[q]), tone: more }, shown: { cells: shown, tone: at === 'show' ? { good: [shown.length - 1] } : {} } }
        }
        for (let i = 0; i < nums.length; i++) {
          if (queue.length && queue[0] <= i - k) {
            yield draw('leave', `The window moves on, and place ${queue[0]} is no longer in it. Take its ${nums[queue[0]]} off the front.`, i, { bad: [queue[0]], now: [i] }, { bad: [0] })
            queue = queue.slice(1)
          }
          const useless = queue.filter((q) => nums[q] <= nums[i])
          if (useless.length) {
            const words = useless.map((q) => nums[q]).join(' and '), one = useless.length === 1
            yield draw('drop', `${nums[i]} comes in. ${useless.length > 3 ? `${useless.length} values` : words} before it ${one ? 'is' : 'are'} not larger and ${one ? 'leaves' : 'leave'} earlier, so ${one ? 'it is' : 'they are'} never shown again. Out at the back.`, i, { now: [i], bad: useless }, { bad: span(queue.length - useless.length, queue.length) })
            queue = queue.filter((q) => nums[q] > nums[i])
          }
          queue.push(i)
          yield draw('put', queue.length === 1 ? `${nums[i]} is the only one in the queue now.` : `${nums[i]} goes to the back. It is smaller than ${nums[queue.at(-2)]}, but it stays longer and may have its turn.`, i, { now: [i] }, { now: [queue.length - 1] })
          if (i < k - 1) continue
          shown.push(nums[queue[0]])
          yield draw('show', `The window is full. The front of the queue, ${nums[queue[0]]}, is its largest value.`, i, { good: [queue[0]] }, { good: [0] })
        }
        yield { at: 'end', say: `All values were read, and the display has shown ${shown.length} ${shown.length === 1 ? 'number' : 'numbers'}.`, vars: {}, nums: { cells: nums }, shown: { cells: shown } }
        return shown
      },
      code: {
        python: `
from collections import deque

def window_maxima(nums, k):
    queue, shown = deque(), []                    # places, values falling
    for i, value in enumerate(nums):
        if queue and queue[0] <= i - k:           #@ leave
            queue.popleft()                       #@ leave
        while queue and nums[queue[-1]] <= value:   #@ drop
            queue.pop()                           #@ drop
        queue.append(i)                           #@ put
        if i >= k - 1:
            shown.append(nums[queue[0]])          #@ show
    return shown                                  #@ end
`,
        js: `
function windowMaxima(nums, k) {
  const queue = [], shown = [];   // places, their values are falling
  let front = 0;
  for (let i = 0; i < nums.length; i++) {
    if (front < queue.length && queue[front] <= i - k) front++;   //@ leave
    while (queue.length > front && nums[queue.at(-1)] <= nums[i]) {   //@ drop
      queue.pop();                                                //@ drop
    }
    queue.push(i);                                                //@ put
    if (i >= k - 1) shown.push(nums[queue[front]]);               //@ show
  }
  return shown;                                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] windowMaxima(int[] nums, int k) {
    Deque<Integer> queue = new ArrayDeque<>();   // places, their values are falling
    int[] shown = new int[nums.length - k + 1];
    for (int i = 0; i < nums.length; i++) {
      if (!queue.isEmpty() && queue.peekFirst() <= i - k) queue.pollFirst();   //@ leave
      while (!queue.isEmpty() && nums[queue.peekLast()] <= nums[i]) {          //@ drop
        queue.pollLast();                                                      //@ drop
      }
      queue.addLast(i);                                                        //@ put
      if (i >= k - 1) shown[i - k + 1] = nums[queue.peekFirst()];              //@ show
    }
    return shown;                                                              //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <vector>
using namespace std;

vector<int> windowMaxima(const vector<int>& nums, int k) {
  deque<int> queue;   // places, their values are falling
  vector<int> shown;
  for (int i = 0; i < (int)nums.size(); i++) {
    if (!queue.empty() && queue.front() <= i - k) queue.pop_front();   //@ leave
    while (!queue.empty() && nums[queue.back()] <= nums[i]) {          //@ drop
      queue.pop_back();                                                //@ drop
    }
    queue.push_back(i);                                                //@ put
    if (i >= k - 1) shown.push_back(nums[queue.front()]);              //@ show
  }
  return shown;                                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never forgets the largest value so far',
      js: `
function windowMaxima(nums, k) {
  const shown = [];
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    best = Math.max(best, nums[i]);
    if (i >= k - 1) shown.push(best);
  }
  return shown;
}
`,
    },
    {
      name: 'Takes the newest value when the largest leaves',
      js: `
function windowMaxima(nums, k) {
  const shown = [];
  let top = 0;
  for (let i = 0; i < nums.length; i++) {
    if (top <= i - k || nums[i] >= nums[top]) top = i;
    if (i >= k - 1) shown.push(nums[top]);
  }
  return shown;
}
`,
    },
    {
      name: 'Shows a number before the window is full',
      js: `
function windowMaxima(nums, k) {
  return nums.map((_, i) => Math.max(...nums.slice(Math.max(0, i - k + 1), i + 1)));
}
`,
    },
    {
      name: 'Lets the front of the queue go one step late',
      js: `
function windowMaxima(nums, k) {
  const queue = [], shown = [];
  for (let i = 0; i < nums.length; i++) {
    if (queue.length && queue[0] < i - k) queue.shift();
    while (queue.length && nums[queue.at(-1)] <= nums[i]) queue.pop();
    queue.push(i);
    if (i >= k - 1) shown.push(nums[queue[0]]);
  }
  return shown;
}
`,
    },
  ],
  mistakes: [
    { title: 'Remembering one number only', text: 'The largest value so far may have left the window long ago. Whoever keeps nothing but this value cannot notice it. You have to know its place too.', wrong: 'Never forgets the largest value so far', shows: { nums: [9, 1, 2], k: 2 } },
    { title: 'Having no successor ready', text: 'When the largest value leaves, the next largest is not always the newest one. It is somewhere in the window. The queue holds these successors ready, in the right order.', wrong: 'Takes the newest value when the largest leaves', shows: { nums: [8, 6, 3, 1], k: 3 } },
    { title: 'One step off at the edge', text: 'The window that ends at `i` begins at `i − k + 1`. So a place is outside as soon as it is `i − k` or smaller. With `<` instead of `<=` each value stays one step too long.', wrong: 'Lets the front of the queue go one step late', shows: { nums: [5, 2, 1], k: 2 } },
    { title: 'Showing half-filled windows', text: 'The first answer comes when k values have been read. Before that there is nothing to show, so the answer has n − k + 1 numbers and not n.', wrong: 'Shows a number before the window is full', shows: { nums: [1, 4, 2], k: 2 } },
    { title: 'Putting values into the queue', text: 'With values alone you cannot tell whether the front has left the window. Put the places in, the value can be looked up in the list at any time.' },
  ],
  questions: [
    { q: 'Why is the queue O(n) although there is a loop inside the loop?', a: 'Because each value can be thrown out only once. A step that throws out ten values is possible only after ten steps that put one in. Added up, there are at most n values in and n values out.' },
    { q: 'What is a monotonic queue?', a: 'A queue whose values always rise or always fall from front to back. Before something new is put in, everything that would break the order is thrown out at the back. Here it falls, so the largest value stands at the front.' },
    { q: 'How do I get the smallest value of each window?', a: 'Turn the comparison around: throw out the values that are larger than or equal to the new one. The queue then rises from front to back, and the smallest is at the front.' },
    { q: 'May equal values be thrown out as well?', a: 'Yes. The new one has the same value and stays longer, so the older one is no longer needed. If you keep both, the answers are the same, the queue is only a little longer.' },
    { q: 'Is there a way without a queue?', a: 'Yes. Cut the list into blocks of k values. For each place, prepare the largest value from the beginning of its block up to it, and from it to the end of its block. A window touches at most two blocks, so its largest value is the larger of two prepared numbers.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'longest-stretch-without-repeats'],
}
