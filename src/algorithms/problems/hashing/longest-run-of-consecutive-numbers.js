const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, what = 'number') => `${n} ${what}${n === 1 ? '' : 's'}`
const run = (from, n) => (n < 5 ? range(from, from + n).join(', ') : `${from} to ${from + n - 1}`)

export default {
  rank: 99,
  title: 'Longest run of consecutive numbers',
  also: ['longest consecutive sequence', 'longest streak of numbers', 'longest consecutive elements'],
  level: 'medium',
  sections: ['arrays'],
  tags: ['hash set', 'sorting'],
  topics: ['hash-tables', 'sorting'],
  about: 'From a pile of unsorted numbers, find how many can be laid in a row without a gap, such as 4, 5, 6, 7.',

  task: [
    'Think of a pile of cards with whole numbers on them, given as the list `nums`. You want to lay some of them in a row so that each card is exactly one higher than the card before.',
    'Return how many cards the longest such row has. It does not matter where the cards lie in the pile. Two cards with the same number cannot both be used in a row. For an empty pile the answer is 0.',
  ],
  call: {
    name: 'longestRun',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { nums: [14, 3, 15, 4, 4, 16, 5, 6] }, out: 4, why: 'The row 3, 4, 5, 6 has four cards. 14, 15, 16 has only three, and the second 4 is of no use.' },
    { in: { nums: [9, 2, 11, 8, 10] }, out: 4, why: 'The row is 8, 9, 10, 11. The 2 is too far away to join.' },
    { in: { nums: [1, 30, -1, 0] }, out: 3, why: 'Below 0 it goes on in the same way: -1, 0, 1.' },
    { in: { nums: [7, 7, 7] }, out: 1, why: 'Three equal cards still make a row of only one.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Sorting is quick enough. But it can also be done with a few lookups per number.' },
    { is: 'Each number between -1,000,000,000 and 1,000,000,000', so: 'The numbers can lie far apart. Counting through all values from the smallest to the largest takes too long.' },
  ],
  hints: [
    'With the cards in order, the rows can be read off. What do you do when the next card is one higher, the same, or further away?',
    'Without sorting: which question do you ask again and again while you build a row? What answers it in one step?',
    'It is a waste to count the same row from each of its cards. How can you tell that a card is the first of its row?',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, tone = {}) => ({ say, nums: { cells: nums, tone } })
      yield draw('You get a pile of numbers in any order.')
      yield draw('14, 15 and 16 can be laid in a row, each one higher than the one before. They need not lie side by side in the pile.', { pair: [0, 2, 5] })
      yield draw('14, 15, 16 and 6 are no row: from 6 to 14 there is a gap.', { pair: [0, 2, 5], bad: [7] })
      yield draw('The second 4 does not help. After a 4 comes a 5, not another 4.', { bad: [4] })
      yield draw('3, 4, 5 and 6 make the longest row.', { good: [1, 3, 6, 7] })
      yield draw('Asked for is how many cards it has: 4.', { good: [1, 3, 6, 7] })
    },
  },
  cases: [
    { name: 'No numbers', in: { nums: [] } },
    { name: 'One number', in: { nums: [12] } },
    { name: 'No two belong together', in: { nums: [40, 10, 30, 20] } },
    { name: 'A double number in the longest row', in: { nums: [5, 6, 5, 7, 6] } },
    { name: 'Longest row at the top', in: { nums: [1, 2, 50, 52, 51] } },
    { name: 'From 98 to 101', in: { nums: [101, 98, 100, 99, 1] } },
    { name: 'All below 0', in: { nums: [-3, -5, -4, -9] } },
    { name: 'Smallest and largest', in: { nums: [1000000000, -1000000000, 999999999, -999999998, -999999999] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 10)) {
    const from = r.pick([0, 5, -6, 95])
    return { nums: r.ints(n, from, from + n + 4) }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => (i * 7919) % n) }),

  approaches: [
    {
      id: 'search-the-next',
      name: 'Search the pile for each next number',
      time: 'O(n³)', space: 'O(1)',
      cost: 'Each of the n cards starts a row, a row can have n cards, and for each of them the whole pile is searched. When all numbers form one row, that is all three at once.',
      idea: [
        'Take a card and look through the pile for the number that is one higher. If it is there, look for the one after it, until a number is missing.',
        'Do this with every card as the first one and remember the longest row.',
      ],
      right: 'The longest row begins with some card. When it is the turn of that card, all following numbers are in the pile, so the search runs on to the end of the row. No other card can give more, because every row that is counted really exists.',
      use: 'Only for a handful of numbers, or to check a faster solution.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        let best = 0
        for (let i = 0; i < nums.length; i++) {
          let length = 1
          while (nums.includes(nums[i] + length)) length++
          const places = range(0, length).map((k) => (k ? nums.indexOf(nums[i] + k) : i))
          const more = length > best
          yield { at: 'start', say: `Start a row with the ${nums[i]} at place ${i}. Is there a ${nums[i] + 1} in the pile?`, vars: { x: nums[i], best }, nums: { cells: nums, at: { x: i }, tone: { now: [i] } } }
          best = Math.max(best, length)
          yield { at: length === 1 ? ['next', 'best'] : ['next', 'longer', 'best'], say: length === 1 ? `No. ${nums[i]} stays alone${more ? ', and a row of 1 is the best so far.' : `, the best is still ${best}.`}` : `Yes, and on it goes: ${run(nums[i], length)}. There is no ${nums[i] + length}. ${more ? `A row of ${length}, the best so far.` : `The best is still ${best}.`}`, vars: { x: nums[i], length, best }, nums: { cells: nums, at: { x: i }, tone: { [more ? 'good' : 'pair']: places } } }
        }
        yield { at: 'end', say: nums.length ? `Every card had its turn. The longest row has ${count(best, 'card')}.` : 'The pile is empty, so the answer is 0.', vars: { best }, nums: { cells: nums } }
        return best
      },
      code: {
        python: `
def longest_run(nums):
    best = 0
    for x in nums:                      #@ start
        length = 1                      #@ start
        while x + length in nums:       #@ next
            length += 1                 #@ longer
        best = max(best, length)        #@ best
    return best                         #@ end
`,
        js: `
function longestRun(nums) {
  let best = 0;
  for (const x of nums) {                  //@ start
    let length = 1;                        //@ start
    while (nums.includes(x + length)) {    //@ next
      length++;                            //@ longer
    }
    best = Math.max(best, length);         //@ best
  }
  return best;                             //@ end
}
`,
        java: `
class Solution {
  static boolean contains(int[] nums, int wanted) {
    for (int x : nums) if (x == wanted) return true;
    return false;
  }

  static int longestRun(int[] nums) {
    int best = 0;
    for (int x : nums) {                       //@ start
      int length = 1;                          //@ start
      while (contains(nums, x + length)) {     //@ next
        length++;                              //@ longer
      }
      best = Math.max(best, length);           //@ best
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRun(const vector<int>& nums) {
  int best = 0;
  for (int x : nums) {                                                //@ start
    int length = 1;                                                   //@ start
    while (find(nums.begin(), nums.end(), x + length) != nums.end()) {   //@ next
      length++;                                                       //@ longer
    }
    best = max(best, length);                                         //@ best
  }
  return best;                                                        //@ end
}
`,
      },
    },
    {
      id: 'sort-and-count',
      name: 'Sort, then count on',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes nearly all the time, one walk over the sorted copy the rest.',
      idea: [
        'Lay the cards in order. Now each row stands together, and one walk is enough.',
        'Compare each number with the one before it. One higher: the row grows. Equal: a second copy, step over it. Anything else: there is a gap, and a new row begins.',
      ],
      right: 'After sorting, the next higher number can only come right behind the copies of the current one. If something larger stands there instead, the number is not in the pile, and no row can cross that gap. So the walk counts each row in full, from its lowest card to its highest.',
      use: 'Short and quick enough for nearly everything. If the numbers are sorted already, it needs only the walk.',
      views: { sorted: { type: 'row', label: 'sorted' } },
      *steps({ nums }) {
        const sorted = [...nums].sort((a, b) => a - b)
        yield { at: 'sort', say: nums.length ? 'Sort a copy of the numbers. Rows without a gap now stand together.' : 'The pile is empty, so there is nothing to sort.', sorted: { cells: sorted } }
        let best = 0, length = 0, from = 0
        for (let i = 0; i < sorted.length; i++) {
          const x = sorted[i], before = sorted[i - 1]
          if (i && x === before) {
            yield { at: 'same', say: `Another ${x}. It neither helps nor breaks the row, so step over it. The length stays ${length}.`, vars: { length, best }, sorted: { cells: sorted, at: { i }, span: { row: [from, i] }, tone: { gone: [...range(0, from), i] } } }
            continue
          }
          const grows = i > 0 && x === before + 1
          if (!grows) from = i
          length = grows ? length + 1 : 1
          const more = length > best
          best = Math.max(best, length)
          yield { at: [grows ? 'grow' : 'fresh', 'best'], say: grows ? `${x} is one more than ${before}. The row has ${count(length, 'card')}${more ? ', the most so far.' : `, the best stays ${best}.`}` : i ? `From ${before} to ${x} there is a gap. A new row begins with ${x}.` : `The first row begins with ${x}.`, vars: { length, best }, sorted: { cells: sorted, at: { i }, span: { row: [from, i] }, tone: { gone: range(0, from), [more ? 'good' : 'now']: [i] } } }
        }
        yield { at: 'end', say: `The walk is over. The longest row had ${count(best, 'card')}.`, vars: { best }, sorted: { cells: sorted } }
        return best
      },
      code: {
        python: `
def longest_run(nums):
    in_order = sorted(nums)                         #@ sort
    best = length = 0
    for i, x in enumerate(in_order):
        if i > 0 and x == in_order[i - 1]:          #@ same
            continue                                #@ same
        if i > 0 and x == in_order[i - 1] + 1:
            length += 1                             #@ grow
        else:
            length = 1                              #@ fresh
        best = max(best, length)                    #@ best
    return best                                     #@ end
`,
        js: `
function longestRun(nums) {
  const sorted = [...nums].sort((a, b) => a - b);              //@ sort
  let best = 0, length = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] === sorted[i - 1]) continue;        //@ same
    if (i > 0 && sorted[i] === sorted[i - 1] + 1) length++;    //@ grow
    else length = 1;                                           //@ fresh
    best = Math.max(best, length);                             //@ best
  }
  return best;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRun(int[] nums) {
    int[] sorted = nums.clone();
    Arrays.sort(sorted);                                       //@ sort
    int best = 0, length = 0;
    for (int i = 0; i < sorted.length; i++) {
      if (i > 0 && sorted[i] == sorted[i - 1]) continue;       //@ same
      if (i > 0 && sorted[i] == sorted[i - 1] + 1) length++;   //@ grow
      else length = 1;                                         //@ fresh
      best = Math.max(best, length);                           //@ best
    }
    return best;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRun(const vector<int>& nums) {
  vector<int> sorted = nums;
  sort(sorted.begin(), sorted.end());                          //@ sort
  int best = 0, length = 0;
  for (int i = 0; i < (int)sorted.size(); i++) {
    if (i > 0 && sorted[i] == sorted[i - 1]) continue;         //@ same
    if (i > 0 && sorted[i] == sorted[i - 1] + 1) length++;     //@ grow
    else length = 1;                                           //@ fresh
    best = max(best, length);                                  //@ best
  }
  return best;                                                 //@ end
}
`,
      },
    },
    {
      id: 'first-of-a-row',
      name: 'A set, and count only from the first card',
      time: 'O(n)', space: 'O(n)',
      cost: 'One lookup per card asks whether it is the first of its row. The counting loop runs only for first cards, so over the whole pile it touches each number once more. That makes about 2n lookups.',
      idea: [
        'Put all numbers into a hash set. Whether the next number exists is then one lookup and no longer a search.',
        'That alone is not enough: counting the same long row again from each of its cards would still be slow. So look one step down first. If `x - 1` is in the set, some lower card begins this row, and `x` can be left alone. Count up only from cards without a lower neighbour.',
      ],
      right: 'Every row has exactly one lowest card, and its lower neighbour is missing. So each row is counted once, from its true beginning, and in full. The cards that are skipped belong to rows that are counted from another card, so nothing gets lost.',
      use: 'When linear time is asked for, or when the numbers are in a set anyway.',
      views: { numbers: { type: 'set', label: 'numbers in the set' } },
      *steps({ nums }) {
        const set = new Set(nums), done = []
        yield { at: 'set', say: !nums.length ? 'The set is empty.' : set.size < nums.length ? `Put all ${nums.length} numbers into a set. Copies disappear by themselves, ${count(set.size)} remain${set.size === 1 ? 's' : ''}.` : `Put all ${count(nums.length)} into a set.`, vars: { best: 0 }, numbers: { cells: set } }
        let best = 0
        for (const x of set) {
          if (set.has(x - 1)) {
            yield { at: 'skip', say: `${x} is not the first of its row, because ${x - 1} is in the set. Leave it.`, vars: { x, best }, numbers: { cells: set, tone: { kept: done, pair: [x - 1], now: [x] } } }
            continue
          }
          yield { at: 'first', say: `${x - 1} is not in the set, so a row begins with ${x}. Count from here.`, vars: { x, length: 1, best }, numbers: { cells: set, tone: { kept: done, now: [x] } } }
          let length = 1
          while (set.has(x + length)) {
            length++
            yield { at: 'count', say: `${x + length - 1} is there as well. The row has ${count(length, 'card')}.`, vars: { x, length, best }, numbers: { cells: set, tone: { kept: done, good: range(x, x + length) } } }
          }
          const more = length > best, old = best
          best = Math.max(best, length)
          done.push(...range(x, x + length))
          yield { at: 'best', say: `${x + length} is missing, the row ends with ${count(length, 'card')}. ${more ? (old ? `That is more than ${old}, the best is ${length} now.` : `The best is ${length}.`) : `The best stays ${best}.`}`, vars: { x, length, best }, numbers: { cells: set, tone: { kept: done, good: range(x, x + length) } } }
        }
        yield { at: 'end', say: `Each row was counted once, from its first card. The longest has ${count(best, 'card')}.`, vars: { best }, numbers: { cells: set } }
        return best
      },
      code: {
        python: `
def longest_run(nums):
    numbers = set(nums)                    #@ set
    best = 0                               #@ set
    for x in numbers:
        if x - 1 in numbers:               #@ skip
            continue                       #@ skip
        length = 1                         #@ first
        while x + length in numbers:       #@ count
            length += 1                    #@ count
        best = max(best, length)           #@ best
    return best                            #@ end
`,
        js: `
function longestRun(nums) {
  const numbers = new Set(nums);           //@ set
  let best = 0;                            //@ set
  for (const x of numbers) {
    if (numbers.has(x - 1)) continue;      //@ skip
    let length = 1;                        //@ first
    while (numbers.has(x + length)) {      //@ count
      length++;                            //@ count
    }
    best = Math.max(best, length);         //@ best
  }
  return best;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRun(int[] nums) {
    Set<Integer> numbers = new HashSet<>();     //@ set
    for (int x : nums) numbers.add(x);          //@ set
    int best = 0;
    for (int x : numbers) {
      if (numbers.contains(x - 1)) continue;    //@ skip
      int length = 1;                           //@ first
      while (numbers.contains(x + length)) {    //@ count
        length++;                               //@ count
      }
      best = Math.max(best, length);            //@ best
    }
    return best;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int longestRun(const vector<int>& nums) {
  unordered_set<int> numbers(nums.begin(), nums.end());   //@ set
  int best = 0;                                 //@ set
  for (int x : numbers) {
    if (numbers.count(x - 1)) continue;         //@ skip
    int length = 1;                             //@ first
    while (numbers.count(x + length)) {         //@ count
      length++;                                 //@ count
    }
    best = max(best, length);                   //@ best
  }
  return best;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins a new row at a number that comes twice',
      js: `
function longestRun(nums) {
  if (!nums.length) return 0;
  nums.sort((a, b) => a - b);
  let best = 1, length = 1;
  for (let i = 1; i < nums.length; i++) {
    length = nums[i] === nums[i - 1] + 1 ? length + 1 : 1;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the row at the end of the sorted list',
      js: `
function longestRun(nums) {
  if (!nums.length) return 0;
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  let best = 1, length = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) length++;
    else { best = Math.max(best, length); length = 1; }
  }
  return best;
}
`,
    },
    {
      name: 'Counts only neighbours in the given order',
      js: `
function longestRun(nums) {
  let best = 0, length = 0;
  for (let i = 0; i < nums.length; i++) {
    length = i > 0 && nums[i] === nums[i - 1] + 1 ? length + 1 : 1;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Sorts the numbers as if they were words',
      js: `
function longestRun(nums) {
  const sorted = [...new Set(nums)].sort();
  let best = 0, length = 0;
  for (let i = 0; i < sorted.length; i++) {
    length = i > 0 && sorted[i] === sorted[i - 1] + 1 ? length + 1 : 1;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Breaking the row at a double number', text: 'In sorted order equal numbers stand side by side: 3, 4, 4, 5. The second 4 is not one higher than the first, but it is no gap either. Step over it instead of starting again at 1.', wrong: 'Begins a new row at a number that comes twice', shows: { nums: [3, 5, 4, 4] } },
    { title: 'Forgetting the last row', text: 'If the best length is only updated when a gap is found, the row that ends with the largest number is never compared. Update it at every step, or once more after the loop.', wrong: 'Forgets the row at the end of the sorted list', shows: { nums: [1, 7, 6, 8] } },
    { title: 'Counting from every card', text: 'With the set but without the look at `x - 1` the answer is still right. But for 100,000 numbers in one row it counts 5 billion steps. The check for the first card is what makes the method linear.' },
    { title: 'Sorting numbers as words', text: 'In JavaScript `sort()` without a function compares as text, and then 10 and 11 come before 8 and 9. Give it `(a, b) => a - b`.', wrong: 'Sorts the numbers as if they were words', shows: { nums: [9, 10, 8] } },
  ],
  questions: [
    { q: 'Why is it linear, although there is a loop inside a loop?', a: 'The inner loop runs only when a row begins, and it walks through exactly the cards of that row. Rows do not share cards, so all inner loops together walk through each number at most once.' },
    { q: 'How do I get the numbers of the row and not only its length?', a: 'Remember the first card `x` whenever the best length grows. The row is then `x`, `x + 1` and so on, as many as the length says.' },
    { q: 'What if numbers keep coming in and I need the answer after each one?', a: 'Keep a map that holds, for the two ends of every row, how long the row is. A new number joins the row that ends just below it with the one that begins just above it, and only the two outer ends have to be updated.' },
    { q: 'Is the set really faster than sorting?', a: 'In theory yes. In practice sorting 100,000 plain numbers takes a few milliseconds, and a set has to jump around in memory. Measure before you choose for speed alone.' },
  ],
  related: ['does-a-value-occur-twice', 'longest-increasing-subsequence', 'merge-overlapping-intervals'],
}
