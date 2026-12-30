const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const bits = (x, width) => x.toString(2).padStart(width, '0')

export default {
  rank: 54,
  title: 'The one missing number',
  also: ['missing number', 'find the missing number from 0 to n', 'missing number in array'],
  level: 'easy',
  tags: ['maths', 'bit tricks', 'hash set'],
  topics: ['arrays', 'hash-tables'],
  about: 'A list holds all numbers from 0 to n except one, in any order. Name the one that is missing.',

  task: [
    'The seats of a small theatre are numbered from 0 to n. At the exit every guest hands in the seat number, and one is missing. `nums` holds the n numbers that came back, in any order.',
    'Return the missing one. No number comes twice. The missing one can also be the first, 0, or the last, n.',
  ],
  call: {
    name: 'findMissing',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: 0, max: 100000, least: 1, upTo: 100000, most: 9 } },
    gives: 'int',
    valid({ nums }) {
      const far = nums.find((x) => x > nums.length)
      if (far !== undefined) return `Numbers: with ${nums.length} numbers the largest possible one is ${nums.length}, not ${far}.`
      if (new Set(nums).size !== nums.length) return 'Numbers: each number may come only once.'
    },
  },
  examples: [
    { in: { nums: [5, 2, 0, 6, 1, 4] }, out: 3, why: 'There are 6 numbers, so all from 0 to 6 should be there. Only the 3 is not.' },
    { in: { nums: [1, 0, 2] }, out: 3, why: '3 numbers, so 0 to 3. Inside the list there is no gap, the last number is missing.' },
    { in: { nums: [2, 1, 3] }, out: 0, why: 'The 0 belongs to the numbers too, and here it is the one that is missing.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'Searching the whole list for each number can take 10 billion comparisons.' },
    { is: 'The numbers are all from 0 to n without one', so: 'Their sum reaches 5 billion. That is too much for 32 bits.', met: ({ nums }) => nums.length === 100000 },
  ],
  hints: [
    'How large does the list have to be if nothing were missing? The length tells you n.',
    'With a set you can ask for each number from 0 to n whether it is there. Is there something you can work out without storing anything?',
    'You know what all numbers from 0 to n add up to. How much is the list short of it?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, all: { type: 'row', label: 'numbers that should be there', index: false } },
    *steps({ nums }) {
      const n = nums.length, whole = range(0, n + 1)
      yield { say: 'You get 6 numbers in any order. None of them comes twice.', nums: { cells: nums }, all: { cells: whole.map(() => '') } }
      yield { say: 'With 6 numbers n is 6. All numbers from 0 to 6 should be there. That would be 7.', nums: { cells: nums }, all: { cells: whole } }
      yield { say: '5 stands beside 2. That is no gap, the order does not matter.', nums: { cells: nums, tone: { bad: [0, 1] } }, all: { cells: whole } }
      yield { say: '0, 1, 2, 4, 5 and 6 are in the list. The 3 is not.', nums: { cells: nums, tone: { kept: range(0, n) } }, all: { cells: whole, tone: { kept: [0, 1, 2, 4, 5, 6], now: [3] } } }
      yield { say: 'Asked for is this number: 3. There is always exactly one.', nums: { cells: nums }, all: { cells: whole, tone: { good: [3] } } }
    },
  },
  cases: [
    { name: 'Only the 0', in: { nums: [0] } },
    { name: 'Only the 1', in: { nums: [1] } },
    { name: 'In order, the last one is missing', in: { nums: [0, 1, 2, 3, 4] } },
    { name: 'In order, the first one is missing', in: { nums: [1, 2, 3, 4, 5] } },
    { name: 'Backwards, a gap in the middle', in: { nums: [6, 5, 4, 2, 1, 0] } },
    { name: 'The gap is right after the 0', in: { nums: [3, 0, 2, 4] } },
    { name: 'The gap is right before the end', in: { nums: [0, 3, 1, 5, 2] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const out = r.int(0, n)
    return { nums: r.shuffle(range(0, n + 1).filter((x) => x !== out)) }
  },
  worst: (n) => ({ nums: range(0, n).reverse() }),

  approaches: [
    {
      id: 'search-each',
      name: 'Search the list for each number',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Up to n + 1 searches, and each may have to walk through the whole list.',
      idea: 'Go through the numbers that should be there: 0, 1, 2 and so on up to n. Search the list for each of them. The first one that is not found is the answer.',
      right: 'Every number from 0 to n is asked for, and the missing one is the only one whose search can fail. So the search that fails names it.',
      use: 'For a few numbers, when you do not want to store anything and do not mind the time.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        const n = nums.length, found = []
        for (let x = 0; x <= n; x++) {
          const at = nums.indexOf(x)
          yield at < 0
            ? { at: ['search', 'found'], say: `Search for ${x}: all ${n} places are looked at, and it is not there. ${x} is missing.`, vars: { x }, nums: { cells: nums, tone: { bad: range(0, n) } } }
            : { at: 'search', say: `Search for ${x}: it stands at place ${at}, after ${at + 1} ${at ? 'looks' : 'look'}.`, vars: { x }, nums: { cells: nums, tone: { gone: range(0, at), kept: found, now: [at] } } }
          if (at < 0) return x
          found.push(at)
        }
      },
      code: {
        python: `
def find_missing(nums):
    for x in range(len(nums) + 1):      #@ search
        if x not in nums:               #@ search
            return x                    #@ found
    return -1
`,
        js: `
function findMissing(nums) {
  for (let x = 0; x <= nums.length; x++) {    //@ search
    if (!nums.includes(x)) return x;          //@ search found
  }
  return -1;
}
`,
        java: `
class Solution {
  static int findMissing(int[] nums) {
    for (int x = 0; x <= nums.length; x++) {    //@ search
      if (!contains(nums, x)) return x;         //@ search found
    }
    return -1;
  }

  static boolean contains(int[] nums, int x) {
    for (int number : nums) {
      if (number == x) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int findMissing(const vector<int>& nums) {
  int n = nums.size();
  for (int x = 0; x <= n; x++) {                               //@ search
    bool there = find(nums.begin(), nums.end(), x) != nums.end();   //@ search
    if (!there) return x;                                      //@ found
  }
  return -1;
}
`,
      },
    },
    {
      id: 'set',
      name: 'Put all numbers into a set',
      time: 'O(n)', space: 'O(n)',
      cost: 'n numbers go into the set, then at most n + 1 lookups follow. Each of them takes one step on average.',
      idea: 'The search was slow because the list is in no order. Put all numbers into a hash set first. After that, one step tells whether a number is there, so asking for 0, 1, 2 and so on is quick.',
      right: 'The set holds exactly the numbers of the list. The missing number is the only one from 0 to n that is not among them, so it is the first question with the answer no.',
      use: 'When more than one number may be missing, or when some may come twice. Both do no harm here.',
      views: { nums: { type: 'row', label: 'nums' }, there: { type: 'set', label: 'there' } },
      *steps({ nums }) {
        const there = new Set()
        for (const [i, x] of nums.entries()) {
          there.add(x)
          yield { at: 'collect', say: `Put the ${x} into the set.`, vars: {}, nums: { cells: nums, at: { i }, tone: { kept: range(0, i), now: [i] } }, there: { cells: there, tone: { now: [x] } } }
        }
        for (let x = 0; x <= nums.length; x++) {
          const yes = there.has(x)
          yield { at: yes ? 'ask' : ['ask', 'found'], say: yes ? `Is ${x} in the set? Yes.` : `Is ${x} in the set? No. ${x} is the missing number.`, vars: { x }, nums: { cells: nums }, there: { cells: there, tone: { kept: range(0, x), ...(yes ? { now: [x] } : {}) } } }
          if (!yes) return x
        }
      },
      code: {
        python: `
def find_missing(nums):
    there = set(nums)                   #@ collect
    for x in range(len(nums) + 1):
        if x not in there:              #@ ask
            return x                    #@ found
    return -1
`,
        js: `
function findMissing(nums) {
  const there = new Set(nums);                //@ collect
  for (let x = 0; x <= nums.length; x++) {
    if (!there.has(x)) return x;              //@ ask found
  }
  return -1;
}
`,
        java: `
import java.util.*;

class Solution {
  static int findMissing(int[] nums) {
    Set<Integer> there = new HashSet<>();
    for (int number : nums) there.add(number);  //@ collect
    for (int x = 0; x <= nums.length; x++) {
      if (!there.contains(x)) return x;         //@ ask found
    }
    return -1;
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int findMissing(const vector<int>& nums) {
  unordered_set<int> there(nums.begin(), nums.end());   //@ collect
  for (int x = 0; x <= (int)nums.size(); x++) {
    if (!there.count(x)) return x;                      //@ ask found
  }
  return -1;
}
`,
      },
    },
    {
      id: 'cancel-out',
      name: 'Let pairs cancel out with XOR',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk with two XOR operations per place, and one number that is remembered.',
      idea: [
        'XOR compares two numbers bit by bit: equal bits give 0, different bits give 1. So a number XOR itself is 0, and a number XOR 0 stays what it is. The order does not matter.',
        'Join all numbers from 0 to n and all numbers of the list with XOR. Every number that is there takes part twice and cancels itself out. The missing one takes part only once, so it is what remains.',
      ],
      right: 'Because the order does not matter, you can think of equal numbers as standing side by side. Each such pair is 0 and changes nothing. After all pairs are gone, a single number is left, the one that has no partner in the list.',
      use: 'When sums could get too large for the number type. XOR never grows beyond the bits that are there.',
      views: { nums: { type: 'row', label: 'nums' }, rest: { type: 'row', label: 'what remains, as bits', index: false } },
      *steps({ nums }) {
        const n = nums.length, width = n.toString(2).length
        let rest = n
        yield { at: 'begin', say: `Begin with n = ${n}, because the places only go up to ${n - 1}. What remains on the way has no meaning, only the last value does.`, vars: { rest }, nums: { cells: nums }, rest: { cells: bits(rest, width) } }
        for (let i = 0; i < n; i++) {
          const old = rest
          rest ^= i ^ nums[i]
          yield { at: 'join', say: i === nums[i] ? `Place ${i} holds the ${i} itself. The two cancel each other out at once, ${rest} remains.` : `Join place ${i} and its number ${nums[i]}: ${old} XOR ${i} XOR ${nums[i]} = ${rest}.`, vars: { i, rest }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), now: [i] } }, rest: { cells: bits(rest, width), tone: { now: range(0, width).filter((b) => bits(old, width)[b] !== bits(rest, width)[b]) } } }
        }
        yield { at: 'end', say: `Everything that was there twice is gone. ${rest} came only once, so it is missing in the list.`, vars: { rest }, nums: { cells: nums }, rest: { cells: bits(rest, width), tone: { good: range(0, width) } } }
        return rest
      },
      code: {
        python: `
def find_missing(nums):
    rest = len(nums)                 #@ begin
    for i, number in enumerate(nums):
        rest ^= i ^ number           #@ join
    return rest                      #@ end
`,
        js: `
function findMissing(nums) {
  let rest = nums.length;                 //@ begin
  for (let i = 0; i < nums.length; i++) {
    rest ^= i ^ nums[i];                  //@ join
  }
  return rest;                            //@ end
}
`,
        java: `
class Solution {
  static int findMissing(int[] nums) {
    int rest = nums.length;               //@ begin
    for (int i = 0; i < nums.length; i++) {
      rest ^= i ^ nums[i];                //@ join
    }
    return rest;                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findMissing(const vector<int>& nums) {
  int n = nums.size(), rest = n;          //@ begin
  for (int i = 0; i < n; i++) {
    rest ^= i ^ nums[i];                  //@ join
  }
  return rest;                            //@ end
}
`,
      },
    },
    {
      id: 'compare-sums',
      name: 'Compare with the full sum',
      time: 'O(n)', space: 'O(1)',
      cost: 'One subtraction per number. The full sum comes from a formula, not from a loop.',
      idea: [
        'If nothing were missing, the numbers would add up to 0 + 1 + 2 + … + n. The list is short of this sum by exactly the missing number.',
        'The full sum needs no loop. Put the smallest and the largest number together, the second smallest and the second largest, and so on: every pair makes n. That gives n · (n + 1) / 2.',
      ],
      right: 'The full sum and the sum of the list are made of the same numbers, except that one is not in the list. Take away everything that is there, and what is left must be this one number.',
      use: 'The first choice for one missing number. Use a 64-bit number for the sum, it grows fast.',
      views: { nums: { type: 'row', label: 'nums' }, left: { type: 'row', label: 'what is left of the full sum', index: false } },
      *steps({ nums }) {
        const n = nums.length, trail = [(n * (n + 1)) / 2]
        yield { at: 'full', say: `n is ${n}. All numbers from 0 to ${n} add up to ${n} · ${n + 1} / 2 = ${trail[0]}.`, vars: { left: trail[0] }, nums: { cells: nums }, left: { cells: trail, tone: { now: [0] } } }
        for (let i = 0; i < n; i++) {
          const old = trail[i]
          trail.push(old - nums[i])
          yield { at: 'take', say: `${nums[i]} is there. Take it off: ${old} − ${nums[i]} = ${trail[i + 1]}.`, vars: { i, left: trail[i + 1] }, nums: { cells: nums, at: { i }, tone: { gone: range(0, i), now: [i] } }, left: { cells: trail, tone: { gone: range(0, i + 1), now: [i + 1] } } }
        }
        yield { at: 'end', say: `The list is used up and ${trail[n]} is left over. That is the number nobody handed in.`, vars: { left: trail[n] }, nums: { cells: nums }, left: { cells: trail, tone: { gone: range(0, n), good: [n] } } }
        return trail[n]
      },
      code: {
        python: `
def find_missing(nums):
    n = len(nums)
    left = n * (n + 1) // 2      #@ full
    for number in nums:
        left -= number           #@ take
    return left                  #@ end
`,
        js: `
function findMissing(nums) {
  const n = nums.length;
  let left = n * (n + 1) / 2;    //@ full
  for (const number of nums) {
    left -= number;              //@ take
  }
  return left;                   //@ end
}
`,
        java: `
class Solution {
  static int findMissing(int[] nums) {
    long n = nums.length;
    long left = n * (n + 1) / 2;    //@ full
    for (int number : nums) {
      left -= number;               //@ take
    }
    return (int) left;              //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int findMissing(const vector<int>& nums) {
  long long n = nums.size();
  long long left = n * (n + 1) / 2;    //@ full
  for (int number : nums) {
    left -= number;                    //@ take
  }
  return left;                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only for a gap between two numbers',
      js: `
function findMissing(nums) {
  const inOrder = [...nums].sort((a, b) => a - b);
  for (let i = 1; i < inOrder.length; i++) {
    if (inOrder[i] !== inOrder[i - 1] + 1) return inOrder[i] - 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Takes the largest number of the list for n',
      js: `
function findMissing(nums) {
  const n = Math.max(...nums);
  return n * (n + 1) / 2 - nums.reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Relies on the list being in order',
      js: `
function findMissing(nums) {
  for (let i = 0; i < nums.length; i++) if (nums[i] !== i) return i;
  return nums.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the two ends', text: 'If 0 or n is missing, there is no gap between two numbers of the list. Both ends have to be checked too.', wrong: 'Looks only for a gap between two numbers', shows: { nums: [2, 1, 3] } },
    { title: 'Reading n from the largest number', text: 'The largest number may be the missing one. The length of the list always tells n.', wrong: 'Takes the largest number of the list for n', shows: { nums: [1, 0, 2] } },
    { title: 'Comparing number and place without sorting', text: '`nums[i] !== i` says something only in a sorted list. Here the numbers come in any order.', wrong: 'Relies on the list being in order', shows: { nums: [1, 0, 3] } },
    { title: 'Letting the sum run over', text: 'For 100,000 numbers `n * (n + 1)` is 10 billion. In Java and C++ that needs a `long`, and `n` must be one before the multiplication.' },
  ],
  questions: [
    { q: 'Where does n · (n + 1) / 2 come from?', a: 'Write 0 to n in a row and once more backwards below it. Each column adds up to n, and there are n + 1 columns. That is twice the sum, so half of it is the sum.' },
    { q: 'Is XOR better than the sum?', a: 'It is just as fast and never needs more bits than the numbers themselves have. The sum is easier to read. With 64-bit numbers both are safe.' },
    { q: 'What if two numbers are missing?', a: 'One sum is not enough for two unknown numbers. With a set you find both. Without extra memory you can also compare the sums of the squares and solve two equations.' },
    { q: 'What if the numbers go from 1 to n?', a: 'The 0 adds nothing to a sum, so the formula stays the same. Only n changes: the list then has n − 1 numbers.' },
  ],
  related: ['value-that-fills-more-than-half', 'pair-with-given-sum'],
}
