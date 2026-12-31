const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz'
const times = (k) => ['not at all', 'once', 'twice'][k] ?? `${k} times`
const inBase = (n, base) => (n < 0 ? '-' : '') + (n ? '' : '0') + (() => { let out = ''; for (let q = Math.abs(n); q; q = Math.floor(q / base)) out = DIGITS[q % base] + out; return out })()

// The screws as squares, `base` of them in each column, so a full column is a bag and `base` columns are a box.
// `size` screws make one pack at the moment: full packs in two colours in turn, what is left over in orange, what is settled faint.
// With size 0 nothing has been packed yet
const canDraw = (n, base) => n > 0 && n <= 30 && base <= 6 && Math.ceil(n / base) <= 10
function screws(n, base, size, packs, settled = 0) {
  const open = n - settled, tone = { pair: [], kept: [], now: [], gone: [], plain: [] }
  // Loose packs in two colours in turn as well, so that two of them do not look like one
  for (const i of range(0, n)) tone[size === 0 ? 'plain' : i >= open ? 'gone' : i >= packs * size ? (Math.floor((i - packs * size) / (size / base)) % 2 && size > base ? 'pair' : 'now') : Math.floor(i / size) % 2 ? 'kept' : 'pair'].push([i % base, Math.floor(i / base)])
  delete tone.plain
  return { rows: range(0, base).map((r) => range(0, Math.ceil((n - r) / base)).map(() => '')), tone }
}
// The finished number: the packs of every place next to each other, the single pieces in orange
function sorted(n, base) {
  const tone = { pair: [], kept: [], now: [] }
  let from = 0, pack = 0
  for (let size = base ** Math.floor(Math.log(n) / Math.log(base) + 1e-9); size >= 1; size /= base) for (; from + size <= n; from += size, pack++) for (const i of range(from, from + size)) tone[size === 1 ? 'now' : pack % 2 ? 'kept' : 'pair'].push([i % base, Math.floor(i / base)])
  return { rows: range(0, base).map((r) => range(0, Math.ceil((n - r) / base)).map(() => '')), tone }
}
// The same as a table, for numbers that are too large for squares
const table = (rows, tone = {}) => ({ rows: rows.length ? rows : [['', '', '']], top: ['pieces', 'packs', 'loose'], tone })
// The places with what each of them is worth, the ones on the right
const places = (digits, base, tone = {}) => ({ rows: [digits], top: digits.map((_, i) => { const worth = base ** (digits.length - 1 - i); return worth < 1e5 ? String(worth) : '' }), tone })
const row = (list) => list.map((c) => [0, c])

