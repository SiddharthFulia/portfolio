// The order root, left, right of a search tree over rising numbers. top(lo, hi) says which place of a part comes on top.
const walkFrom = (sorted, top) => {
  const out = [], waiting = [[0, sorted.length - 1]]
  while (waiting.length) {
    const [lo, hi] = waiting.pop()
    if (lo > hi) continue
    const middle = top(lo, hi)
    out.push(sorted[middle])
    waiting.push([middle + 1, hi], [lo, middle - 1])
  }
  return out
}
// The children of each place, as far as the list can be a walk
const treeOf = (values) => {
  const kids = values.map(() => [null, null]), open = []
  let floor = -Infinity
  for (let i = 0; i < values.length; i++) {
    if (values[i] < floor) return { kids, end: i }
    let last = null
    while (open.length && values[open.at(-1)] < values[i]) { last = open.pop(); floor = values[last] }
    if (last !== null) kids[last][1] = i
    else if (open.length) kids[open.at(-1)][0] = i
    open.push(i)
  }
  return { kids, end: values.length }
}
const upTo = (n) => Array.from({ length: n }, (_, i) => i)
// The numbers read so far on a scale. What lies below the floor is closed.
const scale = (values, n, floor, tone) => {
  const from = Math.min(...values), to = Math.max(...values), on = {}
  for (const [name, list] of Object.entries(tone)) on[name] = list.map((i) => values[i])
  return { from, to, points: values.slice(0, n), tone: on, span: floor === -Infinity ? {} : { closed: [from, floor, 'bad'] } }
}

