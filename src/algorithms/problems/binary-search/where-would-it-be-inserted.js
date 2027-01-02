const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 110,
  title: 'Where would it be inserted',
  known: ['lower bound', 'insertion point'],
  also: ['search insert position', 'first number not smaller than x'],
  level: 'easy',
  sections: ['search-trees'],
  tags: ['binary search'],
  topics: ['searching', 'arrays'],
  about: 'Find the place at which a new number has to be put into a sorted list so that the list stays sorted.',

  task: [
    'Books stand on a shelf, sorted by height from left to right. `nums` holds their heights in millimetres, and several books may be equally high. A new book of height `target` arrives.',
    'Return the place, counted from 0, at which it has to be put so that the row stays sorted. If books of the same height are there already, it goes in front of the first of them.',
  ],
  call: {
    name: 'placeFor',
    takes: {
      nums: { type: 'int[]', label: 'Heights in order', min: 0, max: 1000000, least: 0, upTo: 100000, most: 10 },
      target: { type: 'int', label: 'Height of the new book', min: 0, max: 1000000 },
    },
    gives: 'int',
    valid: ({ nums }) => nums.some((x, i) => i && x < nums[i - 1]) ? 'Heights in order: no book may be lower than the one before it.' : undefined,
  },
  examples: [
    { in: { nums: [120, 150, 180, 180, 180, 210, 240, 300], target: 180 }, out: 2, why: 'Three books of 180 mm are there. The new one goes in front of them, at place 2.' },
    { in: { nums: [140, 170, 205], target: 160 }, out: 1, why: 'It is higher than the first book and lower than the second.' },
    { in: { nums: [110, 130], target: 250 }, out: 2, why: 'Higher than all others, so it goes behind the last book. Place 2 does not exist yet.' },
  ],
  limits: [
    { is: '0 to 100,000 books', so: 'Looking along the shelf takes up to 100,000 steps, halving 17. An empty shelf gives place 0.' },
    { is: 'Heights from 0 to 1,000,000, equal ones allowed', so: 'A search that stops at any equal book is wrong. The first one of them counts.' },
  ],
  hints: [
    'Which books stand in front of the new one afterwards? Say it with one comparison.',
    'The place is the number of books that are lower than the new one. All lower ones stand together at the left end.',
    'So one question, “is this book lower?”, is answered yes up to some place and no from there on. Look for the first no, by halving.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums, target }) {
      const draw = (say, more = {}) => ({ say, vars: { target }, nums: { cells: nums, ...more } })
      yield draw('A shelf with eight books, sorted by height. A new one of 180 mm arrives.')
      yield draw('Two books are lower. They stay in front of it.', { tone: { kept: [0, 1] } })
      yield draw('Six books are not lower. They move one place to the right to make room.', { tone: { kept: [0, 1], pair: range(2, 8) } })
      yield draw('The new book goes in front of the three that are just as high.', { at: { place: 2 }, tone: { kept: [0, 1], good: [2, 3, 4] } })
      yield draw('So the answer is place 2, which is also the number of lower books.', { at: { place: 2 }, tone: { kept: [0, 1], good: [2] } })
    },
  },
  hidden: [
    { name: 'Empty shelf', in: { nums: [], target: 200 }, breaks: 'Code that gives -1 when no book has this height.', catches: ['Gives -1 when no book has this height'] },
    { name: 'One book, just as high', in: { nums: [90], target: 90 }, breaks: 'Code that puts it behind the books of the same height.', catches: ['Puts it behind the books of the same height'] },
    { name: 'One book, lower', in: { nums: [90], target: 91 }, breaks: 'Code that never answers with the place behind the last book.', catches: ['Gives -1 when no book has this height', 'Never answers with the place behind the last book'] },
    { name: 'Lower than all', in: { nums: [100, 120, 140, 160], target: 50 }, breaks: 'Code that gives -1 when no book has this height.', catches: ['Gives -1 when no book has this height'] },
    { name: 'All just as high', in: { nums: [75, 75, 75, 75, 75], target: 75 }, breaks: 'Code that stops at any book of the same height.', catches: ['Puts it behind the books of the same height', 'Stops at any book of the same height'] },
    { name: 'Equal ones at the end', in: { nums: [10, 60, 60, 60, 60], target: 60 }, breaks: 'Code that stops at any book of the same height, or that puts it behind the books of the same height.', catches: ['Puts it behind the books of the same height', 'Stops at any book of the same height'] },
    { name: 'Between two groups', in: { nums: [20, 20, 40, 40, 40, 40, 40], target: 30 }, breaks: 'Code that gives -1 when no book has this height.', catches: ['Gives -1 when no book has this height'] },
    { name: 'In front of the last one', in: { nums: [15, 25, 35, 45, 55, 65, 75], target: 70 }, breaks: 'Code that gives -1 when no book has this height.', catches: ['Gives -1 when no book has this height'] },
    { name: 'The largest height', in: { nums: [0, 999999, 1000000], target: 1000000 }, breaks: 'Code that puts it behind the books of the same height.', catches: ['Puts it behind the books of the same height'] },
    { name: 'Height 0', in: { nums: [5, 9], target: 0 }, breaks: 'A search that only begins at the second book, or that answers -1 for the place at the front.', catches: ['Gives -1 when no book has this height'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that puts it behind the books of the same height.', catches: ['Puts it behind the books of the same height'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that never answers with the place behind the last book, or that gives -1 when no book has this height.', catches: ['Gives -1 when no book has this height', 'Never answers with the place behind the last book'] },
  ],
  random(r, n = r.int(0, 10)) {
    const nums = r.ints(n, 0, n > 10 ? 1000000 : 9).sort((x, y) => x - y)
    return { nums, target: n && r.chance(0.5) ? r.pick(nums) : r.int(0, n > 10 ? 1000000 : 10) }
  },
  worst: (n) => ({ nums: range(0, n).map((i) => 2 * i), target: 2 * n - 1 }),

  approaches: [
    {
      id: 'along-the-shelf',
      name: 'Walk until a book is not lower',
      time: 'O(n)', space: 'O(1)',
      cost: 'One comparison for each lower book, and one more. A very high book has to pass the whole shelf.',
      idea: ['Start at the left end and go on as long as the books are lower than the new one. Stop at the first that is not, or behind the last book.'],
      right: 'Everything passed is lower, so the new book belongs behind it. The book where the walk stops is not lower, and because of the order nothing behind it is lower either. So this is the only place that keeps the row sorted and lies in front of equal books.',
      use: 'For a handful of numbers. Insertion sort does the same for each number that it puts in place.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        let i = 0
        const draw = (at, say, more) => ({ at, say, vars: { target, i }, nums: { cells: nums, at: { i }, ...more } })
        yield draw('begin', nums.length ? `A book of ${target} arrives. Start at the left end.` : 'The shelf is empty.')
        while (i < nums.length && nums[i] < target) {
          i++
          yield draw('walk', `${nums[i - 1]} is lower than ${target}, so the new book goes behind it. i moves to ${i}.`, { tone: { kept: range(0, i) } })
        }
        yield draw('done', i === nums.length ? `No book is left to compare with. The place is ${i}, behind all others.` : `${nums[i] === target ? `The next book is ${target} as well, so it is not lower` : `${nums[i]} is higher than ${target}`}. The new book goes here, at place ${i}.`, { tone: { kept: range(0, i), good: i < nums.length ? [i] : [] } })
        return i
      },
      code: {
        python: `
def place_for(nums, target):
    i = 0                                   #@ begin
    while i < len(nums) and nums[i] < target:
        i += 1                              #@ walk
    return i                                #@ done
`,
        js: `
function placeFor(nums, target) {
  let i = 0;                                //@ begin
  while (i < nums.length && nums[i] < target) {
    i++;                                    //@ walk
  }
  return i;                                 //@ done
}
`,
        java: `
class Solution {
  static int placeFor(int[] nums, int target) {
    int i = 0;                              //@ begin
    while (i < nums.length && nums[i] < target) {
      i++;                                  //@ walk
    }
    return i;                               //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int placeFor(const vector<int>& nums, int target) {
  int i = 0;                                //@ begin
  while (i < (int)nums.size() && nums[i] < target) {
    i++;                                    //@ walk
  }
  return i;                                 //@ done
}
`,
      },
    },
    {
      id: 'long-strides',
      name: 'Long strides first, then shorter ones',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each stride length from the largest power of two down to 1 is tried once. For 100,000 books that is 17 tries.',
      idea: [
        'Count the lower books in blocks. Begin with the longest stride that fits on the shelf, a power of two. Look at the last book of the next block.',
        'If that book is lower than the new one, the whole block is, so step over it. If not, stay. Then halve the stride and try again, down to a stride of 1.',
      ],
      right: 'Every number is a sum of different powers of two, and the number of lower books is one too. The strides from large to small put this sum together: a stride is taken exactly when that many more books are lower. After the stride of 1, the next book is not lower, or there is none.',
      use: 'As another way to think of the same search, with a single number that only grows. The same strides find a place inside a Fenwick tree.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length
        let place = 0, step = 1
        while (step * 2 <= n) step *= 2
        const draw = (at, say, more) => ({ at, say, vars: { target, step, place }, nums: { cells: nums, ...more } })
        yield draw('begin', n ? `${n} book${n === 1 ? '' : 's'}, so the longest stride that fits is ${step}. Nobody has been counted yet.` : 'The shelf is empty. No stride fits.')
        for (; step >= 1; step >>= 1) {
          const end = place + step
          if (end > n) { yield draw('stay', `A stride of ${step} would leave the shelf. Stay at place ${place}.`, { at: { place }, tone: { kept: range(0, place) } }); continue }
          const x = nums[end - 1], go = x < target, from = place
          if (go) place = end
          yield draw(go ? 'go' : 'stay', go ? `A stride of ${step} ends with ${x}, which is lower. So ${step === 1 ? 'this book is counted' : `${step === 2 ? 'both' : `all ${step}`} are lower`}: place becomes ${place}.` : `A stride of ${step} ends with ${x}, which is ${x === target ? 'just as high and not lower' : `higher than ${target}`}. Stay at place ${place}.`,
            { span: { stride: [from, end - 1] }, tone: { kept: range(0, from), [go ? 'good' : 'bad']: [end - 1] } })
        }
        yield draw('done', `No shorter stride is left. ${place} book${place === 1 ? ' is' : 's are'} lower, so the place is ${place}.`, { at: { place }, tone: { kept: range(0, place) } })
        return place
      },
      code: {
        python: `
def place_for(nums, target):
    place, step = 0, 1                      #@ begin
    while step * 2 <= len(nums):            #@ begin
        step *= 2                           #@ begin
    while step >= 1:
        end = place + step                  #@ stay
        if end <= len(nums) and nums[end - 1] < target:   #@ stay
            place = end                     #@ go
        step //= 2
    return place                            #@ done
`,
        js: `
function placeFor(nums, target) {
  let place = 0, step = 1;                  //@ begin
  while (step * 2 <= nums.length) step *= 2;   //@ begin
  while (step >= 1) {
    const end = place + step;               //@ stay
    if (end <= nums.length && nums[end - 1] < target) {   //@ stay
      place = end;                          //@ go
    }
    step >>= 1;
  }
  return place;                             //@ done
}
`,
        java: `
class Solution {
  static int placeFor(int[] nums, int target) {
    int place = 0, step = 1;                //@ begin
    while (step * 2 <= nums.length) step *= 2;   //@ begin
    while (step >= 1) {
      int end = place + step;               //@ stay
      if (end <= nums.length && nums[end - 1] < target) {   //@ stay
        place = end;                        //@ go
      }
      step /= 2;
    }
    return place;                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int placeFor(const vector<int>& nums, int target) {
  int n = nums.size();
  int place = 0, step = 1;                  //@ begin
  while (step * 2 <= n) step *= 2;          //@ begin
  while (step >= 1) {
    int end = place + step;                 //@ stay
    if (end <= n && nums[end - 1] < target) {   //@ stay
      place = end;                          //@ go
    }
    step /= 2;
  }
  return place;                             //@ done
}
`,
      },
    },
    {
      id: 'halve-until-one',
      name: 'Halve until one place is left',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each round halves the places that are still possible. The n books leave n + 1 possible places, about 17 rounds for 100,000.',
      idea: [
        'Keep the range of places at which the new book may go: from `lo` to `hi`, both possible. At the start that is 0 to n, because behind the last book is a place as well.',
        'Look at the book in the middle. If it is lower, the place comes after it: `lo = middle + 1`. If it is not lower, the place is here or further left: `hi = middle`. When both ends meet, that is the place.',
      ],
      right: 'All books before `lo` are lower, and the book at `hi`, if there is one, is not. Both hold at the start, when there are no such books, and every round keeps them true. When `lo` and `hi` meet, everything before this place is lower and nothing from there on is. That is what the place has to fulfil.',
      use: 'As the basic form of binary search. It always gives a place, for missing and for repeated numbers, and needs no special case for an empty list.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, target }) {
        const n = nums.length
        let lo = 0, hi = n
        const draw = (at, say, vars, more) => ({ at, say, vars: { target, lo, hi, ...vars }, nums: { cells: nums, at: { lo, hi }, ...more } })
        const known = (but) => ({ kept: range(0, lo).filter((i) => i !== but), pair: range(hi, n).filter((i) => i !== but) })
        yield draw('begin', n ? `The place can be anything from 0 to ${n}. Place ${n} is behind the last book.` : 'The shelf is empty, so only place 0 is possible.')
        while (lo < hi) {
          const middle = (lo + hi) >> 1, x = nums[middle], lower = x < target
          if (lower) lo = middle + 1; else hi = middle
          const left = lo === hi ? `Only place ${lo} is left` : `Places ${lo} to ${hi} are left`
          yield draw(lower ? 'right' : 'left', `${x} in the middle is ${lower ? `lower than ${target}, so the place comes after it` : x === target ? 'just as high, so the place is here or before it' : `higher than ${target}, so the place is here or before it`}. ${left}.`, { middle }, { at: { lo, middle, hi }, tone: { ...known(middle), now: [middle] } })
        }
        yield draw('done', `${lo ? `The ${lo === 1 ? 'book' : `${lo} books`} before place ${lo} ${lo === 1 ? 'is' : 'are'} lower` : 'No book is lower'}${lo < n ? ', from there on none is' : ', and the shelf ends there'}. The answer is ${lo}.`, {}, { at: { place: lo }, tone: { kept: range(0, lo), good: lo < n ? [lo] : [], pair: range(lo + 1, n) } })
        return lo
      },
      code: {
        python: `
def place_for(nums, target):
    lo, hi = 0, len(nums)                   #@ begin
    while lo < hi:
        middle = (lo + hi) // 2
        if nums[middle] < target:
            lo = middle + 1                 #@ right
        else:
            hi = middle                     #@ left
    return lo                               #@ done
`,
        js: `
function placeFor(nums, target) {
  let lo = 0, hi = nums.length;             //@ begin
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] < target) lo = middle + 1;   //@ right
    else hi = middle;                       //@ left
  }
  return lo;                                //@ done
}
`,
        java: `
class Solution {
  static int placeFor(int[] nums, int target) {
    int lo = 0, hi = nums.length;           //@ begin
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (nums[middle] < target) lo = middle + 1; //@ right
      else hi = middle;                     //@ left
    }
    return lo;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int placeFor(const vector<int>& nums, int target) {
  int lo = 0, hi = nums.size();             //@ begin
  while (lo < hi) {
    int middle = (lo + hi) / 2;
    if (nums[middle] < target) lo = middle + 1;   //@ right
    else hi = middle;                       //@ left
  }
  return lo;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts it behind the books of the same height',
      js: `
function placeFor(nums, target) {
  let i = 0;
  while (i < nums.length && nums[i] <= target) i++;
  return i;
}
`,
    },
    {
      name: 'Gives -1 when no book has this height',
      js: `
function placeFor(nums, target) {
  return nums.indexOf(target);
}
`,
    },
    {
      name: 'Never answers with the place behind the last book',
      js: `
function placeFor(nums, target) {
  let lo = 0, hi = Math.max(0, nums.length - 1);
  while (lo < hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] < target) lo = middle + 1; else hi = middle;
  }
  return lo;
}
`,
    },
    {
      name: 'Stops at any book of the same height',
      js: `
