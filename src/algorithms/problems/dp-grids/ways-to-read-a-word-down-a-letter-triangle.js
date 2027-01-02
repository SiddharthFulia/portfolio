const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
const times = (n) => (n === 1 ? '1 way' : `${n} ways`)
// The letter in row r at place c has the number r(r + 1) / 2 + c in the drawing
const id = (r, c) => (r * (r + 1)) / 2 + c
const shape = (rows) => ({
  pos: rows.flatMap((row, r) => upTo(r + 1).map((c) => [c - r / 2, r * 0.8])),
  edges: rows.slice(1).flatMap((row, r) => upTo(r + 1).flatMap((c) => [[id(r, c), id(r + 1, c)], [id(r, c), id(r + 1, c + 1)]])),
})
const links = (path) => path.slice(1).map((q, i) => [path[i], q])
const letters = (rows, tone = {}, paths = {}) => ({ nodes: rows.flatMap((row) => [...row]), ...shape(rows), tone, paths })
// Counted from the last row upwards: how many ways go on from each place
const readings = ({ rows, word }) => {
  let below = null
  for (let r = rows.length - 1; r >= 0; r--) { const last = below; below = [...rows[r]].map((x, c) => (x !== word[r] ? 0 : last ? last[c] + last[c + 1] : 1)) }
  return below[0]
}

