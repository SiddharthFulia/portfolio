const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 53,
  title: 'Turn a list by k places',
  known: ['cyclic shift'],
  also: ['rotate array', 'rotate array right by k', 'circular shift'],
  level: 'easy',
  sections: ['two-pointers'],
  tags: ['two pointers', 'remainders'],
  topics: ['arrays'],
  about: 'Move every number k places to the right, and let those that fall off the end come back at the front.',

  task: [
    'You get a list `nums` and a number `k`. Move every number `k` places to the right. A number that would go past the end comes in again at the front.',
    'Return the turned list. You may change the given list, and in the best solution no second list is needed. `k` can be 0 and can also be larger than the list is long.',
  ],
  call: {
    name: 'turnList',
    takes: {
      nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 9 },
      k: { type: 'int', label: 'Places', min: 0, max: 1000000000, most: 99 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [8, 3, 5, 1, 9, 6], k: 2 }, out: [9, 6, 8, 3, 5, 1], why: 'The 8 moves from place 0 to place 2. The 9 and the 6 fall off the end and come back at the front, still in this order.' },
    { in: { nums: [4, 7, 2], k: 4 }, out: [2, 4, 7], why: 'After 3 places everything is back where it was. So 4 places are the same as 1.' },
    { in: { nums: [5, 1], k: 0 }, out: [5, 1], why: 'With k = 0 nothing moves, the list stays as it is.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Moving the whole list one place at a time can take 100,000 rounds of 100,000 moves.' },
    { is: '`k` between 0 and 1,000,000,000', so: 'Only the remainder of k divided by the length matters. With an empty list there is nothing to divide by.' },
  ],
  hints: [
    'Where does the number at place `i` end up? Mind those that go past the end.',
    'The result is made of two blocks: the last k numbers, then all the others. Inside each block the order does not change.',
    'What does the list look like if you turn it around completely? The two blocks already stand on the right sides, only each of them is back to front.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' }, turned: { type: 'row', label: 'turned by 2 places' } },
    *steps({ nums, k }) {
      const n = nums.length, turned = nums.map((_, i) => nums[(i - k + n) % n])
      const draw = (say, tone, shown, mark) => ({ say, nums: { cells: nums, tone }, turned: { cells: turned.map((x, i) => (shown.includes(i) ? x : '')), tone: mark } })
      yield draw('You get a list and a number k, here 2. Every number moves 2 places to the right.', {}, [], {})
      yield draw('The 8 goes from place 0 to place 2, the 3 from place 1 to place 3.', { pair: [0, 1] }, [2, 3], { pair: [2, 3] })
      yield draw('For the 9 at place 4 there is no place 6. It comes in again at the front, at place 0.', { now: [4] }, [0, 2, 3], { now: [0] })
      yield draw('The 6 follows it to place 1. The two keep their order: 6, 9 would be wrong.', { now: [4, 5] }, [0, 1, 2, 3], { now: [0, 1] })
      yield draw('Moving to the left would give 5, 1, 9, 6, 8, 3. That is not asked for.', { bad: [2] }, [0, 1, 2, 3], {})
      yield draw('Asked for is the whole list after the move: 9, 6, 8, 3, 5, 1.', {}, range(0, 6), { good: range(0, 6) })
    },
  },
  hidden: [
    { name: 'Empty list', in: { nums: [], k: 3 }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One number', in: { nums: [7], k: 5 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Once around', in: { nums: [1, 2, 3, 4], k: 4 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One place', in: { nums: [1, 2, 3, 4, 5], k: 1 }, breaks: 'Code that turns to the left.', catches: ['Turns to the left', 'Overwrites numbers that have not moved yet'] },
    { name: 'More than half', in: { nums: [1, 2, 3, 4, 5], k: 4 }, breaks: 'Code that leaves the two blocks back to front.', catches: ['Turns to the left', 'Overwrites numbers that have not moved yet', 'Leaves the two blocks back to front'] },
    { name: 'Exactly half', in: { nums: [1, 2, 3, 4], k: 2 }, breaks: 'Code that overwrites numbers that have not moved yet.', catches: ['Overwrites numbers that have not moved yet', 'Leaves the two blocks back to front'] },
    { name: 'Many times around', in: { nums: [6, 0, -2], k: 98 }, breaks: 'Code that forgets that k may be larger than the list.', catches: ['Turns to the left', 'Forgets that k may be larger than the list', 'Overwrites numbers that have not moved yet', 'Leaves the two blocks back to front'] },
    { name: 'The largest k', in: { nums: [10, 20, 30, 40, 50, 60, 70], k: 1000000000 }, breaks: 'Code that forgets that k may be larger than the list, or that leaves the two blocks back to front.', catches: ['Turns to the left', 'Forgets that k may be larger than the list', 'Overwrites numbers that have not moved yet', 'Leaves the two blocks back to front'] },
    { name: 'Smallest and largest number', in: { nums: [-1000000, 1000000, 0], k: 1 }, breaks: 'Code that marks the places it is done with by a special number that the list can hold as well.', catches: ['Turns to the left', 'Overwrites numbers that have not moved yet'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Move one place, k times” runs out of time here in some languages.', catches: ['one-place-at-a-time: js, python', 'Turns to the left', 'Overwrites numbers that have not moved yet', 'Leaves the two blocks back to front'], near: ['one-place-at-a-time: java, cpp'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Move one place, k times” runs out of time here in some languages.', catches: ['one-place-at-a-time: js, python', 'Turns to the left', 'Overwrites numbers that have not moved yet', 'Leaves the two blocks back to front'], near: ['one-place-at-a-time: java, cpp'] },
  ],
  random: (r, n = r.int(0, 8)) => ({ nums: r.ints(n, n > 8 ? -1000 : 0, n > 8 ? 1000 : 20), k: r.int(0, n > 8 ? 3 * n : 14) }),
  worst: (n) => ({ nums: range(0, n), k: n - 1 }),

  approaches: [
    {
      id: 'one-place-at-a-time',
      name: 'Move one place, k times',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'Each round moves all n numbers by one place. After the remainder is taken, k is smaller than n, so in the worst case this is about n².',
      growth: false,
      idea: 'One round is easy: remember the last number, move all the others one place to the right, and put the remembered one at the front. Do this k times. Since n rounds change nothing, only the remainder of k divided by n has to be done.',
      right: 'Each round is a turn by exactly one place, and k turns by one place are one turn by k places. Within a round the numbers move from the right end on, so each one goes to a place whose old number has already moved away.',
      use: 'For a small k. The given list itself is changed.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, k }) {
        const n = nums.length
        if (!n) { yield { at: 'empty', say: 'The list is empty. There is nothing to move.', vars: { k }, nums: { cells: [] } }; return [] }
        const rounds = k % n
        yield { at: 'rounds', say: `${k} divided by ${n} leaves ${rounds}. ${rounds ? `So ${rounds === 1 ? 'one round is' : `${rounds} rounds are`} enough.` : 'So nothing has to move.'}`, vars: { k, rounds }, nums: { cells: nums } }
        for (let round = 1; round <= rounds; round++) {
          const last = nums[n - 1]
          yield { at: 'last', say: `Round ${round}: the ${last} at the end would fall off. Remember it.`, vars: { round, last }, nums: { cells: nums, tone: { now: [n - 1] } } }
          for (let i = n - 1; i > 0; i--) nums[i] = nums[i - 1]
          if (n > 1) yield { at: 'shift', say: 'Move all the others one place to the right, from the right end on.', vars: { round, last }, nums: { cells: ['', ...nums.slice(1)], tone: { pair: range(1, n) } } }
          nums[0] = last
          yield { at: 'front', say: `Put the ${last} at the front.`, vars: { round, last }, nums: { cells: nums, tone: { now: [0] } } }
        }
        yield { at: 'end', say: `Done. Everything has moved by ${rounds} ${rounds === 1 ? 'place' : 'places'}.`, vars: { k }, nums: { cells: nums, tone: { good: range(0, n) } } }
        return nums
      },
      code: {
        python: `
def turn_list(nums, k):
    if not nums:
        return nums                             #@ empty
    for _ in range(k % len(nums)):              #@ rounds
        last = nums[-1]                         #@ last
        for i in range(len(nums) - 1, 0, -1):   #@ shift
            nums[i] = nums[i - 1]               #@ shift
        nums[0] = last                          #@ front
    return nums                                 #@ end
`,
        js: `
function turnList(nums, k) {
  if (nums.length === 0) return nums;                //@ empty
  const rounds = k % nums.length;                    //@ rounds
  for (let round = 0; round < rounds; round++) {
    const last = nums[nums.length - 1];              //@ last
    for (let i = nums.length - 1; i > 0; i--) {      //@ shift
      nums[i] = nums[i - 1];                         //@ shift
    }
    nums[0] = last;                                  //@ front
  }
  return nums;                                       //@ end
}
`,
        java: `
class Solution {
  static int[] turnList(int[] nums, int k) {
    if (nums.length == 0) return nums;               //@ empty
    int rounds = k % nums.length;                    //@ rounds
    for (int round = 0; round < rounds; round++) {
      int last = nums[nums.length - 1];              //@ last
      for (int i = nums.length - 1; i > 0; i--) {    //@ shift
        nums[i] = nums[i - 1];                       //@ shift
      }
      nums[0] = last;                                //@ front
    }
    return nums;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> turnList(vector<int> nums, int k) {
  int n = nums.size();
  if (n == 0) return nums;                    //@ empty
  int rounds = k % n;                         //@ rounds
  for (int round = 0; round < rounds; round++) {
    int last = nums[n - 1];                   //@ last
    for (int i = n - 1; i > 0; i--) {         //@ shift
      nums[i] = nums[i - 1];                  //@ shift
    }
    nums[0] = last;                           //@ front
  }
  return nums;                                //@ end
}
`,
      },
    },
    {
      id: 'copy',
      name: 'Put each number at its new place',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number is written once, into a second list of the same length.',
      idea: 'The number at place `i` belongs at place `i + k`. If that is past the end, it goes on counting from the front. The remainder of `i + k` divided by n does exactly this. Write into a second list, so that no number is overwritten before it was read.',
      right: 'Two different places never get the same new place, because all of them move by the same amount around a circle of n places. So all n places of the second list are filled, each with the right number.',
      use: 'When a second list does no harm. The given list stays as it was.',
      views: { nums: { type: 'row', label: 'nums' }, turned: { type: 'row', label: 'turned' } },
      *steps({ nums, k }) {
        const n = nums.length, turned = Array(n).fill('')
        yield { at: 'make', say: n ? `Prepare a second list with ${n} empty places.` : 'The list is empty, so the second one is empty too.', vars: { k }, nums: { cells: nums }, turned: { cells: turned } }
        for (let i = 0; i < n; i++) {
          const to = (i + k) % n
          turned[to] = nums[i]
          yield { at: 'put', say: `The ${nums[i]} goes from ${i} to ${i + k}. ${i + k < n ? 'That place exists.' : `That is past the end. Divided by ${n} it leaves ${to}, so place ${to}.`}`, vars: { k, i, to }, nums: { cells: nums, at: { i }, tone: { kept: range(0, i), now: [i] } }, turned: { cells: turned, at: { to }, tone: { good: [to] } } }
        }
        yield { at: 'end', say: n ? 'All numbers have their new place.' : 'Nothing had to be moved.', vars: { k }, nums: { cells: nums }, turned: { cells: turned } }
        return turned
      },
      code: {
        python: `
def turn_list(nums, k):
    turned = [0] * len(nums)                    #@ make
    for i, number in enumerate(nums):
        turned[(i + k) % len(nums)] = number    #@ put
    return turned                               #@ end
`,
        js: `
function turnList(nums, k) {
  const turned = Array(nums.length);            //@ make
  for (let i = 0; i < nums.length; i++) {
    turned[(i + k) % nums.length] = nums[i];    //@ put
  }
  return turned;                                //@ end
}
`,
        java: `
class Solution {
  static int[] turnList(int[] nums, int k) {
    int[] turned = new int[nums.length];          //@ make
    for (int i = 0; i < nums.length; i++) {
      turned[(i + k) % nums.length] = nums[i];    //@ put
    }
    return turned;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> turnList(const vector<int>& nums, int k) {
  int n = nums.size();
  vector<int> turned(n);              //@ make
  for (int i = 0; i < n; i++) {
    turned[(i + k) % n] = nums[i];    //@ put
  }
  return turned;                      //@ end
}
`,
      },
    },
    {
      id: 'turn-around-three-times',
      name: 'Turn around three times',
      time: 'O(n)', space: 'O(1)',
      cost: 'Turning around swaps n/2 pairs. The whole list and then its two parts make about n swaps together.',
      idea: [
        'The result is the block of the last k numbers, followed by the block of the others. In the given list the two blocks stand the other way round.',
        'Turn the whole list around, last number first. Now the last k numbers are at the front, where they belong, but both blocks are back to front. So turn the first k numbers around, then the rest.',
        'Turning around needs no second list: swap the two outer numbers, then the next two, until the middle is reached.',
      ],
      right: 'The first turn puts each block on its side and reverses the order inside it. The second and third turn reverse the inside of each block once more, and twice reversed is the old order. So both blocks stand in the right place and in the right order.',
      use: 'When the list has to be changed in place. The given list itself is changed.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums, k }) {
        const n = nums.length, whole = k
        if (!n) { yield { at: 'empty', say: 'The list is empty. There is nothing to turn.', vars: { k }, nums: { cells: [] } }; return [] }
        k %= n
        yield { at: 'rest', say: `${whole} divided by ${n} leaves ${k}. ${k ? `The last ${k === 1 ? 'number has' : `${k} numbers have`} to come to the front.` : 'Everything stays where it is, the three turns cancel out.'}`, vars: { k }, nums: { cells: nums, tone: { now: range(n - k, n), pair: range(0, n - k) } } }
        const blocks = (turned) => (turned ? { now: range(0, k), pair: range(k, n) } : {})
        const around = function* (at, from, to, name, turned) {
          if (from >= to) return
          for (let lo = from, hi = to; lo < hi; lo++, hi--) {
            const a = nums[lo], b = nums[hi]
            ;[nums[lo], nums[hi]] = [b, a]
            yield { at: [at, 'swap'], say: `Turn ${name} around: swap ${a} and ${b}.`, vars: { k, lo, hi }, nums: { cells: nums, at: { lo, hi }, span: { [name]: [from, to] }, tone: { ...blocks(turned), kept: [lo, hi] } } }
          }
        }
        yield* around('all', 0, n - 1, 'the whole list', false)
        if (k) yield { at: 'all', say: 'Both blocks are on the right side now, but each of them stands back to front.', vars: { k }, nums: { cells: nums, tone: blocks(true) } }
        yield* around('first', 0, k - 1, 'the first block', true)
        yield* around('second', k, n - 1, 'the second block', true)
        yield { at: 'end', say: 'Both blocks are in the old order again, and the list is turned.', vars: { k }, nums: { cells: nums, tone: { good: range(0, n) } } }
        return nums
      },
      code: {
        python: `
def turn_list(nums, k):
    def turn_around(lo, hi):
        while lo < hi:
            nums[lo], nums[hi] = nums[hi], nums[lo]    #@ swap
            lo += 1
            hi -= 1

    n = len(nums)
    if n == 0:
        return nums                                    #@ empty
    k %= n                                             #@ rest
    turn_around(0, n - 1)                              #@ all
    turn_around(0, k - 1)                              #@ first
    turn_around(k, n - 1)                              #@ second
    return nums                                        #@ end
`,
        js: `
function turnList(nums, k) {
  function turnAround(lo, hi) {
    for (; lo < hi; lo++, hi--) {
      [nums[lo], nums[hi]] = [nums[hi], nums[lo]];    //@ swap
    }
  }

  const n = nums.length;
  if (n === 0) return nums;                           //@ empty
  k %= n;                                             //@ rest
  turnAround(0, n - 1);                               //@ all
  turnAround(0, k - 1);                               //@ first
  turnAround(k, n - 1);                               //@ second
  return nums;                                        //@ end
}
`,
        java: `
class Solution {
  static int[] turnList(int[] nums, int k) {
    int n = nums.length;
    if (n == 0) return nums;            //@ empty
    k %= n;                             //@ rest
    turnAround(nums, 0, n - 1);         //@ all
    turnAround(nums, 0, k - 1);         //@ first
    turnAround(nums, k, n - 1);         //@ second
    return nums;                        //@ end
  }

  static void turnAround(int[] nums, int lo, int hi) {
    for (; lo < hi; lo++, hi--) {
      int t = nums[lo];                 //@ swap
      nums[lo] = nums[hi];              //@ swap
      nums[hi] = t;                     //@ swap
    }
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

void turnAround(vector<int>& nums, int lo, int hi) {
  for (; lo < hi; lo++, hi--) {
    swap(nums[lo], nums[hi]);           //@ swap
  }
}

vector<int> turnList(vector<int> nums, int k) {
  int n = nums.size();
  if (n == 0) return nums;              //@ empty
  k %= n;                               //@ rest
  turnAround(nums, 0, n - 1);           //@ all
  turnAround(nums, 0, k - 1);           //@ first
  turnAround(nums, k, n - 1);           //@ second
  return nums;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns to the left',
      js: `
function turnList(nums, k) {
  if (!nums.length) return nums;
  k %= nums.length;
  return [...nums.slice(k), ...nums.slice(0, k)];
}
`,
    },
    {
      name: 'Forgets that k may be larger than the list',
      js: `
function turnList(nums, k) {
  return [...nums.slice(-k), ...nums.slice(0, -k)];
}
`,
    },
    {
      name: 'Overwrites numbers that have not moved yet',
      js: `
function turnList(nums, k) {
  const n = nums.length;
  for (let i = 0; i < n; i++) nums[(i + k) % n] = nums[i];
  return nums;
}
`,
    },
    {
      name: 'Leaves the two blocks back to front',
      js: `
function turnList(nums, k) {
  if (!nums.length) return nums;
  k %= nums.length;
  nums.reverse();
  return [...nums.slice(0, k), ...nums.slice(k).reverse()];
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning the wrong way', text: 'To the right means that the last numbers come to the front. For k from 1 to n − 1, turning left by k is turning right by n − k, so the two only agree when k is half of the length.', wrong: 'Turns to the left', shows: { nums: [1, 2, 3], k: 1 } },
    { title: 'Forgetting the remainder', text: 'With 3 numbers, k = 4 means one place. Without `k % n` a slice or an index runs past the list.', wrong: 'Forgets that k may be larger than the list', shows: { nums: [4, 7, 2], k: 4 } },
    { title: 'Writing into the list you still read from', text: 'Moving the first number to its new place destroys the one that stood there. Either write into a second list or swap.', wrong: 'Overwrites numbers that have not moved yet', shows: { nums: [1, 2, 3], k: 1 } },
    { title: 'Stopping after the first turn', text: 'Turning the whole list around brings the blocks to their sides, but the numbers in them stand in the wrong order. Both blocks need a turn of their own.', wrong: 'Leaves the two blocks back to front', shows: { nums: [1, 2, 3, 4], k: 2 } },
    { title: 'Dividing by the length 0', text: 'For an empty list `k % n` is a division by 0. Python and Java stop there, JavaScript goes on without a usable place. Return the empty list first.' },
  ],
  questions: [
    { q: 'How do I turn a list to the left?', a: 'Take the remainder of k by n first, then turn it to the right by n − k places. With three turns you can also begin with the two blocks and turn the whole list around at the end.' },
    { q: 'Why does turning around three times work?', a: 'Turning the whole list around swaps the two blocks but reverses each of them. Reversing each block again repairs the order inside without moving the block.' },
    { q: 'Is there a way without any swaps?', a: 'Yes: carry one number to its new place, take the one that stood there, carry that on, and so on until you are back at the start. If n and k have a common divisor, several such rounds are needed. It moves each number once, but is easier to get wrong.' },
    { q: 'Do I have to move anything at all?', a: 'Not if you only want to read. Keep the list, take the remainder of k by n once, and look at place `(i - k + n) % n` when somebody asks for place `i`. This is how a ring buffer works.' },
  ],
}