export default {
  rank: 488,
  title: 'Can this list be a root-first walk',
  also: ['verify preorder sequence in binary search tree', 'valid preorder of a BST', 'check a preorder list'],
  level: 'medium',
  tags: ['tree', 'monotonic stack', 'stack'],
  topics: ['bst', 'stacks'],
  about: 'Somebody claims to have read a search tree in the order root, left, right. Check from the list alone whether that can be true.',

  task: [
    'In a search tree all numbers on the left of a node are smaller than it, all on its right are larger. A pupil was asked to write such a tree down: first the node on top, then everything on its left in the same way, then everything on its right in the same way.',
    'You get what the pupil wrote as the list `values`, without the tree. Return `true` if there is a search tree that gives exactly this list, otherwise `false`. All numbers are different. The empty list belongs to the empty tree. You may write over the list.',
  ],
  call: {
    name: 'canBeWalk',
    takes: { values: { type: 'int[]', label: 'List of the pupil', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 10 } },
    gives: 'bool',
    valid: ({ values }) => (new Set(values).size < values.length ? 'Every number may occur only once.' : undefined),
  },
  examples: [
    { in: { values: [50, 30, 10, 42, 36, 25, 70, 60] }, out: false, why: '42 comes after 30 and is larger, so it hangs on the right of 30. From then on nothing smaller than 30 may follow on that side, but 25 does.' },
    { in: { values: [50, 30, 10, 42, 36, 70, 60, 90] }, out: true, why: '30, 10, 42 and 36 hang on the left of 50, the last three on its right. Each side follows the rule as well.' },
    { in: { values: [2, 3, 1] }, out: false, why: '3 is on the right of 2, and then it is too late for the 1 on the left.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers', so: 'Comparing each number with all behind it takes up to 5 billion steps.' },
    { is: 'Different numbers between 0 and 1,000,000,000' },
  ],
  hints: [
    'Take one number of the list, say 30, and imagine the tree. When a number larger than 30 has been written, which part of the tree below 30 is certainly finished?',
    'So behind every number: once a larger one has come, no smaller one may come any more. You do not need the tree to check that.',
    'Not every number has to be checked on its own. Of all numbers that are finished in this way only the largest one matters. How does it change when the next number comes?',
  ],
  asks: {
    views: { list: { type: 'row', label: 'list of the pupil' }, tree: { type: 'tree', label: 'tree that would fit' } },
    *steps({ values }) {
      const { kids, end } = treeOf(values), at = (x) => values.indexOf(x), none = values.map(() => [null, null])
      yield { say: 'A pupil has written down these eight numbers. Is there a search tree that is read like this?', list: { cells: values, tone: {} }, tree: { cells: [], kids: [] } }
      yield { say: 'The node on top is written first, so 50 would be the root.', list: { cells: values, tone: { now: [0] } }, tree: { cells: values, kids: none, tone: { now: [0] } } }
      yield { say: 'Then comes its left side. 30, 10, 42 and 36 fit so far: this is the only tree that begins like this.', list: { cells: values, tone: { good: upTo(end) } }, tree: { cells: values, kids, tone: { good: upTo(end) } } }
      yield { say: '25 is smaller than 30. It should have come before 42, together with the 10. Now the left side of 30 is over.', list: { cells: values, tone: { good: upTo(end), now: [at(30)], bad: [end] } }, tree: { cells: values, kids, tone: { good: upTo(end), now: [at(30)] } } }
      yield { say: 'So no search tree gives this list, whatever comes after it. The answer is false.', list: { cells: values, tone: { bad: [end], gone: [end + 1, end + 2] } } }
    },
  },
  cases: [
    { name: 'Empty list', in: { values: [] } },
    { name: 'One number', in: { values: [4] } },
    { name: 'Rising, all to the right', in: { values: [1, 2, 3, 4, 5, 6] } },
    { name: 'Falling, all to the left', in: { values: [6, 5, 4, 3, 2, 1] } },
    { name: 'Too small for a node far down', in: { values: [90, 50, 30, 10, 70, 20] } },
    { name: 'Just large enough', in: { values: [90, 50, 30, 10, 70, 51] } },
    { name: 'Wrong only below the root', in: { values: [90, 30, 50, 20] } },
    { name: 'Wrong for the root, others between', in: { values: [50, 80, 70, 30] } },
    { name: 'One number passes two nodes at once', in: { values: [40, 30, 50, 35] } },
    { name: 'Smallest and largest number', in: { values: [0, 1000000000, 1] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 10)) {
    const step = n > 100 ? 9000 : 9
    let x = 0
    const values = walkFrom(r.list(n, () => { x += r.int(1, step); return x }), r.int)
    if (n > 2 && r.chance(0.6)) { const [a, b] = [r.int(0, n - 1), r.int(0, n - 1)]; [values[a], values[b]] = [values[b], values[a]] }
    return { values }
  },
  // A right list that goes far down again and again, so that every number has to be compared
  worst: (n) => ({ values: walkFrom(Array.from({ length: n }, (_, i) => 3 * i), (lo, hi) => (lo + 3 * hi) >> 2) }),

  approaches: [
    {
      id: 'each-with-all-behind',
      name: 'Check each number with all that follow',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first number is compared with n - 1 others, the next with n - 2, and so on. If the list is right, none of it can be left out, and that makes about n² / 2 comparisons.',
      idea: [
        'Think of one number as a node of the tree. Behind it in the list stands first its left side with smaller numbers, then its right side with larger ones.',
        'So go through the numbers behind it. As soon as a larger one comes, note it. If a smaller one comes after that, the list is wrong.',
        'If no number finds a fault, the list is right.',
      ],
      right: 'If a tree exists, the test finds nothing: a larger number comes only when the left side of the node is finished. The other way round, if the test finds nothing, then behind each number the smaller ones come first and the larger ones after them. So the list can be cut into left and right side at each number, and these cuts build the tree.',
      use: 'To understand the rule, and for short lists. It is the definition of the task, looked at from every single number.',
      views: { list: { type: 'row', label: 'list as heights', bars: true } },
      *steps({ values }) {
        const n = values.length
        for (let i = 0; i < n; i++) {
          let larger = null, fault = null, last = i
          for (let j = i + 1; j < n && fault === null; j++) {
            last = j
            if (values[j] > values[i]) larger ??= j
            else if (larger !== null) fault = j
          }
          const x = values[i], behind = upTo(last + 1).slice(i + 1), tone = { gone: upTo(i), now: [i], pair: behind.filter((j) => values[j] < x && j !== fault), good: behind.filter((j) => values[j] > x) }
          if (larger !== null && last > larger) yield { at: 'larger', say: `${x}: the first larger number behind it is ${values[larger]}. From there on nothing smaller than ${x} may come.`, vars: { i, larger: true }, list: { cells: values, tone: { gone: upTo(i), now: [i], pair: tone.pair.filter((j) => j < larger), good: [larger] } } }
          const rest = i === n - 1 ? 'nothing stands behind it.' : larger === null ? 'all behind it are smaller. That is fine, its right side is empty.' : behind.length === tone.good.length ? 'all behind it are larger. That is fine, its left side is empty.' : 'first smaller ones, then only larger ones. That is fine.'
          if (fault === null) { yield { at: 'next', say: `${x}: ${rest}`, vars: { i }, list: { cells: values, tone } }; continue }
          yield { at: 'fault', say: `${x}: after the larger ${values[larger]} comes the smaller ${values[fault]}. It belongs on the left of ${x}, but that side is over.`, vars: { i, larger: true }, list: { cells: values, tone: { ...tone, bad: [fault] } } }
          return false
        }
        yield { at: 'done', say: n ? 'No number has found a fault. The list can be a root-first walk.' : 'The empty list belongs to the empty tree.', list: { cells: values, tone: { good: upTo(n) } } }
        return true
      },
      code: {
        python: `
def can_be_walk(values):
    for i in range(len(values)):                 #@ next
        larger = False
        for j in range(i + 1, len(values)):
            if values[j] > values[i]:
                larger = True                    #@ larger
            elif larger:
                return False                     #@ fault
    return True                                  #@ done
`,
        js: `
function canBeWalk(values) {
  for (let i = 0; i < values.length; i++) {      //@ next
    let larger = false;
    for (let j = i + 1; j < values.length; j++) {
      if (values[j] > values[i]) larger = true;  //@ larger
      else if (larger) return false;             //@ fault
    }
  }
  return true;                                   //@ done
}
`,
        java: `
class Solution {
  static boolean canBeWalk(int[] values) {
    for (int i = 0; i < values.length; i++) {    //@ next
      boolean larger = false;
      for (int j = i + 1; j < values.length; j++) {
        if (values[j] > values[i]) larger = true;   //@ larger
        else if (larger) return false;           //@ fault
      }
    }
    return true;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeWalk(const vector<int>& values) {
  for (size_t i = 0; i < values.size(); i++) {   //@ next
    bool larger = false;
    for (size_t j = i + 1; j < values.size(); j++) {
      if (values[j] > values[i]) larger = true;  //@ larger
      else if (larger) return false;             //@ fault
    }
  }
  return true;                                   //@ done
}
`,
      },
    },
    {
      id: 'pile-of-open-numbers',
      name: 'Keep the open numbers on a pile',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each number goes onto the pile once and leaves it at most once. The pile can hold all n numbers, for a list that only falls.',
      idea: [
        'A number is open as long as its left side may still grow. Put the open ones on a pile. Each is smaller than the one below it, so the smallest is on top.',
        'When a larger number comes, take all smaller ones off the pile: we are now on their right, and their left sides are over. The last one taken off is the largest of them. Note it as the `floor`.',
        'From then on nothing below the floor may come. If the next number is smaller than the floor, the list is wrong.',
      ],
      right: 'A number leaves the pile exactly when a larger one comes after it. So the floor is the largest number that has seen a larger one behind it. If the next number is below the floor, that one shows the fault. If it is above, it is above all others that left the pile too, and none of them can complain.',
      use: 'For long lists, and when the numbers arrive one at a time: the answer false comes at the first number that does not fit.',
      views: { list: { type: 'row', label: 'list of the pupil' }, scale: { type: 'line', label: 'numbers read so far, in red what is closed' }, open: { type: 'stack', label: 'open numbers, the smallest on top' } },
      *steps({ values }) {
        const open = [], n = values.length
        let floor = -Infinity
        const vars = () => (floor === -Infinity ? {} : { floor }), cells = () => ({ cells: open.map((i) => values[i]) })
        for (let i = 0; i < n; i++) {
          const x = values[i], old = floor
          if (x < floor) {
            yield { at: 'fault', say: `${x} is below the floor ${floor}. It belongs on the left of ${floor}, but that side is over. The list is wrong.`, vars: vars(), list: { cells: values, tone: { kept: upTo(i), bad: [i] } }, scale: scale(values, i + 1, floor, { bad: [i] }), open: cells() }
            return false
          }
          const off = []
          while (open.length && values[open.at(-1)] < x) { off.push(values[open.at(-1)]); floor = values[open.pop()] }
          open.push(i)
          const why = off.length ? `${x} is larger than ${off.join(' and ')}, so take ${off.length > 1 ? 'them' : 'it'} off. Now we are on the right of ${floor}, and nothing below ${floor} may come any more.` : i ? `${x} is ${old === -Infinity ? '' : `above the floor ${old} and `}smaller than ${values[open.at(-2)]}, so it goes on the pile.` : `${x} is the root. Its left side is open now.`
          yield { at: off.length ? ['close', 'push'] : 'push', say: why, vars: vars(), list: { cells: values, tone: { kept: upTo(i), now: [i] } }, scale: scale(values, i + 1, floor, { now: [i] }), open: cells() }
        }
        yield { at: 'done', say: n ? 'Every number was above the floor when it came. The list can be a root-first walk.' : 'The empty list belongs to the empty tree.', vars: vars(), list: { cells: values, tone: { good: upTo(n) } }, ...(n ? { scale: scale(values, n, floor, {}) } : { scale: { from: 0, to: 1, points: [] } }), open: cells() }
        return true
      },
      code: {
        python: `
def can_be_walk(values):
    open_numbers = []
    floor = -1
    for value in values:
        if value < floor:
            return False                         #@ fault
        while open_numbers and open_numbers[-1] < value:
            floor = open_numbers.pop()           #@ close
        open_numbers.append(value)               #@ push
    return True                                  #@ done
`,
        js: `
function canBeWalk(values) {
  const open = [];
  let floor = -1;
  for (const value of values) {
    if (value < floor) return false;             //@ fault
    while (open.length > 0 && open[open.length - 1] < value) {
      floor = open.pop();                        //@ close
    }
    open.push(value);                            //@ push
  }
  return true;                                   //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBeWalk(int[] values) {
    Deque<Integer> open = new ArrayDeque<>();
    int floor = -1;
    for (int value : values) {
      if (value < floor) return false;           //@ fault
      while (!open.isEmpty() && open.peek() < value) {
        floor = open.pop();                      //@ close
      }
      open.push(value);                          //@ push
    }
    return true;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeWalk(vector<int> values) {
  vector<int> open;
  int floor = -1;
  for (int value : values) {
    if (value < floor) return false;             //@ fault
    while (!open.empty() && open.back() < value) {
      floor = open.back();                       //@ close
      open.pop_back();                           //@ close
    }
    open.push_back(value);                       //@ push
  }
  return true;                                   //@ done
}
`,
      },
    },
    {
      id: 'pile-inside-the-list',
      name: 'Keep the pile in the front of the list itself',
      time: 'O(n)', space: 'O(1)',
      cost: 'The same steps as with a pile of its own. But the pile lies in places of the list that were already read, so only two more variables are needed.',
      idea: [
        'After reading some numbers the pile holds at most as many of them. These places at the front of the list are no longer needed.',
        'So let the pile lie there. `size` says how many places it takes up. Taking a number off means making `size` smaller, putting one on means writing it to place `size`.',
        'The floor works as before.',
      ],
      right: 'Before number `i` is put on, the pile holds at most `i` numbers, because each one read has added one at most. So it is written to place `i` or further left, and never over a number that was not read yet. All the rest is the same as with a pile of its own.',
      use: 'When memory is short and the list may be written over. If somebody still needs the list, take the approach before.',
      views: { list: { type: 'row', label: 'list, the pile at the front in blue' } },
      *steps({ values: given }) {
        const values = [...given], n = values.length
        let size = 0, floor = -Infinity
        const vars = () => ({ size, ...(floor === -Infinity ? {} : { floor }) })
        for (let i = 0; i < n; i++) {
          const x = values[i]
          if (x < floor) {
            yield { at: 'fault', say: `${x} is below the floor ${floor}, so it comes too late. The list is wrong.`, vars: vars(), list: { cells: values, at: { i }, tone: { gone: upTo(i).slice(size), pair: upTo(size), bad: [i] } } }
            return false
          }
          const off = []
          while (size && values[size - 1] < x) { floor = values[--size]; off.push(floor) }
          values[size++] = x
          const where = size - 1 === i ? `It stays at place ${i}, which is the end of the pile.` : `Write it to place ${size - 1}, the new end of the pile.`
          yield { at: off.length ? ['close', 'push'] : 'push', say: off.length ? `${x} is larger than ${off.join(' and ')}. They leave the pile, the floor is ${floor}. ${where}`.replace(off.length === 1 ? 'They leave' : '#', 'It leaves') : `${x} is ${i ? `smaller than ${values[size - 2]}` : 'the root'}. ${where}`, vars: vars(), list: { cells: values, at: { i }, tone: { gone: upTo(i + 1).slice(size), pair: upTo(size - 1), now: [size - 1] } } }
        }
        yield { at: 'done', say: n ? 'All numbers were read, and none came too late. The list can be a root-first walk.' : 'The empty list belongs to the empty tree.', vars: vars(), list: { cells: values, at: {}, tone: { pair: upTo(size) } } }
        return true
      },
      code: {
        python: `
def can_be_walk(values):
    size, floor = 0, -1
    for value in values:
        if value < floor:
            return False                         #@ fault
        while size > 0 and values[size - 1] < value:
            size -= 1                            #@ close
            floor = values[size]                 #@ close
        values[size] = value                     #@ push
        size += 1                                #@ push
    return True                                  #@ done
`,
        js: `
function canBeWalk(values) {
  let size = 0, floor = -1;
  for (const value of values) {
    if (value < floor) return false;             //@ fault
    while (size > 0 && values[size - 1] < value) {
      floor = values[--size];                    //@ close
    }
    values[size++] = value;                      //@ push
  }
  return true;                                   //@ done
}
`,
        java: `
class Solution {
  static boolean canBeWalk(int[] values) {
    int size = 0, floor = -1;
    for (int value : values) {
      if (value < floor) return false;           //@ fault
      while (size > 0 && values[size - 1] < value) {
        floor = values[--size];                  //@ close
      }
      values[size++] = value;                    //@ push
    }
    return true;                                 //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canBeWalk(vector<int>& values) {
  size_t size = 0;
  int floor = -1;
  for (int value : values) {
    if (value < floor) return false;             //@ fault
    while (size > 0 && values[size - 1] < value) {
      floor = values[--size];                    //@ close
    }
    values[size++] = value;                      //@ push
  }
  return true;                                   //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Checks only the root: first all smaller ones, then all larger ones',
      js: `
function canBeWalk(values) {
  let larger = false;
  for (const value of values.slice(1)) {
    if (value > values[0]) larger = true;
    else if (larger) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Looks only at three numbers that stand side by side',
      js: `
function canBeWalk(values) {
  for (let i = 0; i + 2 < values.length; i++) {
    if (values[i + 2] < values[i] && values[i] < values[i + 1]) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Takes only one number off the pile when a larger one comes',
      js: `
function canBeWalk(values) {
  const open = [];
  let floor = -1;
  for (const value of values) {
    if (value < floor) return false;
    if (open.length && open[open.length - 1] < value) floor = open.pop();
    open.push(value);
  }
  return true;
}
`,
    },
    {
      name: 'Checks whether the list rises, which is the order from left to right',
      js: `
function canBeWalk(values) {
  for (let i = 1; i < values.length; i++) if (values[i] < values[i - 1]) return false;
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Checking only the root', text: 'Smaller ones first and larger ones after them is right for the root, but the same has to be true for each node below it. A fault can sit deep inside one side.', wrong: 'Checks only the root: first all smaller ones, then all larger ones', shows: { values: [9, 3, 5, 2] } },
    { title: 'Looking at neighbours only', text: 'The number, the larger one and the one that comes too late can stand far apart. Many harmless numbers may lie between them.', wrong: 'Looks only at three numbers that stand side by side', shows: { values: [5, 8, 7, 3] } },
    { title: 'Closing one node too few', text: 'A large number can finish many nodes at once. So take numbers off the pile in a loop until the top one is larger, and let the last one be the floor.', wrong: 'Takes only one number off the pile when a larger one comes', shows: { values: [4, 2, 5, 3] } },
    { title: 'Mixing up two orders', text: 'From left to right a search tree gives a rising list. Root-first it does not, it goes down and up again. A rising list is only one of many that are right.', wrong: 'Checks whether the list rises, which is the order from left to right', shows: { values: [2, 1] } },
  ],
  questions: [
    { q: 'How many orders of n numbers are right?', a: 'As many as there are shapes of search trees with n values, because every shape gives one list. For four numbers that is 14 of 24 orders, for ten numbers 16,796 of more than 3.6 million.' },
    { q: 'Do I get the tree as well?', a: 'Yes, almost for free. A number that takes nothing off the pile hangs on the left of the one below it. Otherwise it hangs on the right of the last one taken off.' },
    { q: 'What about the order left, right, root?', a: 'Read that list from the back. Then the root comes first, the larger side second and the smaller side last. The same pile works with a ceiling instead of a floor.' },
    { q: 'Why does the largest finished number matter and not the last one?', a: 'They are the same. A number only leaves the pile when a larger one arrives, and everything that leaves later was above the floor when it came. So the floor never falls.' },
    { q: 'What if equal numbers are allowed?', a: 'Then the task has to say on which side they hang. If equal ones belong on the right, compare with “at most” when you take numbers off the pile. The check against the floor stays the same.' },
  ],
  related: ['search-tree-from-a-root-first-walk', 'can-this-be-the-order-of-leaving', 'how-many-search-trees-from-n-values', 'preorder-walk-of-a-tree'],
}