export default {
  rank: 653,
  title: 'Write a number in another base',
  known: ['base conversion', 'binary and hexadecimal numbers'],
  also: ['convert to base 7', 'decimal to binary', 'decimal to hex', 'number to string with a radix'],
  level: 'easy',
  tags: ['maths', 'digit by digit', 'remainders'],
  topics: [],
  about: 'Write a whole number with the digits of another base, from base 2 up to base 36, zero and negative numbers included.',

  task: [
    'We write numbers with ten digits, so the places are worth 1, 10, 100 and so on. With base 3 there are only the digits 0, 1 and 2, and the places are worth 1, 3, 9, 27. Then 19 is written 201: two nines, no three and a one.',
    'You get a whole number `number` and a `base` from 2 to 36. Return the number as a text in this base. After the digit 9 come the small letters: a stands for 10, b for 11, up to z for 35. A negative number gets a minus in front. Write no zeros in front, only the 0 itself is “0”.',
  ],
  call: {
    name: 'inBase',
    takes: {
      number: { type: 'long', label: 'Number', min: -1000000000000000, max: 1000000000000000, most: 60 },
      base: { type: 'int', label: 'Base', min: 2, max: 36, most: 36 },
    },
    gives: 'string',
  },
  examples: [
    { in: { number: 19, base: 3 }, out: '201', why: '2 · 9 + 0 · 3 + 1 · 1 is 19. The 0 has to be written, or the 2 would only be worth two threes.' },
    { in: { number: 47, base: 16 }, out: '2f', why: '2 · 16 is 32, and 15 more are missing. The digit for 15 is the letter f.' },
    { in: { number: 0, base: 5 }, out: '0', why: 'Zero is written as 0 in every base.' },
    { in: { number: -7, base: 2 }, out: '-111', why: '7 is 4 + 2 + 1, one of each place. The minus stays in front.' },
  ],
  limits: [
    { is: 'Numbers from -1,000,000,000,000,000 to 1,000,000,000,000,000', so: 'In base 2 that is up to 50 digits. In Java and C++ the number needs 64 bits.' },
    { is: 'Bases from 2 to 36', so: 'The ten digits and the 26 letters together make 36 signs, and base 36 uses them all.' },
  ],
  hints: [
    'What are the places worth in base 3? How often does the largest one that fits go into 19, and what is left?',
    'Or begin at the other end. Lay 19 things in bags of 3. What does the one that stays loose tell you about the last digit?',
    'After the first round you have full bags instead of single things. Do the same with the bags.',
  ],
  asks: {
    views: { screws: { type: 'grid', label: '19 screws' }, places: { type: 'grid', label: 'what a place is worth, and its digit' } },
    *steps() {
      const all = (tone) => ({ rows: range(0, 3).map((r) => range(0, r ? 6 : 7).map(() => '')), tone }), nine = (k) => range(0, 9).map((i) => [i % 3, 3 * k + Math.floor(i / 3)])
      const worth = (digits, tone) => ({ rows: [digits], top: ['27', '9', '3', '1'], tone })
      yield { say: 'Here are 19 screws. In base 3 the places are worth 1, 3, 9, 27 and so on, always 3 times as much.', screws: all({}), places: worth(['', '', '', '']) }
      yield { say: 'Two nines and a one make 19. There is no three among them, and that needs a 0.', screws: all({ pair: nine(0), kept: nine(1), now: [[0, 6]] }), places: worth(['', 2, 0, 1], { now: row([1, 2, 3]) }) }
      yield { say: '1 nine, 3 threes and a one are 19 too. But base 3 has no digit 3, only 0, 1 and 2.', screws: all({ pair: nine(0), bad: nine(1), now: [[0, 6]] }), places: worth(['', 1, 3, 1], { bad: [[0, 2]] }) }
      yield { say: 'No zero is written in front. So return the text “201”, not “0201”.', screws: all({ pair: nine(0), kept: nine(1), now: [[0, 6]] }), places: worth(['', 2, 0, 1], { good: row([1, 2, 3]) }) }
    },
  },
  cases: [
    { name: 'Zero in base 2', in: { number: 0, base: 2 } },
    { name: 'Zero in base 36', in: { number: 0, base: 36 } },
    { name: 'The base itself', in: { number: 7, base: 7 } },
    { name: 'One less than the base', in: { number: 35, base: 36 } },
    { name: 'Base 10', in: { number: 1024, base: 10 } },
    { name: 'A power of two', in: { number: 1048576, base: 2 } },
    { name: 'Negative, with letters', in: { number: -48879, base: 16 } },
    { name: 'The largest in base 2', in: { number: 1000000000000000, base: 2 } },
    { name: 'The smallest in base 36', in: { number: -1000000000000000, base: 36 } },
  ],
  large: [1000000, 1000000000000000],
  random: (r, n) => (n ? { number: r.int(Math.ceil(n * 0.9), n) * r.pick([1, -1]), base: r.int(2, 36) } : { number: r.chance(0.2) ? -r.int(1, 60) : r.int(0, 60), base: r.pick([2, 3, 4, 5, 7, 8, 12, 16, 36]) }),
  worst: (n) => ({ number: n, base: 2 }),

  approaches: [
    {
      id: 'largest-place-first',
      name: 'Begin with the largest place that fits',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'The places grow by the base each time, so there are at most 50 of them. Once up to find the largest, once down to write the digits.',
      idea: [
        'It is like paying with coins of 1, 3, 9 and 27. Find the largest coin that is not above the number. How often does it fit? That is the first digit.',
        'Go on with what is left and the next smaller coin, down to the 1. When a coin does not fit at all, write a 0. The digits come in the right order, from left to right.',
      ],
      right: 'After a place has been used as often as it fits, less than one of it is left. The next place is smaller by the factor `base`, so it fits fewer than `base` times, and that is always a valid digit. At the end the ones take care of the last bit, so nothing is lost.',
      use: 'When you want to explain what the digits mean, or when you write them down by hand from left to right.',
      views: { screws: { type: 'grid', label: 'the pieces: packs, and what is loose' }, places: { type: 'grid', label: 'what a place is worth, and its digit' } },
      *steps({ number, base }) {
        const n = Math.abs(number), draw = canDraw(n, base), sign = number < 0 ? '-' : '', lines = []
        let place = 1
        while (place * base <= n) place *= base
        const size = Math.round(Math.log(place) / Math.log(base)) + 1, digits = Array(size).fill('')
        yield { at: 'place', say: `${sign ? `The minus is written first, then go on with ${n}. ` : ''}The largest place that fits is ${place}: ${place * base} is already more than ${n}.`, vars: { place, rest: n }, screws: draw ? screws(n, base, 0, 0) : table([]), places: places(digits, base, { now: [[0, 0]] }) }
        let rest = n, text = ''
        for (let i = 0; i < size; i++, place /= base) {
          const d = Math.floor(rest / place), before = rest
          rest -= d * place
          digits[i] = DIGITS[d]
          text += DIGITS[d]
          lines.push([before, `${d} · ${place}`, rest])
          yield { at: 'digit', say: `${place} goes into ${before} ${times(d)}. The digit is ${DIGITS[d]}${d > 9 ? `, which stands for ${d}` : ''}${i < size - 1 ? `, and ${rest} ${rest === 1 ? 'is' : 'are'} left` : ''}.`, vars: { place, rest }, screws: draw ? screws(before, base, place, d) : table(lines.slice(-4), { now: [[Math.min(lines.length, 4) - 1, 1]] }), places: places(digits, base, { now: [[0, i]], kept: row(range(0, i)) }) }
        }
        yield { at: 'end', say: `All places have their digit. ${number} in base ${base} is “${sign}${text}”.`, vars: { rest }, ...(draw && { screws: sorted(n, base) }), places: places(digits, base, { good: row(range(0, size)) }) }
        return sign + text
      },
      code: {
        python: `
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

def in_base(number, base):
    rest = abs(number)
    place = 1
    while place * base <= rest:              #@ place
        place *= base
    text = "-" if number < 0 else ""
    while place > 0:
        text += DIGITS[rest // place]        #@ digit
        rest %= place                        #@ digit
        place //= base
    return text                              #@ end
`,
        js: `
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

function inBase(number, base) {
  let rest = Math.abs(number), place = 1;
  while (place * base <= rest) place *= base;   //@ place
  let text = number < 0 ? "-" : "";
  while (place >= 1) {
    text += DIGITS[Math.floor(rest / place)];   //@ digit
    rest %= place;                           //@ digit
    place /= base;
  }
  return text;                               //@ end
}
`,
        java: `
class Solution {
  static final String DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

  static String inBase(long number, int base) {
    long rest = Math.abs(number), place = 1;
    while (place * base <= rest) place *= base;   //@ place
    StringBuilder text = new StringBuilder(number < 0 ? "-" : "");
    while (place > 0) {
      text.append(DIGITS.charAt((int) (rest / place)));   //@ digit
      rest %= place;                         //@ digit
      place /= base;
    }
    return text.toString();                  //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
using namespace std;

const string DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

string inBase(long long number, int base) {
  long long rest = llabs(number), place = 1;
  while (place * base <= rest) place *= base;   //@ place
  string text = number < 0 ? "-" : "";
  while (place > 0) {
    text += DIGITS[rest / place];            //@ digit
    rest %= place;                           //@ digit
    place /= base;
  }
  return text;                               //@ end
}
`,
      },
    },
    {
      id: 'pack-again-and-again',
      name: 'Pack again and again, note what stays loose',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'One division for each digit, 50 at most, and one walk to turn the digits around. The size of the largest place is never needed.',
      idea: [
        'Pack the screws: always 3 into a bag. 19 screws fill 6 bags, and 1 screw stays loose. This 1 is the last digit, the number of ones. The remainder of a division says what stays loose, and the result says how many bags there are.',
        'Now the 6 bags are the things to pack: 3 bags go into a box. That makes 2 boxes, and no bag stays loose: the next digit is 0. The 2 boxes do not fill a crate, so the digit in front is 2. Then nothing is left to pack.',
        'The digits were found from the back to the front, so turn them around at the end.',
      ],
      right: [
        'All places except the last are worth a multiple of the base. So they only consist of full bags, and what stays loose must be the last digit. It is below the base, because `base` loose things would have filled another bag.',
        'The bags themselves are a smaller number. Its last digit is the last but one of the whole number, for the same reason. So each round gives the next digit, until there is nothing to pack.',
      ],
      use: 'This is the usual way. The same two lines work for every base, and also when you want to take a normal number apart into its digits.',
      views: { screws: { type: 'grid', label: 'the pieces: packs, and what is loose' }, places: { type: 'grid', label: 'what a place is worth, and its digit' } },
      *steps({ number, base }) {
        const n = Math.abs(number), draw = canDraw(n, base), sign = number < 0 ? '-' : '', out = inBase(n, base), digits = Array(out.length).fill(''), lines = []
        if (n === 0) { yield { at: 'zero', say: 'There is nothing to pack, and without this line the text would stay empty. So the answer is “0”.', vars: {}, screws: table([]), places: places(['0'], base, { good: [[0, 0]] }) }; return '0' }
        yield { at: 'begin', say: `${sign ? `The minus is put in front at the end. Until then pack ${n}` : `Here are ${n} pieces. Pack them`}, always ${base} together.`, vars: { rest: n }, screws: draw ? screws(n, base, 0, 0) : table([]), places: places(digits, base) }
        let rest = n, size = 1, settled = 0
        const NAMES = ['pieces', 'bags', 'boxes', 'crates'], name = (k, level) => (level < 4 ? `${k} ${k === 1 ? ['piece', 'bag', 'box', 'crate'][level] : NAMES[level]}` : `${k} ${k === 1 ? 'pack' : 'packs'} of ${(base ** level).toLocaleString('en-US')}`)
        for (let level = 0; rest > 0; level++) {
          const d = rest % base, packs = Math.floor(rest / base), i = out.length - 1 - level, before = rest
          digits[i] = DIGITS[d]
          lines.push([before, `${packs} · ${base}`, d])
          yield {
            at: 'loose',
            say: `${packs ? `${name(before, level)} make ${name(packs, level + 1)} of ${base}` : `${name(before, level)} ${before === 1 ? 'is' : 'are'} too few for ${level < 3 ? `a ${['bag', 'box', 'crate'][level]}` : 'a larger pack'}`}. ${d ? `${d} ${d === 1 ? 'stays' : 'stay'} loose` : 'Nothing stays loose'}, so the digit is ${DIGITS[d]}.`,
            vars: { rest: before, digit: d }, screws: draw ? screws(n, base, size * base, packs, settled) : table(lines.slice(-4), { now: [[Math.min(lines.length, 4) - 1, 2]] }), places: places(digits, base, { now: [[0, i]], kept: row(range(i + 1, out.length)) }),
          }
          settled += d * size
          size *= base
          rest = packs
        }
        yield { at: 'end', say: `Nothing is left to pack. Read from the largest place, ${number} in base ${base} is “${sign}${out}”.`, vars: { rest }, ...(draw && { screws: sorted(n, base) }), places: places(digits, base, { good: row(range(0, out.length)) }) }
        return sign + out
      },
      code: {
        python: `
DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz"

def in_base(number, base):
    if number == 0:
        return "0"                           #@ zero
    rest, found = abs(number), []            #@ begin
    while rest > 0:
        found.append(DIGITS[rest % base])    #@ loose
        rest //= base                        #@ loose
    if number < 0:
        found.append("-")
    return "".join(reversed(found))          #@ end
`,
        js: `
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

function inBase(number, base) {
  if (number === 0) return "0";              //@ zero
  let rest = Math.abs(number);               //@ begin
  const found = [];
  while (rest > 0) {
    found.push(DIGITS[rest % base]);         //@ loose
    rest = Math.floor(rest / base);          //@ loose
  }
  if (number < 0) found.push("-");
  return found.reverse().join("");           //@ end
}
`,
        java: `
class Solution {
  static final String DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

  static String inBase(long number, int base) {
    if (number == 0) return "0";             //@ zero
    long rest = Math.abs(number);            //@ begin
    StringBuilder found = new StringBuilder();
    while (rest > 0) {
      found.append(DIGITS.charAt((int) (rest % base)));   //@ loose
      rest /= base;                          //@ loose
    }
    if (number < 0) found.append('-');
    return found.reverse().toString();       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
using namespace std;

const string DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

string inBase(long long number, int base) {
  if (number == 0) return "0";               //@ zero
  long long rest = llabs(number);            //@ begin
  string found;
  while (rest > 0) {
    found += DIGITS[rest % base];            //@ loose
    rest /= base;                            //@ loose
  }
  if (number < 0) found += '-';
  reverse(found.begin(), found.end());
  return found;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets to turn the digits around',
      js: `
function inBase(number, base) {
  const digits = "0123456789abcdefghijklmnopqrstuvwxyz";
  let rest = Math.abs(number), text = number < 0 ? "-" : "";
  do { text += digits[rest % base]; rest = Math.floor(rest / base); } while (rest > 0);
  return text;
}
`,
    },
    {
      name: 'Writes 10 and more as two digits',
      js: `
function inBase(number, base) {
  let rest = Math.abs(number), text = "";
  do { text = (rest % base) + text; rest = Math.floor(rest / base); } while (rest > 0);
  return (number < 0 ? "-" : "") + text;
}
`,
    },
    {
      name: 'Gives an empty text for 0',
      js: `
function inBase(number, base) {
  const digits = "0123456789abcdefghijklmnopqrstuvwxyz";
  let rest = Math.abs(number), text = "";
  while (rest > 0) { text = digits[rest % base] + text; rest = Math.floor(rest / base); }
  return (number < 0 ? "-" : "") + text;
}
`,
    },
    {
      name: 'Lets the remainders of a negative number go below 0',
      js: `
function inBase(number, base) {
  const digits = "0123456789abcdefghijklmnopqrstuvwxyz";
  let rest = number, text = "";
  do { text = digits.charAt(rest % base) + text; rest = Math.trunc(rest / base); } while (rest !== 0);
  return text;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the digits in the order they are found', text: 'The first remainder belongs to the ones, and they stand on the right. For 19 in base 3 the remainders come as 1, 0, 2, but the number is 201.', wrong: 'Forgets to turn the digits around', shows: { number: 19, base: 3 } },
    { title: 'Two digits in one place', text: 'In base 16 the remainder can be 15. Written as 15, it takes two places, and 215 looks like a number with three digits. A place holds one sign only, so 15 becomes f.', wrong: 'Writes 10 and more as two digits', shows: { number: 47, base: 16 } },
    { title: 'Nothing at all for 0', text: 'The loop runs as long as something is left. With 0 it never runs, and the text stays empty. Answer 0 before the loop, or let the loop run at least once.', wrong: 'Gives an empty text for 0', shows: { number: 0, base: 5 } },
    { title: 'Remainders below 0', text: 'In JavaScript, Java and C++ the remainder of -7 divided by 2 is -1, and there is no digit for that. Keep the sign in mind, and calculate with 7.', wrong: 'Lets the remainders of a negative number go below 0', shows: { number: -7, base: 2 } },
    { title: 'Leaving out a zero', text: 'When nothing stays loose, that is a digit as well. Without the 0, the 201 becomes 21, and in base 3 that is only 7.' },
  ],
  questions: [
    { q: 'How do I get back to a normal number?', a: 'Go through the digits from the left. Multiply what you have by the base and add the next digit. For 201 in base 3 that is 2, then 2 · 3 + 0 = 6, then 6 · 3 + 1 = 19.' },
    { q: 'What does 10 mean?', a: 'That depends on who writes it. In base 3 it is three, in base 16 it is sixteen: one full pack and nothing loose. So everybody calls their own base 10, whichever it is.' },
    { q: 'Why do computers use base 2 and programmers base 16?', a: 'A wire that is on or off can hold a 0 or a 1, so base 2 fits. But 50 digits are hard to read. Since 16 is 2 · 2 · 2 · 2, one digit in base 16 stands for exactly four in base 2, and the change needs no calculation.' },
    { q: 'Is there nothing ready-made for this?', a: 'JavaScript has `number.toString(base)` and Java has `Long.toString(number, base)`, both for all bases up to 36. Python knows `bin`, `oct` and `hex`, which put a mark such as 0b in front. For other bases you need this loop.' },
  ],
  related: ['column-names-of-a-table', 'how-many-ones-in-base-two', 'add-two-long-numbers'],
}
