const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lineOf = ([kind, place]) => `${kind ? 'column' : 'row'} ${place}`
const cells = (k) => (k === 1 ? 'one cell' : `${k} cells`)
// The number of the strip on top of each cell after the strips `from` to `to` (without `to`), or null
function onTop(rows, columns, strips, from, to) {
  const top = range(0, rows).map(() => Array(columns).fill(null))
  for (let s = from; s < to; s++) {
    const [kind, place] = strips[s]
    if (kind) for (let r = 0; r < rows; r++) top[r][place] = s
    else top[place].fill(s)
  }
  return top
}
const where = (top, s) => top.flatMap((row, r) => row.flatMap((x, c) => (x === s ? [[r, c]] : [])))
const board = (top, tone = {}) => ({ rows: top, top: range(0, top[0].length), left: range(0, top.length).map(String), tone })

// The best way once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ order = 'let s = strips.length - 1; s >= 0; s--', skip = 'if (taken[kind].has(place)) continue;', full = 'free[kind]', less = 'free[1 - kind]--' }) => `
function visibleCells(rows, columns, strips) {
  const free = [columns, rows], taken = [new Set(), new Set()], visible = new Array(strips.length).fill(0);
  for (${order}) {
    const [kind, place] = strips[s];
    ${skip}
    taken[kind].add(place);
    visible[s] = Math.max(0, ${full});
    ${less};
  }
  return visible;
}
`

export default {
  rank: 29004,
  title: 'Rows and columns are painted over',
  known: ['reverse processing'],
  also: ['paint rows and columns', 'last operation wins', 'visible cells after painting lines'],
  level: 'easy',
  sections: ['matrices', 'hashing'],
  parts: { 'offline-methods': 'small-steps-first' },
  tags: ['simulation', 'matrix', 'hash set', 'counting'],
  topics: ['arrays', 'hash-tables'],
  about: 'Strips of coloured tape are stuck across a board, each over the ones before. How much of every strip can you still see?',

  task: [
    'A board has `rows` rows and `columns` columns of cells. Strips of coloured tape are stuck on it one after the other, and each covers a whole row or a whole column: `strips[s] = [0, r]` goes along row `r`, and `strips[s] = [1, c]` along column `c`. Both are counted from 0.',
    'A strip covers everything that lies under it, so each cell shows the strip that came last. The same row or column may get a new strip later.',
    'Return for each strip, in the given order, how many of its cells can be seen at the end.',
  ],
  call: {
    name: 'visibleCells',
    takes: {
      rows: { type: 'int', label: 'Rows', min: 1, max: 100000, most: 5 },
      columns: { type: 'int', label: 'Columns', min: 1, max: 100000, most: 6 },
      strips: { type: 'int[][]', label: 'Strips: 0 row or 1 column, place', min: 0, max: 99999, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'int[]',
    valid({ rows, columns, strips }) {
      if (strips.some((s) => s.length !== 2)) return 'Strips: each one has two numbers, such as [0, 2] for row 2.'
      if (strips.some(([kind]) => kind > 1)) return 'Strips: the first number is 0 for a row or 1 for a column.'
      const far = strips.find(([kind, place]) => place >= (kind ? columns : rows))
      if (far) return `Strips: there is no ${lineOf(far)}.`
    },
  },
  examples: [
    { in: { rows: 4, columns: 5, strips: [[0, 1], [1, 3], [0, 2], [1, 0], [0, 1]] }, out: [0, 2, 4, 3, 5], why: 'The last strip lies on top, so all 5 cells of row 1 show it. It hides strip 0 completely. Of column 0 the cell in row 1 is gone, which leaves 3. Row 2 has lost its cell in column 0. Column 3 is covered in rows 1 and 2, so 2 cells are left.' },
    { in: { rows: 2, columns: 2, strips: [[1, 1], [1, 0]] }, out: [2, 2], why: 'Two columns side by side do not touch each other.' },
  ],
  limits: [
    { is: 'Up to 100,000 rows and 100,000 columns', so: 'The board has up to 10 billion cells. Do not build it, count only.' },
    { is: '1 to 100,000 strips', so: 'Comparing each strip with all later ones takes up to 5 billion steps.' },
  ],
  hints: [
    'Which strip is easy to answer at once, because nothing can lie on top of it?',
    'Go on with the one before it. Its cells can be hidden only by strips that you know already. Which of them cross it, and what if one lies in the same row?',
  ],
  asks: {
    views: { board: { type: 'grid', look: 'board', label: 'number of the strip on top' }, visible: { type: 'row', label: 'cells of each strip that can be seen' } },
    *steps({ rows, columns, strips }) {
      const none = strips.map(() => null)
      yield { say: `An empty board with ${rows} ${rows === 1 ? 'row' : 'rows'} and ${columns} ${columns === 1 ? 'column' : 'columns'}.`, board: board(onTop(rows, columns, strips, 0, 0)), visible: { cells: none } }
      for (let s = 0; s < Math.min(strips.length, 7); s++) {
        const top = onTop(rows, columns, strips, 0, s + 1)
        yield { say: `Strip ${s} goes over ${lineOf(strips[s])}.`, board: board(top, { now: where(top, s) }), visible: { cells: none } }
      }
      const top = onTop(rows, columns, strips, 0, strips.length)
      yield { say: 'Count for each strip where its number can still be seen.', board: board(top), visible: { cells: strips.map((_, s) => where(top, s).length), tone: { good: range(0, strips.length) } } }
    },
  },
  hidden: [
    { name: 'A single strip', in: { rows: 5, columns: 1, strips: [[1, 0]] }, breaks: 'Mixing up the lengths. A strip along a column is as long as there are rows, here 5.', catches: ['Mixes up rows and columns'] },
    { name: 'A single cell', in: { rows: 1, columns: 1, strips: [[1, 0], [0, 0]] }, breaks: 'Counting the crossing for both strips. There is only one cell, and only the later strip can be seen in it.', catches: ['Counts crossings for both strips'] },
    { name: 'The same row three times', in: { rows: 3, columns: 4, strips: [[0, 2], [0, 2], [0, 2]] }, breaks: 'Giving each strip its cells although a later one lies in the same row. The first two are hidden completely.', catches: ['Forgets that a line can come twice'] },
    { name: 'One column, two strips, one row', in: { rows: 3, columns: 4, strips: [[0, 1], [1, 2], [1, 2]] }, breaks: 'Taking two cells from the row, one for each strip. Both lie in the same column, so only one cell is hidden.', catches: ['Forgets that a line can come twice'] },
    { name: 'More columns than rows', in: { rows: 2, columns: 6, strips: [[1, 5], [0, 0]] }, breaks: 'Mixing up the lengths. A strip along a row is as long as there are columns, here 6.', catches: ['Mixes up rows and columns'] },
    { name: 'A row under every column', in: { rows: 3, columns: 3, strips: [[0, 0], [1, 1], [1, 0], [1, 2]] }, breaks: 'Going from the first strip to the last. The row is hidden at the end, although it came first.', catches: ['Goes from the first to the last'] },
    { name: 'Largest size, every line once', size: 100000, make: (r, n) => { const half = n >> 1; return { rows: half, columns: n - half, strips: r.shuffle(range(0, n).map((i) => (i < half ? [0, i] : [1, i - half]))) } }, breaks: 'Comparing each strip with all later ones. No line comes twice here, so none of the walks ends early.', catches: ['all-later-strips', 'Counts crossings for both strips'] },
    { name: 'Largest size, rows before columns', size: 100000, make: (r, n) => { const half = n >> 1; return { rows: half, columns: n, strips: range(0, 2 * half).map((i) => (i < half ? [0, i] : [1, i - half])) } }, want: ({ rows, columns, strips }) => strips.map(([kind]) => (kind ? rows : columns - rows)), breaks: 'Comparing each strip with all later ones. All rows come first, and each of them is crossed by the same 50,000 columns.', catches: ['all-later-strips', 'Goes from the first to the last'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Building the board: it would have 10 billion cells. A third of the strips share their line with a later one.', catches: ['all-later-strips', 'Forgets that a line can come twice', 'Goes from the first to the last'] },
  ],
  random(r, size) {
    const rows = size ?? r.int(1, 5), columns = size ?? r.int(1, 6)
    return { rows, columns, strips: r.list(size ?? r.int(1, 8), () => { const kind = r.int(0, 1); return [kind, r.int(0, (kind ? columns : rows) - 1)] }) }
  },
  worst: (n) => ({ rows: n, columns: n, strips: range(0, n).map((i) => [i % 2, i >> 1]) }),

  approaches: [
    {
      id: 'all-later-strips',
      name: 'Compare each strip with all later ones',
      time: 'O(m²)', space: 'O(r + c)', growth: false,
      cost: 'Each of the m strips looks at every strip that came after it. With 100,000 strips that is up to 5 billion steps.',
      idea: [
        'Take a strip and walk through all later ones. If one of them lies in the same row or column, nothing of this strip is left.',
        'A later strip that crosses it hides one cell. But two strips in the same column hide the same cell, so note for each crossing line whether it has been counted.',
      ],
      right: 'A cell of the strip is hidden exactly if a later strip goes through it. That is either one in the same line, which hides all, or one in the crossing line of this cell. Each crossing line is counted once.',
      use: 'For a few strips, or if only one of them matters.',
      views: { board: { type: 'grid', look: 'board', label: 'this strip and the later ones' }, visible: { type: 'row', label: 'cells of each strip that can be seen' } },
      *steps({ rows, columns, strips }) {
        const m = strips.length, visible = Array(m).fill(null)
        yield { at: 'begin', say: 'Look at one strip after the other, and only at what came after it.', vars: {}, board: board(onTop(rows, columns, strips, 0, 0)), visible: { cells: [...visible] } }
        for (let s = 0; s < m; s++) {
          const top = onTop(rows, columns, strips, s, m), left = where(top, s), [kind, place] = strips[s]
          const same = range(s + 1, m).find((t) => strips[t][0] === kind && strips[t][1] === place), length = kind ? rows : columns
          visible[s] = left.length
          const hidden = length - left.length
          yield { at: same === undefined ? ['length', 'cross', 'note'] : ['length', 'same', 'note'], say: `Strip ${s}, ${lineOf(strips[s])}. ${same !== undefined ? `Strip ${same} lies in the same line, so nothing of it can be seen.` : hidden ? `Later strips cross it in ${cells(hidden)}, so ${length} − ${hidden} = ${left.length}.` : `Nothing crosses it later, so all ${length} can be seen.`}`, vars: { s, kind, place }, board: board(top, { now: left }), visible: { cells: [...visible], tone: { now: [s] } } }
        }
        yield { at: 'end', say: 'Every strip has been compared with the later ones.', vars: {}, board: board(onTop(rows, columns, strips, 0, m)), visible: { cells: [...visible], tone: { good: range(0, m) } } }
        return visible
      },
      code: {
        python: `
