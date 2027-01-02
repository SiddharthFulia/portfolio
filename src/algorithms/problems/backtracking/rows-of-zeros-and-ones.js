const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rowsWord = (n) => (n === 1 ? '1 row' : `${n.toLocaleString('en-US')} rows`)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(' + ')} + ${xs.at(-1)}` : `${xs[0]}`)

export default {
  rank: 158,
  title: 'All rows of zeros and ones',
  also: ['generate binary strings', 'all binary strings of length n', 'binary numbers with n digits'],
  level: 'easy',
  sections: ['bits'],
  tags: ['backtracking', 'recursion', 'bitmask'],
  topics: ['stacks'],
  about: 'List all rows of n signs, each of them 0 or 1, in rising order.',

  task: [
    'Inside the remote control of a garage door there is a line of `n` tiny switches. Each one is off or on, and the door opens only if they stand exactly like those in the receiver. The slip of paper with the right setting is lost, so all of them have to be tried.',
    'Write a setting as a row of `n` signs, 0 for off and 1 for on. Return all these rows, each once, in rising order: 000 comes first, then 001, 010 and so on up to 111.',
  ],
  call: {
    name: 'allRows',
    takes: { n: { type: 'int', label: 'Number of switches', min: 1, max: 10, most: 4 } },
    gives: 'string[]',
  },
  examples: [
    { in: { n: 3 }, out: ['000', '001', '010', '011', '100', '101', '110', '111'], why: 'Three switches with two positions each: 2 · 2 · 2 = 8 rows.' },
    { in: { n: 2 }, out: ['00', '01', '10', '11'], why: '01 and 10 are different settings. 01 comes first, because it begins with 0.' },
    { in: { n: 1 }, out: ['0', '1'], why: 'A single switch is off or on.' },
  ],
  limits: [
    { is: '1 to 10 switches', so: 'Each switch more doubles the rows. 10 switches give 1,024 rows, 20 would give over a million.' },
  ],
  hints: [
    'Write down all rows for two switches. How do you get the rows for three from them?',
    'In rising order, the first half of all rows begins with 0 and the second half with 1. What stands behind that first sign?',
    'Read the rows for three switches as numbers in base two. What do you notice?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the switches' }, wanted: { type: 'set', label: 'wanted' } },
    *steps() {
      const all = range(0, 8).map((x) => x.toString(2).padStart(3, '0'))
      const draw = (say, row, tone, n, fresh = []) => ({ say, row: { cells: row, tone }, wanted: { cells: all.slice(0, n), tone: { good: fresh } } })
      yield draw('There are three switches, and each is off (0) or on (1). Here all are off.', '000', { now: [0, 1, 2] }, 0)
      yield draw('In rising order, 000 is the first row. After it comes 001.', '001', { now: [2] }, 2, all.slice(0, 2))
      yield draw('This is another setting than 001. The place of the 1 counts, not only how many there are.', '010', { now: [1] }, 3, ['010'])
      yield draw('A row without its zeros, like 10, does not count. Each row needs all three signs.', '10', { bad: [0, 1] }, 3)
      yield draw('In all there are eight rows. Return them as texts, from 000 to 111.', '111', { good: [0, 1, 2] }, 8, all)
    },
  },
  hidden: [
    { name: 'Four switches, 16 rows', in: { n: 4 }, breaks: 'Code that puts the new sign at the end, in two halves.', catches: ['Puts the new sign at the end, in two halves', 'Loses the zeros at the front', 'Turns on only one switch at a time'] },
    { name: 'Five switches, 32 rows', in: { n: 5 }, breaks: 'Code that loses the zeros at the front.', catches: ['Puts the new sign at the end, in two halves', 'Loses the zeros at the front', 'Turns on only one switch at a time'] },
    { name: 'Six switches, 64 rows', in: { n: 6 }, breaks: 'Code that turns on only one switch at a time.', catches: ['Puts the new sign at the end, in two halves', 'Loses the zeros at the front', 'Turns on only one switch at a time'] },
    { name: 'Seven switches, 128 rows', in: { n: 7 }, breaks: 'Code that puts the new sign at the end, in two halves.', catches: ['Puts the new sign at the end, in two halves', 'Loses the zeros at the front', 'Turns on only one switch at a time'] },
    { name: 'Nine switches, 512 rows', in: { n: 9 }, breaks: 'Code that loses the zeros at the front, or that turns on only one switch at a time.', catches: ['Puts the new sign at the end, in two halves', 'Loses the zeros at the front', 'Turns on only one switch at a time'] },
    { name: 'Ten switches, 1,024 rows', in: { n: 10 }, breaks: 'Code that puts the new sign at the end, in two halves.', catches: ['Puts the new sign at the end, in two halves', 'Loses the zeros at the front', 'Turns on only one switch at a time'] },
  ],
  random: (r) => ({ n: r.int(1, 4) }),

  approaches: [
    {
      id: 'in-front-of-the-shorter',
      name: 'Put 0 and 1 in front of the shorter rows',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'There are 2ⁿ rows with n signs each, and all of them have to be written. The shorter rows before them are fewer again: 1 + 2 + 4 + … together stays below 2ⁿ.',
      idea: [
        'Begin with one empty row. To get rows that are one sign longer, take the list twice: once with a 0 in front of each row, then once with a 1.',
        'After n rounds the rows have n signs.',
      ],
      right: 'Every row begins with 0 or with 1, and behind that stands one of the shorter rows. So each row comes about once. The order is right as well: all rows with 0 come before those with 1, and inside both halves the shorter rows are in rising order already.',
      use: 'When you need all rows as a list anyway. The same doubling builds the selections of a list.',
      views: { shorter: { type: 'set', label: 'rows so far' }, longer: { type: 'set', label: 'rows with one sign more' } },
      *steps({ n }) {
        let rows = ['']
        const name = (row) => row || 'empty'
        const draw = (at, say, length, longer, pair, good) => ({ at, say, vars: { signs: length }, shorter: { cells: rows.map(name), tone: { pair: pair.map(name) } }, longer: { cells: longer, tone: { good } } })
        yield draw('begin', 'Begin with a single row without any sign. It will get its signs one by one, from the back to the front.', 0, [], [''], [])
        for (let length = 1; length <= n; length++) {
          const off = rows.map((row) => `0${row}`), on = rows.map((row) => `1${row}`)
          yield draw('zero', length === 1 ? 'Put a 0 in front of the empty row.' : `Put a 0 in front of each of the ${rows.length} rows. Their order stays as it is.`, length, off, rows, off)
          yield draw('one', length === 1 ? 'Then put a 1 in front of the empty row. That makes 2 rows.' : `Take the same ${rows.length} rows again, now with a 1. They come behind the others, since 1 is larger than 0.`, length, [...off, ...on], rows, on)
          rows = [...off, ...on]
        }
        yield draw('end', `Now every row has ${n === 1 ? '1 sign' : `${n} signs`}. These ${rows.length} rows are the answer.`, n, rows, [], rows)
        return rows
      },
      code: {
        python: `
