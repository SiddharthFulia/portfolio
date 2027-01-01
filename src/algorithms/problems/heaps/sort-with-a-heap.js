const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kidsOf = (i, size) => [2 * i + 1, 2 * i + 2].filter((k) => k < size)
const swap = (list, a, b) => { [list[a], list[b]] = [list[b], list[a]] }

export default {
  rank: 257,
  title: 'Sort with a heap',
  known: ['heapsort'],
  also: ['heap sort in place', 'sort a list without extra memory'],
  level: 'medium',
  sections: ['sorting'],
  tags: ['heap', 'sorting'],
  topics: ['heaps', 'sorting'],
  about: 'Put a list in order inside its own places, by taking the largest value off a heap again and again.',

  task: [
    'Crates stand in a row in a narrow corridor, and `nums` tells how heavy each of them is. Put them in order, the lightest in front, the heaviest at the back, and return the list `nums`. Crates of the same weight may stand in any order.',
    'There is no second room. Apart from a few single variables only the places of the list itself may be used, so work inside `nums` and let crates change places. And no order at the start may make the work slow.',
  ],
  call: {
    name: 'heapSort',
    takes: { nums: { type: 'int[]', label: 'Weights', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [6, 9, 2, 8, 5, 7, 4] }, out: [2, 4, 5, 6, 7, 8, 9], why: 'All seven weights are there again, each at most as large as the one behind it.' },
    { in: { nums: [30, 7, 30, 100, 7] }, out: [7, 7, 30, 30, 100], why: 'Equal weights stay side by side. None of them gets lost.' },
    { in: { nums: [3, 2, 1] }, out: [1, 2, 3], why: 'Falling order is turned around. For some methods this is the slowest start, here it must not matter.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Searching the heaviest for each place is about 5 billion looks. With a heap about 3 million comparisons are enough.' },
    { is: 'Each weight between 0 and 1,000,000,000', so: 'The weights are only compared, never added up. A 32-bit number holds them all.' },
  ],
  hints: [
    'Fill the list from the back. Which crate belongs to the last place, and which one to the place before it?',
    'You need the heaviest of those that are left, again and again. Which structure always has it on top?',
    'A heap with `n` values lies in the places 0 to n - 1. When its top is taken off, it gets one place shorter. Which place becomes free, and who belongs there?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'crates in the corridor' }, wanted: { type: 'row', label: 'wanted' } },
    *steps({ nums }) {
      const order = [...nums].sort((a, b) => a - b), draw = (say, tone, wanted = [], mark = {}) => ({ say, nums: { cells: nums, tone }, wanted: { cells: wanted, tone: mark } })
      yield draw('Seven crates in a corridor, each with its weight. They stand as they came.', {})
      yield draw('9 stands in front of 2, though it is heavier. So this is not the order that is wanted.', { bad: [1, 2] })
      yield draw('Wanted is the lightest in front and the heaviest at the back, with all seven weights.', {}, order, { good: range(0, 7) })
      yield draw('A second row to build the result in does not exist. Only the seven places of the corridor may be used.', {}, order, { gone: range(0, 7) })
      yield draw('Two crates may change places, for example 9 and 4. One hand free is enough for that.', { pair: [1, 6] }, order, { gone: range(0, 7) })
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One crate', in: { nums: [5] } },
    { name: 'Two in the wrong order', in: { nums: [2, 1] } },
    { name: 'In order already', in: { nums: [1, 2, 3, 4, 5, 6] } },
    { name: 'All the same', in: { nums: [4, 4, 4, 4] } },
    { name: 'One, two and three digits', in: { nums: [100, 9, 10, 1] } },
    { name: 'The last value has no neighbour', in: { nums: [1, 5, 2, 4, 3, 9] } },
    { name: 'Smallest and largest weights', in: { nums: [1000000000, 0, 999999999, 1000000000, 0] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 10)) => ({ nums: r.ints(n, n > 10 ? 0 : 1, n > 10 ? 9999 : 25) }),
  worst: (n) => ({ nums: range(0, n).map((i) => (i * 7919) % 100003) }),

  approaches: [
    {
      id: 'largest-to-the-back',
      name: 'Search the largest, put it at the back',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first round looks at n crates, the second at n - 1, and so on. That is about n²/2 looks, also when the list is in order already.',
      idea: [
        'Fill the corridor from the back. Walk past all crates that are not placed yet and remember where the heaviest of them stands. It changes places with the last of them.',
        'The part that still has to be sorted is now one place shorter. Repeat until only one crate is left.',
      ],
      right: 'After each round the heaviest of the open crates stands behind all others that are still open. Nothing that comes later is heavier, so it never has to move again. When one crate is left, it is the lightest and stands in front.',
      use: 'For a handful of values, or when a swap is expensive: there are at most n - 1 of them.',
      views: { nums: { type: 'row', label: 'crates' } },
      *steps({ nums }) {
        const n = nums.length
        yield { at: 'open', say: n > 1 ? `Looked for is the heaviest crate. It belongs to the last place that is still open, \`last\` = ${n - 1}.` : 'With fewer than two crates there is nothing to sort.', vars: { last: Math.max(0, n - 1) }, nums: { cells: nums, at: n > 1 ? { last: n - 1 } : {} } }
        for (let last = n - 1; last > 0; last--) {
          let top = 0
          for (let i = 1; i <= last; i++) if (nums[i] > nums[top]) top = i
          const x = nums[top], old = nums[last], tone = { kept: range(last + 1, n) }
          yield { at: 'search', say: last === n - 1 ? `Look at all ${n} crates, one after the other, and note in \`top\` where the heaviest stands: ${x} at place ${top}.` : `Now ${last + 1 === 2 ? 'only 2 crates are' : `${last + 1} crates are`} open. Look at each of them again: the heaviest is ${x} at place ${top}.`, vars: { last, top }, nums: { cells: nums, at: { last, top }, tone: { ...tone, pair: range(0, last + 1), now: [top] } } }
          swap(nums, top, last)
          yield { at: 'swap', say: top === last ? `${x} stands at place ${last} already. No open crate is heavier, so it stays there for good.` : `${x} and ${old} change places. No open crate is heavier than ${x}, so it stays there for good.`, vars: { last, top }, nums: { cells: nums, at: { last }, tone: { ...tone, good: [last] } } }
        }
        yield { at: 'end', say: n > 1 ? `Only ${nums[0]} is left, the lightest. The corridor is in order, but every round had to look at all open crates again.` : 'The list is returned as it came.', vars: {}, nums: { cells: nums, tone: { good: range(0, n) } } }
        return nums
      },
      code: {
        python: `
def heap_sort(nums):
    for last in range(len(nums) - 1, 0, -1):          #@ open
        top = 0
        for i in range(1, last + 1):                  #@ search
            if nums[i] > nums[top]:                   #@ search
                top = i                               #@ search
        nums[top], nums[last] = nums[last], nums[top] #@ swap
    return nums                                       #@ end
`,
        js: `
function heapSort(nums) {
  for (let last = nums.length - 1; last > 0; last--) {    //@ open
    let top = 0;
    for (let i = 1; i <= last; i++) {                     //@ search
      if (nums[i] > nums[top]) top = i;                   //@ search
    }
    [nums[top], nums[last]] = [nums[last], nums[top]];    //@ swap
  }
  return nums;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] heapSort(int[] nums) {
    for (int last = nums.length - 1; last > 0; last--) {  //@ open
      int top = 0;
      for (int i = 1; i <= last; i++) {                   //@ search
        if (nums[i] > nums[top]) top = i;                 //@ search
      }
      int x = nums[top];                                  //@ swap
      nums[top] = nums[last];                             //@ swap
      nums[last] = x;                                     //@ swap
    }
    return nums;                                          //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> heapSort(vector<int> nums) {
  for (int last = (int)nums.size() - 1; last > 0; last--) {   //@ open
    int top = 0;
    for (int i = 1; i <= last; i++) {                     //@ search
      if (nums[i] > nums[top]) top = i;                   //@ search
    }
    swap(nums[top], nums[last]);                          //@ swap
  }
  return nums;                                            //@ end
}
`,
      },
    },
    {
      id: 'heap-beside-the-list',
      name: 'Put all into a second heap and take them out',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n values go into the heap and n come out. Each of them moves over at most log n levels. The heap needs n extra places.',
      idea: [
        'A **heap** is a store that always has the smallest of its values on top. Putting one in or taking the top off moves only a few values, because the heap is a tree with few levels and only one way from the top to the bottom is touched.',
        'So put all crates into such a heap. Then take the top off again and again and write the weights into the list from front to back.',
      ],
      right: 'On top is always the smallest value that is still inside. So the weights come out in rising order, and because each one goes in once and comes out once, none is lost or doubled.',
      use: 'When a second store is allowed and your language has a heap ready. It takes a few lines, but it breaks the rule about the second room.',
      views: { heap: { type: 'heap', label: 'second store: a heap, smallest on top' }, nums: { type: 'row', label: 'the list, written from the front' } },
      *steps({ nums }) {
        const n = nums.length, heap = []
        const rise = (i) => { while (i > 0 && heap[i] < heap[(i - 1) >> 1]) { swap(heap, i, (i - 1) >> 1); i = (i - 1) >> 1 } return i }
        const sink = () => { let i = 0; for (;;) { const child = kidsOf(i, heap.length).sort((a, b) => heap[a] - heap[b])[0]; if (child === undefined || heap[child] >= heap[i]) return; swap(heap, i, child); i = child } }
        yield { at: 'fill', say: n ? 'Looked for is the lightest crate, then the next lightest, and so on. A heap has the smallest of its values on top at any time.' : 'There are no crates, so the heap stays empty.', vars: {}, heap: { cells: [] }, nums: { cells: nums } }
        for (let i = 0; i < n; i++) {
          heap.push(nums[i])
          const at = rise(heap.length - 1), above = at ? heap[(at - 1) >> 1] : null
          yield { at: 'fill', say: at ? `${nums[i]} goes in at the end${at < i ? ' and rises, as long as something heavier is above' : ''}. Above it stands ${above}, which is not heavier, so it stays there.` : i ? `${nums[i]} goes in at the end and rises to the top, because everything on its way is heavier.` : `${nums[i]} is the first one in the heap, so it is on top.`, vars: { i }, heap: { cells: heap, tone: { now: [at] } }, nums: { cells: nums, tone: { gone: range(0, i), now: [i] } } }
        }
        for (let i = 0; i < n; i++) {
          const x = heap[0], last = heap.pop()
          if (heap.length) { heap[0] = last; sink() }
          nums[i] = x
          yield { at: 'take', say: `The top is ${x}, the lightest in the heap. It goes to place ${i}.${!heap.length ? ' Now the heap is empty.' : i ? ` The gap is closed the same way, and ${heap[0]} is on top.` : ` The last one of the heap fills the gap and sinks, so ${heap[0]} is on top.`}`, vars: { i }, heap: { cells: heap, tone: { now: heap.length ? [0] : [] } }, nums: { cells: nums, at: { i }, tone: { good: range(0, i + 1), gone: range(i + 1, n) } } }
        }
        yield { at: 'end', say: n ? 'The list is in order. Finding the next one was cheap each time, but for a while all weights lay in two places.' : 'The empty list is the answer.', vars: {}, nums: { cells: nums, tone: { good: range(0, n) } } }
        return nums
      },
      code: {
        python: `
import heapq

def heap_sort(nums):
    heap = []
    for x in nums:                        #@ fill
        heapq.heappush(heap, x)           #@ fill
    for i in range(len(nums)):            #@ take
        nums[i] = heapq.heappop(heap)     #@ take
    return nums                           #@ end
`,
        js: `
function heapSort(nums) {
  const heap = [];
  for (const x of nums) push(heap, x);                        //@ fill
  for (let i = 0; i < nums.length; i++) {                     //@ take
    nums[i] = pop(heap);                                      //@ take
  }
  return nums;                                                //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] heapSort(int[] nums) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    for (int x : nums) heap.add(x);              //@ fill
    for (int i = 0; i < nums.length; i++) {      //@ take
      nums[i] = heap.poll();                     //@ take
    }
    return nums;                                 //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> heapSort(vector<int> nums) {
  priority_queue<int, vector<int>, greater<int>> heap;
  for (int x : nums) heap.push(x);               //@ fill
  for (int& place : nums) {                      //@ take
    place = heap.top();                          //@ take
    heap.pop();                                  //@ take
  }
  return nums;                                   //@ end
}
`,
      },
    },
    {
      id: 'heap-inside-the-list',
      name: 'Let the list itself be the heap',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Building the heap takes fewer than 2n comparisons in all. After that each of the n crates sinks at most log n levels, whatever the order was.',
      idea: [
        'A heap needs no arrows, it can lie in a plain list: below place `i` stand the places `2i + 1` and `2i + 2`. This time the **largest** value is to be on top. Turn the list into such a heap first: from the last crate that has something below it back to the front, let each one sink until nothing below is heavier.',
        'Now the heaviest crate is at place 0 and belongs to the last place. Swap the two. The heap ends one place earlier from now on, and the crate that came to the top sinks to where it belongs. Repeat this until the heap is empty: it shrinks from the back, and the sorted part grows into the free places.',
      ],
      right: 'Whatever stands on top is the heaviest of the heap, and everything behind the heap was on top before, so it is at least as heavy. Put to the last place of the heap, it is therefore right for good. After the swap only the top can be wrong, both branches below it are heaps as before, so letting this one crate sink is enough.',
      use: 'When memory is short and no input may be slow. Many libraries start with quicksort and change to this method when the splitting goes badly.',
      views: { heap: { type: 'heap', label: 'the heap, read as a tree' }, nums: { type: 'row', label: 'the same places as a list' } },
      *steps({ nums }) {
        const n = nums.length
        let size = n
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars: { size, ...vars }, heap: { cells: nums.slice(0, Math.max(size, 0)), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((i) => i < size)])) }, nums: { cells: nums, tone: { kept: range(size, n), ...tone }, span: { heap: [0, size - 1] } } })
        // One crate sinks. Says for each level who goes up and why.
        function* sink(i, head) {
          for (;;) {
            const x = nums[i], kids = kidsOf(i, size), child = kids.length > 1 && nums[kids[1]] > nums[kids[0]] ? kids[1] : kids[0], below = kids.map((k) => nums[k]).join(' and ')
            if (!kids.length) { yield draw('stay', `${head}${x} at place ${i} has nothing of the heap below it. It stays there.`, { i }, { now: [i] }); return }
            if (nums[child] <= x) { yield draw('stay', `${head}Below ${x} ${kids.length > 1 ? `stand ${below}. Neither is` : `stands ${below}. It is not`} heavier, so ${x} stays at place i = ${i}.`, { i }, { now: [i], pair: kids }); return }
            yield draw(child === kids[1] ? ['larger', 'right'] : 'larger', `${head}Below ${x} (i = ${i}) ${kids.length > 1 ? `stand ${below}. The heavier of them is ${nums[child]} (child = ${child}). It outweighs ${x} and` : `stands only ${below} (child = ${child}). It outweighs ${x} and`} has to go up.`, { i, child }, { now: [i], pair: kids, bad: [child] })
            swap(nums, i, child)
            yield draw('sink', `${nums[i]} and ${x} change places.${kids.length > 1 ? ` ${nums[i]} is not lighter than ${nums[kids.find((k) => k !== child)]} either, so that spot is right.` : ''} ${x} is at place ${child} now.`, { i: child }, { good: [i], now: [child] })
            if (!kidsOf(child, size).length) return
            i = child; head = ''
          }
        }
        if (n < 2) { yield draw('end', 'With fewer than two crates there is nothing to sort.'); return nums }
        yield draw('build', `Looked for is the heaviest crate, again and again. A heap has it on top, so this list becomes one. \`size\` is the length of the heap: ${n}.`)
        const first = (n >> 1) - 1
        yield draw('build', `Below place i stand the places 2i + 1 and 2i + 2. From place ${first + 1} on there is nothing below. So begin at place ${first} and go to the front.`, { i: first }, { now: [first], gone: range(first + 1, n) })
        for (let i = first; i >= 0; i--) yield* sink(i, '')
        yield draw('build', `The heap is ready. No crate is lighter than those below it, so the heaviest, ${nums[0]}, is on top.`, {}, { good: [0] })
        while (size > 1) {
          const x = nums[0], last = size - 1, y = nums[last]
          swap(nums, 0, last)
          yield draw('take', `${x} is the heaviest of these ${size}. It changes places with ${y}, the last of the heap, and is right there for good.`, {}, { now: [0], good: [last] })
          size--
          if (size > 1) yield* sink(0, size === last && size === n - 1 ? `The heap has ${size} places now, and only its top can be wrong. ` : '')
        }
        size = 0
        yield { ...draw('end', `The last one, ${nums[0]}, is the lightest and stands in front. Heap and sorted part shared the same ${n} places all the time.`, {}, { good: range(0, n) }), vars: {} }
        return nums
      },
      code: {
        python: `
def heap_sort(nums):
    n = len(nums)
    for i in range(n // 2 - 1, -1, -1):              #@ build
        sink(nums, i, n)                             #@ build
    for last in range(n - 1, 0, -1):
        nums[0], nums[last] = nums[last], nums[0]    #@ take
        sink(nums, 0, last)
    return nums                                      #@ end

def sink(nums, i, size):
    while True:
        child = 2 * i + 1
        if child + 1 < size and nums[child + 1] > nums[child]:   #@ larger
            child += 1                               #@ right
        if child >= size or nums[child] <= nums[i]:  #@ stay
            return                                   #@ stay
        nums[i], nums[child] = nums[child], nums[i]  #@ sink
        i = child                                    #@ sink
`,
        js: `
function heapSort(nums) {
  const n = nums.length;
  for (let i = (n >> 1) - 1; i >= 0; i--) {              //@ build
    sink(nums, i, n);                                    //@ build
  }
  for (let last = n - 1; last > 0; last--) {
    [nums[0], nums[last]] = [nums[last], nums[0]];       //@ take
    sink(nums, 0, last);
  }
  return nums;                                           //@ end
}

function sink(nums, i, size) {
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < size && nums[child + 1] > nums[child]) {   //@ larger
      child++;                                           //@ right
    }
    if (child >= size || nums[child] <= nums[i]) return; //@ stay
    [nums[i], nums[child]] = [nums[child], nums[i]];     //@ sink
    i = child;                                           //@ sink
  }
}
`,
        java: `
class Solution {
  static int[] heapSort(int[] nums) {
    int n = nums.length;
    for (int i = n / 2 - 1; i >= 0; i--) {               //@ build
      sink(nums, i, n);                                  //@ build
    }
    for (int last = n - 1; last > 0; last--) {
      swap(nums, 0, last);                               //@ take
      sink(nums, 0, last);
    }
    return nums;                                         //@ end
  }

  static void sink(int[] nums, int i, int size) {
    while (true) {
      int child = 2 * i + 1;
      if (child + 1 < size && nums[child + 1] > nums[child]) {   //@ larger
        child++;                                         //@ right
      }
      if (child >= size || nums[child] <= nums[i]) return;   //@ stay
      swap(nums, i, child);                              //@ sink
      i = child;                                         //@ sink
    }
  }

  static void swap(int[] nums, int a, int b) {
    int x = nums[a];
    nums[a] = nums[b];
    nums[b] = x;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

void sink(vector<int>& nums, int i, int size) {
  while (true) {
    int child = 2 * i + 1;
    if (child + 1 < size && nums[child + 1] > nums[child]) {   //@ larger
      child++;                                           //@ right
    }
    if (child >= size || nums[child] <= nums[i]) return; //@ stay
    swap(nums[i], nums[child]);                          //@ sink
    i = child;                                           //@ sink
  }
}

vector<int> heapSort(vector<int> nums) {
  int n = nums.size();
  for (int i = n / 2 - 1; i >= 0; i--) {                 //@ build
    sink(nums, i, n);                                    //@ build
  }
  for (int last = n - 1; last > 0; last--) {
    swap(nums[0], nums[last]);                           //@ take
    sink(nums, 0, last);
  }
  return nums;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes a heap for a sorted list',
      js: `
function heapSort(nums) {
  for (let i = (nums.length >> 1) - 1; i >= 0; i--) {
    for (let at = i; ;) {
      let child = 2 * at + 1;
      if (child + 1 < nums.length && nums[child + 1] < nums[child]) child++;
      if (child >= nums.length || nums[child] >= nums[at]) break;
      [nums[at], nums[child]] = [nums[child], nums[at]];
      at = child;
    }
  }
  return nums;
}
`,
    },
    {
      name: 'Lets the placed crates take part in the heap again',
      js: `
function heapSort(nums) {
  const n = nums.length;
  const sink = (i) => {
    for (;;) {
      let child = 2 * i + 1;
      if (child + 1 < n && nums[child + 1] > nums[child]) child++;
      if (child >= n || nums[child] <= nums[i]) return;
      [nums[i], nums[child]] = [nums[child], nums[i]];
      i = child;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) sink(i);
  for (let last = n - 1; last > 0; last--) {
    [nums[0], nums[last]] = [nums[last], nums[0]];
    sink(0);
  }
  return nums;
}
`,
    },
    {
      name: 'Swaps with the first heavier one, not with the heaviest',
      js: `
function heapSort(nums) {
  const n = nums.length;
  const sink = (i, size) => {
    for (;;) {
      const child = [2 * i + 1, 2 * i + 2].find((k) => k < size && nums[k] > nums[i]);
      if (child === undefined) return;
      [nums[i], nums[child]] = [nums[child], nums[i]];
      i = child;
    }
  };
  for (let i = (n >> 1) - 1; i >= 0; i--) sink(i, n);
  for (let last = n - 1; last > 0; last--) {
    [nums[0], nums[last]] = [nums[last], nums[0]];
    sink(0, last);
  }
  return nums;
}
`,
    },
    {
      name: 'Builds the heap from the front to the back',
      js: `
function heapSort(nums) {
  const n = nums.length;
  const sink = (i, size) => {
    for (;;) {
      let child = 2 * i + 1;
      if (child + 1 < size && nums[child + 1] > nums[child]) child++;
      if (child >= size || nums[child] <= nums[i]) return;
      [nums[i], nums[child]] = [nums[child], nums[i]];
      i = child;
    }
  };
  for (let i = 0; i < n >> 1; i++) sink(i, n);
  for (let last = n - 1; last > 0; last--) {
    [nums[0], nums[last]] = [nums[last], nums[0]];
    sink(0, last);
  }
  return nums;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when the heap is built', text: 'A heap is not a sorted list. It only promises that nothing below a value is on the wrong side of it, and says nothing about neighbours. The second half, taking the top off again and again, does the sorting.', wrong: 'Takes a heap for a sorted list', shows: { nums: [1, 3, 2] } },
    { title: 'Forgetting that the heap gets shorter', text: 'If the sinking still looks at the whole list, it finds the heavy crates that were just placed at the back and brings them to the top again. Pass the current length on to `sink`.', wrong: 'Lets the placed crates take part in the heap again', shows: { nums: [1, 2] } },
    { title: 'Swapping with any heavier child', text: 'If the lighter of two heavier children goes up, it stands above its heavier sister, and the rule is broken right there. Always take the heavier of the two.', wrong: 'Swaps with the first heavier one, not with the heaviest', shows: { nums: [1, 2, 3] } },
    { title: 'Building from the front', text: 'Sinking only works when both branches below are heaps already. From the front they are not: the top sinks first and only once, so a heavy crate two or more levels down never reaches it.', wrong: 'Builds the heap from the front to the back', shows: { nums: [1, 2, 3, 9] } },
  ],
  questions: [
    { q: 'Why is the largest value on top and not the smallest?', a: 'Because the place that becomes free is the last one of the heap. The largest value belongs there. With the smallest on top you would need the free place in front, but there stands the heap itself. Such a heap sorts in falling order.' },
    { q: 'Is there an order that makes it slow?', a: 'No. A crate can never sink further than the tree is deep, and that depends only on how many there are. With 100,000 crates it is 16 levels. Quicksort is often faster, but it has bad cases.' },
    { q: 'Do equal values keep their order?', a: 'No. The swap with the last place carries a value over many others, also over equal ones. Sorting by halving and merging keeps the order, at the price of a second list.' },
    { q: 'Why is it often slower than quicksort although both say n log n?', a: 'While sinking it jumps from place i to place 2i + 1, far through the memory. Quicksort walks from neighbour to neighbour, and that is what the processor is best at.' },
    { q: 'What if only the five largest values are needed?', a: 'Build the heap and take the top off five times. Building takes about n steps and each value taken off log n more, so nothing else has to be sorted.' },
  ],
  related: ['turn-a-list-into-a-heap', 'quicksort', 'merge-sort', 'is-this-list-a-heap'],
}
