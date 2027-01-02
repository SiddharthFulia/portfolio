const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const cellsOf = (x, width) => range(0, width).filter((i) => (x >> i) & 1)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const named = (xs) => (xs.length ? `${xs.length > 1 ? 'cells' : 'cell'} ${spoken(xs)}` : 'no cell')
// A row as it is drawn: b filled from below, s a standing stone, numbers the lying stones
const drawn = (width, below, standing, lying = []) => range(0, width).map((i) => { const b = (below >> i) & 1, s = (standing >> i) & 1, stone = lying.findIndex((c) => i === c || i === c + 1); return b && s ? 'b+s' : b ? 'b' : s ? 's' : stone >= 0 ? stone + 1 : '' })
const firstAlone = (width, taken) => { for (let i = 0; i < width; i++) { if ((taken >> i) & 1) continue; if (i + 1 < width && !((taken >> (i + 1)) & 1)) i++; else return i } return -1 }
const ROW = { type: 'row', label: 'b: from below, s: stands, numbers: lying stones' }
const ANSWER = { type: 'row', label: 'answers', index: false }
const told = (list) => list.map((x) => (x ? 'yes' : 'no'))
// A question that works, built out of stones
const working = (r, width) => { let below = 0, standing = 0; for (let i = 0; i < width; i++) { const what = r.int(0, 3); if (what < 2 && i + 1 < width) i++; else if (what === 2) below += 2 ** i; else standing += 2 ** i } return [below, standing] }

