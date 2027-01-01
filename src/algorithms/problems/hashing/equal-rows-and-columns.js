const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const columnOf = (quilt, c) => quilt.map((row) => row[c])
const rowCells = (r, n) => range(0, n).map((c) => [r, c])
const columnCells = (c, n) => range(0, n).map((r) => [r, c])
// How many patches agree from the start
const agree = (a, b) => { const i = a.findIndex((x, k) => x !== b[k]); return i < 0 ? a.length : i }

export default {
  rank: 687,
  title: 'Equal rows and columns',
  also: ['equal row and column pairs', 'rows that equal columns', 'matching rows and columns of a matrix'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['hash map', 'matrix', 'counting'],
  topics: ['hash-tables', 'arrays'],
  about: 'Count how often a row of a square grid shows the same numbers in the same order as one of its columns.',

  task: [
    'A quilt is sewn from square patches, with as many rows as columns. `quilt[r][c]` is the number of the colour in row r and column c.',
    'Read a row from left to right and a column from top to bottom. If both show the same colours in the same order, they are twins. Any row can be the twin of any column, not only of the one with the same number. Return how many pairs of a row and a column are twins.',
  ],
  call: {
    name: 'twinLines',
    takes: { quilt: { type: 'int[][]', label: 'Colours of the patches', min: 1, max: 1000000, least: 1, upTo: 300, most: 5 } },
    gives: 'int',
    valid: ({ quilt }) => (quilt.every((row) => row.length === quilt.length) ? undefined : 'The quilt has to be square: each row needs as many patches as there are rows.'),
  },
  examples: [
    { in: { quilt: [[1, 2, 1, 3], [2, 2, 3, 1], [1, 2, 1, 3], [3, 1, 3, 2]] }, out: 3, why: 'Column 0 reads 1, 2, 1, 3. So do the rows 0 and 2, that makes two pairs. Column 3 reads 3, 1, 3, 2, like row 3.' },
    { in: { quilt: [[1, 11], [5, 1]] }, out: 0, why: 'Row 0 is 1, 11 and column 1 is 11, 1. The digits look alike in a row, but the colours are different.' },
    { in: { quilt: [[4, 4], [4, 4]] }, out: 4, why: 'Everything is equal. Each of the two rows is a twin of both columns.' },
  ],
  limits: [
    { is: '1 to 300 rows, and as many columns', so: 'That is up to 90,000 pairs of a row and a column. Comparing each pair patch by patch can take 27 million looks.' },
    { is: 'Colours between 1 and 1,000,000', so: 'The numbers can have several digits. Written behind each other without a gap, 1 and 11 look like 11 and 1.' },
  ],
  hints: [
    'Comparing one row with one column is easy. How many such comparisons are there, and how often do you read the same column again?',
    'Think of a whole row as one single thing with a name. What would you store to find out at once whether a column has the same name?',
    'If two rows are equal and a column looks like them, that makes two pairs. So is it enough to know that a row exists?',
  ],
  asks: {
    views: { quilt: { type: 'grid', label: 'quilt: numbers of the colours' } },
    *steps({ quilt }) {
      const n = quilt.length, draw = (say, tone = {}, vars = {}) => ({ say, vars, quilt: { rows: quilt, top: range(0, n), left: range(0, n), tone } })
      yield draw('A quilt with 4 rows and 4 columns. Each number stands for a colour.')
      yield draw('Row 0 reads 1, 2, 1, 3 from left to right.', { pair: rowCells(0, n) })
      yield draw('Column 0 reads 1, 2, 1, 3 from top to bottom. That is the same, so the two are twins.', { good: [...rowCells(0, n), ...columnCells(0, n)] })
      yield draw('Row 2 reads 1, 2, 1, 3 as well. With column 0 it makes a second pair.', { good: [...rowCells(2, n), ...columnCells(0, n)] })
      yield draw('Row 1 is 2, 2, 3, 1 and column 1 is 2, 2, 2, 1. One patch is different, so they are no twins.', { bad: [...rowCells(1, n), ...columnCells(1, n)] })
      yield draw('Row 3 and column 3 both read 3, 1, 3, 2. That is the third and last pair, so the answer is 3.', { good: [...rowCells(3, n), ...columnCells(3, n)] }, { answer: 3 })
    },
  },
  cases: [
    { name: 'A single patch', in: { quilt: [[8]] } },
    { name: 'One colour everywhere', in: { quilt: [[6, 6, 6], [6, 6, 6], [6, 6, 6]] } },
    { name: 'The same along the diagonal', in: { quilt: [[1, 2, 3], [2, 4, 5], [3, 5, 6]] } },
    { name: 'Two equal rows, two equal columns', in: { quilt: [[1, 1, 2], [1, 1, 2], [2, 2, 5]] } },
    { name: 'A row that is a column backwards', in: { quilt: [[1, 2], [3, 1]] } },
    { name: 'The same colours in another order', in: { quilt: [[1, 2, 3], [3, 1, 2], [2, 3, 1]] } },
    { name: 'Digits that run together', in: { quilt: [[12, 1], [8, 21]] } },
    { name: 'Large numbers that run together', in: { quilt: [[100, 100100], [7, 100]] } },
    { name: 'Twins far from the diagonal', in: { quilt: [[5, 1, 5], [9, 4, 1], [3, 2, 5]] } },
    { name: 'The largest numbers', in: { quilt: [[1000000, 999999], [999999, 1000000]] } },
  ],
  large: [60, 300],
  random(r, n) {
    if (!n) { const side = r.int(1, 5), kinds = r.int(1, 2); return { quilt: r.list(side, () => r.ints(side, 1, kinds)) } }
    // Ten kinds of lines that mirror each other, and a few patches that spoil a pair
    const base = r.list(10, () => r.ints(10, 1, 1000000)), kind = r.list(n, () => r.int(0, 9))
    const quilt = range(0, n).map((i) => range(0, n).map((j) => base[Math.min(kind[i], kind[j])][Math.max(kind[i], kind[j])]))
    for (let i = 0; i < 5; i++) quilt[r.int(0, n - 1)][r.int(0, n - 1)] = r.int(1, 1000000)
    return { quilt }
  },
  worst: (n) => ({ quilt: range(0, n).map(() => Array(n).fill(1000000)) }),

  approaches: [
    {
      id: 'every-row-with-every-column',
      name: 'Compare every row with every column',
      time: 'O(n³)', space: 'O(1)',
      cost: 'n is the number of rows. There are n · n pairs, and for each of them up to n patches are compared.',
      idea: 'Take each row together with each column. Compare the first patch of the row with the first one of the column, then the second ones, and so on. At the first difference the pair is out. If all patches agree, count one.',
      right: 'Each pair of a row and a column is looked at once, and it is counted only if all n patches agree. That is just what the task asks for.',
      use: 'For small grids. It needs no extra room, and pairs that differ early are done quickly.',
      views: { quilt: { type: 'grid', label: 'quilt: numbers of the colours' } },
      *steps({ quilt }) {
        const n = quilt.length
        let twins = 0
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { twins, ...vars }, quilt: { rows: quilt, top: range(0, n), left: range(0, n), tone } })
        yield draw('begin', `${count(n, 'row')} and ${count(n, 'column')} make ${count(n * n, 'pair')}. None is counted yet.`)
        for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
          const row = quilt[r], column = columnOf(quilt, c), same = agree(row, column)
          if (same === n) {
            twins++
            yield draw(['compare', 'same', 'twins'], `Row ${r} and column ${c} both read ${row.join(', ')}. That is a pair.`, { good: [...rowCells(r, n), ...columnCells(c, n)] }, { r, c })
          } else {
            const [across, down] = [rowCells(r, n), columnCells(c, n)], not = (cells, ...but) => cells.filter(([y, x]) => !but.flat().some((q) => q[0] === y && q[1] === x))
            const bad = [across[same], down[same]], good = not([...across.slice(0, same), ...down.slice(0, same)], bad), pair = not([...across, ...down], bad, good)
            yield draw(same ? ['compare', 'same'] : 'compare', `Row ${r} and column ${c}: ${same ? `${count(same, 'patch agrees', 'patches agree')}, then ` : 'at once '}${row[same]} stands against ${column[same]}. No pair.`, { bad, good, pair }, { r, c })
          }
        }
        yield draw('end', `All pairs are compared. ${count(twins, 'pair is', 'pairs are')} twins.`)
        return twins
      },
      code: {
        python: `
def twin_lines(quilt):
    n = len(quilt)
    twins = 0                                    #@ begin
    for r in range(n):
        for c in range(n):
            i = 0
            while i < n and quilt[r][i] == quilt[i][c]:   #@ compare
                i += 1                           #@ same
            if i == n:
                twins += 1                       #@ twins
    return twins                                 #@ end
`,
        js: `
function twinLines(quilt) {
  const n = quilt.length;
  let twins = 0;                                 //@ begin
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let i = 0;
      while (i < n && quilt[r][i] === quilt[i][c]) i++;   //@ compare same
      if (i === n) twins++;                      //@ twins
    }
  }
  return twins;                                  //@ end
}
`,
        java: `
class Solution {
  static int twinLines(int[][] quilt) {
    int n = quilt.length;
    int twins = 0;                               //@ begin
    for (int r = 0; r < n; r++) {
      for (int c = 0; c < n; c++) {
        int i = 0;
        while (i < n && quilt[r][i] == quilt[i][c]) i++;   //@ compare same
        if (i == n) twins++;                     //@ twins
      }
    }
    return twins;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int twinLines(const vector<vector<int>>& quilt) {
  int n = quilt.size();
  int twins = 0;                                 //@ begin
  for (int r = 0; r < n; r++) {
    for (int c = 0; c < n; c++) {
      int i = 0;
      while (i < n && quilt[r][i] == quilt[i][c]) i++;   //@ compare same
      if (i == n) twins++;                       //@ twins
    }
  }
  return twins;                                  //@ end
}
`,
      },
    },
    {
      id: 'rows-as-keys',
      name: 'Use each whole row as a key',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'Each patch is read twice, once in its row and once in its column. The keys together hold as many numbers as the quilt.',
      idea: [
        'So far each column is read again for every row. But a map can take a whole row as its key. Then one look answers for a column: which rows are like you, and how many?',
        'First go through the rows. Write the colours of a row behind each other, with a comma in between, and count in `rows` how often this text comes.',
        'Then go through the columns. Write a column as a text in the same way and look it up. If the text stands there twice, two rows are its twins, so add the number and not just one.',
      ],
      right: 'Because of the commas, two texts are equal only if the lines have the same numbers at the same places. So the look finds exactly the rows that equal the column. Adding these numbers over all columns counts each pair once, at its column.',
      use: 'Whenever whole lists are to be compared with each other. Anything can be a key if equal things give equal keys and different things give different ones.',
      views: { quilt: { type: 'grid', label: 'quilt: numbers of the colours' }, rows: { type: 'map', label: 'rows: a row as a text → how often' } },
      *steps({ quilt }) {
        const n = quilt.length, rows = new Map()
        let twins = 0
        const draw = (at, say, tone = {}, keys = {}, vars = {}) => ({ at, say, vars: { twins, ...vars }, quilt: { rows: quilt, top: range(0, n), left: range(0, n), tone }, rows: { pairs: rows, tone: keys } })
        yield draw('begin', 'The map is empty. First each row becomes a key.')
        for (let r = 0; r < n; r++) {
          const key = quilt[r].join(',')
          rows.set(key, (rows.get(key) ?? 0) + 1)
          yield draw('note', `Row ${r} becomes the text ${key}. ${rows.get(key) === 1 ? 'It is new, so its count is 1.' : `It is there already, so its count goes up to ${rows.get(key)}.`}`, { now: rowCells(r, n) }, { now: [key] }, { r })
        }
        for (let c = 0; c < n; c++) {
          const key = columnOf(quilt, c).join(','), found = rows.get(key) ?? 0
          twins += found
          yield draw(['column', 'look'], `Column ${c} becomes the text ${key}. ${found ? `It is in the map with ${found}: ${count(found, 'new pair')}.` : 'No row has this text.'}`, { [found ? 'good' : 'bad']: columnCells(c, n), pair: found ? range(0, n).filter((r) => quilt[r].join(',') === key).flatMap((r) => rowCells(r, n).filter(([, at]) => at !== c)) : [] }, found ? { good: [key] } : {}, { c })
        }
        yield draw('end', `All columns are looked up. ${count(twins, 'pair is', 'pairs are')} twins.`)
        return twins
      },
      code: {
        python: `
def twin_lines(quilt):
    rows = {}                                    #@ begin
    for row in quilt:
        key = tuple(row)                         #@ note
        rows[key] = rows.get(key, 0) + 1         #@ note
    twins = 0
    for column in zip(*quilt):                   #@ column
        twins += rows.get(column, 0)             #@ look
    return twins                                 #@ end
`,
        js: `
function twinLines(quilt) {
  const rows = new Map();                        //@ begin
  for (const row of quilt) {
    const key = row.join(',');                   //@ note
    rows.set(key, (rows.get(key) ?? 0) + 1);     //@ note
  }
  let twins = 0;
  for (let c = 0; c < quilt.length; c++) {
    const key = quilt.map((row) => row[c]).join(',');   //@ column
    twins += rows.get(key) ?? 0;                 //@ look
  }
  return twins;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int twinLines(int[][] quilt) {
    Map<String, Integer> rows = new HashMap<>();   //@ begin
    for (int[] row : quilt) {
      rows.merge(Arrays.toString(row), 1, Integer::sum);   //@ note
    }
    int n = quilt.length, twins = 0;
    for (int c = 0; c < n; c++) {
      int[] column = new int[n];
      for (int r = 0; r < n; r++) {
        column[r] = quilt[r][c];                 //@ column
      }
      twins += rows.getOrDefault(Arrays.toString(column), 0);   //@ look
    }
    return twins;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int twinLines(const vector<vector<int>>& quilt) {
  unordered_map<string, int> rows;               //@ begin
  for (const auto& row : quilt) {
    string key;
    for (int colour : row) key += to_string(colour) + ',';   //@ note
    rows[key]++;                                 //@ note
  }
  int n = quilt.size(), twins = 0;
  for (int c = 0; c < n; c++) {
    string key;
    for (int r = 0; r < n; r++) key += to_string(quilt[r][c]) + ',';   //@ column
    auto found = rows.find(key);
    if (found != rows.end()) twins += found->second;   //@ look
  }
  return twins;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each row only with the column of the same number',
      js: `
function twinLines(quilt) {
  return quilt.filter((row, i) => row.every((colour, k) => colour === quilt[k][i])).length;
}
`,
    },
    {
      name: 'Remembers only that a row exists, not how often',
      js: `
function twinLines(quilt) {
  const rows = new Set(quilt.map((row) => row.join(',')));
  let twins = 0;
  for (let c = 0; c < quilt.length; c++) if (rows.has(quilt.map((row) => row[c]).join(','))) twins++;
  return twins;
}
`,
    },
    {
      name: 'Joins the numbers without anything in between',
      js: `
function twinLines(quilt) {
  const rows = new Map();
  for (const row of quilt) rows.set(row.join(''), (rows.get(row.join('')) ?? 0) + 1);
  let twins = 0;
  for (let c = 0; c < quilt.length; c++) twins += rows.get(quilt.map((row) => row[c]).join('')) ?? 0;
  return twins;
}
`,
    },
    {
      name: 'Compares which colours occur, not their order',
      js: `
function twinLines(quilt) {
  const keyOf = (line) => [...line].sort((a, b) => a - b).join(',');
  const rows = new Map();
  for (const row of quilt) rows.set(keyOf(row), (rows.get(keyOf(row)) ?? 0) + 1);
  let twins = 0;
  for (let c = 0; c < quilt.length; c++) twins += rows.get(keyOf(quilt.map((row) => row[c]))) ?? 0;
  return twins;
}
`,
    },
  ],
  mistakes: [
    { title: 'Staying on the diagonal', text: 'Row 2 can be the twin of column 0. If you compare only lines with the same number, all other pairs are missed.', wrong: 'Compares each row only with the column of the same number', shows: { quilt: [[4, 4], [4, 4]] } },
    { title: 'A set instead of counts', text: 'If two rows are equal, a column that looks like them has two twins. A set knows the text only once, so one pair is lost.', wrong: 'Remembers only that a row exists, not how often', shows: { quilt: [[1, 1, 2], [1, 1, 2], [2, 2, 5]] } },
    { title: 'A key without gaps', text: '1 and 11 without a gap is 111, and so is 11 and 1. Different lines get the same key. Put a sign in between that cannot be part of a number, such as a comma.', wrong: 'Joins the numbers without anything in between', shows: { quilt: [[1, 11], [5, 1]] } },
    { title: 'Sorting the colours', text: 'For words with the same letters a sorted key is right. Here the order matters, so the key has to keep it.', wrong: 'Compares which colours occur, not their order', shows: { quilt: [[1, 2], [3, 1]] } },
    { title: 'Using a list itself as the key', text: 'In JavaScript a map compares lists by whether they are the same object, not by what is in them. A column would never be found. The same goes for arrays in Java. In Python a list is refused as a key, a tuple works.' },
  ],
  questions: [
    { q: 'Is a long key not slow to look up?', a: 'A look reads the whole key, n numbers. But that is still only once for each column. Comparing with every row would read it up to n times.' },
    { q: 'Could I turn a line into one number instead of a text?', a: 'Yes, by calculating a hash from its colours. Then two different lines may get the same number by chance, so equal numbers have to be compared patch by patch. A map does this for you with text keys.' },
    { q: 'What if I turn the quilt by its diagonal first?', a: 'Then the columns become rows, and you compare two lists of rows. That is handy in languages that can do it in one line. The rest stays the same.' },
    { q: 'Does it work if the quilt is not square?', a: 'Then rows and columns have different lengths, and none can be equal. Only the comparison of rows with rows, or columns with columns, would still make sense.' },
  ],
  related: ['group-words-with-the-same-letters', 'count-equal-pairs', 'check-a-number-puzzle-board', 'values-in-both-lists'],
}