def visible_cells(rows, columns, strips):
    visible = []                                      #@ begin
    for s, (kind, place) in enumerate(strips):
        left, crossed = rows if kind else columns, set()  #@ length
        for other, line in strips[s + 1:]:
            if other != kind:                         #@ cross
                crossed.add(line)                     #@ cross
            elif line == place:
                left = 0                              #@ same
                break                                 #@ same
        visible.append(max(0, left - len(crossed)))   #@ note
    return visible                                    #@ end
`,
        js: `
function visibleCells(rows, columns, strips) {
  const crossed = new Int32Array(Math.max(rows, columns)).fill(-1);  //@ begin
  return strips.map(([kind, place], s) => {           //@ end
    let left = kind ? rows : columns;                 //@ length
    for (let t = s + 1; t < strips.length; t++) {
      const [other, line] = strips[t];
      if (other === kind && line === place) return 0; //@ same
      if (other === kind || crossed[line] === s) continue;
      crossed[line] = s;                              //@ cross
      left--;                                         //@ cross
    }
    return left;                                      //@ note
  });
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] visibleCells(int rows, int columns, int[][] strips) {
    int[] visible = new int[strips.length];           //@ begin
    int[] crossed = new int[Math.max(rows, columns)]; //@ begin
    Arrays.fill(crossed, -1);                         //@ begin
    for (int s = 0; s < strips.length; s++) {
      int kind = strips[s][0], place = strips[s][1], left = kind == 1 ? rows : columns;  //@ length
      for (int t = s + 1; t < strips.length; t++) {
        int line = strips[t][1];
        if (strips[t][0] != kind) {
          if (crossed[line] != s) left--;             //@ cross
          crossed[line] = s;                          //@ cross
        } else if (line == place) {
          left = 0;                                   //@ same
          break;                                      //@ same
        }
      }
      visible[s] = left;                              //@ note
    }
    return visible;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> visibleCells(int rows, int columns, const vector<vector<int>>& strips) {
  vector<int> visible, crossed(max(rows, columns), -1);  //@ begin
  for (int s = 0; s < (int)strips.size(); s++) {
    int kind = strips[s][0], place = strips[s][1], left = kind ? rows : columns;  //@ length
    for (size_t t = s + 1; t < strips.size(); t++) {
      int line = strips[t][1];
      if (strips[t][0] != kind) {
        if (crossed[line] != s) left--;               //@ cross
        crossed[line] = s;                            //@ cross
      } else if (line == place) {
        left = 0;                                     //@ same
        break;                                        //@ same
      }
    }
    visible.push_back(left);                          //@ note
  }
  return visible;                                     //@ end
}
`,
      },
    },
    {
      id: 'from-the-last-strip',
      name: 'Go from the last strip to the first',
      time: 'O(m + r + c)', space: 'O(r + c)', growth: false,
      cost: 'Each of the m strips is looked at once. For that it asks one list whether its line is taken, and reads one number.',
      idea: [
        'Go from the last strip to the first and look at each one as if it were slid in under the others. Then you see of it what is still free, and later on nothing covers it any more.',
        'If its line is taken already, nothing of it can be seen. Otherwise a row shows one cell for each column that is still free, and a column one for each free row.',
        'So two numbers are enough: how many rows and how many columns are free. A new row takes one cell from every column that follows, and the other way round.',
      ],
      right: 'A cell shows the strip that came last, and going backwards this is the first one that reaches it. So a strip gets exactly the cells of its line that are in no crossing line taken before. That is the number of free crossing lines.',
      use: 'Always when the last one wins. Backwards nothing is overwritten, so each cell is counted once.',
      views: { board: { type: 'grid', look: 'board', label: 'strips from the last one on' }, visible: { type: 'row', label: 'cells of each strip that can be seen' } },
      *steps({ rows, columns, strips }) {
        const m = strips.length, visible = Array(m).fill(null), taken = [new Set(), new Set()]
        let freeRows = rows, freeColumns = columns
        yield { at: 'begin', say: `Nothing is taken yet: ${rows} free ${rows === 1 ? 'row' : 'rows'} and ${columns} free ${columns === 1 ? 'column' : 'columns'}.`, vars: { freeRows, freeColumns }, board: board(onTop(rows, columns, strips, 0, 0)), visible: { cells: [...visible] } }
        for (let s = m - 1; s >= 0; s--) {
          const [kind, place] = strips[s], top = onTop(rows, columns, strips, s, m)
          if (taken[kind].has(place)) {
            visible[s] = 0
            yield { at: 'skip', say: `Strip ${s}: ${lineOf(strips[s])} is taken already, so nothing of it can be seen.`, vars: { s, freeRows, freeColumns }, board: board(top), visible: { cells: [...visible], tone: { bad: [s] } } }
            continue
          }
          taken[kind].add(place)
          visible[s] = kind ? freeRows : freeColumns
          if (kind) freeColumns--
          else freeRows--
          yield { at: kind ? ['take', 'column'] : ['take', 'row'], say: `Strip ${s}, ${lineOf(strips[s])}, shows ${cells(visible[s])}, one for each free ${kind ? 'row' : 'column'}. Now ${kind ? freeColumns : freeRows} ${kind ? (freeColumns === 1 ? 'column is' : 'columns are') : freeRows === 1 ? 'row is' : 'rows are'} free.`, vars: { s, freeRows, freeColumns }, board: board(top, { now: where(top, s) }), visible: { cells: [...visible], tone: { now: [s] } } }
        }
        yield { at: 'end', say: 'All strips are in, and nothing was ever covered.', vars: {}, board: board(onTop(rows, columns, strips, 0, m)), visible: { cells: [...visible], tone: { good: range(0, m) } } }
        return visible
      },
      code: {
        python: `
def visible_cells(rows, columns, strips):
    visible, taken = [0] * len(strips), set()         #@ begin
    free_rows, free_columns = rows, columns           #@ begin
    for s in range(len(strips) - 1, -1, -1):
        kind, place = strips[s]
        if (kind, place) in taken:                    #@ skip
            continue                                  #@ skip
        taken.add((kind, place))                      #@ take
        if kind == 0:
            visible[s] = free_columns                 #@ row
            free_rows -= 1                            #@ row
        else:
            visible[s] = free_rows                    #@ column
            free_columns -= 1                         #@ column
    return visible                                    #@ end
`,
        js: `
function visibleCells(rows, columns, strips) {
  const taken = [new Set(), new Set()], visible = new Array(strips.length).fill(0);  //@ begin
  let freeRows = rows, freeColumns = columns;         //@ begin
  for (let s = strips.length - 1; s >= 0; s--) {
    const [kind, place] = strips[s];
    if (taken[kind].has(place)) continue;             //@ skip
    taken[kind].add(place);                           //@ take
    if (kind === 0) {
      visible[s] = freeColumns;                       //@ row
      freeRows--;                                     //@ row
    } else {
      visible[s] = freeRows;                          //@ column
      freeColumns--;                                  //@ column
    }
  }
  return visible;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] visibleCells(int rows, int columns, int[][] strips) {
    boolean[][] taken = {new boolean[rows], new boolean[columns]};  //@ begin
    int[] visible = new int[strips.length];           //@ begin
    int freeRows = rows, freeColumns = columns;       //@ begin
    for (int s = strips.length - 1; s >= 0; s--) {
      int kind = strips[s][0], place = strips[s][1];
      if (taken[kind][place]) continue;               //@ skip
      taken[kind][place] = true;                      //@ take
      if (kind == 0) {
        visible[s] = freeColumns;                     //@ row
        freeRows--;                                   //@ row
      } else {
        visible[s] = freeRows;                        //@ column
        freeColumns--;                                //@ column
      }
    }
    return visible;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> visibleCells(int rows, int columns, const vector<vector<int>>& strips) {
  vector<vector<char>> taken{vector<char>(rows), vector<char>(columns)};  //@ begin
  vector<int> visible(strips.size());                 //@ begin
  int freeRows = rows, freeColumns = columns;         //@ begin
  for (int s = (int)strips.size() - 1; s >= 0; s--) {
    int kind = strips[s][0], place = strips[s][1];
    if (taken[kind][place]) continue;                 //@ skip
    taken[kind][place] = 1;                           //@ take
    if (kind == 0) {
      visible[s] = freeColumns;                       //@ row
      freeRows--;                                     //@ row
    } else {
      visible[s] = freeRows;                          //@ column
      freeColumns--;                                  //@ column
    }
  }
  return visible;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Forgets that a line can come twice', js: slip({ skip: '' }) },
    { name: 'Counts crossings for both strips', js: slip({ less: '' }) },
    { name: 'Goes from the first to the last', js: slip({ order: 'let s = 0; s < strips.length; s++' }) },
    { name: 'Mixes up rows and columns', js: slip({ full: 'free[1 - kind]', less: 'free[kind]--' }) },
  ],
  mistakes: [
    { title: 'The same line twice', text: 'Two strips in one row: the later one hides the other completely. And for the columns it counts only once, because both lie in the same row.', wrong: 'Forgets that a line can come twice', shows: { rows: 2, columns: 3, strips: [[0, 0], [1, 1], [0, 0]] } },
    { title: 'Crossings for both', text: 'Where a row and a column cross there is a single cell. Only the strip that came later can be seen there, so the other one has a cell less.', wrong: 'Counts crossings for both strips', shows: { rows: 2, columns: 2, strips: [[0, 1], [1, 0]] } },
    { title: 'From the front', text: 'Going forwards you would have to take cells away from earlier strips again and again. Backwards each strip gets its final number at once.', wrong: 'Goes from the first to the last', shows: { rows: 3, columns: 2, strips: [[1, 1], [0, 2]] } },
    { title: 'Building the board', text: 'With 100,000 rows and columns the board has 10 billion cells. The strips are few compared with that, and two counters tell the same.' },
  ],
  questions: [
    { q: 'How many cells stay without tape?', a: 'The free rows times the free columns at the end. A cell is free only if neither its row nor its column ever got a strip. This product can need 64 bits.' },
    { q: 'What if the strips have colours, and I want the cells of each colour?', a: 'Add up the numbers of all strips with the same colour. The walk stays the same.' },
    { q: 'What if a strip covers only a part of a row?', a: 'Then one number for the free columns is not enough, because it matters which ones are free. For one row there is a neat answer: pointers that lead to the next free cell.' },
  ],
  related: ['last-colour-after-many-strokes', 'play-a-list-of-changes-backwards', 'clear-rows-and-columns-with-a-zero'],
}
