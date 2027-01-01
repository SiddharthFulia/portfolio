const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nth = (n) => (n === 1 ? 'largest' : `${n}${['th', 'st', 'nd', 'rd'][n] ?? 'th'} largest`)
const times = (n) => ['', 'once', 'twice'][n] ?? `${n} times`
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
function sink(heap, i) {
  for (;;) {
    let least = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] < heap[least]) least = kid
    if (least === i) return
    ;[heap[i], heap[least]] = [heap[least], heap[i]]
    i = least
  }
}

export default {
  rank: 36,
  title: 'The k-th largest number',
  known: ['quickselect', 'order statistic'],
  also: ['kth largest element in an array', 'selection algorithm'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['heap', 'sorting', 'divide and conquer'],
  topics: ['sorting', 'heaps', 'divide-conquer'],
  about: 'Find the number that would stand at the k-th place if a list were sorted from the top.',

  task: [
    'You get a list `nums` and a number `k`. Imagine the list sorted from the largest number to the smallest, and return the number that would stand at the k-th place. With `k` = 1 that is the largest one.',
    'Equal numbers each take a place of their own: in 8, 8, 5 the second largest number is 8 and the third largest is 5. `k` is never larger than the list is long.',
  ],
  call: {
    name: 'kthLargest',
    takes: {
      nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Place k', min: 1, max: 100000 },
    },
    gives: 'int',
    valid: ({ nums, k }) => (k > nums.length ? `k: there are only ${nums.length} numbers.` : undefined),
  },
  examples: [
    { in: { nums: [14, 3, 27, 9, 27, 18, 6], k: 3 }, out: 18, why: 'From the top the numbers are 27, 27, 18, 14, 9, 6, 3. The third one is 18.' },
    { in: { nums: [5, 40, 8, 100], k: 2 }, out: 40, why: 'Only 100 is larger than 40.' },
    { in: { nums: [-4, -9, -4], k: 3 }, out: -9, why: 'With as many places as numbers, the last place belongs to the smallest number.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'Sorting takes about 1.7 million steps, that is fine. Looking for the largest again and again, k times, could take 5 billion.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'The start value of a search for the largest must not be 0: all numbers may be negative.' },
    { is: 'k between 1 and the number of numbers', so: 'There is always an answer, so no special value for “none” is needed.' },
  ],
  hints: [
    'If the list were sorted, the answer could be read off. What does sorting work out that nobody asked for?',
    'Walk through the list and keep only the k largest numbers seen so far. Which one of them decides whether the next number may join?',
    'Or pick any number and count how many are larger. That tells you on which side of it the answer lies, and the other side can go.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums, k }) {
      const draw = (say, tone = {}) => ({ say, vars: { k }, nums: { cells: nums, tone } })
      yield draw('Seven numbers in no order, and k = 3. Wanted is the third largest of them.')
      yield draw('9 is not it. It is the third smallest, but places are counted from the large end.', { bad: [3] })
      yield draw('27 stands there twice. Each of them takes a place: the first and the second.', { pair: [2, 4] })
      yield draw('So 14 is not third either. It would be if the two 27 shared one place.', { bad: [0], pair: [2, 4] })
      yield draw('18 is the third largest. Asked for is the number itself, not where it stands in the list.', { good: [5], pair: [2, 4] })
    },
  },
  cases: [
    { name: 'One number', in: { nums: [7], k: 1 } },
    { name: 'All the same', in: { nums: [5, 5, 5, 5], k: 3 } },
    { name: 'The largest', in: { nums: [2, 11, 9, 4], k: 1 } },
    { name: 'The smallest', in: { nums: [12, 2, 30, 9, 4], k: 5 } },
    { name: 'Only negative numbers', in: { nums: [-3, -20, -100, -7], k: 2 } },
    { name: 'Sorted already', in: { nums: [1, 2, 2, 3, 10, 21], k: 4 } },
    { name: 'Smallest and largest values', in: { nums: [1000000, -1000000, 0, 999999], k: 4 } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    const far = Math.min(1000000, Math.max(24, 3 * n))
    return { nums: r.ints(n, r.chance(0.7) ? 0 : -far, far), k: r.int(1, n) }
  },
  worst: (n) => ({ nums: range(0, n), k: Math.ceil(n / 2) }),

  approaches: [
    {
      id: 'sort-all',
      name: 'Sort everything',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Nearly all of the time goes into sorting. Reading the answer is one step. The copy keeps `nums` as it was.',
      idea: ['Sort a copy of the list from small to large. Then the largest number stands at the very end, the second largest one place before it, and the k-th largest at place `n - k`.'],
      right: 'In the sorted list exactly k − 1 places come after place `n - k`, and no number there is smaller. So the number at that place is the k-th from the top, and equal numbers have used up their own places.',
      use: 'The right start, and good enough for most lists. Also the best choice when many different `k` will be asked for the same list.',
      views: { nums: { type: 'row', label: 'nums' }, sorted: { type: 'row', label: 'sorted: a copy in order' } },
      *steps({ nums, k }) {
        const n = nums.length, sorted = [...nums].sort((a, b) => a - b)
        yield { at: 'sort', say: `Sort a copy of all ${n} numbers from small to large. The large ones are at the right end now.`, vars: { k, n }, nums: { cells: nums }, sorted: { cells: sorted } }
        for (let i = 1; i <= k; i++) yield { at: 'pick', say: i < k ? `Count from the right end: ${sorted[n - i]} is the ${nth(i)}.` : `${sorted[n - k]} is the ${nth(k)}, at place ${n} − ${k} = ${n - k}.`, vars: { k, n, place: n - i }, nums: { cells: nums }, sorted: { cells: sorted, at: { place: n - i }, tone: { kept: range(n - i + 1, n), [i < k ? 'now' : 'good']: [n - i] } } }
        yield { at: 'pick', say: `The answer is ${sorted[n - k]}. The order of all the other numbers was worked out for nothing.`, vars: { k, n, place: n - k }, nums: { cells: nums }, sorted: { cells: sorted, at: { place: n - k }, tone: { good: [n - k], gone: range(0, n).filter((i) => i !== n - k) } } }
        return sorted[n - k]
      },
      code: {
        python: `
def kth_largest(nums, k):
    ordered = sorted(nums)             #@ sort
    return ordered[len(nums) - k]      #@ pick
`,
        js: `
function kthLargest(nums, k) {
  const sorted = [...nums].sort((a, b) => a - b);   //@ sort
  return sorted[nums.length - k];                   //@ pick
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthLargest(int[] nums, int k) {
    int[] sorted = nums.clone();                    //@ sort
    Arrays.sort(sorted);                            //@ sort
    return sorted[nums.length - k];                 //@ pick
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int kthLargest(const vector<int>& nums, int k) {
  vector<int> sorted = nums;                        //@ sort
  sort(sorted.begin(), sorted.end());               //@ sort
  return sorted[nums.size() - k];                   //@ pick
}
`,
      },
    },
    {
      id: 'heap-of-k',
      name: 'Keep the k largest in a heap',
      time: 'O(n log k)', space: 'O(k)',
      cost: 'Each number is compared once with the top of the heap. Only when it is larger does the heap need about log k steps to get in order again.',
      idea: [
        'Walk through the list with a small club of `k` numbers: the largest ones seen so far. A new number may join if it is larger than the smallest member, and that member has to leave.',
        'A heap with the smallest number on top is made for this. It shows the smallest member at once, and replacing it takes only a few swaps. At the end the smallest member is the answer.',
      ],
      right: 'A number that is not larger than the smallest member has `k` members before it that are at least as large. It cannot push the answer any higher, so leaving it out does no harm. After the walk the heap holds the k largest numbers of the whole list, and the smallest of these is the k-th largest.',
      use: 'When `k` is small, and when the numbers arrive one by one: only `k` of them have to be remembered.',
      views: { nums: { type: 'row', label: 'nums' }, heap: { type: 'heap', label: 'heap: the k largest so far, the smallest on top' } },
      *steps({ nums, k }) {
        const heap = nums.slice(0, k)
        for (let i = (k >> 1) - 1; i >= 0; i--) sink(heap, i)
        yield { at: 'fill', say: k > 1 ? `The first ${k} numbers all join: ${words(nums.slice(0, k))}. The smallest, ${heap[0]}, is on top.` : `With k = 1 the club has one member. ${nums[0]} joins.`, vars: { k }, nums: { cells: nums, tone: { kept: range(0, k) } }, heap: { cells: heap } }
        for (let i = k; i < nums.length; i++) {
          const x = nums[i], top = heap[0], draw = (at, say, heapTone) => ({ at, say, vars: { k, i, smallest: heap[0] }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i), now: [i] } }, heap: { cells: heap, tone: heapTone } })
          yield draw('compare', x > top ? `${x} is larger than ${top}, the smallest member. So ${x} belongs to the ${k === 1 ? 'top' : `${k} largest`} so far.` : `${x} is not larger than ${top}. ${k === 1 ? 'One number' : `${k} numbers`} at least as large ${k === 1 ? 'is' : 'are'} there already, so ${x} is left out.`, { [x > top ? 'bad' : 'kept']: [0] })
          if (x <= top) continue
          heap[0] = x
          sink(heap, 0)
          yield draw('swap', k === 1 ? `${top} leaves and ${x} takes its place.` : heap[0] === x ? `${top} leaves and ${x} takes its place on top. No member is smaller, so it stays there.` : `${top} leaves. ${x} takes its place and sinks below the smaller members, so ${heap[0]} is on top now.`, { good: [heap.indexOf(x)] })
        }
        yield { at: 'top', say: `All numbers have been looked at. The smallest of the ${k === 1 ? 'one' : k} largest is on top: ${heap[0]}.`, vars: { k, smallest: heap[0] }, nums: { cells: nums }, heap: { cells: heap, tone: { good: [0] } } }
        return heap[0]
      },
      code: {
        python: `
import heapq

def kth_largest(nums, k):
    heap = nums[:k]                       #@ fill
    heapq.heapify(heap)                   #@ fill
    for x in nums[k:]:
        if x > heap[0]:                   #@ compare
            heapq.heapreplace(heap, x)    #@ swap
    return heap[0]                        #@ top
`,
        js: `
function kthLargest(nums, k) {
  const heap = nums.slice(0, k);                            //@ fill
  for (let i = (k >> 1) - 1; i >= 0; i--) sink(heap, i);    //@ fill
  for (let i = k; i < nums.length; i++) {
    if (nums[i] > heap[0]) {                                //@ compare
      heap[0] = nums[i];                                    //@ swap
      sink(heap, 0);                                        //@ swap
    }
  }
  return heap[0];                                           //@ top
}

function sink(heap, i) {
  while (true) {
    const left = 2 * i + 1, right = left + 1;
    let least = i;
    if (left < heap.length && heap[left] < heap[least]) least = left;
    if (right < heap.length && heap[right] < heap[least]) least = right;
    if (least === i) return;
    [heap[i], heap[least]] = [heap[least], heap[i]];
    i = least;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int kthLargest(int[] nums, int k) {
    PriorityQueue<Integer> heap = new PriorityQueue<>();    //@ fill
    for (int i = 0; i < k; i++) heap.add(nums[i]);          //@ fill
    for (int i = k; i < nums.length; i++) {
      if (nums[i] > heap.peek()) {                          //@ compare
        heap.poll();                                        //@ swap
        heap.add(nums[i]);                                  //@ swap
      }
    }
    return heap.peek();                                     //@ top
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int kthLargest(const vector<int>& nums, int k) {
  priority_queue<int, vector<int>, greater<int>> heap(
      nums.begin(), nums.begin() + k);                      //@ fill
  for (int i = k; i < (int)nums.size(); i++) {
    if (nums[i] > heap.top()) {                             //@ compare
      heap.pop();                                           //@ swap
      heap.push(nums[i]);                                   //@ swap
    }
  }
  return heap.top();                                        //@ top
}
`,
      },
    },
    {
      id: 'split-and-follow',
      name: 'Split around a number, follow one side',
      time: 'O(n)', space: 'O(n)',
      cost: 'On average a round throws away a good part of the numbers, so all rounds together look at a few times n. But a list that rises and then falls has its largest number in the middle. Then each round drops only one number, and that can take n² steps.',
      idea: [
        'Pick any number of the list, the pivot, and split the rest: larger ones here, smaller ones there. Now you know its place from the top without having sorted anything. The code takes the number in the middle of the list.',
        'If at least `k` numbers are larger, the answer is one of them. If the larger and the equal ones together are fewer than `k`, the answer is among the smaller ones, and all the others are counted off from `k`. Otherwise it is the pivot itself.',
      ],
      right: 'From the top, all larger numbers come first, then those equal to the pivot, then the smaller ones. So the sizes of the three groups say in which one the k-th place lies. Going on with the smaller group, the numbers above it have used up their places, and `k` shrinks by exactly that many. The pivot itself always drops out, so every round has fewer numbers.',
      use: 'For one `k` in a long list that fits into memory, when `k` is somewhere in the middle. On average its time hardly depends on `k`. For a small `k` the heap is faster.',
      views: { rest: { type: 'row', label: 'nums: the numbers still in play' } },
      *steps({ nums, k }) {
        for (;;) {
          const place = nums.length >> 1, pivot = nums[place]
          yield { at: 'pick', say: nums.length > 1 ? `${nums.length} numbers in play, wanted is the ${nth(k)} of them. Pick the one in the middle: ${pivot}.` : `Only ${pivot} is left in play, so there is nothing else to pick.`, vars: { k, pivot }, rest: { cells: nums, tone: { now: [place] } } }
          const larger = nums.filter((x) => x > pivot), smaller = nums.filter((x) => x < pivot), equal = nums.length - larger.length - smaller.length
          const a = larger.length, b = a + equal, n = nums.length, vars = { k, pivot, larger: a, equal, smaller: n - b }
          const cells = [...larger, ...Array(equal).fill(pivot), ...smaller], span = { larger: [0, a - 1], equal: [a, b - 1], smaller: [b, n - 1] }
          if (n > 1) yield { at: 'split', say: `Compare all with ${pivot}: ${a || 'none'} ${a === 1 ? 'is' : 'are'} larger, ${n - b || 'none'} ${n - b === 1 ? 'is' : 'are'} smaller. ${pivot} itself is there ${times(equal)}.`, vars, rest: { cells, span, tone: { now: range(a, b) } } }
          if (k <= a) {
            yield { at: 'up', say: `The ${nth(k)} is among the ${a} larger ${a === 1 ? 'one' : 'ones'}. Everything else can go.`, vars, rest: { cells, span, tone: { gone: range(a, n) } } }
            nums = larger
          } else if (k <= b) {
            yield { at: 'found', say: `${a ? `${a} larger ${a === 1 ? 'one' : 'ones'} before it` : 'Nothing is larger'}, so ${pivot} fills place ${equal > 1 ? `${a + 1} to ${b}` : b}. The ${nth(k)} is ${pivot}.`, vars, rest: { cells, span, tone: { good: range(a, b) } } }
            return pivot
          } else {
            yield { at: 'down', say: `${b === 1 ? 'One number is' : `${b} numbers are`} ${pivot} or larger, that is not enough for place ${k}. In the smaller part we look for place ${k} − ${b} = ${k - b}.`, vars: { ...vars, k: k - b }, rest: { cells, span, tone: { gone: range(0, b) } } }
            nums = smaller
            k -= b
          }
        }
      },
      code: {
        python: `
def kth_largest(nums, k):
    while True:
        pivot = nums[len(nums) // 2]                   #@ pick
        larger = [x for x in nums if x > pivot]        #@ split
        smaller = [x for x in nums if x < pivot]       #@ split
        equal = len(nums) - len(larger) - len(smaller) #@ split
        if k <= len(larger):
            nums = larger                              #@ up
        elif k <= len(larger) + equal:
            return pivot                               #@ found
        else:
            k -= len(larger) + equal                   #@ down
            nums = smaller                             #@ down
`,
        js: `
function kthLargest(nums, k) {
  while (true) {
    const pivot = nums[nums.length >> 1];                         //@ pick
    const larger = nums.filter((x) => x > pivot);                  //@ split
    const smaller = nums.filter((x) => x < pivot);                 //@ split
    const equal = nums.length - larger.length - smaller.length;    //@ split
    if (k <= larger.length) {
      nums = larger;                                               //@ up
    } else if (k <= larger.length + equal) {
      return pivot;                                                //@ found
    } else {
      k -= larger.length + equal;                                  //@ down
      nums = smaller;                                              //@ down
    }
  }
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int kthLargest(int[] nums, int k) {
    while (true) {
      int pivot = nums[nums.length / 2];                                    //@ pick
      int[] larger = Arrays.stream(nums).filter(x -> x > pivot).toArray();  //@ split
      int[] smaller = Arrays.stream(nums).filter(x -> x < pivot).toArray(); //@ split
      int equal = nums.length - larger.length - smaller.length;             //@ split
      if (k <= larger.length) {
        nums = larger;                                                      //@ up
      } else if (k <= larger.length + equal) {
        return pivot;                                                       //@ found
      } else {
        k -= larger.length + equal;                                         //@ down
        nums = smaller;                                                     //@ down
      }
    }
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int kthLargest(vector<int> nums, int k) {
  while (true) {
    int pivot = nums[nums.size() / 2];                      //@ pick
    vector<int> larger, smaller;                            //@ split
    for (int x : nums) {                                    //@ split
      if (x > pivot) larger.push_back(x);                   //@ split
      else if (x < pivot) smaller.push_back(x);             //@ split
    }
    int above = larger.size();
    int equal = nums.size() - larger.size() - smaller.size();   //@ split
    if (k <= above) {
      nums = larger;                                        //@ up
    } else if (k <= above + equal) {
      return pivot;                                         //@ found
    } else {
      k -= above + equal;                                   //@ down
      nums = smaller;                                       //@ down
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts equal numbers only once',
      js: `
function kthLargest(nums, k) {
  const different = [...new Set(nums)].sort((a, b) => b - a);
  return different[Math.min(k, different.length) - 1];
}
`,
    },
    {
      name: 'Counts from the small end',
      js: `
function kthLargest(nums, k) {
  return [...nums].sort((a, b) => a - b)[k - 1];
}
`,
    },
    {
      name: 'Sorts the numbers as if they were words',
      js: `
function kthLargest(nums, k) {
  return [...nums].sort().reverse()[k - 1];
}
`,
    },
    {
      name: 'Leaves k as it was when going to the smaller side',
      js: `
function kthLargest(nums, k) {
  while (true) {
    const pivot = nums[0];
    const larger = nums.filter((x) => x > pivot), smaller = nums.filter((x) => x < pivot);
    if (k <= larger.length) nums = larger;
    else if (k <= nums.length - smaller.length || !smaller.length) return pivot;
    else nums = smaller;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting equal numbers share a place', text: 'Putting the numbers into a set first drops the second 8 of 8, 8, 5, and 5 moves up to place 2. Every number counts here, repeated or not.', wrong: 'Counts equal numbers only once', shows: { nums: [8, 5, 8], k: 2 } },
    { title: 'Sorting without a rule in JavaScript', text: '`sort()` without a comparison turns numbers into text, and then "9" comes after "100". Write `sort((a, b) => a - b)`.', wrong: 'Sorts the numbers as if they were words', shows: { nums: [9, 100, 20], k: 1 } },
    { title: 'Forgetting to lower k', text: 'When the search goes on in the smaller part, the numbers above it have taken their places already. The second largest of 9, 4, 1 is the first largest of 4, 1.', wrong: 'Leaves k as it was when going to the smaller side', shows: { nums: [9, 4, 1], k: 2 } },
    { title: 'Putting the largest number on top of the heap', text: 'It sounds natural, but the member that may have to leave is the smallest one. A heap with the largest on top hides it somewhere at the bottom.' },
  ],
  questions: [
    { q: 'What is quickselect?', a: 'The third solution: quicksort that follows only the side in which the wanted place lies. The other side stays unsorted, because nobody asks for it.' },
    { q: 'How can it be O(n) when every round looks at the numbers again?', a: 'Because there are fewer each time. If about half of them go in every round, that is n + n/2 + n/4 and so on, which never reaches 2n. With less lucky splits it is a few times n, but still in proportion to n.' },
    { q: 'Does it matter which number is picked for the split?', a: 'Not for the answer, only for the time. The best pick has as many numbers above it as below. If somebody could choose the list to slow you down, pick at random: then no list is a bad one by itself.' },
    { q: 'What if equal numbers should count only once?', a: 'Then remove repeats with a set first and use any of the three solutions. Say what should happen if fewer than `k` different numbers are left.' },
    { q: 'How do I find the k-th smallest number?', a: 'It is the largest number at place n − k + 1. Or turn every comparison around: a heap with the largest on top, and smaller numbers first when splitting.' },
    { q: 'When is the heap better than splitting?', a: 'When the numbers come in one after another, or there are too many to keep. The heap needs room for `k` numbers only and has the answer ready after each one.' },
  ],
}
