const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a).map((i) => a + i)
const signs = (n) => (n === 1 ? '1 sign' : `${n} signs`)
// Writes a label out in full, or gives null if it is none or has more than `most` flowers
const writeOut = (label, most) => {
  let text = label
  for (;;) {
    const hit = /([1-9][0-9]*)\[([a-z]+)\]/.exec(text)
    if (!hit) return text
    if (+hit[1] < 2 || hit[1] * hit[2].length > most) return null
    text = text.slice(0, hit.index) + hit[2].repeat(+hit[1]) + text.slice(hit.index + hit[0].length)
  }
}
// The shortest piece that makes up the whole text when it is repeated
const pieceOf = (text) => text.slice(0, (text + text).indexOf(text, 1))
// The shortest label for every stretch, by its first flower and the place behind its last one
const labelsOf = (row) => {
  const n = row.length, best = upTo(n + 1).map(() => Array(n + 1).fill(''))
  for (let size = 1; size <= n; size++) for (let i = 0; i + size <= n; i++) {
    const j = i + size, piece = pieceOf(row.slice(i, j)).length
    let label = row.slice(i, j)
    for (let cut = i + 1; cut < j; cut++) if (best[i][cut].length + best[cut][j].length < label.length) label = best[i][cut] + best[cut][j]
    const folded = `${size / piece}[${best[i][i + piece]}]`
    best[i][j] = piece < size && folded.length < label.length ? folded : label
  }
  return best
}
// A row of n flowers with repeats inside repeats
const withRepeats = (r, n, kinds) => {
  if (n < 2 || r.chance(0.25)) return r.word(n, kinds)
  const times = r.int(2, Math.min(n, 11)), piece = withRepeats(r, r.int(1, Math.floor(n / times)), kinds)
  return piece.repeat(times) + withRepeats(r, n - times * piece.length, kinds)
}

