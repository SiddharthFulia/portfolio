const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export default {
  rank: 19,
  title: 'Does any value occur twice',
  known: ['element distinctness problem'],
  also: ['find a duplicate', 'contains duplicate', 'are all values different', 'check for duplicates in an array'],
  level: 'easy',
  sections: ['arrays'],
  tags: ['hash set', 'sorting'],
  topics: ['hash-tables', 'arrays', 'sorting'],
  about: 'Say whether at least one value stands in a list more than once, without comparing all pairs.',

  task: [
    'At a party every guest thinks of a whole number and writes it on a slip. Did two of them think of the same one? The slips are the list `nums`. Find out whether some value stands in it at two places or more.',
    'Return `true` if there is such a value, and `false` if all numbers are different. A list with a single number has no repeat.',
  ],
  call: {
    name: 'hasRepeat',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000000, max: 1000000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'bool',
  },
  examples: [
    { in: { nums: [5, 9, 2, 7, 4, 9, 3] }, out: true, why: 'The 9 stands at place 1 and again at place 5.' },
    { in: { nums: [6, 1, 8, 3] }, out: false, why: 'Four numbers, and all four are different.' },
    { in: { nums: [4, -4, 40] }, out: false, why: '4 and -4 are two different values, and so are 4 and 40.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: '100,000 numbers form 5 billion pairs. Comparing them all takes far too long.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'Too many possible values to keep one tick box for each of them.' },
  ],
  hints: [
    'You hold the next number in your hand. What would you have to know about all the numbers before it?',
    'Equal numbers may stand far apart. What could you do with the list so that they stand side by side?',
    'Or leave the list as it is and keep a collection of what went by, one that can tell at once whether it holds a value.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      yield { say: `${nums.length} guests have handed in their slips, in any order.`, nums: { cells: nums } }
      yield { say: 'Does some number come twice? The two slips may be far apart.', nums: { cells: nums } }
      yield { say: '2 and 3 are nearly the same, but only nearly. That is no repeat.', nums: { cells: nums, tone: { bad: [2, 6] } } }
      yield { say: 'The 9 at place 1 and the 9 at place 5 are equal. That is a repeat.', nums: { cells: nums, tone: { good: [1, 5] } } }
      yield { say: 'Asked for is only yes or no, not the value and not the places. Here the answer is true.', nums: { cells: nums, tone: { good: [1, 5] } } }
    },
  },
  cases: [
    { name: 'One number', in: { nums: [7] } },
    { name: 'Two equal numbers', in: { nums: [3, 3] } },
    { name: 'Two different numbers', in: { nums: [3, 8] } },
    { name: 'First and last are equal', in: { nums: [6, 2, 9, 4, 6] } },
    { name: 'The same with a minus sign', in: { nums: [-2, 5, 2, -5] } },
    { name: 'All the same', in: { nums: [0, 0, 0, 0] } },
    { name: 'Smallest and largest', in: { nums: [1000000000, 0, -1000000000, 999999999, 1000000000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ nums: r.ints(n, -Math.max(15, 3 * n), Math.max(15, 3 * n)) }),
  worst: (n) => ({ nums: range(0, n).map((i) => (i * 7919) % 1000003) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'With n numbers there are n · (n − 1) / 2 pairs. When all numbers differ, each of these pairs is looked at.',
      idea: 'Hold the first number and compare it with all numbers to its right. If none is equal, hold the second one, and so on. The first two equal numbers end the search with yes. If 10,000 numbers are all different, that takes 49,995,000 comparisons.',
      right: 'Two equal numbers stand at two places. When the outer loop holds the left one, the inner loop runs over everything to its right and must meet the other one. If both loops end, every pair has been seen and none was equal.',
      use: 'Good for a few dozen numbers, or when there is no room for anything beside the list.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], later = range(i + 1, nums.length), copy = later.find((j) => nums[j] === x), others = later.filter((j) => copy === undefined || j < copy)
          const draw = (at, say, js) => ({ at, say, vars: js.length === 1 ? { i, j: js[0] } : { i }, nums: { cells: nums, at: js.length === 1 ? { i, j: js[0] } : { i }, tone: { gone: range(0, i), now: [i], bad: js } } })
          const them = (js) => (js.length > 5 ? `the next ${js.length} numbers` : spoken(js.map((j) => nums[j]))), none = (js) => (js.length > 2 ? 'none is equal' : js.length > 1 ? 'neither is equal' : 'not equal')
          if (!i) {
            // The first two comparisons one by one, after that all of the same number together
            yield draw('hold', `Hold the first number, ${x}, and compare it with all to its right.`, [])
            for (const j of others.slice(0, 2)) yield draw('compare', `${nums[j]} is not equal to ${x}.`, [j])
            const rest = others.slice(2)
            if (rest.length) yield draw('compare', `The same with ${them(rest)}: ${none(rest)}.`, rest)
          } else if (later.length) yield draw(others.length ? ['hold', 'compare'] : 'hold', `${nums[i - 1]} has no copy to its right, so it is done. Hold ${x}${others.length ? ` and compare it with ${them(others)}: ${none(others)}` : ' next'}.`, others)
          if (copy === undefined) continue
          yield { at: ['compare', 'found'], say: `${nums[i]} at place ${i} and ${nums[copy]} at place ${copy} are equal. One repeat is enough, so the answer is true.`, vars: { i, j: copy }, nums: { cells: nums, at: { i, j: copy }, tone: { gone: range(0, i), good: [i, copy] } } }
          return true
        }
        yield { at: 'none', say: 'Every pair has been compared and no two were equal. The answer is false.', nums: { cells: nums, tone: { gone: range(0, nums.length) } } }
        return false
      },
      code: {
        python: `
def has_repeat(nums):
    for i in range(len(nums)):              #@ hold
        for j in range(i + 1, len(nums)):   #@ compare
            if nums[i] == nums[j]:          #@ compare
                return True                 #@ found
    return False                            #@ none
`,
        js: `
function hasRepeat(nums) {
  for (let i = 0; i < nums.length; i++) {          //@ hold
    for (let j = i + 1; j < nums.length; j++) {    //@ compare
      if (nums[i] === nums[j]) return true;        //@ found
    }
  }
  return false;                                    //@ none
}
`,
        java: `
class Solution {
  static boolean hasRepeat(int[] nums) {
    for (int i = 0; i < nums.length; i++) {          //@ hold
      for (int j = i + 1; j < nums.length; j++) {    //@ compare
        if (nums[i] == nums[j]) return true;         //@ found
      }
    }
    return false;                                    //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool hasRepeat(const vector<int>& nums) {
  int n = nums.size();
  for (int i = 0; i < n; i++) {               //@ hold
    for (int j = i + 1; j < n; j++) {         //@ compare
      if (nums[i] == nums[j]) return true;    //@ found
    }
  }
  return false;                               //@ none
}
`,
      },
    },
    {
      id: 'sort-first',
      name: 'Sort, then look at neighbours',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Nearly all the time goes into sorting. The walk over the neighbours takes n − 1 comparisons. The memory is a copy, so that the list you were given stays as it is.',
      idea: [
        'Copies are hard to find because they can stand anywhere. Put the numbers in order, and equal ones have no choice but to stand side by side.',
        'After that it is enough to compare each number with the one before it.',
      ],
      right: 'In a sorted list nothing can stand between two equal numbers except more of the same: a smaller one belongs before both, a larger one after both. So if a value occurs twice, some number is equal to its left neighbour.',
      use: 'When the list is sorted already, or may be changed: then no extra memory is needed beside what sorting takes.',
      views: { sorted: { type: 'row', label: 'sorted' } },
      *steps({ nums }) {
        yield { at: 'sort', say: 'This is a copy of the list, still in its old order.', sorted: { cells: nums } }
        const sorted = [...nums].sort((a, b) => a - b)
        yield { at: 'sort', say: 'Sort it. Equal numbers, if there are any, now stand side by side.', sorted: { cells: sorted } }
        for (let i = 1; i < sorted.length; i++) {
          const equal = sorted[i] === sorted[i - 1]
          yield { at: equal ? ['compare', 'found'] : 'compare', say: equal ? `${sorted[i]} is equal to its left neighbour. That is a repeat, the answer is true.` : `${sorted[i]} is larger than ${sorted[i - 1]}, and nothing smaller comes after it. So ${sorted[i - 1]} has no copy.`, vars: { i }, sorted: { cells: sorted, at: { i }, tone: { gone: range(0, i - 1), ...(equal ? { good: [i - 1, i] } : { now: [i], bad: [i - 1] }) } } }
          if (equal) return true
        }
        yield { at: 'none', say: 'No number is equal to its left neighbour, so all are different. The answer is false.', sorted: { cells: sorted, tone: { gone: range(0, nums.length) } } }
        return false
      },
      code: {
        python: `
def has_repeat(nums):
    in_order = sorted(nums)                    #@ sort
    for i in range(1, len(in_order)):
        if in_order[i] == in_order[i - 1]:     #@ compare
            return True                        #@ found
    return False                               #@ none
`,
        js: `
function hasRepeat(nums) {
  const sorted = [...nums].sort((a, b) => a - b);    //@ sort
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1]) {               //@ compare
      return true;                                   //@ found
    }
  }
  return false;                                      //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasRepeat(int[] nums) {
    int[] sorted = nums.clone();                     //@ sort
    Arrays.sort(sorted);                             //@ sort
    for (int i = 1; i < sorted.length; i++) {
      if (sorted[i] == sorted[i - 1]) {              //@ compare
        return true;                                 //@ found
      }
    }
    return false;                                    //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool hasRepeat(const vector<int>& nums) {
  vector<int> sorted = nums;                         //@ sort
  sort(sorted.begin(), sorted.end());                //@ sort
  for (int i = 1; i < (int)sorted.size(); i++) {
    if (sorted[i] == sorted[i - 1]) {                //@ compare
      return true;                                   //@ found
    }
  }
  return false;                                      //@ none
}
`,
      },
    },
    {
      id: 'set-of-seen',
      name: 'Keep a set of what went by',
      time: 'O(n)', space: 'O(n)',
      cost: 'One lookup and one entry per number, each of which takes the same short time on average, however full the set is. If all numbers differ, the set ends up holding all of them.',
      idea: [
        'Walk through the list once and ask for each number only this: did it go by before? Searching the earlier part of the list for it would be slow again.',
        'A hash set answers that in one step, because it works out from the number itself where to look. If the number is in the set, you are done. If not, put it in and go on.',
      ],
      right: 'When the walk stands at a number, the set holds exactly the numbers to its left. So the second copy of a value always finds the first one, and a number that is found has been there before. The walk stops at the earliest second copy in the list.',
      use: 'The usual choice. It also works while the numbers are still coming in, one after the other, because it never needs the ones that follow.',
      views: { nums: { type: 'row', label: 'nums' }, seen: { type: 'set', label: 'seen' } },
      *steps({ nums }) {
        const seen = new Set()
        yield { at: 'begin', say: 'No slip has been read yet, so the set is empty.', nums: { cells: nums }, seen: { cells: seen } }
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i], known = seen.has(x)
          const before = nums.indexOf(x)
          // Asking and putting in are two steps for the first number, one for all others
          if (known || !i) yield { at: known ? ['look', 'found'] : 'look', say: known ? `Is ${x} in the set? Yes, it went by at place ${before}. ${i > 2 ? `One look into the set, not one at each of the ${i} numbers before it. ` : ''}The answer is true.` : `Is ${x} in the set? No, so this is the first ${x}.`, vars: { x }, nums: { cells: nums, at: { x: i }, tone: { kept: range(0, i), ...(known ? { good: [before, i] } : { now: [i] }) } }, seen: { cells: seen, tone: { good: known ? [x] : [] } } }
          if (known) return true
          seen.add(x)
          yield { at: i ? ['look', 'add'] : 'add', say: i ? `Is ${x} in the set? No. Put it in${i === 1 ? `, so that a later ${x} will be noticed` : ''}.` : `Put ${x} in, so that a later ${x} will be noticed.`, vars: { x }, nums: { cells: nums, at: { x: i }, tone: i ? { kept: range(0, i), now: [i] } : { kept: [0] } }, seen: { cells: seen, tone: { now: [x] } } }
        }
        yield { at: 'none', say: 'The list is through, and no number was in the set when its turn came. The answer is false.', nums: { cells: nums, tone: { kept: range(0, nums.length) } }, seen: { cells: seen } }
        return false
      },
      code: {
        python: `
def has_repeat(nums):
    seen = set()          #@ begin
    for x in nums:
        if x in seen:     #@ look
            return True   #@ found
        seen.add(x)       #@ add
    return False          #@ none
`,
        js: `
function hasRepeat(nums) {
  const seen = new Set();          //@ begin
  for (const x of nums) {
    if (seen.has(x)) {             //@ look
      return true;                 //@ found
    }
    seen.add(x);                   //@ add
  }
  return false;                    //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean hasRepeat(int[] nums) {
    Set<Integer> seen = new HashSet<>();    //@ begin
    for (int x : nums) {
      if (seen.contains(x)) {               //@ look
        return true;                        //@ found
      }
      seen.add(x);                          //@ add
    }
    return false;                           //@ none
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool hasRepeat(const vector<int>& nums) {
  unordered_set<int> seen;         //@ begin
  for (int x : nums) {
    if (seen.count(x)) {           //@ look
      return true;                 //@ found
    }
    seen.insert(x);                //@ add
  }
  return false;                    //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares neighbours without sorting',
      js: `
function hasRepeat(nums) {
  for (let i = 1; i < nums.length; i++) if (nums[i] === nums[i - 1]) return true;
  return false;
}
`,
    },
    {
      name: 'Says no as soon as one pair differs',
      js: `
function hasRepeat(nums) {
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[i] === nums[j]) return true;
      else return false;
    }
  }
  return false;
}
`,
    },
    {
      name: 'Puts the number in before looking for it',
      js: `