def all_rows(n):
    rows = [""]                                     #@ begin
    for length in range(n):
        off = ["0" + row for row in rows]           #@ zero
        on = ["1" + row for row in rows]            #@ one
        rows = off + on
    return rows                                     #@ end
`,
        js: `
function allRows(n) {
  let rows = [""];                                  //@ begin
  for (let length = 0; length < n; length++) {
    const off = rows.map((row) => "0" + row);       //@ zero
    const on = rows.map((row) => "1" + row);        //@ one
    rows = off.concat(on);
  }
  return rows;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> allRows(int n) {
    List<String> rows = List.of("");                //@ begin
    for (int length = 0; length < n; length++) {
      List<String> longer = new ArrayList<>();
      for (String row : rows) longer.add("0" + row);   //@ zero
      for (String row : rows) longer.add("1" + row);   //@ one
      rows = longer;
    }
    return rows;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> allRows(int n) {
  vector<string> rows = {""};                       //@ begin
  for (int length = 0; length < n; length++) {
    vector<string> longer;
    for (const string& row : rows) longer.push_back("0" + row);   //@ zero
    for (const string& row : rows) longer.push_back("1" + row);   //@ one
    rows = longer;
  }
  return rows;                                      //@ end
}
`,
      },
    },
    {
      id: 'place-by-place',
      name: 'Fill the places one after the other',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'At every place there are two choices, so there are 2ⁿ full rows, and copying one takes n steps. Apart from the answer, only one row is in memory.',
      idea: [
        'Keep one row with n places. Write a 0 at the first place and fill the rest in every possible way. Then write a 1 there and fill the rest once more.',
        'A function does this for one place and calls itself for the next one. When there is no place left, copy the row into the answer.',
      ],
      right: 'At every place both signs are tried with all ways to fill the rest, so no row is left out and none comes twice. Since the 0 is always tried first, the rows come in rising order.',
      use: 'When there are rules to obey, for instance no two ones side by side. Then you leave out a sign at once instead of throwing rows away at the end.',
      views: { row: { type: 'row', label: 'the row' }, found: { type: 'set', label: 'found' } },
      *steps({ n }) {
        const row = Array(n).fill(''), found = []
        const draw = (at, say, tone, place, fresh = []) => ({ at, say, vars: place === undefined ? {} : { place }, row: { cells: row, tone }, found: { cells: found, tone: { good: fresh } } })
        yield draw('begin', `The row has ${n === 1 ? 'one empty place' : `${n} empty places`}. Fill ${n === 1 ? 'it' : 'them from the left to the right'}.`, { now: [0] }, 0)
        function* fill(place) {
          for (const sign of ['0', '1']) {
            row[place] = sign
            row.fill('', place + 1)
            const last = place === n - 1, before = row.slice(0, place).join('')
            if (last) found.push(row.join(''))
            const text = sign === '0' ? `Write a 0 at place ${place} first.` : before ? `All rows that begin with ${before}0 are done. Now write a 1 at place ${place}.` : `All rows that begin with 0 are done. Now write a 1 at place ${place}.`
            yield draw([sign === '0' ? 'zero' : 'one', ...(last ? ['full'] : [])], last ? `Write a ${sign} at place ${place}, the last one. The row ${row.join('')} is full, so copy it.` : text, { kept: range(0, place), [last ? 'good' : 'now']: [place] }, place, last ? [row.join('')] : [])
            if (!last) yield* fill(place + 1)
          }
        }
        yield* fill(0)
        yield draw('end', `Both signs have been tried at every place. That gives ${rowsWord(found.length)}.`, {}, undefined, found)
        return found
      },
      code: {
        python: `
def all_rows(n):
    found = []
    row = [""] * n

    def fill(place):
        if place == n:
            found.append("".join(row))              #@ full
            return
        row[place] = "0"                            #@ zero
        fill(place + 1)
        row[place] = "1"                            #@ one
        fill(place + 1)

    fill(0)                                         #@ begin
    return found                                    #@ end
`,
        js: `
function allRows(n) {
  const found = [];
  const row = Array(n).fill("");

  function fill(place) {
    if (place === n) {
      found.push(row.join(""));                     //@ full
      return;
    }
    row[place] = "0";                               //@ zero
    fill(place + 1);
    row[place] = "1";                               //@ one
    fill(place + 1);
  }

  fill(0);                                          //@ begin
  return found;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> allRows(int n) {
    List<String> found = new ArrayList<>();
    fill(new char[n], 0, found);                    //@ begin
    return found;                                   //@ end
  }

  static void fill(char[] row, int place, List<String> found) {
    if (place == row.length) {
      found.add(new String(row));                   //@ full
      return;
    }
    row[place] = '0';                               //@ zero
    fill(row, place + 1, found);
    row[place] = '1';                               //@ one
    fill(row, place + 1, found);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

void fill(string& row, size_t place, vector<string>& found) {
  if (place == row.size()) {
    found.push_back(row);                           //@ full
    return;
  }
  row[place] = '0';                                 //@ zero
  fill(row, place + 1, found);
  row[place] = '1';                                 //@ one
  fill(row, place + 1, found);
}

vector<string> allRows(int n) {
  vector<string> found;
  string row(n, ' ');
  fill(row, 0, found);                              //@ begin
  return found;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-upwards',
      name: 'Count upwards in base two',
      time: 'O(n · 2ⁿ)', space: 'O(n)',
      cost: 'For each of the 2ⁿ numbers, n bits are read. Apart from the answer only the number and the row in work are kept.',
      idea: [
        'In base two, a number is written with zeros and ones only. The places are worth 1, 2, 4, 8 and so on, from right to left. The numbers from 0 to 2ⁿ − 1 are exactly those that fit into n places.',
        'So count from 0 to 2ⁿ − 1 and write down each number with all its n places, the zeros at the front included.',
      ],
      right: 'Every row stands for one number, and every number for one row: the worth of the places with a 1, added up. So counting through all numbers meets each row once. A larger number has the larger row, because at the first place where two rows differ, a 1 is worth more than all places behind it together.',
      use: 'When a loop is enough and you want no recursion. The number itself can also be kept in place of the row: it is a set of up to 32 switches in a single value.',
      views: { bits: { type: 'grid', label: 'the number in base two' }, found: { type: 'set', label: 'found' } },
      *steps({ n }) {
        const found = [], worth = range(0, n).map((i) => 2 ** (n - 1 - i))
        const draw = (at, say, x, row, fresh = []) => ({ at, say, vars: x === null ? {} : { number: x }, bits: { rows: [row], top: worth.map(String), tone: { good: row.flatMap((d, c) => (d === '1' ? [[0, c]] : [])) } }, found: { cells: found, tone: { good: fresh } } })
        yield draw('begin', `${n === 1 ? 'One place is' : `The ${n} places are`} worth ${worth.length > 1 ? `${worth.slice(0, -1).join(', ')} and 1` : '1'}. So count from 0 to ${2 ** n - 1}.`, null, Array(n).fill(''))
        for (let x = 0; x < 2 ** n; x++) {
          const row = [...x.toString(2).padStart(n, '0')], parts = worth.filter((_, i) => row[i] === '1')
          found.push(row.join(''))
          yield draw(['read', 'keep'], x ? `${x} is ${parts.length > 1 ? listed(parts) : `the worth of a single place`}, so ${parts.length > 1 ? 'these places hold' : 'this place holds'} a 1. The row is ${row.join('')}.` : `0 needs no place, so all of them hold a 0. The row is ${row.join('')}.`, x, row, [row.join('')])
        }
        yield draw('end', `${2 ** n} would need one place more, so stop here. ${rowsWord(found.length).replace(/^./, (c) => c.toUpperCase())} are found.`, null, Array(n).fill(''), found)
        return found
      },
      code: {
        python: `
def all_rows(n):
    found = []
    for number in range(2 ** n):                    #@ begin
        row = ""
        for place in range(n - 1, -1, -1):
            row += str(number >> place & 1)         #@ read
        found.append(row)                           #@ keep
    return found                                    #@ end
`,
        js: `
function allRows(n) {
  const found = [];
  for (let number = 0; number < 2 ** n; number++) {   //@ begin
    let row = "";
    for (let place = n - 1; place >= 0; place--) {
      row += number >> place & 1;                   //@ read
    }
    found.push(row);                                //@ keep
  }
  return found;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> allRows(int n) {
    List<String> found = new ArrayList<>();
    for (int number = 0; number < 1 << n; number++) {   //@ begin
      StringBuilder row = new StringBuilder();
      for (int place = n - 1; place >= 0; place--) {
        row.append(number >> place & 1);            //@ read
      }
      found.add(row.toString());                    //@ keep
    }
    return found;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> allRows(int n) {
  vector<string> found;
  for (int number = 0; number < 1 << n; number++) {   //@ begin
    string row;
    for (int place = n - 1; place >= 0; place--) {
      row += (number >> place & 1) ? '1' : '0';     //@ read
    }
    found.push_back(row);                           //@ keep
  }
  return found;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the new sign at the end, in two halves',
      js: `
function allRows(n) {
  let rows = [""];
  for (let i = 0; i < n; i++) rows = [...rows.map((row) => row + "0"), ...rows.map((row) => row + "1")];
  return rows;
}
`,
    },
    {
      name: 'Loses the zeros at the front',
      js: `
function allRows(n) {
  const rows = [];
  for (let number = 0; number < 2 ** n; number++) rows.push(number.toString(2));
  return rows;
}
`,
    },
    {
      name: 'Turns on only one switch at a time',
      js: `
function allRows(n) {
  const rows = ["0".repeat(n)];
  for (let i = n - 1; i >= 0; i--) rows.push("0".repeat(i) + "1" + "0".repeat(n - 1 - i));
  return rows;
}
`,
    },
  ],
  mistakes: [
    { title: 'The new sign on the wrong side', text: 'If you put all zeros and then all ones behind the shorter rows, every row is there, but the order is wrong: for two switches 10 comes before 01. Put the sign in front, or write both new rows directly after each other.', wrong: 'Puts the new sign at the end, in two halves', shows: { n: 2 } },
    { title: 'Losing the zeros at the front', text: 'Turning a number into base two gives 1 and not 001. The row has to show all switches, also those that are off. Fill it up with zeros until it has n signs.', wrong: 'Loses the zeros at the front', shows: { n: 3 } },
    { title: 'Leaving out mixed settings', text: 'With one switch on at a time you get only n + 1 rows. Any number of switches may be on, in every combination.', wrong: 'Turns on only one switch at a time', shows: { n: 2 } },
  ],
  questions: [
    { q: 'What do these rows have to do with the selections of a list?', a: 'They are the same thing in another form. Let each switch stand for one element: 1 means that it is taken, 0 that it is left out. Then every row is one selection.' },
    { q: 'Can I go through the rows without storing them all?', a: 'Yes. Count upwards and handle each number at once, or hand the rows out one by one with a generator. Then only one row is in memory, however many there are.' },
    { q: 'Is there an order in which only one switch changes from row to row?', a: 'Yes, it is called the Gray code. For two switches: 00, 01, 11, 10. Count x from 0 upwards: row number x is `x ^ (x >> 1)`, written in base two with n signs. Here `x >> 1` is x without its last binary digit, and `^` gives a 1 wherever the two numbers differ.' },
    { q: 'How far can I go?', a: 'Each switch more doubles the work. 20 switches give about a million rows, 30 already a billion. From there on you need an idea that does not look at every row.' },
  ],
  related: ['all-selections-of-a-list', 'move-a-tower-of-disks'],
}
