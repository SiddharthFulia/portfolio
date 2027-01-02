const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, word = 'number') => `${n} ${word}${n === 1 ? '' : 's'}`

export default {
  rank: 108,
  title: 'Middle of two sorted lists',
  known: ['median'],
  also: ['median of two sorted arrays', 'k-th smallest of two sorted lists'],
  level: 'hard',
  sections: ['two-pointers'],
  tags: ['binary search', 'divide and conquer', 'two pointers'],
  topics: ['searching', 'divide-conquer', 'arrays'],
  about: 'Find the value that would stand in the middle if two sorted lists were merged, without merging them.',

  task: [
    'Two weather stations hand in the temperatures they measured, each list sorted from cold to warm: `a` and `b`. The lists may have different lengths, and one of them may be empty, but not both.',
    'Return the middle value of all measurements together. If their number is even, there are two in the middle: return the mean of both, which can end in .5.',
  ],
  call: {
    name: 'middleValue',
    takes: {
      a: { type: 'int[]', label: 'First sorted list', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 8 },
      b: { type: 'int[]', label: 'Second sorted list', min: -1000000, max: 1000000, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'double',
    valid({ a, b }) {
      if (!a.length && !b.length) return 'First sorted list: at least one of the two lists needs a number.'
      if (a.some((x, i) => i && x < a[i - 1])) return 'First sorted list: the numbers have to be in rising order.'
      if (b.some((x, i) => i && x < b[i - 1])) return 'Second sorted list: the numbers have to be in rising order.'
      return undefined
    },
  },
  examples: [
    { in: { a: [3, 20, 26, 31], b: [5, 8, 12, 17, 24] }, out: 17, why: 'All nine in order are 3, 5, 8, 12, 17, 20, 24, 26, 31. Four stand before the 17 and four behind it.' },
    { in: { a: [4, 10], b: [7, 12] }, out: 8.5, why: 'In order: 4, 7, 10, 12. The two in the middle are 7 and 10, and their mean is 8.5.' },
    { in: { a: [], b: [-6, -1, 2] }, out: -1, why: 'With one list empty, the middle of the other one is the answer.' },
  ],
  limits: [
    { is: '0 to 100,000 numbers in each list, at least one in total', so: 'Merging as far as the middle takes up to 100,000 steps, cutting the shorter list 17 rounds.' },
    { is: 'Temperatures from -1,000,000 to 1,000,000, some may be equal', so: 'Two of them can be added without leaving 32 bits. Only their mean needs a decimal type.' },
  ],
  hints: [
    'You do not need the merged list, only what stands at one or two places of it. How far would you have to merge?',
    'The middle splits all numbers into a smaller half and a larger half. How many of `a` can be in the smaller half, and what does that say about `b`?',
    'If you cut `a` after i numbers, the cut in `b` is fixed, because the two left parts together have to be half of all. Only one i has to be found.',
  ],
  asks: {
    views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
    *steps({ a, b }) {
      const draw = (say, ta = {}, tb = {}) => ({ say, a: { cells: a, tone: ta }, b: { cells: b, tone: tb } })
      yield draw('Two lists, each in rising order: four numbers and five numbers.')
      yield draw('Together they are nine. The middle one has four numbers before it and four behind it.')
      yield draw('The four smallest of all are 3, 5, 8 and 12. One is from a, three are from b.', { kept: [0] }, { kept: [0, 1, 2] })
      yield draw('The four largest are 20, 24, 26 and 31. Three are from a, one is from b.', { kept: [0], pair: [1, 2, 3] }, { kept: [0, 1, 2], pair: [4] })
      yield draw('Between them stands 17. That is the answer. The middle of a list alone says little: for b it would be 12.', { kept: [0], pair: [1, 2, 3] }, { kept: [0, 1, 2], pair: [4], good: [3] })
    },
  },
  hidden: [
    { name: 'One number in all', in: { a: [7], b: [] }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One number each', in: { a: [2], b: [5] }, breaks: 'Code that rounds the mean down to a whole number.', catches: ['Takes only one number when the count is even', 'Rounds the mean down to a whole number'] },
    { name: 'All of a before all of b', in: { a: [1, 2, 3], b: [10, 20, 30, 40] }, breaks: 'Code that takes the mean of the two middles.', catches: ['Takes the mean of the two middles'] },
    { name: 'All of b before all of a', in: { a: [15, 16, 18], b: [1, 4, 9] }, breaks: 'Code that puts one list behind the other without merging.', catches: ['Takes the mean of the two middles', 'Takes only one number when the count is even', 'Puts one list behind the other without merging'] },
    { name: 'Everything equal', in: { a: [6, 6, 6], b: [6, 6] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'One small number against many', in: { a: [1], b: [2, 3, 5, 8, 21, 34, 55] }, breaks: 'Code that takes only one number when the count is even.', catches: ['Takes the mean of the two middles', 'Takes only one number when the count is even', 'Rounds the mean down to a whole number'] },
    { name: 'Two small numbers against many', in: { a: [4, 5, 7, 9, 12, 16, 20, 33], b: [1, 2] }, breaks: 'Code that puts one list behind the other without merging, or that takes the mean of the two middles.', catches: ['Takes the mean of the two middles', 'Takes only one number when the count is even', 'Puts one list behind the other without merging'] },
    { name: 'Second list empty, even count', in: { a: [3, 8, 9, 20], b: [] }, breaks: 'Code that rounds the mean down to a whole number, or that takes only one number when the count is even.', catches: ['Takes only one number when the count is even', 'Rounds the mean down to a whole number'] },
    { name: 'Mean below zero', in: { a: [-9, -4], b: [-7, -2] }, breaks: 'Code that rounds the mean down to a whole number, or that takes only one number when the count is even.', catches: ['Takes only one number when the count is even', 'Rounds the mean down to a whole number'] },
    { name: 'Smallest and largest values', in: { a: [-1000000, 1000000], b: [999999] }, breaks: 'Code that takes the mean of the two middles.', catches: ['Takes the mean of the two middles'] },
    { name: 'One list lies around the other', in: { a: [-3], b: [-1000000, 1000000] }, breaks: 'Code that puts one list behind the other. Here one lies in the middle of the other.', catches: ['Takes the mean of the two middles', 'Puts one list behind the other without merging'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that puts one list behind the other without merging, or that rounds the mean down to a whole number.', catches: ['Takes the mean of the two middles', 'Takes only one number when the count is even', 'Rounds the mean down to a whole number', 'Puts one list behind the other without merging'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Code that takes only one number when the count is even, or that rounds the mean down to a whole number.', catches: ['Takes only one number when the count is even', 'Rounds the mean down to a whole number'] },
  ],
  random(r, n) {
    const reach = n ? 1000000 : 12, make = (k) => r.ints(k, -reach, reach).sort((x, y) => x - y)
    return { a: make(n ?? r.int(0, 6)), b: make(n ?? r.int(1, 6)) }
  },
  worst: (n) => ({ a: range(0, n).map((i) => 2 * i), b: range(0, n).map((i) => 2 * i + 1) }),

  approaches: [
    {
      id: 'merge-half',
      name: 'Merge as far as the middle',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'Half of all numbers are taken once, n and m being the two lengths. Only the last two are kept.',
      idea: [
        'Always take the smaller one of the two fronts, as if the lists were being merged. That gives all numbers in rising order.',
        'Nothing has to be written down except the last number and the one before it. Stop as soon as the middle is reached.',
      ],
      right: 'Both lists are sorted, so the smallest number not yet taken is one of the two fronts. By taking the smaller front each time, the numbers come in the order of the merged list, and the one taken at the middle is the middle.',
      use: 'For most real cases. It is short, needs no memory, and 100,000 steps pass in a moment. It also works when the numbers arrive one after the other, as long as you know how many there will be.',
      views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
      *steps({ a, b }) {
        const total = a.length + b.length, half = total >> 1
        let i = 0, j = 0, before = 0, now = 0
        const draw = (at, say, vars, ta = {}, tb = {}) => ({ at, say, vars: { total, ...vars }, a: { cells: a, at: { i }, tone: { gone: range(0, i), ...ta } }, b: { cells: b, at: { j }, tone: { gone: range(0, j), ...tb } } })
        yield draw('begin', `There are ${some(total)}. ${total % 2 ? `The middle is reached with number ${half + 1} in order` : `The middle two are number ${half} and number ${half + 1} in order`}.`, {})
        for (let taken = 1; taken <= half + 1; taken++) {
          const fromA = j === b.length || (i < a.length && a[i] <= b[j]), other = fromA ? b[j] : a[i]
          before = now; now = fromA ? a[i] : b[j]
          const why = other === undefined ? `${fromA ? 'b' : 'a'} is used up` : now === other ? 'both fronts are equal' : `${now} is smaller than ${other}`
          yield draw(fromA ? 'from-a' : 'from-b', `Number ${taken} is ${now} from ${fromA ? 'a' : 'b'}: ${why}.`, taken > 1 ? { taken, before, now } : { taken, now }, fromA ? { now: [i] } : {}, fromA ? {} : { now: [j] })
          if (fromA) i++; else j++
        }
        const odd = total % 2 === 1, out = odd ? now : (before + now) / 2
        yield draw(odd ? 'odd' : 'even', odd ? `The count is odd, so the last number taken, ${now}, is the middle.` : `The count is even. The mean of ${before} and ${now} is ${out}.`, odd ? { now } : { before, now })
        return out
      },
      code: {
        python: `
def middle_value(a, b):
    total = len(a) + len(b)                 #@ begin
    i = j = before = now = 0                #@ begin
    for _ in range(total // 2 + 1):
        before = now
        if j == len(b) or (i < len(a) and a[i] <= b[j]):
            now = a[i]                      #@ from-a
            i += 1                          #@ from-a
        else:
            now = b[j]                      #@ from-b
            j += 1                          #@ from-b
    if total % 2 == 1:
        return now                          #@ odd
    return (before + now) / 2               #@ even
`,
        js: `
function middleValue(a, b) {
  const total = a.length + b.length;        //@ begin
  let i = 0, j = 0, before = 0, now = 0;    //@ begin
  for (let taken = 0; taken <= total >> 1; taken++) {
    before = now;
    if (j === b.length || (i < a.length && a[i] <= b[j])) {
      now = a[i++];                         //@ from-a
    } else {
      now = b[j++];                         //@ from-b
    }
  }
  if (total % 2 === 1) return now;          //@ odd
  return (before + now) / 2;                //@ even
}
`,
        java: `
class Solution {
  static double middleValue(int[] a, int[] b) {
    int total = a.length + b.length;        //@ begin
    int i = 0, j = 0, before = 0, now = 0;  //@ begin
    for (int taken = 0; taken <= total / 2; taken++) {
      before = now;
      if (j == b.length || (i < a.length && a[i] <= b[j])) {
        now = a[i++];                       //@ from-a
      } else {
        now = b[j++];                       //@ from-b
      }
    }
    if (total % 2 == 1) return now;         //@ odd
    return (before + now) / 2.0;            //@ even
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

double middleValue(const vector<int>& a, const vector<int>& b) {
  int n = a.size(), m = b.size(), total = n + m;   //@ begin
  int i = 0, j = 0, before = 0, now = 0;    //@ begin
  for (int taken = 0; taken <= total / 2; taken++) {
    before = now;
    if (j == m || (i < n && a[i] <= b[j])) {
      now = a[i++];                         //@ from-a
    } else {
      now = b[j++];                         //@ from-b
    }
  }
  if (total % 2 == 1) return now;           //@ odd
  return (before + now) / 2.0;              //@ even
}
`,
      },
    },
    {
      id: 'drop-blocks',
      name: 'Drop blocks that come before the middle',
      time: 'O(log(n + m))', space: 'O(1)',
      cost: 'About half of the numbers still to be passed go in each round. That is about 17 rounds for 200,000 numbers. An even count asks for two numbers, so it takes twice as many.',
      idea: [
        'Ask a more general question: which number is the k-th in order? The middle is one such question, or two when the count is even.',
        'Look at the block of the next k / 2 numbers in each list and compare the last number of both blocks. The block with the smaller end lies completely before the k-th number. Drop it, and lower k by its length.',
        'When k is 1, the smaller front is the answer.',
      ],
      right: 'Take the block with the smaller end. Smaller than this end can only be the other numbers of its own block and, from the other list, numbers before the end of the other block. Together that is at most k - 2, so the end is at most the number k - 1 in order. The k-th number is not in this block, and dropping it moves the k-th number up by exactly its length.',
      use: 'When you need the k-th number of two sorted lists for any k and not only the middle, for example the best 100 of two rankings.',
      views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
      *steps({ a, b }) {
        const total = a.length + b.length, half = total >> 1, odd = total % 2 === 1
        const draw = (at, say, vars, i = 0, j = 0, ta = {}, tb = {}, sa = {}, sb = {}) => ({ at, say, vars, a: { cells: a, tone: { gone: range(0, i), ...ta }, span: sa }, b: { cells: b, tone: { gone: range(0, j), ...tb }, span: sb } })
        yield draw(odd ? 'odd' : 'even', `There are ${some(total)}. ${odd ? `Asked for is number ${half + 1} in order` : `Asked for are number ${half} and number ${half + 1} in order, one after the other`}.`, { k: odd ? half + 1 : half })
        function* kth(k) {
          let i = 0, j = 0
          for (;;) {
            if (i === a.length) { const x = b[j + k - 1]; yield draw('a-empty', `Nothing is left of a. So number ${k} from here is in b: ${x}.`, { k }, i, j, {}, { good: [j + k - 1] }); return x }
            if (j === b.length) { const x = a[i + k - 1]; yield draw('b-empty', `Nothing is left of b. So number ${k} from here is in a: ${x}.`, { k }, i, j, { good: [i + k - 1] }); return x }
            if (k === 1) {
              const x = Math.min(a[i], b[j]), inA = a[i] <= b[j]
              yield draw('last', `Only the next number is wanted now. It is the smaller front: ${a[i]} or ${b[j]} gives ${x}.`, { k }, i, j, { [inA ? 'good' : 'now']: [i] }, { [inA ? 'now' : 'good']: [j] }); return x
            }
            const step = k >> 1, x = Math.min(i + step, a.length) - 1, y = Math.min(j + step, b.length) - 1, dropA = a[x] <= b[y]
            const size = dropA ? x + 1 - i : y + 1 - j
            yield draw(dropA ? 'drop-a' : 'drop-b', `Wanted is number ${k} from here. Of the ends ${a[x]} and ${b[y]}, ${a[x] === b[y] ? 'which are equal, take the one in a' : `${dropA ? a[x] : b[y]} is smaller`}. ${size === 1 ? 'It goes' : `Its block of ${size} goes`}, and k becomes ${k - size}.`, { k: k - size }, i, j,
              { [dropA ? 'bad' : 'pair']: range(i, x + 1) }, { [dropA ? 'pair' : 'bad']: range(j, y + 1) })
            k -= size
            if (dropA) i = x + 1; else j = y + 1
          }
        }
        if (odd) return yield* kth(half + 1)
        const left = yield* kth(half)
        const right = yield* kth(half + 1), out = (left + right) / 2
        yield draw('even', `The two in the middle are ${left} and ${right}. Their mean is ${out}.`, {})
        return out
      },
      code: {
        python: `
def kth(a, b, k):
    i = j = 0
    while True:
        if i == len(a):
            return b[j + k - 1]             #@ a-empty
        if j == len(b):
            return a[i + k - 1]             #@ b-empty
        if k == 1:
            return min(a[i], b[j])          #@ last
        x = min(i + k // 2, len(a)) - 1
        y = min(j + k // 2, len(b)) - 1
        if a[x] <= b[y]:
            k -= x + 1 - i                  #@ drop-a
            i = x + 1                       #@ drop-a
        else:
            k -= y + 1 - j                  #@ drop-b
            j = y + 1                       #@ drop-b

def middle_value(a, b):
    total = len(a) + len(b)
    half = total // 2
    if total % 2 == 1:
        return kth(a, b, half + 1)          #@ odd
    return (kth(a, b, half) + kth(a, b, half + 1)) / 2   #@ even
`,
        js: `
function kth(a, b, k) {
  let i = 0, j = 0;
  while (true) {
    if (i === a.length) return b[j + k - 1];      //@ a-empty
    if (j === b.length) return a[i + k - 1];      //@ b-empty
    if (k === 1) return Math.min(a[i], b[j]);     //@ last
    const x = Math.min(i + (k >> 1), a.length) - 1;
    const y = Math.min(j + (k >> 1), b.length) - 1;
    if (a[x] <= b[y]) {
      k -= x + 1 - i;                       //@ drop-a
      i = x + 1;                            //@ drop-a
    } else {
      k -= y + 1 - j;                       //@ drop-b
      j = y + 1;                            //@ drop-b
    }
  }
}

function middleValue(a, b) {
  const total = a.length + b.length, half = total >> 1;
  if (total % 2 === 1) return kth(a, b, half + 1);          //@ odd
  return (kth(a, b, half) + kth(a, b, half + 1)) / 2;       //@ even
}
`,
        java: `
class Solution {
  static int kth(int[] a, int[] b, int k) {
    int i = 0, j = 0;
    while (true) {
      if (i == a.length) return b[j + k - 1];     //@ a-empty
      if (j == b.length) return a[i + k - 1];     //@ b-empty
      if (k == 1) return Math.min(a[i], b[j]);    //@ last
      int x = Math.min(i + k / 2, a.length) - 1;
      int y = Math.min(j + k / 2, b.length) - 1;
      if (a[x] <= b[y]) {
        k -= x + 1 - i;                     //@ drop-a
        i = x + 1;                          //@ drop-a
      } else {
        k -= y + 1 - j;                     //@ drop-b
        j = y + 1;                          //@ drop-b
      }
    }
  }

  static double middleValue(int[] a, int[] b) {
    int total = a.length + b.length, half = total / 2;
    if (total % 2 == 1) return kth(a, b, half + 1);         //@ odd
    return (kth(a, b, half) + kth(a, b, half + 1)) / 2.0;   //@ even
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int kth(const vector<int>& a, const vector<int>& b, int k) {
  int n = a.size(), m = b.size(), i = 0, j = 0;
  while (true) {
    if (i == n) return b[j + k - 1];        //@ a-empty
    if (j == m) return a[i + k - 1];        //@ b-empty
    if (k == 1) return min(a[i], b[j]);     //@ last
    int x = min(i + k / 2, n) - 1;
    int y = min(j + k / 2, m) - 1;
    if (a[x] <= b[y]) {
      k -= x + 1 - i;                       //@ drop-a
      i = x + 1;                            //@ drop-a
    } else {
      k -= y + 1 - j;                       //@ drop-b
      j = y + 1;                            //@ drop-b
    }
  }
}

double middleValue(const vector<int>& a, const vector<int>& b) {
  int total = a.size() + b.size(), half = total / 2;
  if (total % 2 == 1) return kth(a, b, half + 1);           //@ odd
  return (kth(a, b, half) + kth(a, b, half + 1)) / 2.0;     //@ even
}
`,
      },
    },
    {
      id: 'cut-shorter',
      name: 'Find the right cut in the shorter list',
      time: 'O(log(min(n, m)))', space: 'O(1)',
      cost: 'A binary search over the places of the shorter list alone: 17 rounds for 100,000 numbers, and a single one when it is empty.',
      idea: [
        'Cut both lists into a left and a right part, so that the two left parts together hold half of all numbers (one more when the count is odd). If `a` is cut after `i` numbers, `b` has to be cut after `half - i`. So only `i` is open.',
        'The cut is right when no number on the left is larger than one on the right. Inside each list that is given. Across the lists two comparisons are enough: the last one left in `a` with the first one right in `b`, and the other way round.',
        'If the last one left in `a` is too large, cut `a` earlier, otherwise later. At the right cut the middle is the largest number on the left, or its mean with the smallest one on the right.',
      ],
      right: 'If the last number left in `a` is larger than the first one right in `b`, then a later cut in `a` leaves a number there that is at least as large, and in `b` one that is at most as large. So all later cuts are wrong too, and the search may leave them out. The other case is its mirror image. With the right cut, the left parts hold exactly the smaller half, and the middle stands at its border.',
      use: 'When the lists lie in memory and one of them may be much shorter: ten numbers against a million need four rounds.',
      views: { a: { type: 'row', label: 'a, the shorter list' }, b: { type: 'row', label: 'b' } },
      *steps(input) {
        const swap = input.a.length > input.b.length, a = swap ? input.b : input.a, b = swap ? input.a : input.b
        const n = a.length, m = b.length, half = (n + m + 1) >> 1
        let lo = 0, hi = n
        const draw = (at, say, vars, va = {}, vb = {}) => ({ at, say, vars, a: { cells: a, ...va }, b: { cells: b, ...vb } })
        yield draw('begin', `${swap ? 'The second list is shorter, so the two change names. ' : ''}The left parts have to hold ${half} of the ${some(n + m)}. From a that can be ${n ? `0 to ${n}` : 'none'}.`, { half, lo, hi })
        for (;;) {
          const i = (lo + hi) >> 1, j = half - i
          const aLeft = i ? a[i - 1] : -Infinity, aRight = i < n ? a[i] : Infinity, bLeft = j ? b[j - 1] : -Infinity, bRight = j < m ? b[j] : Infinity
          const pic = (bad, keep) => [
            { tone: { kept: range(0, i).filter((x) => !(bad === 'a' && x === i - 1)), ...(bad === 'a' ? { bad: [i - 1] } : bad === 'b' ? { bad: [i] } : {}), ...keep?.[0] }, at: { i } },
            { tone: { kept: range(0, j).filter((x) => !(bad === 'b' && x === j - 1)), ...(bad === 'a' ? { bad: [j] } : bad === 'b' ? { bad: [j - 1] } : {}), ...keep?.[1] }, at: { j } }]
          const cut = `Cut a after ${i} and b after ${j}.`
          if (aLeft > bRight) {
            hi = i - 1
            yield draw('earlier', `${cut} On the left ${aLeft} is larger than ${bRight} on the right. So a gives too many: hi moves to ${hi}.`, { half, lo, hi, i, j }, ...pic('a'))
          } else if (bLeft > aRight) {
            lo = i + 1
            yield draw('later', `${cut} On the left ${bLeft} is larger than ${aRight} on the right. So a gives too few: lo moves to ${lo}.`, { half, lo, hi, i, j }, ...pic('b'))
          } else {
            const left = Math.max(aLeft, bLeft), right = Math.min(aRight, bRight), odd = (n + m) % 2 === 1
            yield draw('fits', `${cut} Now nothing on the left is larger than anything on the right. The cut is right.`, { half, lo, hi, i, j }, ...pic())
            const inA = aLeft >= bLeft, rightA = aRight <= bRight
            const good = [[...(inA ? [i - 1] : []), ...(!odd && rightA ? [i] : [])], [...(inA ? [] : [j - 1]), ...(!odd && !rightA ? [j] : [])]]
            const tones = [i, j].map((c, q) => ({ kept: range(0, c).filter((x) => !good[q].includes(x)), good: good[q] }))
            const out = odd ? left : (left + right) / 2
            yield draw(odd ? 'odd' : 'even', odd ? `The left side has one number more, and its largest is the middle: ${left}.` : `The largest on the left is ${left}, the smallest on the right is ${right}. Their mean is ${out}.`, { half, lo, hi, i, j }, { tone: tones[0], at: { i } }, { tone: tones[1], at: { j } })
            return out
          }
        }
      },
      code: {
        python: `
def middle_value(a, b):
    if len(a) > len(b):
        a, b = b, a
    n, m = len(a), len(b)
    half = (n + m + 1) // 2                 #@ begin
    lo, hi = 0, n                           #@ begin
    while True:
        i = (lo + hi) // 2
        j = half - i
        a_left = a[i - 1] if i > 0 else float('-inf')
        a_right = a[i] if i < n else float('inf')
        b_left = b[j - 1] if j > 0 else float('-inf')
        b_right = b[j] if j < m else float('inf')
        if a_left > b_right:
            hi = i - 1                      #@ earlier
        elif b_left > a_right:
            lo = i + 1                      #@ later
        else:                               #@ fits
            left = max(a_left, b_left)
            if (n + m) % 2 == 1:
                return left                 #@ odd
            return (left + min(a_right, b_right)) / 2   #@ even
`,
        js: `
function middleValue(a, b) {
  if (a.length > b.length) [a, b] = [b, a];
  const n = a.length, m = b.length;
  const half = (n + m + 1) >> 1;            //@ begin
  let lo = 0, hi = n;                       //@ begin
  while (true) {
    const i = (lo + hi) >> 1, j = half - i;
    const aLeft = i > 0 ? a[i - 1] : -Infinity;
    const aRight = i < n ? a[i] : Infinity;
    const bLeft = j > 0 ? b[j - 1] : -Infinity;
    const bRight = j < m ? b[j] : Infinity;
    if (aLeft > bRight) {
      hi = i - 1;                           //@ earlier
    } else if (bLeft > aRight) {
      lo = i + 1;                           //@ later
    } else {                                //@ fits
      const left = Math.max(aLeft, bLeft);
      if ((n + m) % 2 === 1) return left;   //@ odd
      return (left + Math.min(aRight, bRight)) / 2;   //@ even
    }
  }
}
`,
        java: `
class Solution {
  static double middleValue(int[] a, int[] b) {
    if (a.length > b.length) return middleValue(b, a);
    int n = a.length, m = b.length;
    int half = (n + m + 1) / 2;             //@ begin
    int lo = 0, hi = n;                     //@ begin
    while (true) {
      int i = (lo + hi) / 2, j = half - i;
      int aLeft = i > 0 ? a[i - 1] : Integer.MIN_VALUE;
      int aRight = i < n ? a[i] : Integer.MAX_VALUE;
      int bLeft = j > 0 ? b[j - 1] : Integer.MIN_VALUE;
      int bRight = j < m ? b[j] : Integer.MAX_VALUE;
      if (aLeft > bRight) {
        hi = i - 1;                         //@ earlier
      } else if (bLeft > aRight) {
        lo = i + 1;                         //@ later
      } else {                              //@ fits
        int left = Math.max(aLeft, bLeft);
        if ((n + m) % 2 == 1) return left;  //@ odd
        return (left + Math.min(aRight, bRight)) / 2.0;   //@ even
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

double middleValue(const vector<int>& a, const vector<int>& b) {
  if (a.size() > b.size()) return middleValue(b, a);
  int n = a.size(), m = b.size();
  int half = (n + m + 1) / 2;               //@ begin
  int lo = 0, hi = n;                       //@ begin
  while (true) {
    int i = (lo + hi) / 2, j = half - i;
    int aLeft = i > 0 ? a[i - 1] : INT_MIN;
    int aRight = i < n ? a[i] : INT_MAX;
    int bLeft = j > 0 ? b[j - 1] : INT_MIN;
    int bRight = j < m ? b[j] : INT_MAX;
    if (aLeft > bRight) {
      hi = i - 1;                           //@ earlier
    } else if (bLeft > aRight) {
      lo = i + 1;                           //@ later
    } else {                                //@ fits
      int left = max(aLeft, bLeft);
      if ((n + m) % 2 == 1) return left;    //@ odd
      return (left + min(aRight, bRight)) / 2.0;   //@ even
    }
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the mean of the two middles',
      js: `
function middleValue(a, b) {
  const one = (v) => v.length % 2 ? v[v.length >> 1] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  if (!a.length) return one(b);
  if (!b.length) return one(a);
  return (one(a) + one(b)) / 2;
}
`,
    },
    {
      name: 'Takes only one number when the count is even',
      js: `
function middleValue(a, b) {
  const all = [...a, ...b].sort((x, y) => x - y);
  return all[all.length >> 1];
}
`,
    },
    {
      name: 'Rounds the mean down to a whole number',
      js: `
function middleValue(a, b) {
  const all = [...a, ...b].sort((x, y) => x - y), half = all.length >> 1;
  return all.length % 2 ? all[half] : Math.floor((all[half - 1] + all[half]) / 2);
}
`,
    },
    {
      name: 'Puts one list behind the other without merging',
      js: `
function middleValue(a, b) {
  const all = [...a, ...b], half = all.length >> 1;
  return all.length % 2 ? all[half] : (all[half - 1] + all[half]) / 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the middle of both middles', text: 'The two middles say nothing about how the lists interlock, and a short list would count as much as a long one.', wrong: 'Takes the mean of the two middles', shows: { a: [9], b: [1, 2, 3] } },
    { title: 'Forgetting the even count', text: 'With an even number of measurements two of them share the middle. Decide by the total, not by the length of one list.', wrong: 'Takes only one number when the count is even', shows: { a: [2], b: [5] } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ `(7 + 10) / 2` is 8, and half a degree is lost before the result becomes a decimal. Divide by `2.0`.', wrong: 'Rounds the mean down to a whole number', shows: { a: [7], b: [10] } },
    { title: 'Reading past the end at the cut', text: 'If a cut lies at the very beginning or the very end, one of the four neighbours does not exist. Give it a value that never disturbs: minus infinity on the left, infinity on the right.' },
    { title: 'Searching in the longer list', text: 'Then `half - i` can become negative or larger than the other list. Swap the lists first, so that `i` runs over the shorter one.' },
  ],
  questions: [
    { q: 'Why does the left side get one number more when the count is odd?', a: 'Then the middle value itself belongs to the left side and is its largest number. With `half = (n + m + 1) / 2` both cases use the same cut.' },
    { q: 'What happens with equal numbers?', a: 'Nothing special. The cut only demands that no number on the left is larger than one on the right, and equal numbers may stand on both sides.' },
    { q: 'Is the fast solution worth it?', a: 'Rarely for one question, since reading the lists already takes n + m steps. It pays off when the lists are there anyway and many such questions are asked.' },
    { q: 'Does it work for more than two lists?', a: 'The cut does not carry over, because the other cuts are no longer fixed by the first one. For many lists, search for the value instead: count by binary search how many numbers in each list are at most x.' },
  ],
}
