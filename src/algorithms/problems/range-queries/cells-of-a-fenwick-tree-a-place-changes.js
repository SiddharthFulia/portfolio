const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const two = (i) => i.toString(2)
const cover = (i) => (lowest(i) === 1 ? `day ${i}` : `days ${i - lowest(i) + 1} to ${i}`)
const widest = (n) => 2 ** Math.floor(Math.log2(n))
// Cells 1 to n as bars: cell i ends at day i and is as long as its lowest 1 is worth. `day` is marked on the scale.
const picture = (n, day) => {
  const top = Math.floor(Math.log2(n)), all = range(1, n + 1)
  return (tone = {}) => ({ bars: all.map((i) => [i - lowest(i), i, `${i}`]), row: all.map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(tone).map(([t, cells]) => [t, cells.map((i) => i - 1)])), at: { day: day - 0.5 } })
}
const CELLS = { type: 'intervals', label: 'cells 1 to n, and the days they cover' }

export default {
  rank: 28004,
  title: 'Which cells of a Fenwick tree one place changes',
  known: ['Fenwick tree', 'binary indexed tree', 'lowest set bit'],
  also: ['BIT update path', 'fenwick point update cells'],
  level: 'easy',
  sections: ['bits'],
  parts: { 'range-queries': 'first-steps' },
  tags: ['fenwick tree', 'bit tricks', 'maths'],
  topics: ['fenwick-trees'],
  about: 'One number of a list was wrong. Name the cells of the Fenwick tree that contain it and have to be corrected.',

  task: [
    'A small ferry counts its passengers, one number for each of `n` days. So that the sum of many days is quickly at hand, the numbers were also added up in the `n` cells of a Fenwick tree. Days and cells both count from 1.',
    'Cell `i` holds the sum of some days in a row, and the last of them is day `i`. How many days that are is the value of the lowest 1 of `i` in base two. 12 is 1100, its lowest 1 is worth 4, so cell 12 covers days 9 to 12. 7 is 111, so cell 7 covers only day 7.',
    'The number of day `day` was wrong. Return all cells that cover this day, the smallest first.',
  ],
  call: {
    name: 'cellsToCorrect',
    takes: {
      n: { type: 'int', label: 'Days, and cells', min: 1, max: 1000000000, most: 12 },
      day: { type: 'int', label: 'Day with the wrong number', min: 1, max: 1000000000 },
    },
    gives: 'int[]',
    valid: ({ n, day }) => (day <= n ? undefined : `There are only ${n} days.`),
  },
  examples: [
    { in: { n: 12, day: 5 }, out: [5, 6, 8], why: 'Cell 5 covers only day 5, cell 6 covers days 5 and 6, and cell 8 covers days 1 to 8. Cell 7 and cells 9 to 12 begin later.' },
    { in: { n: 10, day: 9 }, out: [9, 10], why: '9 is 1001 and covers itself, 10 is 1010 and covers days 9 and 10. The next one would be cell 12, but there are only ten.' },
    { in: { n: 4, day: 1 }, out: [1, 2, 4], why: 'Cell 3 covers only day 3, so it stays as it is.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000 days', so: 'A walk through all cells takes up to a billion steps. But no day is in more than 30 cells.' },
    { is: 'Days and cells from 1 to n', so: 'A cell 0 does not exist, and the first day is day 1, not day 0.', met: ({ n, day }) => day === n },
  ],
  hints: [
    'A cell ends at the day with its own number. So which cells cannot contain day 5 at all?',
    'Draw the cells 1 to 8 as bars. Which one is the next wider bar above cell 5, which one above cell 6?',
    'Cell i reaches back as far as its lowest 1 is worth. The next cell that reaches back over all of cell i has to end as many days later.',
  ],
  asks: {
    views: { cells: CELLS },
    *steps({ n, day }) {
      const view = picture(n, day), draw = (say, tone) => ({ say, cells: view(tone) })
      yield draw('Twelve cells. Each bar shows which days a cell covers. It ends at the day that has the number of the cell.')
      yield draw('12 is 1100 in base two. Its lowest 1 is worth 4, so cell 12 covers four days: 9, 10, 11 and 12.', { pair: [12] })
      yield draw('The number of day 5 was wrong. The mark shows where it lies.')
      yield draw('Cell 7 comes later, but it covers only day 7. It does not change.', { bad: [7] })
      yield draw('Cells 5, 6 and 8 lie over the mark. They contain the wrong number, so the answer is 5, 6, 8.', { good: [5, 6, 8] })
    },
  },
  hidden: [
    { name: 'A single day', in: { n: 1, day: 1 }, breaks: 'Code that looks for a next cell before it has written down the first one.', catches: ['Stops before the last cell'] },
    { name: 'The last day', in: { n: 11, day: 11 }, breaks: 'Going on after the last cell. Cell 12 would contain day 11, but this tree ends at 11.', catches: ['Goes on to the next power of two'] },
    { name: 'The last cell contains the day', in: { n: 8, day: 5 }, breaks: 'A loop that runs while the cell is smaller than n. Cell 8 is still one of them.', catches: ['Stops before the last cell'] },
    { name: 'Three, and no power of two', in: { n: 12, day: 3 }, breaks: 'Doubling the number, as in a heap. Cell 6 covers days 5 and 6, and not day 3.', catches: ['Doubles the number each time'] },
    { name: 'A wide cell as the first one', in: { n: 7, day: 4 }, breaks: 'Going down as for a sum, or adding 1. Nothing behind cell 4 reaches back to it.', catches: ['Takes every cell from the day on'] },
    { name: 'Ten cells, day 2', in: { n: 10, day: 2 }, breaks: 'Taking the lowest 1 away. That leads to the cells of a sum, and they lie before the day.', catches: ['Takes the lowest 1 away'] },
    { name: 'A thousand days, by chance', size: 1000, make: 'random', breaks: 'Anything that is only right for a dozen cells.', catches: ['Doubles the number each time', 'Takes the lowest 1 away'] },
    { name: 'A million days, by chance', size: 1000000, make: 'random', breaks: 'Forgetting cells far away. The widest one covers 524,288 days.', catches: ['Doubles the number each time', 'Takes the lowest 1 away'] },
    { name: 'Largest size, the first day', size: 1000000000, make: (r, n) => ({ n, day: 1 }), want: ({ n }) => range(0, Math.floor(Math.log2(n)) + 1).map((k) => 2 ** k), breaks: 'Asking each of a billion cells. The answer has 30 of them, all powers of two.', catches: ['ask-each-cell: python, js, cpp'], near: ['ask-each-cell: java'] },
    { name: 'Largest size, the widest cell', size: 1000000000, make: (r, n) => ({ n, day: widest(n) }), want: ({ day }) => [day], breaks: 'Walking on for hundreds of millions of cells, and none of them contains the day. Also the next number, 1,073,741,824, is more than n.', catches: ['ask-each-cell: python'], near: ['ask-each-cell: js, java, cpp'] },
  ],
  random: (r, n) => { const days = n ?? r.int(1, 12); return { n: days, day: r.int(1, n ? Math.min(1000, n) : days) } },
  worst: (n) => ({ n, day: 1 }),

  approaches: [
    {
      id: 'ask-each-cell',
      name: 'Ask each cell from the day on',
      time: 'O(n)', space: 'O(1)',
      cost: 'Up to n cells are asked. Working out how far one reaches back takes two steps on average, because every second number is odd.',
      idea: [
        'No cell before `day` can contain it, because a cell ends at its own number. So begin at cell `day` and ask all others up to n.',
        'For each one find out how many days it covers: double a width that starts at 1, as long as the cell number can be divided by the double. If the cell reaches back to `day`, write it down.',
      ],
      right: 'Cell i covers the days i − width + 1 to i. It contains the day exactly if `i - width < day`, and i is not smaller than `day`. Every cell for which that can be true is asked.',
      use: 'To check the quick way for small n. It follows the description word by word.',
      views: { cells: CELLS },
      *steps({ n, day }) {
        const view = picture(n, day), found = []
        for (let i = day; i <= n; i++) {
          const width = lowest(i), inside = i - width < day
          yield { at: inside ? ['width', 'reach', 'note'] : ['width', 'reach'], say: `Cell ${i}, ${two(i)} in base two, covers ${cover(i)}. ${inside ? `Day ${day} is in there.` : `Day ${day} is not in there.`}`, vars: { i, width }, cells: view({ [inside ? 'now' : 'bad']: [i], good: [...found] }) }
          if (inside) found.push(i)
        }
        yield { at: 'done', say: `All cells up to ${n} were asked. ${found.length === 1 ? `Only cell ${found[0]} contains` : `Cells ${found.join(', ')} contain`} day ${day}.`, vars: {}, cells: view({ good: found }) }
        return found
      },
      code: {
        python: `
def cells_to_correct(n, day):
    found = []
    for i in range(day, n + 1):
        width = 1                            #@ width
        while i % (2 * width) == 0:          #@ width
            width *= 2                       #@ width
        if i - width < day:                  #@ reach
            found.append(i)                  #@ note
    return found                             #@ done
`,
        js: `
function cellsToCorrect(n, day) {
  const found = [];
  for (let i = day; i <= n; i++) {
    let width = 1;                           //@ width
    while (i % (2 * width) === 0) {          //@ width
      width *= 2;                            //@ width
    }
    if (i - width < day) {                   //@ reach
      found.push(i);                         //@ note
    }
  }
  return found;                              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] cellsToCorrect(int n, int day) {
    List<Integer> found = new ArrayList<>();
    for (int i = day; i <= n; i++) {
      int width = 1;                         //@ width
      while (i % (2 * width) == 0) {         //@ width
        width *= 2;                          //@ width
      }
      if (i - width < day) {                 //@ reach
        found.add(i);                        //@ note
      }
    }
    return found.stream().mapToInt(Integer::intValue).toArray();  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> cellsToCorrect(int n, int day) {
  vector<int> found;
  for (int i = day; i <= n; i++) {
    int width = 1;                           //@ width
    while (i % (2 * width) == 0) {           //@ width
      width *= 2;                            //@ width
    }
    if (i - width < day) {                   //@ reach
      found.push_back(i);                    //@ note
    }
  }
  return found;                              //@ done
}
`,
      },
    },
    {
      id: 'add-the-lowest-one',
      name: 'Add the lowest 1 each time',
      time: 'O(log n)', space: 'O(1)',
      cost: 'Each step moves the lowest 1 at least one place to the left. With 30 places that takes at most 30 steps, also for a billion days.',
      idea: [
        'The first cell is the one with the number of the day. It covers as many days as its lowest 1 is worth.',
        'The next cell that contains the day has to lie over the whole present one. It is found by adding this value: 5 + 1 = 6, 6 + 2 = 8. Go on while the number is not larger than n.',
        'The lowest 1 of i can be read off as `i & -i`. In the computer −i has all places of i turned round, except for the lowest 1 and the zeros behind it. So only this 1 is left.',
      ],
      right: 'Let w be the lowest 1 of cell i. The numbers between i and i + w have a lowest 1 that is smaller than w, and they end less than w after i. So they cover only days behind i. In i + w the 1 is carried to the left, its lowest 1 is at least 2 · w, and it covers everything that cell i covers. So no cell is missed, and none is wrong.',
      use: 'This is the loop of every Fenwick tree when a number changes: add the difference to just these cells.',
      views: { cells: CELLS },
      *steps({ n, day }) {
        const view = picture(n, day), found = []
        let i = day
        yield { at: 'begin', say: `Begin with the cell that ends at the day itself: cell ${day}.`, vars: { i }, cells: view({ now: [day] }) }
        while (i <= n) {
          found.push(i)
          const w = lowest(i), next = i + w
          yield { at: next <= n ? ['note', 'next'] : ['note', 'next', 'done'], say: `${i} is ${two(i)}. Its lowest 1 is worth ${w}: ${i} + ${w} = ${next}. ${next <= n ? `The next cell is ${next}, it covers ${cover(next)}.` : `There is no cell ${next}, so the answer is ${found.join(', ')}.`}`, vars: { i, lowest: w }, cells: view({ good: [...found], ...(next <= n ? { now: [next] } : {}) }) }
          i = next
        }
        return found
      },
      code: {
        python: `
def cells_to_correct(n, day):
    found = []
    i = day                                  #@ begin
    while i <= n:
        found.append(i)                      #@ note
        i += i & -i                          #@ next
    return found                             #@ done
`,
        js: `
function cellsToCorrect(n, day) {
  const found = [];
  let i = day;                               //@ begin
  while (i <= n) {
    found.push(i);                           //@ note
    i += i & -i;                             //@ next
  }
  return found;                              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] cellsToCorrect(int n, int day) {
    List<Integer> found = new ArrayList<>();
    int i = day;                             //@ begin
    while (i <= n) {
      found.add(i);                          //@ note
      i += i & -i;                           //@ next
    }
    return found.stream().mapToInt(Integer::intValue).toArray();  //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> cellsToCorrect(int n, int day) {
  vector<int> found;
  int i = day;                               //@ begin
  while (i <= n) {
    found.push_back(i);                      //@ note
    i += i & -i;                             //@ next
  }
  return found;                              //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Doubles the number each time',
      js: `
function cellsToCorrect(n, day) {
  const found = [];
  for (let i = day; i <= n; i *= 2) found.push(i);
  return found;
}
`,
    },
    {
      name: 'Takes the lowest 1 away',
      js: `
function cellsToCorrect(n, day) {
  const found = [];
  for (let i = day; i > 0; i -= i & -i) found.push(i);
  return found.reverse();
}
`,
    },
    {
      name: 'Stops before the last cell',
      js: `
function cellsToCorrect(n, day) {
  const found = [];
  for (let i = day; i < n; i += i & -i) found.push(i);
  return found;
}
`,
    },
    {
      name: 'Goes on to the next power of two',
      js: `
function cellsToCorrect(n, day) {
  let size = 1;
  while (size < n) size *= 2;
  const found = [];
  for (let i = day; i <= size; i += i & -i) found.push(i);
  return found;
}
`,
    },
    {
      name: 'Takes every cell from the day on',
      js: `
function cellsToCorrect(n, day) {
  const found = [];
  for (let i = day; i <= n && found.length < 1000; i++) found.push(i);
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going the wrong way', text: 'A sum walks down and takes the lowest 1 away. A change walks up and adds it. If both loops of a tree go the same way, sums and corrections miss each other.', wrong: 'Takes the lowest 1 away', shows: { n: 4, day: 3 } },
    { title: 'Doubling as in a heap', text: 'In a heap the numbers below i are 2 · i and 2 · i + 1. In a Fenwick tree the step is as long as the cell is wide, and that is 1 for every odd number.', wrong: 'Doubles the number each time', shows: { n: 6, day: 3 } },
    { title: 'Leaving out cell n', text: 'The cells go from 1 to n, and the last one counts as well. The condition is `i <= n`. If a list of length n + 1 is used, that is the same as “smaller than its length”.', wrong: 'Stops before the last cell', shows: { n: 2, day: 1 } },
    { title: 'Counting the days from 0', text: 'Many lists begin at place 0. Then place k belongs to cell k + 1. Starting at cell 0 would never end, because 0 has no lowest 1 and the loop adds 0 for ever.' },
  ],
  questions: [
    { q: 'What happens to these cells afterwards?', a: 'If the right number is 3 larger than the wrong one, each of the cells becomes 3 larger. All others stay as they are. So one correction costs at most 30 additions instead of a new table.' },
    { q: 'Why does `i & -i` give the lowest 1?', a: 'Take 12, which is 01100. Turn all places round and add 1, then you have −12: 10100. Both numbers have a 1 in common only at the place of the lowest 1, so 00100 is left, a 4.' },
    { q: 'How many cells can contain one day?', a: 'The value of the lowest 1 at least doubles from cell to cell. So there are at most as many as n has places in base two. Day 1 reaches this number, and day n is only in cell n.' },
  ],
  related: ['cells-of-a-fenwick-tree-for-a-sum', 'lowest-one-of-a-number', 'build-a-fenwick-tree', 'which-nodes-know-this-place'],
}
