const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 13,
  title: 'Find a number in a sorted list',
  known: ['binary search'],
  also: ['half-interval search', 'bisection search', 'jump search'],
  level: 'easy',
  tags: ['binary search'],
  topics: ['searching', 'divide-conquer'],
  about: 'Binary search, step by step: say where a number stands in a sorted list, or -1 if it is not there.',

  task: [
    'The lockers in a hall carry the numbers in `nums`. The numbers rise from left to right, all of them are different, and some are left out.',
    'Return the place at which the number `target` stands, counted from 0. If no locker has this number, return -1.',
  ],
  call: {
    name: 'findNumber',
    takes: {
      nums: { type: 'int[]', label: 'Numbers, rising', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 12 },
      target: { type: 'int', label: 'Number to find', min: -1000000, max: 1000000 },
    },
    gives: 'int',
    valid({ nums }) {
      const i = nums.findIndex((x, j) => j && x <= nums[j - 1])
      return i < 0 ? undefined : `Numbers: they have to rise, but ${nums[i]} comes after ${nums[i - 1]}.`
    },
  },
  examples: [
    { in: { nums: [3, 8, 11, 15, 22, 24, 31, 40, 57], target: 24 }, out: 5, why: 'Counted from 0, the number 24 stands at place 5.' },
    { in: { nums: [2, 5, 9, 14], target: 10 }, out: -1, why: '10 would belong between 9 and 14, but it is not there.' },
    { in: { nums: [4, 6, 7], target: 4 }, out: 0, why: 'The first place has the number 0.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Looking at each one can take 100,000 steps. Halving needs at most 17, since 2 to the power of 17 is 131,072.' },
    { is: 'All numbers different and rising', so: 'One look tells on which side the number must be, and there is only one right place.', met: ({ nums }) => nums.length > 1 },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'The value alone does not tell the place, because numbers are left out.' },
  ],
  hints: [
    'You look at one number and it is too small. What do you know about all the numbers before it?',
    'So a look can rule out a whole part of the list. Which place rules out the most, whatever the answer is?',
    'Keep the two ends of the part in which the number can still be. What does it mean when the left end has passed the right one?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums, target }) {
      const draw = (say, more = {}) => ({ say, vars: { target }, nums: { cells: nums, ...more } })
      yield draw('Nine lockers in a hall. Their numbers rise from left to right, with gaps between them.')
      yield draw(`Wanted is the place of number ${target}.`, { tone: { now: [5] } })
      yield draw('22 comes close, but only the exact number counts.', { tone: { bad: [4] } })
      yield draw('24 stands at place 5, counted from 0. The answer is the place, 5, not the number 24.', { at: { place: 5 }, tone: { good: [5] } })
      yield draw('If the number were 30, it would be missing. Then the answer would be -1.', { tone: { gone: range(0, 9) } })
    },
  },
  hidden: [
    { name: 'Empty list', in: { nums: [], target: 5 }, breaks: 'Code that returns the place where a missing number would go.', catches: ['Returns the place where a missing number would go'] },
    { name: 'One number, the right one', in: { nums: [5], target: 5 }, breaks: 'Code that stops when one place is left, without looking at it.', catches: ['Stops when one place is left, without looking at it'] },
    { name: 'One number, a wrong one', in: { nums: [5], target: 6 }, breaks: 'Code that keeps the middle in the range and never ends.', catches: ['Returns the place where a missing number would go', 'Keeps the middle in the range and never ends'] },
    { name: 'The last number', in: { nums: [1, 4, 6, 9, 12, 20], target: 20 }, breaks: 'Code that returns the place inside the half that was cut out.', catches: ['Stops when one place is left, without looking at it', 'Returns the place inside the half that was cut out', 'Keeps the middle in the range and never ends'] },
    { name: 'Smaller than all', in: { nums: [4, 7, 9], target: 1 }, breaks: 'Code that returns the place where a missing number would go, or that keeps the middle in the range and never ends.', catches: ['Returns the place where a missing number would go'] },
    { name: 'Larger than all', in: { nums: [4, 7, 9, 10], target: 12 }, breaks: 'Code that returns the place where a missing number would go, or that keeps the middle in the range and never ends.', catches: ['Returns the place where a missing number would go'] },
    { name: 'Smallest and largest values', in: { nums: [-1000000, 0, 1000000], target: 1000000 }, breaks: 'Code that returns the place inside the half that was cut out.', catches: ['Stops when one place is left, without looking at it', 'Returns the place inside the half that was cut out'] },
    { name: 'Smaller than all, the smallest number', in: { nums: [-999999, 0, 5], target: -1000000 }, breaks: 'A search that walks out of the list on the left side.', catches: ['Returns the place where a missing number would go'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that stops when one place is left, without looking at it.', catches: ['Stops when one place is left, without looking at it', 'Returns the place inside the half that was cut out'] },
  ],
  random(r, n = r.int(0, 11)) {
    let x = r.int(-9, 5)
    const nums = r.list(n, () => (x += r.int(1, n > 11 ? 10 : 4)))
    return { nums, target: n && r.chance(0.65) ? r.pick(nums) : r.int(-10, 30) }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => 2 * i), target: 2 * n - 2 }),

  approaches: [
    {
      id: 'one-by-one',
      name: 'Walk along the list',
      time: 'O(n)', space: 'O(1)',
      cost: 'Up to n looks when the number stands at the end. On average about half as many.',
      idea: ['Start at the left and look at each number. If it is the wanted one, its place is the answer. If it is larger already, stop: everything behind it is larger still.'],
      right: 'No place is skipped, so the number is found if it is there. And stopping early is safe, because the list rises: behind a number that is too large, no smaller one can follow.',
      use: 'For a handful of numbers, or for data that can only be read from the start, such as a stream.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], draw = (at, say, tone) => ({ at, say, vars: { target, i }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), ...tone } } })
          if (x === target) { yield draw('found', `${x} is the wanted number. It stands at place ${i}.`, { good: [i] }); return i }
          if (x > target) { yield draw('past', `${x} is larger than ${target}. From here on all numbers are, so ${target} is not in the list. The answer is -1.`, { bad: [i] }); return -1 }
          yield draw('look', `${x} is smaller than ${target}. Go on to the next place.`, { now: [i] })
        }
        yield { at: 'none', say: nums.length ? `The end is reached and ${target} did not come. The answer is -1.` : 'The list is empty, so the number cannot be there. The answer is -1.', vars: { target }, nums: { cells: nums, tone: { gone: range(0, nums.length) } } }
        return -1
      },
      code: {
        python: `
def find_number(nums, target):
    for i, x in enumerate(nums):            #@ look
        if x == target:
            return i                        #@ found
        if x > target:
            return -1                       #@ past
    return -1                               #@ none
`,
        js: `
function findNumber(nums, target) {
  for (let i = 0; i < nums.length; i++) {   //@ look
    if (nums[i] === target) return i;       //@ found
    if (nums[i] > target) return -1;        //@ past
  }
  return -1;                                //@ none
}
`,
        java: `
class Solution {
  static int findNumber(int[] nums, int target) {
    for (int i = 0; i < nums.length; i++) { //@ look
      if (nums[i] == target) return i;      //@ found
      if (nums[i] > target) return -1;      //@ past
    }
    return -1;                              //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findNumber(const vector<int>& nums, int target) {
  for (int i = 0; i < (int)nums.size(); i++) {   //@ look
    if (nums[i] == target) return i;        //@ found
    if (nums[i] > target) return -1;        //@ past
  }
  return -1;                                //@ none
}
`,
      },
    },
    {
      id: 'jump-ahead',
      name: 'Jump ahead, then walk the last stretch',
      time: 'O(√n)', space: 'O(1)',
      cost: 'With jumps of length √n there are at most √n jumps, and then at most √n steps. For 100,000 numbers that is about 630 looks instead of 100,000.',
      idea: [
        'Do not look at every number. Look only at the last one of each block of about √n numbers, and jump on as long as it is too small.',
        'The first block whose last number is large enough is the only one that can hold the wanted number. Walk through this block one by one.',
      ],
      right: 'If the last number of a block is too small, all the others in it are smaller still, so skipping the block loses nothing. The first block that ends high enough begins right after a number that was too small. So the wanted number is in this block or nowhere.',
      use: 'When going back is expensive and going ahead is cheap. It shows that one look can rule out many places.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length, jump = Math.max(1, Math.floor(Math.sqrt(n)))
        let from = 0
        yield { at: 'size', say: n ? `The root of ${n} is ${jump === Math.sqrt(n) ? jump : `about ${jump}`}. So look only at the end of each block of ${jump}.` : 'The list is empty, so there are no blocks.', vars: { target, jump }, nums: { cells: nums } }
        while (from < n) {
          const end = Math.min(from + jump, n) - 1
          if (nums[end] >= target) break
          yield { at: 'jump', say: `The block ends with ${nums[end]}. That is smaller than ${target}, so ${end === from ? 'jump over it' : `all of it is too small. Jump over ${end - from + 1} numbers`}.`, vars: { target, jump, from }, nums: { cells: nums, at: { from }, span: { block: [from, end] }, tone: { gone: range(0, from), now: [end] } } }
          from += jump
        }
        const end = Math.min(from + jump, n) - 1
        if (from < n) yield { at: 'block', say: nums[end] === target ? `This block ends with ${target} itself. So the number is in this block, walk through it.` : `This block ends with ${nums[end]}, which is larger than ${target}. If ${target} is in the list, it is here.`, vars: { target, jump, from }, nums: { cells: nums, at: { from }, span: { block: [from, end] }, tone: { gone: range(0, from), now: [end] } } }
        for (let i = from; i <= end; i++) {
          const hit = nums[i] === target
          yield { at: hit ? 'found' : 'walk', say: hit ? `${nums[i]} is the wanted number, at place ${i}.` : `${nums[i]} is not ${target}. Next one.`, vars: { target, jump, from, i }, nums: { cells: nums, at: { i }, span: { block: [from, end] }, tone: { gone: range(0, i), [hit ? 'good' : 'now']: [i] } } }
          if (hit) return i
        }
        yield { at: 'none', say: `${from >= n ? (n ? 'Even the last number is too small.' : 'Nothing was found.') : `${target} is not in the only block that could hold it.`} The answer is -1.`, vars: { target, jump }, nums: { cells: nums, tone: { gone: range(0, n) } } }
        return -1
      },
      code: {
        python: `
from math import isqrt

def find_number(nums, target):
    n = len(nums)
    jump = max(1, isqrt(n))                                 #@ size
    start = 0
    while start < n and nums[min(start + jump, n) - 1] < target:   #@ jump
        start += jump                                       #@ jump
    for i in range(start, min(start + jump, n)):            #@ block
        if nums[i] == target:                               #@ walk
            return i                                        #@ found
    return -1                                               #@ none
`,
        js: `
function findNumber(nums, target) {
  const n = nums.length;
  const jump = Math.max(1, Math.floor(Math.sqrt(n)));       //@ size
  let from = 0;
  while (from < n && nums[Math.min(from + jump, n) - 1] < target) {   //@ jump
    from += jump;                                           //@ jump
  }
  for (let i = from; i < Math.min(from + jump, n); i++) {   //@ block
    if (nums[i] === target)                                 //@ walk
      return i;                                             //@ found
  }
  return -1;                                                //@ none
}
`,
        java: `
class Solution {
  static int findNumber(int[] nums, int target) {
    int n = nums.length;
    int jump = Math.max(1, (int) Math.sqrt(n));             //@ size
    int from = 0;
    while (from < n && nums[Math.min(from + jump, n) - 1] < target) {   //@ jump
      from += jump;                                         //@ jump
    }
    for (int i = from; i < Math.min(from + jump, n); i++) { //@ block
      if (nums[i] == target)                                //@ walk
        return i;                                           //@ found
    }
    return -1;                                              //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

int findNumber(const vector<int>& nums, int target) {
  int n = nums.size();
  int jump = max(1, (int)sqrt(n));                          //@ size
  int from = 0;
  while (from < n && nums[min(from + jump, n) - 1] < target) {   //@ jump
    from += jump;                                           //@ jump
  }
  for (int i = from; i < min(from + jump, n); i++) {        //@ block
    if (nums[i] == target)                                  //@ walk
      return i;                                             //@ found
  }
  return -1;                                                //@ none
}
`,
      },
    },
    {
      id: 'halve-the-range',
      name: 'Look in the middle and drop one half',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each look leaves at most half of the places. 100,000 numbers need at most 17 looks, a billion would need 30.',
      idea: [
        'Keep two ends, `lo` and `hi`, of the part in which the number can still be. At the start that is the whole list. Look at the number in the middle.',
        'If it is too small, the middle and everything left of it can go, so `lo` moves behind the middle. If it is too large, `hi` moves in front of it. If the ends cross, no place is left.',
      ],
      right: 'At any time this is true: if the number is in the list, it stands between `lo` and `hi`. A middle that is too small rules out itself and all places before it, because they hold smaller numbers. The same goes for the other side. So no possible place is ever dropped, and each round drops at least the middle, so it ends.',
      use: 'Whenever the list is sorted and any place can be read directly. This is the standard way.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length
        let lo = 0, hi = n - 1
        yield { at: 'begin', say: n ? `${target} can be anywhere from place 0 to ${hi}.` : 'The list is empty: the right end lies before the left one from the start.', vars: { target, lo, hi }, nums: { cells: nums, at: n ? { lo, hi } : {} } }
        while (lo <= hi) {
          const middle = (lo + hi) >> 1, x = nums[middle], left = hi - lo + 1
          const out = [...range(0, lo), ...range(hi + 1, n)]
          const draw = (at, say, tone) => ({ at, say, vars: { target, lo, hi, middle }, nums: { cells: nums, at: { lo, middle, hi: hi < 0 ? null : hi }, tone: { gone: out, ...tone } } })
          yield draw('middle', left > 1 ? `${left} places are left, ${lo} to ${hi}. The middle is place ${middle}, with ${x}.` : `Only place ${lo} is left. ${x} stands there.`, { now: [middle] })
          if (x === target) { yield draw('found', `${x} is the wanted number. The answer is place ${middle}.`, { good: [middle] }); return middle }
          const less = x < target, gone = less ? range(lo, middle + 1) : range(middle, hi + 1)
          if (less) lo = middle + 1
          else hi = middle - 1
          yield draw(less ? 'small' : 'large', `${x} is too ${less ? 'small' : 'large'}. ${gone.length === 1 ? 'So this place can go' : `So are all numbers ${less ? 'before' : 'behind'} it. ${gone.length} places can go`}: ${less ? `lo moves to ${middle + 1}` : `hi moves to ${middle - 1}`}.`, { bad: gone })
        }
        yield { at: 'none', say: `${n ? 'The two ends have crossed, so no place is left. ' : ''}${target} is not in the list, the answer is -1.`, vars: { target, lo, hi }, nums: { cells: nums, tone: { gone: range(0, n) } } }
        return -1
      },
      code: {
        python: `
def find_number(nums, target):
    lo, hi = 0, len(nums) - 1               #@ begin
    while lo <= hi:
        middle = (lo + hi) // 2             #@ middle
        if nums[middle] == target:
            return middle                   #@ found
        if nums[middle] < target:
            lo = middle + 1                 #@ small
        else:
            hi = middle - 1                 #@ large
    return -1                               #@ none
`,
        js: `
function findNumber(nums, target) {
  let lo = 0, hi = nums.length - 1;         //@ begin
  while (lo <= hi) {
    const middle = Math.floor((lo + hi) / 2);   //@ middle
    if (nums[middle] === target) return middle;   //@ found
    if (nums[middle] < target) lo = middle + 1;   //@ small
    else hi = middle - 1;                   //@ large
  }
  return -1;                                //@ none
}
`,
        java: `
class Solution {
  static int findNumber(int[] nums, int target) {
    int lo = 0, hi = nums.length - 1;       //@ begin
    while (lo <= hi) {
      int middle = lo + (hi - lo) / 2;      //@ middle
      if (nums[middle] == target) return middle;   //@ found
      if (nums[middle] < target) lo = middle + 1;  //@ small
      else hi = middle - 1;                 //@ large
    }
    return -1;                              //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findNumber(const vector<int>& nums, int target) {
  int lo = 0, hi = (int)nums.size() - 1;    //@ begin
  while (lo <= hi) {
    int middle = lo + (hi - lo) / 2;        //@ middle
    if (nums[middle] == target) return middle;   //@ found
    if (nums[middle] < target) lo = middle + 1;  //@ small
    else hi = middle - 1;                   //@ large
  }
  return -1;                                //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops when one place is left, without looking at it',
      js: `
function findNumber(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) return middle;
    if (nums[middle] < target) lo = middle + 1; else hi = middle - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Returns the place inside the half that was cut out',
      js: `
function findNumber(nums, target) {
  if (!nums.length) return -1;
  const middle = nums.length >> 1;
  if (nums[middle] === target) return middle;
  return nums[middle] < target ? findNumber(nums.slice(middle + 1), target) : findNumber(nums.slice(0, middle), target);
}
`,
    },
    {
      name: 'Returns the place where a missing number would go',
      js: `
function findNumber(nums, target) {
  let lo = 0, hi = nums.length;
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] < target) lo = middle + 1; else hi = middle;
  }
  return lo;
}
`,
    },
    {
      name: 'Keeps the middle in the range and never ends',
      js: `
function findNumber(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) return middle;
    if (nums[middle] < target) lo = middle; else hi = middle;
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Ending the loop one place too early', text: 'With `lo < hi` the loop stops when both ends stand on the same place. That place has not been looked at yet, and the number may be right there. Write `lo <= hi`.', wrong: 'Stops when one place is left, without looking at it', shows: { nums: [5], target: 5 } },
    { title: 'Leaving the middle in the range', text: 'The middle was looked at, so it has to go: `middle + 1` or `middle - 1`. With `lo = middle` two neighbouring places keep the same middle, and the loop never ends.', wrong: 'Keeps the middle in the range and never ends', shows: { nums: [2, 4], target: 4 } },
    { title: 'Cutting out pieces of the list', text: 'After `slice` the places count from 0 again, so the place found in a right half is too small. Copying also costs more than the search. Move two ends instead.', wrong: 'Returns the place inside the half that was cut out', shows: { nums: [1, 3, 5, 7], target: 7 } },
    { title: 'Adding the ends in a small number type', text: 'In Java and C++ `lo + hi` can pass 2,147,483,647 in a very long list and turn negative. `lo + (hi - lo) / 2` gives the same middle without that risk.' },
  ],
  questions: [
    { q: 'Why are 17 looks enough for 100,000 numbers?', a: 'Each look leaves at most half of the places. 100,000 can be halved 16 times until one place is left, and that one needs a look too. Doubling the list costs just one more look.' },
    { q: 'What does the list need for binary search to work?', a: 'It has to be sorted, and every place must be readable in one step. In a linked list the way to the middle is a walk, so halving gains little there.' },
    { q: 'Is it worth sorting a list just to search in it?', a: 'For one search no: sorting costs more than walking through once. For many searches yes, or use a hash set if only “is it there” is asked.' },
    { q: 'What if the number occurs several times?', a: 'Then this search returns any one of the places. To get the first one, remember each hit and go on in the left half, for the last one in the right half. The last hit you remembered is the answer.' },
    { q: 'Does Python, Java or C++ have this built in?', a: 'Yes: `bisect_left` in Python, `Arrays.binarySearch` in Java, `lower_bound` in C++. Each of them reports a missing number in its own way, so read what comes back.' },
  ],
}
