const digit = (text, i) => (i < 0 ? 0 : Number(text[i]))
// The sum as on paper: one column more than the longer number has digits
const paper = (first, second) => {
  const wide = Math.max(first.length, second.length) + 1
  const line = (text) => [...text.padStart(wide)].map((x) => (x === ' ' ? '' : x))
  return { wide, rows: [Array(wide).fill(''), line(first), line(second), Array(wide).fill('')], left: ['carry', 'first', 'second', 'sum'] }
}
const PAIR = 2 // digits of a block in the drawing, the code takes nine

export default {
  rank: 218,
  title: 'Add two long numbers',
  known: ['column addition'],
  also: ['add strings', 'big integer addition', 'large number arithmetic'],
  level: 'easy',
  sections: ['two-pointers'],
  tags: ['simulation', 'maths', 'two pointers'],
  topics: ['arrays'],
  about: 'Two numbers are given as text with thousands of digits. Work out their sum and return it as text.',

  task: [
    'Two museums have counted the grains of sand in their halls. The counts have so many digits that no normal number type can hold them, so they come as text.',
    'You get `first` and `second`. Both consist of digits only and have no zeros in front, only the number 0 itself is “0”. Return their sum in the same form. Number types without a limit, such as `BigInt`, are not meant here: the task is how such a type does it.',
  ],
  call: {
    name: 'addLongNumbers',
    takes: {
      first: { type: 'string', label: 'First number', least: 1, upTo: 10000, most: 17, letters: '0-9', lettersSay: 'only digits' },
      second: { type: 'string', label: 'Second number', least: 1, upTo: 10000, most: 17, letters: '0-9', lettersSay: 'only digits' },
    },
    gives: 'string',
    valid: ({ first, second }) => (/^0./.test(first) || /^0./.test(second) ? 'The numbers have no zeros in front, please.' : undefined),
  },
  examples: [
    { in: { first: '985', second: '47' }, out: '1032', why: '900 + 100 + 32. The tens and ones fill up another hundred, and that makes a fourth digit.' },
    { in: { first: '3', second: '997' }, out: '1000', why: 'The 1 that is carried runs through all columns.' },
    { in: { first: '40000000000000001', second: '2' }, out: '40000000000000003', why: 'In a normal number of JavaScript the last digit would be lost: 40000000000000001 has too many digits for it.' },
  ],
  limits: [
    { is: '1 to 10,000 digits in each number', so: '64 bits end after 19 digits. So the digits have to be added one by one, or in small groups.' },
    { is: 'No zeros in front, except in “0”', so: 'The answer must not have any either.', met: ({ first, second }) => first === '0' || second === '0' },
  ],
  hints: [
    'Think of the way it is taught in school, with pencil and squared paper. Where do you begin to write, and why there?',
    'Each column has at most three things to add: two digits and what was carried. How large can that get, and what is written down?',
    'One number may be shorter, and at the very end something may still be carried. How can one loop take care of both?',
  ],
  asks: {
    views: { paper: { type: 'grid', label: 'the two numbers, one below the other' } },
    *steps({ first, second }) {
      const { rows, left } = paper(first, second)
      const draw = (say, tone = {}, sum = ['', '', '', '']) => ({ say, paper: { rows: [...rows.slice(1, 3), sum], left: left.slice(1), tone } })
      yield draw('You get two numbers as text, not as numbers. There may be thousands of digits.')
      yield draw('The last digits belong together: 5 and 7 are the ones, 8 and 4 the tens.', { pair: [[0, 3], [1, 3], [0, 2], [1, 2]] })
      yield draw('Lining them up at the front would be wrong. The 9 is worth 900 and the 4 only 40.', { bad: [[0, 1], [1, 2]] })
      yield draw('985 + 47 = 1032. The sum has four digits, although no number has more than three.', { good: [[2, 0], [2, 1], [2, 2], [2, 3]] }, [...'1032'])
      yield draw('Asked for is the sum as text, “1032”, without zeros in front.', { good: [[2, 0], [2, 1], [2, 2], [2, 3]] }, [...'1032'])
    },
  },
  cases: [
    { name: 'Zero and zero', in: { first: '0', second: '0' } },
    { name: 'Nothing is added', in: { first: '0', second: '738' } },
    { name: 'One digit each, with a carry', in: { first: '7', second: '5' } },
    { name: 'No carry at all', in: { first: '1234', second: '4321' } },
    { name: 'The first one is much shorter', in: { first: '8', second: '2999999999995' } },
    { name: 'Only nines', in: { first: '999999999', second: '999999999' } },
    { name: 'Zeros in the middle of the sum', in: { first: '5000000000000', second: '5000000000001' } },
    { name: 'A carry into a tenth digit', in: { first: '999999999', second: '1' } },
    { name: 'Thirty digits', in: { first: '123456789012345678901234567890', second: '987654321098765432109876543210' } },
  ],
  large: [1000, 10000],
  random(r, n = r.int(1, 8)) {
    const number = (long) => { const text = r.word(long, r.pick(['0123456789', '9990', '05'])); return long > 1 && text[0] === '0' ? `9${text.slice(1)}` : text }
    const pair = [number(n), number(r.chance(0.3) ? n : r.int(1, n))]
    return r.chance(0.5) ? { first: pair[0], second: pair[1] } : { first: pair[1], second: pair[0] }
  },
  worst: (n) => ({ first: '9'.repeat(n), second: '9'.repeat(n) }),

  approaches: [
    {
      id: 'digit-in-front',
      name: 'Put each new digit in front',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the length of the longer number. There are n columns, and for each new digit all digits of the sum so far have to move on by one place.',
      idea: [
        'Add as on paper: write the numbers one below the other so that their last digits stand in one column. Begin with this column and go to the left.',
        'In each column add the two digits and what was carried. The last digit of this sum is written down, the ten is carried into the next column. If one number has no digit left, take 0.',
        'The digits of the answer come from right to left. So each new one goes in front of the others.',
      ],
      right: 'A column adds at most 9 + 9 + 1 = 19, so one digit is written and at most 1 is carried. This 1 is worth ten in this column, which is one in the next. So after each column the digits written down together with the carry are exactly the sum of all columns so far. The loop ends when no digit and no carry is left, and then the sum is complete.',
      use: 'For numbers of ordinary length, such as those on a bill. Moving a few digits costs nothing.',
      views: { paper: { type: 'grid', label: 'on paper' } },
      *steps({ first, second }) {
        const { wide, rows, left } = paper(first, second), digits = []
        const draw = (tone) => ({ rows, left, tone })
        let carry = 0, i = first.length - 1, j = second.length - 1
        yield { at: 'begin', say: 'Write both numbers one below the other, the last digits in one column. Begin on the right.', vars: { carry }, paper: draw({ now: [[1, wide - 1], [2, wide - 1]] }) }
        while (i >= 0 || j >= 0 || carry) {
          const a = digit(first, i), b = digit(second, j), sum = a + b + carry, column = wide - 1 - digits.length
          const parts = [i >= 0 ? a : null, j >= 0 ? b : null, carry || null].filter((x) => x !== null)
          const over = sum > 9 ? 1 : 0, only = i < 0 && j < 0
          digits.unshift(sum % 10)
          rows[3][column] = sum % 10
          if (over && column) rows[0][column - 1] = 1
          const say = only ? 'No digit is left, but the 1 that was carried is still there. It becomes the first digit of the sum.' : `${parts.length > 1 ? `${parts.join(' + ')} = ${sum}` : `Only the ${sum} stands in this column`}. ${over ? `Write ${sum % 10} in front of the digits so far and carry 1` : `Write ${sum} in front of the digits so far, nothing is carried`}.`
          carry = over
          i--
          j--
          yield { at: only ? 'write' : ['column', 'write'], say, vars: { sum, carry, digits: digits.join('') }, paper: draw({ good: [[3, column]], now: [0, 1, 2].filter((r) => rows[r][column] !== '').map((r) => [r, column]), ...(over && column ? { pair: [[0, column - 1]] } : {}) }) }
        }
        yield { at: 'end', say: `Every column is done and nothing is carried. The sum is ${digits.join('')}.`, vars: {}, paper: draw({ good: rows[3].map((x, c) => (x === '' ? null : [3, c])).filter(Boolean) }) }
        return digits.join('')
      },
      code: {
        python: `
def add_long_numbers(first, second):
    digits = []
    carry = 0                                             #@ begin
    i, j = len(first) - 1, len(second) - 1
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:                                        #@ column
            total += ord(first[i]) - ord("0")             #@ column
        if j >= 0:                                        #@ column
            total += ord(second[j]) - ord("0")            #@ column
        digits.insert(0, str(total % 10))                 #@ write
        carry = total // 10
        i -= 1
        j -= 1
    return "".join(digits)                                #@ end
`,
        js: `
function addLongNumbers(first, second) {
  const digits = [];
  let carry = 0;                                          //@ begin
  let i = first.length - 1, j = second.length - 1;
  while (i >= 0 || j >= 0 || carry) {
    let sum = carry;
    if (i >= 0) sum += Number(first[i]);                  //@ column
    if (j >= 0) sum += Number(second[j]);                 //@ column
    digits.unshift(sum % 10);                             //@ write
    carry = sum > 9 ? 1 : 0;
    i--;
    j--;
  }
  return digits.join('');                                 //@ end
}
`,
        java: `
class Solution {
  static String addLongNumbers(String first, String second) {
    StringBuilder digits = new StringBuilder();
    int carry = 0;                                        //@ begin
    int i = first.length() - 1, j = second.length() - 1;
    while (i >= 0 || j >= 0 || carry > 0) {
      int sum = carry;
      if (i >= 0) sum += first.charAt(i) - '0';           //@ column
      if (j >= 0) sum += second.charAt(j) - '0';          //@ column
      digits.insert(0, sum % 10);                         //@ write
      carry = sum / 10;
      i--;
      j--;
    }
    return digits.toString();                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string addLongNumbers(const string& first, const string& second) {
  string digits;
  int carry = 0;                                          //@ begin
  int i = first.size() - 1, j = second.size() - 1;
  while (i >= 0 || j >= 0 || carry) {
    int sum = carry;
    if (i >= 0) sum += first[i] - '0';                    //@ column
    if (j >= 0) sum += second[j] - '0';                   //@ column
    digits.insert(digits.begin(), '0' + sum % 10);        //@ write
    carry = sum / 10;
    i--;
    j--;
  }
  return digits;                                          //@ end
}
`,
      },
    },
    {
      id: 'collect-and-turn',
      name: 'Collect the digits and turn them once',
      time: 'O(n)', space: 'O(n)',
      cost: 'A fixed number of steps for each column. Adding a digit at the end of a list moves nothing, and turning the list once takes n / 2 swaps.',
      idea: [
        'The columns are added as before. Only the place where a new digit goes is another one.',
        'Hang each digit onto the end of the list. Then the ones come first, the tens second, and nothing ever has to make room.',
        'At the end the list is the sum written backwards. Turn it around once.',
      ],
      right: 'Column k from the right gives the digit at place k of the list. After turning it stands k places from the end, and that is where it belongs in the sum. The digits themselves come from the same adding and carrying, so they are right too.',
      use: 'The normal way, and the one to write down when you are asked for it. It also works for numbers in base 2 or 16.',
      views: { paper: { type: 'grid', label: 'on paper' }, digits: { type: 'row', label: 'collected digits, the ones first', index: false } },
      *steps({ first, second }) {
        const { wide, rows, left } = paper(first, second), digits = []
        let carry = 0, i = first.length - 1, j = second.length - 1
        const lines = rows.slice(0, 3), draw = (tone) => ({ rows: lines, left: left.slice(0, 3), tone })
        yield { at: 'begin', say: 'The adding stays as it is. But now the digits of the sum go into a list, each one behind the others.', vars: { carry }, paper: draw({}), digits: { cells: [] } }
        while (i >= 0 || j >= 0 || carry) {
          const a = digit(first, i), b = digit(second, j), sum = a + b + carry, column = wide - 1 - digits.length, old = carry
          const over = sum > 9 ? 1 : 0, only = i < 0 && j < 0
          digits.push(sum % 10)
          if (over && column) lines[0][column - 1] = 1
          carry = over
          i--
          j--
          yield { at: only ? 'push' : ['column', 'push'], say: only ? 'Only the 1 that was carried is left. It goes to the end of the list too.' : `${a} + ${b}${old ? ' + 1' : ''} = ${sum}. Put ${sum % 10} at the end of the list${over ? ' and carry 1' : ''}. No other digit has to move.`, vars: { sum, carry }, paper: draw({ now: [0, 1, 2].filter((r) => lines[r][column] !== '').map((r) => [r, column]), ...(over && column ? { pair: [[0, column - 1]] } : {}) }), digits: { cells: digits, tone: { good: [digits.length - 1] } } }
        }
        const back = digits.join('')
        digits.reverse()
        yield { at: 'end', say: digits.length === 1 ? `There is one digit only, so turning changes nothing. The sum is ${back}.` : `The list says ${back}, the ones first. Turned around once it is the sum: ${digits.join('')}.`, vars: {}, paper: draw({}), digits: { cells: digits, tone: { good: digits.map((_, k) => k) } } }
        return digits.join('')
      },
      code: {
        python: `
def add_long_numbers(first, second):
    digits = []
    carry = 0                                             #@ begin
    i, j = len(first) - 1, len(second) - 1
    while i >= 0 or j >= 0 or carry:
        total = carry
        if i >= 0:                                        #@ column
            total += ord(first[i]) - ord("0")             #@ column
        if j >= 0:                                        #@ column
            total += ord(second[j]) - ord("0")            #@ column
        digits.append(str(total % 10))                    #@ push
        carry = total // 10
        i -= 1
        j -= 1
    return "".join(reversed(digits))                      #@ end
`,
        js: `
function addLongNumbers(first, second) {
  const digits = [];
  let carry = 0;                                          //@ begin
  let i = first.length - 1, j = second.length - 1;
  while (i >= 0 || j >= 0 || carry) {
    let sum = carry;
    if (i >= 0) sum += Number(first[i]);                  //@ column
    if (j >= 0) sum += Number(second[j]);                 //@ column
    digits.push(sum % 10);                                //@ push
    carry = sum > 9 ? 1 : 0;
    i--;
    j--;
  }
  return digits.reverse().join('');                       //@ end
}
`,
        java: `
class Solution {
  static String addLongNumbers(String first, String second) {
    StringBuilder digits = new StringBuilder();
    int carry = 0;                                        //@ begin
    int i = first.length() - 1, j = second.length() - 1;
    while (i >= 0 || j >= 0 || carry > 0) {
      int sum = carry;
      if (i >= 0) sum += first.charAt(i) - '0';           //@ column
      if (j >= 0) sum += second.charAt(j) - '0';          //@ column
      digits.append(sum % 10);                            //@ push
      carry = sum / 10;
      i--;
      j--;
    }
    return digits.reverse().toString();                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string addLongNumbers(const string& first, const string& second) {
  string digits;
  int carry = 0;                                          //@ begin
  int i = first.size() - 1, j = second.size() - 1;
  while (i >= 0 || j >= 0 || carry) {
    int sum = carry;
    if (i >= 0) sum += first[i] - '0';                    //@ column
    if (j >= 0) sum += second[j] - '0';                   //@ column
    digits += '0' + sum % 10;                             //@ push
    carry = sum / 10;
    i--;
    j--;
  }
  reverse(digits.begin(), digits.end());                  //@ end
  return digits;                                          //@ end
}
`,
      },
    },
    {
      id: 'blocks-of-nine',
      name: 'Add nine digits at a time',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every digit is still read once. But there are nine times fewer additions, carries and entries in the list, and the machine adds nine digits as quickly as one.',
      idea: [
        'A column on paper holds one digit because nobody can add more at a glance. A computer can. A normal number holds nine digits with ease, so cut both texts from the right into blocks of nine and treat each block as one column.',
        'The rule stays the same, only the limit is another one: if a sum reaches a billion, take the billion off and carry 1.',
        'When a block is written down, it needs all its nine places. A block with the value 7 in the middle of the sum stands for 000000007. The drawing uses blocks of two digits, so that they can be read.',
      ],
      right: 'A block of nine digits is a digit in base 1,000,000,000. The rule for carrying does not depend on the base: two digits and a 1 are always less than twice the base, so 1 is the most that is carried. Zeros in front can come only from the first block, since both numbers have none, and they are cut off at the end.',
      use: 'When speed matters. Number types without a limit work in this way, with blocks that fit the processor.',
      views: { paper: { type: 'grid', label: 'in blocks of two digits' } },
      *steps({ first, second }) {
        const cut = (text) => { const out = []; for (let end = text.length; end > 0; end -= PAIR) out.unshift(text.slice(Math.max(0, end - PAIR), end)); return out }
        const a = cut(first), b = cut(second), wide = Math.max(a.length, b.length) + 1
        const line = (list) => [...Array(wide - list.length).fill(''), ...list]
        const rows = [Array(wide).fill(''), line(a), line(b), Array(wide).fill('')], left = ['carry', 'first', 'second', 'sum'], blocks = []
        const draw = (tone) => ({ rows, left, tone })
        let carry = 0
        yield { at: 'begin', say: 'Cut both numbers into blocks of two digits, beginning at the right. The first block may be shorter.', vars: { carry }, paper: draw({ pair: [[1, wide - 1], [2, wide - 1]] }) }
        for (let column = wide - 1; column > 0; column--) {
          const x = Number(rows[1][column]), y = Number(rows[2][column]), sum = x + y + carry, over = sum > 99 ? 1 : 0, old = carry
          const text = String(sum % 100).padStart(PAIR, '0')
          blocks.push(text)
          rows[3][column] = text
          carry = over
          if (over) rows[0][column - 1] = 1
          yield { at: ['block', 'add'], say: `${x} + ${y}${old ? ' + 1' : ''} = ${sum}. ${over ? `That is over 99, so write ${text} and carry 1` : `Write ${text}, nothing is carried`}.${text[0] === '0' ? ' The zero in front keeps the place of the tens.' : ''}`, vars: { sum, carry }, paper: draw({ good: [[3, column]], now: [0, 1, 2].filter((r) => rows[r][column] !== '').map((r) => [r, column]), ...(over ? { pair: [[0, column - 1]] } : {}) }) }
        }
        if (carry) blocks.push('1')
        if (carry) rows[3][0] = '1'
        const joined = blocks.reverse().join(''), sum = joined.replace(/^0+(?=\d)/, '')
        yield { at: 'end', say: `${carry ? 'The 1 that is left becomes a block of its own. ' : ''}Join the blocks: ${joined}.${joined === sum ? '' : ` Without zeros in front it is ${sum}.`}`, vars: {}, paper: draw({ good: rows[3].map((x, c) => (x === '' ? null : [3, c])).filter(Boolean) }) }
        return sum
      },
      code: {
        python: `
def add_long_numbers(first, second):
    size, base = 9, 10 ** 9
    blocks = []
    carry = 0                                             #@ begin
    a, b = len(first), len(second)
    while a > 0 or b > 0:
        x = int(first[max(0, a - size):a]) if a > 0 else 0    #@ block
        y = int(second[max(0, b - size):b]) if b > 0 else 0   #@ block
        total = x + y + carry
        blocks.append(str(total % base).zfill(size))      #@ add
        carry = total // base                             #@ add
        a -= size
        b -= size
    blocks.append(str(carry))
    return "".join(reversed(blocks)).lstrip("0") or "0"   #@ end
`,
        js: `
const SIZE = 9, BASE = 1e9;

function blockBefore(text, end) {
  let value = 0;
  for (let i = Math.max(0, end - SIZE); i < end; i++) value = value * 10 + Number(text[i]);
  return value;
}

function addLongNumbers(first, second) {
  const blocks = [];
  let carry = 0;                                          //@ begin
  for (let a = first.length, b = second.length; a > 0 || b > 0; a -= SIZE, b -= SIZE) {
    const sum = blockBefore(first, a) + blockBefore(second, b) + carry;   //@ block
    blocks.push(String(sum % BASE).padStart(SIZE, '0'));  //@ add
    carry = sum >= BASE ? 1 : 0;                          //@ add
  }
  blocks.push(String(carry));
  const digits = blocks.reverse().join('');
  return digits.replace(/^0+(?=\\d)/, '');                 //@ end
}
`,
        java: `
class Solution {
  static final int SIZE = 9, BASE = 1000000000;

  static int blockBefore(String text, int end) {
    int value = 0;
    for (int i = Math.max(0, end - SIZE); i < end; i++) {
      value = value * 10 + text.charAt(i) - '0';
    }
    return value;
  }

  static String addLongNumbers(String first, String second) {
    int blocks = (Math.max(first.length(), second.length()) + SIZE - 1) / SIZE;
    String[] parts = new String[blocks + 1];
    int carry = 0;                                        //@ begin
    int a = first.length(), b = second.length();
    for (int k = blocks; k > 0; k--, a -= SIZE, b -= SIZE) {
      int sum = blockBefore(first, a) + blockBefore(second, b) + carry;   //@ block
      parts[k] = String.format("%09d", sum % BASE);       //@ add
      carry = sum / BASE;                                 //@ add
    }
    parts[0] = String.valueOf(carry);
    return String.join("", parts).replaceFirst("^0+(?=.)", "");   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

const int SIZE = 9, BASE = 1000000000;

int blockBefore(const string& text, int end) {
  int value = 0;
  for (int i = max(0, end - SIZE); i < end; i++) value = value * 10 + (text[i] - '0');
  return value;
}

string addLongNumbers(const string& first, const string& second) {
  string digits;
  int carry = 0;                                          //@ begin
  int a = first.size(), b = second.size();
  for (; a > 0 || b > 0; a -= SIZE, b -= SIZE) {
    int sum = blockBefore(first, a) + blockBefore(second, b) + carry;   //@ block
    carry = sum / BASE;                                   //@ add
    sum %= BASE;
    for (int k = 0; k < SIZE; k++, sum /= 10) digits += '0' + sum % 10;   //@ add
  }
  digits += '0' + carry;
  while (digits.size() > 1 && digits.back() == '0') digits.pop_back();
  return string(digits.rbegin(), digits.rend());          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns the texts into normal numbers',
      js: `
function addLongNumbers(first, second) {
  return String(Number(first) + Number(second));
}
`,
    },
    {
      name: 'Forgets what is carried out of the first column',
      js: `
function addLongNumbers(first, second) {
  let sum = '', carry = 0;
  for (let i = first.length - 1, j = second.length - 1; i >= 0 || j >= 0; i--, j--) {
    const total = Number(first[i] ?? 0) + Number(second[j] ?? 0) + carry;
    sum = (total % 10) + sum;
    carry = total > 9 ? 1 : 0;
  }
  return sum;
}
`,
    },
    {
      name: 'Copies the rest of the longer number without the carry',
      js: `
function addLongNumbers(first, second) {
  const [long, short] = first.length >= second.length ? [first, second] : [second, first];
  let sum = '', carry = 0;
  for (let k = 1; k <= short.length; k++) {
    const total = Number(long[long.length - k]) + Number(short[short.length - k]) + carry;
    sum = (total % 10) + sum;
    carry = total > 9 ? 1 : 0;
  }
  if (long.length === short.length) return (carry ? '1' : '') + sum;
  return long.slice(0, long.length - short.length) + sum;
}
`,
    },
    {
      name: 'Lines the numbers up at the front',
      js: `
function addLongNumbers(first, second) {
  const wide = Math.max(first.length, second.length);
  const a = first.padEnd(wide, '0'), b = second.padEnd(wide, '0');
  let sum = '', carry = 0;
  for (let i = wide - 1; i >= 0; i--) {
    const total = Number(a[i]) + Number(b[i]) + carry;
    sum = (total % 10) + sum;
    carry = total > 9 ? 1 : 0;
  }
  return (carry ? '1' : '') + sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Making normal numbers out of the texts', text: 'A number in JavaScript keeps about 16 digits, a 64-bit integer at most 19. All further digits are lost without any warning, or the program stops. The digits have to stay apart.', wrong: 'Turns the texts into normal numbers', shows: { first: '40000000000000001', second: '2' } },
    { title: 'Losing the last carry', text: 'After the first digits of both numbers a 1 may still be left. If the loop asks only for digits, 60 + 70 becomes 30. Let it run on as long as something is carried.', wrong: 'Forgets what is carried out of the first column', shows: { first: '60', second: '70' } },
    { title: 'Copying the rest too early', text: 'When the shorter number is used up, a 1 may still be carried, and it can run through several nines. So go on adding, with 0 for the missing digits.', wrong: 'Copies the rest of the longer number without the carry', shows: { first: '996', second: '7' } },
    { title: 'Adding from the front', text: 'The first digits belong together only if both numbers are equally long. In “985” and “47” the 9 would meet the 4. Count the places from the end.', wrong: 'Lines the numbers up at the front', shows: { first: '985', second: '47' } },
    { title: 'Dropping zeros inside a block', text: 'With blocks of nine digits, a block with the value 42 is “000000042”. If it is written as “42”, the sum gets shorter and all digits in front of it move. Only the very first block has no zeros in front.' },
  ],
  questions: [
    { q: 'Why not use BigInt or int in Python?', a: 'In real programs do so. They add in the same way as here, with blocks and a carry. The task is about what happens inside, and in C++ there is no such type.' },
    { q: 'How large can the carry get?', a: 'With two numbers never more than 1, since 9 + 9 + 1 is 19. If you add many numbers at once, it can get larger. With a hundred numbers a column may reach 900 and more.' },
    { q: 'How do I subtract instead?', a: 'In the same way from right to left, but borrow a ten from the next column when the upper digit is too small. Find out first which number is larger, and cut off zeros in front at the end.' },
    { q: 'Why nine digits for a block and not ten?', a: 'Two blocks of nine digits and a 1 give less than 2 billion, and that fits into 32 bits with a sign. With ten digits it does not. For multiplication the blocks have to be smaller, or the sum needs 64 bits.' },
    { q: 'What if the digits come from a linked list?', a: 'If the ones come first, walk through both lists together and add as here. If the first digit comes first, put the digits on two stacks, and then the ones are on top.' },
  ],
}