function placeFor(nums, target) {
  let lo = 0, hi = nums.length - 1;
  while (lo <= hi) {
    const middle = (lo + hi) >> 1;
    if (nums[middle] === target) return middle;
    if (nums[middle] < target) lo = middle + 1; else hi = middle - 1;
  }
  return lo;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving out the last possible place', text: 'There is one place more than there are books. If `hi` starts at the last book, a very high book ends up in front of it.', wrong: 'Never answers with the place behind the last book', shows: { nums: [3, 6], target: 9 } },
    { title: 'Using `<=` instead of `<`', text: 'Then equal books count as lower, and the new one lands behind them. That is a sensible question too, but a different one.', wrong: 'Puts it behind the books of the same height', shows: { nums: [5, 5, 8], target: 5 } },
    { title: 'Returning at the first equal book', text: 'With repeats the middle may be any copy. Treat “just as high” like “higher” and go on.', wrong: 'Stops at any book of the same height', shows: { nums: [4, 4, 4], target: 4 } },
    { title: 'Writing `hi = middle - 1` in this form', text: 'The book in the middle may be exactly the place that is asked for. It has to stay possible as long as it is not known to be lower. With `lo = middle` on the other side the loop would never end.' },
  ],
  questions: [
    { q: 'How do I tell whether the number is already in the list?', a: 'Look at the place that comes out: if it is inside the list and `nums[place]` equals `target`, it is there, and this is its first copy. If not, it is missing.' },
    { q: 'How do I get the place behind all equal numbers?', a: 'Compare with `<=` instead of `<`. In Python the two are called `bisect_left` and `bisect_right`, in C++ `lower_bound` and `upper_bound`.' },
    { q: 'Why does the loop always end?', a: 'The middle is rounded down, so it is always smaller than `hi`. Either `lo` moves past the middle or `hi` moves down to it, and the range gets shorter in every round.' },
    { q: 'Is inserting then fast as well?', a: 'No. Finding the place takes 17 looks, but in an array everything behind it has to move by one. If you insert often, a search tree is the better choice.' },
  ],
}
