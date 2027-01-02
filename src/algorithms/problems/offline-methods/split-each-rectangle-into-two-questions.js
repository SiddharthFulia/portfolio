const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const mark = (sign) => (sign > 0 ? '+' : '−')
const spoken = ([edge, field, sign]) => `${mark(sign)} up to ${edge} for field ${field}`
const halves = ([left, , right], i) => [[right, i, 1], ...(left ? [[left - 1, i, -1]] : [])]
const sorted = (list) => [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1])
// One field as a bar, and under it the two stretches whose counts make it up
const stretches = ([left, , right]) => ({ bars: [[left, right, 'field'], [0, right, '+'], ...(left ? [[0, left - 1, '−']] : [])], row: range(0, left ? 3 : 2), tone: { now: [0], good: [1], bad: left ? [2] : [] } })
const table = (list, tone = {}) => ({ rows: [list.map((h) => h[0]), list.map((h) => h[1]), list.map((h) => mark(h[2]))], top: range(0, list.length), left: ['up to', 'field', 'sign'], tone: Object.fromEntries(Object.entries(tone).map(([k, at]) => [k, at.flatMap((c) => [[0, c], [1, c], [2, c]])])) })
const byColumns = (fields, now = []) => ({ bars: fields.map(([left, , right], i) => [left, right, String(i)]), row: fields.map((_, i) => i), tone: { now } })

// Writing down and sorting once more, with one slip in it
const slip = ({ minus = 'if (left > 0) list.push([left - 1, i, -1]);', order = 'a[0] - b[0] || a[1] - b[1]', names = '[left, bottom, right, top]' }) => `
function halfQuestions(fields) {
  const list = [];
  fields.forEach((${names}, i) => {
    list.push([right, i, 1]);
    ${minus}
  });
  return list.sort((a, b) => ${order});
}
`

