const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const middleOf = (sorted) => { const n = sorted.length; return n % 2 ? sorted[n >> 1] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2 }
// `before(a, b)` says who stands nearer to the top
function rise(heap, i, before) {
  while (i > 0 && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
  return i
}
function takeTop(heap, before) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 71,
  title: 'Middle value of a growing list',
  known: ['running median', 'two heaps'],
  also: ['find median from data stream', 'median of a stream'],
  level: 'hard',
  sections: ['design'],
  tags: ['two heaps', 'heap', 'sorting'],
  topics: ['heaps', 'sorting'],
  about: 'Numbers arrive one after another. After each one, name the value that would stand in the middle if they were sorted.',

  task: [
    'Numbers arrive one after another in the list `nums`, for example the seconds people wait at a counter. After each number the middle value of all numbers so far is wanted.',
    'The middle value is the one in the middle after sorting. With an even count there are two in the middle, then take their mean, which may end in .5. Return the list of all middle values, one for each number that arrived.',
  ],
  call: {
    name: 'middleValues',
    takes: { nums: { type: 'int[]', label: 'Numbers, as they arrive', min: -1000000000, max: 1000000000, least: 1, upTo: 50000, most: 10 } },
    gives: 'double[]',
  },
  examples: [
    { in: { nums: [7, 2, 9, 4, 15, 4] }, out: [7, 4.5, 7, 5.5, 7, 5.5], why: 'After three numbers the order is 2, 7, 9, so 7 is in the middle. After four it is 2, 4, 7, 9, and halfway between 4 and 7 lies 5.5.' },
    { in: { nums: [10, 20, 30, 1000] }, out: [10, 15, 20, 25], why: 'One very large number moves the middle only from 20 to 25. The average would jump to 265.' },
    { in: { nums: [-5, -5, -6] }, out: [-5, -5, -5], why: 'Equal numbers count one by one. Sorted they are -6, -5, -5.' },
  ],
  limits: [
    { is: '1 to 50,000 numbers', so: 'Moving numbers in a sorted list to make room comes to about 600 million moves for mixed input.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'The sum of two of them is at most 2 billion, which just fits into 32 bits. With larger numbers it would not.' },
  ],
  hints: [
    'To name the middle you do not need the whole order. Which one or two numbers decide it?',
    'Cut the sorted list in the middle. From the lower half you only ever need the largest number, and from the upper half only the smallest.',
    'Keep each half in a heap that has exactly this number on top. A new number goes into the half where it belongs. What do you do if one half gets too large?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'numbers' }, sorted: { type: 'row', label: 'those so far, sorted', index: false }, middles: { type: 'row', label: 'middle values', index: false } },
    *steps({ nums }) {
      const middles = nums.map((_, i) => middleOf(nums.slice(0, i + 1).sort((a, b) => a - b)))
      const draw = (say, n, tone) => ({ say, nums: { cells: nums, tone: { gone: range(n, nums.length), now: n ? [n - 1] : [] } }, sorted: { cells: nums.slice(0, n).sort((a, b) => a - b), tone }, middles: { cells: middles.slice(0, n), tone: { good: n ? [n - 1] : [] } } })
      yield draw('Six numbers arrive one after another. After the first one, 7 is the only number and also the middle.', 1, { good: [0] })
      yield draw('With 2 there are two in the middle: 2 and 7. Their mean is 4.5.', 2, { good: [0, 1] })
      yield draw('9 arrives. Sorted that is 2, 7, 9, so 7 is in the middle. Three numbers, one middle value.', 3, { good: [1] })
      yield draw('2 stands in the middle of the numbers as they arrived. That does not count, only the sorted order does.', 3, { bad: [0], good: [1] })
      yield draw('After 4 the middle lies between 4 and 7: 5.5.', 4, { good: [1, 2] })
      yield draw('15 is far away from the rest, but it only counts as one more number on the upper side. The middle is 7.', 5, { good: [2], pair: [4] })
      yield draw('A second 4 arrives, and the middle is 5.5 again. Six numbers give six middle values.', 6, { good: [2, 3] })
    },
  },
  cases: [
    { name: 'One number', in: { nums: [42] } },
    { name: 'Rising numbers', in: { nums: [1, 2, 3, 4, 5, 6] } },
    { name: 'Falling numbers', in: { nums: [9, 7, 5, 3, 1] } },
    { name: 'All the same', in: { nums: [3, 3, 3, 3] } },
    { name: 'From both ends towards the middle', in: { nums: [1, 10, 2, 9, 3, 8, 4, 7] } },
    { name: 'A mean below zero', in: { nums: [-3, 0, -7, -2] } },
    { name: 'Smallest and largest numbers', in: { nums: [1000000000, 1000000000, -1000000000, -1000000000] } },
  ],
  large: [1000, 50000],
  random: (r, n = r.int(1, 10)) => ({ nums: r.ints(n, r.chance(0.7) ? 0 : -9, n > 10 ? 10 * n : 20) }),
  worst: (n) => ({ nums: range(0, n).map((i) => (i % 2 ? i : -i)) }),

  approaches: [
    {
      id: 'insert-into-place',
      name: 'Put each number into a sorted list',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The place is found with a few comparisons, but on average half of the list has to move up for the new number.',
      idea: [
        'Keep all numbers so far in a sorted list. For a new number, halve the list again and again until its place is found, and insert it there.',
        'In a sorted list the middle can be read off: with n numbers it is the one at place `n / 2`, rounded down, or the mean of this one and the one before it.',
      ],
      right: 'The list stays sorted, because every number is inserted between those that are not larger and those that are not smaller. So the places in the middle always hold the middle numbers.',
      use: 'For some ten thousand numbers this is quick, because moving a block of memory is cheap. And the sorted list also answers other questions, such as the largest tenth.',
      views: { sorted: { type: 'row', label: 'all numbers so far, sorted' }, middles: { type: 'row', label: 'middle values', index: false } },
      *steps({ nums }) {
        const sorted = [], middles = []
        for (const x of nums) {
          let low = 0, high = sorted.length
          while (low < high) { const mid = (low + high) >> 1; if (sorted[mid] < x) low = mid + 1; else high = mid }
          sorted.splice(low, 0, x)
          const n = sorted.length, moved = n - 1 - low
          yield { at: 'insert', say: `${x} arrives. Its place is ${low}${moved ? `, and ${moved} ${moved === 1 ? 'number moves' : 'numbers move'} up to make room` : ', at the end, so nothing has to move'}.`, vars: { x, place: low }, sorted: { cells: sorted, at: { place: low }, tone: { now: [low], pair: range(low + 1, n) } }, middles: { cells: middles } }
          middles.push(middleOf(sorted))
          yield n % 2
            ? { at: 'odd', say: `${n} ${n === 1 ? 'number' : 'numbers'}: the one in the middle is at place ${n >> 1}, it is ${sorted[n >> 1]}.`, vars: { n }, sorted: { cells: sorted, tone: { good: [n >> 1] } }, middles: { cells: middles, tone: { good: [n - 1] } } }
            : { at: 'even', say: `${n} numbers: ${sorted[n / 2 - 1]} and ${sorted[n / 2]} are in the middle. Their mean is ${middles[n - 1]}.`, vars: { n }, sorted: { cells: sorted, tone: { good: [n / 2 - 1, n / 2] } }, middles: { cells: middles, tone: { good: [n - 1] } } }
        }
        yield { at: 'end', say: `All ${nums.length === 1 ? 'is' : `${nums.length} numbers are`} in, and there is a middle value for each step.`, vars: {}, middles: { cells: middles } }
        return middles
      },
      code: {
        python: `
def middle_values(nums):
    ordered, middles = [], []
    for x in nums:
        low, high = 0, len(ordered)                   #@ insert
        while low < high:                             #@ insert
            mid = (low + high) // 2                   #@ insert
            if ordered[mid] < x:                      #@ insert
                low = mid + 1                         #@ insert
            else:
                high = mid                            #@ insert
        ordered.insert(low, x)                        #@ insert
        n = len(ordered)
        if n % 2 == 1:                                #@ odd
            middles.append(ordered[n // 2])           #@ odd
        else:
            middles.append((ordered[n // 2 - 1] + ordered[n // 2]) / 2)   #@ even
    return middles                                    #@ end
`,
        js: `
function middleValues(nums) {
  const sorted = [], middles = [];
  for (const x of nums) {
    let low = 0, high = sorted.length;                //@ insert
    while (low < high) {                              //@ insert
      const mid = (low + high) >> 1;                  //@ insert
      if (sorted[mid] < x) low = mid + 1;             //@ insert
      else high = mid;                                //@ insert
    }
    sorted.splice(low, 0, x);                         //@ insert
    const n = sorted.length;
    if (n % 2 === 1) {                                //@ odd
      middles.push(sorted[(n - 1) / 2]);              //@ odd
    } else {
      middles.push((sorted[n / 2 - 1] + sorted[n / 2]) / 2);   //@ even
    }
  }
  return middles;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] middleValues(int[] nums) {
    List<Integer> sorted = new ArrayList<>();
    double[] middles = new double[nums.length];
    for (int x : nums) {
      int low = 0, high = sorted.size();              //@ insert
      while (low < high) {                            //@ insert
        int mid = (low + high) / 2;                   //@ insert
        if (sorted.get(mid) < x) low = mid + 1;       //@ insert
        else high = mid;                              //@ insert
      }
      sorted.add(low, x);                             //@ insert
      int n = sorted.size();
      if (n % 2 == 1) {                               //@ odd
        middles[n - 1] = sorted.get(n / 2);           //@ odd
      } else {
        middles[n - 1] = (sorted.get(n / 2 - 1) + sorted.get(n / 2)) / 2.0;   //@ even
      }
    }
    return middles;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<double> middleValues(const vector<int>& nums) {
  vector<int> sorted;
  vector<double> middles;
  for (int x : nums) {
    int low = 0, high = sorted.size();                //@ insert
    while (low < high) {                              //@ insert
      int mid = (low + high) / 2;                     //@ insert
      if (sorted[mid] < x) low = mid + 1;             //@ insert
      else high = mid;                                //@ insert
    }
    sorted.insert(sorted.begin() + low, x);           //@ insert
    int n = sorted.size();
    if (n % 2 == 1) {                                 //@ odd
      middles.push_back(sorted[n / 2]);               //@ odd
    } else {
      middles.push_back((sorted[n / 2 - 1] + sorted[n / 2]) / 2.0);   //@ even
    }
  }
  return middles;                                     //@ end
}
`,
      },
    },
    {
      id: 'two-heaps',
      name: 'Two heaps, one for each half',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each number goes into a heap once, and at most one number changes sides per step. Every such move costs about log n.',
      idea: [
        'Split the numbers into a lower and an upper half. The lower half lies in a heap with its **largest** number on top, the upper half in a heap with its smallest on top. So the two tops are the numbers next to the middle.',
        'A new number goes into the lower half if it is not larger than its top, otherwise into the upper one. The lower half may have one number more, never two, and the upper half never more than the lower one. If a half is too large, its top moves over.',
        'With an odd count the middle is the top of the lower half, with an even count it is the mean of both tops.',
      ],
      right: 'No number in the lower half is larger than one in the upper half. A new number is placed by comparing it with the border, and only numbers at the border change sides, so this stays true. Since the halves also differ by one at most, the border is exactly the middle of the sorted order.',
      use: 'The standard for a running middle value, also when nobody knows how many numbers will come. It keeps all numbers, but orders them only as far as necessary.',
      views: { low: { type: 'heap', label: 'lower half, the largest on top' }, high: { type: 'heap', label: 'upper half, the smallest on top' }, middles: { type: 'row', label: 'middle values', index: false } },
      *steps({ nums }) {
        const low = [], high = [], middles = [], larger = (a, b) => a > b, smaller = (a, b) => a < b
        const draw = (at, say, x, lowTone = {}, highTone = {}) => ({ at, say, vars: { x, lower: low.length, upper: high.length }, low: { cells: low, tone: lowTone }, high: { cells: high, tone: highTone }, middles: { cells: middles, tone: { good: at === 'odd' || at === 'even' ? [middles.length - 1] : [] } } })
        for (const x of nums) {
          if (!low.length || x <= low[0]) {
            const top = low[0]
            low.push(x)
            const spot = rise(low, low.length - 1, larger)
            yield draw('lower', top === undefined ? `${x} is the first number. It goes into the lower half.` : `${x} is not larger than ${top}, the top of the lower half. So it belongs into the lower half.`, x, { now: [spot] })
          } else {
            const top = low[0]
            high.push(x)
            const spot = rise(high, high.length - 1, smaller)
            yield draw('upper', `${x} is larger than ${top}, the top of the lower half. So it belongs into the upper half.`, x, {}, { now: [spot] })
          }
          if (low.length > high.length + 1) {
            const moved = takeTop(low, larger)
            high.push(moved)
            rise(high, high.length - 1, smaller)
            yield draw('down', `The lower half has two more than the upper one. Its largest, ${moved}, moves over. Now it is ${low.length} and ${high.length}.`, x, {}, { pair: [0] })
          } else if (high.length > low.length) {
            const moved = takeTop(high, smaller)
            low.push(moved)
            rise(low, low.length - 1, larger)
            yield draw('up', `The upper half is the larger one now. Its smallest, ${moved}, moves over. Now it is ${low.length} and ${high.length}.`, x, { pair: [0] })
          }
          if (low.length > high.length) {
            middles.push(low[0])
            yield draw('odd', `${low.length + high.length === 1 ? 'Only one number' : `${low.length + high.length} numbers`}: the lower half has one more, so its top is the middle: ${low[0]}.`, x, { good: [0] })
          } else {
            middles.push((low[0] + high[0]) / 2)
            yield draw('even', `Both halves have ${low.length}. The middle lies between the tops ${low[0]} and ${high[0]}: ${middles.at(-1)}.`, x, { good: [0] }, { good: [0] })
          }
        }
        yield { at: 'end', say: `${nums.length === 1 ? 'That was the only number' : `All ${nums.length} numbers are in`}. No list was ever sorted.`, vars: {}, middles: { cells: middles } }
        return middles
      },
      code: {
        python: `
import heapq

def middle_values(nums):
    low, high = [], []    # low holds negative numbers, so its largest is on top
    middles = []
    for x in nums:
        if not low or x <= -low[0]:                               #@ lower
            heapq.heappush(low, -x)                               #@ lower
        else:                                                     #@ upper
            heapq.heappush(high, x)                               #@ upper
        if len(low) > len(high) + 1:                              #@ down
            heapq.heappush(high, -heapq.heappop(low))             #@ down
        elif len(high) > len(low):                                #@ up
            heapq.heappush(low, -heapq.heappop(high))             #@ up
        if len(low) > len(high):                                  #@ odd
            middles.append(-low[0])                               #@ odd
        else:                                                     #@ even
            middles.append((high[0] - low[0]) / 2)                #@ even
    return middles                                                #@ end
`,
        js: `
function middleValues(nums) {
  const low = [], high = [];   // low holds negative numbers, so its largest is on top
  const middles = [];
  for (const x of nums) {
    if (low.length === 0 || x <= -low[0]) {                       //@ lower
      add(low, -x);                                               //@ lower
    } else {                                                      //@ upper
      add(high, x);                                               //@ upper
    }
    if (low.length > high.length + 1) {                           //@ down
      add(high, -takeSmallest(low));                              //@ down
    } else if (high.length > low.length) {                        //@ up
      add(low, -takeSmallest(high));                              //@ up
    }
    if (low.length > high.length) {                               //@ odd
      middles.push(-low[0]);                                      //@ odd
    } else {                                                      //@ even
      middles.push((high[0] - low[0]) / 2);                       //@ even
    }
  }
  return middles;                                                 //@ end
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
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
  static double[] middleValues(int[] nums) {
    PriorityQueue<Integer> low = new PriorityQueue<>(Collections.reverseOrder());
    PriorityQueue<Integer> high = new PriorityQueue<>();
    double[] middles = new double[nums.length];
    for (int i = 0; i < nums.length; i++) {
      int x = nums[i];
      if (low.isEmpty() || x <= low.peek()) {                     //@ lower
        low.add(x);                                               //@ lower
      } else {                                                    //@ upper
        high.add(x);                                              //@ upper
      }
      if (low.size() > high.size() + 1) {                         //@ down
        high.add(low.poll());                                     //@ down
      } else if (high.size() > low.size()) {                      //@ up
        low.add(high.poll());                                     //@ up
      }
      if (low.size() > high.size()) {                             //@ odd
        middles[i] = low.peek();                                  //@ odd
      } else {                                                    //@ even
        middles[i] = (low.peek() + high.peek()) / 2.0;            //@ even
      }
    }
    return middles;                                               //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<double> middleValues(const vector<int>& nums) {
  priority_queue<int> low;
  priority_queue<int, vector<int>, greater<int>> high;
  vector<double> middles;
  for (int x : nums) {
    if (low.empty() || x <= low.top()) {                          //@ lower
      low.push(x);                                                //@ lower
    } else {                                                      //@ upper
      high.push(x);                                               //@ upper
    }
    if (low.size() > high.size() + 1) {                           //@ down
      high.push(low.top());                                       //@ down
      low.pop();                                                  //@ down
    } else if (high.size() > low.size()) {                        //@ up
      low.push(high.top());                                       //@ up
      high.pop();                                                 //@ up
    }
    if (low.size() > high.size()) {                               //@ odd
      middles.push_back(low.top());                               //@ odd
    } else {                                                      //@ even
      middles.push_back((low.top() + high.top()) / 2.0);          //@ even
    }
  }
  return middles;                                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the middle of the numbers as they arrived',
      js: `
function middleValues(nums) {
  return nums.map((_, i) => { const n = i + 1; return n % 2 ? nums[i / 2] : (nums[n / 2 - 1] + nums[n / 2]) / 2; });
}
`,
    },
    {
      name: 'Takes only the upper of the two in the middle',
      js: `
function middleValues(nums) {
  return nums.map((_, i) => nums.slice(0, i + 1).sort((a, b) => a - b)[(i + 1) >> 1]);
}
`,
    },
    {
      name: 'Rounds the mean down to a whole number',
      js: `
function middleValues(nums) {
  return nums.map((_, i) => {
    const sorted = nums.slice(0, i + 1).sort((a, b) => a - b), n = i + 1;
    return n % 2 ? sorted[i / 2] : Math.floor((sorted[n / 2 - 1] + sorted[n / 2]) / 2);
  });
}
`,
    },
    {
      name: 'Fills the two halves in turn without comparing',
      js: `
function middleValues(nums) {
  const low = [], high = [];
  return nums.map((x, i) => {
    if (i % 2) high.push(x); else low.push(x);
    const top = Math.max(...low);
    return i % 2 ? (top + Math.min(...high)) / 2 : top;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to sort', text: 'The number that arrived in the middle has nothing to do with the middle value. With 7, 2, 9 the 2 came second, but 7 is the value with one smaller and one larger number.', wrong: 'Takes the middle of the numbers as they arrived', shows: { nums: [7, 2, 9] } },
    { title: 'Filling the halves in turn', text: 'If you put numbers into the two heaps alternately, a large one can land in the lower half. Compare with the border first, and use the sizes only to decide whether something has to move.', wrong: 'Fills the two halves in turn without comparing', shows: { nums: [7, 2, 9] } },
    { title: 'Losing the half', text: 'In Java and C++ the sum of two whole numbers divided by 2 is a whole number again: 9 / 2 gives 4. Divide by 2.0.', wrong: 'Rounds the mean down to a whole number', shows: { nums: [2, 7] } },
    { title: 'Moving a number without checking the sizes', text: 'After each new number at most one number may change sides, and only if a half is too large. If something moves every time, the halves drift apart, and the tops are no longer in the middle.' },
    { title: 'Turning the sign only once', text: 'If the heap of your language only knows the smallest, numbers go into the lower half with a turned sign. Then the sign has to be turned back at every place where you read them, also when a number moves over.' },
  ],
  questions: [
    { q: 'Why two heaps and not one?', a: 'A heap knows only one end of its numbers. The middle has neighbours on both sides, so you need the upper end of the small numbers and the lower end of the large ones.' },
    { q: 'What is the difference between the middle value and the average?', a: 'The average adds everything up, so a single huge number moves it a lot. The middle value only asks how many numbers are smaller and how many are larger. That is why waiting times and incomes are often given this way.' },
    { q: 'Can numbers be taken out again?', a: 'Not directly, because a heap cannot find a number in its inside. People write down what has to go and remove it only when it comes to the top. That gives the middle value of a sliding window.' },
    { q: 'What if only the last middle value is wanted?', a: 'Then you do not need any of this. Sort once at the end, or look for the number in the middle with a split like in quicksort, which takes about n steps.' },
    { q: 'How do I get other shares, such as the largest tenth?', a: 'With the same two heaps in other sizes: keep nine tenths of the numbers in the lower one and one tenth in the upper one. The border is the value you look for.' },
  ],
}
