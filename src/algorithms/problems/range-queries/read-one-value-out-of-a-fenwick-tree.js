const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const two = (i) => i.toString(2)
const signed = (x) => (x < 0 ? `−${-x}` : `${x}`)
const less = (a, b) => `${signed(a)} ${b < 0 ? '+' : '−'} ${Math.abs(b)}`
const cover = (i) => (lowest(i) === 1 ? `day ${i}` : `days ${i - lowest(i) + 1} to ${i}`)
// The tree of a list of changes: place 0 stays free, cell i holds the changes of as many days as its lowest 1 is worth
const treeOf = (changes) => {
  const cells = [0, ...changes]
  for (let i = 1; i < cells.length; i++) if (i + lowest(i) < cells.length) cells[i + lowest(i)] += cells[i]
  return cells
}
// And back again
const listOf = (cells) => {
  const list = [...cells]
  for (let i = list.length - 1; i > 0; i--) if (i + lowest(i) < list.length) list[i + lowest(i)] -= list[i]
  return list.slice(1)
}
const views = (cells, day) => {
  const n = cells.length - 1, top = Math.floor(Math.log2(n)), all = range(1, n + 1)
  return (tone = {}) => ({
    list: { cells, tone },
    cover: { bars: all.map((i) => [i - lowest(i), i, `${i}`]), row: all.map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter((i) => i).map((i) => i - 1)])), at: { day: day - 0.5 } },
  })
}
const VIEWS = { list: { type: 'row', label: 'what each cell holds, place 0 is free' }, cover: { type: 'intervals', label: 'which days each cell covers' } }