export default {
  rank: 20009,
  title: 'Ways to read a word down a letter triangle',
  also: ['count paths that spell a word', 'word pyramid', 'letter triangle', 'pascal triangle with letters'],
  level: 'easy',
  sections: ['matrices', 'strings'],
  parts: { 'dp-grids': 'edit-distance' },
  tags: ['dynamic programming', 'counting', 'matrix'],
  topics: [],
  about: 'A triangle of letters hangs in an escape room. The lock opens with the number of ways to read the code word from top to bottom.',

  task: [
    'In an escape room a triangle of letters hangs on the wall: one letter in the first row, two in the second, three in the third, and so on. Next to it stands a code word with one letter for each row. The number for the lock is the number of ways to read this word in the triangle.',
    'You begin at the letter on top and go down row by row. From place `c` of a row you get to place `c` or to place `c + 1` of the next one, which are the two letters right below it. The letter you stand on in row `r` has to be `word[r]`.',
    'Return how many different ways there are. Two ways are different if they use a different place in at least one row. If the word cannot be read at all, return 0.',
  ],
  call: {
    name: 'countReadings',
    takes: {
      rows: { type: 'string[]', label: 'Triangle, row by row', least: 1, upTo: 50, most: 5, length: [1, 50], letters: 'a-z', lettersSay: 'only small letters from a to z' },
      word: { type: 'string', label: 'Code word', least: 1, upTo: 50, most: 5, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'long',
    valid: ({ rows, word }) => (rows.some((row, r) => row.length !== r + 1) ? 'The first row has 1 letter, the second 2, the third 3, and so on.' : word.length !== rows.length ? 'The word needs one letter for each row.' : undefined),
  },
  examples: [
    { in: { rows: ['l', 'aa', 'mmo', 'pipp'], word: 'lamp' }, out: 3, why: 'One way runs down the left edge. Two more meet at the m in the middle and go on to the third letter of the last row.' },
    { in: { rows: ['n', 'oo'], word: 'go' }, out: 0, why: 'The word has to begin on top, and there stands an n.' },
    { in: { rows: ['s'], word: 's' }, out: 1, why: 'One row and one letter, and it fits.' },
  ],
  limits: [
    { is: '1 to 50 rows', so: 'If every letter fits, 50 rows have 2⁴⁹ ways, about 563 trillion. That is too many to follow and too large for 32 bits, but still exact in JavaScript.' },
    { is: 'The word has one letter for each row', so: 'The row alone tells you which letter has to stand there.' },
  ],
  hints: [
    'Take one letter in the middle of the triangle that fits. From which places can you come to it?',
    'Say 3 ways lead to the one and 4 ways to the other. How many lead to your letter? And how many if it does not fit?',
    'Write the number of ways next to each letter, row by row from the top. Letters at the edge have only one above them. What do you do with the numbers of the last row?',
  ],
  asks: {
    views: { letters: { type: 'graph', label: 'the triangle on the wall', directed: true } },
    *steps({ rows }) {
      const draw = (say, path = [], tone = 'good') => ({ say, letters: letters(rows, { [tone]: path }, { [tone]: links(path) }) })
      yield draw('The code word is lamp. It begins at the top, and each step goes down to one of two letters.')
      yield draw('Always down to the left: l, a, m, p. That is one way.', [0, 1, 3, 6])
      yield draw('The m in the middle can be reached from both letters a. From the left one: l, a, m, p.', [0, 1, 4, 8])
      yield draw('From the right one it is another way, because it uses another a.', [0, 2, 4, 8])
      yield draw('The p at the right end fits too, but only the o leads to it. So the lock opens with 3.', [5, 9], 'bad')
    },
  },
  hidden: [
    { name: 'One letter that does not fit', in: { rows: ['k'], word: 'z' }, breaks: 'Beginning with 1 without a look at the letter on top.', catches: ['Does not look at the letter on top'] },
    { name: 'Only the top is wrong', in: { rows: ['b', 'oo', 'ooo'], word: 'moo' }, breaks: 'Comparing the letters only from the second row on.', catches: ['Does not look at the letter on top'] },
    { name: 'Down the left edge', in: { rows: ['t', 'ae', 'xoo'], word: 'tax' }, breaks: 'Looking up a place left of the edge. In some languages index -1 is the last number of the row, without any error.', catches: ['Reads past the left edge'] },
    { name: 'Down the right edge', in: { rows: ['t', 'oa', 'eex'], word: 'tax' }, breaks: 'Keeping the number of an earlier row at a letter that does not fit.', catches: ['Leaves an old number where the letter does not fit'] },
    { name: 'Two ways meet', in: { rows: ['d', 'ii', 'xgx'], word: 'dig' }, breaks: 'Counting the last letters that can be reached. There is one g, but two ways lead to it.', catches: ['Counts letters instead of ways'] },
    { name: 'Every letter fits', in: { rows: ['e', 'ee', 'eee', 'eeee'], word: 'eeee' }, breaks: 'Changing the row in place from the left. Then the next letter adds a number that is new already.', catches: ['Changes the row above too early', 'Counts letters instead of ways'] },
    { name: 'The last letter is missing', in: { rows: ['h', 'oo', 'ppp', 'rarr'], word: 'hope' }, breaks: 'Returning the ways to the third row. The word has to be read to its end.', catches: ['Leaves an old number where the letter does not fit'] },
    { name: 'Largest size, every letter fits', size: 50, make: (r, n) => ({ rows: upTo(n).map((k) => 'e'.repeat(k + 1)), word: 'e'.repeat(n) }), want: ({ rows }) => 2 ** (rows.length - 1), breaks: 'Following each way on its own, and numbers with 32 bits. There are 563 trillion ways.', catches: ['follow-every-way', 'Counts letters instead of ways', 'Changes the row above too early', 'Reads past the left edge'] },
    { name: 'Largest size, a few do not fit', size: 50, make: 'random', want: readings, breaks: 'A few gaps do not help whoever follows the ways one by one. Most of them still go on.', catches: ['follow-every-way', 'Leaves an old number where the letter does not fit'] },
    { name: 'Largest size, no last letter', size: 50, make: (r, n) => ({ rows: upTo(n).map((k) => (k === n - 1 ? 'i' : 'e').repeat(k + 1)), word: 'e'.repeat(n) }), want: () => 0, breaks: 'Walking down every way, only to find out each time that the last letter is wrong.', catches: ['follow-every-way', 'Leaves an old number where the letter does not fit'] },
    { name: 'Largest size, another letter on top', size: 50, make: (r, n) => ({ rows: upTo(n).map((k) => (k ? 'e' : 'i').repeat(k + 1)), word: 'e'.repeat(n) }), want: () => 0, breaks: 'Beginning with 1 without a look at the letter on top.', catches: ['Does not look at the letter on top'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 5), word = r.word(size, 'aeot'), fits = n ? 0.94 : r.pick([0.6, 0.8, 0.95])
    return { rows: upTo(size).map((k) => r.list(k + 1, () => (r.chance(fits) ? word[k] : r.word(1, 'aeot'))).join('')), word }
  },
  worst: (n) => ({ rows: upTo(n).map((k) => 'e'.repeat(k + 1)), word: 'e'.repeat(n) }),

  approaches: [
    {
      id: 'follow-every-way',
      name: 'Follow every way down',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each letter that fits leads on to two others, so the work can double with each of the n rows. With 20 rows that is a million steps, with 50 rows more than a quadrillion.',
      idea: [
        'Stand on the top letter. If it is not the one the word needs here, there is no way, so give back 0.',
        'If it fits and this is the last row, you have read the whole word: that is 1 way. Otherwise ask both letters below in the same manner, and add their answers.',
      ],
      right: 'Every way begins on top and turns left or right at each step, and the two calls try both. A wrong letter ends a way at once, and each way that gets through the last row is counted once.',
      use: 'For a few rows, or if you want to see the ways themselves. The same lower part is read again for each way that leads to it.',
      views: { letters: { type: 'graph', label: 'this way', directed: true } },
      *steps({ rows, word }) {
        const n = rows.length
        let found = 0
        function* go(r, c, path) {
          const way = [...path, id(r, c)], read = way.map((_, k) => word[k]).join('')
          if (rows[r][c] !== word[r]) { yield { at: 'back', say: `${r ? `After ${word.slice(0, r)}` : 'On top'} comes ${rows[r][c]} and not ${word[r]}. This way ends here.`, vars: { r, c }, letters: letters(rows, { pair: path, bad: [id(r, c)] }, { pair: links(way) }) }; return 0 }
          if (r === n - 1) { found++; yield { at: 'found', say: `${read} is complete. Way number ${found}.`, vars: { r, c }, letters: letters(rows, { good: way }, { good: links(way) }) }; return 1 }
          return (yield* go(r + 1, c, way)) + (yield* go(r + 1, c + 1, way))
        }
        const total = yield* go(0, 0, [])
        yield { at: 'end', say: `All ways are followed. ${total ? `${times(total)} ${total === 1 ? 'reads' : 'read'} the whole word.` : 'None reads the whole word.'}`, vars: {}, letters: letters(rows) }
        return total
      },
      code: {
        python: `
def count_readings(rows, word):
    def read(r, c):
        if rows[r][c] != word[r]:
            return 0                                       #@ back
        if r == len(rows) - 1:
            return 1                                       #@ found
        return read(r + 1, c) + read(r + 1, c + 1)
    return read(0, 0)                                      #@ end
`,
        js: `
function countReadings(rows, word) {
  function read(r, c) {
    if (rows[r][c] !== word[r]) return 0;                  //@ back
    if (r === rows.length - 1) return 1;                   //@ found
    return read(r + 1, c) + read(r + 1, c + 1);
  }
  return read(0, 0);                                       //@ end
}
`,
        java: `
class Solution {
  static long countReadings(String[] rows, String word) {
    return read(rows, word, 0, 0);                         //@ end
  }

  static long read(String[] rows, String word, int r, int c) {
    if (rows[r].charAt(c) != word.charAt(r)) return 0;     //@ back
    if (r == rows.length - 1) return 1;                    //@ found
    return read(rows, word, r + 1, c) + read(rows, word, r + 1, c + 1);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long readFrom(const vector<string>& rows, const string& word, int r, int c) {
  if (rows[r][c] != word[r]) return 0;                     //@ back
  if (r == (int)rows.size() - 1) return 1;                 //@ found
  return readFrom(rows, word, r + 1, c) + readFrom(rows, word, r + 1, c + 1);
}

long long countReadings(const vector<string>& rows, const string& word) {
  return readFrom(rows, word, 0, 0);                       //@ end
}
`,
      },
    },
    {
      id: 'ways-into-each-letter',
      name: 'Count the ways into each letter',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n rows have n(n + 1) / 2 letters, and each one needs one comparison and one addition. For 50 rows that is 1,275 letters.',
      idea: [
        'Do not ask which ways there are, only **how many lead to each letter**. The one on top has 1 way if it is the first letter of the word, and 0 if not.',
        'Then go down row by row. If a letter does not fit, no way goes through it: 0. If it fits, each way to one of the letters above goes on to it, so **add the two numbers above**. At the edge there is only one.',
        'You only need the numbers of the row above to fill the next one. In the end add up the last row, because the word may end at any of its letters.',
      ],
      right: 'Each way to a letter comes from exactly one of the two places above, so adding counts no way twice and leaves none out. If the numbers of one row are right, those of the next row are right as well, and the first row is easy to check.',
      use: 'For every question that asks how many ways there are and not which ones. Where ways meet again, a number is all you have to carry on.',
      views: { letters: { type: 'graph', label: 'the triangle on the wall', directed: true }, ways: { type: 'graph', label: 'ways that lead to each letter', directed: true } },
      *steps({ rows, word }) {
        const n = rows.length, done = []
        const draw = (at, say, vars, here, from = [], tone = 'now') => {
          const mark = here === undefined ? {} : { [tone]: [here] }, nodes = rows.flatMap((row, r) => upTo(r + 1).map((c) => done[id(r, c)] ?? ''))
          return { at, say, vars, letters: letters(rows, mark), ways: { nodes, ...shape(rows), tone: { ...mark, ...(from.length ? { pair: from } : {}) }, paths: from.length ? { pair: from.map((p) => [p, here]) } : {} } }
        }
        const first = rows[0][0] === word[0]
        done[0] = first ? 1 : 0
        yield draw('top', first ? `On top stands ${word[0]}, and the word begins with it. 1 way.` : `On top stands ${rows[0][0]}, but the word begins with ${word[0]}. 0 ways.`, {}, 0, [], first ? 'now' : 'bad')
        for (let r = 1; r < n; r++) for (let c = 0; c <= r; c++) {
          const fits = rows[r][c] === word[r], from = [...(c > 0 ? [id(r - 1, c - 1)] : []), ...(c < r ? [id(r - 1, c)] : [])], above = from.map((p) => done[p])
          done[id(r, c)] = fits ? sumOf(above) : 0
          yield draw(fits ? ['look', 'add'] : 'look', fits ? (from.length === 1 ? `Row ${r}, place ${c}: ${word[r]} fits. At the edge only one letter is above it, so ${above[0]}.` : `Row ${r}, place ${c}: ${word[r]} fits. Add both numbers above: ${above[0]} + ${above[1]} = ${above[0] + above[1]}.`) : `Row ${r}, place ${c}: ${rows[r][c]} and not ${word[r]}. No way goes through here, 0.`, { r, c }, id(r, c), fits ? from : [], fits ? 'now' : 'bad')
        }
        const last = upTo(n).map((c) => done[id(n - 1, c)]), total = sumOf(last)
        yield { ...draw('end', n === 1 ? `There is only this row, so the answer is ${total}.` : `Add up the last row: ${last.join(' + ')} = ${total}.`, {}), ways: { ...draw('end', '', {}).ways, tone: { good: upTo(n).map((c) => id(n - 1, c)) } } }
        return total
      },
      code: {
        python: `
def count_readings(rows, word):
    ways = [1 if rows[0][0] == word[0] else 0]             #@ top
    for r in range(1, len(rows)):
        below = [0] * (r + 1)
        for c in range(r + 1):
            if rows[r][c] == word[r]:                      #@ look
                from_left = ways[c - 1] if c > 0 else 0
                from_right = ways[c] if c < r else 0
                below[c] = from_left + from_right          #@ add
        ways = below
    return sum(ways)                                       #@ end
`,
        js: `
function countReadings(rows, word) {
  let ways = [rows[0][0] === word[0] ? 1 : 0];             //@ top
  for (let r = 1; r < rows.length; r++) {
    const below = new Array(r + 1).fill(0);
    for (let c = 0; c <= r; c++) {
      if (rows[r][c] !== word[r]) continue;                //@ look
      const fromLeft = c > 0 ? ways[c - 1] : 0;
      const fromRight = c < r ? ways[c] : 0;
      below[c] = fromLeft + fromRight;                     //@ add
    }
    ways = below;
  }
  return ways.reduce((a, b) => a + b, 0);                  //@ end
}
`,
        java: `
class Solution {
  static long countReadings(String[] rows, String word) {
    long[] ways = { rows[0].charAt(0) == word.charAt(0) ? 1 : 0 };   //@ top
    for (int r = 1; r < rows.length; r++) {
      long[] below = new long[r + 1];
      for (int c = 0; c <= r; c++) {
        if (rows[r].charAt(c) != word.charAt(r)) continue;   //@ look
        long fromLeft = c > 0 ? ways[c - 1] : 0;
        long fromRight = c < r ? ways[c] : 0;
        below[c] = fromLeft + fromRight;                   //@ add
      }
      ways = below;
    }
    long total = 0;
    for (long x : ways) total += x;                        //@ end
    return total;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long countReadings(const vector<string>& rows, const string& word) {
  vector<long long> ways = {rows[0][0] == word[0] ? 1 : 0};   //@ top
  for (int r = 1; r < (int)rows.size(); r++) {
    vector<long long> below(r + 1, 0);
    for (int c = 0; c <= r; c++) {
      if (rows[r][c] != word[r]) continue;                 //@ look
      long long fromLeft = c > 0 ? ways[c - 1] : 0;
      long long fromRight = c < r ? ways[c] : 0;
      below[c] = fromLeft + fromRight;                     //@ add
    }
    ways = below;
  }
  long long total = 0;
  for (long long x : ways) total += x;                     //@ end
  return total;
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts letters instead of ways', js: wrongWith({ add: 'Math.max(fromLeft, fromRight)' }) },
    { name: 'Does not look at the letter on top', js: wrongWith({ top: '1' }) },
    { name: 'Reads past the left edge', js: wrongWith({ left: 'ways.at(c - 1)' }) },
    { name: 'Changes the row above too early', js: inPlace({ loop: 'let c = 0; c <= r; c++', other: 'ways[c] = 0' }) },
    { name: 'Leaves an old number where the letter does not fit', js: inPlace({ loop: 'let c = r; c >= 0; c--', other: 'continue' }) },
  ],
  mistakes: [
    { title: 'Counting letters instead of ways', text: 'It is not enough to remember whether a letter can be reached. If two ways lead to it, both go on from there, so the numbers have to be added.', wrong: 'Counts letters instead of ways', shows: { rows: ['b', 'uu', 'xsx'], word: 'bus' } },
    { title: 'Forgetting the top', text: 'The loop often begins with the second row. Then nobody has checked the first letter, and a word that only differs there is found all the same.', wrong: 'Does not look at the letter on top', shows: { rows: ['m', 'ee'], word: 'we' } },
    { title: 'A place left of the edge', text: 'The first letter of a row has only one above it. In Python `ways[-1]` is the last number of the row, so you get no error but a wrong sum.', wrong: 'Reads past the left edge', shows: { rows: ['n', 'oo', 'wxx'], word: 'now' } },
    { title: 'Changing the row too early', text: 'With one row for everything, going from left to right changes a number that the next place still needs. Go from right to left, or fill a new row.', wrong: 'Changes the row above too early', shows: { rows: ['t', 'oo', 'ooo'], word: 'too' } },
    { title: 'Leaving an old number', text: 'If you use one row for everything, a letter that does not fit has to be set to 0. Otherwise the number of the row above stays there and is counted again.', wrong: 'Leaves an old number where the letter does not fit', shows: { rows: ['h', 'ee', 'yoy'], word: 'hey' } },
  ],
  questions: [
    { q: 'Is one single row enough?', a: 'Yes, if you fill it from right to left: the place `c` needs the old numbers at `c - 1` and `c`, and both are still there. Write a 0 where the letter does not fit.' },
    { q: 'What do the numbers look like if every letter fits?', a: 'Then it is Pascal’s triangle: 1, then 1 1, then 1 2 1, then 1 3 3 1. Each row has twice the sum of the one above, which is why 50 rows have 2⁴⁹ ways.' },
    { q: 'Can I also begin with the last row?', a: 'Yes. Then each number says how many ways go on from a letter to the end, and the answer stands on top. You do not have to treat the edge, because every letter has two below it.' },
  ],
  related: ['cheapest-way-down-a-triangle', 'trace-a-word-in-a-grid'],
}

// The second way, with one mistake in it
function wrongWith({ top = 'rows[0][0] === word[0] ? 1 : 0', left = 'c > 0 ? ways[c - 1] : 0', add = 'fromLeft + fromRight' }) {
  return `
function countReadings(rows, word) {
  let ways = [${top}];
  for (let r = 1; r < rows.length; r++) {
    const below = new Array(r + 1).fill(0);
    for (let c = 0; c <= r; c++) {
      if (rows[r][c] !== word[r]) continue;
      const fromLeft = ${left};
      const fromRight = c < r ? ways[c] : 0;
      below[c] = ${add};
    }
    ways = below;
  }
  return ways.reduce((a, b) => a + b, 0);
}
`
}
// One row for everything, with one mistake in it
function inPlace({ loop, other }) {
  return `
function countReadings(rows, word) {
  const ways = new Array(rows.length).fill(0);
  ways[0] = rows[0][0] === word[0] ? 1 : 0;
  for (let r = 1; r < rows.length; r++) {
    for (${loop}) {
      if (rows[r][c] !== word[r]) { ${other}; }
      else ways[c] += c > 0 ? ways[c - 1] : 0;
    }
  }
  return ways.reduce((a, b) => a + b, 0);
}
`
}
