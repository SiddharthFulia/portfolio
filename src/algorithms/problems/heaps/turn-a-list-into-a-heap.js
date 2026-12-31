const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kidsOf = (i, n) => [2 * i + 1, 2 * i + 2].filter((k) => k < n)
const upFrom = (i) => (i - 1) >> 1

export default {
  rank: 147,
  title: 'Turn a list into a heap',
  known: ['heapify', "Floyd's heap construction"],
  also: ['build heap in linear time', 'make heap'],
  level: 'medium',
  tags: ['heap', 'tree'],
  topics: ['heaps'],
  about: 'Rearrange the values of a list, without a second one, until none is larger than those directly below it in the tree.',

  task: [
    'A list `nums` can stand for a tree in which every value has up to two others below it: from place `i` the arrows lead to the places `2i + 1` and `2i + 2`. Place 0 is the top, and arrows that would leave the list are missing.',
    'Rearrange the values so that none is larger than a value directly below it, and return the list. Such a list is called a heap. There is usually more than one right answer, and each of them counts. You may change `nums` itself, no second list is needed.',
  ],
  call: {
    name: 'makeHeap',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000000, max: 1000000000, least: 0, upTo: 50000, most: 12 } },
    gives: 'int[]',
  },
  same(got, want, { nums }) {
    if (!Array.isArray(got) || got.length !== nums.length) return false
    if (got.some((x, i) => i && got[(i - 1) >> 1] > x)) return false
    const a = [...got].sort((x, y) => x - y), b = [...nums].sort((x, y) => x - y)
    return a.every((x, i) => x === b[i])
  },
  examples: [
    { in: { nums: [9, 4, 8, 1, 6, 3, 7] }, out: [1, 4, 3, 9, 6, 8, 7], why: 'Below 1 stand 4 and 3, below 4 stand 9 and 6, below 3 stand 8 and 7. The sorted list 1, 3, 4, 6, 7, 8, 9 would be right as well.' },
    { in: { nums: [5, 2, 5, 2] }, out: [2, 2, 5, 5], why: 'Equal values may stand above each other. All four have to be there again.' },
    { in: { nums: [1, 6, 2, 7] }, out: [1, 6, 2, 7], why: 'This is a heap already, so nothing has to be done.' },
  ],
  limits: [
    { is: '0 to 50,000 numbers', so: 'Sorting takes about 800,000 comparisons. It can be done with less than 100,000, because a heap is less than a sorted list.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'Compare the numbers directly. A difference of two can reach 2,000,000,000, which only just fits into 32 bits.' },
  ],
  hints: [
    'A sorted list fulfils the rule. But it also orders values that stand side by side, and nobody asks for that.',
    'Half of all values have nothing below them. What do you have to do for those?',
    'If both branches below a value are in order already, only this one value can be wrong. So in which order should you go through the places?',
  ],
  asks: {
    views: { tree: { type: 'heap', label: 'read as a tree' }, nums: { type: 'row', label: 'as a list' } },
    *steps({ nums }) {
      const heap = [1, 4, 3, 9, 6, 8, 7], draw = (say, cells, tone = {}) => ({ say, tree: { cells, tone }, nums: { cells, tone } })
      yield draw('Seven values in a list. Read level by level, 9 is on top, 4 and 8 stand below it.', nums, { now: [0], pair: [1, 2] })
      yield draw('Nobody may be larger than a value directly below. 9 is larger than 4 and 8, so this is not a heap yet.', nums, { bad: [0], pair: [1, 2] })
      yield draw('4 stands above 1, and 8 above 3 and 7. These places are wrong as well.', nums, { bad: [1, 2], pair: [3, 5, 6] })
      yield draw('One right answer: the same seven values, and each one is at most as large as those directly below it.', heap, { good: range(0, 7) })
      yield draw('4 stands before 3 here. That does not matter, there is no order between neighbours.', heap, { bad: [1, 2] })
      yield draw('So the list does not have to be sorted. Any arrangement that follows the rule counts.', heap, { good: range(0, 7) })
    },
  },
  cases: [
    { name: 'Empty list', in: { nums: [] } },
    { name: 'One value', in: { nums: [8] } },
    { name: 'Two in the wrong order', in: { nums: [3, 1] } },
    { name: 'Falling order', in: { nums: [9, 8, 7, 6, 5, 4, 3, 2, 1] } },
    { name: 'The smallest is at the very end', in: { nums: [2, 3, 4, 5, 6, 7, 8, 1] } },
    { name: 'The largest is in front', in: { nums: [30, 1, 2, 3, 4, 5, 6, 7, 8, 9] } },
    { name: 'All the same', in: { nums: [4, 4, 4, 4, 4] } },
    { name: 'Only the last pair is wrong', in: { nums: [1, 2, 3, 9, 5, 6, 7, 8] } },
    { name: 'Smallest and largest values', in: { nums: [1000000000, 0, -1000000000, 1000000000] } },
  ],
  large: [1000, 50000],
  random: (r, n = r.int(0, 12)) => ({ nums: r.ints(n, n > 12 ? -5 * n : -4, n > 12 ? 5 * n : 20) }),
  worst: (n) => ({ nums: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'sort-it',
      name: 'Sort the list',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'The usual price of sorting. Libraries need some extra room for it: Python and Java up to n places, C++ about log n.',
      idea: 'Sort `nums` from small to large and return it. In a rising list everything further back is at least as large, and the values below place `i` always stand further back.',
      right: 'The places `2i + 1` and `2i + 2` are both larger than `i`. In a rising list no value is larger than one that stands behind it. So the rule holds at every place at once.',
      use: 'If the list has to be sorted anyway, or if it is short. It is a single line and hard to get wrong.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, nums: { type: 'row', label: 'as a list' } },
      *steps({ nums }) {
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars, tree: { cells: nums, tone }, nums: { cells: nums, tone } })
        yield draw('sort', nums.length ? `The list in the order in which it came. On top stands ${nums[0]}.` : 'The list is empty, and so is the heap.')
        nums.sort((a, b) => a - b)
        if (nums.length > 1) yield draw('sort', `Sorted from small to large. Now ${nums[0]} is on top.`, {}, { now: range(0, nums.length) })
        for (let i = 0; 2 * i + 1 < nums.length; i++) {
          const kids = kidsOf(i, nums.length)
          yield draw('end', `Below ${nums[i]} at place ${i} ${kids.length > 1 ? `stand ${nums[kids[0]]} and ${nums[kids[1]]}. Both come` : `stands ${nums[kids[0]]}. It comes`} later in the sorted list, so ${kids.length > 1 ? 'neither' : 'it'} is ${kids.length > 1 ? '' : 'not '}smaller.`, { i }, { now: [i], good: kids })
        }
        yield draw('end', 'The rule holds everywhere. But the values side by side are in order too, and that was not needed.', {}, { good: range(0, nums.length) })
        return nums
      },
      code: {
        python: `
def make_heap(nums):
    nums.sort()                      #@ sort
    return nums                      #@ end
`,
        js: `
function makeHeap(nums) {
  nums.sort((a, b) => a - b);        //@ sort
  return nums;                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] makeHeap(int[] nums) {
    Arrays.sort(nums);               //@ sort
    return nums;                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> makeHeap(vector<int> nums) {
  sort(nums.begin(), nums.end());    //@ sort
  return nums;                       //@ end
}
`,
      },
    },
    {
      id: 'let-each-rise',
      name: 'Add one value after the other and let it rise',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'In the worst case every value rises to the very top. Half of all values start on the lowest level, and from there the way is longest.',
      idea: [
        'Think of the front of the list as a heap that grows. At the beginning it is just the first value. Then take in the next value, which already stands at the right place, directly behind the heap.',
        'If it is smaller than the value above it, the two change places. Go on until the one above is not larger, or until the value is on top.',
      ],
      right: 'Before each round the first `i` values form a heap. Only the way from the new value up to the top can be out of order. Each swap puts a smaller value above, which is fine for the other branch as well, because it was already below the larger one. When the rising ends, the first `i + 1` values form a heap.',
      use: 'When the values arrive one after another and the heap has to be ready after each one. If all are there from the start, the next way is faster.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, nums: { type: 'row', label: 'as a list' } },
      *steps({ nums }) {
        const n = nums.length
        let size = Math.min(1, n)
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars, tree: { cells: nums, tone: { ...tone, gone: range(size, n) } }, nums: { cells: nums, tone: { ...tone, gone: range(size, n) }, span: { heap: [0, size - 1] } } })
        yield draw('next', n ? `${nums[0]} alone is a heap. Everything behind it is still to come.` : 'The list is empty, so there is nothing to do.')
        for (let i = 1; i < n; i++) {
          size = i + 1
          const x = nums[i], first = nums[upFrom(i)]
          let at = i
          yield draw(['next', 'look'], `Take in ${x} at place ${i}. Above it stands ${first}${x < first ? ', and that is larger.' : '. That is not larger, so it may stay.'}`, { i }, x < first ? { now: [i], bad: [upFrom(i)] } : { good: [i], kept: [upFrom(i)] })
          while (at > 0 && nums[at] < nums[upFrom(at)]) {
            const up = upFrom(at), old = nums[up]
            ;[nums[at], nums[up]] = [nums[up], nums[at]]
            at = up
            const above = nums[upFrom(at)]
            yield draw('rise', at === 0 ? `${x} and ${old} change places. ${x} is on top.` : `${x} and ${old} change places. Above ${x} stands ${above} now, ${x < above ? 'also larger.' : 'which is not larger. It stays here.'}`, { i, at }, at && x < above ? { now: [at], bad: [upFrom(at)] } : { good: [at] })
          }
        }
        yield draw('end', `All ${n} values are in. The list is a heap.`, {}, { good: range(0, n) })
        return nums
      },
      code: {
        python: `
def make_heap(nums):
    for i in range(1, len(nums)):                      #@ next
        at = i                                         #@ next
        while at > 0 and nums[at] < nums[(at - 1) // 2]:   #@ rise look
            up = (at - 1) // 2                         #@ rise
            nums[at], nums[up] = nums[up], nums[at]    #@ rise
            at = up                                    #@ rise
    return nums                                        #@ end
`,
        js: `
function makeHeap(nums) {
  for (let i = 1; i < nums.length; i++) {              //@ next
    let at = i;                                        //@ next
    while (at > 0 && nums[at] < nums[(at - 1) >> 1]) { //@ rise look
      const up = (at - 1) >> 1;                        //@ rise
      [nums[at], nums[up]] = [nums[up], nums[at]];     //@ rise
      at = up;                                         //@ rise
    }
  }
  return nums;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] makeHeap(int[] nums) {
    for (int i = 1; i < nums.length; i++) {            //@ next
      int at = i;                                      //@ next
      while (at > 0 && nums[at] < nums[(at - 1) / 2]) {   //@ rise look
        int up = (at - 1) / 2;                         //@ rise
        int old = nums[up];                            //@ rise
        nums[up] = nums[at];                           //@ rise
        nums[at] = old;                                //@ rise
        at = up;                                       //@ rise
      }
    }
    return nums;                                       //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> makeHeap(vector<int> nums) {
  for (int i = 1; i < (int)nums.size(); i++) {         //@ next
    int at = i;                                        //@ next
    while (at > 0 && nums[at] < nums[(at - 1) / 2]) {  //@ rise look
      swap(nums[at], nums[(at - 1) / 2]);              //@ rise
      at = (at - 1) / 2;                               //@ rise
    }
  }
  return nums;                                         //@ end
}
`,
      },
    },
    {
      id: 'sink-from-the-back',
      name: 'From the last parent back, let each value sink',
      time: 'O(n)', space: 'O(1)',
      cost: 'Half of the values have nothing below them and never sink. A quarter sinks one level at most, an eighth two levels, and so on. All together that is less than n swaps.',
      idea: [
        'The values on the lowest level have nothing below them, so each of them is a small heap by itself. Start with the last value that has something below it, at place `n / 2 - 1`, and go from there to the front.',
        'Let each value **sink**: look for the smaller one of the two below. If it is smaller than the value itself, the two change places. Repeat this one level further down until nothing below is smaller.',
      ],
      right: 'When it is the turn of place `i`, the branches below it have been dealt with already and are heaps. So only the value at `i` can be too large. The smaller child moves up, and it is not larger than the other child or anything else in both branches. After the last round, at place 0, the whole list is a heap.',
      use: 'Whenever all values are there from the start. It is the first half of sorting with a heap, and what the function `heapify` in Python does.',
      views: { tree: { type: 'heap', label: 'read as a tree' }, nums: { type: 'row', label: 'as a list' } },
      *steps({ nums }) {
        const n = nums.length, done = [], first = (n >> 1) - 1
        const draw = (at, say, vars = {}, tone = {}) => ({ at, say, vars, tree: { cells: nums, tone: { kept: done, ...tone } }, nums: { cells: nums, tone: { kept: done, ...tone } } })
        done.push(...range(first + 1, n))
        yield draw('start', n > 1 ? `The places ${first + 1} to ${n - 1} have nothing below them, they are in order. The last value with something below is ${nums[first]} at place ${first}.` : `${n ? 'One value has' : 'An empty list has'} nothing below it. It is a heap already.`, n > 1 ? { i: first } : {}, n > 1 ? { now: [first] } : {})
        for (let i = first; i >= 0; i--) {
          const x = nums[i]
          let at = i
          for (;;) {
            const kids = kidsOf(at, n)
            if (!kids.length) { yield draw('stay', `${x} has arrived at the bottom. Everything below place ${i} is in order, with place ${i} itself.`, { i, at }, { good: [at] }); break }
            const child = kids.length > 1 && nums[kids[1]] < nums[kids[0]] ? kids[1] : kids[0], other = kids.find((k) => k !== child)
            if (nums[child] >= x) { yield draw('stay', `${x} at place ${at}: below it ${kids.length > 1 ? `stand ${nums[kids[0]]} and ${nums[kids[1]]}, neither is` : `stands ${nums[child]}, which is not`} smaller. It stays here.`, { i, at }, { good: [at], pair: kids }); break }
            yield draw(child !== kids[0] ? ['smaller', 'right'] : 'smaller', `${x} at place ${at}: below it ${other === undefined ? `stands only ${nums[child]}, and that is smaller` : `stand ${nums[kids[0]]} and ${nums[kids[1]]}. The smaller one is ${nums[child]}`}. It has to go up.`, { i, at, child }, { now: [at], bad: [child], ...(other === undefined ? {} : { pair: [other] }) })
            ;[nums[at], nums[child]] = [nums[child], nums[at]]
            yield draw('sink', `${x} and ${nums[at]} change places.${other === undefined ? '' : ` ${nums[at]} is not larger than ${nums[other]} either, so this spot is right.`}`, { i, at: child }, { now: [child], good: [at] })
            at = child
          }
          done.push(i)
        }
        yield draw('end', n > 1 ? `Place 0 was the last one. The list is a heap, with the smallest value ${nums[0]} on top.` : 'Nothing had to be moved.', {}, { good: range(0, n) })
        return nums
      },
      code: {
        python: `
def make_heap(nums):
    n = len(nums)
    for i in range(n // 2 - 1, -1, -1):                #@ start
        at = i                                         #@ start
        while True:
            child = 2 * at + 1                         #@ smaller
            if child + 1 < n and nums[child + 1] < nums[child]:   #@ smaller
                child += 1                             #@ right
            if child >= n or nums[child] >= nums[at]:  #@ stay
                break                                  #@ stay
            nums[at], nums[child] = nums[child], nums[at]   #@ sink
            at = child                                 #@ sink
    return nums                                        #@ end
`,
        js: `
function makeHeap(nums) {
  const n = nums.length;
  for (let i = (n >> 1) - 1; i >= 0; i--) {            //@ start
    let at = i;                                        //@ start
    while (true) {
      let child = 2 * at + 1;                          //@ smaller
      if (child + 1 < n && nums[child + 1] < nums[child]) {   //@ smaller
        child++;                                       //@ right
      }
      if (child >= n || nums[child] >= nums[at]) break;   //@ stay
      [nums[at], nums[child]] = [nums[child], nums[at]];  //@ sink
      at = child;                                      //@ sink
    }
  }
  return nums;                                         //@ end
}
`,
        java: `
class Solution {
  static int[] makeHeap(int[] nums) {
    int n = nums.length;
    for (int i = n / 2 - 1; i >= 0; i--) {             //@ start
      int at = i;                                      //@ start
      while (true) {
        int child = 2 * at + 1;                        //@ smaller
        if (child + 1 < n && nums[child + 1] < nums[child]) {   //@ smaller
          child++;                                     //@ right
        }
        if (child >= n || nums[child] >= nums[at]) break;   //@ stay
        int old = nums[at];                            //@ sink
        nums[at] = nums[child];                        //@ sink
        nums[child] = old;                             //@ sink
        at = child;                                    //@ sink
      }
    }
    return nums;                                       //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> makeHeap(vector<int> nums) {
  int n = nums.size();
  for (int i = n / 2 - 1; i >= 0; i--) {               //@ start
    int at = i;                                        //@ start
    while (true) {
      int child = 2 * at + 1;                          //@ smaller
      if (child + 1 < n && nums[child + 1] < nums[child]) {   //@ smaller
        child++;                                       //@ right
      }
      if (child >= n || nums[child] >= nums[at]) break;   //@ stay
      swap(nums[at], nums[child]);                     //@ sink
      at = child;                                      //@ sink
    }
  }
  return nums;                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the values sink from the front to the back',
      js: `
function makeHeap(nums) {
  const n = nums.length;
  for (let i = 0; i < n >> 1; i++) for (let at = i; ;) {
    let c = 2 * at + 1;
    if (c + 1 < n && nums[c + 1] < nums[c]) c++;
    if (c >= n || nums[c] >= nums[at]) break;
    [nums[at], nums[c]] = [nums[c], nums[at]];
    at = c;
  }
  return nums;
}
`,
    },
    {
      name: 'Lets each value sink only one level',
      js: `
function makeHeap(nums) {
  const n = nums.length;
  for (let i = (n >> 1) - 1; i >= 0; i--) {
    let c = 2 * i + 1;
    if (c + 1 < n && nums[c + 1] < nums[c]) c++;
    if (nums[c] < nums[i]) [nums[i], nums[c]] = [nums[c], nums[i]];
  }
  return nums;
}
`,
    },
    {
      name: 'Only brings the smallest value to the front',
      js: `
function makeHeap(nums) {
  let least = 0;
  nums.forEach((x, i) => { if (x < nums[least]) least = i; });
  if (nums.length) [nums[0], nums[least]] = [nums[least], nums[0]];
  return nums;
}
`,
    },
    {
      name: 'Starts one place too far in front',
      js: `
function makeHeap(nums) {
  const n = nums.length;
  for (let i = (n >> 1) - 2; i >= 0; i--) for (let at = i; ;) {
    let c = 2 * at + 1;
    if (c + 1 < n && nums[c + 1] < nums[c]) c++;
    if (c >= n || nums[c] >= nums[at]) break;
    [nums[at], nums[c]] = [nums[c], nums[at]];
    at = c;
  }
  return nums;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going from the front to the back', text: 'Sinking relies on the branches below being in order. From the front they are not yet, so a small value from far below never gets past the place that has had its turn.', wrong: 'Lets the values sink from the front to the back', shows: { nums: [3, 4, 5, 1] } },
    { title: 'Stopping after one swap', text: 'A large value that has moved down one level may be too large there as well. Go on until nothing below it is smaller.', wrong: 'Lets each value sink only one level', shows: { nums: [9, 1, 2, 3] } },
    { title: 'Starting at the wrong place', text: 'The last value with something below it is the one above the last value: the last place is n − 1, so it is (n − 2) / 2, the same as n / 2 − 1 when rounded down.', wrong: 'Starts one place too far in front', shows: { nums: [2, 1] } },
    { title: 'Moving up the wrong child', text: 'If the larger of the two goes up, it stands above the smaller one, and the rule is broken again right away. Compare the two with each other first.' },
  ],
  questions: [
    { q: 'Why is it only O(n) when each value may sink log n levels?', a: 'Because only the one on top can sink that far. Nearly all values stand near the bottom. Counting the levels gives n/4 · 1 + n/8 · 2 + n/16 · 3 and so on, and this sum stays below n.' },
    { q: 'Why is letting them rise slower, although it does the same?', a: 'There the many values at the bottom have the long way, up to the top. With sinking they have no way at all, and only the few values near the top have a long one.' },
    { q: 'Do both ways give the same heap?', a: 'Often not. From 3, 2, 1 rising makes 1, 3, 2 and sinking makes 1, 2, 3. Both follow the rule, and the smallest value is on top in either case.' },
    { q: 'Could it be done in fewer steps than n?', a: 'No. A value that nobody has looked at could be the smallest one, and that one belongs on top.' },
    { q: 'How do I sort with it?', a: 'Take the top off n times and let the last value sink from the top each time. With the largest on top, the freed place at the end is just where the value belongs, so it needs no second list.' },
  ],
}
