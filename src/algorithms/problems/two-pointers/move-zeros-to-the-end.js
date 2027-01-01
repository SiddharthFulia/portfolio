const span = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 57,
  title: 'Move the zeros to the end',
  known: ['stable partition'],
  also: ['move zeroes', 'push all zeros to the right'],
  level: 'easy',
  sections: ['arrays'],
  tags: ['two pointers'],
  topics: ['arrays'],
  about: 'Bring all zeros of a list to its end, in the list itself, while the other numbers keep their order.',

  task: [
    'A shelf has a row of slots. `nums` says what lies in each one, and a 0 means that the slot is empty. Push everything together to the front, so that all empty slots are at the end.',
    'The things that are not 0 have to keep their order. Change the list itself and return it.',
  ],
  call: {
    name: 'moveZeros',
    takes: { nums: { type: 'int[]', label: 'Numbers', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { nums: [0, 7, 0, 0, 3, 5, 0, 2] }, out: [7, 3, 5, 2, 0, 0, 0, 0], why: '7, 3, 5 and 2 stand in the same order as before. The four zeros follow them.' },
    { in: { nums: [4, 1, 6] }, out: [4, 1, 6], why: 'There is no zero, so nothing has to move. It is not asked to sort the numbers.' },
    { in: { nums: [0, 0, -3] }, out: [-3, 0, 0], why: 'A negative number is not empty. It moves past both zeros.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'If each zero shifts all numbers behind it, that is billions of moves. Each number should move once.' },
    { is: 'Each number between -1,000,000 and 1,000,000', so: 'Only the value 0 is special. All others are carried along, whatever they are.' },
  ],
  hints: [
    'Think of the result first: where does the first number that is not zero have to stand? And the second?',
    'So you do not have to move the zeros at all. Place the other numbers, one after the other, from the front.',
    'Use two places in the same list: one reads every number, the other marks the slot where the next one belongs. Ask yourself what lies between the two.',
  ],
  asks: {
    views: { nums: { type: 'row', label: 'nums' } },
    *steps({ nums }) {
      const draw = (say, cells, tone = {}) => ({ say, nums: { cells, tone } })
      yield draw('A shelf with eight slots. A 0 is an empty one.', nums, { bad: [0, 2, 3, 6] })
      yield draw('Everything else has to move together at the front, in the order in which it lies now: 7, 3, 5, 2.', nums, { pair: [1, 4, 5, 7] })
      yield draw('This would not do. The zeros are at the end, but 2 and 7 have changed their order.', [2, 7, 3, 5, 0, 0, 0, 0], { bad: [0, 1] })
      yield draw('This is right. Return the same list with its new order: 7, 3, 5, 2 and then four zeros.', [7, 3, 5, 2, 0, 0, 0, 0], { good: [0, 1, 2, 3] })
    },
  },
  cases: [
    { name: 'One zero', in: { nums: [0] } },
    { name: 'One number', in: { nums: [8] } },
    { name: 'Only zeros', in: { nums: [0, 0, 0, 0] } },
    { name: 'Zeros at the end already', in: { nums: [5, 2, 0, 0] } },
    { name: 'Zeros side by side', in: { nums: [9, 0, 0, 0, 1] } },
    { name: 'Every second one', in: { nums: [0, 1, 0, 2, 0, 3] } },
    { name: 'Largest and smallest values', in: { nums: [0, -1000000, 0, 1000000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 10)) => ({ nums: r.list(n, () => (r.chance(0.45) ? 0 : r.int(-9, n > 10 ? 1000000 : 40))) }),
  worst: (n) => ({ nums: Array.from({ length: n }, (_, i) => (i % 2 ? i : 0)) }),

  approaches: [
    {
      id: 'shift-for-each-zero',
      name: 'Take a zero out, close the gap',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each zero moves all numbers behind it by one slot. With half of the list full of zeros that is about n · n / 4 moves.',
      idea: ['Walk along the list. When you meet a zero, take it out, move everything behind it one slot to the left and put the zero into the slot that became free at the end.', 'Then look at the same slot again, because a new number has moved into it.'],
      right: 'Taking a zero out does not change the order of the others. Every zero that has been handled lies behind the part that is still looked at, and that part ends one slot earlier each time. When the walk reaches its end, no zero is left before it.',
      use: 'For short lists. It is also what happens inside when you delete from the middle of a list and append at the end.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        let end = nums.length, i = 0
        const draw = (at, say, tone, where) => ({ at, say, vars: { i, end }, nums: { cells: nums, at: where ?? { i }, tone: { gone: span(end, nums.length), ...tone } } })
        while (i < end) {
          if (nums[i] !== 0) {
            yield draw('keep', `${nums[i]} is not 0 and may stay in slot ${i}.`, { kept: span(0, i), good: [i] })
            i++
            continue
          }
          yield draw('zero', `Slot ${i} holds a 0. Take it out.`, { kept: span(0, i), bad: [i] })
          for (let j = i; j < end - 1; j++) nums[j] = nums[j + 1]
          nums[end - 1] = 0
          end--
          const moved = end - i
          yield draw('shift', `${moved === 0 ? 'Nothing stands behind it' : moved === 1 ? 'The number behind it moves' : `The ${moved} numbers behind it move`}${moved ? ' one slot to the left' : ''}, and the 0 goes to slot ${end}.${moved ? ` Look at slot ${i} again.` : ''}`, { kept: span(0, i), pair: span(i, end) })
        }
        yield draw('end', end < nums.length ? `From slot ${end} on there are only zeros. Done.` : 'The walk is through and there was no zero. Nothing has moved.', { good: span(0, end) }, {})
        return nums
      },
      code: {
        python: `
def move_zeros(nums):
    end, i = len(nums), 0
    while i < end:
        if nums[i] != 0:                     #@ keep
            i += 1                           #@ keep
            continue
        for j in range(i, end - 1):          #@ zero shift
            nums[j] = nums[j + 1]            #@ shift
        nums[end - 1] = 0                    #@ shift
        end -= 1                             #@ shift
    return nums                              #@ end
`,
        js: `
function moveZeros(nums) {
  let end = nums.length, i = 0;
  while (i < end) {
    if (nums[i] !== 0) {                     //@ keep
      i++;                                   //@ keep
      continue;
    }
    for (let j = i; j < end - 1; j++) {      //@ zero shift
      nums[j] = nums[j + 1];                 //@ shift
    }
    nums[end - 1] = 0;                       //@ shift
    end--;                                   //@ shift
  }
  return nums;                               //@ end
}
`,
        java: `
class Solution {
  static int[] moveZeros(int[] nums) {
    int end = nums.length, i = 0;
    while (i < end) {
      if (nums[i] != 0) {                    //@ keep
        i++;                                 //@ keep
        continue;
      }
      for (int j = i; j < end - 1; j++) {    //@ zero shift
        nums[j] = nums[j + 1];               //@ shift
      }
      nums[end - 1] = 0;                     //@ shift
      end--;                                 //@ shift
    }
    return nums;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int>& moveZeros(vector<int>& nums) {
  int end = nums.size(), i = 0;
  while (i < end) {
    if (nums[i] != 0) {                      //@ keep
      i++;                                   //@ keep
      continue;
    }
    for (int j = i; j < end - 1; j++) {      //@ zero shift
      nums[j] = nums[j + 1];                 //@ shift
    }
    nums[end - 1] = 0;                       //@ shift
    end--;                                   //@ shift
  }
  return nums;                               //@ end
}
`,
      },
    },
    {
      id: 'second-list',
      name: 'Collect the others in a second list',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to collect and one to write back. The second list holds every number that is not 0, in the worst case all of them.',
      idea: ['Copy every number that is not 0 into a second list, in the order in which you meet them.', 'Then write that list back to the front of the first one and fill the rest with zeros.'],
      right: 'The second list grows only at its end, so the order of the numbers is kept. What is missing in length is exactly the number of zeros that were left out, and that many are filled in again.',
      use: 'When extra memory is free. It is hard to get wrong, and the next way grows out of it.',
      views: { nums: { type: 'row', label: 'nums' }, others: { type: 'items', label: 'others' } },
      *steps({ nums }) {
        const others = []
        for (let i = 0; i < nums.length; i++) {
          const x = nums[i]
          if (x !== 0) others.push(x)
          yield { at: 'collect', say: x ? `${x} is not 0. Copy it to the end of the second list.` : `Slot ${i} is empty. Leave the 0 out.`, vars: { i }, nums: { cells: nums, at: { i }, tone: { kept: span(0, i), [x ? 'good' : 'bad']: [i] } }, others: { cells: others, tone: x ? { good: [others.length - 1] } : {} } }
        }
        others.forEach((x, i) => { nums[i] = x })
        yield { at: 'write', say: others.length ? `Write the ${others.length === 1 ? 'one number' : `${others.length} numbers`} back, beginning at slot 0.` : 'The second list is empty, so there is nothing to write back.', vars: {}, nums: { cells: nums, tone: { good: span(0, others.length) } }, others: { cells: others } }
        const zeros = nums.length - others.length
        nums.fill(0, others.length)
        yield { at: zeros ? ['fill', 'zero'] : 'fill', say: zeros ? `The ${zeros === 1 ? 'last slot gets the 0' : `${zeros} slots behind them get the zeros`} that ${zeros === 1 ? 'was' : 'were'} left out. Done.` : 'No zero was left out, so there is nothing to fill up. Done.', vars: {}, nums: { cells: nums, tone: { gone: span(others.length, nums.length), good: span(0, others.length) } }, others: { cells: others } }
        return nums
      },
      code: {
        python: `
def move_zeros(nums):
    others = [x for x in nums if x != 0]           #@ collect
    nums[:len(others)] = others                    #@ write
    for i in range(len(others), len(nums)):        #@ fill
        nums[i] = 0                                #@ zero
    return nums
`,
        js: `
function moveZeros(nums) {
  const others = nums.filter((x) => x !== 0);                    //@ collect
  for (let i = 0; i < others.length; i++) nums[i] = others[i];   //@ write
  nums.fill(0, others.length);                                   //@ fill zero
  return nums;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] moveZeros(int[] nums) {
    int[] others = new int[nums.length];
    int size = 0;
    for (int x : nums) {
      if (x != 0) others[size++] = x;                            //@ collect
    }
    for (int i = 0; i < size; i++) nums[i] = others[i];          //@ write
    Arrays.fill(nums, size, nums.length, 0);                     //@ fill zero
    return nums;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int>& moveZeros(vector<int>& nums) {
  vector<int> others;
  for (int x : nums) {
    if (x != 0) others.push_back(x);                             //@ collect
  }
  copy(others.begin(), others.end(), nums.begin());              //@ write
  fill(nums.begin() + others.size(), nums.end(), 0);             //@ fill zero
  return nums;
}
`,
      },
    },
    {
      id: 'read-and-write',
      name: 'One place reads, one place writes',
      time: 'O(n)', space: 'O(1)',
      cost: 'The reading place goes through the list once, and there is at most one swap per number. No second list is needed.',
      idea: [
        'The second list always holds as many numbers as were kept so far, and never more than were read. So it fits into the front of the list itself.',
        'Let `read` go through all slots, and let `write` mark the slot for the next number that is not 0. When `read` meets such a number, swap it into slot `write` and move `write` on. A zero is left where it is.',
      ],
      right: 'All slots before `write` hold the numbers kept so far, in their order. All slots from `write` up to `read` are zeros, because `write` only falls behind when a zero is met. So a swap always exchanges a number with a zero, or with itself, and never overtakes another number.',
      use: 'The usual choice, and a pattern for tasks that clear a list in place: only the question “does this one stay” changes. Ask about the number itself or those kept so far, not about the slot on its left. A swap may have changed that one.',
      views: { nums: { type: 'row', label: 'nums' } },
      *steps({ nums }) {
        let write = 0
        yield { at: 'start', say: 'Both places begin at slot 0. Nothing is read yet and nothing is written.', vars: { write, read: 0 }, nums: { cells: nums, at: { write, read: 0 } } }
        for (let read = 0; read < nums.length; read++) {
          const x = nums[read]
          if (x === 0) {
            yield { at: 'read', say: `Slot ${read} holds a 0. Only read moves on, write waits at slot ${write}.`, vars: { write, read }, nums: { cells: nums, at: { write, read }, tone: { kept: span(0, write), bad: [read], gone: span(write, read) } } }
            continue
          }
          const between = read - write
          ;[nums[write], nums[read]] = [nums[read], nums[write]]
          yield { at: ['read', 'swap'], say: between ? `${x} is not 0. Swap it with the zero in slot ${write}. ${between === 1 ? 'They stand side by side, so' : 'Between them there are only zeros, so'} nobody is overtaken.` : `${x} is not 0 and stands in slot ${write} already. Both places move on.`, vars: { write, read }, nums: { cells: nums, at: { write, read }, tone: { kept: span(0, write), good: [write], gone: span(write + 1, read + 1) } } }
          write++
        }
        yield { at: 'end', say: write < nums.length ? `Read is through. ${write} ${write === 1 ? 'number is' : 'numbers are'} at the front, and from slot ${write} on there are only zeros.` : 'Read is through and met no zero, so every number stands where it was.', vars: { write }, nums: { cells: nums, tone: { good: span(0, write), gone: span(write, nums.length) } } }
        return nums
      },
      code: {
        python: `
def move_zeros(nums):
    write = 0                                                    #@ start
    for read in range(len(nums)):                                #@ start
        if nums[read] != 0:                                      #@ read
            nums[write], nums[read] = nums[read], nums[write]    #@ swap
            write += 1                                           #@ swap
    return nums                                                  #@ end
`,
        js: `
function moveZeros(nums) {
  let write = 0;                                             //@ start
  for (let read = 0; read < nums.length; read++) {           //@ start
    if (nums[read] !== 0) {                                  //@ read
      [nums[write], nums[read]] = [nums[read], nums[write]]; //@ swap
      write++;                                               //@ swap
    }
  }
  return nums;                                               //@ end
}
`,
        java: `
class Solution {
  static int[] moveZeros(int[] nums) {
    int write = 0;                                           //@ start
    for (int read = 0; read < nums.length; read++) {         //@ start
      if (nums[read] != 0) {                                 //@ read
        int number = nums[read];                             //@ swap
        nums[read] = nums[write];                            //@ swap
        nums[write] = number;                                //@ swap
        write++;                                             //@ swap
      }
    }
    return nums;                                             //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int>& moveZeros(vector<int>& nums) {
  int write = 0;                                             //@ start
  for (int read = 0; read < (int)nums.size(); read++) {      //@ start
    if (nums[read] != 0) {                                   //@ read
      swap(nums[write], nums[read]);                         //@ swap
      write++;                                               //@ swap
    }
  }
  return nums;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Skips the number that moves up after a deletion',
      js: `
function moveZeros(nums) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === 0) {
      nums.splice(i, 1);
      nums.push(0);
    }
  }
  return nums;
}
`,
    },
    {
      name: 'Swaps each zero with the last number',
      js: `
function moveZeros(nums) {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    if (nums[right] === 0) right--;
    else if (nums[left] !== 0) left++;
    else {
      nums[left] = nums[right];
      nums[right] = 0;
    }
  }
  return nums;
}
`,
    },
    {
      name: 'Forgets to put the zeros back',
      js: `
function moveZeros(nums) {
  let write = 0;
  for (const x of nums) if (x !== 0) nums[write++] = x;
  return nums;
}
`,
    },
  ],
  mistakes: [
    { title: 'Deleting while walking on', text: 'After a deletion the next number stands in the slot you have just looked at. If the walk goes on at once, that number is never checked, and of two zeros side by side one stays behind.', wrong: 'Skips the number that moves up after a deletion', shows: { nums: [0, 0, 5] } },
    { title: 'Filling the gaps from the back', text: 'Swapping each zero with the last number needs few moves and brings all zeros to the end. But the numbers from the back jump over the others, and their order is lost.', wrong: 'Swaps each zero with the last number', shows: { nums: [0, 1, 2, 3] } },
    { title: 'Leaving old numbers behind', text: 'Copying the numbers to the front does not clear the slots they came from. Fill the rest with zeros afterwards, or swap instead of copying.', wrong: 'Forgets to put the zeros back', shows: { nums: [0, 6, 0, 9] } },
    { title: 'Moving write along with read', text: '`write` moves on only after something was put there. If it moves at every step, it is no more than a second name for `read`, and no gap is ever closed.' },
  ],
  questions: [
    { q: 'What does “in place” mean?', a: 'That the list itself is changed and no second list of the same size is made. A few extra variables, such as the two places here, are allowed.' },
    { q: 'Should I swap or write the zeros at the end?', a: 'Both take one walk. Swapping needs no second loop. Copying first and filling up afterwards writes each slot once, which is a little less work when there are few zeros.' },
    { q: 'How can I bring the zeros to the front instead?', a: 'Run the same loop from the back: `read` and `write` begin at the last slot and move to the left. The order of the other numbers is kept as well.' },
    { q: 'Why does the order survive although numbers are swapped?', a: 'Because a number only ever changes places with a zero. Two numbers that are not zero are never swapped with each other, so the one that came first stays first.' },
  ],
  related: ['remove-repeats-from-a-sorted-list'],
}