export default {
  rank: 29014,
  title: 'Split each rectangle into two questions',
  known: ['sweep line', 'inclusion and exclusion'],
  also: ['split range queries into prefix queries', 'offline rectangle queries', 'prefix difference trick for queries', 'left minus right sweep'],
  level: 'easy',
  sections: ['geometry'],
  parts: { 'offline-methods': 'grid-compression-cdq' },
  tags: ['sweep line', 'offline queries', 'counting', 'sorting'],
  topics: ['sorting', 'arrays'],
  about: 'How many trees stand in a field? That is the count up to its right edge minus the count before its left one. Write down these half questions.',

  task: [
    'A drone flies over a plantation from column 0 to the right and counts trees. So it can answer one kind of question: how many trees stand in these rows **from column 0 up to column** `edge`? But people ask about fields. `fields[i] = [left, bottom, right, top]` means the columns `left` to `right` in the rows `bottom` to `top`, all four included.',
    'Split every field into half questions the drone can answer. What is counted up to the column `right` counts with the sign `1`. What is counted up to the last column **before** the field is taken away again, with the sign `-1`. If a field begins in column 0, there is nothing to take away, and the second half question is left out.',
    'Return all half questions as `[edge, field, sign]` in the order in which the drone meets them: by `edge`, and for equal edges by the number of the field. Fields are numbered from 0.',
  ],
  call: {
    name: 'halfQuestions',
    takes: {
      fields: { type: 'int[][]', label: 'Fields: left, bottom, right, top', min: 0, max: 1000000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[][]',
    valid({ fields }) {
      for (const f of fields) {
        if (f.length !== 4) return 'Fields: each one needs four numbers, [left, bottom, right, top].'
        if (f[0] > f[2]) return `Fields: column ${f[0]} is not left of column ${f[2]}.`
        if (f[1] > f[3]) return `Fields: row ${f[1]} is not below row ${f[3]}.`
      }
    },
  },
  examples: [
    { in: { fields: [[3, 1, 6, 4], [0, 2, 2, 5], [7, 0, 9, 3], [2, 2, 6, 2]] }, out: [[1, 3, -1], [2, 0, -1], [2, 1, 1], [6, 0, 1], [6, 2, -1], [6, 3, 1], [9, 2, 1]], why: 'Field 0 has the columns 3 to 6. So it is the count up to 6 minus the count up to 2. Field 1 begins in column 0 and needs only one half question. At column 6 three of them meet, for the fields 0, 2 and 3.' },
    { in: { fields: [[5, 8, 5, 9]] }, out: [[4, 0, -1], [5, 0, 1]], why: 'The field is one column wide. Up to 5 minus up to 4 leaves just this column.' },
  ],
  limits: [
    { is: '1 to 50,000 fields', so: 'They make at most 100,000 half questions, and these can be sorted quickly.' },
    { is: 'Columns and rows from 0 to 1,000,000', so: 'Asking every field at every column would be 50 billion looks.' },
  ],
  hints: [
    'A field has the columns 3 to 6. You know how many trees stand in columns 0 to 6. How many of them are too many, and up to which column do these stand?',
    'Every field gives two small entries. Write them all on one list first and think about the order afterwards.',
    'Sort by the edge. When two edges are equal, what decides then?',
  ],
  asks: {
    views: { field: { type: 'intervals', label: 'columns, and what is counted for them' }, list: { type: 'grid', look: 'table', label: 'half questions, in the order of the edges' } },
    *steps({ fields }) {
      const all = []
      for (const [i, f] of fields.slice(0, 4).entries()) {
        const mine = halves(f, i)
        all.push(...mine)
        const list = sorted(all)
        yield { say: `Field ${i} has the columns ${f[0]} to ${f[2]}. ${f[0] ? `Count up to ${f[2]} and take away what stands up to ${f[0] - 1}.` : `It begins in column 0, so the count up to ${f[2]} is right as it is.`}`, field: stretches(f), list: table(list, { now: range(0, list.length).filter((c) => list[c][1] === i) }) }
      }
      const same = sorted(all).map((h) => h[0]).find((x, k, xs) => xs[k + 1] === x), list = sorted(all)
      if (same !== undefined) yield { say: `For the same edge the number of the field decides, and not the sign. At column ${same} the fields come in the order ${words(list.filter((h) => h[0] === same).map((h) => h[1]))}.`, field: byColumns(fields), list: table(list, { pair: range(0, list.length).filter((c) => list[c][0] === same) }) }
    },
  },
  hidden: [
    { name: 'The first column only', in: { fields: [[0, 0, 0, 0]] }, breaks: 'Asking about column −1. Nothing stands left of column 0, so there is only one half question.', catches: ['Asks about column -1 too'] },
    { name: 'One ends where the other begins', in: { fields: [[5, 0, 8, 2], [1, 0, 4, 2]] }, breaks: 'Letting the sign decide between equal edges. At column 4 field 0 comes first, although it is taken away there.', catches: ['Puts plus before minus', 'Takes the left column away too'] },
    { name: 'Higher than wide', in: { fields: [[2, 3, 4, 9]] }, breaks: 'Reading the four numbers in the wrong order. The right edge is the third one, and the 9 is a row.', catches: ['Takes the top row for the right edge'] },
    { name: 'From right to left', in: { fields: [[8, 1, 9, 1], [4, 1, 5, 1], [1, 1, 2, 1]] }, breaks: 'Returning the half questions field by field. The drone meets the last field first.', catches: ['Does not sort'] },
    { name: 'The same field twice', in: { fields: [[3, 2, 7, 6], [3, 2, 7, 6]] }, breaks: 'Keeping only one entry for each edge. Both fields want their own answer.' },
    { name: 'All begin at the edge', in: { fields: [[0, 1, 5, 2], [0, 3, 2, 4], [0, 0, 5, 9]] }, breaks: 'Entries for column −1, or a wrong order of equal right edges.', catches: ['Asks about column -1 too'] },
    { name: 'Largest size, side by side', size: 50000, make: (r, n) => ({ fields: range(0, n).map((i) => [20 * (n - 1 - i) + 11, 7, 20 * (n - 1 - i) + 20, 1000000]) }), want: ({ fields: { length: n } }) => range(0, n).flatMap((b) => [[20 * b + 10, n - 1 - b, -1], [20 * b + 20, n - 1 - b, 1]]), breaks: 'Going through all columns and asking every field there. A million columns and 50,000 fields are 50 billion looks.', catches: ['go-through-all-columns', 'Does not sort'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Going through all columns and asking every field there.', catches: ['go-through-all-columns', 'Puts plus before minus'] },
  ],
  random(r, size) {
    const far = size ? 1000000 : 9, pair = () => { const a = r.int(0, far), b = r.int(0, far); return [Math.min(a, b), Math.max(a, b)] }
    return { fields: r.list(size ?? r.int(1, 4), () => { const [left, right] = pair(), [bottom, top] = pair(); return [left, bottom, right, top] }) }
  },
  worst: (n) => ({ fields: range(0, n).map((i) => [(i * 37) % 500, 0, 500 + ((i * 71) % 499), 9]) }),

  approaches: [
    {
      id: 'go-through-all-columns',
      name: 'Go through all columns and ask every field',
      time: 'O(c · n)', space: 'O(1)', growth: false,
      cost: 'At each of c columns all n fields are asked. With a million columns and 50,000 fields that is 50 billion looks, and at most 100,000 of them find something.',
      idea: [
        'Fly along with the drone. At each column ask every field: do you end here? Do you begin in the next column?',
        'If it ends here, write down a half question with the sign 1. If it begins in the next column, write one with the sign −1.',
      ],
      right: 'The columns are visited from left to right and the fields by their numbers, so the list is in the wished order from the beginning. Every field ends at one column and has at most one column before it, so each half question is written down exactly once.',
      use: 'For a few columns, when the drone has to go through them one by one anyway.',
      views: { fields: { type: 'intervals', label: 'columns of the fields, and the drone' }, list: { type: 'grid', look: 'table', label: 'half questions' } },
      *steps({ fields }) {
        const last = Math.max(...fields.map((f) => f[2])), list = []
        yield { at: 'begin', say: `The drone flies from column 0 to column ${last}, where the last field ends.`, vars: { last }, fields: byColumns(fields), list: table([]) }
        let quiet = []
        const pause = () => { const from = quiet[0], to = quiet.at(-1); quiet = []; return { at: 'column', say: from === to ? `At column ${from} nothing ends, and no field begins right behind it.` : `From column ${from} to ${to} nothing ends, and no field begins right behind them.`, vars: { edge: to }, fields: { ...byColumns(fields), at: { edge: to } }, list: table(list) } }
        const stops = new Set(fields.flatMap((f, i) => halves(f, i).map((h) => h[0])))
        for (const edge of [...stops].sort((a, b) => a - b)) {
          const before = quiet.length ? quiet.at(-1) : list.length ? list.at(-1)[0] : -1
          if (edge > before + 1) { quiet = [before + 1, edge - 1]; yield pause() }
          const found = fields.flatMap((f, i) => halves(f, i).filter((h) => h[0] === edge)), from = list.length
          list.push(...found)
          yield { at: ['column', ...(found.some((h) => h[2] < 0) ? ['minus'] : []), ...(found.some((h) => h[2] > 0) ? ['plus'] : [])], say: `Column ${edge}: ${words(found.map(([, i, sign]) => (sign > 0 ? `field ${i} ends here (+)` : `field ${i} begins right behind it (−)`)))}.`, vars: { edge }, fields: { ...byColumns(fields, [...new Set(found.map((h) => h[1]))]), at: { edge } }, list: table(list, { now: range(from, list.length) }) }
        }
        yield { at: 'end', say: `${last + 1} columns with ${fields.length} questions each, for a list of ${list.length}.`, vars: {}, fields: byColumns(fields), list: table(list, { good: range(0, list.length) }) }
        return list
      },
      code: {
        python: `
def half_questions(fields):
    last, halves = max(field[2] for field in fields), []  #@ begin
    for edge in range(last + 1):                      #@ column
        for i, (left, _, right, _) in enumerate(fields):  #@ column
            if left == edge + 1:
                halves.append([edge, i, -1])          #@ minus
            if right == edge:
                halves.append([edge, i, 1])           #@ plus
    return halves                                     #@ end
`,
        js: `
function halfQuestions(fields) {
  let last = 0;                                       //@ begin
  for (const field of fields) last = Math.max(last, field[2]);  //@ begin
  const halves = [];                                  //@ begin
  for (let edge = 0; edge <= last; edge++) {          //@ column
    for (let i = 0; i < fields.length; i++) {         //@ column
      if (fields[i][0] === edge + 1) halves.push([edge, i, -1]);  //@ minus
      if (fields[i][2] === edge) halves.push([edge, i, 1]);  //@ plus
    }
  }
  return halves;                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] halfQuestions(int[][] fields) {
    int last = 0;                                     //@ begin
    for (int[] field : fields) last = Math.max(last, field[2]);  //@ begin
    List<int[]> halves = new ArrayList<>();           //@ begin
    for (int edge = 0; edge <= last; edge++) {        //@ column
      for (int i = 0; i < fields.length; i++) {       //@ column
        if (fields[i][0] == edge + 1) halves.add(new int[] {edge, i, -1});  //@ minus
        if (fields[i][2] == edge) halves.add(new int[] {edge, i, 1});  //@ plus
      }
    }
    return halves.toArray(new int[0][]);              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> halfQuestions(const vector<vector<int>>& fields) {
  int last = 0;                                       //@ begin
  for (const auto& field : fields) last = max(last, field[2]);  //@ begin
  vector<vector<int>> halves;                         //@ begin
  for (int edge = 0; edge <= last; edge++) {          //@ column
    for (int i = 0; i < (int)fields.size(); i++) {    //@ column
      if (fields[i][0] == edge + 1) halves.push_back({edge, i, -1});  //@ minus
      if (fields[i][2] == edge) halves.push_back({edge, i, 1});  //@ plus
    }
  }
  return halves;                                      //@ end
}
`,
      },
    },
    {
      id: 'write-down-and-sort',
      name: 'Write down two entries each and sort',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each of the n fields writes at most two entries. Sorting 100,000 of them takes about 1.7 million comparisons, however wide the plantation is.',
      idea: [
        'The columns in which nothing happens are of no interest. So begin with the fields: each one knows its two edges itself.',
        'Write `[right, i, 1]` and, if something stands before the field, `[left - 1, i, -1]`. Then sort the list by the edge, and by the number of the field where the edges are equal.',
      ],
      right: 'The columns up to `right` are those of the field and those before it. Taking away the count up to `left - 1` removes exactly the second part, so the two signs give the field again. Both edges of a field differ, so edge and number together decide the order completely.',
      use: 'Whenever a range has two closed sides and a walk from one end can only answer questions with one.',
      views: { field: { type: 'intervals', label: 'columns, and what is counted for them' }, list: { type: 'grid', look: 'table', label: 'half questions' } },
      *steps({ fields }) {
        const list = []
        for (const [i, f] of fields.entries()) {
          const mine = halves(f, i), from = list.length
          list.push(...mine)
          yield { at: [...(i ? [] : ['begin']), 'plus', ...(f[0] ? ['minus'] : [])], say: `Field ${i}, columns ${f[0]} to ${f[2]}: ${words(mine.map(([edge, , sign]) => `${mark(sign)} up to ${edge}`))}.${f[0] ? '' : ' Nothing stands before column 0.'}`, vars: { i }, field: stretches(f), list: table(list, { now: range(from, list.length) }) }
        }
        const done = sorted(list)
        yield { at: 'sort', say: `Sort the ${list.length} entries by their edge, and by the field where edges are equal. The first is now ${spoken(done[0])}.`, vars: {}, field: byColumns(fields), list: table(done, { now: [0] }) }
        yield { at: 'end', say: 'The drone can now fly once from left to right and answer each entry when it reaches the edge.', vars: {}, field: byColumns(fields), list: table(done, { good: range(0, done.length) }) }
        return done
      },
      code: {
        python: `
def half_questions(fields):
    halves = []                                       #@ begin
    for i, (left, _, right, _) in enumerate(fields):
        halves.append([right, i, 1])                  #@ plus
        if left > 0:
            halves.append([left - 1, i, -1])          #@ minus
    halves.sort()                                     #@ sort
    return halves                                     #@ end
`,
        js: `
function halfQuestions(fields) {
  const halves = [];                                  //@ begin
  fields.forEach(([left, , right], i) => {
    halves.push([right, i, 1]);                       //@ plus
    if (left > 0) halves.push([left - 1, i, -1]);     //@ minus
  });
  halves.sort((a, b) => a[0] - b[0] || a[1] - b[1]);  //@ sort
  return halves;                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] halfQuestions(int[][] fields) {
    List<int[]> halves = new ArrayList<>();           //@ begin
    for (int i = 0; i < fields.length; i++) {
      int left = fields[i][0], right = fields[i][2];
      halves.add(new int[] {right, i, 1});            //@ plus
      if (left > 0) halves.add(new int[] {left - 1, i, -1});  //@ minus
    }
    halves.sort((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);  //@ sort
    return halves.toArray(new int[0][]);              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> halfQuestions(const vector<vector<int>>& fields) {
  vector<vector<int>> halves;                         //@ begin
  for (int i = 0; i < (int)fields.size(); i++) {
    int left = fields[i][0], right = fields[i][2];
    halves.push_back({right, i, 1});                  //@ plus
    if (left > 0) halves.push_back({left - 1, i, -1});  //@ minus
  }
  sort(halves.begin(), halves.end());                 //@ sort
  return halves;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the left column away too', js: slip({ minus: 'if (left > 0) list.push([left, i, -1]);' }) },
    { name: 'Puts plus before minus', js: slip({ order: 'a[0] - b[0] || b[2] - a[2] || a[1] - b[1]' }) },
    { name: 'Asks about column -1 too', js: slip({ minus: 'list.push([left - 1, i, -1]);' }) },
    { name: 'Takes the top row for the right edge', js: slip({ names: '[left, bottom, top, right]' }) },
    { name: 'Does not sort', js: slip({ order: '0' }) },
  ],
  mistakes: [
    { title: 'The first column belongs to the field', text: 'If you take away everything up to `left`, the trees in the first column of the field are missing. Take away only what stands before it, up to `left - 1`.', wrong: 'Takes the left column away too', shows: { fields: [[2, 0, 3, 1]] } },
    { title: 'A question about nothing', text: 'A field that begins in column 0 would ask for the count up to column −1. The answer would be 0, but a table of columns has no such place, and this is where programs crash.', wrong: 'Asks about column -1 too', shows: { fields: [[0, 4, 7, 5]] } },
    { title: 'Equal edges', text: 'All half questions at one edge want the same count, so for the drone their order does not matter. But this task names one: the number of the field. The sign does not come into it.', wrong: 'Puts plus before minus', shows: { fields: [[4, 0, 6, 1], [2, 0, 3, 1]] } },
    { title: 'Four numbers, two directions', text: 'Left and right are columns, bottom and top are rows. Here the order is left, bottom, right, top, other programs have another one. Name the four once and use only the names.', wrong: 'Takes the top row for the right edge', shows: { fields: [[1, 2, 3, 8]] } },
  ],
  questions: [
    { q: 'What is this step good for?', a: 'A walk from left to right knows at each column what it has passed, but nothing about single fields. With the half questions it can answer all fields in one walk. Keep the trees passed so far in a Fenwick tree by their rows, and each half question asks for a range of rows.' },
    { q: 'Could the rows be split as well?', a: 'Yes. Then a field becomes four quarter questions, one for each corner, with the signs +, −, − and +. That is how sums of rectangles in a grid are found with running totals in two directions.' },
    { q: 'Is there a way without sorting?', a: 'If there are not too many columns, give each of them a list and hang every half question on the list of its edge. Going through the fields by number keeps each list in the right order. That takes one step for each column and each entry.' },
    { q: 'Why does this work for counts and not for the largest tree?', a: 'Counts and sums can be taken away again. If you know the largest tree up to column 6 and the largest one up to column 2, you do not know the largest in between when it stands further left.' },
  ],
  related: ['points-inside-many-rectangles', 'sums-of-rectangles-in-a-grid', 'in-which-strip-does-a-point-lie', 'how-many-shops-are-open'],
}
