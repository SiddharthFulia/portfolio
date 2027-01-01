const range = (n) => Array.from({ length: n }, (_, i) => i)
const xorOf = (numbers) => numbers.reduce((a, b) => a ^ b, 0)
const rowsOf = (table) => table.map(xorOf)
const columnsOf = (table) => table[0].map((_, j) => xorOf(table.map((row) => row[j])))
const bit = (x, place) => (x >> place) & 1
const odd = (numbers, place) => numbers.flatMap((x, i) => (bit(x, place) ? [i] : []))
const placesOf = (table) => range(Math.max(1, Math.max(...table.flat()).toString(2).length)).reverse()
const ALL = 1073741823
// A table as it was sent: n by n numbers by chance, all rows and columns with the XOR 0
function sent(r, n) {
  const table = r.list(n - 1, () => { const row = r.ints(n - 1, 0, ALL); return [...row, xorOf(row)] })
  return [...table, range(n).map((j) => xorOf(table.map((row) => row[j])))]
}
const times = (n) => (n === 1 ? '1 flip' : `${n} flips`)
const some = (n, word) => `${n || 'no'} wrong ${word}${n === 1 ? '' : 's'}`
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// The table with the XOR of each row behind it and of each column below it
const framed = (table, tone = {}) => ({ rows: [...table.map((row) => [...row, xorOf(row)]), [...columnsOf(table), '']], top: [...table[0].map(() => ''), 'XOR'], left: [...table.map(() => ''), 'XOR'], tone })
// One place of all numbers, with the cells that are flipped
function onePlace(table, place, repaired) {
  const r = odd(rowsOf(table), place), c = odd(columnsOf(table), place), height = table.length, width = table[0].length
  const cells = range(Math.max(r.length, c.length)).map((k) => [r[k] ?? 0, c[k] ?? 0])
  const now = table.map((row) => row.map((x) => bit(x, place)))
  if (repaired) cells.forEach(([i, j]) => { now[i][j] = 1 - now[i][j] })
  return { ...framed(now, repaired ? { good: cells } : { bad: [...r.map((i) => [i, width]), ...c.map((j) => [height, j])] }), left: [...table.map(() => ''), 'odd'], top: [...table[0].map(() => ''), 'odd'] }
}

