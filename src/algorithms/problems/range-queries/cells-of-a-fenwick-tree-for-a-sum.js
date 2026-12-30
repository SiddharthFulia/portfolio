const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const cover = (i) => (lowest(i) === 1 ? `number ${i}` : `numbers ${i - lowest(i) + 1} to ${i}`)
// Cells 1 to n as bars: cell i ends at i and is as long as its lowest 1 is worth
const picture = (n) => {
  const top = n ? Math.floor(Math.log2(n)) : 0, all = range(1, n + 1)
  return (tone = {}, until = n) => ({ bars: all.slice(0, until).map((i) => [i - lowest(i), i, `${i}`]), row: all.slice(0, until).map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(tone).map(([t, cells]) => [t, cells.map((i) => i - 1)])) })
}

export default {
  rank: 173,
  title: 'Which cells of a Fenwick tree make up a sum',
  known: ['Fenwick tree', 'binary indexed tree', 'lowest set bit'],
  also: ['BIT query path', 'fenwick prefix query cells'],
  level: 'easy',
  tags: ['fenwick tree', 'bit tricks', 'maths'],
  topics: ['fenwick-trees'],
  about: 'Each cell of a Fenwick tree holds the sum of a few neighbours. Name the cells that add up to the first k numbers.',

  task: [
    'A Fenwick tree keeps the sums of a list in cells, counted from 1. How many numbers a cell covers is hidden in its own number: write it in base two and look at its lowest 1, the one furthest to the right. 10 is 1010, its lowest 1 stands for a 2, so cell 10 covers two numbers, the 9th and the 10th. Cell 8 is 1000 and covers eight, from the 1st to the 8th.',
    'You want the sum of the first `k` numbers. Return the cells that have to be added for it, the largest cell number first. Every number has to be covered exactly once. For `k` = 0 no cell is needed.',
  ],
  call: {
    name: 'cellsFor',
    takes: { k: { type: 'int', label: 'How many numbers', min: 0, max: 1000000000, most: 12 } },
    gives: 'int[]',
  },
  examples: [
    { in: { k: 11 }, out: [11, 10, 8], why: 'Cell 11 covers the 11th number, cell 10 the 9th and 10th, cell 8 all from the 1st to the 8th.' },
    { in: { k: 6 }, out: [6, 4], why: '6 is 110, so cell 6 covers the 5th and 6th number. Cell 4 covers the first four.' },
    { in: { k: 8 }, out: [8], why: 'A power of two has only a single one. Its cell covers everything from the beginning.' },
    { in: { k: 0 }, out: [], why: 'There is nothing to add.' },
  ],
  limits: [
    { is: '0 to 1,000,000,000 numbers', so: 'Going through all cells takes a billion steps. The answer never has more than 29 entries.' },
  ],
  hints: [
    'Which cell ends exactly at the k-th number? How many numbers does it cover, and how many are left before it?',
    'After the first cell you have the same question again with a smaller k.',
    'What happens to a number in base two when you take away the value of its lowest 1?',
  ],
  asks: {
    views: { cells: { type: 'intervals', label: 'which numbers each cell covers' } },
    *steps({ k }) {
      const view = picture(k), draw = (say, tone, vars = {}) => ({ say, vars, cells: view(tone) })
      yield draw('Eleven cells of a Fenwick tree. A bar shows which numbers a cell covers, and it ends at the number of the cell.')
      yield draw('10 is 1010 in base two. The lowest 1 is worth 2, so cell 10 covers the 9th and the 10th number.', { now: [10] })
      yield draw('Wanted is the sum of the first 11 numbers. Cells have to be chosen that cover all of them.', {}, { k })
      yield draw('Cell 9 beside cell 10 would count the 9th number twice. That is not allowed.', { bad: [9], now: [10] }, { k })
      yield draw('These three lie side by side without a gap. The answer names them from the end: 11, 10, 8.', { good: [11, 10, 8] }, { k })
    },
  },
  cases: [
    { name: 'One number', in: { k: 1 } },
    { name: 'Two numbers', in: { k: 2 } },
    { name: 'All ones in base two', in: { k: 7 } },
    { name: 'Ones and zeros in turn', in: { k: 170 } },
    { name: 'One before a power of two', in: { k: 1048575 } },
    { name: 'A large power of two', in: { k: 1048576 } },
    { name: 'One after a power of two', in: { k: 65537 } },
    { name: 'Many zeros at the end', in: { k: 96 } },
  ],
  large: [1000, 1000000, 1000000000],
  random: (r, n) => ({ k: n === undefined ? r.int(0, 12) : r.int(Math.floor(n / 2), n) }),
  worst: (n) => ({ k: n }),

  approaches: [
    {
      id: 'lay-the-cells-out',
      name: 'Lay out all cells, wide ones replace narrow ones',
      time: 'O(k)', space: 'O(log k)',
      cost: 'All k cells are looked at. Each is put on the stack once and taken off at most once. The stack itself stays short.',
      idea: [
        'Go through the cells 1, 2, 3 … k and keep on a stack those that cover the numbers so far without a gap.',
        'Work out how many numbers the next cell covers. If it covers the same numbers as some of the last cells on the stack, take those off, since the wide cell replaces them. Then put it on top.',
      ],
      right: 'After each cell `i` the stack covers the first `i` numbers exactly once: what the new cell covers was taken off before, and the rest is untouched. After cell `k` that is just what was asked for. The top of the stack is the largest cell, so read it from there.',
      use: 'To understand how the cells fit together. For a large k it does much more than the question needs.',
      views: { cells: { type: 'intervals', label: 'which numbers each cell covers' }, stack: { type: 'stack', label: 'cells that cover all numbers so far' } },
      *steps({ k }) {
        const view = picture(k), stack = []
        const draw = (at, say, vars, tone, until) => ({ at, say, vars, cells: view(tone, until), stack: { cells: stack, tone: tone.now && stack.at(-1) === tone.now[0] ? { now: [stack.length - 1] } : {} } })
        yield draw('begin', k ? 'Begin with an empty stack. No number is covered yet.' : 'k is 0. There is no number to cover.', {}, {}, 0)
        for (let i = 1; i <= k; i++) {
          const width = lowest(i), off = []
          while (stack.length && stack.at(-1) > i - width) off.push(stack.pop())
          stack.push(i)
          yield draw(off.length ? ['width', 'replace', 'put'] : ['width', 'put'], `Cell ${i}, ${i.toString(2)} in base two, covers ${cover(i)}. ${off.length ? `It replaces ${off.length === 1 ? 'cell' : 'cells'} ${off.reverse().join(', ').replace(/, (?=[^,]*$)/, ' and ')}.` : 'Nobody covered that before.'}`, { i, width }, { good: stack.slice(0, -1), gone: range(1, i).filter((j) => !stack.includes(j)), now: [i] }, i)
        }
        yield draw('done', `${k ? `All ${k} numbers are covered by ${stack.length === 1 ? 'one cell' : `${stack.length} cells`}. Read the stack from the top.` : 'So no cell is needed.'}`, {}, { good: stack, gone: range(1, k + 1).filter((j) => !stack.includes(j)) }, k)
        return [...stack].reverse()
      },
      code: {
        python: `
def cells_for(k):
    stack = []                                          #@ begin
    for i in range(1, k + 1):
        width = 1                                       #@ width
        while i % (2 * width) == 0:                     #@ width
            width *= 2                                  #@ width
        while stack and stack[-1] > i - width:
            stack.pop()                                 #@ replace
        stack.append(i)                                 #@ put
    return stack[::-1]                                  #@ done
`,
        js: `
function cellsFor(k) {
  const stack = [];                                     //@ begin
  for (let i = 1; i <= k; i++) {
    let width = 1;                                      //@ width
    while (i % (2 * width) === 0) width *= 2;           //@ width
    while (stack.length > 0 && stack[stack.length - 1] > i - width) {
      stack.pop();                                      //@ replace
    }
    stack.push(i);                                      //@ put
  }
  return stack.reverse();                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static Deque<Integer> cellsFor(int k) {
    Deque<Integer> stack = new ArrayDeque<>();              //@ begin
    for (int i = 1; i <= k; i++) {
      int width = 1;                                        //@ width
      while (i % (2 * width) == 0) width *= 2;              //@ width
      while (!stack.isEmpty() && stack.peek() > i - width) {
        stack.pop();                                        //@ replace
      }
      stack.push(i);                                        //@ put
    }
    return stack;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> cellsFor(int k) {
  vector<int> stack;                                        //@ begin
  for (int i = 1; i <= k; i++) {
    int width = 1;                                          //@ width
    while (i % (2 * width) == 0) width *= 2;                //@ width
    while (!stack.empty() && stack.back() > i - width) {
      stack.pop_back();                                     //@ replace
    }
    stack.push_back(i);                                     //@ put
  }
  return vector<int>(stack.rbegin(), stack.rend());         //@ done
}
`,
      },
    },
    {
      id: 'sum-of-powers',
      name: 'Build k from powers of two',
      time: 'O(log k)', space: 'O(log k)',
      cost: 'Up to one billion there are 30 powers of two, and each is tried once.',
      idea: [
        'Every number is a sum of different powers of two: 11 = 8 + 2 + 1. Try the powers from the largest to the smallest and add each one that still fits.',
        'Each sum on the way is the number of a cell: 8, then 10, then 11. Turn the list around at the end, because the largest cell is to come first.',
      ],
      right: 'When a power is added, all later ones are smaller. So it is the lowest 1 of the sum at this moment, and the cell with this number covers exactly the numbers that were just added. The cells therefore follow each other without a gap from 1 to k.',
      use: 'When you think from the beginning of the list. It explains why the number of cells is the number of ones in base two.',
      views: { cells: { type: 'intervals', label: 'which numbers each cell covers' }, bits: { type: 'row', label: 'k in base two', index: false } },
      *steps({ k }) {
        const view = picture(k), digits = [...k.toString(2)], cells = []
        let done = 0, power = 1
        while (power * 2 <= k) power *= 2
        const place = (p) => digits.length - 1 - Math.log2(p)
        const draw = (at, say, tone, bits, vars = {}) => ({ at, say, vars: { done, ...vars }, cells: view(tone), bits: { cells: digits, tone: bits } })
        yield draw('largest', k ? `${power} is the largest power of two that is not above ${k}.` : 'k is 0. Even the smallest power of two is too large.', {}, {}, { power })
        for (; power >= 1; power /= 2) {
          if (done + power <= k) {
            done += power
            cells.push(done)
            yield draw('take', `${done - power} + ${power} = ${done} is not above ${k}. Cell ${done} covers ${cover(done)}.`, { good: cells.slice(0, -1), now: [done] }, { now: [place(power)] }, { power })
          } else yield draw('skip', `${done} + ${power} would be ${done + power}, more than ${k}. Leave out the ${power}.`, { good: cells }, k ? { gone: [place(power)] } : {}, { power })
        }
        yield draw('turn', cells.length ? `The sum is ${k}. Turned around, the cells are ${[...cells].reverse().join(', ')}.` : 'Nothing was added. The list of cells is empty.', { good: cells }, {})
        return cells.reverse()
      },
      code: {
        python: `
def cells_for(k):
    cells, done, power = [], 0, 1
    while power * 2 <= k:                               #@ largest
        power *= 2                                      #@ largest
    while power >= 1:
        if done + power <= k:                           #@ skip
            done += power                               #@ take
            cells.append(done)                          #@ take
        power //= 2                                     #@ skip
    return cells[::-1]                                  #@ turn
`,
        js: `
function cellsFor(k) {
  const cells = [];
  let done = 0, power = 1;
  while (power * 2 <= k) power *= 2;                    //@ largest
  for (; power >= 1; power /= 2) {                      //@ skip
    if (done + power <= k) {                            //@ skip
      done += power;                                    //@ take
      cells.push(done);                                 //@ take
    }
  }
  return cells.reverse();                               //@ turn
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> cellsFor(int k) {
    List<Integer> cells = new ArrayList<>();
    int done = 0, power = 1;
    while (power * 2 <= k) power *= 2;                      //@ largest
    for (; power >= 1; power /= 2) {                        //@ skip
      if (done + power <= k) {                              //@ skip
        done += power;                                      //@ take
        cells.add(done);                                    //@ take
      }
    }
    Collections.reverse(cells);                             //@ turn
    return cells;                                           //@ turn
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cellsFor(int k) {
  vector<int> cells;
  int done = 0, power = 1;
  while (power * 2 <= k) power *= 2;                        //@ largest
  for (; power >= 1; power /= 2) {                          //@ skip
    if (done + power <= k) {                                //@ skip
      done += power;                                        //@ take
      cells.push_back(done);                                //@ take
    }
  }
  reverse(cells.begin(), cells.end());                      //@ turn
  return cells;                                             //@ turn
}
`,
      },
    },
    {
      id: 'take-the-lowest-one-away',
      name: 'Take the lowest 1 away, again and again',
      time: 'O(log k)', space: 'O(1)',
      cost: 'Each round removes a 1, and a number up to a billion has at most 29 of them. Besides the answer nothing is stored.',
      idea: [
        'Only cell `k` ends at the k-th number, so take it. It covers as many numbers as its lowest 1 is worth. What is left are the numbers before that, and for them the same question is asked again.',
        '`k & -k` is the value of the lowest 1. Subtract it and you have the next cell. At 0 everything is covered.',
      ],
      right: 'The k-th number has to be covered, and of the cells up to `k` only cell `k` reaches that far. So it belongs to the answer. After that the first `k` minus lowest 1 numbers remain, a smaller question of the same kind. It becomes smaller each time, so it ends at 0.',
      use: 'This is the loop inside of every Fenwick tree. Where a cell is listed here, the real tree adds its sum.',
      views: { cells: { type: 'intervals', label: 'which numbers each cell covers' }, bits: { type: 'row', label: 'the current k in base two', index: false } },
      *steps({ k: given }) {
        let k = given
        const view = picture(given), long = given.toString(2).length, cells = []
        const digits = () => [...k.toString(2).padStart(long, '0')], place = () => long - 1 - Math.log2(lowest(k))
        const draw = (at, say, tone, vars = {}) => ({ at, say, vars: { k, ...vars }, cells: view(tone), bits: { cells: digits(), tone: k ? { now: [place()] } : {} } })
        while (k > 0) {
          cells.push(k)
          const width = lowest(k)
          yield draw('take', `Cell ${k} is the only one that ends at number ${k}. Take it. Its lowest 1 is worth ${width}, so it covers ${cover(k)}.`, { good: cells.slice(0, -1), now: [k] }, { 'lowest 1': width })
          k -= width
          yield draw('less', k ? `${k + width} − ${width} = ${k}. The first ${k} numbers are still missing.` : `${width} − ${width} = 0. Nothing is missing any more.`, { good: cells })
        }
        yield draw('done', cells.length ? `${cells.length === 1 ? 'One cell is' : `${cells.length} cells are`} enough: ${cells.join(', ')}. ${given.toString(2)} has as many ones.` : 'k is 0 from the start. No cell is needed.', { good: cells })
        return cells
      },
      code: {
        python: `
def cells_for(k):
    cells = []
    while k > 0:
        cells.append(k)                                 #@ take
        k -= k & -k                                     #@ less
    return cells                                        #@ done
`,
        js: `
function cellsFor(k) {
  const cells = [];
  while (k > 0) {
    cells.push(k);                                      //@ take
    k -= k & -k;                                        //@ less
  }
  return cells;                                         //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> cellsFor(int k) {
    List<Integer> cells = new ArrayList<>();
    while (k > 0) {
      cells.add(k);                                         //@ take
      k -= k & -k;                                          //@ less
    }
    return cells;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> cellsFor(int k) {
  vector<int> cells;
  while (k > 0) {
    cells.push_back(k);                                     //@ take
    k -= k & -k;                                            //@ less
  }
  return cells;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes every cell up to k',
      js: `
function cellsFor(k) {
  const cells = [];
  while (k > 0 && cells.length < 5000) cells.push(k--);
  return cells;
}
`,
    },
    {
      name: 'Takes away the highest one instead of the lowest',
      js: `
function cellsFor(k) {
  const cells = [];
  while (k > 0) { cells.push(k); k -= 2 ** Math.floor(Math.log2(k)); }
  return cells;
}
`,
    },
    {
      name: 'Names how much each cell covers, not the cell',
      js: `
function cellsFor(k) {
  const cells = [];
  while (k > 0) { cells.push(k & -k); k -= k & -k; }
  return cells;
}
`,
    },
    {
      name: 'Halves the number of the cell in each step',
      js: `
function cellsFor(k) {
  const cells = [];
  while (k > 0) { cells.push(k); k = k >> 1; }
  return cells;
}
`,
    },
  ],
  mistakes: [
    { title: 'Thinking that each cell holds one number', text: 'Then all cells up to k would be added, and most numbers would count several times. Only the cells with an odd number hold a single one.', wrong: 'Takes every cell up to k', shows: { k: 4 } },
    { title: 'Removing the wrong one', text: 'The highest one is the largest part of k, but cell k covers only what its lowest 1 is worth. If you take away more, numbers in between are left out.', wrong: 'Takes away the highest one instead of the lowest', shows: { k: 3 } },
    { title: 'Mixing up cell number and width', text: 'The lowest 1 says how many numbers a cell covers. The cell itself is what remains of k at that moment.', wrong: 'Names how much each cell covers, not the cell', shows: { k: 5 } },
    { title: 'Halving as in a heap', text: 'In a heap or a segment tree the parent has half the number. A Fenwick tree has another shape: the next cell is found by subtracting.', wrong: 'Halves the number of the cell in each step', shows: { k: 6 } },
    { title: 'Counting from 0', text: '0 has no 1 in base two, so a cell 0 would cover nothing. That is why the cells begin with 1, and the place 0 of a list belongs to cell 1.' },
  ],
  questions: [
    { q: 'Why does k & -k give the lowest 1?', a: 'Computers store −k by turning all digits of k around and adding 1. The zeros at the end become ones and by adding 1 zeros again, and the lowest 1 stays a 1. All digits before it are the opposite, so “and” keeps nothing of them.' },
    { q: 'How many cells are needed at most?', a: 'As many as k has ones in base two. Up to a billion that is 29, for example for 536,870,911, which consists of 29 ones.' },
    { q: 'Which cells change when a number of the list changes?', a: 'All that cover it. You find them by adding the lowest 1 instead of taking it away: from 5 to 6, then to 8, then to 16, until the list ends.' },
    { q: 'How do I get a sum from the 4th to the 9th number?', a: 'Work out the sum of the first 9 and take away the sum of the first 3. Both are beginnings, so each is a short walk like this one.' },
  ],
}
