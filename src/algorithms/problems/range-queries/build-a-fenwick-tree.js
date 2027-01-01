const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const cover = (i) => (lowest(i) === 1 ? `day ${i}` : lowest(i) === 2 ? `days ${i - 1} and ${i}` : `days ${i - lowest(i) + 1} to ${i}`)
const why = (i) => (i % 2 ? `${i} is odd, so not even 2 divides it. Cell ${i} covers day ${i} alone` : `${i} can be divided by ${lowest(i)}, but not by ${2 * lowest(i)}. So cell ${i} covers ${cover(i)}`)
const plus = (list) => list.map((x, i) => (i ? (x < 0 ? ` − ${-x}` : ` + ${x}`) : x < 0 ? `−${-x}` : `${x}`)).join('')
const num = (x) => (x < 0 ? `−${-x}` : `${x}`)
const both = (list) => list.join(', ').replace(/, (?=[^,]*$)/, ' and ')
// Numbers in the lowest line, above them the cells 1 to n: cell i ends at day i, the widest ones lie on top.
const picture = (n) => {
  const top = Math.floor(Math.log2(n)), row = [...range(0, n).map(() => top + 1), ...range(1, n + 1).map((i) => top - Math.log2(lowest(i)))]
  // days and cells are both counted from 1 in a tone
  return (nums, cells, { days = {}, ...tone } = {}) => {
    const all = {}
    for (const [t, list] of Object.entries(tone)) all[t] = list.map((i) => n + i - 1)
    for (const [t, list] of Object.entries(days)) all[t] = [...(all[t] ?? []), ...list.map((d) => d - 1)]
    return { bars: [...nums.map((x, i) => [i, i + 1, num(x)]), ...range(1, n + 1).map((i) => [i - lowest(i), i, cells[i] === null || cells[i] === undefined ? '' : num(cells[i])])], row, tone: all }
  }
}

