const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const digitsOf = (text) => [...text].reverse().map(Number) // the ones first
const PLACES = ['ones', 'tens', 'hundreds', 'thousands']
const place = (p) => PLACES[p] ?? `place ${p}`
const line = (digits, wide) => range(0, wide).map((c) => digits[wide - 1 - c] ?? '')

export default {
  rank: 578,
  title: 'Multiply two long numbers',
  known: ['long multiplication'],
  also: ['multiply strings', 'big integer multiplication', 'large number arithmetic', 'lattice multiplication'],
  level: 'medium',
  tags: ['simulation', 'maths'],
  topics: ['arrays'],
  about: 'Two numbers with hundreds of digits are given as text. Work out their product digit by digit and return it as text.',

  task: [
    'Somebody has found two very long numbers and wants to print their product. No normal number type has room for so many digits, so all three numbers are texts.',
    'You get `first` and `second`. They consist of digits only and have no zeros in front, only the number 0 itself is “0”. Return the product in the same form. Types without a limit, such as `BigInt`, are left out here: you build what they do inside.',
  ],
  call: {
    name: 'multiplyLongNumbers',
    takes: {
      first: { type: 'string', label: 'First number', least: 1, upTo: 1000, most: 4, letters: '0-9', lettersSay: 'only digits' },
      second: { type: 'string', label: 'Second number', least: 1, upTo: 1000, most: 3, letters: '0-9', lettersSay: 'only digits' },
    },
    gives: 'string',
    valid: ({ first, second }) => (/^0./.test(first) || /^0./.test(second) ? 'The numbers have no zeros in front, please.' : undefined),
  },
  examples: [
    { in: { first: '236', second: '34' }, out: '8024', why: '4 · 236 = 944 and 30 · 236 = 7080. Together that is 8024. There would be room for five digits, but only four are needed.' },
    { in: { first: '0', second: '58' }, out: '0', why: 'Nothing times 58 is nothing. The answer is a single zero, not two or three.' },
    { in: { first: '99', second: '99' }, out: '9801', why: 'Two digits times two digits can fill four places, and here they do.' },
  ],
  limits: [
    { is: '1 to 1,000 digits in each number', so: 'The product has up to 2,000 digits. A million small products are done quickly, but no built-in number can hold the result.' },
    { is: 'No zeros in front, except in “0”', so: 'The product must not have any either.', met: ({ first, second }) => first === '0' || second === '0' },
  ],
  hints: [
    'Do it on paper as at school: one row for each digit of the second number, then add the rows. Why does each row begin one place further left?',
    'Tens times hundreds are thousands. If the ones are place 0, the tens place 1 and so on, how do you get the place of a product from the places of its two digits?',
    'Several products belong to the same place. Do you have to carry each time, or can the sums wait until all products are there?',
  ],
  asks: {
    views: { paper: { type: 'grid', label: 'the two numbers and their product' } },
    *steps({ first, second }) {
      const draw = (say, last = '', tone = {}) => ({ say, paper: { rows: [first, second, last].map((t) => [...t.padStart(5)].map((x) => (x === ' ' ? '' : x))), left: ['first', 'second', 'product'], tone } })
      yield draw('You get two numbers as text. There may be hundreds of digits in each of them.')
      yield draw('Wanted is the product. 34 times 236 makes 8024.', '8024', { good: [[2, 1], [2, 2], [2, 3], [2, 4]] })
      yield draw('Three digits times two digits never make more than five digits. Here the fifth place stays empty.', '8024', { pair: [[2, 0]] })
      yield draw('So “08024” would be wrong. No number has a zero in front, except 0 itself.', '08024', { bad: [[2, 0]] })
      yield draw('Return the digits as a text: “8024”.', '8024', { good: [[2, 1], [2, 2], [2, 3], [2, 4]] })
    },
  },
  cases: [
    { name: 'Zero times zero', in: { first: '0', second: '0' } },
    { name: 'The second one is zero', in: { first: '7300', second: '0' } },
    { name: 'One times something', in: { first: '1', second: '905' } },
    { name: 'One digit each, with a carry', in: { first: '7', second: '8' } },
    { name: 'Zeros at the end', in: { first: '1000', second: '500' } },
    { name: 'The product is a one with zeros', in: { first: '125', second: '80' } },
    { name: 'Only nines, different lengths', in: { first: '9999', second: '99' } },
    { name: 'Too long for 53 bits', in: { first: '987654321987', second: '123456789123' } },
    { name: 'Too long for 64 bits', in: { first: '18446744073709551617', second: '18446744073709551615' } },
    { name: 'The first one is much shorter', in: { first: '6', second: '16666666666666666666667' } },
  ],
  large: [200, 1000],
  random(r, n) {
    const number = (long) => { const text = r.word(long, r.pick(['0123456789', '0123456789', '99980', '05'])); return long > 1 && text[0] === '0' ? `7${text.slice(1)}` : text }
    return n ? { first: number(n), second: number(r.chance(0.5) ? n : Math.ceil(n / 2)) } : { first: number(r.int(1, 4)), second: number(r.int(1, 3)) }
  },
  worst: (n) => ({ first: '9'.repeat(n), second: '9'.repeat(n) }),

  approaches: [
    {
      id: 'one-row-for-each-digit',
      name: 'One row for each digit, as on paper',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'n is the number of digits of the first number, m that of the second. There are m rows. Writing a row takes n steps, and adding it to the sum goes through all n + m places.',
      idea: [
        'Take the digits of the second number one after the other, beginning with the ones. Multiply the whole first number by this digit, from right to left. Write down the last digit of each small product and carry the rest to the next one.',
        'A row for the tens is worth ten times as much. So it begins one place further left, the row for the hundreds two places, and so on.',
        'Add each row to the sum as soon as it is finished. At the end leave out the zeros in front, but keep one digit.',
      ],
      right: 'The second number is the sum of its digits times their value: 34 = 30 + 4. So the product is the sum of the rows, and each row is multiplied by its 1, 10 or 100 by being moved to the left. A digit times a digit plus a carry is at most 9 · 9 + 8 = 89, so the carry is always a single digit.',
      use: 'When you work by hand, or if you have a function that adds long numbers already.',
      views: { paper: { type: 'grid', label: 'as on paper' } },
      *steps({ first, second }) {
        const a = digitsOf(first), b = digitsOf(second), n = a.length, m = b.length, wide = n + m
        const total = Array(wide).fill(0), rows = b.map(() => [])
        const sum = () => line(String(total.toReversed().join('')).replace(/^0+(?=.)/, '').split('').reverse(), wide)
        let shown = false
        const cell = (r, p) => [r, wide - 1 - p]
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, paper: { rows: [line(a, wide), line(b, wide), ...rows.map((r) => line(r, wide)), shown ? sum() : Array(wide).fill('')], left: ['first', 'second', ...b.map((x) => `· ${x}`), 'sum'], tone } })
        yield draw('begin', `${n + m} places are enough for the product. ${m > 1 ? `The second number has ${m} digits, so there will be ${m} rows to add.` : 'The second number has one digit, so there is only one row.'}`, { pair: b.map((_, j) => cell(1, j)) })
        for (let j = 0; j < m; j++) {
          let carry = 0
          rows[j] = Array(j).fill('')
          for (let i = 0; i < n; i++) {
            const old = carry, x = b[j] * a[i] + old
            rows[j].push(x % 10)
            carry = Math.floor(x / 10)
            const last = i === n - 1
            if (last && carry) rows[j].push(carry)
            const shift = !i && j ? `The ${b[j]} is worth ${b[j]} ${place(j)}, so this row begins ${j === 1 ? 'one place' : `${j} places`} further left. ` : ''
            yield draw(i ? 'digit' : ['shift', 'digit'], `${shift}${b[j]} · ${a[i]}${old ? ` + ${old}` : ''} = ${x}. ${last && carry ? `That was the last digit, so write both.` : `Write ${x % 10}${carry ? ` and carry ${carry}` : ''}.`}`, { pair: [cell(1, j), cell(0, i)], now: [cell(2 + j, i + j), ...(last && carry ? [cell(2 + j, i + j + 1)] : [])] }, { digit: b[j], carry })
          }
          rows[j].forEach((x, p) => { total[p] += x || 0 })
          for (let p = 0; p + 1 < wide; p++) { total[p + 1] += Math.floor(total[p] / 10); total[p] %= 10 }
          shown = true
          const now = sum().filter((x) => x !== '')
          yield draw('add', j ? `Add this row to the sum, place by place from the right. That makes ${now.join('')}.` : `The first row is the sum so far: ${now.join('')}.`, { kept: rows[j].flatMap((x, p) => (x === '' ? [] : [cell(2 + j, p)])), good: now.map((_, p) => cell(2 + m, p)) })
        }
        const out = sum().join('')
        yield draw('end', out.length < wide ? `All rows are added. The ${wide - out.length === 1 ? 'zero' : `${wide - out.length} zeros`} in front ${wide - out.length === 1 ? 'is' : 'are'} left out: “${out}”.` : `All rows are added, and all ${wide} places are filled: “${out}”.`, { good: range(0, out.length).map((p) => cell(2 + m, p)) })
        return out
      },
      code: {
        python: `
def multiply_long_numbers(first, second):
    a = [int(x) for x in reversed(first)]
    n, m = len(first), len(second)
    total = [0] * (n + m)                    #@ begin
    for j in range(m):
        digit = int(second[m - 1 - j])
        row, carry = [0] * (n + m), 0        #@ shift
        for i in range(n):
            x = digit * a[i] + carry         #@ digit
            row[j + i], carry = x % 10, x // 10   #@ digit
        row[j + n] = carry
        carry = 0
        for p in range(n + m):
            x = total[p] + row[p] + carry    #@ add
            total[p], carry = x % 10, x // 10     #@ add
    while len(total) > 1 and total[-1] == 0:
        total.pop()                          #@ end
    return "".join(map(str, reversed(total)))     #@ end
`,
        js: `
function multiplyLongNumbers(first, second) {
  const n = first.length, m = second.length;
  const total = new Array(n + m).fill(0);    //@ begin
  for (let j = 0; j < m; j++) {
    const digit = Number(second[m - 1 - j]);
    const row = new Array(n + m).fill(0);    //@ shift
    let carry = 0;
    for (let i = 0; i < n; i++) {
      const x = digit * Number(first[n - 1 - i]) + carry;   //@ digit
      row[j + i] = x % 10;                   //@ digit
      carry = Math.floor(x / 10);
    }
    row[j + n] = carry;
    carry = 0;
    for (let p = 0; p < n + m; p++) {
      const x = total[p] + row[p] + carry;   //@ add
      total[p] = x % 10;                     //@ add
      carry = Math.floor(x / 10);
    }
  }
  while (total.length > 1 && total[total.length - 1] === 0) total.pop();   //@ end
  return total.reverse().join('');           //@ end
}
`,
        java: `
class Solution {
  static String multiplyLongNumbers(String first, String second) {
    int n = first.length(), m = second.length();
    int[] total = new int[n + m];            //@ begin
    for (int j = 0; j < m; j++) {
      int digit = second.charAt(m - 1 - j) - '0', carry = 0;
      int[] row = new int[n + m];            //@ shift
      for (int i = 0; i < n; i++) {
        int x = digit * (first.charAt(n - 1 - i) - '0') + carry;   //@ digit
        row[j + i] = x % 10;                 //@ digit
        carry = x / 10;
      }
      row[j + n] = carry;
      carry = 0;
      for (int p = 0; p < n + m; p++) {
        int x = total[p] + row[p] + carry;   //@ add
        total[p] = x % 10;                   //@ add
        carry = x / 10;
      }
    }
    int top = n + m - 1;
    while (top > 0 && total[top] == 0) top--;   //@ end
    StringBuilder out = new StringBuilder();
    for (int p = top; p >= 0; p--) out.append(total[p]);
    return out.toString();                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string multiplyLongNumbers(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  vector<int> total(n + m, 0);               //@ begin
  for (int j = 0; j < m; j++) {
    int digit = second[m - 1 - j] - '0', carry = 0;
    vector<int> row(n + m, 0);               //@ shift
    for (int i = 0; i < n; i++) {
      int x = digit * (first[n - 1 - i] - '0') + carry;   //@ digit
      row[j + i] = x % 10;                   //@ digit
      carry = x / 10;
    }
    row[j + n] = carry;
    carry = 0;
    for (int p = 0; p < n + m; p++) {
      int x = total[p] + row[p] + carry;     //@ add
      total[p] = x % 10;                     //@ add
      carry = x / 10;
    }
  }
  int top = n + m - 1;
  while (top > 0 && total[top] == 0) top--;  //@ end
  string out;
  for (int p = top; p >= 0; p--) out += char('0' + total[p]);
  return out;                                //@ end
}
`,
      },
    },
    {
      id: 'each-product-into-its-place',
      name: 'Put each product into its place',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'n and m are the numbers of digits. Each pair of digits is multiplied once and added to one place. After that a single walk over the n + m places does all the carrying.',
      idea: [
        'Number the places from the right: the ones are place 0, the tens place 1, the hundreds place 2. A digit at place i is followed by i zeros. Multiply it by a digit at place j, and i + j zeros follow. So the small product belongs to place `i + j`.',
        'Write all small products into a table. The ones that belong to the same place lie on a slanted line. There is no need to write rows: add each product to its place at once and let the sums grow above 9.',
        'Carry only at the end, once from right to left: the last digit of each sum stays, the rest goes on to the next place.',
      ],
      right: 'The product of two sums is the sum of all products of their parts. Every pair of digits is such a product, and each one is counted once, at the place with the right number of zeros. Carrying moves ten from one place to one in the next, so the value stays the same.',
      use: 'In every program that multiplies long numbers by hand. It is shorter than the way with rows, and a place never holds more than 81 for each digit of the shorter number.',
      views: { products: { type: 'grid', label: 'digit times digit' }, places: { type: 'grid', label: 'places, 0 are the ones' } },
      *steps({ first, second }) {
        const a = digitsOf(first), b = digitsOf(second), n = a.length, m = b.length, wide = n + m
        const table = b.map(() => Array(n).fill('')), sums = Array(wide).fill(0), digits = []
        const at = (i, j) => [m - 1 - j, n - 1 - i], col = (p) => wide - 1 - p
        const mates = (p, not) => range(0, m).flatMap((j) => (p - j >= 0 && p - j < n && j !== not && table[at(p - j, j)[0]][at(p - j, j)[1]] !== '' ? [at(p - j, j)] : []))
        const draw = (name, say, vars, t = {}, u = {}) => ({ at: name, say, vars, products: { rows: table, top: [...first], left: [...second], tone: t }, places: { rows: [line(sums, wide), line(digits, wide)], top: range(0, wide).reverse(), left: ['sum', 'digit'], tone: u } })
        yield draw('begin', `Every digit of ${first} meets every digit of ${second}. That makes ${n * m === 1 ? 'one small product' : `${n * m} small products`}. Which place does each one belong to?`, {})
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
          const x = b[j] * a[i], p = i + j, before = sums[p], others = mates(p, j)
          table[at(i, j)[0]][at(i, j)[1]] = x
          sums[p] += x
          const why = p > 3 || i > 3 || j > 3 ? `The ${b[j]} is at place ${j}, the ${a[i]} at place ${i}` : `${place(j)[0].toUpperCase()}${place(j).slice(1)} times ${place(i)} are ${place(p)}`
          yield draw('put', `${b[j]} · ${a[i]} = ${x}. ${why}, so it goes to place ${j} + ${i} = ${p}${others.length ? `. There it meets ${before}, and that makes ${sums[p]}` : ''}.`, { i, j }, { now: [at(i, j)], pair: others }, { now: [[0, col(p)]] })
        }
        let carry = 0
        for (let p = 0; p < wide; p++) {
          const old = carry, x = sums[p] + old, line = mates(p)
          digits.push(x % 10)
          carry = Math.floor(x / 10)
          if (p === wide - 1 && !x) { digits.pop(); break }
          yield draw('carry', `Place ${p}: ${line.length ? `the slanted line adds up to ${sums[p]}` : 'no product belongs here'}${old ? `${line.length ? ', and' : ', but'} ${old} ${old > 9 ? 'were' : 'was'} carried${line.length ? `: ${x}` : ''}` : ''}. Write ${x % 10}${carry ? ` and carry ${carry}` : ''}.`, { p, carry }, { pair: line }, { pair: [[0, col(p)]], now: [[1, col(p)]] })
        }
        const all = digits.length
        while (digits.length > 1 && digits.at(-1) === 0) digits.pop()
        const out = digits.toReversed().join('')
        yield draw('end', digits.length < wide ? `${wide - digits.length === 1 ? 'The first place holds' : `The first ${wide - digits.length} places hold`} 0 and ${wide - digits.length === 1 ? 'is' : 'are'} left out. Read the digits from the left: “${out}”.` : `Each place holds one digit now. Read them from the left: “${out}”.`, {}, {}, { good: range(0, Math.min(all, digits.length)).map((p) => [1, col(p)]) })
        return out
      },
      code: {
        python: `
def multiply_long_numbers(first, second):
    a = [int(x) for x in reversed(first)]
    b = [int(x) for x in reversed(second)]
    places = [0] * (len(a) + len(b))         #@ begin
    for j, y in enumerate(b):
        for i, x in enumerate(a):
            places[i + j] += x * y           #@ put
    carry = 0
    for p, total in enumerate(places):
        carry += total                       #@ carry
        places[p] = carry % 10               #@ carry
        carry //= 10
    while len(places) > 1 and places[-1] == 0:
        places.pop()                         #@ end
    return "".join(map(str, reversed(places)))    #@ end
`,
        js: `
function multiplyLongNumbers(first, second) {
  const a = [...first].reverse().map(Number);
  const b = [...second].reverse().map(Number);
  const places = new Array(a.length + b.length).fill(0);   //@ begin
  for (let j = 0; j < b.length; j++) {
    for (let i = 0; i < a.length; i++) {
      places[i + j] += a[i] * b[j];          //@ put
    }
  }
  let carry = 0;
  for (let p = 0; p < places.length; p++) {
    carry += places[p];                      //@ carry
    places[p] = carry % 10;                  //@ carry
    carry = Math.floor(carry / 10);
  }
  while (places.length > 1 && places[places.length - 1] === 0) places.pop();   //@ end
  return places.reverse().join('');          //@ end
}
`,
        java: `
class Solution {
  static String multiplyLongNumbers(String first, String second) {
    int n = first.length(), m = second.length();
    int[] places = new int[n + m];           //@ begin
    for (int j = 0; j < m; j++) {
      int y = second.charAt(m - 1 - j) - '0';
      for (int i = 0; i < n; i++) {
        places[i + j] += (first.charAt(n - 1 - i) - '0') * y;   //@ put
      }
    }
    int carry = 0;
    for (int p = 0; p < n + m; p++) {
      carry += places[p];                    //@ carry
      places[p] = carry % 10;                //@ carry
      carry /= 10;
    }
    int top = n + m - 1;
    while (top > 0 && places[top] == 0) top--;   //@ end
    StringBuilder out = new StringBuilder();
    for (int p = top; p >= 0; p--) out.append(places[p]);
    return out.toString();                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string multiplyLongNumbers(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  vector<int> places(n + m, 0);              //@ begin
  for (int j = 0; j < m; j++) {
    int y = second[m - 1 - j] - '0';
    for (int i = 0; i < n; i++) {
      places[i + j] += (first[n - 1 - i] - '0') * y;   //@ put
    }
  }
  int carry = 0;
  for (int p = 0; p < n + m; p++) {
    carry += places[p];                      //@ carry
    places[p] = carry % 10;                  //@ carry
    carry /= 10;
  }
  int top = n + m - 1;
  while (top > 0 && places[top] == 0) top--; //@ end
  string out;
  for (int p = top; p >= 0; p--) out += char('0' + places[p]);
  return out;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves an empty place in front as a zero',
      js: `
function multiplyLongNumbers(first, second) {
  const a = [...first].reverse().map(Number), b = [...second].reverse().map(Number);
  const places = new Array(a.length + b.length).fill(0);
  for (let j = 0; j < b.length; j++) for (let i = 0; i < a.length; i++) places[i + j] += a[i] * b[j];
  for (let p = 0; p + 1 < places.length; p++) {
    places[p + 1] += Math.floor(places[p] / 10);
    places[p] %= 10;
  }
  return places.reverse().join('');
}
`,
    },
    {
      name: 'Adds the rows without moving them to the left',
      js: `
function multiplyLongNumbers(first, second) {
  let sum = 0n;
  for (const digit of second) sum += BigInt(first) * BigInt(digit);
  return String(sum);
}
`,
    },
    {
      name: 'Multiplies them as normal numbers',
      js: `
function multiplyLongNumbers(first, second) {
  return String(Number(first) * Number(second));
}
`,
    },
    {
      name: 'Cuts off all zeros in front, also the only one',
      js: `
function multiplyLongNumbers(first, second) {
  return String(BigInt(first) * BigInt(second)).replace(/^0+/, '');
}
`,
    },
  ],
  mistakes: [
    { title: 'A zero in front of the product', text: 'n digits times m digits fill n + m places or one less. If the first place stays empty, its zero must not be written. 12 · 12 = 144 has only three digits.', wrong: 'Leaves an empty place in front as a zero', shows: { first: '12', second: '12' } },
    { title: 'Not moving the rows', text: 'The 3 in 34 stands for 30. If its row begins under the ones, it counts as 3 only. Then 236 · 34 becomes 1652, as if it were 236 · 7.', wrong: 'Adds the rows without moving them to the left', shows: { first: '30', second: '12' } },
    { title: 'Losing the only zero', text: 'If one number is 0, all places are 0. Whoever cuts off every zero in front returns an empty text. One digit has to stay in any case.', wrong: 'Cuts off all zeros in front, also the only one', shows: { first: '0', second: '7' } },
    { title: 'Trusting a normal number', text: 'A number in JavaScript is exact up to about 16 digits, a 64-bit number in Java and C++ up to 18. Two factors of 10 digits are too much for the first, and with 1,000 digits nothing helps but working digit by digit.' },
    { title: 'Mixing up the two directions', text: 'The text begins with the largest digit, but the places are counted from the ones. The digit at place i stands at `n - 1 - i` in the text. Turning both texts around first saves this thinking.' },
  ],
  questions: [
    { q: 'Can a sum in a place get too large?', a: 'Not here. A place collects at most one product for each digit of the shorter number, and each is at most 81. With 1,000 digits that is 81,000 plus the carry, far below the limit of 32 bits.' },
    { q: 'Is there a faster way?', a: 'Yes, for very long numbers. Karatsuba cuts both numbers in half and gets along with three products of half the length, not four, which takes about n to the power of 1.58 steps. With thousands of digits other methods based on waves are faster still.' },
    { q: 'How do libraries do it?', a: 'In the same way, but with more digits in each place. A place may hold nine decimal digits or 32 bits. Then a number of 1,000 digits has only about 110 places, and there are about 80 times fewer products.' },
    { q: 'Why is a slanted line one place?', a: 'One step down in the table makes the place of the second digit smaller by one, one step to the left makes the place of the first digit larger by one. Together nothing changes. So all products on such a line are followed by the same number of zeros.' },
    { q: 'Does the same idea work for something other than numbers?', a: 'Yes, for polynomials. x² times x³ is x⁵, so the products are collected by the sum of the powers. It is even easier there, because nothing is carried.' },
  ],
  related: ['add-two-long-numbers'],
}
