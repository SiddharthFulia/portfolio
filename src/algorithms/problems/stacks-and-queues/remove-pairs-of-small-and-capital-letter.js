const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const fits = (a, b) => a !== b && a.toLowerCase() === b.toLowerCase()
const called = (c) => (c === c.toLowerCase() ? `jar ${c}` : `lid ${c}`)
const other = (c) => (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase())
const things = (n) => (n === 1 ? '1 thing' : `${n} things`)

export default {
  rank: 10007,
  title: 'Remove pairs of small and capital letters',
  also: ['make the string great', 'alchemical reduction', 'remove adjacent letters that differ only in case', 'units of opposite polarity react'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'stacks-and-queues': 'collisions-and-removals' },
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'Jars and lids lie in a row, and a jar that touches its own lid is closed and taken away. Which of them stay on the table?',

  task: [
    'Jam jars and lids lie in a long row on a table, in 26 sizes. A small letter is a jar, the capital letter is the lid for it: the lid `G` fits the jar `g` and no other.',
    'When a jar and its lid lie directly side by side, no matter which of them is on the left, the jar is closed and taken away with its lid. The rest is pushed together, so things can touch now that did not touch before.',
    'You get the `row` from left to right. Return what is left when nothing that touches fits any more. That can be an empty text, and the row can be empty from the start.',
  ],
  call: {
    name: 'leftOnTable',
    takes: { row: { type: 'string', label: 'Jars and lids', letters: 'a-zA-Z', lettersSay: 'only letters from a to z, small or capital', least: 0, upTo: 200000, most: 9 } },
    gives: 'string',
  },
  examples: [
    { in: { row: 'tDdTssB' }, out: 'ssB', why: 'The lid D closes the jar d. Now t and T touch and go as well. The two jars s are of the same size, but a jar does not close a jar.' },
    { in: { row: 'gGg' }, out: 'g', why: 'The lid fits both jars and closes only one of them. Whichever it is, a jar g is left.' },
    { in: { row: 'wWRkKr' }, out: '', why: 'First w and W go, then k and K. After that R and r touch, and the table is empty.' },
    { in: { row: 'fuF' }, out: 'fuF', why: 'The jar f has its lid in the row, but the u lies between them for good.' },
  ],
  limits: [
    { is: '0 to 200,000 jars and lids', so: 'Up to 100,000 jars can be closed. Whoever walks along the whole row again for each of them takes billions of steps.' },
    { is: 'Only letters from a to z, small or capital', so: 'In the computer a capital letter and its small one always lie 32 numbers apart: A is 65, a is 97.', met: ({ row }) => /[a-z]/.test(row) && /[A-Z]/.test(row) },
  ],
  hints: [
    'After a jar is taken away, which two things touch that did not touch before?',
    'Lay the row out anew, thing by thing, and take away at once what fits. Which one of all that lie there can the next thing touch?',
    'It only ever touches the last one. If that one goes, the one before it is the last again. Which structure hands you things in this order?',
  ],
  asks: {
    views: { row: { type: 'row', index: false, label: 'jars (small) and lids (capital)' } },
    *steps({ row }) {
      const draw = (say, cells, tone = {}) => ({ say, row: { cells, tone } })
      yield draw('Seven things lie on the table: jars with small letters, lids with capital ones.', row)
      yield draw('The lid D lies beside the jar d. It fits, so both are taken away.', row, { pair: [1, 2] })
      yield draw('The rest is pushed together. Now t and T touch, and they fit as well.', 'tTssB', { pair: [0, 1] })
      yield draw('Two jars of the same size side by side. That is no pair, there is no lid.', 'ssB', { bad: [0, 1] })
      yield draw('Nothing that touches fits any more. Return ssB.', 'ssB', { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'An empty table', in: { row: '' }, breaks: 'Taking the first thing of the row without asking whether there is one. Nothing lies here, and nothing is left.' },
    { name: 'One lid', in: { row: 'Q' }, breaks: 'Losing a thing that has no neighbour. The single lid stays on the table.' },
    { name: 'Two jars of one size', in: { row: 'cc' }, breaks: 'Comparing the letters without looking at small and capital. Two jars are no pair, so both stay.', catches: ['Ignores whether a letter is small or capital'] },
    { name: 'The lid on the left', in: { row: 'Zz' }, breaks: 'Looking only for a jar with its lid on the right. The lid may lie on the left just as well.', catches: ['Takes only jars with the lid on the right'] },
    { name: 'One lid between two jars', in: { row: 'xhHhy' }, breaks: 'Taking away everything that has a fitting neighbour. Both jars touch the lid, but it closes only one.', catches: ['Takes away all that have a fitting neighbour'] },
    { name: 'A box in a box', in: { row: 'KlMmLk' }, breaks: 'Walking along the row only once. L and l meet only after M and m have gone, and K and k after that.', catches: ['Walks along the row only once'] },
    { name: 'The lid lies too far away', in: { row: 'pneP' }, breaks: 'Counting jars and lids of each size. The p and the P are both there, but n and e lie between them.', catches: ['Only counts jars and lids of each size'] },
    { name: 'The table empties in the middle', in: { row: 'bBuVvUi' }, breaks: 'Never expecting the table to be empty. After bB and after uVvU nothing lies there, and then the i comes.', catches: ['Forgets that the table can become empty', 'Walks along the row only once'] },
    { name: 'Largest size, one inside the other', size: 200000, make: 'worst', want: ({ row }) => (row.length % 2 ? 'z' : ''), breaks: 'One walk along the row for each pair. Only the two in the middle fit each time, so that takes 100,000 walks.', catches: ['walk-until-nothing-fits', 'Walks along the row only once'] },
    { name: 'Largest size, jars of one size', size: 200000, make: (r, n) => ({ row: 'j'.repeat(n) }), want: ({ row }) => row, breaks: 'Comparing without small and capital. There is not one lid, so all 200,000 jars stay.', catches: ['Ignores whether a letter is small or capital'] },
    { name: 'Largest size, lid and jar in turn', size: 200000, make: (r, n) => ({ row: 'Oo'.repeat(n >> 1) + (n % 2 ? 'O' : '') }), want: ({ row }) => (row.length % 2 ? 'O' : ''), breaks: 'Waiting for a jar with the lid on its right only, which finds 99,999 pairs here and leaves a lid and a jar.', catches: ['Takes only jars with the lid on the right'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Stopping after one walk. In a long mixed row pairs appear again and again after others have gone.', catches: ['Walks along the row only once', 'Only counts jars and lids of each size'] },
  ],
  random: (r, n = r.int(0, 9)) => ({ row: r.word(n, r.pick(['aA', 'aAbB', 'aAbBcC', 'xXy'])) }),
  worst(n) {
    const half = range(0, n >> 1).map((i) => 'aBcDE'[i % 5])
    return { row: half.join('') + half.reverse().map(other).join('') + (n % 2 ? 'z' : '') }
  },

  approaches: [
    {
      id: 'walk-until-nothing-fits',
      name: 'Walk along the row until nothing fits',
      time: 'O(n²)', space: 'O(n)',
      cost: 'In a row like gHmMhG each walk finds only the pair in the middle. That makes n / 2 walks, for 200,000 things about 10 billion steps in all.',
      idea: [
        'Walk along the row from left to right. If a thing fits the next one, step over both. If not, carry it over into a new row.',
        'The new row may have pairs again, because things have moved together. So walk along that one too, and go on until a walk finds nothing.',
      ],
      right: 'Every walk takes away only things that touch and fit, as the task allows. It makes no difference which pair goes first: two pairs either share nothing, or they share one thing, as in gGg, and then a g is left either way. So all orders end with the same row, and the walks stop only when no pair is left.',
      use: 'To play it through by hand, or for short rows.',
      views: { row: { type: 'row', index: false, label: 'the row now' } },
      *steps({ row }) {
        let walk = 0
        yield { at: 'begin', say: row.length > 1 ? 'Walk along the row and compare each thing with the next one.' : 'Fewer than two things: nothing can touch.', vars: {}, row: { cells: row } }
        for (;;) {
          const out = [], pairs = []
          let rest = ''
          for (let i = 0; i < row.length;) {
            if (i + 1 < row.length && fits(row[i], row[i + 1])) { pairs.push(row[i] + row[i + 1]); out.push(i, i + 1); i += 2 } else { rest += row[i]; i++ }
          }
          walk++
          const stays = rest.length > 0
          if (!pairs.length) {
            yield { at: [...(stays ? ['keep'] : []), 'end'], say: `Walk ${walk} finds nothing that fits. ${row ? `“${row}” is left.` : 'The table is empty.'}`, vars: { walk }, row: { cells: row, tone: { good: range(0, row.length) } } }
            return row
          }
          yield { at: ['pair', ...(stays ? ['keep'] : []), 'again'], say: `Walk ${walk} finds ${pairs.join(' and ')}. ${rest ? `The rest moves together: ${rest}.` : 'Nothing else is there.'} ${rest.length > 1 ? 'New neighbours, so walk again.' : 'Look once more.'}`, vars: { walk }, row: { cells: row, tone: { pair: out } } }
          row = rest
        }
      },
      code: {
        python: `
def left_on_table(row):
    fits = lambda a, b: abs(ord(a) - ord(b)) == 32      #@ begin
    while True:
        rest = []
        i = 0
        while i < len(row):
            if i + 1 < len(row) and fits(row[i], row[i + 1]):
                i += 2                                  #@ pair
            else:
                rest.append(row[i])                     #@ keep
                i += 1
        if len(rest) == len(row):
            return "".join(rest)                        #@ end
        row = rest                                      #@ again
`,
        js: `
function leftOnTable(row) {
  const fits = (a, b) => Math.abs(a - b) === 32;        //@ begin
  let now = [...row].map((c) => c.charCodeAt(0));
  while (true) {
    const rest = [];
    let i = 0;
    while (i < now.length) {
      if (i + 1 < now.length && fits(now[i], now[i + 1])) {
        i += 2;                                         //@ pair
      } else {
        rest.push(now[i]);                              //@ keep
        i++;
      }
    }
    if (rest.length === now.length) {
      return rest.map((x) => String.fromCharCode(x)).join("");   //@ end
    }
    now = rest;                                         //@ again
  }
}
`,
        java: `
class Solution {
  static boolean fits(char a, char b) {
    return Math.abs(a - b) == 32;                       //@ begin
  }

  static String leftOnTable(String row) {
    while (true) {
      StringBuilder rest = new StringBuilder();
      int i = 0;
      while (i < row.length()) {
        if (i + 1 < row.length() && fits(row.charAt(i), row.charAt(i + 1))) {
          i += 2;                                       //@ pair
        } else {
          rest.append(row.charAt(i));                   //@ keep
          i++;
        }
      }
      if (rest.length() == row.length()) {
        return row;                                     //@ end
      }
      row = rest.toString();                            //@ again
    }
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
using namespace std;

bool fits(char a, char b) {
  return abs(a - b) == 32;                              //@ begin
}

string leftOnTable(string row) {
  while (true) {
    string rest;
    size_t i = 0;
    while (i < row.size()) {
      if (i + 1 < row.size() && fits(row[i], row[i + 1])) {
        i += 2;                                         //@ pair
      } else {
        rest += row[i];                                 //@ keep
        i++;
      }
    }
    if (rest.size() == row.size()) {
      return row;                                       //@ end
    }
    row = rest;                                         //@ again
  }
}
`,
      },
    },
    {
      id: 'stack-on-the-table',
      name: 'Keep what is left on a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each thing is laid down once at most and taken away once at most. 200,000 things take 200,000 looks at the last one.',
      idea: [
        'Lay the row out anew on an empty table, one thing after the other, and take away at once what fits. The next thing can only touch the last one that lies there.',
        'If the two fit, both go. If not, the new one becomes the last one. Nobody ever has to go back: when the last one goes, the one before it is the last again and waits for the next thing. Something where only the last entry counts is a stack.',
      ],
      right: 'After every thing, what lies on the table is exactly what is left of the part that was read, and nothing in it fits. A new thing can spoil this at one place only, beside the last one. If that is a pair, it goes, and the table looks as it did before the last one came, which was in order too. So at the end nothing fits, and as the order of the pairs makes no difference, this is the answer.',
      use: 'Always. It fits everything that cancels out with its direct neighbour, like a step forward and a step back.',
      views: { row: { type: 'row', index: false, label: 'the row' }, table: { type: 'stack', label: 'left on the table' } },
      *steps({ row }) {
        const table = []
        const draw = (at, say, i, tone = {}, top = {}) => ({ at, say, vars: {}, row: { cells: row, tone: { gone: range(0, i), ...tone } }, table: { cells: [...table], tone: top } })
        yield draw('begin', row ? 'The table is empty. Lay the things down one after the other.' : 'There is nothing to lay down, so nothing is left.', 0)
        for (let i = 0; i < row.length; i++) {
          const c = row[i], last = table.at(-1)
          if (last !== undefined && fits(last, c)) {
            const below = table.at(-2)
            yield draw('pair', `The ${called(c)} touches the ${called(last)}, and they fit. Both go${below ? `, and ${below} is the last one again` : '. The table is empty'}.`, i, { pair: [i] }, { pair: [table.length - 1] })
            table.pop()
          } else {
            table.push(c)
            yield draw('keep', last === undefined ? `Nothing lies there, so the ${called(c)} touches nothing. It stays.` : last === c ? `The ${called(c)} touches another ${called(c)}. Two ${called(c).slice(0, 3)}s are no pair, so it stays.` : `The ${called(c)} touches the ${called(last)}. They do not fit, so it stays.`, i, { now: [i] }, { now: [table.length - 1] })
          }
        }
        yield draw('end', `The whole row is read. ${table.length ? `${things(table.length)} left: “${table.join('')}”.` : 'The table is empty, so the answer is an empty text.'}`, row.length, {}, { good: range(0, table.length) })
        return table.join('')
      },
      code: {
        python: `
def left_on_table(row):
    table = []                                                  #@ begin
    for c in row:
        if table and abs(ord(table[-1]) - ord(c)) == 32:
            table.pop()                                         #@ pair
        else:
            table.append(c)                                     #@ keep
    return "".join(table)                                       #@ end
`,
        js: `
function leftOnTable(row) {
  const table = [];                                             //@ begin
  for (const c of row) {
    const last = table.length ? table.at(-1).charCodeAt(0) : 0;
    if (Math.abs(last - c.charCodeAt(0)) === 32) {
      table.pop();                                              //@ pair
    } else {
      table.push(c);                                            //@ keep
    }
  }
  return table.join("");                                        //@ end
}
`,
        java: `
class Solution {
  static String leftOnTable(String row) {
    StringBuilder table = new StringBuilder();                  //@ begin
    for (char c : row.toCharArray()) {
      int last = table.length() - 1;
      if (last >= 0 && Math.abs(table.charAt(last) - c) == 32) {
        table.setLength(last);                                  //@ pair
      } else {
        table.append(c);                                        //@ keep
      }
    }
    return table.toString();                                    //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
using namespace std;

string leftOnTable(const string& row) {
  string table;                                                 //@ begin
  for (char c : row) {
    if (!table.empty() && abs(table.back() - c) == 32) {
      table.pop_back();                                         //@ pair
    } else {
      table.push_back(c);                                       //@ keep
    }
  }
  return table;                                                 //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Ignores whether a letter is small or capital',
      js: `
function leftOnTable(row) {
  const table = [];
  for (const c of row) {
    if (table.length && table.at(-1).toLowerCase() === c.toLowerCase()) table.pop();
    else table.push(c);
  }
  return table.join("");
}
`,
    },
    {
      name: 'Walks along the row only once',
      js: `
function leftOnTable(row) {
  let rest = "";
  for (let i = 0; i < row.length; i++) {
    if (i + 1 < row.length && Math.abs(row.charCodeAt(i) - row.charCodeAt(i + 1)) === 32) i++;
    else rest += row[i];
  }
  return rest;
}
`,
    },
    {
      name: 'Takes only jars with the lid on the right',
      js: `
function leftOnTable(row) {
  const table = [];
  for (const c of row) {
    if (table.length && table.at(-1).charCodeAt(0) - c.charCodeAt(0) === 32) table.pop();
    else table.push(c);
  }
  return table.join("");
}
`,
    },
    {
      name: 'Takes away all that have a fitting neighbour',
      js: `
function leftOnTable(row) {
  const fits = (i, j) => Math.abs(row.charCodeAt(i) - row.charCodeAt(j)) === 32;
  for (;;) {
    const rest = [...row].filter((_, i) => !fits(i, i - 1) && !fits(i, i + 1)).join("");
    if (rest.length === row.length) return rest;
    row = rest;
  }
}
`,
    },
    {
      name: 'Only counts jars and lids of each size',
      js: `
function leftOnTable(row) {
  const waiting = new Map(), gone = new Set();
  [...row].forEach((c, i) => {
    const other = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
    if (!waiting.has(c)) waiting.set(c, []);
    if (waiting.get(other)?.length) { gone.add(waiting.get(other).pop()); gone.add(i); }
    else waiting.get(c).push(i);
  });
  return [...row].filter((_, i) => !gone.has(i)).join("");
}
`,
    },
    {
      name: 'Forgets that the table can become empty',
      js: `
function leftOnTable(row) {
  const table = [...row.slice(0, 1)];
  for (const c of row.slice(1)) {
    if (!table.length) break;
    if (Math.abs(table.at(-1).charCodeAt(0) - c.charCodeAt(0)) === 32) table.pop();
    else table.push(c);
  }
  return table.join("");
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing without small and capital', text: 'Turning both letters into small ones tells you that the size is the same. It does not tell you that one is a jar and the other a lid. The two letters have to differ as well.', wrong: 'Ignores whether a letter is small or capital', shows: { row: 'cc' } },
    { title: 'Stopping after one walk', text: 'A pair that goes brings two others together. In the row eRrE the outer two fit, but they touch only after the inner two are gone.', wrong: 'Walks along the row only once', shows: { row: 'eRrE' } },
    { title: 'Using a lid twice', text: 'A lid between two jars of its size touches both. It closes one of them, and the other one stays. Take away two things at a time, never three.', wrong: 'Takes away all that have a fitting neighbour', shows: { row: 'gGg' } },
    { title: 'Counting instead of looking at neighbours', text: 'A jar and a lid of the same size somewhere in the row are not enough. If something between them never goes, they never touch.', wrong: 'Only counts jars and lids of each size', shows: { row: 'fuF' } },
    { title: 'Asking an empty table for its last thing', text: 'The table can become empty in the middle of the row, not only at the beginning. Ask first whether something lies there. Otherwise the program ends with an error or stops too early.', wrong: 'Forgets that the table can become empty', shows: { row: 'nNo' } },
  ],
  questions: [
    { q: 'How do I find out that a letter is the capital one of another?', a: 'Either compare their numbers: a small letter always lies 32 above its capital one. Or compare the letters themselves, which have to differ, and then both as small letters, which have to be equal.' },
    { q: 'Why does the difference of 32 never come from two other letters?', a: 'The capitals have the numbers 65 to 90, the small letters 97 to 122. Two capitals, or two small letters, are at most 25 apart. And from a capital letter on, 32 further is exactly its own small one.' },
    { q: 'Does it matter which pair is taken away first?', a: 'No. Two pairs that share nothing do not disturb each other. Two that share one thing look like gGg, and whichever pair goes, one g stays at the same place.' },
    { q: 'How is this different from removing equal neighbours?', a: 'Only the question whether two neighbours fit is another one. There they have to be equal, here the same letter, once small and once capital. The stack does the same work.' },
  ],
  related: ['remove-equal-neighbours', 'are-the-brackets-closed-properly', 'numbers-that-run-into-each-other', 'remove-runs-of-k-equal-letters', 'stretches-that-cancel-out-completely'],
}