export default {
  rank: 28005,
  title: 'Read one number out of a Fenwick tree',
  known: ['Fenwick tree', 'binary indexed tree'],
  also: ['BIT point query', 'fenwick single element', 'fenwick tree get value'],
  level: 'easy',
  sections: ['bits'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['fenwick tree', 'bit tricks'],
  topics: ['fenwick-trees'],
  about: 'Only the sums of a Fenwick tree are left, the list itself is gone. Work out the number of one day from a few cells.',

  task: [
    'A mill keeps a store of grain. For every day it was noted how many more sacks came in than went out, a number below zero if more went out. The notes got lost. Only the Fenwick tree that was made from them is still there.',
    'Days and cells count from 1, and `cells[i]` is cell `i`. Place 0 is not used, a 0 stands there. Cell `i` holds the sum of some days in a row, the last of which is day `i`. How many days that are is the value of the lowest 1 of `i` in base two. So cell 6, which is 110, covers days 5 and 6, and cell 8 covers days 1 to 8.',
    'Return the number that was noted on day `day`.',
  ],
  call: {
    name: 'noteOfDay',
    takes: {
      cells: { type: 'int[]', label: 'Cells of the tree', min: -655360000, max: 655360000, least: 2, upTo: 100001, most: 13 },
      day: { type: 'int', label: 'Day', min: 1, max: 100000 },
    },
    gives: 'int',
    valid({ cells, day }) {
      if (cells[0] !== 0) return 'Place 0 is not used. Write a 0 there.'
      if (day >= cells.length) return `There are only ${cells.length - 1} days.`
      if (listOf(cells).some((x) => x < -10000 || x > 10000)) return 'One of the days would have less than −10,000 or more than 10,000 sacks.'
      return undefined
    },
  },
  examples: [
    { in: { cells: treeOf([6, -2, 5, 3, -4, 7, 1, 2]), day: 8 }, out: 2, why: 'Cell 8 holds 18, the sum of all eight days. Days 1 to 7 are in the cells 4, 6 and 7: 12 + 3 + 1 = 16. So 2 are left for day 8.' },
    { in: { cells: treeOf([3, 9, -5, 4, 8, -1]), day: 6 }, out: -1, why: 'Cell 6 holds 7 for days 5 and 6, cell 5 holds 8 for day 5 alone.' },
    { in: { cells: treeOf([10, 0, 7, 1, 20]), day: 5 }, out: 20, why: '5 is 101, its lowest 1 is worth 1. So cell 5 covers just this one day.' },
  ],
  limits: [
    { is: '1 to 100,000 days', so: 'Restoring the whole list takes up to 100,000 steps. For a single day 17 cells are always enough.', met: ({ cells }) => cells.length === 100001 },
    { is: 'Each day between -10,000 and 10,000', so: 'A cell covers 65,536 days at most, and so it holds 655,360,000 at most. That fits into 32 bits.', met: ({ cells }) => cells.includes(655360000) || cells.includes(-655360000) },
  ],
  hints: [
    'Which days does cell 8 cover? All but one of them have to go.',
    'The sum of the first 8 days, and the sum of the first 7 days: how do they differ?',
    'Walk down from the cell day − 1 as for a sum. At some point you are at the day at which cell `day` begins. Do you have to go on from there?',
  ],
  asks: {
    views: VIEWS,
    *steps({ cells, day }) {
      const view = views(cells, day)
      yield { say: 'The list has nine places. Place 0 is free, and the cells 1 to 8 hold sums.', ...view({ gone: [0] }) }
      yield { say: 'Below you see which days each cell covers. Cell 6 covers days 5 and 6, so they have 3 sacks together.', ...view({ pair: [6] }) }
      yield { say: 'Cells with an odd number cover one day only. Day 7 can be read off: 1 sack.', ...view({ good: [7] }) }
      yield { say: 'Wanted is day 8. It is only in cell 8, and there it is mixed with the seven days before it.', ...view({ now: [8] }) }
      yield { say: 'The answer is 2. With 2 sacks on day 8 all sums are right.', ...view({ good: [8] }) }
    },
  },
  hidden: [
    { name: 'A single day', in: { cells: treeOf([-7]), day: 1 }, breaks: 'Reading a cell before the first one, or behind the last one.', catches: ['Counts the days from 0'] },
    { name: 'Day 4, one of eight', in: { cells: treeOf([1, 2, 3, 4, 5, 6, 7, 8]), day: 4 }, breaks: 'Taking away only the cell before. Cell 4 covers four days, so cell 2 has to go as well.', catches: ['Takes away only the cell before', 'Stops one cell too early'] },
    { name: 'An odd day in the middle', in: { cells: treeOf([4, 4, 4, 4, 4, 4, 4]), day: 5 }, breaks: 'Taking away something although cell 5 covers only day 5.', catches: ['Takes away only the cell before', 'Adds up all days so far'] },
    { name: 'Nothing but zeros before it', in: { cells: treeOf([0, 0, 0, 0, 0, 9]), day: 6 }, breaks: 'Mixing up cell 6 with the seventh place. Days and cells both count from 1.', catches: ['Counts the days from 0'] },
    { name: 'A day with more out than in', in: { cells: treeOf([5, 5, 5, -10000, 5]), day: 4 }, breaks: 'Code that takes a sum below zero for a mistake.', catches: ['Takes the cell itself', 'Stops one cell too early'] },
    { name: 'The last of twelve days', in: { cells: treeOf([10000, 2, -3, 8, 1, 1, 0, 6, -2, 4, 7, 3]), day: 12 }, breaks: 'Taking away every cell in between. Cell 10 already contains day 9, so that would go twice.', catches: ['Takes away every cell in between', 'Takes the cell itself'] },
    { name: 'A thousand days, by chance', size: 1000, make: (r, n) => ({ cells: treeOf(r.ints(n, -10000, 10000)), day: 4 * r.int(1, Math.floor(n / 4)) }), breaks: 'Anything that is only right for the first few days.', catches: ['Takes the cell itself', 'Takes away every cell in between'] },
    { name: 'Largest size, the widest cell', size: 100000, make: (r, n) => ({ cells: treeOf(Array(n).fill(10000)), day: 2 ** Math.floor(Math.log2(n)) }), want: () => 10000, breaks: 'Stopping too early on the way down. Sixteen cells have to be taken away here.', catches: ['Stops one cell too early', 'Takes the cell itself'] },
    { name: 'Largest size, more out every day', size: 100000, make: (r, n) => ({ cells: treeOf(Array(n).fill(-10000)), day: n }), want: () => -10000, breaks: 'Adding up all days so far. That gives minus one billion for the last day.', catches: ['Adds up all days so far'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ cells: treeOf(r.ints(n, -10000, 10000)), day: n - (n % 8) }), breaks: 'Restoring the whole list still works here. Nothing but the one day is needed.', catches: ['Takes away every cell in between'] },
  ],
  random: (r, n = r.int(1, 12)) => ({ cells: treeOf(r.ints(n, -9, 9)), day: r.int(1, n) }),
  worst: (n) => ({ cells: treeOf(Array(n).fill(1)), day: 2 ** Math.floor(Math.log2(n)) }),

  approaches: [
    {
      id: 'two-sums',
      name: 'Two sums and their difference',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each sum needs at most 16 cells for 100,000 days, so 32 cells are read at the most.',
      idea: [
        'A Fenwick tree gives the sum of the first k days: begin at cell k, add it, take its lowest 1 away, and go on until 0 is reached.',
        'Do that for `day` and for `day` − 1. The two sums differ only by this one day.',
      ],
      right: 'The cells on the way down lie side by side without a gap and cover days 1 to k. So the first sum has days 1 to `day`, the second one days 1 to `day` − 1. What is left is the number of `day`.',
      use: 'If the function for a sum is there already. Then it is a single line.',
      views: VIEWS,
      *steps({ cells, day }) {
        const view = views(cells, day), sums = []
        for (const k of [day, day - 1]) {
          const used = []
          let total = 0
          if (k === 0) yield { at: 'begin', say: 'There is no day before the first one, so the second sum is 0.', vars: { k, total }, ...view() }
          for (let i = k; i > 0; i -= lowest(i)) {
            total += cells[i]
            yield { at: ['begin', 'add', 'down'], say: `Sum of the first ${k === 1 ? 'day' : `${k} days`}: cell ${i} covers ${cover(i)} and holds ${signed(cells[i])}. That makes ${signed(total)}.${i === lowest(i) ? '' : ` Go on with cell ${i - lowest(i)}.`}`, vars: { k, i, total }, ...view({ now: [i], good: [...used] }) }
            used.push(i)
          }
          sums.push(total)
        }
        yield { at: 'minus', say: `The sums differ only by day ${day}: ${less(...sums)} = ${signed(sums[0] - sums[1])}.`, vars: {}, ...view({ good: [day] }) }
        return sums[0] - sums[1]
      },
      code: {
        python: `
def note_of_day(cells, day):
    def first(k):
        total = 0                            #@ begin
        while k > 0:
            total += cells[k]                #@ add
            k -= k & -k                      #@ down
        return total

    return first(day) - first(day - 1)       #@ minus
`,
        js: `
function noteOfDay(cells, day) {
  const first = (k) => {
    let total = 0;                           //@ begin
    while (k > 0) {
      total += cells[k];                     //@ add
      k -= k & -k;                           //@ down
    }
    return total;
  };
  return first(day) - first(day - 1);        //@ minus
}
`,
        java: `
class Solution {
  static int noteOfDay(int[] cells, int day) {
    return first(cells, day) - first(cells, day - 1);  //@ minus
  }

  static int first(int[] cells, int k) {
    int total = 0;                           //@ begin
    while (k > 0) {
      total += cells[k];                     //@ add
      k -= k & -k;                           //@ down
    }
    return total;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int firstDays(const vector<int>& cells, int k) {
  int total = 0;                             //@ begin
  while (k > 0) {
    total += cells[k];                       //@ add
    k -= k & -k;                             //@ down
  }
  return total;
}

int noteOfDay(vector<int>& cells, int day) {
  return firstDays(cells, day) - firstDays(cells, day - 1);  //@ minus
}
`,
      },
    },
    {
      id: 'the-cell-without-its-children',
      name: 'The cell of the day, less the cells inside it',
      time: 'O(log n)', space: 'O(1)',
      cost: 'For a day that ends in k zeros in base two, 1 + k cells are read: one for every second day, two on average, 17 for day 65,536.',
      idea: [
        'Cell `day` holds the number we look for, and also the days before it back to `start` = `day` minus its lowest 1. Only these have to go.',
        'Walk down from cell `day` − 1 as for a sum, and take each cell away from the value. Stop when `start` is reached. What comes further down is not in cell `day` at all.',
      ],
      right: '`day` − 1 has ones in all places in which `day` has zeros at the end, and above them both are the same. So the walk from `day` − 1 comes past `start` exactly, and up to there its cells cover the days `start` + 1 to `day` − 1. In the two sums everything below `start` appears twice and cancels out. Here it is not even read.',
      use: 'When single numbers are read often. Every second day is there with one look.',
      views: VIEWS,
      *steps({ cells, day }) {
        const view = views(cells, day), start = day - lowest(day), used = []
        let value = cells[day]
        yield { at: 'begin', say: `${day} is ${two(day)}. Cell ${day} covers ${cover(day)} and holds ${signed(value)}. ${start === day - 1 ? 'No other day is in it.' : `Everything from day ${start + 1} to day ${day - 1} has to go.`}`, vars: { start, value }, ...view({ now: [day] }) }
        for (let i = day - 1; i > start; i -= lowest(i)) {
          const before = value
          value -= cells[i]
          used.push(i)
          yield { at: ['take', 'down'], say: `Cell ${i} covers ${cover(i)} and holds ${signed(cells[i])}: ${less(before, cells[i])} = ${signed(value)}.`, vars: { i, start, value }, ...view({ pair: [day], bad: [i], gone: used.slice(0, -1) }) }
        }
        yield { at: 'done', say: `${!used.length ? '' : start ? `Cell ${start} lies before all that, it is not touched. ` : 'The beginning is reached. '}Only day ${day} is left: ${signed(value)}.`, vars: { value }, ...view({ good: [day], gone: used }) }
        return value
      },
      code: {
        python: `
def note_of_day(cells, day):
    value = cells[day]                       #@ begin
    start = day - (day & -day)               #@ begin
    i = day - 1
    while i > start:
        value -= cells[i]                    #@ take
        i -= i & -i                          #@ down
    return value                             #@ done
`,
        js: `
function noteOfDay(cells, day) {
  let value = cells[day];                    //@ begin
  const start = day - (day & -day);          //@ begin
  let i = day - 1;
  while (i > start) {
    value -= cells[i];                       //@ take
    i -= i & -i;                             //@ down
  }
  return value;                              //@ done
}
`,
        java: `
class Solution {
  static int noteOfDay(int[] cells, int day) {
    int value = cells[day];                  //@ begin
    int start = day - (day & -day);          //@ begin
    int i = day - 1;
    while (i > start) {
      value -= cells[i];                     //@ take
      i -= i & -i;                           //@ down
    }
    return value;                            //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int noteOfDay(vector<int>& cells, int day) {
  int value = cells[day];                    //@ begin
  int start = day - (day & -day);            //@ begin
  int i = day - 1;
  while (i > start) {
    value -= cells[i];                       //@ take
    i -= i & -i;                             //@ down
  }
  return value;                              //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the cell itself',
      js: `
function noteOfDay(cells, day) {
  return cells[day];
}
`,
    },
    {
      name: 'Takes away only the cell before',
      js: `
function noteOfDay(cells, day) {
  return cells[day] - cells[day - 1];
}
`,
    },
    {
      name: 'Adds up all days so far',
      js: `
function noteOfDay(cells, day) {
  let total = 0;
  for (let i = day; i > 0; i -= i & -i) total += cells[i];
  return total;
}
`,
    },
    {
      name: 'Counts the days from 0',
      js: `
function noteOfDay(cells, day) {
  const place = day + 1;
  let value = cells[place] ?? 0;
  for (let i = place - 1; i > place - (place & -place); i -= i & -i) value -= cells[i];
  return value;
}
`,
    },
    {
      name: 'Stops one cell too early',
      js: `
function noteOfDay(cells, day) {
  const start = day - (day & -day);
  let value = cells[day];
  for (let i = day - 1; i - (i & -i) > start; i -= i & -i) value -= cells[i];
  return value;
}
`,
    },
    {
      name: 'Takes away every cell in between',
      js: `
function noteOfDay(cells, day) {
  const start = day - (day & -day);
  let value = cells[day];
  for (let i = day - 1; i > start; i--) value -= cells[i];
  return value;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading a cell as if it were the list', text: 'Only the cells with an odd number hold a single day. All others are sums, and the wider a cell, the more other days are in it.', wrong: 'Takes the cell itself', shows: { cells: [0, 5, 7], day: 2 } },
    { title: 'Taking the tree for running totals', text: 'With running totals two neighbours would be enough. In this tree the cell before covers only a part of what has to go: cell 3 covers day 3, and days 1 and 2 stay in.', wrong: 'Takes away only the cell before', shows: { cells: [0, 1, 2, 1, 4], day: 4 } },
    { title: 'Taking away one day twice', text: 'Cells 1 and 2 both contain day 1. If you take away all cells between `start` and `day`, some days go more than once. The next cell is i minus its lowest 1, not i − 1.', wrong: 'Takes away every cell in between', shows: { cells: [0, 2, 4, 2, 8], day: 4 } },
    { title: 'Going one cell too few', text: 'The last cell before `start` is the widest one. The condition is “i is larger than `start`”. It is about the cell itself and not about the next one.', wrong: 'Stops one cell too early', shows: { cells: [0, 6, 9], day: 2 } },
  ],
  questions: [
    { q: 'Why not keep the list beside the tree?', a: 'You can, and many programs do. It costs another n numbers, and every change has to be written in two places. The tree alone already knows each number.' },
    { q: 'And if all numbers of the list are needed?', a: 'Then build the tree backwards: go from the last cell to the first, and take each cell away from the next wider one, i plus its lowest 1. That is one subtraction per cell, and nothing is read twice.' },
    { q: 'What is this good for when a number is set and not added to?', a: 'A Fenwick tree can only add. To set a day from −1 to 10, read its old number first. Then add the difference, 11, to all cells that cover the day.' },
  ],
  related: ['build-a-fenwick-tree', 'sum-of-a-range-many-questions', 'cells-of-a-fenwick-tree-for-a-sum', 'cells-of-a-fenwick-tree-a-place-changes'],
}