export default {
  rank: 20026,
  title: 'Shortest form of a text with repeats in brackets',
  known: ['encode string with shortest length'],
  also: ['shortest encoding with brackets', 'fold a string', 'compress a text with nested repeats'],
  level: 'hard',
  sections: ['strings'],
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop', strings: 'read-and-rewrite' },
  tags: ['dynamic programming', 'string matching', 'recursion'],
  topics: [],
  about: 'A row of flowers has to fit on a small label. Write repeats as 3[lr], also inside each other, and find the shortest form.',

  task: [
    'A gardener plants a long row of flowers and notes one small letter for each of them, for example `l` for a lily and `t` for a tulip. In `row` you get these letters.',
    'The label for the row is small, so repeats are written in a short form: `3[lr]` means `lrlrlr`. The number is at least 2. Between the brackets there may be any label again, also one with numbers and brackets.',
    'Return the **shortest label** that says exactly this row. Letters, digits and brackets all count as one sign each. If several labels are the shortest, return any of them.',
  ],
  call: {
    name: 'shortestLabel',
    takes: { row: { type: 'string', label: 'The row of flowers', least: 1, upTo: 200, most: 12, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  same: (got, want, { row }) => typeof got === 'string' && got.length === want.length && writeOut(got, row.length) === row,
  examples: [
    { in: { row: 'tlrlrlr' }, out: 't3[lr]', why: 'The tulip stands alone, and lr comes three times. That makes 6 signs for 7 flowers.' },
    { in: { row: 'cccccjcccccj' }, out: '2[5[c]j]', why: 'cccccj comes twice, and inside of it there are five c. With only one of both repeats the label has at least 9 signs.' },
    { in: { row: 'lolo' }, out: 'lolo', why: '2[lo] has 5 signs, one more than the row itself. So the label has no brackets at all.' },
  ],
  limits: [
    { is: 'A row of 1 to 200 flowers', so: 'There are about 20,000 stretches of the row, but far more ways to cut it and to put brackets around its parts.' },
    { is: 'Small letters only', so: 'Digits and brackets never stand in the row itself, so a label can be read in one way only.' },
  ],
  hints: [
    'Look at the shortest label of a long row. Either it is one single pair of brackets with a number, or you can cut it into two labels. What do you know about these two?',
    'So work out the best label for every stretch of the row, the short ones first. How many cuts does each stretch have?',
    'For a pair of brackets around the whole stretch you need the shortest piece that is repeated. Write the stretch twice behind itself: where does it show up again for the first time?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the row of flowers' }, label: { type: 'row', label: 'the label', index: false } },
    *steps({ row }) {
      const draw = (say, label, tone, flowers = {}) => ({ say, row: { cells: row, tone: flowers }, label: { cells: label, tone: { [tone]: upTo(label.length) } } })
      yield draw('Seven flowers. Without brackets the label has 7 signs.', row, 'now')
      yield draw('Behind the tulip lr comes twice. But 2[lr] has 5 signs for 4 flowers, so the label gets longer.', 't2[lr]lr', 'bad', { pair: [1, 2, 3, 4] })
      yield draw('3[tlr] has 6 signs, but it says another row: tlrtlrtlr.', '3[tlr]', 'bad')
      yield draw('In fact lr comes three times. The label t3[lr] has 6 signs, and nothing is shorter.', 't3[lr]', 'good', { pair: [1, 2, 3, 4, 5, 6] })
    },
  },
  hidden: [
    { name: 'A single flower', in: { row: 't' }, breaks: 'Looking for a cut where there is none. One flower is its own label.' },
    { name: 'Too short for brackets', in: { row: 'lll' }, breaks: 'Folding every repeat. 3[l] has 4 signs and the row only 3.', catches: ['Folds whenever it can'] },
    { name: 'More than nine times', in: { row: 'ccccccccccc' }, breaks: 'A number with a single digit. 11[c] has 5 signs, and no label with two numbers is shorter.', catches: ['Folds only into two halves'] },
    { name: 'One flower over', in: { row: 'lrolrolrol' }, breaks: 'Folding three times lro and losing the last lily. The length of the piece has to divide the length of the stretch.', catches: ['Loses the rest behind the repeats'] },
    { name: 'Two repeats in a row', in: { row: 'llllllrrrrr' }, breaks: 'Looking only at the row as a whole. It is no repeat, but both of its parts are.', catches: ['Folds only the whole row'] },
    { name: 'Two alike', in: { row: 'oo' }, breaks: 'Taking the brackets as soon as something comes twice. 2[o] has 4 signs, twice as many as the row.', catches: ['Folds whenever it can'] },
    { name: 'A repeat in the piece', in: { row: 'tccccctccccc' }, breaks: 'Writing the piece between the brackets as it stands. 2[tccccc] has 9 signs, one more than needed.', catches: ['Leaves the piece as it is'] },
    { name: 'The first repeat is a trap', in: { row: 'llrllrllr' }, breaks: 'Folding the first repeat that comes along. It is ll, and then the three times llr are torn apart.', catches: ['Takes the first repeat it meets', 'Folds only into two halves'] },
    { name: 'Eleven flowers by chance', size: 11, make: (r, n) => ({ row: withRepeats(r, n, 'lrt') }), breaks: 'Any shortcut. In a short row with many repeats the possible brackets overlap.' },
    { name: 'Largest size, by chance', size: 200, make: 'random', breaks: 'Working out the same stretches again and again.', catches: ['every-cut-anew'] },
    { name: 'Largest size, all alike', size: 200, make: (r, n) => ({ row: 'o'.repeat(n) }), want: ({ row }) => `${row.length}[o]`, breaks: 'Two brackets inside each other, like 2[100[o]]. One number is enough.', catches: ['every-cut-anew', 'Folds only into two halves'] },
    { name: 'Largest size, hardly any repeats', size: 200, make: (r, n) => ({ row: r.word(n, 'abcdefghijklmnopqrstuvwxyz') }), breaks: 'Brackets that bring nothing. In this row neighbours are almost never the same.', catches: ['every-cut-anew'] },
    { name: 'Repeats inside each other, three times', size: 200, make: (r, n) => ({ row: `${`${'l'.repeat(9)}r`.repeat(4)}t`.repeat(n).slice(0, n) }), breaks: 'Shortening only from outside or only from inside. Here 9 lilies stand in a piece that comes 4 times in a piece that comes again.', catches: ['every-cut-anew', 'Folds only the whole row', 'Leaves the piece as it is', 'Loses the rest behind the repeats'] },
    { name: 'Repeats of many lengths', size: 200, make: (r, n) => { let [a, b] = ['l', 'lr']; while (b.length < n) [a, b] = [b, b + a]; return { row: b.slice(0, n) } }, breaks: 'Taking the nearest repeat. This row is full of pieces that come two or three times, and they all overlap.', catches: ['every-cut-anew', 'Takes the first repeat it meets'] },
  ],
  random: (r, n) => ({ row: withRepeats(r, n ?? r.int(1, 11), r.pick(['lr', 'lrt', 'lrtoc'])) }),
  worst: (n) => ({ row: 'llrt'.repeat(n).slice(0, n) }),

  approaches: [
    {
      id: 'every-cut-anew',
      name: 'Try every cut, and work out both parts anew',
      time: 'O(3ⁿ)', space: 'O(n²)',
      cost: 'A row of n flowers asks for all its beginnings and all its ends, and each of them does the same. One more flower triples the work. 20 flowers already make a billion calls.',
      idea: [
        'The row as it stands is a label, so begin with that. Then cut it at every place, find the shortest label for both parts in the same way, and put them together.',
        'If the whole row is a smaller piece several times, there is one more label: the number, and in brackets the shortest label of the piece. Keep the shortest of all of them.',
      ],
      right: 'A label is a single flower, one pair of brackets, or several of these in a row. In the last case it can be cut between two of them, and then both halves must be the shortest for their parts. All cuts and the bracket around everything are tried, so the best label is among them.',
      use: 'For up to about 12 flowers, or to check the fast way.',
      views: { row: { type: 'row', label: 'the row, cut in two' }, label: { type: 'row', label: 'label from this cut', index: false }, best: { type: 'row', label: 'shortest label so far', index: false } },
      *steps({ row }) {
        const n = row.length, labels = labelsOf(row), piece = pieceOf(row)
        let best = row
        const draw = (at, say, vars, label = '', tone = {}, mark = 'now') => ({ at, say, vars, row: { cells: row, tone }, label: { cells: label, tone: { [mark]: upTo(label.length) } }, best: { cells: best } })
        yield draw('plain', `Without brackets the label has ${signs(n)}.`, {})
        for (let cut = 1; cut < n; cut++) {
          const a = labels[0][cut], b = labels[cut][n], short = (a + b).length < best.length
          if (short) best = a + b
          yield draw(short ? ['cut', 'keep'] : 'cut', `Cut before place ${cut}. Worked out anew, the parts need ${a.length} and ${b.length}: ${signs(a.length + b.length)}. ${short ? 'That is shorter.' : 'Not shorter.'}`, { cut }, a + b, { now: between(0, cut), pair: between(cut, n) }, short ? 'good' : 'kept')
        }
        const label = piece.length < n ? `${n / piece.length}[${labels[0][piece.length]}]` : '', short = label && label.length < best.length
        if (short) best = label
        yield draw(short ? ['fold', 'wrap'] : 'fold', label ? `The whole row is ${n / piece.length} times ${piece}: ${signs(label.length)}. ${short ? 'That is shorter.' : 'Not shorter.'}` : 'The whole row is no repeat, so no bracket fits around all of it.', {}, label, {}, short ? 'good' : 'kept')
        yield draw('end', `The shortest label has ${signs(best.length)}.`, {}, best, {}, 'good')
        return best
      },
      code: {
        python: `
def shortest_label(row):
    n = len(row)
    best = row                                             #@ plain
    for cut in range(1, n):
        label = shortest_label(row[:cut]) + shortest_label(row[cut:])   #@ cut
        if len(label) < len(best):
            best = label                                   #@ keep
    piece = (row + row).find(row, 1)                       #@ fold
    if piece < n:
        label = f'{n // piece}[{shortest_label(row[:piece])}]'
        if len(label) < len(best):
            best = label                                   #@ wrap
    return best                                            #@ end
`,
        js: `
function shortestLabel(row) {
  const n = row.length;
  let best = row;                                          //@ plain
  for (let cut = 1; cut < n; cut++) {
    const label = shortestLabel(row.slice(0, cut)) + shortestLabel(row.slice(cut));   //@ cut
    if (label.length < best.length) best = label;          //@ keep
  }
  const piece = (row + row).indexOf(row, 1);               //@ fold
  if (piece < n) {
    const label = \`\${n / piece}[\${shortestLabel(row.slice(0, piece))}]\`;
    if (label.length < best.length) best = label;          //@ wrap
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static String shortestLabel(String row) {
    int n = row.length();
    String best = row;                                     //@ plain
    for (int cut = 1; cut < n; cut++) {
      String left = shortestLabel(row.substring(0, cut));
      String label = left + shortestLabel(row.substring(cut));   //@ cut
      if (label.length() < best.length()) best = label;    //@ keep
    }
    int piece = (row + row).indexOf(row, 1);               //@ fold
    if (piece < n) {
      String label = n / piece + "[" + shortestLabel(row.substring(0, piece)) + "]";
      if (label.length() < best.length()) best = label;    //@ wrap
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string shortestLabel(const string& row) {
  size_t n = row.size();
  string best = row;                                       //@ plain
  for (size_t cut = 1; cut < n; cut++) {
    string label = shortestLabel(row.substr(0, cut)) + shortestLabel(row.substr(cut));   //@ cut
    if (label.size() < best.size()) best = label;          //@ keep
  }
  size_t piece = (row + row).find(row, 1);                 //@ fold
  if (piece < n) {
    string label = to_string(n / piece) + "[" + shortestLabel(row.substr(0, piece)) + "]";
    if (label.size() < best.size()) best = label;          //@ wrap
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'every-stretch-once',
      name: 'The best label for every stretch, short ones first',
      time: 'O(n³)', space: 'O(n³)',
      cost: '200 flowers have 20,100 stretches. All their cuts together are 1.3 million, and for each one only two lengths are added up.',
      idea: [
        'Make a table for all stretches of the row, and fill it by length. A single flower is its own label. When a longer stretch comes, the labels of all shorter ones are known.',
        'For each stretch begin with its plain letters. Then try every **cut**: the labels of both parts stand in the table, so only their lengths have to be compared.',
        'Then try to **fold** it. Write the stretch twice in a row and look for it from place 1 on. Where it shows up, one piece has gone by, and the whole stretch is this piece several times. If it only shows up after its full length, it is no repeat. The label of the piece stands in the table too.',
      ],
      right: 'By length, every part of a stretch is finished before the stretch itself. Its shortest label is either plain, or a row of two labels, or one pair of brackets, and all three are tried with the shortest parts. For the brackets the smallest piece is enough: if the piece itself were a repeat, like in 2[3[l]], one larger number would say the same with fewer signs.',
      use: 'The usual way when a stretch is made of two smaller ones or of one thing around it: brackets, chains of products, balloons.',
      views: { row: { type: 'row', label: 'this stretch' }, label: { type: 'row', label: 'its shortest label', index: false }, size: { type: 'grid', label: 'signs of the label, from place to place' } },
      *steps({ row }) {
        const n = row.length, labels = labelsOf(row), seen = new Set(), key = (i, j) => `${i} ${j}`
        const draw = (at, say, vars, i, j, tone = {}, marks = {}) => ({
          at, say, vars,
          row: { cells: row, tone },
          label: { cells: j ? labels[i][j] : '', tone: { good: j ? upTo(labels[i][j].length) : [] } },
          size: { rows: upTo(n).map((a) => upTo(n).map((b) => (seen.has(key(a, b + 1)) ? labels[a][b + 1].length : ''))), top: upTo(n), left: upTo(n), tone: { gone: upTo(n).flatMap((a) => upTo(a).map((b) => [a, b])), ...marks } },
        })
        for (let i = 0; i < n; i++) seen.add(key(i, i + 1))
        yield draw('plain', 'A stretch of one flower is its own label, with 1 sign.', { size: 1 }, 0, 0, {}, { now: upTo(n).map((i) => [i, i]) })
        for (let size = 2; size <= n; size++) {
          const told = [], quiet = []
          for (let i = 0; i + size <= n; i++) {
            const j = i + size, stretch = row.slice(i, j), piece = pieceOf(stretch), label = labels[i][j], times = size / piece.length
            seen.add(key(i, j))
            const folded = times > 1 ? `${times}[${labels[i][i + piece.length]}]` : ''
            if (folded === label) told.push([['stretch', 'fold', 'wrap'], `Places ${i} to ${j - 1} are ${times} times ${piece}. The label ${label} has ${signs(label.length)}, the row has ${size}.`, i, j, { now: between(i, i + piece.length), pair: between(i + piece.length, j) }, { now: [[i, j - 1]], pair: [[i, i + piece.length - 1]] }])
            else if (label.length < size) {
              const cut = between(i + 1, j).find((c) => labels[i][c].length + labels[c][j].length === label.length)
              told.push([['stretch', 'cut', 'keep'], `Places ${i} to ${j - 1}, cut before place ${cut}: ${labels[i][cut].length} + ${labels[cut][j].length} = ${signs(label.length)}.`, i, j, { now: between(i, cut), pair: between(cut, j) }, { now: [[i, j - 1]], pair: [[i, cut - 1], [cut, j - 1]] }])
            } else if (folded && folded.length > size) told.push([['stretch', 'fold'], `Places ${i} to ${j - 1} are ${times} times ${piece}. But ${folded} has ${signs(folded.length)}, so the plain ${size} stay.`, i, j, { now: between(i, i + piece.length), pair: between(i + piece.length, j) }, { now: [[i, j - 1]] }])
            else quiet.push([i, j - 1])
          }
          const show = told.length > 2 ? [told[0], told.at(-1)] : told
          for (const [at, say, i, j, tone, marks] of show) yield draw(at, say, { size }, i, j, tone, marks)
          if (!told.length) yield draw(['stretch', 'plain'], `${size} flowers: no cut and no bracket makes a label shorter than the letters themselves.`, { size }, 0, 0, {}, { now: quiet })
        }
        yield draw('end', `The label for the whole row has ${signs(labels[0][n].length)}: ${labels[0][n].length > 30 ? 'the one above' : labels[0][n]}.`, {}, 0, n, {}, { good: [[0, n - 1]] })
        return labels[0][n]
      },
      code: {
        python: `
def shortest_label(row):
    n = len(row)
    best = [[''] * (n + 1) for _ in range(n + 1)]
    for size in range(1, n + 1):
        for i in range(n - size + 1):
            j = i + size
            stretch = row[i:j]                             #@ stretch
            label = stretch                                #@ plain
            for cut in range(i + 1, j):
                if len(best[i][cut]) + len(best[cut][j]) < len(label):   #@ cut
                    label = best[i][cut] + best[cut][j]    #@ keep
            piece = (stretch + stretch).find(stretch, 1)   #@ fold
            if piece < size:
                folded = f'{size // piece}[{best[i][i + piece]}]'
                if len(folded) < len(label):
                    label = folded                         #@ wrap
            best[i][j] = label
    return best[0][n]                                      #@ end
`,
        js: `
function shortestLabel(row) {
  const n = row.length;
  const best = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(''));
  for (let size = 1; size <= n; size++) {
    for (let i = 0; i + size <= n; i++) {
      const j = i + size, stretch = row.slice(i, j);       //@ stretch
      let label = stretch;                                 //@ plain
      for (let cut = i + 1; cut < j; cut++) {
        if (best[i][cut].length + best[cut][j].length < label.length) {   //@ cut
          label = best[i][cut] + best[cut][j];             //@ keep
        }
      }
      const piece = (stretch + stretch).indexOf(stretch, 1);   //@ fold
      if (piece < size) {
        const folded = \`\${size / piece}[\${best[i][i + piece]}]\`;
        if (folded.length < label.length) label = folded;   //@ wrap
      }
      best[i][j] = label;
    }
  }
  return best[0][n];                                       //@ end
}
`,
        java: `
class Solution {
  static String shortestLabel(String row) {
    int n = row.length();
    String[][] best = new String[n + 1][n + 1];
    for (int size = 1; size <= n; size++) {
      for (int i = 0; i + size <= n; i++) {
        int j = i + size;
        String stretch = row.substring(i, j);              //@ stretch
        String label = stretch;                            //@ plain
        for (int cut = i + 1; cut < j; cut++) {
          if (best[i][cut].length() + best[cut][j].length() < label.length()) {   //@ cut
            label = best[i][cut] + best[cut][j];           //@ keep
          }
        }
        int piece = (stretch + stretch).indexOf(stretch, 1);   //@ fold
        if (piece < size) {
          String folded = size / piece + "[" + best[i][i + piece] + "]";
          if (folded.length() < label.length()) label = folded;   //@ wrap
        }
        best[i][j] = label;
      }
    }
    return best[0][n];                                     //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string shortestLabel(const string& row) {
  int n = row.size();
  vector<vector<string>> best(n + 1, vector<string>(n + 1));
  for (int size = 1; size <= n; size++) {
    for (int i = 0; i + size <= n; i++) {
      int j = i + size;
      string stretch = row.substr(i, size);                //@ stretch
      string label = stretch;                              //@ plain
      for (int cut = i + 1; cut < j; cut++) {
        if (best[i][cut].size() + best[cut][j].size() < label.size()) {   //@ cut
          label = best[i][cut] + best[cut][j];             //@ keep
        }
      }
      int piece = (stretch + stretch).find(stretch, 1);    //@ fold
      if (piece < size) {
        string folded = to_string(size / piece) + "[" + best[i][i + piece] + "]";
        if (folded.size() < label.size()) label = folded;   //@ wrap
      }
      best[i][j] = label;
    }
  }
  return best[0][n];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Folds only the whole row',
      js: `
function shortestLabel(row) {
  const piece = (row + row).indexOf(row, 1);
  if (piece === row.length) return row;
  const label = (row.length / piece) + '[' + shortestLabel(row.slice(0, piece)) + ']';
  return label.length < row.length ? label : row;
}
`,
    },
    { name: 'Leaves the piece as it is', js: wrongWith({ inside: 'stretch.slice(0, piece)' }) },
    { name: 'Folds whenever it can', js: wrongWith({ when: 'true' }) },
    { name: 'Folds only into two halves', js: wrongWith({ piece: 'size % 2 === 0 && stretch.slice(0, size / 2) === stretch.slice(size / 2) ? size / 2 : size' }) },
    { name: 'Loses the rest behind the repeats', js: wrongWith({ piece: '[...stretch].findIndex((_, p) => p > 0 && stretch.startsWith(stretch.slice(p)))', go: 'piece > 0 && 2 * piece <= size' }) },
    {
      name: 'Takes the first repeat it meets',
      js: `
function shortestLabel(row) {
  let label = '', i = 0;
  while (i < row.length) {
    let plain = row[i], fold = '', used = 1;
    for (let p = 1; i + 2 * p <= row.length && !fold; p++) {
      const piece = row.slice(i, i + p);
      let times = 1;
      while (row.startsWith(piece, i + times * p)) times++;
      if (times > 1) {
        used = times * p;
        plain = row.slice(i, i + used);
        fold = times + '[' + (p > 1 ? shortestLabel(piece) : piece) + ']';
      }
    }
    label += fold && fold.length < plain.length ? fold : plain;
    i += used;
  }
  return label;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the whole row', text: 'Most rows are no repeat as a whole, but some of their parts are. Without cuts these parts are never found.', wrong: 'Folds only the whole row', shows: { row: 'tooooo' } },
    { title: 'Not shortening the piece', text: 'The piece between the brackets is a row of its own, and it can have repeats too. Its shortest label stands in the table already.', wrong: 'Leaves the piece as it is', shows: { row: 'rrrrrtrrrrrt' } },
    { title: 'Folding although it costs more', text: 'Brackets and the number cost at least three signs. For a short piece that comes only two or three times this is more than it saves. Always compare the lengths.', wrong: 'Folds whenever it can', shows: { row: 'rtrt' } },
    { title: 'Forgetting that the piece must fit', text: 'In lrlrl each flower equals the one two places before, but lr fits only two and a half times. If you look for repeats in this way, check that the length can be divided.', wrong: 'Loses the rest behind the repeats', shows: { row: 'lrlrlrl' } },
    { title: 'Taking the first repeat from the left', text: 'A small repeat at the beginning can destroy a larger one. Only a comparison of all cuts shows which one is worth it.', wrong: 'Takes the first repeat it meets', shows: { row: 'rrtrrtrrt' } },
  ],
  questions: [
    { q: 'Why does the search in the doubled stretch find the piece?', a: 'If the stretch stands at place p in its own double, then turning it by p places changes nothing. That happens exactly if a piece whose length divides both p and the full length is repeated. The first such p is the length of the smallest piece.' },
    { q: 'Could a larger piece be better than the smallest one?', a: 'No. A larger piece is the smallest one several times, so its label has a number for that, or the letters several times. Then one pair of brackets with the product of both numbers is never longer.' },
    { q: 'Do I have to store all the labels?', a: 'You could store only the lengths and what was done: cut where, or fold with which piece. At the end the label is put together from that. It takes n² numbers instead of n² texts.' },
    { q: 'Can a cut go through a repeat, like 9[o]o for 10 flowers?', a: 'Yes, and it is as long as 10[o]. The step from one digit to two costs one sign, and so does a single flower behind the bracket. Both are found, and any of them may be returned.' },
  ],
  related: ['decode-nested-repeats', 'is-the-text-one-piece-repeated'],
}

// The table of the last way, with one mistake in it
function wrongWith({ piece = '(stretch + stretch).indexOf(stretch, 1)', go = 'piece < size', inside = 'best[i][i + piece]', when = 'folded.length < label.length' }) {
  return `
function shortestLabel(row) {
  const n = row.length;
  const best = Array.from({ length: n + 1 }, () => new Array(n + 1).fill(''));
  for (let size = 1; size <= n; size++) {
    for (let i = 0; i + size <= n; i++) {
      const j = i + size, stretch = row.slice(i, j);
      let label = stretch;
      for (let cut = i + 1; cut < j; cut++) {
        if (best[i][cut].length + best[cut][j].length < label.length) label = best[i][cut] + best[cut][j];
      }
      const piece = ${piece};
      if (${go}) {
        const folded = Math.floor(size / piece) + '[' + ${inside} + ']';
        if (${when}) label = folded;
      }
      best[i][j] = label;
    }
  }
  return best[0][n];
}
`
}