function hasRepeat(nums) {
  const seen = new Set();
  for (const x of nums) {
    seen.add(x);
    if (seen.has(x)) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Looks only for a copy of the first number',
      js: `
function hasRepeat(nums) {
  return nums.indexOf(nums[0], 1) > 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing neighbours in an unsorted list', text: 'Equal numbers stand side by side only after sorting. Before that, a copy can hide anywhere behind other numbers.', wrong: 'Compares neighbours without sorting', shows: { nums: [8, 1, 8] } },
    { title: 'Saying no too early', text: 'One pair that differs proves nothing. `return false` belongs behind the loops, where all pairs have been compared, not into an `else` inside them.', wrong: 'Says no as soon as one pair differs', shows: { nums: [3, 6, 6] } },
    { title: 'Adding first and asking afterwards', text: 'If the number goes into the set before the lookup, the lookup finds the number itself, and every list seems to have a repeat.', wrong: 'Puts the number in before looking for it', shows: { nums: [1, 2] } },
    { title: 'Sorting a list that somebody else still needs', text: 'Sorting in place changes the order for everybody who uses the same list. Sort a copy, unless the task allows the change.' },
  ],
  questions: [
    { q: 'Is there a one-line solution?', a: 'Yes: build a set from the whole list and compare the sizes. If the set is smaller, something was repeated. It always reads the entire list, while the walk stops at the first repeat.' },
    { q: 'How do I find out which value is repeated?', a: 'Return the number instead of `true` at the moment it is found in the set. To list all repeated values, keep going and collect them in a second set, so that a value with three copies is listed once.' },
    { q: 'Can it be done without extra memory?', a: 'Nearly: sort the list in place and compare neighbours. That needs O(n log n) time instead of O(n), and the old order is lost. In Python and JavaScript the sorting itself still takes memory that grows with the list.' },
    { q: 'What if only copies that are close together count?', a: 'Keep only the last k numbers in the set: after a new one has gone in, take out the one exactly k places before it. The lookup stays the same.' },
    { q: 'Why is a lookup in a set not a search?', a: 'The set works out a shelf number from the value and looks only on that shelf. As long as the shelves hold about one value each, it does not matter how many values there are in all.' },
  ],
  related: ['pair-with-given-sum', 'longest-stretch-without-repeats'],
}
