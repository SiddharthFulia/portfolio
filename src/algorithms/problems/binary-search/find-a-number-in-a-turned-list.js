const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const outside = (lo, hi, n) => [...range(0, lo), ...range(hi + 1, n)]

export default {
  rank: 44,
  title: 'Find a number in a turned sorted list',
  known: ['rotated sorted array'],
  also: ['search in rotated sorted array', 'find the pivot of a rotated list', 'cyclically sorted list'],
  level: 'medium',
  tags: ['binary search'],
  topics: ['searching', 'arrays'],
  about: 'A sorted list was cut at one place and its two parts were swapped. Find a number in it in logarithmic time.',

  task: [
    'Suitcases with rising numbers go round on a belt, and all numbers are different. You read them from where you stand, so the list `nums` starts somewhere in the middle: it rises up to the largest number, drops once to the smallest and rises again. If you happen to stand at the smallest one, there is no drop.',
    'Return the place in `nums` at which `target` stands, counted from 0, or -1 if it is not on the belt.',
  ],
  call: {
    name: 'findOnBelt',
    takes: {
      nums: { type: 'int[]', label: 'Numbers on the belt', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 11 },
      target: { type: 'int', label: 'Number to find', min: -1000000, max: 1000000 },
    },
    gives: 'int',
    valid({ nums }) {
      let drops = 0
      for (let i = 0; i < nums.length; i++) if (nums[i] >= nums[(i + 1) % nums.length]) drops++
      return drops > 1 ? 'Numbers on the belt: they have to rise all the way round, with one drop at most and no number twice.' : undefined
    },
  },
  examples: [
    { in: { nums: [31, 42, 3, 5, 8, 12, 19, 23], target: 3 }, out: 2, why: 'The list drops from 42 to 3. The number 3 is the smallest and stands at place 2.' },
    { in: { nums: [9, 14, 1, 6], target: 9 }, out: 0, why: 'The number stands at the very beginning, although it is not the smallest.' },
    { in: { nums: [2, 4, 7, 11], target: 5 }, out: -1, why: 'This list was not turned at all, and there is no 5 in it.' },
  ],
  limits: [
    { is: '0 to 100,000 different numbers', so: 'Walking through is 100,000 steps, halving about 17. Finding the drop by walking would give that gain away again.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'Every number fits into 32 bits, and none of them says at which place it stands.' },
  ],
  hints: [
    'Cut the list in the middle. The drop is in one of the two halves. What does that say about the other half?',
    'The other half is an ordinary sorted list. How do you see from its two ends whether the number can be in there?',
    'So each round answers two questions: which half is sorted, and is the number inside its range? If not, go on in the other half.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums, target }) {
      const draw = (say, more = {}) => ({ say, vars: { target }, nums: { cells: nums, ...more } })
      yield draw('Eight numbers from a belt that goes round, read from where you stand.')
      yield draw('They rise, drop once from 42 to 3, and rise again. The last one, 23, would be followed by the first one, 31.', { tone: { now: [1, 2] } })
      yield draw('Sorted, the 3 would come first, at place 0. That place is not asked for.', { tone: { bad: [0] } })
      yield draw('Asked for is where 3 stands in the list as it is: at place 2.', { at: { place: 2 }, tone: { good: [2] } })
      yield draw('For a number that is not on the belt, such as 10, the answer is -1.', { tone: { gone: range(0, 8) } })
    },
  },
  hidden: [
    { name: 'Empty belt', in: { nums: [], target: 1 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One number', in: { nums: [4], target: 4 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Two numbers, turned', in: { nums: [8, 3], target: 3 }, breaks: 'Code that takes a left half of one number for unsorted.', catches: ['Searches as if the list were sorted throughout', 'Takes a left half of one number for unsorted', 'Gives the place in sorted order, not in the list'] },
    { name: 'Turned by one place', in: { nums: [30, 2, 6, 11, 17, 25], target: 25 }, breaks: 'Code that leaves out the first number of the sorted half.', catches: ['Leaves out the first number of the sorted half', 'Gives the place in sorted order, not in the list'] },
    { name: 'The smallest at the end of four', in: { nums: [4, 9, 20, 1], target: 1 }, breaks: 'Code that searches as if the list were sorted throughout.', catches: ['Searches as if the list were sorted throughout', 'Takes a left half of one number for unsorted', 'Gives the place in sorted order, not in the list'] },
    { name: 'The smallest at the end of eight', in: { nums: [10, 12, 15, 21, 28, 33, 40, 2], target: 2 }, breaks: 'Code that gives the place in sorted order, not in the list.', catches: ['Searches as if the list were sorted throughout', 'Takes a left half of one number for unsorted', 'Gives the place in sorted order, not in the list'] },
    { name: 'Turned by one, found at the end', in: { nums: [42, 3, 8, 19], target: 19 }, breaks: 'Code that leaves out the first number of the sorted half.', catches: ['Leaves out the first number of the sorted half', 'Gives the place in sorted order, not in the list'] },
    { name: 'Not turned at all', in: { nums: [3, 6, 8, 15, 22], target: 6 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Larger than all', in: { nums: [12, 18, 2, 7], target: 40 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Smallest and largest values', in: { nums: [0, 1000000, -1000000, -5], target: 1000000 }, breaks: 'Code that gives the place in sorted order, not in the list.', catches: ['Gives the place in sorted order, not in the list'] },
    { name: 'The smallest number behind the drop', in: { nums: [7, 9, -1000000, 3], target: -1000000 }, breaks: 'Code that looks for the drop and leaves out the very number behind it.', catches: ['Searches as if the list were sorted throughout', 'Gives the place in sorted order, not in the list'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that searches as if the list were sorted throughout.', catches: ['Searches as if the list were sorted throughout', 'Gives the place in sorted order, not in the list'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that searches as if the list were sorted throughout.', catches: ['Searches as if the list were sorted throughout', 'Gives the place in sorted order, not in the list'] },
  ],
  random(r, n = r.int(0, 10)) {
    let x = r.int(-9, 5)
    const sorted = r.list(n, () => (x += r.int(1, n > 10 ? 10 : 4))), cut = n ? r.int(0, n - 1) : 0
    return { nums: [...sorted.slice(cut), ...sorted.slice(0, cut)], target: n && r.chance(0.7) ? r.pick(sorted) : r.int(-10, 30) }
  },
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => 2 * ((i + (n >> 1)) % n)), target: 2 * (n >> 1) - 2 }),

  approaches: [
    {
      id: 'look-at-each',
      name: 'Look at each number',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every number may have to be looked at, and for a missing one all of them are.',
      idea: ['Go through the list from the first place to the last and compare each number with the wanted one. The order plays no part, so the drop does not disturb.'],
      right: 'No place is left out. If the number is on the belt, the walk meets it, and because all numbers are different there is only one place to report.',
      use: 'For short lists, and as a check while you write the faster version, where mistakes are easy to make.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        yield { at: 'walk', say: nums.length ? `Look for ${target}, starting at place 0.` : 'The belt is empty.', vars: { target }, nums: { cells: nums } }
        for (let i = 0; i < nums.length; i++) {
          const hit = nums[i] === target
          yield { at: hit ? ['walk', 'found'] : 'walk', say: hit ? `Place ${i} holds ${target}. That is the answer.` : `Place ${i} holds ${nums[i]}, not ${target}. The rest is still open.`, vars: { target, i }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), [hit ? 'good' : 'now']: [i] } } }
          if (hit) return i
        }
        yield { at: 'none', say: `${target} is nowhere on the belt. The answer is -1.`, vars: { target }, nums: { cells: nums, tone: { gone: range(0, nums.length) } } }
        return -1
      },
      code: {
        python: `
def find_on_belt(nums, target):
    for i, x in enumerate(nums):            #@ walk
        if x == target:                     #@ walk
            return i                        #@ found
    return -1                               #@ none
`,
        js: `
function findOnBelt(nums, target) {
  for (let i = 0; i < nums.length; i++) {   //@ walk
    if (nums[i] === target) {               //@ walk
      return i;                             //@ found
    }
  }
  return -1;                                //@ none
}
`,
        java: `
class Solution {
  static int findOnBelt(int[] nums, int target) {
    for (int i = 0; i < nums.length; i++) { //@ walk
      if (nums[i] == target) {              //@ walk
        return i;                           //@ found
      }
    }
    return -1;                              //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findOnBelt(const vector<int>& nums, int target) {
  for (int i = 0; i < (int)nums.size(); i++) {   //@ walk
    if (nums[i] == target) {                //@ walk
      return i;                             //@ found
    }
  }
  return -1;                                //@ none
}
`,
      },
    },
    {
      id: 'drop-first',
      name: 'Find the drop, then search one part',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Two searches one after the other, each with about log n looks. For 100,000 numbers that is 34 at most.',
      idea: [
        'First find the smallest number, by halving. Compare the number in the middle with the last one of the list: if it is larger, the drop comes after the middle. If not, the smallest number is at the middle or before it.',
        'Now the list is two sorted parts. All numbers of the second part are at most as large as the last number, all of the first part are larger. So one comparison tells which part to take, and an ordinary binary search does the rest.',
      ],
      right: 'The numbers before the drop are all larger than the last number, those from the smallest on are not. So the comparison with the last number says “not yet” up to the drop and “yes” from then on, and halving finds the first yes. After that both parts are sorted without exception, which is all that a binary search needs.',
      use: 'When you want steps that can be tested on their own, or when several numbers are looked up in the same list: the drop has to be found only once.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length, last = nums[n - 1]
        if (!n) { yield { at: 'begin', say: 'The belt is empty, so there is neither a drop nor a number to find.', vars: { target }, nums: { cells: nums } }; yield { at: 'none', say: 'The answer is -1.', vars: { target }, nums: { cells: nums } }; return -1 }
        let lo = 0, hi = n - 1
        const draw = (at, say, vars, more = {}) => ({ at, say, vars: { target, lo, hi, ...vars }, nums: { cells: nums, ...more } })
        yield draw('begin', `First find the smallest number. It can be anywhere from place 0 to ${hi}. The last number, ${last}, is the one to compare with.`, {}, { at: { lo, hi }, tone: { pair: [n - 1] } })
        while (lo < hi) {
          const middle = (lo + hi) >> 1, x = nums[middle], after = x > last
          if (after) lo = middle + 1; else hi = middle
          yield draw(after ? 'after' : 'before', after ? `${x} is larger than ${last}, so it stands before the drop. The smallest number comes later: lo moves to ${lo}.` : `${x} is not larger than ${last}, so there is no drop between them. The smallest is at place ${middle} or before it: hi moves to ${hi}.`, { middle }, { at: { lo, middle, hi }, tone: { now: [middle], pair: middle === n - 1 ? [] : [n - 1], gone: outside(lo, hi, n - 1).filter((i) => i !== middle) } })
        }
        const start = lo, second = target <= last
        lo = second ? start : 0; hi = second ? n - 1 : start - 1
        yield draw(['part', second ? 'from-there' : 'up-to-there'], `The smallest number is ${nums[start]}, at place ${start}. ${target} is ${second ? `at most ${last}, so it can only be from place ${start} on` : start ? `larger than ${last}, so it can only be before place ${start}` : `larger than ${last}, the largest of all`}.`, { start }, { at: { start }, tone: { kept: second ? range(start, n) : range(0, start) } })
        while (lo <= hi) {
          const middle = (lo + hi) >> 1, x = nums[middle], hit = x === target, less = x < target
          if (!hit) { if (less) lo = middle + 1; else hi = middle - 1 }
          yield draw(hit ? 'found' : less ? 'small' : 'large', hit ? `Place ${middle} holds ${target}. That is the answer.` : `Search in this part: ${x} in the middle is too ${less ? 'small' : 'large'}. Go on ${less ? 'to its right' : 'to its left'}.`, { start, middle }, { at: { lo, middle, hi: hi < 0 ? null : hi }, tone: { [hit ? 'good' : 'now']: [middle], gone: outside(lo, hi, n).filter((i) => i !== middle) } })
          if (hit) return middle
        }
        yield draw('none', `No place is left in this part, and the other one cannot hold ${target}. The answer is -1.`, { start }, { tone: { gone: range(0, n) } })
        return -1
      },
      code: {
        python: `
def find_on_belt(nums, target):
    lo, hi = 0, len(nums) - 1               #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        if nums[middle] > nums[-1]:
            lo = middle + 1                 #@ after
        else:
            hi = middle                     #@ before
    start = lo                              #@ part
    if nums and target <= nums[-1]:         #@ part
        lo, hi = start, len(nums) - 1       #@ from-there
    else:
        lo, hi = 0, start - 1               #@ up-to-there
    while lo <= hi:
        middle = (lo + hi) // 2
        if nums[middle] == target:
            return middle                   #@ found
        if nums[middle] < target:
            lo = middle + 1                 #@ small
        else:
            hi = middle - 1                 #@ large
    return -1                               #@ none
`,
        js: `
function findOnBelt(nums, target) {
  const last = nums[nums.length - 1];
  let lo = 0, hi = nums.length - 1;         //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] > last) lo = middle + 1;   //@ after
    else hi = middle;                       //@ before
  }
  const start = lo;                         //@ part
  if (target <= last) hi = nums.length - 1; //@ part from-there
  else { lo = 0; hi = start - 1; }          //@ up-to-there
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) return middle;   //@ found
    if (nums[middle] < target) lo = middle + 1;   //@ small
    else hi = middle - 1;                   //@ large
  }
  return -1;                                //@ none
}
`,
        java: `
class Solution {
  static int findOnBelt(int[] nums, int target) {
    if (nums.length == 0) return -1;
    int last = nums[nums.length - 1];
    int lo = 0, hi = nums.length - 1;       //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (nums[middle] > last) lo = middle + 1;   //@ after
      else hi = middle;                     //@ before
    }
    int start = lo;                         //@ part
    if (target <= last) hi = nums.length - 1;     //@ part from-there
    else { lo = 0; hi = start - 1; }        //@ up-to-there
    while (lo <= hi) {
      int middle = (lo + hi) / 2;
      if (nums[middle] == target) return middle;  //@ found
      if (nums[middle] < target) lo = middle + 1; //@ small
      else hi = middle - 1;                 //@ large
    }
    return -1;                              //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findOnBelt(const vector<int>& nums, int target) {
  if (nums.empty()) return -1;
  int n = nums.size(), last = nums.back();
  int lo = 0, hi = n - 1;                   //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (nums[middle] > last) lo = middle + 1;     //@ after
    else hi = middle;                       //@ before
  }
  int start = lo;                           //@ part
  if (target <= last) hi = n - 1;           //@ part from-there
  else { lo = 0; hi = start - 1; }          //@ up-to-there
  while (lo <= hi) {
    int middle = (lo + hi) / 2;
    if (nums[middle] == target) return middle;    //@ found
    if (nums[middle] < target) lo = middle + 1;   //@ small
    else hi = middle - 1;                   //@ large
  }
  return -1;                                //@ none
}
`,
      },
    },
    {
      id: 'sorted-half',
      name: 'Ask which half is sorted',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One search, and each round halves what is left: at most 17 rounds for 100,000 numbers, with a few comparisons in each.',
      idea: [
        'Look at the middle. There is at most one drop, so at least one of the two halves has none and is sorted. The left half is sorted when its first number is not larger than the middle one.',
        'For a sorted half the two ends tell everything: if `target` lies between them, it is in this half or nowhere, and the other half goes. If it does not, this half goes.',
      ],
      right: 'A sorted half contains exactly the numbers of the list that lie between its ends. So when `target` lies in that range, it cannot be in the other half, and when it does not, it cannot be in this one. Either way the half that is dropped cannot hold it. What is left is again a list with at most one drop, so the same argument works in the next round.',
      use: 'For a single search. One loop is enough, and the list may or may not be turned.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length
        let lo = 0, hi = n - 1
        yield { at: 'begin', say: n ? `${target} can be anywhere from place 0 to ${hi}.` : 'The belt is empty, so no place is left from the start.', vars: { target, lo, hi }, nums: { cells: nums, at: n ? { lo, hi } : {} } }
        while (lo <= hi) {
          const middle = (lo + hi) >> 1, x = nums[middle]
          const draw = (at, say, more) => ({ at, say, vars: { target, lo, hi, middle }, nums: { cells: nums, at: { lo, middle, hi }, ...more, tone: { gone: outside(lo, hi, n), now: [middle], ...more.tone } } })
          if (x === target) { yield draw('found', `The middle of what is left is place ${middle}, and ${target} stands there. That is the answer.`, { tone: { now: [], good: [middle] } }); return middle }
          const left = nums[lo] <= x, a = left ? lo : middle, b = left ? middle : hi
          yield draw(left ? 'left' : 'right', left ? `${x} in the middle is not ${target}. ${lo === middle ? `Left of it nothing is left, so that side counts as sorted.` : `The left half starts with ${nums[lo]} and ends with ${x}, so it rises without a drop.`}` : `${x} in the middle is not ${target}. The left half starts with ${nums[lo]}, which is larger, so the drop is there. The right half is sorted.`, { span: { sorted: [a, b, 'kept'] } })
          const inside = left ? nums[lo] <= target && target < x : x < target && target <= nums[hi]
          const goLeft = left === inside, was = { lo, hi }
          if (goLeft) hi = middle - 1; else lo = middle + 1
          const gone = goLeft ? range(middle, was.hi + 1) : range(was.lo, middle + 1)
          yield { at: goLeft ? 'go-left' : 'go-right', say: `${target} is ${inside ? '' : 'not '}between ${nums[a]} and ${nums[b]}. ${inside ? 'So it can only be in the sorted half' : 'So it is not in the sorted half'}. ${gone.length === 1 ? 'One place goes' : `${gone.length} places go`}, ${goLeft ? `hi moves to ${hi}` : `lo moves to ${lo}`}.`, vars: { target, lo, hi, middle }, nums: { cells: nums, tone: { gone: outside(was.lo, was.hi, n), bad: gone } } }
        }
        yield { at: 'none', say: `The ends have crossed. ${target} is not on the belt, the answer is -1.`, vars: { target, lo, hi }, nums: { cells: nums, tone: { gone: range(0, n) } } }
        return -1
      },
      code: {
        python: `
def find_on_belt(nums, target):
    lo, hi = 0, len(nums) - 1                       #@ begin
    while lo <= hi:
        middle = (lo + hi) // 2
        if nums[middle] == target:
            return middle                           #@ found
        if nums[lo] <= nums[middle]:                #@ left
            inside = nums[lo] <= target < nums[middle]   #@ left
        else:
            inside = not nums[middle] < target <= nums[hi]   #@ right
        if inside:
            hi = middle - 1                         #@ go-left
        else:
            lo = middle + 1                         #@ go-right
    return -1                                       #@ none
`,
        js: `
function findOnBelt(nums, target) {
  let lo = 0, hi = nums.length - 1;                 //@ begin
  while (lo <= hi) {
    const middle = (lo + hi) >> 1, x = nums[middle];
    if (x === target) return middle;                //@ found
    let goLeft;
    if (nums[lo] <= x) goLeft = nums[lo] <= target && target < x;   //@ left
    else goLeft = !(x < target && target <= nums[hi]);              //@ right
    if (goLeft) hi = middle - 1;                    //@ go-left
    else lo = middle + 1;                           //@ go-right
  }
  return -1;                                        //@ none
}
`,
        java: `
class Solution {
  static int findOnBelt(int[] nums, int target) {
    int lo = 0, hi = nums.length - 1;               //@ begin
    while (lo <= hi) {
      int middle = (lo + hi) / 2, x = nums[middle];
      if (x == target) return middle;               //@ found
      boolean goLeft;
      if (nums[lo] <= x) goLeft = nums[lo] <= target && target < x;   //@ left
      else goLeft = !(x < target && target <= nums[hi]);              //@ right
      if (goLeft) hi = middle - 1;                  //@ go-left
      else lo = middle + 1;                         //@ go-right
    }
    return -1;                                      //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findOnBelt(const vector<int>& nums, int target) {
  int lo = 0, hi = (int)nums.size() - 1;            //@ begin
  while (lo <= hi) {
    int middle = (lo + hi) / 2, x = nums[middle];
    if (x == target) return middle;                 //@ found
    bool goLeft;
    if (nums[lo] <= x) goLeft = nums[lo] <= target && target < x;   //@ left
    else goLeft = !(x < target && target <= nums[hi]);              //@ right
    if (goLeft) hi = middle - 1;                    //@ go-left
    else lo = middle + 1;                           //@ go-right
  }
  return -1;                                        //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Searches as if the list were sorted throughout',
      js: `
function findOnBelt(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) return middle;
    if (nums[middle] < target) lo = middle + 1; else hi = middle - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Leaves out the first number of the sorted half',
      js: `
function findOnBelt(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1, x = nums[middle];
    if (x === target) return middle;
    const goLeft = nums[lo] <= x ? nums[lo] < target && target < x : !(x < target && target < nums[hi]);
    if (goLeft) hi = middle - 1; else lo = middle + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Takes a left half of one number for unsorted',
      js: `
function findOnBelt(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1, x = nums[middle];
    if (x === target) return middle;
    const goLeft = nums[lo] < x ? nums[lo] <= target && target < x : !(x < target && target <= nums[hi]);
    if (goLeft) hi = middle - 1; else lo = middle + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Gives the place in sorted order, not in the list',
      js: `
function findOnBelt(nums, target) {
  return [...nums].sort((a, b) => a - b).indexOf(target);
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the end of the sorted half', text: 'The wanted number may be the first or the last one of the sorted half. The outer end has to be compared with `<=`, only the middle was ruled out before.', wrong: 'Leaves out the first number of the sorted half', shows: { nums: [5, 7, 9, 1], target: 5 } },
    { title: 'Forgetting that the left half can be one number', text: 'With two places left, the middle is the left end itself. `nums[lo] < nums[middle]` is false then, although a single number is sorted. It has to be `<=`.', wrong: 'Takes a left half of one number for unsorted', shows: { nums: [8, 3], target: 3 } },
    { title: 'Sorting or turning the list back first', text: 'Both take more steps than walking through once, and the places change. The place in the list as it is was asked for.', wrong: 'Gives the place in sorted order, not in the list', shows: { nums: [6, 9, 2], target: 6 } },
    { title: 'Counting on a drop', text: 'If the list was not turned, there is none. Comparing with the last number handles that by itself, comparing with the first number needs an extra case.' },
  ],
  questions: [
    { q: 'What changes if numbers may occur twice?', a: 'Then the first, the middle and the last number can all be equal, and nobody can tell which half is sorted. You can only step in by one place at such a point, and in the worst case that makes n steps.' },
    { q: 'How do I find by how many places the list was turned?', a: 'That is the place of the smallest number, the first half of the second solution. The list was turned to the right by as many places as numbers stand before the smallest one.' },
    { q: 'Is one search better than two?', a: 'It saves about half of the looks, which hardly matters: 17 or 34. Take the one you can write without a mistake.' },
    { q: 'Why compare with the last number and not with the first?', a: 'In a list that was not turned, every number is larger than the first and none is larger than the last. So the comparison with the last number leads to place 0, which is right, and no special case is needed.' },
  ],
}