export default {
  rank: 404,
  title: 'Build a Fenwick tree in one walk',
  known: ['Fenwick tree', 'binary indexed tree'],
  also: ['fenwick tree construction', 'build BIT in linear time'],
  level: 'easy',
  tags: ['fenwick tree', 'bit tricks', 'prefix sums'],
  topics: ['fenwick-trees'],
  about: 'A Fenwick tree keeps sums of small groups of a list, ready for later questions. Work out all of its cells.',

  task: [
    'A rain barrel stands in the garden. `litres` says how much it gained on each day, a number below zero means that more was taken out than fell in. To add up many days quickly later on, you prepare a table of sums, a Fenwick tree. It has one cell per day.',
    'Days and cells are counted from 1. Cell `i` holds the sum of a few days in a row, the last of which is day `i`. How many days that are is the largest of the numbers 1, 2, 4, 8, 16 … by which `i` can be divided. So cell 5 covers only day 5, cell 6 covers days 5 and 6, and cell 8 covers days 1 to 8.',
    'Return the sums of all cells as a list, cell 1 first.',
  ],
  call: {
    name: 'buildCells',
    takes: { litres: { type: 'int[]', label: 'Litres gained on each day', min: -99, max: 99, least: 1, upTo: 100000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { litres: [6, 3, 4, 2, 7, 1, 5, 2] }, out: [6, 9, 4, 15, 7, 8, 5, 30], why: 'Cells 1, 3, 5 and 7 hold a single day. Cell 2 is 6 + 3, cell 6 is 7 + 1. Cell 4 holds the first four days, and cell 8 all eight.' },
    { in: { litres: [12, -5, 8] }, out: [12, 7, 8], why: 'Cell 2 covers days 1 and 2: 12 − 5 = 7. Cell 3 covers only day 3.' },
    { in: { litres: [-4] }, out: [-4], why: 'A single day is a cell of its own.' },
  ],
  limits: [
    { is: '1 to 100,000 numbers', so: 'Cell 65,536 alone covers 65,536 days. Adding up every cell by itself makes 878,000 additions in all.' },
    { is: 'Each number between -99 and 99', so: 'No sum gets beyond 9.9 million in either direction, so 32 bits are enough.' },
  ],
  hints: [
    'Fill the table for eight days by hand. Which additions did you make more than once?',
    'Cell 8 covers days 1 to 8. Day 8 stands for itself. Which three cells, filled before, cover days 1 to 7 without a gap?',
    'Turn the question round: into which wider cell does the finished sum of cell i belong next? Compare i, its width and the number of that cell.',
  ],
  asks: {
    views: { cells: { type: 'intervals', label: 'days at the bottom, cells above them' } },
    *steps({ litres }) {
      const n = litres.length, view = picture(n), done = [null]
      for (const i of range(1, n + 1)) done.push(litres.slice(i - lowest(i), i).reduce((a, b) => a + b, 0))
      const only = (...list) => done.map((x, i) => (list.includes(i) ? x : null))
      yield { say: 'The lowest line shows the litres of eight days. Day 1 brought 6 litres, day 2 brought 3.', cells: view(litres, [], { days: { now: range(1, 9) } }) }
      yield { say: 'Above lie eight empty cells. Each one stands for the sum of the days below it. Its number is the one at its right end on the scale.', cells: view(litres, [], { pair: range(1, 9) }) }
      yield { say: '6 can be divided by 2, but not by 4. So cell 6 covers two days, 5 and 6: 7 + 1 = 8.', cells: view(litres, only(6), { now: [6], days: { pair: [5, 6] } }) }
      yield { say: '4 can be divided by 4. So cell 4 covers four days, 1 to 4: 6 + 3 + 4 + 2 = 15.', cells: view(litres, only(4, 6), { now: [4], kept: [6], days: { pair: [1, 2, 3, 4] } }) }
      yield { say: 'Cell 5 is not the sum of the first five days. 5 is odd, so it holds day 5 alone.', cells: view(litres, only(4, 5, 6), { now: [5], kept: [4, 6], days: { bad: [1, 2, 3, 4], pair: [5] } }) }
      yield { say: 'What this is good for: the first 7 days together are cells 4, 6 and 7, so 15 + 8 + 5 = 28. Three looks, not seven.', cells: view(litres, done, { good: [4, 6, 7] }) }
      yield { say: 'Asked for are the sums of all cells, cell 1 first: 6, 9, 4, 15, 7, 8, 5, 30.', cells: view(litres, done, { good: range(1, 9) }) }
    },
  },
  cases: [
    { name: 'Two days', in: { litres: [5, 9] } },
    { name: 'Four days', in: { litres: [1, 10, 20, 40] } },
    { name: 'One before a power of two', in: { litres: [9, 8, 7, 6, 5, 4, 3] } },
    { name: 'One after a power of two', in: { litres: [2, 2, 2, 2, 2, 2, 2, 2, 50] } },
    { name: 'All zeros', in: { litres: [0, 0, 0, 0, 0] } },
    { name: 'Only numbers below zero', in: { litres: [-1, -2, -3, -4, -5, -6] } },
    { name: 'Gains and losses cancel out', in: { litres: [30, -30, 30, -30, 30, -30, 30, -30] } },
    { name: 'Largest and smallest numbers', in: { litres: [99, 99, 99, 99, -99, -99, 99] } },
    { name: 'Sixteen days, each worth its number', in: { litres: range(1, 17) } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 8)) => ({ litres: n > 8 ? r.ints(n, -99, 99) : r.ints(n, -9, 30) }),
  worst: (n) => ({ litres: range(0, n).map((i) => 99 - (i % 7)) }),

  approaches: [
    {
      id: 'add-up-each-cell',
      name: 'Add up each cell by itself',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Half of the cells add one day, a quarter two, an eighth four. So each width costs about n / 2 additions together, and there are about log n widths. Besides the answer nothing is stored.',
      idea: [
        'Take the cells one after the other. First find out how many days cell `i` covers: begin with 1 and double as long as `i` can still be divided by the doubled number.',
        'Then add up that many days, going back from day `i`.',
      ],
      right: 'This follows the description word by word. The width of a cell depends on nothing but its number, and the days added are exactly those the cell is meant to cover, so no cell can be wrong because of another one.',
      use: 'To see what the cells mean, and to check a quicker way of building them. For a real tree it repeats too many additions.',
      views: { cells: { type: 'intervals', label: 'days at the bottom, cells above them' } },
      *steps({ litres }) {
        const n = litres.length, view = picture(n), cells = [null]
        let looks = 0
        yield { at: 'begin', say: `All cells are empty. Cell i will stand for the sum of its group of days, and its group ends at day i.`, vars: {}, cells: view(litres, cells) }
        for (let i = 1; i <= n; i++) {
          const width = lowest(i), group = litres.slice(i - width, i), sum = group.reduce((a, b) => a + b, 0)
          cells.push(sum)
          looks += width
          yield { at: width > 1 ? ['width', 'double', 'add'] : ['width', 'add'], say: `${why(i)}: ${width === 1 ? num(sum) : `${plus(group)} = ${num(sum)}`}.`, vars: { i, width, additions: looks }, cells: view(litres, cells, { kept: range(1, i), now: [i], days: { pair: range(i - width + 1, i + 1) } }) }
        }
        const often = range(1, n + 1).filter((i) => i - lowest(i) === 0)
        yield { at: 'done', say: `All ${n === 1 ? 'is' : `${n} cells are`} filled, after ${looks === 1 ? 'one addition' : `${looks} additions`}.${often.length > 1 ? ` Day 1 was added ${often.length} times, once in each of the cells ${both(often)}.` : ''}`, vars: { additions: looks }, cells: view(litres, cells, { good: range(1, n + 1), days: { now: [1] } }) }
        return cells.slice(1)
      },
      code: {
        python: `
def build_cells(litres):
    cells = []                                          #@ begin
    for i in range(1, len(litres) + 1):
        width = 1
        while i % (2 * width) == 0:                     #@ width
            width *= 2                                  #@ double
        total = 0
        for day in range(i - width, i):
            total += litres[day]                        #@ add
        cells.append(total)
    return cells                                        #@ done
`,
        js: `
function buildCells(litres) {
  const cells = [];                                     //@ begin
  for (let i = 1; i <= litres.length; i++) {
    let width = 1;
    while (i % (2 * width) === 0) width *= 2;           //@ width double
    let total = 0;
    for (let day = i - width; day < i; day++) {
      total += litres[day];                             //@ add
    }
    cells.push(total);
  }
  return cells;                                         //@ done
}
`,
        java: `
class Solution {
  static int[] buildCells(int[] litres) {
    int[] cells = new int[litres.length];                   //@ begin
    for (int i = 1; i <= litres.length; i++) {
      int width = 1;
      while (i % (2 * width) == 0) width *= 2;              //@ width double
      int total = 0;
      for (int day = i - width; day < i; day++) {
        total += litres[day];                               //@ add
      }
      cells[i - 1] = total;
    }
    return cells;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> buildCells(const vector<int>& litres) {
  int n = litres.size();
  vector<int> cells;                                        //@ begin
  for (int i = 1; i <= n; i++) {
    int width = 1;
    while (i % (2 * width) == 0) width *= 2;                //@ width double
    int total = 0;
    for (int day = i - width; day < i; day++) {
      total += litres[day];                                 //@ add
    }
    cells.push_back(total);
  }
  return cells;                                             //@ done
}
`,
      },
    },
    {
      id: 'insert-day-after-day',
      name: 'Insert the days one after the other',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Every step to the next cell at least doubles the width, so a day reaches at most 17 cells when there are 100,000. Only the cells themselves are stored.',
      idea: [
        'Begin with zeros in all cells. For each day ask the other question: which cells cover it? Add its litres to all of them.',
        'The first one is the cell with the number of the day. From a cell `i` you come to the next wider one that covers the same day by adding the width: `i + width`. The width is what computers write as `i & -i`, the largest power of two in `i`.',
      ],
      right: 'If cell `i` has the width w, then `i + w` can be divided by 2w. So that cell covers at least the last 2w days up to `i + w`, and these include the whole group of cell `i`. The cells between the two have a group that begins after day `i`. So the walk meets every cell that covers the day and no other.',
      use: 'If you have a function that changes one day of a finished tree anyway. Calling it once per day builds the tree without any new code.',
      views: { cells: { type: 'intervals', label: 'days at the bottom, cells above them' } },
      *steps({ litres }) {
        const n = litres.length, view = picture(n), cells = [null, ...litres.map(() => 0)]
        yield { at: 'begin', say: 'All cells begin with 0, no day is inserted yet. From any cell you get to the next wider one above it by adding its width to its number.', vars: {}, cells: view(litres, cells) }
        for (let day = 1; day <= n; day++) {
          const x = litres[day - 1], hit = []
          for (let i = day; i <= n; i += lowest(i)) { cells[i] += x; hit.push(i) }
          const way = hit.slice(1).map((i) => `${i - lowest(hit[hit.indexOf(i) - 1])} + ${lowest(hit[hit.indexOf(i) - 1])} = ${i}`)
          yield { at: ['first', 'add', 'next'], say: `Day ${day} brought ${num(x)}. It lies under cell ${day}${way.length ? `, and then under ${way.length === 1 ? 'cell' : 'cells'} ${both(way)}` : ' only, the next one would be beyond the end'}. Add ${num(x)} to ${hit.length === 1 ? 'it' : hit.length === 2 ? 'both' : `all ${hit.length}`}.`, vars: { day, cells: hit }, cells: view(litres, cells, { good: hit, days: { kept: range(1, day), now: [day] } }) }
        }
        yield { at: 'done', say: `Every day has been added to all cells that cover it. The table is finished.`, vars: {}, cells: view(litres, cells, { good: range(1, n + 1) }) }
        return cells.slice(1)
      },
      code: {
        python: `
def build_cells(litres):
    n = len(litres)
    cells = [0] * (n + 1)                               #@ begin
    for day in range(1, n + 1):
        i = day                                         #@ first
        while i <= n:
            cells[i] += litres[day - 1]                 #@ add
            i += i & -i                                 #@ next
    return cells[1:]                                    #@ done
`,
        js: `
function buildCells(litres) {
  const n = litres.length;
  const cells = Array(n + 1).fill(0);                   //@ begin
  for (let day = 1; day <= n; day++) {
    let i = day;                                        //@ first
    while (i <= n) {
      cells[i] += litres[day - 1];                      //@ add
      i += i & -i;                                      //@ next
    }
  }
  return cells.slice(1);                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] buildCells(int[] litres) {
    int n = litres.length;
    int[] cells = new int[n + 1];                           //@ begin
    for (int day = 1; day <= n; day++) {
      int i = day;                                          //@ first
      while (i <= n) {
        cells[i] += litres[day - 1];                        //@ add
        i += i & -i;                                        //@ next
      }
    }
    return Arrays.copyOfRange(cells, 1, n + 1);             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> buildCells(const vector<int>& litres) {
  int n = litres.size();
  vector<int> cells(n + 1, 0);                              //@ begin
  for (int day = 1; day <= n; day++) {
    int i = day;                                            //@ first
    while (i <= n) {
      cells[i] += litres[day - 1];                          //@ add
      i += i & -i;                                          //@ next
    }
  }
  return vector<int>(cells.begin() + 1, cells.end());       //@ done
}
`,
      },
    },
    {
      id: 'pass-the-sum-on',
      name: 'Each cell passes its sum on once',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each cell is visited once and passes on at most one number. For 100,000 days that is less than 100,000 additions instead of 878,000.',
      idea: [
        'Put every day into the cell with its number. That is the last day of each group, the rest is still missing.',
        'Now walk through the cells once from the first to the last. When you come to cell `i`, its sum is finished. Pass it on as a whole to the next wider cell, number `i + width`, which covers all of these days too. If there is no such cell, there is nothing to do.',
      ],
      right: 'A cell that is wider than one day consists of its own last day and of narrower cells that lie side by side below it. Cell 8, for example, is day 8 and the cells 4, 6 and 7. Those have smaller numbers, so they were visited before and have passed on their sums. Therefore each cell is complete when its turn comes, and no day is counted twice.',
      use: 'Whenever all numbers are known at the start. It needs no second list, only the table itself.',
      views: { cells: { type: 'intervals', label: 'days at the bottom, cells above them' } },
      *steps({ litres }) {
        const n = litres.length, view = picture(n), cells = [null, ...litres]
        yield { at: 'begin', say: 'Put each day into the cell with its number. A cell is to stand for the sum of all days below it, so the wide ones still miss some.', vars: {}, cells: view(litres, cells, { kept: range(1, n + 1).filter((i) => i % 2), now: range(1, n + 1).filter((i) => i % 2 === 0) }) }
        for (let i = 1; i <= n; i++) {
          const width = lowest(i), next = i + width, below = range(1, i).filter((j) => j + lowest(j) === i), old = cells[next]
          const ready = below.length ? `Cell ${i} is finished, since ${below.length === 1 ? 'cell' : 'cells'} ${both(below)} passed on before` : `Cell ${i} covers one day, so it is finished`
          if (next <= n) cells[next] += cells[i]
          yield { at: next <= n ? ['next', 'pass'] : 'next', say: `${ready}. ${next <= n ? `Cell ${i} + ${width} = ${next} covers its days too. Pass on ${num(cells[i])}: ${plus([old, cells[i]])} = ${num(cells[next])}.` : `Cell ${i} + ${width} = ${next} does not exist, so nothing is passed on.`}`, vars: { i, above: next }, cells: view(litres, cells, { good: range(1, i + 1), ...(next <= n ? { now: [next] } : {}), days: { pair: range(i - width + 1, i + 1) } }) }
        }
        yield { at: 'done', say: `One walk was enough. No sum was worked out twice, and every cell holds all of its days.`, vars: {}, cells: view(litres, cells, { good: range(1, n + 1) }) }
        return cells.slice(1)
      },
      code: {
        python: `
def build_cells(litres):
    cells = [0] + litres                                #@ begin
    for i in range(1, len(cells)):
        above = i + (i & -i)                            #@ next
        if above < len(cells):
            cells[above] += cells[i]                    #@ pass
    return cells[1:]                                    #@ done
`,
        js: `
function buildCells(litres) {
  const cells = [0, ...litres];                         //@ begin
  for (let i = 1; i < cells.length; i++) {
    const above = i + (i & -i);                         //@ next
    if (above < cells.length) {
      cells[above] += cells[i];                         //@ pass
    }
  }
  return cells.slice(1);                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] buildCells(int[] litres) {
    int n = litres.length;
    int[] cells = new int[n + 1];
    System.arraycopy(litres, 0, cells, 1, n);               //@ begin
    for (int i = 1; i <= n; i++) {
      int above = i + (i & -i);                             //@ next
      if (above <= n) {
        cells[above] += cells[i];                           //@ pass
      }
    }
    return Arrays.copyOfRange(cells, 1, n + 1);             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> buildCells(const vector<int>& litres) {
  int n = litres.size();
  vector<int> cells(1, 0);                                  //@ begin
  cells.insert(cells.end(), litres.begin(), litres.end());  //@ begin
  for (int i = 1; i <= n; i++) {
    int above = i + (i & -i);                               //@ next
    if (above <= n) {
      cells[above] += cells[i];                             //@ pass
    }
  }
  return vector<int>(cells.begin() + 1, cells.end());       //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives the total of all days up to each cell',
      js: `
function buildCells(litres) {
  let total = 0;
  return litres.map((x) => (total += x));
}
`,
    },
    {
      name: 'Passes on the single day, not the whole sum of the cell',
      js: `
function buildCells(litres) {
  const cells = [0, ...litres];
  for (let i = 1; i < cells.length; i++) {
    const above = i + (i & -i);
    if (above < cells.length) cells[above] += litres[i - 1];
  }
  return cells.slice(1);
}
`,
    },
    {
      name: 'Passes on to the cell with twice the number',
      js: `
function buildCells(litres) {
  const cells = [0, ...litres];
  for (let i = 1; 2 * i < cells.length; i++) cells[2 * i] += cells[i];
  return cells.slice(1);
}
`,
    },
    {
      name: 'Takes the width from the place counted from 0',
      js: `
function buildCells(litres) {
  return litres.map((x, place) => {
    const width = Math.max(1, place & -place);
    return litres.slice(place - width + 1, place + 1).reduce((a, b) => a + b, 0);
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing the cells up with running totals', text: 'A running total covers everything from the first day on. A cell of the tree covers only its own group, and that is what makes later corrections cheap.', wrong: 'Gives the total of all days up to each cell', shows: { litres: [4, 5, 6] } },
    { title: 'Passing on one day instead of the sum', text: 'Cell 2 stands for two days, so it has to hand both to cell 4. Walking from the last cell to the first ends in the same mistake: each cell passes on before it has received anything.', wrong: 'Passes on the single day, not the whole sum of the cell', shows: { litres: [1, 1, 1, 1] } },
    { title: 'Doubling the number as in a heap', text: 'For 1, 2 and 4 doubling happens to be right. But cell 3 belongs to cell 4 and not to cell 6, because its width is 1. Add the width, not the number.', wrong: 'Passes on to the cell with twice the number', shows: { litres: [1, 1, 1, 1] } },
    { title: 'Counting the cells from 0', text: 'The widths come from the numbers 1, 2, 3 and so on. With places from 0 every group moves by one day. And 0 can be divided by every power of two, so it would have no width at all.', wrong: 'Takes the width from the place counted from 0', shows: { litres: [2, 3] } },
  ],
  questions: [
    { q: 'What is the table good for?', a: 'The sum of the first k days takes only a few cells: take cell k, go back by its width, take the cell there, and so on. For 100,000 days that is at most 16 cells. If one day is corrected, at most 17 cells change.' },
    { q: 'Why does i & -i give the width?', a: 'Write i in base two. Its lowest 1 stands for the largest power of two by which i can be divided. −i has the same digits from there to the end and the opposite ones before, so “and” keeps nothing but this single 1.' },
    { q: 'Can I build it from running totals as well?', a: 'Yes, also in O(n): cell i is the total up to day i minus the total up to day i − width. The totals can stand in the table itself if you then go from the last cell to the first, because the earlier total is still unchanged.' },
    { q: 'Does it work for the largest value instead of the sum?', a: 'Building does: pass on the larger value. The table then answers for beginnings of the list only, since a largest value cannot be taken away again as a sum can.' },
    { q: 'Is it still worth it when I insert the days one by one?', a: 'If the days arrive one at a time, inserting is the right way, and it costs log n steps each. Make all cells at the start, with zeros for the days to come. A cell that is added later can miss the days before it. Passing on is for the case that the whole list is there already.' },
  ],
  related: ['cells-of-a-fenwick-tree-for-a-sum', 'range-sums-while-values-change'],
}