export default {
  rank: 27008,
  title: 'Fewest flips until all rows and columns are even',
  known: ['Parity check'],
  also: ['minimum bit flips to make row and column xor zero', 'two dimensional parity', 'zero xor of every row and column', 'xor matrix'],
  level: 'medium',
  sections: ['greedy', 'matrices'],
  parts: { bits: 'xor', greedy: 'sort-and-pair', matrices: 'matrix-traversal' },
  tags: ['bit tricks', 'greedy', 'matrix', 'counting'],
  topics: [],
  about: 'A space probe sends a table in which the XOR of every row and column was 0. How few flipped bits can explain what arrived?',

  task: [
    'A space probe sends its readings as a table of whole numbers. So that faults can be seen, the numbers are filled in such a way that the XOR of every row is 0, and the XOR of every column too.',
    'On the long way to earth some places of the numbers, written in base two, get flipped: a 0 becomes a 1 or a 1 becomes a 0. Each of the 30 places of each number can be hit on its own.',
    'You get the `table` as it arrived. Return the fewest flips that turn it back into a table in which all rows and all columns have the XOR 0. It need not be the table that was sent.',
  ],
  call: {
    name: 'fewestFlips',
    takes: { table: { type: 'int[][]', label: 'The table that arrived', min: 0, max: 1073741823, least: 1, upTo: 500, most: 4 } },
    gives: 'int',
    valid: ({ table }) => {
      if (table.some((row) => row.length !== table[0].length)) return 'All rows need the same length.'
      if (table[0].length < 1 || table[0].length > 500) return 'A row has 1 to 500 numbers.'
    },
  },
  examples: [
    { in: { table: [[0, 7, 5, 5], [5, 0, 6, 3], [7, 1, 3, 4]] }, out: 6, why: 'At the place worth 4 one row and one column are wrong, at the 2 one row and three columns, at the 1 two rows and no column. That takes 1, 3 and 2 flips.' },
    { in: { table: [[6], [6], [1]] }, out: 5, why: 'With only one column each row has to be 0. The two sixes need two flips each, the 1 needs one. That the column is wrong as well costs nothing more.' },
    { in: { table: [[3, 3], [3, 3]] }, out: 0, why: 'Every row and every column has the XOR 0 already.' },
  ],
  limits: [
    { is: '1 to 500 rows and 1 to 500 columns', met: ({ table }) => table.length === 500 && table[0].length === 500, so: 'That is up to 250,000 numbers. Reading each of them once or a few times is fine, trying out flips is not.' },
    { is: 'Each number lies between 0 and 1,073,741,823', so: 'These are 30 places in base two, and all of them fit into a 32-bit number without the sign.' },
  ],
  hints: [
    'XOR never carries anything from one place to the next. So what can you do with the 30 places?',
    'Take one place only: a table of zeros and ones. Some rows have an odd number of ones, and some columns. What does one flip do to them?',
    'One flip can mend a wrong row and a wrong column together. What remains when one kind has run out, and can you be sure that the other kind comes out even?',
  ],
  asks: {
    views: { table: { type: 'grid', look: 'table', label: 'the numbers, and their XOR at the edge' } },
    *steps({ table }) {
      const height = table.length, width = table[0].length
      yield { say: 'Twelve numbers have arrived. At the right stands the XOR of each row, below the XOR of each column.', table: framed(table) }
      yield { say: 'Take the first row: 0 ^ 7 ^ 5 ^ 5 is 7. It should be 0, so something got flipped here.', table: framed(table, { now: range(width).map((j) => [0, j]), bad: [[0, width]] }) }
      yield { say: 'Just replacing a 7 by 0 mends this row, but it costs 3 flips, because 7 is 111 in base two. And its column has the XOR 1 then.', table: framed(table, { now: [[0, 1]] }) }
      const fixed = table.map((row) => [...row])
      for (const place of placesOf(table)) { const r = odd(rowsOf(table), place), c = odd(columnsOf(table), place); range(Math.max(r.length, c.length)).forEach((k) => { fixed[r[k] ?? 0][c[k] ?? 0] ^= 2 ** place }) }
      const changed = table.flatMap((row, i) => row.flatMap((x, j) => (x === fixed[i][j] ? [] : [[i, j]])))
      yield { say: `Here ${changed.length} numbers are changed, by ${times(6)} in all. Now every row and every column has the XOR 0.`, table: framed(fixed, { good: changed, kept: [...range(height).map((i) => [i, width]), ...range(width).map((j) => [height, j])] }) }
      yield { say: 'With fewer flips it is impossible. Return 6.', table: framed(fixed, { good: changed }) }
    },
  },
  hidden: [
    { name: 'A single number', in: { table: [[5]] }, breaks: 'Counting the row and the column one after the other. One flip mends both, so the 5 costs 2 and not 4.', catches: ['Adds wrong rows and wrong columns'] },
    { name: 'One row', in: { table: [[3, 5, 6]] }, breaks: 'Looking only at the rows. This one has the XOR 0, but each number is a column of its own and has to become 0.', catches: ['Looks only at the rows'] },
    { name: 'One column', in: { table: [[7], [7]] }, breaks: 'Looking only at the columns. This one is fine, and both rows are wrong at three places.', catches: ['Looks only at the columns'] },
    { name: 'Nothing was hit', in: { table: [[1, 2, 3], [4, 5, 1], [5, 7, 2]] }, breaks: 'Code that always finds something to mend. All rows and columns have the XOR 0 here.' },
    { name: 'Rows at one place, columns at another', in: { table: [[3, 1, 0], [2, 0, 0]] }, breaks: 'Comparing all wrong rows with all wrong columns at once. At the place worth 2 both rows are wrong, at the 1 two columns, and no flip helps both.', catches: ['Compares the totals of all places'] },
    { name: 'One number with many ones', in: { table: [[0, 0], [0, 15]] }, breaks: 'Counting numbers that have to change. One number is wrong here, but at four places.', catches: ['Counts numbers instead of places'] },
    { name: 'The highest place', in: { table: [[536870912, 0, 0], [0, 536870912, 0], [0, 0, 536870912], [0, 0, 0]] }, breaks: 'A loop over the places that ends one too early. Only the thirtieth place is hit, in three rows and three columns.', catches: ['Leaves out the highest place'] },
    { name: 'Five by five, by chance', size: 5, make: 'random', breaks: 'Mixing up the places. Each of the 30 has its own number of wrong rows and columns.', catches: ['Adds wrong rows and wrong columns', 'Compares the totals of all places', 'Counts numbers instead of places'] },
    { name: 'Largest size, all lamps on', size: 500, make: (r, n) => ({ table: Array.from({ length: n - 1 }, () => Array(n).fill(1073741823)).concat([Array(n).fill(0)]) }), want: ({ table }) => 30 * table[0].length, breaks: 'Trying out flips. All 500 columns are wrong at all 30 places, and not one row.', catches: ['flip-by-flip', 'Looks only at the rows'] },
    { name: 'Largest size, hit along the diagonal', size: 500, make: (r, n) => { const table = sent(r, n); range(n).forEach((i) => { table[i][i] ^= ALL }); return { table } }, want: ({ table }) => 30 * table.length, breaks: 'Anything that takes the wrong rows and the wrong columns for two different jobs. Every row and every column is wrong here, at all places.', catches: ['flip-by-flip', 'Adds wrong rows and wrong columns'] },
    { name: 'Largest size, each place hit differently', size: 500, make: (r, n) => {
      const table = sent(r, n), most = n % 2 ? n : n - 1
      for (const place of range(30)) {
        const rows = r.shuffle(range(n)).slice(0, Math.min(most, 10 * place + 1)), columns = r.shuffle(range(n)).slice(0, Math.min(most, 291 - 10 * place)), spare = r.int(0, n - 1)
        range(Math.max(rows.length, columns.length)).forEach((k) => { table[rows[k] ?? spare][columns[k] ?? spare] ^= 2 ** place })
      }
      return { table }
    }, want: () => range(30).reduce((sum, place) => sum + Math.max(10 * place + 1, 291 - 10 * place), 0), breaks: 'Taking the larger count only once, for the whole table. At the low places up to 291 columns are wrong, at the high ones up to 291 rows.', catches: ['flip-by-flip', 'Compares the totals of all places', 'Adds wrong rows and wrong columns'] },
  ],
  random: (r, n) => {
    const height = n || r.int(1, 4), width = n || r.int(1, 4), most = n ? 1073741823 : r.pick([3, 7, 15])
    return { table: r.list(height, () => r.ints(width, 0, most)) }
  },

  approaches: [
    {
      id: 'flip-by-flip',
      name: 'Search outwards, flip by flip',
      time: 'O(r · c · 2ʳ⁺ᶜ)', space: 'O(2ʳ⁺ᶜ)', growth: false,
      cost: 'With r rows and c columns there are 2ʳ⁺ᶜ patterns of wrong ones, half of which can come up, and each has r · c flips to try. Ten rows and ten columns make half a million patterns with 100 flips each.',
      idea: [
        'XOR works on each place alone, so take the places one by one. At one place a row or a column is either fine or wrong. Write that down as a text of zeros and ones, first the rows, then the columns.',
        'One flip hits one cell, and so it turns over one row and one column of this text. Begin with the text in which nothing is wrong, and spread out: what can be reached with one flip, with two, with three? The first time a text turns up is the fewest flips for it.',
        'Then look up the text of each place, and add up what you find.',
      ],
      right: 'The search goes through the patterns in the order of their flips, so each one gets the smallest number. Making a pattern from “all fine” takes as many flips as mending it, because the same cells flipped once more bring everything back. And no flip touches two places, so the sum over the places is the fewest in all.',
      use: 'Only for very small tables, or to check a quicker way.',
      views: { place: { type: 'grid', look: 'table', label: 'one place of all numbers' }, reached: { type: 'row', label: 'patterns that need 0, 1, 2 … flips', index: true } },
      *steps({ table }) {
        const height = table.length, width = table[0].length, fine = '0'.repeat(height + width), flips = new Map([[fine, 0]]), levels = [1]
        const blank = { ...framed(table.map((row) => row.map(() => 0))), top: [...table[0].map(() => ''), 'odd'], left: [...table.map(() => ''), 'odd'] }
        yield { at: 'begin', say: 'Look at one place only. A table in which no row and no column is odd needs no flip.', vars: {}, place: blank, reached: { cells: [...levels] } }
        let edge = [fine]
        while (edge.length) {
          const next = []
          for (const state of edge) for (const i of range(height)) for (const j of range(width)) {
            const marks = [...state]
            for (const k of [i, height + j]) marks[k] = marks[k] === '0' ? '1' : '0'
            const other = marks.join('')
            if (!flips.has(other)) { flips.set(other, levels.length); next.push(other) }
          }
          if (!next.length) break
          levels.push(next.length)
          const last = next.at(-1), tone = { bad: range(height + width).filter((k) => last[k] === '1').map((k) => (k < height ? [k, width] : [height, k - height])) }
          const rows = [...range(height).map((i) => [...Array(width).fill(''), last[i]]), [...last.slice(height), '']]
          yield { at: 'spread', say: `With ${times(levels.length - 1)} ${next.length === 1 ? 'one new pattern' : `${next.length} new patterns`} of wrong rows and columns can be made. One of them is drawn.`, vars: {}, place: { ...blank, rows, tone }, reached: { cells: [...levels], tone: { now: [levels.length - 1] } } }
          edge = next
        }
        let total = 0
        for (const place of placesOf(table)) {
          const r = odd(rowsOf(table), place), c = odd(columnsOf(table), place), need = flips.get(range(height + width).map((k) => (k < height ? r.includes(k) : c.includes(k - height)) ? '1' : '0').join(''))
          total += need
          yield { at: 'look', say: `The places worth ${2 ** place}: ${some(r.length, 'row')} and ${some(c.length, 'column')}. This pattern was found with ${times(need)}, ${total} so far.`, vars: { total }, place: onePlace(table, place), reached: { cells: [...levels], tone: { good: [need] } } }
        }
        yield { at: 'end', say: `All higher places are 0 everywhere and need nothing. ${times(total)} in all.`, vars: { total } }
        return total
      },
      code: {
        python: `
def fewest_flips(table):
    height, width = len(table), len(table[0])
    fine = "0" * (height + width)              #@ begin
    flips, line = {fine: 0}, [fine]            #@ begin
    for state in line:
        for i in range(height):
            for j in range(height, height + width):
                marks = list(state)
                for k in (i, j):
                    marks[k] = "1" if marks[k] == "0" else "0"
                other = "".join(marks)
                if other not in flips:
                    flips[other] = flips[state] + 1  #@ spread
                    line.append(other)         #@ spread
    total = 0
    for place in range(29, -1, -1):
        marks = [0] * (height + width)
        for i, row in enumerate(table):
            for j, number in enumerate(row):
                marks[i] ^= number >> place & 1
                marks[height + j] ^= number >> place & 1
        total += flips["".join(map(str, marks))]  #@ look
    return total                               #@ end
`,
        js: `
function fewestFlips(table) {
  const height = table.length, width = table[0].length;
  const fine = '0'.repeat(height + width);               //@ begin
  const flips = new Map([[fine, 0]]), line = [fine];     //@ begin
  for (const state of line) {
    for (let i = 0; i < height; i++) {
      for (let j = height; j < height + width; j++) {
        const marks = [...state];
        for (const k of [i, j]) marks[k] = marks[k] === '0' ? '1' : '0';
        const other = marks.join('');
        if (!flips.has(other)) {
          flips.set(other, flips.get(state) + 1);        //@ spread
          line.push(other);                              //@ spread
        }
      }
    }
  }
  let total = 0;
  for (let place = 29; place >= 0; place--) {
    const marks = new Array(height + width).fill(0);
    for (let i = 0; i < height; i++) {
      for (let j = 0; j < width; j++) {
        const one = (table[i][j] >> place) & 1;
        marks[i] ^= one;
        marks[height + j] ^= one;
      }
    }
    total += flips.get(marks.join(''));                  //@ look
  }
  return total;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestFlips(int[][] table) {
    int height = table.length, width = table[0].length;
    char[] zeros = new char[height + width];
    Arrays.fill(zeros, '0');
    String fine = new String(zeros);                     //@ begin
    Map<String, Integer> flips = new HashMap<>();
    flips.put(fine, 0);                                  //@ begin
    Queue<String> line = new ArrayDeque<>();
    line.add(fine);                                      //@ begin
    while (!line.isEmpty()) {
      String state = line.remove();
      for (int i = 0; i < height; i++) {
        for (int j = height; j < height + width; j++) {
          char[] marks = state.toCharArray();
          marks[i] ^= 1;
          marks[j] ^= 1;
          String other = new String(marks);
          if (!flips.containsKey(other)) {
            flips.put(other, flips.get(state) + 1);      //@ spread
            line.add(other);                             //@ spread
          }
        }
      }
    }
    int total = 0;
    for (int place = 29; place >= 0; place--) {
      char[] marks = zeros.clone();
      for (int i = 0; i < height; i++) {
        for (int j = 0; j < width; j++) {
          int one = (table[i][j] >> place) & 1;
          marks[i] ^= one;
          marks[height + j] ^= one;
        }
      }
      total += flips.get(new String(marks));             //@ look
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int fewestFlips(const vector<vector<int>>& table) {
  const int height = table.size(), width = table[0].size();
  const string fine(height + width, '0');                //@ begin
  unordered_map<string, int> flips = {{fine, 0}};        //@ begin
  queue<string> line;
  line.push(fine);                                       //@ begin
  while (!line.empty()) {
    const string state = line.front();
    line.pop();
    const int next = flips[state] + 1;
    for (int i = 0; i < height; i++) {
      for (int j = height; j < height + width; j++) {
        string other = state;
        other[i] ^= 1;
        other[j] ^= 1;
        if (flips.emplace(other, next).second) {         //@ spread
          line.push(other);                              //@ spread
        }
      }
    }
  }
  int total = 0;
  for (int place = 29; place >= 0; place--) {
    string marks = fine;
    for (int i = 0; i < height; i++) {
      for (int j = 0; j < width; j++) {
        const int one = (table[i][j] >> place) & 1;
        marks[i] ^= one;
        marks[height + j] ^= one;
      }
    }
    total += flips[marks];                               //@ look
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'larger-count',
      name: 'Count wrong rows and columns, take the larger',
      time: 'O(r · c)', space: 'O(r + c)', growth: false,
      cost: 'Each of the r · c numbers goes into the XOR of its row and of its column. After that only these r + c numbers are left, and 30 places are counted in them: 30,000 looks for the largest table.',
      idea: [
        'The XOR of a row shows all its faults at once: it has a one at each place where the number of ones in this row is odd. The same goes for the columns. So 250,000 numbers shrink to 1,000.',
        'Now count for each place how many rows are wrong and how many columns. One flip sits in one row and in one column. It can mend one of each, never two rows. So you need at least as many flips as the larger of the two counts.',
        'And that many are enough. Pair wrong rows with wrong columns, one flip for each pair. If only columns are left, put all remaining flips into one and the same row: they come in an even number, so this row ends up as it was.',
      ],
      right: 'Why is an even number left? Count the ones of the whole table at this place, once by rows and once by columns. The total is odd exactly if an odd number of rows is odd, and the same holds for the columns. So both counts are odd or both are even, and their difference is even. The leftover flips in one row cancel each other there, and each mends its column.',
      use: 'Always. The same thought finds faults in memory and on discs, where rows and columns are checked in this way.',
      views: { place: { type: 'grid', look: 'table', label: 'the table, or one place of it' } },
      *steps({ table }) {
        const rows = rowsOf(table), columns = columnsOf(table), height = table.length, width = table[0].length
        let flips = 0
        yield { at: 'collect', say: `XOR along each row gives ${list(rows)}. A one in base two says: at this place the row has an odd number of ones.`, vars: {}, place: framed(table, { now: rows.map((_, i) => [i, width]) }) }
        yield { at: 'collect', say: `XOR down each column gives ${list(columns)}. Nothing else is needed from the table.`, vars: {}, place: framed(table, { kept: rows.map((_, i) => [i, width]), now: columns.map((_, j) => [height, j]) }) }
        for (const place of placesOf(table)) {
          const r = odd(rows, place), c = odd(columns, place), need = Math.max(r.length, c.length), both = Math.min(r.length, c.length), rest = need - both
          yield { at: 'count', say: `Only the places worth ${2 ** place}: ${some(r.length, 'row')} and ${some(c.length, 'column')}.${need ? flips ? ` So no fewer than ${times(need)}.` : ` One flip can mend one of each, so at least ${times(need)} ${need === 1 ? 'is' : 'are'} needed.` : ''}`, vars: { r: r.length, c: c.length, flips }, place: onePlace(table, place) }
          flips += need
          if (!need) continue
          const pairs = both ? `${both === 1 ? 'One flip mends' : `${both} flips mend`} a row and a column ${both === 1 ? 'at once' : 'each'}` : '', alone = rest ? `${both ? `, and ${rest} more stand` : `${rest} flips stand`} in one ${r.length > c.length ? 'column' : 'row'}, where they cancel out` : ''
          yield { at: 'add', say: `${pairs}${alone}. All is even now, with ${times(need)}, ${flips} so far.`, vars: { r: r.length, c: c.length, flips }, place: onePlace(table, place, true) }
        }
        yield { at: 'end', say: `At all higher places nothing is wrong. The table needs ${times(flips)}.`, vars: { flips }, place: framed(table) }
        return flips
      },
      code: {
        python: `
def fewest_flips(table):
    rows, columns = [0] * len(table), [0] * len(table[0])
    for i, row in enumerate(table):
        for j, number in enumerate(row):
            rows[i] ^= number                  #@ collect
            columns[j] ^= number               #@ collect
    flips = 0
    for place in range(29, -1, -1):
        r = sum(x >> place & 1 for x in rows)     #@ count
        c = sum(x >> place & 1 for x in columns)  #@ count
        flips += max(r, c)                     #@ add
    return flips                               #@ end
`,
        js: `
function fewestFlips(table) {
  const rows = new Array(table.length).fill(0);
  const columns = new Array(table[0].length).fill(0);
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j < columns.length; j++) {
      rows[i] ^= table[i][j];                            //@ collect
      columns[j] ^= table[i][j];                         //@ collect
    }
  }
  let flips = 0;
  for (let place = 29; place >= 0; place--) {
    let r = 0, c = 0;
    for (const x of rows) r += (x >> place) & 1;         //@ count
    for (const x of columns) c += (x >> place) & 1;      //@ count
    flips += Math.max(r, c);                             //@ add
  }
  return flips;                                          //@ end
}
`,
        java: `
class Solution {
  static int fewestFlips(int[][] table) {
    int[] rows = new int[table.length], columns = new int[table[0].length];
    for (int i = 0; i < rows.length; i++) {
      for (int j = 0; j < columns.length; j++) {
        rows[i] ^= table[i][j];                          //@ collect
        columns[j] ^= table[i][j];                       //@ collect
      }
    }
    int flips = 0;
    for (int place = 29; place >= 0; place--) {
      int r = 0, c = 0;
      for (int x : rows) r += (x >> place) & 1;          //@ count
      for (int x : columns) c += (x >> place) & 1;       //@ count
      flips += Math.max(r, c);                           //@ add
    }
    return flips;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestFlips(const vector<vector<int>>& table) {
  vector<int> rows(table.size(), 0), columns(table[0].size(), 0);
  for (size_t i = 0; i < rows.size(); i++) {
    for (size_t j = 0; j < columns.size(); j++) {
      rows[i] ^= table[i][j];                            //@ collect
      columns[j] ^= table[i][j];                         //@ collect
    }
  }
  int flips = 0;
  for (int place = 29; place >= 0; place--) {
    int r = 0, c = 0;
    for (int x : rows) r += (x >> place) & 1;            //@ count
    for (int x : columns) c += (x >> place) & 1;         //@ count
    flips += max(r, c);                                  //@ add
  }
  return flips;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds wrong rows and wrong columns',
      js: `
function fewestFlips(table) {
  const rows = table.map((row) => row.reduce((a, b) => a ^ b, 0));
  const columns = table[0].map((_, j) => table.reduce((a, row) => a ^ row[j], 0));
  let flips = 0;
  for (const x of [...rows, ...columns]) for (let p = 0; p < 30; p++) flips += (x >> p) & 1;
  return flips;
}
`,
    },
    {
      name: 'Compares the totals of all places',
      js: `
function fewestFlips(table) {
  const rows = table.map((row) => row.reduce((a, b) => a ^ b, 0));
  const columns = table[0].map((_, j) => table.reduce((a, row) => a ^ row[j], 0));
  const ones = (xs) => xs.reduce((sum, x) => { for (let p = 0; p < 30; p++) sum += (x >> p) & 1; return sum; }, 0);
  return Math.max(ones(rows), ones(columns));
}
`,
    },
    {
      name: 'Counts numbers instead of places',
      js: `
function fewestFlips(table) {
  const rows = table.map((row) => row.reduce((a, b) => a ^ b, 0));
  const columns = table[0].map((_, j) => table.reduce((a, row) => a ^ row[j], 0));
  return Math.max(rows.filter((x) => x !== 0).length, columns.filter((x) => x !== 0).length);
}
`,
    },
    {
      name: 'Looks only at the rows',
      js: `
function fewestFlips(table) {
  let flips = 0;
  for (const row of table) {
    const x = row.reduce((a, b) => a ^ b, 0);
    for (let p = 0; p < 30; p++) flips += (x >> p) & 1;
  }
  return flips;
}
`,
    },
    {
      name: 'Looks only at the columns',
      js: `
function fewestFlips(table) {
  let flips = 0;
  for (let j = 0; j < table[0].length; j++) {
    const x = table.reduce((a, row) => a ^ row[j], 0);
    for (let p = 0; p < 30; p++) flips += (x >> p) & 1;
  }
  return flips;
}
`,
    },
    {
      name: 'Leaves out the highest place',
      js: `
function fewestFlips(table) {
  const rows = table.map((row) => row.reduce((a, b) => a ^ b, 0));
  const columns = table[0].map((_, j) => table.reduce((a, row) => a ^ row[j], 0));
  let places = 1, flips = 0;
  while (2 ** places <= Math.max(0, ...table.flat())) places++;
  for (let p = 0; p < Math.max(1, places - 1); p++) {
    let r = 0, c = 0;
    for (const x of rows) r += (x >> p) & 1;
    for (const x of columns) c += (x >> p) & 1;
    flips += Math.max(r, c);
  }
  return flips;
}
`,
    },
  ],
  mistakes: [
    { title: 'Paying twice for one flip', text: 'A cell lies in a row and in a column, so one flip can mend both. Whoever mends first all rows and then all columns pays for the same fault twice.', wrong: 'Adds wrong rows and wrong columns', shows: { table: [[4, 0], [0, 0]] } },
    { title: 'Taking the larger count too late', text: 'A flip at the place worth 2 does nothing for the place worth 1. So the larger count has to be taken for each place, and then added up. With the totals of all places, extra rows here pay for extra columns there.', wrong: 'Compares the totals of all places', shows: { table: [[2, 0], [2, 0], [1, 1]] } },
    { title: 'Changing whole numbers', text: 'Replacing a number looks like one change, but it costs as many flips as places differ. A row whose XOR is 15 needs four of them.', wrong: 'Counts numbers instead of places', shows: { table: [[9]] } },
    { title: 'Fearing that one row stays wrong', text: 'If three columns and one row are wrong, two columns are left after the first flip. Both are mended in the same row, which is turned over twice. An odd rest cannot happen, because both counts come from the same total.' },
  ],
  questions: [
    { q: 'How do I find the cells that have to be flipped?', a: 'For each place, write down the wrong rows and the wrong columns. Join the first with the first, the second with the second, and so on. When one list is used up, use the first row (or the first column) for all that remain.' },
    { q: 'Is there only one best repair?', a: 'No. With two wrong rows and two wrong columns there are two ways to pair them, and the leftover flips can stand in any row. The number of flips is the same each time.' },
    { q: 'Can this find the fault that really happened?', a: 'If only a single bit was hit, yes: it lies where the wrong row and the wrong column cross. With more faults you learn that something is wrong, but not always what. Three flips can look like one.' },
    { q: 'Why does XOR say whether the number of ones is odd?', a: 'Each one turns the result over at its place. Two of them cancel out, so after an even number there is a 0 and after an odd number a 1.' },
  ],
  related: ['number-without-a-partner', 'bit-differences-over-all-pairs', 'add-up-the-xor-of-all-selections', 'fewest-changes-until-every-window-has-xor-zero'],
}
