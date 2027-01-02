const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const rowWord = (count) => (count === 1 ? '1 row' : `${count} rows`)
const flipped = (row) => [...row].map((x) => (x === '0' ? '1' : '0')).join('')
const formOf = (row) => (row[0] === '0' ? row : flipped(row))
const plain = (row) => !row.includes('0') || !row.includes('1')
const grid = (rows, tone = {}) => ({ rows: rows.map((row) => [...row]), left: range(0, rows.length), top: range(0, rows[0].length), tone })
const whole = (rows, list) => list.flatMap((i) => range(0, rows[0].length).map((c) => [i, c]))
const bulbs = (r, c) => r.word(c, '01')
const either = (r, row) => (r.chance(0.5) ? row : flipped(row))
const turnAt = (row, c) => row.slice(0, c) + (row[c] === '0' ? '1' : '0') + row.slice(c + 1)
// The true answer on another way, for the large tests: sort by the places where neighbouring bulbs differ
function bySorting({ rows }) {
  const changes = rows.map((row) => { let out = ''; for (let c = 1; c < row.length; c++) out += row[c] === row[c - 1] ? '.' : '|'; return out }).sort()
  let best = 0, run = 0
  for (let i = 0; i < changes.length; i++) { run = i && changes[i] === changes[i - 1] ? run + 1 : 1; best = Math.max(best, run) }
  return best
}
const LONG = 20000, WIDE = 100

