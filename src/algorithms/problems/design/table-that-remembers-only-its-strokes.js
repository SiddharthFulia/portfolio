const LAST = 999999999
const MOST = 500
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const covers = ([top, left, bottom, right], row, column) => top <= row && row <= bottom && left <= column && column <= right

// The drawings show the corner of the table in which something happens, if it is small enough.
const corner = (calls, strokes) => {
  const rows = Math.max(...calls.flatMap(([verb, a, b, c]) => (verb === 'fill' ? [c] : verb === 'read' ? [a] : []))) + 1
  const columns = Math.max(...calls.flatMap(([verb, a, b, c, d]) => (verb === 'fill' ? [d] : verb === 'read' ? [b] : []))) + 1
  return rows > 8 || columns > 8 ? [] : range(0, rows).map((r) => range(0, columns).map((c) => strokes.findLast((s) => covers(s, r, c))?.[4] ?? 0))
}
const inside = (rows, [top, left, bottom, right]) => rows.flatMap((line, r) => line.flatMap((_, c) => (covers([top, left, bottom, right], r, c) ? [[r, c]] : [])))
const sheet = (calls, strokes, tone = {}) => {
  const rows = corner(calls, strokes)
  return { rows, top: (rows[0] ?? []).map((_, c) => String(c)), left: rows.map((_, r) => String(r)), tone: Object.fromEntries(Object.entries(tone).map(([name, box]) => [name, inside(rows, box)])) }
}
const notes = (strokes, tone = {}) => ({ rows: strokes, top: strokes.length ? ['top', 'left', 'bottom', 'right', 'value'] : [], left: strokes.map((_, i) => String(i + 1)), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => range(0, 5).map((c) => [i, c]))])) })
const area = ([top, left, bottom, right]) => (bottom - top + 1) * (right - left + 1)
const cells = (n) => (n === 1 ? '1 cell' : `${n} cells`)