export default {
  rank: 21013,
  title: 'Can these two rows follow each other',
  known: ['broken profile transition'],
  also: ['domino tiling, one row', 'compatible bitmasks', 'gaps of even length in a mask'],
  level: 'easy',
  sections: ['bits'],
  parts: { 'dp-advanced': 'bitmask-dp', bits: 'bitmasks' },
  tags: ['bitmask', 'bit tricks'],
  topics: [],
  about: 'Some cells of a row in a wall are filled by standing stones. Can the rest be filled with lying stones, without a gap?',

  task: [
    'A wall is built from stones that are twice as long as they are wide. A lying stone fills two neighbouring cells of a row. A standing stone fills a cell of its row and the cell right above it in the next row.',
    'Look at a single row with `width` cells, counted from 0. Each entry `[below, standing]` of `rows` is a question of its own. `below` says which cells are filled already by stones that stand in the row below, and `standing` in which cells a stone stands that reaches into the next row. In both numbers bit `i` belongs to cell `i`, so 5 = 1 + 4 means cells 0 and 2.',
    'All other cells have to be filled with lying stones. Return for each question whether that works. If a cell is in both numbers, it would be filled twice, and that does not work either.',
  ],
  call: {
    name: 'rowsThatWork',
    takes: {
      width: { type: 'int', label: 'Cells in the row', min: 1, max: 30, most: 8 },
      rows: { type: 'int[][]', label: 'Questions (below, standing)', min: 0, max: 1073741823, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'bool[]',
    valid({ width, rows }) {
      if (rows.some((row) => row.length !== 2)) return 'Each question needs two numbers, such as [1, 8].'
      const far = rows.flat().find((x) => x >= 2 ** width)
      if (far !== undefined) return `With ${width} ${width === 1 ? 'cell' : 'cells'} the numbers go up to ${2 ** width - 1}, and ${far} is larger.`
    },
  },
  examples: [
    { in: { width: 6, rows: [[1, 8], [2, 8], [3, 1]] }, out: [true, false, false], why: 'First question: cells 0 and 3 are filled, and two lying stones fit into 1, 2 and 4, 5. In the second one cell 0 is alone. In the third one cell 0 would be filled twice.' },
    { in: { width: 3, rows: [[0, 0], [1, 0], [2, 0], [0, 4]] }, out: [false, true, false, true], why: 'Three free cells are one too many. With cell 0 or cell 2 filled, the other two lie side by side. With cell 1 filled, they do not.' },
    { in: { width: 1, rows: [[0, 0], [1, 0], [0, 1], [1, 1]] }, out: [false, true, true, false], why: 'A single cell has to be filled exactly once, and no lying stone fits in.' },
  ],
  limits: [
    { is: '1 to 30 cells', so: 'A whole row fits into one int, one bit for each cell.' },
    { is: '1 to 50,000 questions', so: 'Going once along the row for each question is 1.5 million steps.' },
  ],
  hints: [
    'Which cells are left for lying stones? All that are in neither of the two numbers. First make sure that no cell is in both.',
    'Look at the first free cell from the left. Nothing else can fill it but a lying stone that reaches to the right. So there is never a choice.',
  ],
  asks: {
    views: { row: ROW },
    *steps({ width, rows }) {
      const [[a, b], [c, d], [e, f]] = rows
      yield { say: `A row with ${width} cells. From below cell 0 is filled, and in cell 3 stands a stone.`, row: { cells: drawn(width, a, b), tone: { now: [0], pair: [3] } } }
      yield { say: 'Two lying stones fill cells 1, 2 and 4, 5. Nothing is left open, so the first answer is yes.', row: { cells: drawn(width, a, b, [1, 4]), tone: { good: [1, 2, 4, 5] } } }
      yield { say: 'Second question: cells 1 and 3 are filled. Four cells are free, but 0 and 2 have no free neighbour. No.', row: { cells: drawn(width, c, d), tone: { bad: [0, 2] } } }
      yield { say: 'Third question: cell 0 is filled from below, and a stone is to stand there as well. No.', row: { cells: drawn(width, e, f), tone: { bad: [0] } } }
      yield { say: 'Each question is about the same row, but they have nothing to do with each other. Return yes, no, no.', row: { cells: drawn(width, a, b, [1, 4]) } }
    },
  },
  hidden: [
    { name: 'All cells free', in: { width: 8, rows: [[0, 0]] }, breaks: 'Taking 0 for “nothing to do”. Four lying stones fill this row.' },
    { name: 'All cells filled', in: { width: 5, rows: [[31, 0], [0, 31], [21, 10], [21, 14]] }, breaks: 'A row without free cells. It works if each cell is filled once, and the last question fills one of them twice.', catches: ['Does not mind a cell that is filled twice'] },
    { name: 'One cell left at the end', in: { width: 7, rows: [[0, 0], [1, 8], [64, 0]] }, breaks: 'Checking a stretch of free cells only when a filled one follows. Here the row ends first.', catches: ['Forgets the stretch at the end of the row'] },
    { name: 'Even stretches at odd places', in: { width: 6, rows: [[1, 32], [33, 0], [1, 2]] }, breaks: 'Expecting lying stones only in cells 0 and 1, 2 and 3, 4 and 5. They may begin anywhere.', catches: ['Lays stones only from even cells'] },
    { name: 'An even number, but all alone', in: { width: 8, rows: [[85, 0], [0, 170], [17, 68], [34, 0]] }, breaks: 'Counting the free cells. Four of them are free in the first question, and no two are neighbours.', catches: ['Counts the free cells'] },
    { name: 'Thirty cells', in: { width: 30, rows: [[0, 0], [536870912, 1], [536870912, 0], [1073741823, 1]] }, breaks: 'The highest bit. Cell 29 is the last one, and nothing may be read behind it.', catches: ['Does not mind a cell that is filled twice'] },
    { name: 'Most questions, all cells free', size: 50000, make: (r, n) => ({ width: 30, rows: range(0, n).map(() => [0, 0]) }), want: ({ rows }) => rows.map(() => true), breaks: 'Trying out ways to lay the stones. There is only one, and it is found from left to right.' },
    { name: 'Most questions, by chance', size: 50000, make: 'random', breaks: 'All mistakes at once: rows that work, and others in which one or two cells were changed.', catches: ['Counts the free cells', 'Does not mind a cell that is filled twice', 'Lays stones only from even cells'] },
  ],
  random(r, n) {
    const width = n ? 30 : r.int(1, 8)
    return { width, rows: r.list(n || r.int(1, 4), () => { const row = working(r, width); for (let k = r.int(0, 2); k; k--) { const i = r.int(0, 1), bit = 2 ** r.int(0, width - 1); row[i] += Math.floor(row[i] / bit) % 2 ? -bit : bit } return row }) }
  },
  worst: (n) => ({ width: 30, rows: range(0, n).map(() => [0, 0]) }),

  approaches: [
    {
      id: 'from-left-to-right',
      name: 'Lay the stones from left to right',
      time: 'O(q · w)', space: 'O(1)',
      growth: false,
      cost: 'q is the number of questions and w the width. Each question goes once along the row, at most 30 cells. Besides the answers nothing is kept.',
      idea: [
        'If a cell is in both numbers, the answer is no at once.',
        'Otherwise go through the cells from the left. Step over a filled one. At a free one a lying stone has to begin, so the next cell has to be free as well, and both are done. If it is filled, or if the row ends there, the answer is no.',
      ],
      right: 'The first free cell has no free cell on its left. So the only stone that can fill it reaches to the right. As each stone is forced, a row that fails here fails in any case.',
      use: 'This is the check inside a large method: to count all ways to build a wall, one asks it for each pair of fillings of two neighbouring rows.',
      views: { row: ROW, answers: ANSWER },
      *steps({ width, rows }) {
        const answer = []
        for (const [q, [below, standing]] of rows.entries()) {
          const both = cellsOf(below & standing, width), taken = below | standing, lying = []
          const head = `Question ${q + 1}: from below ${named(cellsOf(below, width))}, standing ${named(cellsOf(standing, width))}.`
          if (both.length) {
            answer.push(false)
            yield { at: ['twice', 'answer'], say: `${head} ${named(both).replace('c', 'C')} would be filled twice. No.`, vars: {}, row: { cells: drawn(width, below, standing), tone: { bad: both } }, answers: { cells: told(answer), tone: { now: [q] } } }
            continue
          }
          yield { at: 'twice', say: `${head} No cell is in both.`, vars: {}, row: { cells: drawn(width, below, standing), tone: { kept: cellsOf(taken, width) } }, answers: { cells: answer.length ? told(answer) : ['-'] } }
          let cell = 0, fits = true
          while (fits && cell < width) {
            const from = cell
            while (cell < width && (taken >> cell) & 1) cell++
            const over = cell > from ? ['taken'] : [], skipped = over.length ? `Step over ${named(range(from, cell))}. ` : ''
            if (cell === width) { yield { at: over, say: `${skipped}The row ends here.`, vars: { cell }, row: { cells: drawn(width, below, standing, lying), tone: { kept: range(from, cell) } } }; break }
            if (cell + 1 < width && !((taken >> (cell + 1)) & 1)) {
              lying.push(cell)
              yield { at: [...over, 'lay'], say: `${skipped}Cell ${cell} is free, and so is ${cell + 1}. A lying stone fills both.`, vars: { cell }, row: { cells: drawn(width, below, standing, lying), tone: { now: [cell, cell + 1] } } }
              cell += 2
            } else {
              fits = false
              yield { at: [...over, 'alone'], say: `${skipped}Cell ${cell} is free, but ${cell + 1 < width ? `${cell + 1} is filled` : 'the row ends behind it'}. Nothing can fill it.`, vars: { cell }, row: { cells: drawn(width, below, standing, lying), tone: { bad: [cell] } } }
            }
          }
          answer.push(fits)
          yield { at: 'answer', say: fits ? 'Every cell is filled. Yes.' : 'So this row does not work. No.', vars: {}, answers: { cells: told(answer), tone: { now: [q] } } }
        }
        yield { at: 'end', say: `Return ${told(answer).join(', ')}.`, vars: {}, answers: { cells: told(answer), tone: { good: answer.flatMap((x, i) => (x ? [i] : [])), bad: answer.flatMap((x, i) => (x ? [] : [i])) } } }
        return answer
      },
      code: {
        python: `
def rows_that_work(width, rows):
    answer = []
    for below, standing in rows:
        fits = (below & standing) == 0         #@ twice
        taken = below | standing
        cell = 0
        while fits and cell < width:
            if taken >> cell & 1:
                cell += 1                      #@ taken
            elif cell + 1 < width and not taken >> (cell + 1) & 1:
                cell += 2                      #@ lay
            else:
                fits = False                   #@ alone
        answer.append(fits)                    #@ answer
    return answer                              #@ end
`,
        js: `
function rowsThatWork(width, rows) {
  const answer = [];
  for (const [below, standing] of rows) {
    const taken = below | standing;
    let fits = (below & standing) === 0;       //@ twice
    let cell = 0;
    while (fits && cell < width) {
      if ((taken >> cell) & 1) {
        cell++;                                //@ taken
      } else if (cell + 1 < width && !((taken >> (cell + 1)) & 1)) {
        cell += 2;                             //@ lay
      } else {
        fits = false;                          //@ alone
      }
    }
    answer.push(fits);                         //@ answer
  }
  return answer;                               //@ end
}
`,
        java: `
class Solution {
  static boolean[] rowsThatWork(int width, int[][] rows) {
    boolean[] answer = new boolean[rows.length];
    for (int q = 0; q < rows.length; q++) {
      int below = rows[q][0], standing = rows[q][1], taken = below | standing, cell = 0;
      boolean fits = (below & standing) == 0;  //@ twice
      while (fits && cell < width) {
        if ((taken >> cell & 1) == 1) {
          cell++;                              //@ taken
        } else if (cell + 1 < width && (taken >> (cell + 1) & 1) == 0) {
          cell += 2;                           //@ lay
        } else {
          fits = false;                        //@ alone
        }
      }
      answer[q] = fits;                        //@ answer
    }
    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> rowsThatWork(int width, vector<vector<int>>& rows) {
  vector<bool> answer;
  for (auto& row : rows) {
    int below = row[0], standing = row[1], taken = below | standing, cell = 0;
    bool fits = (below & standing) == 0;       //@ twice
    while (fits && cell < width) {
      if (taken >> cell & 1) {
        cell++;                                //@ taken
      } else if (cell + 1 < width && !(taken >> (cell + 1) & 1)) {
        cell += 2;                             //@ lay
      } else {
        fits = false;                          //@ alone
      }
    }
    answer.push_back(fits);                    //@ answer
  }
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'lowest-free-bit',
      name: 'Take the lowest free bit and its neighbour',
      time: 'O(q · w)', space: 'O(1)',
      growth: false,
      cost: 'q is the number of questions and w the width. Each round removes two free cells, so there are at most 15 rounds for a question, and none at all for a row that is full.',
      idea: [
        'Write the free cells as one number as well: all cells of the row, without those of `below` and `standing`.',
        '`free & -free` is the lowest bit that is set, so the first free cell. Its neighbour is the same bit, moved by one place. If this one is free too, remove both. If not, the answer is no.',
        'When `free` has become 0, every cell is filled.',
      ],
      right: 'It lays the same forced stones as the way from left to right. Only the steps over filled cells are left out, because the lowest free bit is found at once.',
      use: 'When the same check runs for millions of rows, and wherever a set of places is kept as the bits of a number.',
      views: { bits: { type: 'row', label: 'free cells: 1' }, answers: ANSWER },
      *steps({ width, rows }) {
        const answer = []
        for (const [q, [below, standing]] of rows.entries()) {
          const both = cellsOf(below & standing, width)
          let free = (2 ** width - 1) & ~(below | standing), fits = !both.length
          const bits = (tone) => ({ cells: range(0, width).map((i) => (free >> i) & 1), tone })
          yield { at: ['free'], say: `Question ${q + 1}: ${free ? `${named(cellsOf(free, width))} ${cellsOf(free, width).length > 1 ? 'are' : 'is'} free, as a number ${free}.` : 'no cell is free.'}${both.length ? ` But ${named(both)} ${both.length > 1 ? 'are' : 'is'} in both numbers.` : ''}`, vars: { free }, bits: bits({ pair: cellsOf(free, width), bad: both }), answers: { cells: answer.length ? told(answer) : ['-'] } }
          while (fits && free) {
            const low = free & -free, i = Math.log2(low)
            if (free & (low << 1)) {
              free -= 3 * low
              yield { at: ['low', 'pair'], say: `The lowest free bit is ${low}, cell ${i}. ${2 * low} is free as well, so both go out. ${free} ${free ? 'is left' : 'is left, nothing more to fill'}.`, vars: { free, low }, bits: bits({ now: [i, i + 1] }) }
            } else {
              fits = false
              yield { at: ['low', 'alone'], say: `The lowest free bit is ${low}, cell ${i}. ${i + 1 < width ? `${2 * low} is not free` : 'Behind it the row ends'}, so this cell stays open.`, vars: { free, low }, bits: bits({ bad: [i] }) }
            }
          }
          answer.push(fits)
          yield { at: 'answer', say: fits ? 'Nothing is free any more. Yes.' : both.length ? 'A cell cannot be filled twice. No.' : 'This row does not work. No.', vars: { free }, answers: { cells: told(answer), tone: { now: [q] } } }
        }
        yield { at: 'end', say: `Return ${told(answer).join(', ')}.`, vars: {}, answers: { cells: told(answer), tone: { good: answer.flatMap((x, i) => (x ? [i] : [])), bad: answer.flatMap((x, i) => (x ? [] : [i])) } } }
        return answer
      },
      code: {
        python: `
def rows_that_work(width, rows):
    everything = (1 << width) - 1
    answer = []
    for below, standing in rows:
        fits = (below & standing) == 0
        free = everything & ~(below | standing)   #@ free
        while fits and free:
            low = free & -free                 #@ low
            if free & (low << 1):
                free -= 3 * low                #@ pair
            else:
                fits = False                   #@ alone
        answer.append(fits)                    #@ answer
    return answer                              #@ end
`,
        js: `
function rowsThatWork(width, rows) {
  const all = (1 << width) - 1, answer = [];
  for (const [below, standing] of rows) {
    let fits = (below & standing) === 0;
    let free = all & ~(below | standing);      //@ free
    while (fits && free) {
      const low = free & -free;                //@ low
      if (free & (low << 1)) {
        free -= 3 * low;                       //@ pair
      } else {
        fits = false;                          //@ alone
      }
    }
    answer.push(fits);                         //@ answer
  }
  return answer;                               //@ end
}
`,
        java: `
class Solution {
  static boolean[] rowsThatWork(int width, int[][] rows) {
    int all = (1 << width) - 1;
    boolean[] answer = new boolean[rows.length];
    for (int q = 0; q < rows.length; q++) {
      boolean fits = (rows[q][0] & rows[q][1]) == 0;
      int free = all & ~(rows[q][0] | rows[q][1]);   //@ free
      while (fits && free != 0) {
        int low = free & -free;                //@ low
        if ((free & (low << 1)) != 0) {
          free -= 3 * low;                     //@ pair
        } else {
          fits = false;                        //@ alone
        }
      }
      answer[q] = fits;                        //@ answer
    }
    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> rowsThatWork(int width, vector<vector<int>>& rows) {
  int all = (1 << width) - 1;
  vector<bool> answer;
  for (auto& row : rows) {
    bool fits = (row[0] & row[1]) == 0;
    int free = all & ~(row[0] | row[1]);       //@ free
    while (fits && free) {
      int low = free & -free;                  //@ low
      if (free & (low << 1)) {
        free -= 3 * low;                       //@ pair
      } else {
        fits = false;                          //@ alone
      }
    }
    answer.push_back(fits);                    //@ answer
  }
  return answer;                               //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the free cells',
      js: `
function rowsThatWork(width, rows) {
  return rows.map(([below, standing]) => {
    let free = 0;
    for (let i = 0; i < width; i++) if (!(((below | standing) >> i) & 1)) free++;
    return (below & standing) === 0 && free % 2 === 0;
  });
}
`,
    },
    {
      name: 'Does not mind a cell that is filled twice',
      js: `
function rowsThatWork(width, rows) {
  return rows.map(([below, standing]) => {
    let free = ((1 << width) - 1) & ~(below | standing);
    while (free) {
      const low = free & -free;
      if (!(free & (low << 1))) return false;
      free -= 3 * low;
    }
    return true;
  });
}
`,
    },
    {
      name: 'Forgets the stretch at the end of the row',
      js: `
function rowsThatWork(width, rows) {
  return rows.map(([below, standing]) => {
    if (below & standing) return false;
    let run = 0;
    for (let i = 0; i < width; i++) {
      if (((below | standing) >> i) & 1) {
        if (run % 2) return false;
        run = 0;
      } else run++;
    }
    return true;
  });
}
`,
    },
    {
      name: 'Lays stones only from even cells',
      js: `
function rowsThatWork(width, rows) {
  return rows.map(([below, standing]) => {
    if (below & standing) return false;
    for (let i = 0; i < width; i += 2) {
      const a = ((below | standing) >> i) & 1, b = i + 1 < width ? ((below | standing) >> (i + 1)) & 1 : 1;
      if (a !== b) return false;
    }
    return true;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting instead of looking', text: 'An even number of free cells is needed, but it is not enough. They have to come in stretches, and each stretch has to have an even length.', wrong: 'Counts the free cells', shows: { width: 4, rows: [[2, 0], [2, 8]] } },
    { title: 'The last stretch', text: 'If you check a stretch when the next filled cell comes, nobody checks the one that reaches the end of the row. Check once more after the loop.', wrong: 'Forgets the stretch at the end of the row', shows: { width: 4, rows: [[1, 0]] } },
    { title: 'A missing pair of brackets', text: 'In `below & standing == 0` the comparison comes first, in all four languages here. Then the result is not what you meant, and in Java the program does not even compile. Write brackets around the part with `&`.' },
    { title: 'Bits behind the row', text: 'A number has more bits than the row has cells, and all of them are 0. Whoever takes 0 for free lets the last stone stick out of the wall. Remove these bits, or stop at the width.' },
  ],
  questions: [
    { q: 'What is this check good for?', a: 'For counting all ways to build a whole wall. Go row by row and remember only which cells stick out into the next row. From one such filling to the next the number of ways is passed on exactly when this check says yes.' },
    { q: 'How many standing patterns can follow a given one?', a: 'It depends on the free cells. If the row has f cells that are not filled from below and lie in one stretch, the number grows like 1, 1, 2, 3, 5, 8: each cell gets a standing stone, or it shares a lying one with the next.' },
    { q: 'Can it be done without a loop?', a: 'Yes, if you work out the answer for every possible set of free cells once and write it into a table. With 30 cells that is a billion entries, so cut the row into two halves, and keep for each half whether its last stretch is odd.' },
  ],
  related: ['fill-a-board-with-dominoes', 'one-closed-loop-through-all-free-fields', 'numbers-without-two-ones-side-by-side'],
}
