const above = (i) => { const way = []; while (i > 0) { i = (i - 1) >> 1; way.push(i) } return way }
const kidsOf = (i, n) => [2 * i + 1, 2 * i + 2].filter((k) => k < n)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))

export default {
  rank: 66,
  title: 'Is this list a heap',
  known: ['binary heap', 'heap property', 'min-heap'],
  also: ['check whether an array is a heap', 'valid heap'],
  level: 'easy',
  sections: ['binary-trees', 'design'],
  tags: ['heap', 'tree'],
  topics: ['heaps'],
  about: 'Read a list as a binary tree, level by level, and check that no value is larger than one directly below it.',

  task: [
    'You get a list `values`. Read it as a tree, level by level from left to right: place 0 is the root, and below the value at place `i` stand the values at the places `2i + 1` and `2i + 2`, as far as the list has them.',
    'Return `true` if no value is larger than a value directly below it, otherwise `false`. Equal values are fine. A list with one value or none has nothing that could break the rule, so the answer is `true`.',
  ],
  call: {
    name: 'isHeap',
    takes: { values: { type: 'int[]', label: 'Values', min: -1000000000, max: 1000000000, least: 0, upTo: 100000, most: 14 } },
    gives: 'bool',
  },
  examples: [
    { in: { values: [3, 8, 5, 12, 9, 4] }, out: false, why: 'The 4 at place 5 stands directly below the 5 at place 2, and 5 is larger than 4. All other pairs are in order.' },
    { in: { values: [1, 5, 2, 7, 5, 6, 2] }, out: true, why: 'The list is not sorted, but it does not have to be. 5 above 5 and 2 above 2 are allowed as well.' },
    { in: { values: [2, 6, 3, 9, 4] }, out: false, why: 'Below the 6 stand 9 and 4. With 9 all is well, with 4 it is not.' },
  ],
  limits: [
    { is: '0 to 100,000 values', so: 'The tree has at most 17 levels. Comparing each value with everything above it stays below 2 million steps.' },
    { is: 'Each value between -1,000,000,000 and 1,000,000,000', so: 'Ask which of two is larger, do not subtract them. They can lie 2 billion apart, close to the limit of 32 bits.' },
  ],
  hints: [
    'Write the list down as a tree. Which values does the rule compare, and which does it say nothing about?',
    'The values below place 0 are at 1 and 2, those below 1 at 3 and 4. How do you get from `i` to the two places below it?',
    'Go through the places that have something below them. The last ones have nothing, or only one value.',
  ],
  asks: {
    views: { values: { type: 'row', label: 'values' }, tree: { type: 'heap', label: 'the same list, read as a tree' } },
    *steps({ values }) {
      const draw = (say, tone = {}) => ({ say, values: { cells: values, tone }, tree: { cells: values, tone } })
      yield draw('Six values in a list. Read level by level they form a tree: 3 is the root, 8 and 5 come next.', { now: [0], pair: [1, 2] })
      yield draw('Below place i stand the places 2i + 1 and 2i + 2. Below place 1 these are 3 and 4, so 12 and 9 stand below 8.', { now: [1], pair: [3, 4] })
      yield draw('The rule compares a value with those directly below it. 8 is not larger than 12 or 9, so this part is in order.', { good: [1, 3, 4] })
      yield draw('8 stands before 5 although it is larger. That is no fault: side by side, no order is asked for.', { bad: [1, 2] })
      yield draw('But 5 stands directly above 4 and is larger. This breaks the rule.', { now: [2], bad: [5] })
      yield draw('One broken place is enough, so the answer is false. With a 6 instead of the 4 it would be true.', { now: [2], bad: [5] })
    },
  },
  cases: [
    { name: 'Empty list', in: { values: [] } },
    { name: 'One value', in: { values: [7] } },
    { name: 'Two values, the larger one on top', in: { values: [2, 1] } },
    { name: 'All the same', in: { values: [4, 4, 4, 4, 4] } },
    { name: 'Falling order', in: { values: [9, 7, 5, 3] } },
    { name: 'The root is larger than its right child', in: { values: [3, 5, 1] } },
    { name: 'The last value has no brother', in: { values: [1, 2, 3, 0] } },
    { name: 'Only the lowest level is wrong', in: { values: [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 1] } },
    { name: 'Smallest and largest values', in: { values: [-1000000000, 1000000000, -1000000000, 1000000000] } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(0, 14)) {
    const values = []
    for (let i = 0; i < n; i++) values.push(i ? values[(i - 1) >> 1] + r.int(0, 4) : r.int(-3, 6))
    if (n > 1 && r.chance(0.55)) { const i = r.int(1, n - 1); values[i] = values[(i - 1) >> 1] - r.int(1, 3) }
    return { values }
  },
  worst: (n) => ({ values: Array.from({ length: n }, (_, i) => i) }),

  approaches: [
    {
      id: 'look-all-the-way-up',
      name: 'Compare each value with all above it',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'From any place it is at most log n levels up to the root, and that way is walked for every value.',
      idea: [
        'In a heap the smallest value is on top, and each branch only gets larger on its way down. So take one value after the other and walk up to the root: nothing on the way may be larger.',
        'From place `i` one level up is place `(i - 1) / 2`, rounded down. That is the way back from `2i + 1` and `2i + 2`.',
      ],
      right: 'Every value directly above another one is on some way to the root, so no broken pair is missed. And the walk never complains about a real heap: if no value is larger than the one directly below it, then none is larger than those further down either.',
      use: 'To see what the rule means for a whole branch. As a check it does more than it has to.',
      views: { values: { type: 'row', label: 'values' }, tree: { type: 'heap', label: 'as a tree' } },
      *steps({ values }) {
        const n = values.length
        const draw = (at, say, vars, tone) => ({ at, say, vars, values: { cells: values, tone }, tree: { cells: values, tone } })
        if (!n) { yield draw('end', 'The list is empty. Nothing can be out of order, the answer is true.', {}, {}); return true }
        yield draw('take', `Start with the root ${values[0]} at place 0. Nothing stands above it.`, { i: 0 }, { now: [0] })
        for (let i = 1; i < n; i++) {
          const way = above(i), stop = way.findIndex((k) => values[k] > values[i])
          if (stop >= 0) {
            const k = way[stop], passed = way.slice(0, stop)
            yield draw('broken', `${values[i]} at place ${i}: on the way up stands ${values[k]} at place ${k}, and that is larger. No heap, the answer is false.`, { i, up: k }, { now: [i], bad: [k], good: passed })
            return false
          }
          yield draw('climb', `${values[i]} at place ${i}: on the way up ${way.length === 1 ? 'stands' : 'stand'} ${words(way.map((k) => values[k]))}. ${way.length === 1 ? 'That is not larger' : 'None is larger'}.`, { i, up: 0 }, { now: [i], good: way })
        }
        yield draw('end', `All ${n} values were checked up to the root. The answer is true.`, {}, { good: values.map((_, i) => i) })
        return true
      },
      code: {
        python: `
def is_heap(values):
    for i in range(len(values)):            #@ take
        up = i
        while up > 0:                       #@ climb
            up = (up - 1) // 2              #@ climb
            if values[up] > values[i]: #@ climb broken
                return False                #@ broken
    return True                             #@ end
`,
        js: `
function isHeap(values) {
  for (let i = 0; i < values.length; i++) {   //@ take
    let up = i;
    while (up > 0) {                          //@ climb
      up = (up - 1) >> 1;                     //@ climb
      if (values[up] > values[i]) { //@ climb broken
        return false;                         //@ broken
      }
    }
  }
  return true;                                //@ end
}
`,
        java: `
class Solution {
  static boolean isHeap(int[] values) {
    for (int i = 0; i < values.length; i++) {   //@ take
      int up = i;
      while (up > 0) {                          //@ climb
        up = (up - 1) / 2;                      //@ climb
        if (values[up] > values[i]) { //@ climb broken
          return false;                         //@ broken
        }
      }
    }
    return true;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isHeap(const vector<int>& values) {
  int n = values.size();
  for (int i = 0; i < n; i++) {                 //@ take
    int up = i;
    while (up > 0) {                            //@ climb
      up = (up - 1) / 2;                        //@ climb
      if (values[up] > values[i]) { //@ climb broken
        return false;                           //@ broken
      }
    }
  }
  return true;                                  //@ end
}
`,
      },
    },
    {
      id: 'look-one-level-down',
      name: 'Compare each value with the two below it',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every value except the root stands directly below exactly one other, so there are n − 1 comparisons in total.',
      idea: [
        'The rule only speaks about a value and the ones directly below it. So look at exactly these pairs and at nothing else.',
        'Go through the places from the front. For place `i` compare with `2i + 1` and `2i + 2`. As soon as `2i + 1` lies outside the list, the rest of the places have nothing below them either, and you are done.',
      ],
      right: 'If each step down a branch never leads to a smaller value, then many steps in a row do not either. So the short comparisons already guarantee that the root is the smallest and that every branch is in order. Checking the values further up again adds nothing.',
      use: 'The right check in practice. It reads each value about twice and stops at the first fault.',
      views: { values: { type: 'row', label: 'values' }, tree: { type: 'heap', label: 'as a tree' } },
      *steps({ values }) {
        const n = values.length, done = []
        const draw = (at, say, vars, tone) => ({ at, say, vars, values: { cells: values, tone }, tree: { cells: values, tone } })
        if (n < 2) { yield draw('end', `${n ? 'A single value has nothing' : 'An empty list has nothing'} below it. The answer is true.`, {}, {}); return true }
        for (let i = 0; 2 * i + 1 < n; i++) {
          const kids = kidsOf(i, n), broken = kids.find((k) => values[k] < values[i])
          yield draw('look', `${values[i]} at place ${i}: directly below ${kids.length === 1 ? 'stands only' : 'stand'} ${words(kids.map((k) => values[k]))}, at ${kids.length === 1 ? 'place' : 'the places'} ${words(kids)}.`, { i, left: 2 * i + 1, right: 2 * i + 2 }, { kept: done, now: [i], pair: kids })
          if (broken !== undefined) {
            yield draw(broken === kids[0] ? 'left' : 'right', `${values[i]} is larger than ${values[broken]}. One broken pair is enough: no heap, the answer is false.`, { i, left: 2 * i + 1, right: 2 * i + 2 }, { kept: done, now: [i], bad: [broken], good: kids.filter((k) => k < broken) })
            return false
          }
          yield draw('fine', `${values[i]} is not larger than ${kids.length === 1 ? 'it' : 'either of them'}. This place is in order.`, { i, left: 2 * i + 1, right: 2 * i + 2 }, { kept: done, good: [i, ...kids] })
          done.push(i)
        }
        yield draw('end', `From place ${done.length} on nothing stands below any more. All pairs are in order, the answer is true.`, {}, { good: values.map((_, i) => i) })
        return true
      },
      code: {
        python: `
def is_heap(values):
    n = len(values)
    i = 0
    while 2 * i + 1 < n:                                #@ look
        left, right = 2 * i + 1, 2 * i + 2              #@ look
        if values[i] > values[left]: #@ left fine
            return False                                #@ left
        if right < n and values[i] > values[right]: #@ right fine
            return False                                #@ right
        i += 1                                          #@ fine
    return True                                         #@ end
`,
        js: `
function isHeap(values) {
  const n = values.length;
  let i = 0;
  while (2 * i + 1 < n) {                               //@ look
    const left = 2 * i + 1, right = 2 * i + 2;          //@ look
    if (values[i] > values[left]) return false; //@ left fine
    if (right < n && values[i] > values[right]) { //@ right fine
      return false;                                     //@ right
    }
    i++;                                                //@ fine
  }
  return true;                                          //@ end
}
`,
        java: `
class Solution {
  static boolean isHeap(int[] values) {
    int n = values.length;
    int i = 0;
    while (2 * i + 1 < n) {                             //@ look
      int left = 2 * i + 1, right = 2 * i + 2;          //@ look
      if (values[i] > values[left]) return false; //@ left fine
      if (right < n && values[i] > values[right]) { //@ right fine
        return false;                                   //@ right
      }
      i++;                                              //@ fine
    }
    return true;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isHeap(const vector<int>& values) {
  int n = values.size();
  int i = 0;
  while (2 * i + 1 < n) {                               //@ look
    int left = 2 * i + 1, right = 2 * i + 2;            //@ look
    if (values[i] > values[left]) return false; //@ left fine
    if (right < n && values[i] > values[right]) { //@ right fine
      return false;                                     //@ right
    }
    i++;                                                //@ fine
  }
  return true;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only checks that the smallest value is in front',
      js: `
function isHeap(values) {
  return values.every((x) => x >= values[0]);
}
`,
    },
    {
      name: 'Asks for a sorted list',
      js: `
function isHeap(values) {
  return values.every((x, i) => i === 0 || values[i - 1] <= x);
}
`,
    },
    {
      name: 'Forgets the right child',
      js: `
function isHeap(values) {
  for (let i = 0; 2 * i + 1 < values.length; i++) if (values[i] > values[2 * i + 1]) return false;
  return true;
}
`,
    },
    {
      name: 'Does not allow equal values',
      js: `
function isHeap(values) {
  for (let i = 1; i < values.length; i++) if (values[(i - 1) >> 1] >= values[i]) return false;
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the first value', text: 'In a heap the smallest value is in front, but not every list with the smallest value in front is a heap. The rule holds at every place, also three levels further down.', wrong: 'Only checks that the smallest value is in front', shows: { values: [1, 5, 2, 3] } },
    { title: 'Mixing up a heap and a sorted list', text: 'Values on the same level may stand in any order. A sorted list is always a heap, but most heaps are not sorted.', wrong: 'Asks for a sorted list', shows: { values: [1, 3, 2] } },
    { title: 'Leaving out the right child', text: 'It is easy to test `2i + 1` and stop there. Every second value of the list then goes unchecked.', wrong: 'Forgets the right child', shows: { values: [4, 5, 3] } },
    { title: 'Reading past the end', text: 'The last place with something below it may have a left child only. Ask whether `2i + 2` is still inside before you read it. Java stops with an error otherwise, and C++ reads whatever happens to be there.' },
    { title: 'Taking the formula for counting from 1', text: 'In many books the root has the number 1, and the children of `i` are `2i` and `2i + 1`. Lists here begin at 0, so both move up by one place.' },
  ],
  questions: [
    { q: 'Why is a heap kept in a plain list?', a: 'Because the tree has no gaps: each level is full before the next one begins. So the place alone says who stands above and below, and no links between the values have to be stored.' },
    { q: 'How do I get from a value to the one above it?', a: 'From place i go to (i − 1) / 2, rounded down. The places 5 and 6 both lead to 2. With this you can write the check from the other side: every value from place 1 on must not be smaller than the one above it.' },
    { q: 'Is a sorted list a heap?', a: 'Yes, if it rises. The place below is always further back in the list, so its value is at least as large. Turned around, a falling list is a heap with the largest value on top.' },
    { q: 'What changes for a heap with the largest value on top?', a: 'Only the direction of the comparison: then no value may be smaller than one directly below it. This is called a max-heap, the one here a min-heap.' },
    { q: 'What can I read off a heap, and what not?', a: 'The smallest value is in front, that is certain. The second smallest is at place 1 or 2. Where the largest is you cannot tell, only that it is somewhere among the values with nothing below them.' },
  ],
}