// The good way with one thing wrong in it
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class Table {
  constructor() { this.strokes = []; }
  fill(top, left, bottom, right, value) { this.strokes.push([top, left, bottom, right, value]); }
  undo() { this.strokes.pop(); }
  read(row, column) {
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const [top, left, bottom, right, value] = this.strokes[i];
      if (top <= row && row <= bottom && left <= column && column <= right) return value;
    }
    return 0;
  }
}
`)

export default {
  rank: 31007,
  title: 'Table that remembers only its strokes',
  known: ['Fill a part of a table and read a cell'],
  also: ['subrectangle queries', 'lazy update', 'command log', 'undo with a list of operations'],
  level: 'easy',
  sections: ['matrices'],
  parts: { design: 'undo-and-versions', matrices: 'rectangles' },
  tags: ['design', 'simulation', 'matrix'],
  topics: ['stacks'],
  about: 'A stroke fills a rectangle of a gigantic table with one number, and the last stroke can be taken back. Read single cells.',

  task: [
    'A table has 1,000,000,000 rows and as many columns, both numbered from 0. At first there is a 0 in every cell. Build the class `Table`.',
    '`fill(top, left, bottom, right, value)` is a stroke. It writes `value` into every cell of the rows `top` to `bottom` and the columns `left` to `right`, the borders included. `top` is never larger than `bottom`, and `left` never larger than `right`. What stood there before is covered.',
    '`undo()` takes back the last stroke that still counts, and everything it covered can be seen again. If there is none, nothing happens. `read(row, column)` returns the number that stands in a cell.',
  ],
  call: {
    kind: 'class',
    name: 'Table',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: LAST, least: 1, upTo: 10000, most: 10 } },
    does: { fill: { takes: { top: 'int', left: 'int', bottom: 'int', right: 'int', value: 'int' } }, undo: { takes: {} }, read: { takes: { row: 'int', column: 'int' }, gives: 'int' } },
    valid({ calls }) {
      const strokes = calls.filter(([verb]) => verb === 'fill')
      if (strokes.length > MOST) return 'There are at most 500 strokes.'
      if (strokes.some(([, top, left, bottom, right]) => top > bottom || left > right)) return '`top` is not larger than `bottom`, and `left` is not larger than `right`.'
    },
  },
  examples: [
    { in: { calls: [['fill', 1, 0, 2, 3, 4], ['fill', 0, 2, 3, 2, 7], ['read', 2, 2], ['read', 2, 3], ['undo'], ['read', 2, 2], ['read', 0, 2]] }, out: [null, null, 7, 4, null, 4, 0], why: 'Both strokes cover the cell in row 2 and column 2, and the later one gave it the 7. After `undo()` the 4 of the first stroke can be seen there again, and row 0 was never touched by it.' },
    { in: { calls: [['fill', 0, 0, 3, 3, 6], ['fill', 1, 1, 2, 5, 0], ['read', 1, 2], ['read', 3, 3], ['undo'], ['read', 1, 2], ['undo'], ['undo'], ['fill', 3, 3, 3, 4, 2], ['read', 3, 3]] }, out: [null, null, 0, 6, null, 6, null, null, null, 2], why: 'A stroke may write a 0 as well, and it covers the 6. The third `undo()` finds no stroke and does nothing, also not to the stroke that comes after it.' },
  ],
  limits: [
    { is: 'Rows and columns from 0 to 999,999,999', so: 'One stroke can cover 10^18 cells. Nobody can write into all of them, and no memory can hold them.' },
    { is: 'Up to 500 strokes', met: ({ calls }) => calls.filter(([verb]) => verb === 'fill').length === MOST, so: 'That is a short list. Going through it takes some thousandths of a millisecond.' },
    { is: 'Up to 10,000 calls', so: 'With 500 strokes and a look at each of them for every cell, that is at most 5 million looks.' },
  ],
  hints: [
    'How many cells does `read` want to know about? And how many would you write in a large stroke?',
    'You do not have to fill anything. What do you have to note about a stroke, so that you can tell later whether it covers a certain cell?',
    'Several strokes may cover the cell. Which one counts? Then think about the order in which you look at your notes, and about what `undo()` has to do with them.',
  ],
  asks: {
    views: { table: { type: 'grid', look: 'table', label: 'upper left corner of the table' } },
    *steps({ calls }) {
      const [one, two] = calls.slice(0, 2).map(([, ...stroke]) => stroke)
      yield { say: 'At first there is a 0 in every cell. Only the upper left corner is drawn.', table: sheet(calls, []) }
      yield { say: '`fill(1, 0, 2, 3, 4)` writes a 4 into the rows 1 and 2, from column 0 to 3.', table: sheet(calls, [one], { now: one }) }
      yield { say: '`fill(0, 2, 3, 2, 7)` writes a 7 into column 2. It covers two of the cells with a 4.', table: sheet(calls, [one, two], { now: two }) }
      yield { say: '`read(2, 2)` is 7, because the later stroke counts.', table: sheet(calls, [one, two], { good: [2, 2, 2, 2] }) }
      yield { say: '`undo()` takes back the stroke with the 7. The 4 is there again, and the other cells are 0.', table: sheet(calls, [one], { pair: two }) }
      yield { say: 'So `read(2, 2)` is 4 now, and `read(0, 2)` is 0.', table: sheet(calls, [one], { good: [2, 2, 2, 2] }) }
    },
  },
  hidden: [
    { name: 'An untouched table', in: { calls: [['read', 5, 5]] }, breaks: 'Returning nothing at all if no stroke covers the cell. There is a 0 in it.' },
    { name: 'More undo than strokes', in: { calls: [['undo'], ['undo'], ['fill', 1, 1, 3, 4, 8], ['read', 2, 2], ['undo'], ['undo'], ['fill', 2, 2, 2, 2, 5], ['read', 2, 2]] }, breaks: 'Counting down below zero. Then the next stroke is lost.', catches: ['An undo too many eats the next stroke'] },
    { name: 'Three strokes on one cell', in: { calls: [['fill', 0, 0, 5, 5, 11], ['fill', 2, 2, 4, 4, 12], ['fill', 3, 1, 3, 6, 13], ['read', 3, 3], ['read', 2, 3], ['read', 5, 0], ['read', 3, 6]] }, breaks: 'Letting the first stroke that covers the cell win. The last one counts.', catches: ['Lets the oldest stroke win'] },
    { name: 'Borders of a stroke', in: { calls: [['fill', 2, 3, 4, 6, 9], ['read', 2, 3], ['read', 4, 6], ['read', 4, 3], ['read', 1, 3], ['read', 5, 6], ['read', 4, 7], ['read', 2, 2]] }, breaks: 'Leaving out the last row or the last column of a stroke, or taking one too many.', catches: ['Leaves out the last row and column'] },
    { name: 'A single long row', in: { calls: [['fill', 7, 0, 7, 20, 5], ['read', 7, 20], ['read', 7, 0], ['read', 0, 7], ['read', 20, 7], ['read', 7, 21]] }, breaks: 'Comparing the row with `left` and `right`. This stroke is 1 row high and 21 columns wide.', catches: ['Mixes up rows and columns', 'Leaves out the last row and column'] },
    { name: 'A stroke of 0', in: { calls: [['fill', 0, 0, 4, 4, 3], ['fill', 1, 1, 3, 3, 0], ['read', 2, 2], ['read', 0, 2], ['fill', 2, 2, 2, 2, 1], ['read', 2, 2], ['undo'], ['read', 2, 2]] }, breaks: 'Taking a 0 for a cell that was not found yet. A stroke can write a 0 over a 3.', catches: ['Looks through a stroke of 0'] },
    { name: 'The same cell after each undo', in: { calls: [['fill', 0, 0, 2, 2, 1], ['fill', 1, 1, 3, 3, 2], ['fill', 1, 0, 1, 3, 3], ['read', 1, 1], ['undo'], ['read', 1, 1], ['undo'], ['read', 1, 1], ['undo'], ['read', 1, 1], ['undo'], ['fill', 1, 1, 1, 1, 9], ['read', 1, 1]] }, breaks: 'Taking back the strokes from the first one on, or remembering what the cell was at the last reading.', catches: ['Takes back the first stroke', 'Remembers what it has read', 'An undo too many eats the next stroke'] },
    { name: 'A new stroke after an undo', in: { calls: [['fill', 0, 0, 3, 3, 4], ['fill', 0, 0, 1, 1, 5], ['undo'], ['fill', 1, 1, 2, 2, 6], ['read', 0, 0], ['read', 1, 1], ['undo'], ['read', 1, 1]] }, breaks: 'Bringing back the stroke with the 5. It was taken back before the one with the 6 came.', catches: ['Takes back the first stroke', 'Remembers what it has read'] },
    { name: 'The whole table at once', size: 12, make: (r, n) => ({ calls: [['fill', 0, 0, LAST, LAST, 17], ['read', 0, LAST], ['read', LAST, LAST], ['undo'], ...range(4, n).map((i) => ['read', LAST - i, LAST])] }), breaks: 'Writing into every cell. This single stroke covers a trillion times a million of them.', catches: ['every-cell', 'Leaves out the last row and column'] },
    { name: 'Largest size, only the first one fits', size: 10000, make: 'worst', breaks: 'Writing into the cells. 500 strokes lie on the table, and the cells that are read were covered by the first one only.', catches: ['every-cell'] },
    { name: 'Largest size, one undo after the other', size: 10000, make: (r, n) => { const many = Math.min(MOST, n >> 2), each = Math.max(2, Math.floor((n - many) / many)); return { calls: [...range(0, many).map((i) => ['fill', i, i, LAST - i, LAST - 2 * i, i + 1]), ...range(0, n - many).map((i) => (i % each === 0 ? ['undo'] : ['read', r.int(0, 2 * many), LAST - r.int(0, many)]))] } }, breaks: 'Restoring all cells that a stroke had covered. All 500 strokes cover nearly the whole table, and all are taken back.', catches: ['every-cell', 'Takes back the first stroke', 'Lets the oldest stroke win'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Writing into every cell of a stroke. On average there are more than 10^17 of them.', catches: ['every-cell', 'Mixes up rows and columns'] },
  ],
  random(r, n = r.int(4, 9)) {
    const last = n > 9 ? LAST : 5, calls = []
    let strokes = 0
    while (calls.length < n) {
      const roll = r.int(0, 99)
      if (roll < (n > 9 ? 8 : 45) && strokes < MOST) {
        const [top, bottom] = [r.int(0, last), r.int(0, last)].sort((a, b) => a - b), [left, right] = [r.int(0, last), r.int(0, last)].sort((a, b) => a - b)
        calls.push(['fill', top, left, bottom, right, r.int(0, n > 9 ? LAST : 3)])
        strokes++
      } else if (roll >= (n > 9 ? 98 : 88)) calls.push(['undo'])
      else calls.push(['read', r.int(0, last), r.int(0, last)])
    }
    return { calls }
  },
  worst(n) {
    const many = Math.max(1, Math.min(MOST, n >> 1))
    return { calls: [['fill', 0, 0, LAST, LAST, 77], ...range(1, many).map((i) => ['fill', 1000 * i, 0, LAST - i, LAST - 100000 - i, i]), ...range(many, n).map((i) => ['read', LAST - i, LAST - (i % 1000)])] }
  },

  approaches: [
    {
      id: 'every-cell',
      name: 'Write into every cell',
      time: 'O(s · a)', space: 'O(s · a)', growth: false,
      cost: 'For s strokes that cover up to a cells each. Reading takes one step, but a stroke writes into each of its cells and notes what stood there. Over the whole table that would be 10^18 cells, which takes centuries.',
      idea: [
        'Keep a hash map with the number of each cell that was ever written to. All others are 0.',
        'A stroke goes through its rows and columns. Before it writes into a cell, it notes the old number, so that `undo()` can put it back.',
      ],
      right: 'After each call the hash map holds what stands in the table, because every change is made cell by cell. The notes of a stroke are exactly what it covered, so putting them back gives the table before it.',
      use: 'The right way for small pictures, where each cell is read many times and strokes are small.',
      views: { table: { type: 'grid', look: 'table', label: 'upper left corner of the table' } },
      *steps({ calls }) {
        const strokes = [], out = []
        yield { at: 'begin', say: 'The hash map is empty, so every cell is 0.', vars: {}, table: sheet(calls, strokes) }
        for (const [verb, ...rest] of calls) {
          if (verb === 'fill') {
            strokes.push(rest)
            out.push(null)
            yield { at: ['cover', 'note'], say: `Write a ${rest[4]} into ${cells(area(rest))}, one after the other. Note what stood in each of them.`, vars: {}, table: sheet(calls, strokes, { now: rest }) }
          } else if (verb === 'undo') {
            const last = strokes.pop()
            out.push(null)
            yield { at: ['undo', ...(last ? ['back'] : [])], say: last ? `\`undo()\`: put back the old numbers of the last stroke, in ${cells(area(last))}.` : '`undo()`: no stroke is left, so nothing happens.', vars: {}, table: sheet(calls, strokes, last ? { pair: last } : {}) }
          } else {
            const [row, column] = rest, value = strokes.findLast((s) => covers(s, row, column))?.[4] ?? 0
            out.push(value)
            yield { at: 'read', say: `\`read(${row}, ${column})\`: look into this one cell. There is a ${value}.`, vars: {}, table: sheet(calls, strokes, { good: [row, column, row, column] }) }
          }
        }
        return out
      },
      code: {
        python: `
class Table:
    def __init__(self):
        self.cells = {}                          #@ begin
        self.covered = []                        #@ begin

    def fill(self, top, left, bottom, right, value):
        old = []
        for row in range(top, bottom + 1):
            for column in range(left, right + 1):
                old.append((row, column, self.read(row, column)))   #@ cover
                self.cells[row, column] = value   #@ cover
        self.covered.append(old)                 #@ note

    def undo(self):
        if self.covered:                         #@ undo
            for row, column, value in self.covered.pop():
                self.cells[row, column] = value   #@ back

    def read(self, row, column):
        return self.cells.get((row, column), 0)   #@ read
`,
        js: `
class Table {
  constructor() {
    this.cells = new Map();                      //@ begin
    this.covered = [];                           //@ begin
  }
  fill(top, left, bottom, right, value) {
    const old = [];
    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        old.push([row, column, this.read(row, column)]);   //@ cover
        this.cells.set(row + ' ' + column, value);   //@ cover
      }
    }
    this.covered.push(old);                      //@ note
  }
  undo() {
    for (const [row, column, value] of this.covered.pop() ?? []) {   //@ undo
      this.cells.set(row + ' ' + column, value);   //@ back
    }
  }
  read(row, column) {
    return this.cells.get(row + ' ' + column) ?? 0;   //@ read
  }
}
`,
        java: `
import java.util.*;

class Table {
  private final Map<Long, Integer> cells = new HashMap<>();   //@ begin
  private final Deque<Map<Long, Integer>> covered = new ArrayDeque<>();   //@ begin

  private long name(int row, int column) {
    return row * 1_000_000_000L + column;
  }

  void fill(int top, int left, int bottom, int right, int value) {
    Map<Long, Integer> old = new HashMap<>();
    for (int row = top; row <= bottom; row++) {
      for (int column = left; column <= right; column++) {
        old.put(name(row, column), read(row, column));   //@ cover
        cells.put(name(row, column), value);     //@ cover
      }
    }
    covered.push(old);                           //@ note
  }

  void undo() {
    if (!covered.isEmpty()) cells.putAll(covered.pop());   //@ undo back
  }

  int read(int row, int column) {
    return cells.getOrDefault(name(row, column), 0);   //@ read
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Table {
  unordered_map<long long, int> cells;
  vector<vector<pair<long long, int>>> covered;

  long long name(int row, int column) { return row * 1000000000LL + column; }

 public:
  Table() {}                                     //@ begin

  void fill(int top, int left, int bottom, int right, int value) {
    vector<pair<long long, int>> old;
    for (int row = top; row <= bottom; row++) {
      for (int column = left; column <= right; column++) {
        old.push_back({name(row, column), read(row, column)});   //@ cover
        cells[name(row, column)] = value;        //@ cover
      }
    }
    covered.push_back(old);                      //@ note
  }

  void undo() {
    if (covered.empty()) return;                 //@ undo
    for (auto& [cell, value] : covered.back()) cells[cell] = value;   //@ back
    covered.pop_back();
  }

  int read(int row, int column) {
    auto found = cells.find(name(row, column));   //@ read
    return found == cells.end() ? 0 : found->second;   //@ read
  }
};
`,
      },
    },
    {
      id: 'all-strokes',
      name: 'Keep the strokes and go through all of them',
      time: 'O(n · s)', space: 'O(s)', growth: false,
      cost: 'For n calls and s strokes. A stroke or an undo is a single step now, however large the rectangle is. Reading looks at each of the 500 strokes, so 10,000 readings take 5 million looks.',
      idea: [
        'Do not write into any cell. Note the five numbers of each stroke in a list.',
        'To read a cell, go through the list from the oldest stroke to the newest. Whenever one covers the cell, remember its value. The last one remembered is the answer, and it is 0 if there was none.',
        '`undo()` takes the last stroke off the list.',
      ],
      right: 'Going through the list does for one cell what the strokes would have done to it, in the same order. Each one that covers it replaces the number. Without the last stroke the list is the same as before it came.',
      use: 'For a few strokes this is hard to beat, and it also works if a stroke adds to the cells instead of covering them.',
      views: { table: { type: 'grid', look: 'table', label: 'upper left corner, only for you to see' }, strokes: { type: 'grid', look: 'table', label: 'list of strokes' } },
      *steps({ calls }) {
        const strokes = [], out = []
        yield { at: 'begin', say: 'The list of strokes is empty.', vars: {}, table: sheet(calls, strokes), strokes: notes(strokes) }
        for (const [verb, ...rest] of calls) {
          if (verb === 'fill') {
            strokes.push(rest)
            out.push(null)
            yield { at: 'fill', say: `Note the stroke with the ${rest[4]}. Nothing else happens, although it covers ${cells(area(rest))}.`, vars: {}, table: sheet(calls, strokes, { now: rest }), strokes: notes(strokes, { now: [strokes.length - 1] }) }
          } else if (verb === 'undo') {
            const last = strokes.pop()
            out.push(null)
            yield { at: ['undo', ...(last ? ['away'] : [])], say: last ? `\`undo()\`: take the stroke with the ${last[4]} off the list.` : '`undo()`: the list is empty, so nothing happens.', vars: {}, table: sheet(calls, strokes, last ? { pair: last } : {}), strokes: notes(strokes) }
          } else {
            const [row, column] = rest, mine = strokes.flatMap((s, i) => (covers(s, row, column) ? [i] : [])), value = mine.length ? strokes[mine.at(-1)][4] : 0
            out.push(value)
            yield { at: ['start', ...(mine.length ? ['cover'] : []), 'answer'], say: `\`read(${row}, ${column})\`: ${mine.length ? `${mine.length > 1 ? 'strokes' : 'stroke'} ${listed(mine.map((i) => i + 1))} ${mine.length > 1 ? 'cover' : 'covers'} the cell. ${mine.length > 1 ? `The last one is ${mine.at(-1) + 1}, so` : 'So'} the answer is ${value}.` : 'no stroke covers the cell, so it is still 0.'}`, vars: {}, table: sheet(calls, strokes, { good: [row, column, row, column] }), strokes: notes(strokes, { pair: mine.slice(0, -1), good: mine.slice(-1), gone: range(0, strokes.length).filter((i) => !mine.includes(i)) }) }
          }
        }
        return out
      },
      code: {
        python: `
class Table:
    def __init__(self):
        self.strokes = []                        #@ begin

    def fill(self, top, left, bottom, right, value):
        self.strokes.append((top, left, bottom, right, value))   #@ fill

    def undo(self):
        if self.strokes:                         #@ undo
            self.strokes.pop()                   #@ away

    def read(self, row, column):
        found = 0                                #@ start
        for top, left, bottom, right, value in self.strokes:
            if top <= row <= bottom and left <= column <= right:
                found = value                    #@ cover
        return found                             #@ answer
`,
        js: `
class Table {
  constructor() {
    this.strokes = [];                           //@ begin
  }
  fill(top, left, bottom, right, value) {
    this.strokes.push({ top, left, bottom, right, value });   //@ fill
  }
  undo() {
    this.strokes.pop();                          //@ undo away
  }
  read(row, column) {
    let found = 0;                               //@ start
    for (const s of this.strokes) {
      if (s.top <= row && row <= s.bottom && s.left <= column && column <= s.right) {
        found = s.value;                         //@ cover
      }
    }
    return found;                                //@ answer
  }
}
`,
        java: `
import java.util.*;

class Table {
  private final List<int[]> strokes = new ArrayList<>();   //@ begin

  void fill(int top, int left, int bottom, int right, int value) {
    strokes.add(new int[] {top, left, bottom, right, value});   //@ fill
  }

  void undo() {
    if (!strokes.isEmpty()) strokes.remove(strokes.size() - 1);   //@ undo away
  }

  int read(int row, int column) {
    int found = 0;                               //@ start
    for (int[] s : strokes) {
      if (s[0] <= row && row <= s[2] && s[1] <= column && column <= s[3]) {
        found = s[4];                            //@ cover
      }
    }
    return found;                                //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Table {
  struct Stroke { int top, left, bottom, right, value; };
  vector<Stroke> strokes;

 public:
  Table() {}                                     //@ begin

  void fill(int top, int left, int bottom, int right, int value) {
    strokes.push_back({top, left, bottom, right, value});   //@ fill
  }

  void undo() {
    if (!strokes.empty()) strokes.pop_back();    //@ undo away
  }

  int read(int row, int column) {
    int found = 0;                               //@ start
    for (auto& s : strokes) {
      if (s.top <= row && row <= s.bottom && s.left <= column && column <= s.right) {
        found = s.value;                         //@ cover
      }
    }
    return found;                                //@ answer
  }
};
`,
      },
    },
    {
      id: 'newest-first',
      name: 'Begin with the newest stroke and stop',
      time: 'O(n · s)', space: 'O(s)', growth: false,
      cost: 'For n calls and s strokes. If only the oldest stroke covers the cell, all 500 are looked at, 5 million looks in all. But if strokes are large, one of the newest mostly covers it, and two or three looks are enough.',
      idea: [
        'Keep the five numbers of each stroke in a list, as before. `undo()` takes the last one off.',
        'The newest stroke that covers a cell decides what is in it. So search from the end of the list, and return the value of the first one that fits.',
        'If you reach the beginning, no stroke covers the cell, and it is still 0.',
      ],
      right: 'All strokes that come later than the one found do not cover the cell, so they have not changed it. All earlier ones were covered by it. So its value is what stands in the cell.',
      use: 'Use it whenever there are few changes, or if changes are often taken back. Programs for drawing keep such a list for their undo button.',
      views: { table: { type: 'grid', look: 'table', label: 'upper left corner, only for you to see' }, strokes: { type: 'grid', look: 'table', label: 'list of strokes' } },
      *steps({ calls }) {
        const strokes = [], out = []
        yield { at: 'begin', say: 'The list of strokes is empty.', vars: {}, table: sheet(calls, strokes), strokes: notes(strokes) }
        for (const [verb, ...rest] of calls) {
          if (verb === 'fill') {
            strokes.push(rest)
            out.push(null)
            yield { at: 'fill', say: `Note the stroke with the ${rest[4]} at the end of the list. It is number ${strokes.length}.`, vars: {}, table: sheet(calls, strokes, { now: rest }), strokes: notes(strokes, { now: [strokes.length - 1] }) }
          } else if (verb === 'undo') {
            const last = strokes.pop()
            out.push(null)
            yield { at: ['undo', ...(last ? ['away'] : [])], say: last ? `\`undo()\`: take the stroke with the ${last[4]} off the list. What it covered was never lost.` : '`undo()`: the list is empty, so nothing happens.', vars: {}, table: sheet(calls, strokes, last ? { pair: last } : {}), strokes: notes(strokes) }
          } else {
            const [row, column] = rest, hit = strokes.findLastIndex((s) => covers(s, row, column)), past = range(hit + 1, strokes.length), value = hit < 0 ? 0 : strokes[hit][4]
            out.push(value)
            yield { at: ['look', hit < 0 ? 'none' : 'answer'], say: `\`read(${row}, ${column})\`: ${past.length ? `${past.length > 1 ? 'strokes' : 'stroke'} ${listed(past.map((i) => i + 1).reverse())} ${past.length > 1 ? 'do' : 'does'} not cover the cell. ` : ''}${hit < 0 ? `${past.length ? 'No' : 'no'} stroke is left, so it is 0.` : `${past.length ? `Stroke ${hit + 1} does` : `stroke ${hit + 1} covers the cell`}. Return its ${value}${hit > 0 ? ' and stop' : ''}.`}`, vars: {}, table: sheet(calls, strokes, { good: [row, column, row, column] }), strokes: notes(strokes, { bad: past, good: hit < 0 ? [] : [hit], gone: range(0, hit) }) }
          }
        }
        return out
      },
      code: {
        python: `
class Table:
    def __init__(self):
        self.strokes = []                        #@ begin

    def fill(self, top, left, bottom, right, value):
        self.strokes.append((top, left, bottom, right, value))   #@ fill

    def undo(self):
        if self.strokes:                         #@ undo
            self.strokes.pop()                   #@ away

    def read(self, row, column):
        for top, left, bottom, right, value in reversed(self.strokes):   #@ look
            if top <= row <= bottom and left <= column <= right:
                return value                     #@ answer
        return 0                                 #@ none
`,
        js: `
class Table {
  constructor() {
    this.strokes = [];                           //@ begin
  }
  fill(top, left, bottom, right, value) {
    this.strokes.push({ top, left, bottom, right, value });   //@ fill
  }
  undo() {
    this.strokes.pop();                          //@ undo away
  }
  read(row, column) {
    for (let i = this.strokes.length - 1; i >= 0; i--) {   //@ look
      const { top, left, bottom, right, value } = this.strokes[i];
      if (top <= row && row <= bottom && left <= column && column <= right) {
        return value;                            //@ answer
      }
    }
    return 0;                                    //@ none
  }
}
`,
        java: `
import java.util.*;

class Table {
  private final List<int[]> strokes = new ArrayList<>();   //@ begin

  void fill(int top, int left, int bottom, int right, int value) {
    strokes.add(new int[] {top, left, bottom, right, value});   //@ fill
  }

  void undo() {
    if (!strokes.isEmpty()) strokes.remove(strokes.size() - 1);   //@ undo away
  }

  int read(int row, int column) {
    for (int i = strokes.size() - 1; i >= 0; i--) {   //@ look
      int[] s = strokes.get(i);
      if (s[0] <= row && row <= s[2] && s[1] <= column && column <= s[3]) {
        return s[4];                             //@ answer
      }
    }
    return 0;                                    //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Table {
  struct Stroke { int top, left, bottom, right, value; };
  vector<Stroke> strokes;

 public:
  Table() {}                                     //@ begin

  void fill(int top, int left, int bottom, int right, int value) {
    strokes.push_back({top, left, bottom, right, value});   //@ fill
  }

  void undo() {
    if (!strokes.empty()) strokes.pop_back();    //@ undo away
  }

  int read(int row, int column) {
    for (int i = (int)strokes.size() - 1; i >= 0; i--) {   //@ look
      auto& s = strokes[i];
      if (s.top <= row && row <= s.bottom && s.left <= column && column <= s.right) {
        return s.value;                          //@ answer
      }
    }
    return 0;                                    //@ none
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Lets the oldest stroke win', js: flaw(['let i = this.strokes.length - 1; i >= 0; i--', 'let i = 0; i < this.strokes.length; i++']) },
    { name: 'Leaves out the last row and column', js: flaw(['row <= bottom', 'row < bottom'], ['column <= right', 'column < right']) },
    { name: 'Mixes up rows and columns', js: flaw(['top <= row && row <= bottom && left <= column && column <= right', 'top <= column && column <= bottom && left <= row && row <= right']) },
    { name: 'Looks through a stroke of 0', js: flaw(['column <= right) return', 'column <= right && value) return']) },
    { name: 'Takes back the first stroke', js: flaw(['this.strokes.pop()', 'this.strokes.shift()']) },
    { name: 'Remembers what it has read', js: flaw(['this.strokes = [];', 'this.strokes = []; this.known = new Map();'], ['fill(top, left, bottom, right, value) {', 'fill(top, left, bottom, right, value) { this.known.clear();'], ['read(row, column) {', "read(row, column) {\n    const name = row + ' ' + column;\n    if (!this.known.has(name)) this.known.set(name, this.search(row, column));\n    return this.known.get(name);\n  }\n  search(row, column) {"]) },
    { name: 'An undo too many eats the next stroke', js: flaw(['this.strokes = [];', 'this.strokes = []; this.count = 0;'], ['this.strokes.push([top, left, bottom, right, value]);', 'this.strokes[this.count++] = [top, left, bottom, right, value];'], ['this.strokes.pop();', 'this.count--;'], ['this.strokes.length - 1', 'this.count - 1']) },
  ],
  mistakes: [
    { title: 'Stopping at the first stroke in the list', text: 'The oldest stroke comes first in the list, but later ones cover it. Either go through the whole list and keep the last one that fits, or begin at the end.', wrong: 'Lets the oldest stroke win', shows: { calls: [['fill', 0, 0, 2, 2, 5], ['fill', 1, 1, 3, 3, 8], ['read', 1, 2]] } },
    { title: 'Leaving out the last row and column', text: '`bottom` and `right` belong to the stroke. In many languages a range ends one before its second number, so compare with “not larger than” here.', wrong: 'Leaves out the last row and column', shows: { calls: [['fill', 1, 1, 2, 4, 9], ['read', 2, 4], ['read', 1, 1]] } },
    { title: 'Testing the value with “if”', text: 'A stroke can write a 0, and that is an answer like any other. Ask whether the stroke covers the cell, not whether its value is something else than 0.', wrong: 'Looks through a stroke of 0', shows: { calls: [['fill', 0, 0, 3, 1, 6], ['fill', 2, 0, 2, 3, 0], ['read', 2, 1]] } },
    { title: 'Keeping answers over an undo', text: 'Somebody who stores what he has read to save time must throw that away when the table changes. An undo changes it as well, not only a new stroke.', wrong: 'Remembers what it has read', shows: { calls: [['fill', 1, 0, 1, 3, 2], ['read', 1, 1], ['undo'], ['read', 1, 1]] } },
  ],
  questions: [
    { q: 'May I throw away a stroke that is covered completely by later ones?', a: 'Not as long as there is an undo, because it can be seen again when the later ones are taken back. Without undo you may, and then the list often stays very short.' },
    { q: 'How would I add a `redo()`?', a: 'Put each stroke that is taken back onto a second list. `redo()` moves the last one from there to the first list again. A new stroke empties the second list, because what was taken back does not fit any more.' },
    { q: 'What if there were 200,000 strokes?', a: 'Then the list is too long for each reading. If there is no undo and all calls are known in advance, go through them from the back, or cut the table at the borders of the strokes, so that only 400,000 rows and columns are left.' },
    { q: 'Could I ask what stood in a cell after the third stroke?', a: 'Yes, and it costs nothing extra: begin the search at the third stroke instead of the last one. A list of changes knows every earlier state. Written cells only know the present one.' },
    { q: 'When is it better to fill the cells after all?', a: 'If the table is small and read very often. A picture on a screen has some million cells, and all are read many times a second. There each cell should hold its number.' },
  ],
  related: ['undo-and-redo', 'list-with-numbered-states', 'value-at-a-point-in-time', 'fill-a-range-with-one-value'],
}