export default {
  rank: 2013,
  title: 'Most equal rows after flipping columns',
  also: ['flip columns for maximum number of equal rows', 'rows with all values equal after column flips', 'equal or opposite binary rows'],
  level: 'medium',
  sections: ['matrices'],
  parts: { hashing: 'frequency-counting', matrices: 'rotate-and-transform' },
  tags: ['hash map', 'counting', 'matrix'],
  topics: ['hash-tables', 'arrays'],
  about: 'Each switch flips a whole column of bulbs. In how many rows can all bulbs show the same at once? A form for each row tells it.',

  task: [
    'Bulbs hang on a wall in rows and columns. `rows` has a text for each row, with 1 for a bulb that is on and 0 for one that is off. Below each column there is a switch. It flips the whole column: what was on goes off, and what was off goes on.',
    'A row is plain when all its bulbs show the same, so all are on or all are off. Of two plain rows one may be on and the other off.',
    'Use any switches you like, or none at all. Return the largest number of rows that can be plain at the same time.',
  ],
  call: {
    name: 'mostPlainRows',
    takes: { rows: { type: 'string[]', label: 'Rows of bulbs', letters: '01', lettersSay: 'only 0 for off and 1 for on', least: 1, upTo: LONG, most: 8 } },
    gives: 'int',
    valid: ({ rows }) => {
      if (rows.some((row) => row.length !== rows[0].length)) return 'All rows need the same number of bulbs.'
      if (rows[0].length < 1 || rows[0].length > WIDE) return 'A row has 1 to 100 bulbs.'
    },
  },
  examples: [
    { in: { rows: ['0110', '1011', '1001', '0110', '0011', '1001'] }, out: 4, why: 'Flip the two columns in the middle. Then the first and the fourth row are all off, and the third and the last one are all on.' },
    { in: { rows: ['0100', '1011', '1111', '0000'] }, out: 2, why: 'Without any switch the last two rows are plain. With the switch of column 1, counted from 0, the first two are plain instead. All four at once never work.' },
    { in: { rows: ['1', '0', '1'] }, out: 3, why: 'With a single bulb every row is plain, on or off.' },
  ],
  limits: [
    { is: '1 to 20,000 rows', so: 'There are 200 million pairs of rows. Comparing each pair bulb by bulb takes up to 20 billion steps.' },
    { is: '1 to 100 bulbs in a row', so: 'Too many for one number: 64 bits do not hold a row, and JavaScript is only exact up to 53. Trying all sets of switches is out of the question.', met: ({ rows }) => rows[0].length === WIDE },
  ],
  hints: [
    'Choose one row and make it plain, all off. Which switches does that take? And which other rows become plain with the same switches?',
    'A row comes along when it is equal to the chosen one, or its exact opposite. So the question is how large a group of equal and opposite rows can be.',
    'Give a row and its opposite the same name: flip the row in your mind if it begins with a 1. Then count in a map how often each name comes.',
  ],
  asks: {
    views: { rows: { type: 'grid', label: 'bulbs, 1 is on' } },
    *steps({ rows }) {
      const middle = rows.map((row) => turnAt(turnAt(row, 1), 2)), good = range(0, rows.length).filter((i) => plain(middle[i])), one = rows.map((row) => turnAt(row, 1))
      yield { say: 'Six rows with four bulbs each. No row is plain at the start. Rows and columns count from 0.', rows: grid(rows) }
      yield { say: 'The switch of column 1 flips all six bulbs in it. Now row 1 is plain, but only this one.', rows: grid(one, { now: rows.map((_, i) => [i, 1]), good: whole(rows, [1]) }) }
      yield { say: 'Go back and flip column 1 and column 2. Then the rows 0 and 3 are off, and the rows 2 and 5 are on.', rows: grid(middle, { good: whole(rows, good) }) }
      yield { say: 'The rows 1 and 4 are not plain now. With other switches they could be, but then others would not. The answer is 4.', rows: grid(middle, { good: whole(rows, good), bad: whole(rows, [1, 4]) }) }
    },
  },
  hidden: [
    { name: 'One bulb', in: { rows: ['0'] }, breaks: 'Taking 0 for the answer. A single bulb is a plain row.' },
    { name: 'Rows and their opposites', in: { rows: ['100', '011', '100'] }, breaks: 'Keeping opposite rows apart. With one switch all three rows are plain, one of them on and two off.', catches: ['Takes opposite rows for different', 'Counts only rows that are plain already'] },
    { name: 'No two alike', in: { rows: ['000', '001', '010', '011'] }, breaks: 'Comparing how many bulbs are on. Two of the rows have one bulb on, but never become plain together.', catches: ['Compares only how many bulbs are on'] },
    { name: 'Two plain, three better', in: { rows: ['0000', '0101', '1111', '1010', '0101'] }, breaks: 'Leaving the switches alone. Two rows are plain at the start, but with two switches it can be three others.', catches: ['Counts only rows that are plain already', 'Flips one column at most', 'Counts only neighbouring rows'] },
    { name: 'Two bulbs on in each row', in: { rows: ['0011', '0101', '0110', '1001'] }, breaks: 'Comparing how many bulbs are on. Each row has two, but only the last two rows are opposites.', catches: ['Compares only how many bulbs are on'] },
    { name: 'The last bulb', size: 60, make: (r, n) => { const c = Math.min(n, WIDE) - 2; return { rows: ['0' + '0'.repeat(c) + '0', '0' + '0'.repeat(c) + '1', '1' + '0'.repeat(c) + '0', '1' + '0'.repeat(c) + '1'] } }, breaks: 'Reading a row as a number. With 60 bulbs the last one is rounded away in JavaScript.', catches: ['Reads a row as one number'] },
    { name: 'A hundred bulbs', size: 100, make: (r, n) => { const long = '01'.repeat(50).slice(0, Math.min(n, WIDE) - 4); const rows = ['0001', '0000', '0001', '0111', '0010'].map((end) => '0' + long.slice(1) + end); return { rows: [...rows, turnAt(rows[0], 1)] } }, breaks: 'Reading a row as a number. 100 bulbs are too many even for 64 bits.', catches: ['Reads a row as one number'] },
    { name: 'Seventy columns', size: 70, make: (r, n) => { const long = '1'.repeat(Math.min(n, WIDE) - 2); return { rows: ['00' + long, '01' + long, '00' + long, '10' + flipped(long), '01' + long] } }, breaks: 'Keeping 64 bits of a row. All the difference is in the second bulb, and just the front falls out of the number.', catches: ['Takes opposite rows for different'] },
    { name: 'Largest size, by chance', size: LONG, make: 'random', want: bySorting, breaks: 'Comparing each row with all others, and most of them only differ far behind.', catches: ['each-as-the-goal', 'Takes opposite rows for different'] },
    { name: 'Largest size, all alike', size: LONG, make: (r, n) => { const row = bulbs(r, WIDE); return { rows: r.list(n, () => either(r, row)) } }, want: ({ rows }) => rows.length, breaks: 'Comparing each row with all others to the last bulb. All rows are equal or opposite, so nothing ends early.', catches: ['each-as-the-goal'] },
    { name: 'Largest size, only the end differs', size: LONG, make: (r, n) => { const row = bulbs(r, WIDE - 12); return { rows: r.list(n, () => either(r, row + bulbs(r, 12))) } }, want: bySorting, breaks: 'Cutting long rows short. The first 88 bulbs say nothing here, as all the difference is in the last twelve.', catches: ['each-as-the-goal', 'Reads a row as one number'] },
    { name: 'Largest size, only the front differs', size: LONG, make: (r, n) => { const row = bulbs(r, WIDE - 12), fronts = r.list(30, () => bulbs(r, 12)); return { rows: r.list(n, () => either(r, r.pick(fronts) + row)) } }, want: bySorting, breaks: 'Keeping only the end of a row. The last 88 bulbs are equal or opposite in all rows, and the first twelve decide.', catches: ['Takes opposite rows for different', 'Reads a row as one number'], near: ['each-as-the-goal'] },
    { name: 'Largest size, nothing alike', size: LONG, make: (r, n) => ({ rows: r.list(n, () => bulbs(r, WIDE)) }), want: bySorting, breaks: 'Comparing what comes first only. 20,000 rolled rows make about as many groups.', near: ['each-as-the-goal'] },
  ],
  random: (r, n = 0) => {
    if (!n) { const wide = r.int(1, 5), some = r.list(r.int(1, 3), () => bulbs(r, wide)); return { rows: r.list(r.int(1, 8), () => either(r, r.chance(0.2) ? bulbs(r, wide) : r.pick(some))) } }
    const first = bulbs(r, WIDE), some = r.list(20, () => turnAt(first, r.int(60, WIDE - 1)))
    return { rows: r.list(n, () => either(r, r.chance(0.1) ? bulbs(r, WIDE) : r.pick(some))) }
  },
  worst: (n) => ({ rows: range(0, n).map((i) => (i % 2 ? '01' : '10').repeat(10)) }),

  approaches: [
    {
      id: 'each-as-the-goal',
      name: 'Make one row plain and see who comes along',
      time: 'O(r² · c)', space: 'O(1)',
      growth: false,
      cost: 'r rows are tried as the goal, and for each of them all r rows are compared over up to c bulbs. With 20,000 rows of 100 bulbs that are up to 40 billion bulbs.',
      idea: [
        'Some row will be plain in the end. Take each row as this one, the goal, and flip exactly the columns in which it has a bulb on. Then it is all off.',
        'Any other row is flipped in the same columns. It comes out plain if it was equal to the goal everywhere, or different from it everywhere. So nothing has to be flipped for real, comparing is enough.',
      ],
      right: 'For the best set of switches take one of the rows that are plain with it. If this row is all off, these are exactly the switches of the goal. If it is all on, they are the opposite set, and the opposite set makes the same rows plain. So the best set is among those that are tried.',
      use: 'For some hundred rows, and to understand why only equal and opposite rows go together.',
      views: { rows: { type: 'grid', label: 'bulbs, 1 is on' } },
      *steps({ rows }) {
        let best = 0
        yield { at: 'begin', say: 'Take each row as the goal once. Rows and columns count from 0.', vars: { best }, rows: grid(rows) }
        for (const [goal, row] of rows.entries()) {
          const same = range(0, rows.length).filter((i) => rows[i] === row), other = range(0, rows.length).filter((i) => rows[i] === flipped(row)), count = same.length + other.length, better = count > best
          best = Math.max(best, count)
          const friends = same.filter((i) => i !== goal)
          yield {
            at: 'compare', vars: { goal, count, best }, rows: grid(rows, { now: whole(rows, [goal]), good: whole(rows, friends), pair: whole(rows, other) }),
            say: `Goal is row ${goal}. ${friends.length ? `Equal: ${join(friends)}. ` : 'No other row is equal. '}${other.length ? `Opposite: ${join(other)}. ` : 'None is the opposite. '}That makes ${rowWord(count)}${better ? ', the most so far' : ''}.`,
          }
        }
        yield { at: 'end', say: `Each row was the goal once. At most ${rowWord(best)} can be plain together.`, vars: { best }, rows: grid(rows) }
        return best
      },
      code: {
        python: `
def comes_along(row, goal):
    different = row[0] != goal[0]
    for x, y in zip(row, goal):
        if (x != y) != different:
            return False
    return True

def most_plain_rows(rows):
    best = 0                                       #@ begin
    for goal in rows:
        count = 0                                  #@ compare
        for row in rows:                           #@ compare
            if comes_along(row, goal):             #@ compare
                count += 1                         #@ compare
        best = max(best, count)                    #@ compare
    return best                                    #@ end
`,
        js: `
function comesAlong(row, goal) {
  const different = row[0] !== goal[0];
  for (let c = 1; c < row.length; c++) {
    if ((row[c] !== goal[c]) !== different) return false;
  }
  return true;
}

function mostPlainRows(rows) {
  let best = 0;                                    //@ begin
  for (const goal of rows) {
    let count = 0;                                 //@ compare
    for (const row of rows) {                      //@ compare
      if (comesAlong(row, goal)) count++;          //@ compare
    }
    best = Math.max(best, count);                  //@ compare
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static boolean comesAlong(String row, String goal) {
    boolean different = row.charAt(0) != goal.charAt(0);
    for (int c = 1; c < row.length(); c++) {
      if ((row.charAt(c) != goal.charAt(c)) != different) return false;
    }
    return true;
  }

  static int mostPlainRows(String[] rows) {
    int best = 0;                                  //@ begin
    for (String goal : rows) {
      int count = 0;                               //@ compare
      for (String row : rows) {                    //@ compare
        if (comesAlong(row, goal)) count++;        //@ compare
      }
      best = Math.max(best, count);                //@ compare
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool comesAlong(const string& row, const string& goal) {
  bool different = row[0] != goal[0];
  for (size_t c = 1; c < row.size(); c++) {
    if ((row[c] != goal[c]) != different) return false;
  }
  return true;
}

int mostPlainRows(const vector<string>& rows) {
  int best = 0;                                    //@ begin
  for (const string& goal : rows) {
    int count = 0;                                 //@ compare
    for (const string& row : rows) {               //@ compare
      if (comesAlong(row, goal)) count++;          //@ compare
    }
    best = max(best, count);                       //@ compare
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'form-that-begins-with-off',
      name: 'Count the forms that begin with off',
      time: 'O(r · c)', space: 'O(r · c)',
      growth: false,
      cost: 'Each of the r · c bulbs is read a few times: once to flip its row, and again when the map looks the form up. With 20,000 rows of 100 bulbs that are some million steps.',
      idea: [
        'Two rows can be plain together exactly when they are equal or opposite. So the rows fall into groups, and only one group can win.',
        'A row and its opposite need the same name. One of the two begins with 0. Take that one as the form of both: leave a row that begins with 0, and flip a row that begins with 1.',
        'Count in a map how often each form comes. The largest count is the answer.',
      ],
      right: 'Equal rows have the same form, and so do opposite ones, because exactly one of the two begins with 0. Rows that are neither equal nor opposite have different forms. So each count is the size of one whole group. Flip the columns in which the form has a 1, and just this group becomes plain.',
      use: 'The best way here. Use a form like this whenever several things are to count as equal: turned words, shifted words, fractions that are not reduced.',
      views: { rows: { type: 'grid', label: 'bulbs, 1 is on' }, count: { type: 'map', label: 'form → how many rows' } },
      *steps({ rows }) {
        const count = new Map(), draw = (tone = {}) => ({ pairs: [...count], tone })
        let best = 0
        yield { at: 'begin', say: 'The map is empty. Rows and columns count from 0.', vars: { best }, rows: grid(rows), count: draw() }
        for (const [i, row] of rows.entries()) {
          const form = formOf(row), turned = row[0] === '1'
          yield { at: turned ? ['form', 'flip'] : 'form', say: turned ? `Row ${i} begins with 1, so flip it: ${row} becomes ${form}.` : `Row ${i} begins with 0. Its form is the row itself, ${form}.`, vars: { form, best }, rows: grid(rows, { now: whole(rows, [i]) }), count: draw() }
          count.set(form, (count.get(form) ?? 0) + 1)
          const c = count.get(form), better = c > best, group = range(0, i + 1).filter((j) => formOf(rows[j]) === form)
          best = Math.max(best, c)
          yield { at: 'count', say: c === 1 ? `The form ${form} is new${better ? ', and 1 row is the most so far' : ''}.` : `The form ${form} has come ${c} times now, from the rows ${join(group)}. ${better ? 'That is the most so far' : `The most is still ${best}`}.`, vars: { form, best }, rows: grid(rows, { good: whole(rows, group) }), count: draw({ now: [form] }) }
        }
        const top = [...count].find(([, c]) => c === best)[0]
        yield { at: 'end', say: `The largest group has ${rowWord(best)}. ${top.includes('1') ? `The switches are where ${top} has a 1` : 'It is plain without any switch'}.`, vars: { best }, rows: grid(rows, { good: whole(rows, range(0, rows.length).filter((i) => formOf(rows[i]) === top)) }), count: draw({ good: [top] }) }
        return best
      },
      code: {
        python: `
def most_plain_rows(rows):
    flip = str.maketrans("01", "10")               #@ begin
    count, best = {}, 0                            #@ begin
    for row in rows:
        form = row                                 #@ form
        if row[0] == "1":                          #@ form
            form = row.translate(flip)             #@ flip
        count[form] = count.get(form, 0) + 1       #@ count
        best = max(best, count[form])              #@ count
    return best                                    #@ end
`,
        js: `
function mostPlainRows(rows) {
  const count = new Map();                         //@ begin
  let best = 0;                                    //@ begin
  for (const row of rows) {
    let form = row;                                //@ form
    if (row[0] === '1') {                          //@ form
      form = row.replace(/[01]/g, (x) => (x === '0' ? '1' : '0'));         //@ flip
    }
    count.set(form, (count.get(form) ?? 0) + 1);   //@ count
    best = Math.max(best, count.get(form));        //@ count
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String flip(String row) {
    char[] bulbs = row.toCharArray();
    for (int c = 0; c < bulbs.length; c++) bulbs[c] = bulbs[c] == '0' ? '1' : '0';
    return new String(bulbs);
  }

  static int mostPlainRows(String[] rows) {
    Map<String, Integer> count = new HashMap<>();  //@ begin
    int best = 0;                                  //@ begin
    for (String row : rows) {
      String form = row;                           //@ form
      if (row.charAt(0) == '1') {                  //@ form
        form = flip(row);                          //@ flip
      }
      count.merge(form, 1, Integer::sum);          //@ count
      best = Math.max(best, count.get(form));      //@ count
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int mostPlainRows(const vector<string>& rows) {
  unordered_map<string, int> count;                //@ begin
  int best = 0;                                    //@ begin
  for (const string& row : rows) {
    string form = row;                             //@ form
    if (row[0] == '1') {                           //@ form
      for (char& bulb : form) bulb = bulb == '0' ? '1' : '0';      //@ flip
    }
    best = max(best, ++count[form]);               //@ count
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes opposite rows for different',
      js: `
function mostPlainRows(rows) {
  const count = new Map();
  let best = 0;
  for (const row of rows) {
    count.set(row, (count.get(row) ?? 0) + 1);
    best = Math.max(best, count.get(row));
  }
  return best;
}
`,
    },
    {
      name: 'Counts only rows that are plain already',
      js: `
function mostPlainRows(rows) {
  return rows.filter((row) => !row.includes('0') || !row.includes('1')).length;
}
`,
    },
    {
      name: 'Flips one column at most',
      js: `
function mostPlainRows(rows) {
  const plain = (row) => !row.includes('0') || !row.includes('1');
  const flip = (row, c) => row.slice(0, c) + (row[c] === '0' ? '1' : '0') + row.slice(c + 1);
  let best = rows.filter(plain).length;
  for (let c = 0; c < rows[0].length; c++) {
    best = Math.max(best, rows.filter((row) => plain(flip(row, c))).length);
  }
  return best;
}
`,
    },
    {
      name: 'Compares only how many bulbs are on',
      js: `
function mostPlainRows(rows) {
  const count = new Map();
  let best = 0;
  for (const row of rows) {
    const on = row.split('1').length - 1, form = Math.min(on, row.length - on);
    count.set(form, (count.get(form) ?? 0) + 1);
    best = Math.max(best, count.get(form));
  }
  return best;
}
`,
    },
    {
      name: 'Counts only neighbouring rows',
      js: `
function mostPlainRows(rows) {
  const flip = (row) => row.replace(/[01]/g, (x) => (x === '0' ? '1' : '0'));
  let best = 1, run = 1;
  for (let i = 1; i < rows.length; i++) {
    run = rows[i] === rows[i - 1] || rows[i] === flip(rows[i - 1]) ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}
`,
    },
    {
      name: 'Reads a row as one number',
      js: `
function mostPlainRows(rows) {
  const count = new Map(), all = 2 ** rows[0].length - 1;
  let best = 0;
  for (const row of rows) {
    const number = parseInt(row, 2), form = Math.min(number, all - number);
    count.set(form, (count.get(form) ?? 0) + 1);
    best = Math.max(best, count.get(form));
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the opposite rows', text: 'Counting equal rows finds only half of a group. A row that differs from the goal in every single bulb becomes plain with it, only the other way round.', wrong: 'Takes opposite rows for different', shows: { rows: ['010', '101', '000'] } },
    { title: 'Counting the bulbs that are on', text: 'Two rows with one bulb on each are not alike if it is a different bulb. The places matter, not how many there are.', wrong: 'Compares only how many bulbs are on', shows: { rows: ['100', '010'] } },
    { title: 'A row as one number', text: 'With up to 53 bulbs that works in JavaScript, and with up to 64 in C++ and Java. Beyond that bulbs are lost without a warning: in JavaScript the last ones, in C++ and Java the first ones. A text as the key has no such limit.' },
    { title: 'Flipping step by step', text: 'Taking the one column that helps most and then the next one can get stuck: a row with two wrong bulbs gains nothing from a single switch.', wrong: 'Flips one column at most', shows: { rows: ['0110', '0110', '0000'] } },
  ],
  questions: [
    { q: 'Why not try all sets of switches?', a: 'With c columns there are 2 to the power of c sets, more than a million for 20 columns and a number with 31 digits for 100. Only the sets that make some row plain matter, and there is one for each row.' },
    { q: 'Is there another form that does the same?', a: 'Yes: write down for each bulb whether it is the same as the one to its left. Flipping a whole row does not change that, so a row and its opposite give the same text, which is one letter shorter.' },
    { q: 'Which switches do I have to use?', a: 'Take the form that came most often. Its ones are the columns to flip: then the rows that are equal to the form are all off, and the opposite ones are all on. The set of all other columns does just as well.' },
    { q: 'How would it work with rows and columns that can both be flipped?', a: 'The same answer comes out. Flipping a row turns it into its opposite, and a row and its opposite are in the same group anyway.' },
  ],
  related: ['equal-rows-and-columns', 'line-through-a-wall-with-fewest-cuts', 'group-words-with-the-same-letters'],
}
