const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const need = (rows) => (rows * (rows + 1)) / 2
const rowsOf = (n) => (n === 1 ? '1 row' : `${n} rows`)
const pinsOf = (n) => (n === 1 ? '1 pin' : `${n} pins`)
const DRAWN = 9

// the pins as they stand: row r has r places, numbered from the front
function triangle(rows, pins) {
  const high = Math.min(rows, DRAWN), cells = range(0, high).map((r) => range(0, r + 1).map((c) => { const at = need(r) + c + 1; return at <= pins ? at : '' }))
  return { rows: cells, left: range(1, high + 1).map(String) }
}
const places = (from, to) => range(from, Math.min(to, DRAWN)).flatMap((r) => range(0, r + 1).map((c) => [r, c]))
// two equal triangles put together, one of them upside down
function two(rows, tone = 'now') {
  if (rows > 8) return { rows: [['']], left: [''], tone: {} }
  const cells = range(0, rows).map((r) => range(0, rows + 1).map((c) => (c <= r ? '●' : '○')))
  return { rows: cells, left: range(1, rows + 1).map(String), tone: { [tone]: cells.flatMap((row, r) => row.flatMap((x, c) => (c <= r ? [[r, c]] : []))) } }
}

export default {
  rank: 8004,
  title: 'Full rows from n pins',
  known: ['triangular numbers', 'exponential search'],
  also: ['largest k with 1 + 2 + … + k at most n', 'inverse triangular number', 'triangular root'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'binary-search': 'on-the-answer' },
  tags: ['binary search', 'maths'],
  topics: ['searching'],
  about: 'Pins stand in a triangle, one in the first row, two in the second, and so on. Find out how many rows a given number of pins fills.',

  task: [
    'For a game, pins are set up in a triangle: one pin in row 1, two in row 2, three in row 3, and so on. A row counts only when it is full.',
    'You have `pins` pins. Return how many rows can be filled. Pins that do not fill a row any more are left over.',
  ],
  call: {
    name: 'fullRows',
    takes: { pins: { type: 'long', label: 'Number of pins', min: 1, max: 4000000000000000, most: 40 } },
    gives: 'int',
  },
  examples: [
    { in: { pins: 17 }, out: 5, why: '1 + 2 + 3 + 4 + 5 = 15 pins stand in five full rows. The 2 that are left do not fill row 6.' },
    { in: { pins: 10 }, out: 4, why: '1 + 2 + 3 + 4 uses up all pins, and the fourth row is full.' },
    { in: { pins: 2 }, out: 1, why: 'After the first row one pin is left, and the second row needs two.' },
  ],
  limits: [
    { is: '1 to 4,000,000,000,000,000 pins', so: 'They fill up to 89 million rows. Going through all of them takes a while, halving needs about 50 steps.' },
    { is: 'The number of pins does not fit into 32 bits', so: 'In Java and C++ count in 64 bits. Rows times rows can go beyond even that, if you begin with too many rows.', met: ({ pins }) => pins > 2147483647 },
  ],
  hints: [
    'How many pins do 5 rows take? And 50 rows? Look for a way to say it without adding up 50 numbers.',
    'Put two equal triangles together, one of them upside down. They make a rectangle, and its pins are counted with one multiplication.',
    'More rows never take fewer pins. So try a number of rows, and look only above or only below it from then on. Where should the search end at the top?',
  ],
  asks: {
    views: { stand: { type: 'grid', label: 'the pins, row by row', look: 'map' } },
    *steps({ pins }) {
      yield { say: 'There are 17 pins. Row 1 takes one pin, row 2 takes two, and every row takes one more than the row before.', vars: { pins }, stand: { ...triangle(5, 6), tone: { now: places(0, 3) } } }
      yield { say: 'Rows 4 and 5 take 4 and 5 pins. Now 15 pins stand in five full rows.', vars: { pins }, stand: { ...triangle(5, 15), tone: { now: places(3, 5) } } }
      yield { say: 'The last two pins begin row 6, but it needs six. A row that is not full does not count.', vars: { pins }, stand: { ...triangle(6, 17), tone: { bad: places(5, 6) } } }
      yield { say: 'So the answer is 5.', vars: { pins }, stand: { ...triangle(6, 17), tone: { good: places(0, 5) } } }
    },
  },
  hidden: [
    { name: 'One pin', in: { pins: 1 }, breaks: 'Asking for a pin to be left over. One pin is exactly enough for the first row.', catches: ['Leaves out a row that takes the last pin'] },
    { name: 'One pin short', in: { pins: 20 }, breaks: 'Counting the row that was begun. Row 6 needs six pins, and there are only five left for it.', catches: ['Counts the row that was begun', 'Takes the root of twice the pins'] },
    { name: 'No pin left over', in: { pins: 28 }, breaks: 'Comparing with “less than”. Seven rows take 28 pins, all there are, and the seventh is full.', catches: ['Leaves out a row that takes the last pin'] },
    { name: 'A square number of pins', in: { pins: 36 }, breaks: 'Thinking of a square. 36 pins make a square with six rows, but a triangle with eight.', catches: ['Takes the root of the pins'] },
    { name: 'The fourth row is nearly full', in: { pins: 9 }, breaks: 'Rounding the root of 18 and stopping there. It is a little above 4, but four rows take ten pins.', catches: ['Takes the root of twice the pins'] },
    { name: 'One more than 32 bits can hold', in: { pins: 2147483648 }, breaks: 'Keeping the number of pins in 32 bits. There it becomes negative, and not even the first row can be filled.', catches: ['Keeps the pins in 32 bits'] },
    { name: 'A hundred thousand full rows', in: { pins: 5000050000 }, breaks: 'Multiplying rows by rows in 32 bits. 100,000 times 100,001 is 10 billion, and no pin is left over.', catches: ['Keeps the pins in 32 bits', 'Leaves out a row that takes the last pin'] },
    { name: 'Four quadrillion pins', size: 4000000000000000, make: (r, n) => ({ pins: n }), breaks: 'Filling one row after the other. 89,442,718 of them can be filled.', catches: ['row-by-row: python', 'Keeps the pins in 32 bits'] },
    { name: 'Eighty million rows, nothing left', size: 80000000, make: (r, n) => ({ pins: need(n) }), want: ({ pins }) => Math.round(Math.sqrt(2 * pins) - 0.5), breaks: 'A root that is rounded the wrong way at the very edge. Exactly 80 million rows are full.', catches: ['row-by-row: python', 'Leaves out a row that takes the last pin'] },
    { name: 'Eighty million rows, one pin short', size: 80000000, make: (r, n) => ({ pins: need(n) - 1 }), want: ({ pins }) => Math.round(Math.sqrt(2 * pins + 2) - 0.5) - 1, breaks: 'A number of rows that is close enough, but not right. The last row lacks a single pin out of 80 million.', catches: ['row-by-row: python', 'Counts the row that was begun', 'Takes the root of twice the pins'] },
  ],
  random: (r, n = r.int(4, 38)) => ({ pins: r.int(Math.max(1, Math.floor(n / 2)), n) }),
  worst: (n) => ({ pins: n }),

  approaches: [
    {
      id: 'row-by-row',
      name: 'Fill one row after the other',
      time: 'O(√n)', space: 'O(1)',
      cost: 'n pins fill about √(2n) rows. For 4 quadrillion pins that makes 89 million steps, which a slow language does not manage in time.',
      idea: [
        'Do what you would do with real pins. Fill row 1, then row 2, and take the pins away from those you have.',
        'Stop as soon as the next row needs more pins than are left.',
      ],
      right: 'The rows have to be filled from the front, and each has its fixed size, so there is no choice to make. When the next row cannot be filled, no later one can either, because every row needs more than the one before.',
      use: 'For up to a few billion pins. It needs no formula, so there is little to get wrong.',
      views: { stand: { type: 'grid', label: 'the pins, row by row', look: 'map' } },
      *steps({ pins }) {
        let left = pins, rows = 0
        const last = (() => { let r = 0; while (need(r + 1) <= pins) r++; return r })()
        yield { at: 'begin', say: `${pinsOf(pins)}, and no row is filled yet.`, vars: { left, rows }, stand: { ...triangle(Math.min(last + 1, DRAWN), 0), tone: {} } }
        while (left > rows) {
          rows++
          left -= rows
          yield { at: 'fill', say: `Row ${rows} needs ${pinsOf(rows)}, and there ${left + rows === 1 ? 'is' : 'are'} ${left + rows}. Fill it, then ${left === 1 ? '1 is' : left ? `${left} are` : 'none is'} left.`, vars: { left, rows }, stand: { ...triangle(Math.min(last + 1, DRAWN), need(rows)), tone: { now: places(rows - 1, rows), kept: places(0, rows - 1) } } }
        }
        yield { at: 'done', say: `Row ${rows + 1} needs ${rows + 1}, but ${left === 1 ? 'only 1 is' : left ? `only ${left} are` : 'no pin is'} left. So ${rowsOf(rows)} ${rows === 1 ? 'is' : 'are'} full.`, vars: { left, rows }, stand: { ...triangle(Math.min(last + 1, DRAWN), pins), tone: { good: places(0, rows), bad: places(rows, rows + 1) } } }
        return rows
      },
      code: {
        python: `
def full_rows(pins):
    left, rows = pins, 0          #@ begin
    while left > rows:
        rows += 1                 #@ fill
        left -= rows              #@ fill
    return rows                   #@ done
`,
        js: `
function fullRows(pins) {
  let left = pins, rows = 0;      //@ begin
  while (left > rows) {
    rows++;                       //@ fill
    left -= rows;                 //@ fill
  }
  return rows;                    //@ done
}
`,
        java: `
class Solution {
  static int fullRows(long pins) {
    long left = pins;             //@ begin
    int rows = 0;                 //@ begin
    while (left > rows) {
      rows++;                     //@ fill
      left -= rows;               //@ fill
    }
    return rows;                  //@ done
  }
}
`,
        cpp: `
int fullRows(long long pins) {
  long long left = pins;          //@ begin
  int rows = 0;                   //@ begin
  while (left > rows) {
    rows++;                       //@ fill
    left -= rows;                 //@ fill
  }
  return rows;                    //@ done
}
`,
      },
    },
    {
      id: 'double-and-halve',
      name: 'Double the rows, then halve between two guesses',
      time: 'O(log n)', space: 'O(1)',
      cost: 'For 89 million rows it takes 27 doublings and 26 halvings. Each of them is one multiplication.',
      idea: [
        'Two triangles with `r` rows, one of them upside down, make a rectangle of `r` rows with `r + 1` pins each. So one triangle takes `r · (r + 1) / 2` pins, and you know that without adding up.',
        'Now look for the largest `r` for which the pins are enough. First double it, 1, 2, 4, 8, until it is too much. The answer lies between the last two numbers.',
        'Then halve: try the number in the middle, and keep the half in which yes turns into no.',
      ],
      right: 'A triangle with more rows takes more pins. So there is one border: up to it the pins are enough, above it they are not. `lo` is always a number that works and `hi` one that does not, and the border lies between them. When they are neighbours, `lo` is the last number of rows that works.',
      use: 'When you can say for a guess whether it is too much, but there is no formula for the answer itself. The doubling finds an upper end if you do not know any.',
      views: { guessed: { type: 'line', label: 'number of rows' }, both: { type: 'grid', label: 'two equal triangles make a rectangle', look: 'map' } },
      *steps({ pins }) {
        let rows = 1, top = 1
        while (need(top) <= pins) top *= 2
        const scale = { from: 0, to: top }, tried = []
        const line = (more = {}) => ({ ...scale, points: [...new Set(tried)], at: {}, span: {}, ...more })
        const takes = (n) => (n <= 8 ? `Two triangles with ${rowsOf(n)} make ${n} · ${n + 1} = ${n * (n + 1)}, so one takes ${need(n)}` : `${n} rows take ${n} · ${n + 1} / 2 = ${need(n)}`)
        while (need(rows) <= pins) {
          tried.push(rows)
          yield { at: [...(rows === 1 ? ['begin'] : []), 'double'], say: `${takes(rows)}. ${pinsOf(pins)} ${pins === 1 ? 'is' : 'are'} enough, so double the rows.`, vars: { pins, rows }, guessed: line({ at: { rows }, tone: { good: [rows] } }), both: two(rows, 'good') }
          rows *= 2
        }
        let lo = rows / 2, hi = rows
        tried.splice(0, tried.length, lo, hi)
        yield { at: 'between', say: `${takes(rows)}. That is more than ${pins}. So ${rowsOf(lo)} ${lo === 1 ? 'works and' : 'work,'} ${rows} do not.`, vars: { pins, lo, hi }, guessed: line({ at: { lo, hi }, span: { open: [lo, hi] }, tone: { good: [lo], bad: [hi] } }), both: two(rows, 'bad') }
        while (hi - lo > 1) {
          const guess = Math.floor((lo + hi) / 2), ok = need(guess) <= pins
          if (ok) lo = guess; else hi = guess
          yield { at: ['guess', ok ? 'yes' : 'no'], say: `Try ${guess}, in the middle. ${takes(guess)}. ${ok ? `That is not more than ${pins}, so lo goes up to ${guess}.` : `That is too much, so hi comes down to ${guess}.`}`, vars: { pins, guess, lo, hi }, guessed: line({ points: [lo, hi], at: { lo, hi }, span: { open: [lo, hi] }, tone: { good: [lo], bad: [hi] } }), both: two(guess, ok ? 'good' : 'bad') }
        }
        yield { at: 'done', say: `lo and hi are neighbours: ${rowsOf(lo)} can be filled, ${hi} cannot.`, vars: { pins, lo, hi }, guessed: line({ points: [lo, hi], at: { lo, hi }, tone: { good: [lo], bad: [hi] } }), both: two(lo, 'good') }
        return lo
      },
      code: {
        python: `
def full_rows(pins):
    rows = 1                             #@ begin
    while rows * (rows + 1) // 2 <= pins:
        rows *= 2                        #@ double
    lo, hi = rows // 2, rows             #@ between
    while hi - lo > 1:
        guess = (lo + hi) // 2           #@ guess
        if guess * (guess + 1) // 2 <= pins:
            lo = guess                   #@ yes
        else:
            hi = guess                   #@ no
    return lo                            #@ done
`,
        js: `
function fullRows(pins) {
  let rows = 1;                          //@ begin
  while (rows * (rows + 1) / 2 <= pins) rows *= 2;   //@ double
  let lo = rows / 2, hi = rows;          //@ between
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);   //@ guess
    if (guess * (guess + 1) / 2 <= pins) lo = guess;   //@ yes
    else hi = guess;                     //@ no
  }
  return lo;                             //@ done
}
`,
        java: `
class Solution {
  static int fullRows(long pins) {
    long rows = 1;                       //@ begin
    while (rows * (rows + 1) / 2 <= pins) rows *= 2;   //@ double
    long lo = rows / 2, hi = rows;       //@ between
    while (hi - lo > 1) {
      long guess = (lo + hi) / 2;        //@ guess
      if (guess * (guess + 1) / 2 <= pins) lo = guess;   //@ yes
      else hi = guess;                   //@ no
    }
    return (int) lo;                     //@ done
  }
}
`,
        cpp: `
int fullRows(long long pins) {
  long long rows = 1;                    //@ begin
  while (rows * (rows + 1) / 2 <= pins) rows *= 2;   //@ double
  long long lo = rows / 2, hi = rows;    //@ between
  while (hi - lo > 1) {
    long long guess = (lo + hi) / 2;     //@ guess
    if (guess * (guess + 1) / 2 <= pins) lo = guess;   //@ yes
    else hi = guess;                     //@ no
  }
  return lo;                             //@ done
}
`,
      },
    },
    {
      id: 'root-and-a-look',
      name: 'Take a root and look once',
      time: 'O(1)', space: 'O(1)',
      cost: 'One root, one multiplication and one comparison, for 17 pins as well as for 4 quadrillion.',
      idea: [
        'Double the pins. Then the question is: what is the largest rectangle of `r` rows with `r + 1` pins each? That is nearly a square, with just one column more.',
        'So take the side of the largest square, the root of twice the pins, rounded down. Then see whether one more column still fits. If it does, this is the answer, otherwise it is one less.',
      ],
      right: 'Let s be the rounded root, so s · s fits into the doubled pins and (s + 1) · (s + 1) does not. The rectangle for s + 1 rows is even larger than that square, so it never fits. The rectangle for s − 1 rows is (s − 1) · s and smaller than s · s, so it always fits. Only s itself is open, and that is what the comparison settles.',
      use: 'When there is a formula that is right or almost right. Let it give a number, and check the number with whole numbers.',
      views: { both: { type: 'grid', label: 'twice the pins: a square and one more column', look: 'map' } },
      *steps({ pins }) {
        const twice = 2 * pins, s = Math.floor(Math.sqrt(twice)), fits = s * (s + 1) <= twice, small = s <= 8
        const cells = (square, column) => (small ? { rows: range(0, s).map((r) => range(0, s + 1).map((c) => (c < s ? (square ? r * s + c + 1 : '') : column ? (s * s + r + 1 <= twice ? s * s + r + 1 : '') : ''))), left: range(1, s + 1).map(String) } : { rows: [['']], left: [''] })
        const block = small ? range(0, s).flatMap((r) => range(0, s).map((c) => [r, c])) : [], column = small ? range(0, s).map((r) => [r, s]) : []
        yield { at: 'twice', say: `Two triangles make a rectangle with one column more than rows. For two of them there are 2 · ${pins} = ${twice} pins.`, vars: { pins, twice }, both: { ...cells(false, false), tone: {} } }
        yield { at: 'root', say: `The largest square with at most ${twice} pins has a side of ${s}, because ${s} · ${s} = ${s * s} and ${s + 1} · ${s + 1} = ${(s + 1) * (s + 1)}.`, vars: { twice, rows: s }, both: { ...cells(true, false), tone: { now: block } } }
        yield { at: 'look', say: `Does one more column fit? That makes ${s} · ${s + 1} = ${s * (s + 1)}, ${fits ? `and ${twice} pins are enough` : `and ${twice} pins are not enough`}.`, vars: { twice, rows: s }, both: { ...cells(true, true), tone: { kept: block, [fits ? 'good' : 'bad']: column } } }
        yield { at: fits ? 'fits' : 'less', say: fits ? `So ${rowsOf(s)} can be filled.` : `So ${rowsOf(s)} are too many, and ${s - 1} is the answer.`, vars: { rows: fits ? s : s - 1 }, both: { ...cells(true, true), tone: { good: small ? range(0, fits ? s : s - 1).flatMap((r) => range(0, r + 1).map((c) => [r, c])) : [] } } }
        return fits ? s : s - 1
      },
      code: {
        python: `
from math import isqrt

def full_rows(pins):
    twice = 2 * pins                 #@ twice
    rows = isqrt(twice)              #@ root
    if rows * (rows + 1) <= twice:   #@ look
        return rows                  #@ fits
    return rows - 1                  #@ less
`,
        js: `
function fullRows(pins) {
  const twice = 2 * pins;                     //@ twice
  const rows = Math.floor(Math.sqrt(twice));  //@ root
  if (rows * (rows + 1) <= twice) return rows;   //@ look fits
  return rows - 1;                            //@ less
}
`,
        java: `
class Solution {
  static int fullRows(long pins) {
    long twice = 2 * pins;                    //@ twice
    long rows = (long) Math.sqrt(twice);      //@ root
    if (rows * (rows + 1) <= twice) return (int) rows;   //@ look fits
    return (int) rows - 1;                    //@ less
  }
}
`,
        cpp: `
#include <cmath>
using namespace std;

int fullRows(long long pins) {
  long long twice = 2 * pins;                 //@ twice
  long long rows = sqrt((double)twice);       //@ root
  if (rows * (rows + 1) <= twice) return rows;   //@ look fits
  return rows - 1;                            //@ less
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the row that was begun',
      js: `
function fullRows(pins) {
  let left = pins, rows = 0;
  while (left > 0) { rows++; left -= rows; }
  return rows;
}
`,
    },
    {
      name: 'Takes the root of the pins',
      js: `
function fullRows(pins) {
  return Math.floor(Math.sqrt(pins));
}
`,
    },
    {
      name: 'Takes the root of twice the pins',
      js: `
function fullRows(pins) {
  return Math.floor(Math.sqrt(2 * pins));
}
`,
    },
    {
      name: 'Leaves out a row that takes the last pin',
      js: `
function fullRows(pins) {
  let lo = 0, hi = 100000000;
  while (hi - lo > 1) {
    const guess = Math.floor((lo + hi) / 2);
    if (guess * (guess + 1) / 2 < pins) lo = guess;
    else hi = guess;
  }
  return lo;
}
`,
    },
    {
      name: 'Keeps the pins in 32 bits',
      js: `
function fullRows(pins) {
  let left = pins | 0, rows = 0;
  while (left > rows) { rows++; left -= rows; }
  return rows;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the row that was begun', text: 'Going on while there are pins left counts a row that will not get full. Ask before each row whether the pins are enough for it, and only then count it.', wrong: 'Counts the row that was begun', shows: { pins: 17 } },
    { title: 'Forgetting that the rows grow', text: 'The root of the pins belongs to a square, in which all rows are equally long. A triangle with the same number of pins has more rows, as its first ones are short.', wrong: 'Takes the root of the pins', shows: { pins: 17 } },
    { title: 'Trusting the root of twice the pins', text: 'This is right most of the time and one too many now and then, because the rectangle is a bit larger than a square. Check the number once and go one down if it does not fit.', wrong: 'Takes the root of twice the pins', shows: { pins: 9 } },
    { title: 'Less than instead of at most', text: 'If the pins run out exactly with a row, this row is full. The comparison needs the equal sign: rows · (rows + 1) / 2 ≤ pins.', wrong: 'Leaves out a row that takes the last pin', shows: { pins: 10 } },
    { title: 'Beginning with the number of pins as the upper end', text: 'Half of 4 quadrillion, multiplied by itself, is far beyond 64 bits, and Java and C++ then go on with a wrong number without a word. Double upwards from 1, or compare with a division instead.' },
  ],
  questions: [
    { q: 'Where does rows · (rows + 1) / 2 come from?', a: 'Put a second triangle upside down next to the first. Each row then has one pin more than there are rows, because a short row meets a long one. That makes rows · (rows + 1) pins for two triangles.' },
    { q: 'Why double first and not begin with a large number?', a: 'The doubling stops at most one step too far, so the numbers stay small. 134 million rows are the most that is ever tried. With the number of pins as the upper end, the product would get too large.' },
    { q: 'Is halving of any use when there is a formula?', a: 'Here the formula is quicker. But it only works because this sum can be turned around. If row r needed r pins and one more for every prime below r, there would be no formula, and halving would still do.' },
    { q: 'Can the root be wrong because of rounding?', a: 'For numbers of this size it can come out as the next whole number when the true value lies just below it. The comparison in whole numbers then takes it back by one, so the answer is still right.' },
  ],
  related: ['whole-square-root', 'machines-that-make-k-pieces'],
}
