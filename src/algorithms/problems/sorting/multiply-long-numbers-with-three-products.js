const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const digitsOf = (text, n = text.length) => [...text.padStart(n, '0')].map(Number)
const worth = (list) => list.reduce((sum, x) => sum * 10 + x, 0) // [18, 18] is worth 198
const plus = (a, b) => a.map((x, i) => x + b[i])
const spread = (p, q) => { const sums = Array(p.length + q.length - 1).fill(0); p.forEach((x, i) => q.forEach((y, j) => { sums[i + j] += x * y })); return sums }
const lengthFor = (first, second) => { let n = 1; while (n < Math.max(first.length, second.length)) n *= 2; return n }
const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions']
const big = (x) => x.toLocaleString('en-US')
const small = (n) => (n === 1 ? '1 small product' : `${big(n)} small products`)

// From sums to digits. The row is one cell longer than the sums, for what is left over in front.
function carried(sums) {
  const cells = [], words = []
  let rest = 0
  for (const x of [...sums].reverse()) {
    const all = x + rest
    words.push(`${rest ? `${x} + ${rest} = ${all}` : all}: write ${all % 10}${all > 9 ? `, carry ${Math.floor(all / 10)}` : ''}`)
    cells.unshift(all % 10)
    rest = Math.floor(all / 10)
  }
  cells.unshift(rest)
  const text = cells.join('').replace(/^0+(?=\d)/, '')
  const say = sums.every((x) => x < 10) ? 'Every sum is a single digit, so there is nothing to carry.' : sums.length < 4 ? `Carry from right to left. ${words.join('. ')}.` : 'Go from right to left. Write the last digit of each sum and carry the rest to the next place.'
  return { text, say, cells: cells.map((x, i) => (i < cells.length - text.length ? '' : x)) }
}

export default {
  rank: 716,
  title: 'Multiply long numbers with three products',
  known: ['Karatsuba multiplication'],
  also: ['Karatsuba algorithm', 'fast multiplication of big integers', 'multiply by halving the digits'],
  level: 'hard',
  tags: ['divide and conquer', 'recursion', 'maths'],
  topics: ['divide-conquer'],
  about: 'Two numbers of n digits need n · n small products at school. Halve them in the right way, and far fewer are enough.',

  task: [
    'In a computing office of long ago, people work out huge products by hand. Adding is quick work. But every product of two small numbers costs a penny. Two numbers of 1,000 digits cost a million pennies, if each digit is multiplied by each other one.',
    'You get `first` and `second` as texts of digits, without zeros in front. Only 0 itself is written “0”. Return their product, written in the same way. Number types without a limit are not allowed. And watch the bill: how few small products are enough?',
  ],
  call: {
    name: 'longProduct',
    takes: {
      first: { type: 'string', label: 'First', least: 1, upTo: 1000, most: 4, letters: '0-9', lettersSay: 'only digits' },
      second: { type: 'string', label: 'Second', least: 1, upTo: 1000, most: 4, letters: '0-9', lettersSay: 'only digits' },
    },
    gives: 'string',
    valid: ({ first, second }) => (/^0./.test(first) || /^0./.test(second) ? 'Please leave out zeros in front of a number.' : undefined),
  },
  examples: [
    { in: { first: '23', second: '14' }, out: '322', why: 'Tens times tens is 2 · 1 = 2 hundreds, ones times ones is 3 · 4 = 12. In the middle there are 2 · 4 + 3 · 1 = 11 tens. That makes 200 + 110 + 12.' },
    { in: { first: '1234', second: '2011' }, out: '2481574', why: '12 · 20 = 240 and 34 · 11 = 374. The middle is 12 · 11 + 34 · 20 = 812. So it is 2,400,000 + 81,200 + 374.' },
    { in: { first: '305', second: '7' }, out: '2135', why: 'The lengths may differ. With zeros in front, 0305 and 0007 have four digits each, and the product is the same.' },
  ],
  limits: [
    { is: '1 to 1,000 digits in each number', so: 'Digit by digit that is a million small products. With three products for each halving it is 59,049.' },
    { is: 'The number 0 is allowed', met: ({ first, second }) => first === '0' || second === '0', so: 'Its product is “0”, a single digit and not a row of them.' },
  ],
  hints: [
    'Look at 23 · 14. The products 2 · 4 and 3 · 1 both count tens. Do you need to know each of them, or only their sum?',
    'Work out (2 + 3) · (1 + 4). That is one product. Which of the four small products are in it?',
    'Halves of long numbers behave like the digits here. If a product of long halves is needed, the same trick helps again.',
  ],
  asks: {
    views: { fields: { type: 'grid', label: '23 · 14 as four fields' }, places: { type: 'row', label: 'hundreds, tens and ones', index: false } },
    *steps() {
      const draw = (say, rows, cells, tone = {}, vars = {}) => ({ say, vars, fields: { rows, left: ['2', '3'], top: ['1', '4'], tone }, places: { cells } })
      const all = [[2, 8], [3, 12]], none = [['', ''], ['', '']]
      yield draw('Wanted is 23 · 14. At school each digit is multiplied by each digit. That makes four fields.', none, ['', '', ''])
      yield draw('Four small products, so four pennies. For 1,000 digits it would be a million.', all, ['', '', ''], { now: [[0, 0], [0, 1], [1, 0], [1, 1]] })
      yield draw('8 and 3 both count tens. Only their sum goes on, 11. Neither of them is needed alone.', all, [2, 11, 12], { pair: [[0, 1], [1, 0]] })
      yield draw('With the carries, 2 hundreds, 11 tens and 12 ones make 322. Can it be had for less than four pennies?', all, [3, 2, 2], {}, { answer: '322' })
    },
  },
  cases: [
    { name: 'Zero and a long number', in: { first: '0', second: '4711' } },
    { name: 'One digit each', in: { first: '9', second: '9' } },
    { name: 'Nothing to carry', in: { first: '12', second: '13' } },
    { name: 'Something is left over in front', in: { first: '90', second: '90' } },
    { name: 'Three digits each', in: { first: '357', second: '246' } },
    { name: 'One digit and four', in: { first: '8', second: '1250' } },
    { name: 'The largest sums with four digits', in: { first: '9999', second: '9999' } },
    { name: 'Five digits, mostly zeros', in: { first: '10000', second: '70001' } },
    { name: 'Nineteen and thirty-three nines', in: { first: '9'.repeat(19), second: '9'.repeat(33) } },
  ],
  large: [200, 1000],
  random(r, n) {
    const number = (long) => { const text = r.word(long, r.pick(['0123456789', '0123456789', '0189'])); return long > 1 && text[0] === '0' ? `4${text.slice(1)}` : text }
    return n ? { first: number(n), second: number(n - r.int(0, 9)) } : { first: number(r.int(1, 4)), second: number(r.int(1, 4)) }
  },
  worst: (n) => ({ first: '9'.repeat(n), second: '9'.repeat(n) }),

  approaches: [
    {
      id: 'every-digit-with-every-digit',
      name: 'Every digit with every digit',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n · n small products. Numbers of twice the length cost four times as much.',
      idea: [
        'Make a table: the digits of the first number down the side, those of the second along the top. Each field holds one small product.',
        'All fields on a slanting line count the same thing, ones, tens or hundreds. Add them up for each place. At the very end go from right to left and carry what is more than one digit.',
      ],
      right: 'A number is the sum of its digits, each times its power of ten. If two such sums are multiplied, each part of the first meets each part of the second once. The powers add up, so digit i and digit j from the front always meet in sum i + j. Carrying only moves ten of one place to one of the next, and that does not change the value.',
      use: 'For numbers of up to some hundred digits. There is hardly anything to it besides the products, so a computer is fast at it.',
      views: { table: { type: 'grid', label: 'small products' }, places: { type: 'row', label: 'sum of each place, ones on the right', index: false } },
      *steps({ first, second }) {
        const p = digitsOf(first), q = digitsOf(second), n = p.length, m = q.length, sums = Array(n + m - 1).fill(0), rows = p.map(() => q.map(() => ''))
        const table = (tone = {}) => ({ rows, left: p.map(String), top: q.map(String), tone })
        let products = 0
        yield { at: 'begin', say: `${n} · ${m} fields are to be filled, and ${n + m === 2 ? 'there is one place' : `there are ${n + m - 1} places`} for the sums.`, vars: { products }, table: table(), places: { cells: ['', ...sums] } }
        for (const [i, x] of p.entries()) for (const [j, y] of q.entries()) {
          const old = sums[i + j], line = p.flatMap((_, r) => q.map((_, c) => [r, c])).filter(([r, c]) => r + c === i + j && r < i)
          rows[i][j] = x * y; sums[i + j] += x * y; products++
          yield { at: 'multiply', say: `${x} · ${y} = ${x * y} counts ${PLACES[n + m - 2 - i - j]}. ${line.length ? `There ${line.length === 1 ? 'was' : 'were'} ${old} already, together ${sums[i + j]}.` : 'It is the first one there.'}`, vars: { products, i, j }, table: table({ now: [[i, j]], pair: line }), places: { cells: ['', ...sums], tone: { now: [i + j + 1] } } }
        }
        const { text, say, cells } = carried(sums)
        yield { at: 'carry', say, vars: { products }, table: table(), places: { cells, tone: { good: range(cells.length - text.length, cells.length) } } }
        yield { at: 'end', say: `The product is ${big(+text)}. It took ${small(products)}.`, vars: { products }, table: table(), places: { cells } }
        return text
      },
      code: {
        python: `
def long_product(first, second):
    p, q = [int(x) for x in first], [int(x) for x in second]
    sums = [0] * (len(p) + len(q) - 1)           #@ begin
    for i, x in enumerate(p):
        for j, y in enumerate(q):
            sums[i + j] += x * y                 #@ multiply
    return carry(sums)                           #@ end

def carry(sums):
    digits, rest = [], 0
    for x in reversed(sums):
        rest += x
        digits.append(str(rest % 10))            #@ carry
        rest //= 10                              #@ carry
    digits.append(str(rest))
    return ''.join(reversed(digits)).lstrip('0') or '0'
`,
        js: `
function longProduct(first, second) {
  const p = [...first].map(Number), q = [...second].map(Number);
  const sums = Array(p.length + q.length - 1).fill(0);   //@ begin
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      sums[i + j] += p[i] * q[j];                //@ multiply
    }
  }
  return carry(sums);                            //@ end
}

function carry(sums) {
  let text = '', rest = 0;
  for (let i = sums.length - 1; i >= 0; i--) {
    rest += sums[i];
    text = (rest % 10) + text;                   //@ carry
    rest = Math.floor(rest / 10);                //@ carry
  }
  return (rest + text).replace(/^0+(?=\\d)/, '');
}
`,
        java: `
class Solution {
  static String longProduct(String first, String second) {
    int n = first.length(), m = second.length();
    int[] sums = new int[n + m - 1];             //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = 0; j < m; j++) {
        sums[i + j] += (first.charAt(i) - '0') * (second.charAt(j) - '0');   //@ multiply
      }
    }
    return carry(sums);                          //@ end
  }

  static String carry(int[] sums) {
    StringBuilder digits = new StringBuilder();
    int rest = 0;
    for (int i = sums.length - 1; i >= 0; i--) {
      rest += sums[i];
      digits.append(rest % 10);                  //@ carry
      rest /= 10;                                //@ carry
    }
    String text = digits.reverse().insert(0, rest).toString();
    return text.replaceFirst("^0+(?=\\\\d)", "");
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string carry(const vector<int>& sums) {
  string digits;
  int rest = 0;
  for (int i = (int)sums.size() - 1; i >= 0; i--) {
    rest += sums[i];
    digits += char('0' + rest % 10);             //@ carry
    rest /= 10;                                  //@ carry
  }
  digits += char('0' + rest);
  while (digits.size() > 1 && digits.back() == '0') digits.pop_back();
  reverse(digits.begin(), digits.end());
  return digits;
}

string longProduct(const string& first, const string& second) {
  vector<int> sums(first.size() + second.size() - 1);   //@ begin
  for (size_t i = 0; i < first.size(); i++) {
    for (size_t j = 0; j < second.size(); j++) {
      sums[i + j] += (first[i] - '0') * (second[j] - '0');   //@ multiply
    }
  }
  return carry(sums);                            //@ end
}
`,
      },
    },
    {
      id: 'four-half-products',
      name: 'Halve both numbers, four half products',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Four products of half the length, each of them again four of a quarter. For 1,024 digits that is four times itself ten times over, 1,048,576 small products. Nothing is saved.',
      idea: [
        'Merge sort becomes fast by halving, so try it here. Cut the first number into a front half `a` and a back half `b`, the second into `c` and `d`. Then the product has four fields, a · c, a · d, b · c and b · d, as if the halves were digits.',
        'Each field is a product of shorter numbers and is worked out in the same way, down to single digits. But look at the bill: half the length makes one field four times cheaper, and there are four of them.',
      ],
      right: 'With halves of h digits the numbers are a · 10ʰ + b and c · 10ʰ + d. Multiplied out this gives a · c with 2 · h zeros, a · d + b · c with h zeros, and b · d. These are the three places where the results are added. Single digits are multiplied directly, so the halving ends.',
      use: 'Not on its own. It shows that halving is no gain in itself, and it is one small step away from the next solution.',
      views: { fields: { type: 'grid', label: 'the four fields' }, bill: { type: 'grid', label: 'small products for 1, 2, 4, 8, 16 digits' } },
      *steps({ first, second }) {
        const n = lengthFor(first, second), p = digitsOf(first, n), q = digitsOf(second, n), half = n / 2, text = carried(spread(p, q)).text
        const column = Math.log2(n), bill = (on) => ({ rows: [[1, 4, 16, 64, 256]], top: ['1', '2', '4', '8', '16'], left: ['cost'], tone: on ? { now: [[0, column]] } : {} })
        if (n === 1) {
          const fields = (x) => ({ rows: [[x]], left: [`${p[0]}`], top: [`${q[0]}`] })
          yield { at: 'begin', say: 'Both numbers have one digit. There is nothing to halve.', vars: { products: 0 }, fields: fields(''), bill: bill() }
          yield { at: ['one', 'end'], say: `${p[0]} · ${q[0]} = ${p[0] * q[0]}. One small product, and that is the answer.`, vars: { products: 1 }, fields: fields(p[0] * q[0]), bill: bill(true) }
          return text
        }
        const [a, b, c, d] = [p.slice(0, half), p.slice(half), q.slice(0, half), q.slice(half)], rows = [['', ''], ['', '']]
        const fields = (tone = {}) => ({ rows, left: [`a ${worth(a)}`, `b ${worth(b)}`], top: [`c ${worth(c)}`, `d ${worth(d)}`], tone })
        let products = 0
        const longer = first.length < n || second.length < n
        yield { at: 'begin', say: longer ? `With zeros in front both numbers get ${n} digits, ${p.join('')} and ${q.join('')}. So they can be halved.` : `Both numbers have ${n} digits, so they can be halved.`, vars: { products }, fields: { rows: [['', ''], ['', '']], left: ['a', 'b'], top: ['c', 'd'] }, bill: bill() }
        yield { at: 'split', say: `Cut both in the middle: a = ${worth(a)} and b = ${worth(b)}, c = ${worth(c)} and d = ${worth(d)}. There are four fields.`, vars: { products }, fields: fields(), bill: bill() }
        const value = {}
        for (const [r, x, X] of [[0, a, 'a'], [1, b, 'b']]) for (const [k, y, Y] of [[0, c, 'c'], [1, d, 'd']]) {
          const sums = spread(x, y)
          rows[r][k] = value[X + Y] = worth(sums); products += half * half
          yield { at: half === 1 ? [r ? 'lower' : 'upper', 'one'] : r ? 'lower' : 'upper', say: half === 1 ? `${X} · ${Y} = ${x[0]} · ${y[0]} = ${rows[r][k]}. That is penny number ${products}.` : `${X} · ${Y} = ${worth(x)} · ${worth(y)}. It is halved as well and takes ${half * half} small products again. That makes ${rows[r][k]}.`, vars: { products }, fields: fields({ now: [[r, k]] }), bill: bill() }
        }
        const { ac, ad, bc, bd } = value, zeros = 10 ** half
        yield { at: 'add', say: `a · d and b · c count the same: ${ad} + ${bc} = ${ad + bc}. So the product is ${ac} · ${big(zeros * zeros)} + ${ad + bc} · ${big(zeros)} + ${bd}.`, vars: { products }, fields: fields({ pair: [[0, 1], [1, 0]] }), bill: bill() }
        yield { at: 'end', say: `That is ${big(+text)}. ${n} digits have cost ${products} pennies, as many as without halving.`, vars: { products }, fields: fields(), bill: bill(true) }
        return text
      },
      code: {
        python: `
def long_product(first, second):
    n = 1
    while n < max(len(first), len(second)):
        n *= 2
    p = [int(x) for x in first.zfill(n)]         #@ begin
    q = [int(x) for x in second.zfill(n)]        #@ begin
    return carry(multiply(p, q))                 #@ end

def multiply(p, q):
    n, half = len(p), len(p) // 2
    if n == 1:
        return [p[0] * q[0]]                     #@ one
    a, b, c, d = p[:half], p[half:], q[:half], q[half:]   #@ split
    ac, ad = multiply(a, c), multiply(a, d)      #@ upper
    bc, bd = multiply(b, c), multiply(b, d)      #@ lower
    sums = [0] * (2 * n - 1)
    for i in range(n - 1):
        sums[i] += ac[i]                         #@ add
        sums[i + half] += ad[i] + bc[i]          #@ add
        sums[i + n] += bd[i]                     #@ add
    return sums

def carry(sums):
    digits, rest = [], 0
    for x in reversed(sums):
        rest += x
        digits.append(str(rest % 10))
        rest //= 10
    digits.append(str(rest))
    return ''.join(reversed(digits)).lstrip('0') or '0'
`,
        js: `
function longProduct(first, second) {
  let n = 1;
  while (n < Math.max(first.length, second.length)) n *= 2;
  const p = [...first.padStart(n, '0')].map(Number);    //@ begin
  const q = [...second.padStart(n, '0')].map(Number);   //@ begin
  return carry(multiply(p, q));                  //@ end
}

function multiply(p, q) {
  const n = p.length, half = n / 2;
  if (n === 1) return [p[0] * q[0]];             //@ one
  const a = p.slice(0, half), b = p.slice(half); //@ split
  const c = q.slice(0, half), d = q.slice(half); //@ split
  const ac = multiply(a, c), ad = multiply(a, d);   //@ upper
  const bc = multiply(b, c), bd = multiply(b, d);   //@ lower
  const sums = Array(2 * n - 1).fill(0);
  for (let i = 0; i < n - 1; i++) {
    sums[i] += ac[i];                            //@ add
    sums[i + half] += ad[i] + bc[i];             //@ add
    sums[i + n] += bd[i];                        //@ add
  }
  return sums;
}

function carry(sums) {
  let text = '', rest = 0;
  for (let i = sums.length - 1; i >= 0; i--) {
    rest += sums[i];
    text = (rest % 10) + text;
    rest = Math.floor(rest / 10);
  }
  return (rest + text).replace(/^0+(?=\\d)/, '');
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static String longProduct(String first, String second) {
    int n = 1;
    while (n < Math.max(first.length(), second.length())) n *= 2;
    int[] p = digits(first, n), q = digits(second, n);   //@ begin
    return carry(multiply(p, q));                //@ end
  }

  static int[] multiply(int[] p, int[] q) {
    int n = p.length, half = n / 2;
    if (n == 1) return new int[] {p[0] * q[0]};  //@ one
    int[] a = front(p), b = back(p);             //@ split
    int[] c = front(q), d = back(q);             //@ split
    int[] ac = multiply(a, c), ad = multiply(a, d);   //@ upper
    int[] bc = multiply(b, c), bd = multiply(b, d);   //@ lower
    int[] sums = new int[2 * n - 1];
    for (int i = 0; i < n - 1; i++) {
      sums[i] += ac[i];                          //@ add
      sums[i + half] += ad[i] + bc[i];           //@ add
      sums[i + n] += bd[i];                      //@ add
    }
    return sums;
  }

  static int[] front(int[] p) { return Arrays.copyOfRange(p, 0, p.length / 2); }

  static int[] back(int[] p) { return Arrays.copyOfRange(p, p.length / 2, p.length); }

  static int[] digits(String text, int n) {
    int[] out = new int[n];
    int empty = n - text.length();
    for (int i = empty; i < n; i++) out[i] = text.charAt(i - empty) - '0';
    return out;
  }

  static String carry(int[] sums) {
    StringBuilder digits = new StringBuilder();
    int rest = 0;
    for (int i = sums.length - 1; i >= 0; i--) {
      rest += sums[i];
      digits.append(rest % 10);
      rest /= 10;
    }
    String text = digits.reverse().insert(0, rest).toString();
    return text.replaceFirst("^0+(?=\\\\d)", "");
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

using List = vector<int>;

List front(const List& p) { return List(p.begin(), p.begin() + p.size() / 2); }
List back(const List& p) { return List(p.begin() + p.size() / 2, p.end()); }

List multiply(const List& p, const List& q) {
  int n = p.size(), half = n / 2;
  if (n == 1) return {p[0] * q[0]};              //@ one
  List a = front(p), b = back(p);                //@ split
  List c = front(q), d = back(q);                //@ split
  List ac = multiply(a, c), ad = multiply(a, d); //@ upper
  List bc = multiply(b, c), bd = multiply(b, d); //@ lower
  List sums(2 * n - 1);
  for (int i = 0; i < n - 1; i++) {
    sums[i] += ac[i];                            //@ add
    sums[i + half] += ad[i] + bc[i];             //@ add
    sums[i + n] += bd[i];                        //@ add
  }
  return sums;
}

List digits(const string& text, int n) {
  List out(n - text.size());
  for (char x : text) out.push_back(x - '0');
  return out;
}

string carry(const List& sums) {
  string text;
  int rest = 0;
  for (int i = (int)sums.size() - 1; i >= 0; i--) {
    rest += sums[i];
    text += char('0' + rest % 10);
    rest /= 10;
  }
  text += char('0' + rest);
  while (text.size() > 1 && text.back() == '0') text.pop_back();
  reverse(text.begin(), text.end());
  return text;
}

string longProduct(const string& first, const string& second) {
  int n = 1;
  while (n < (int)max(first.size(), second.size())) n *= 2;
  List p = digits(first, n), q = digits(second, n);   //@ begin
  return carry(multiply(p, q));                  //@ end
}
`,
      },
    },
    {
      id: 'three-half-products',
      name: 'Get the middle out of a single product',
      time: 'O(n^1.59)', space: 'O(n)',
      cost: 'Twice the digits cost three times as many small products, not four times. For 1,024 digits that is 59,049 in place of 1,048,576. The additions grow at the same pace.',
      idea: [
        'Of the four fields, a · d and b · c are only needed as a sum. And this sum can be had without either of them. Multiply (a + b) by (c + d): that single product holds all four fields at once.',
        'a · c and b · d are needed anyway. Take them away from it, and what is left is a · d + b · c. So three products do the work of four, and each of the three is worked out in the same way again. The price is a few more additions, and these are cheap.',
      ],
      right: '(a + b) · (c + d) is a · c + a · d + b · c + b · d, by multiplying out. Without the first and the last part, exactly the middle remains. The three results are added at the same places as with four products, so the value is the same. As nothing is carried on the way, a + b has as many places as a, and the halves always fit together.',
      use: 'For numbers of many hundred digits. A program stops halving at some dozen digits and goes on digit by digit, because calls and additions take time as well.',
      views: { fields: { type: 'grid', label: 'fields of this product' }, places: { type: 'row', label: 'sum of each place, ones on the right', index: false } },
      *steps({ first, second }) {
        const n = lengthFor(first, second), p0 = digitsOf(first, n), q0 = digitsOf(second, n), blank = { cells: Array(2 * n).fill('') }
        let products = 0
        const cut = (p) => [p.slice(0, p.length / 2), p.slice(p.length / 2)]
        const fields = ([a, b, c, d], ac, bd, tone = {}) => ({ rows: [[ac, '?'], ['?', bd]], left: [`a ${worth(a)}`, `b ${worth(b)}`], top: [`c ${worth(c)}`, `d ${worth(d)}`], tone })
        if (n === 1) {
          const one = (x) => ({ rows: [[x]], left: [`${p0[0]}`], top: [`${q0[0]}`] }), { text, cells } = carried([p0[0] * q0[0]])
          yield { at: 'begin', say: 'Both numbers have a single digit. No halving is needed.', vars: { products }, fields: one(''), places: blank }
          yield { at: ['one', 'end'], say: `${p0[0]} · ${q0[0]} = ${text}. That is the answer, for one penny.`, vars: { products: 1 }, fields: one(+text), places: { cells } }
          return text
        }
        // A product of two halves with two digits each, in two steps
        function* inner(p, q) {
          const parts = [...cut(p), ...cut(q)], [a, b, c, d] = parts.map(worth), ac = a * c, bd = b * d, both = (a + b) * (c + d)
          products += 3
          yield { at: ['outer', 'both'], say: `${worth(p)} · ${worth(q)} is halved, too: ${a} · ${c} = ${ac}, ${b} · ${d} = ${bd} and ${a + b} · ${c + d} = ${both}.`, vars: { products, both }, fields: fields(parts, ac, bd, { good: [[0, 0], [1, 1]] }), places: blank }
          yield { at: 'minus', say: `${both} − ${ac} − ${bd} = ${both - ac - bd} is the middle. ${ac} · 100 + ${both - ac - bd} · 10 + ${bd} = ${big(worth(spread(p, q)))}.`, vars: { products, both }, fields: fields(parts, ac, bd, { gone: [[0, 0], [1, 1]], now: [[0, 1], [1, 0]] }), places: blank }
        }
        const parts = [...cut(p0), ...cut(q0)], [a, b, c, d] = parts, tiny = n === 2, V = parts.map(worth)
        const longer = first.length < n || second.length < n
        yield { at: 'begin', say: longer ? `Zeros in front bring both numbers to ${n} digits: ${p0.join('')} and ${q0.join('')}.` : `Two numbers of ${n} digits. Digit by digit they would cost ${n * n} pennies.`, vars: { products }, fields: { rows: [['', ''], ['', '']], left: ['a', 'b'], top: ['c', 'd'] }, places: blank }
        yield { at: 'split', say: `Cut both in the middle: a = ${V[0]} and b = ${V[1]}, c = ${V[2]} and d = ${V[3]}. Two of the four fields will stay unknown.`, vars: { products }, fields: fields(parts, '', ''), places: blank }
        if (tiny) products++; else yield* inner(a, c)
        const ac = spread(a, c), AC = worth(ac)
        yield { at: tiny ? ['outer', 'one'] : 'outer', say: `a · c = ${V[0]} · ${V[2]} = ${AC}. This one goes to the very front.`, vars: { products }, fields: fields(parts, AC, '', { good: [[0, 0]] }), places: blank }
        if (tiny) products++; else yield* inner(b, d)
        const bd = spread(b, d), BD = worth(bd)
        yield { at: tiny ? ['outer', 'one'] : 'outer', say: `b · d = ${V[1]} · ${V[3]} = ${BD}. This one goes to the very end.`, vars: { products }, fields: fields(parts, AC, BD, { good: [[1, 1]] }), places: blank }
        if (tiny) products++; else yield* inner(plus(a, b), plus(c, d))
        const both = spread(plus(a, b), plus(c, d)), BOTH = worth(both), middle = both.map((x, i) => x - ac[i] - bd[i]), MID = worth(middle)
        yield { at: tiny ? ['both', 'one'] : 'both', say: `(${V[0]} + ${V[1]}) · (${V[2]} + ${V[3]}) = ${V[0] + V[1]} · ${V[2] + V[3]} = ${BOTH}. This single product holds all four fields together.`, vars: { products, both: BOTH }, fields: fields(parts, AC, BD, { pair: [[0, 0], [0, 1], [1, 0], [1, 1]] }), places: blank }
        yield { at: 'minus', say: `Take away the two known fields: ${BOTH} − ${AC} − ${BD} = ${MID}. So much is in the two unknown ones together, and more need not be known.`, vars: { products, both: BOTH }, fields: fields(parts, AC, BD, { gone: [[0, 0], [1, 1]], now: [[0, 1], [1, 0]] }), places: blank }
        const sums = spread(p0, q0), half = n / 2
        yield { at: ['add', 'minus'], say: tiny ? `Put them into their places: ${AC} hundreds, ${MID} tens and ${BD} ones.` : `Add them at their places: ${AC} · 10,000 + ${MID} · 100 + ${BD}. In the middle they overlap.`, vars: { products }, fields: fields(parts, AC, BD), places: { cells: ['', ...sums], tone: { now: range(1 + half, 1 + half + n - 1) } } }
        const { text, say, cells } = carried(sums)
        yield { at: 'carry', say, vars: { products }, fields: fields(parts, AC, BD), places: { cells, tone: { good: range(cells.length - text.length, cells.length) } } }
        yield { at: 'end', say: `The product is ${big(+text)}, for ${products} pennies in place of ${n * n}.`, vars: { products }, fields: fields(parts, AC, BD), places: { cells } }
        return text
      },
      code: {
        python: `
def long_product(first, second):
    n = 1
    while n < max(len(first), len(second)):
        n *= 2
    p = [int(x) for x in first.zfill(n)]         #@ begin
    q = [int(x) for x in second.zfill(n)]        #@ begin
    return carry(multiply(p, q))                 #@ end

def multiply(p, q):
    n, half = len(p), len(p) // 2
    if n == 1:
        return [p[0] * q[0]]                     #@ one
    a, b, c, d = p[:half], p[half:], q[:half], q[half:]   #@ split
    ac, bd = multiply(a, c), multiply(b, d)      #@ outer
    both = multiply(plus(a, b), plus(c, d))      #@ both
    sums = [0] * (2 * n - 1)
    for i in range(n - 1):
        sums[i] += ac[i]                         #@ add
        sums[i + half] += both[i] - ac[i] - bd[i]   #@ minus
        sums[i + n] += bd[i]                     #@ add
    return sums

def plus(a, b):
    return [x + y for x, y in zip(a, b)]

def carry(sums):
    digits, rest = [], 0
    for x in reversed(sums):
        rest += x
        digits.append(str(rest % 10))            #@ carry
        rest //= 10                              #@ carry
    digits.append(str(rest))
    return ''.join(reversed(digits)).lstrip('0') or '0'
`,
        js: `
function longProduct(first, second) {
  let n = 1;
  while (n < Math.max(first.length, second.length)) n *= 2;
  const p = [...first.padStart(n, '0')].map(Number);    //@ begin
  const q = [...second.padStart(n, '0')].map(Number);   //@ begin
  return carry(multiply(p, q));                  //@ end
}

function multiply(p, q) {
  const n = p.length, half = n / 2;
  if (n === 1) return [p[0] * q[0]];             //@ one
  const a = p.slice(0, half), b = p.slice(half); //@ split
  const c = q.slice(0, half), d = q.slice(half); //@ split
  const ac = multiply(a, c), bd = multiply(b, d);   //@ outer
  const both = multiply(plus(a, b), plus(c, d)); //@ both
  const sums = Array(2 * n - 1).fill(0);
  for (let i = 0; i < n - 1; i++) {
    sums[i] += ac[i];                            //@ add
    sums[i + half] += both[i] - ac[i] - bd[i];   //@ minus
    sums[i + n] += bd[i];                        //@ add
  }
  return sums;
}

const plus = (a, b) => a.map((x, i) => x + b[i]);

function carry(sums) {
  let text = '', rest = 0;
  for (let i = sums.length - 1; i >= 0; i--) {
    rest += sums[i];
    text = (rest % 10) + text;                   //@ carry
    rest = Math.floor(rest / 10);                //@ carry
  }
  return (rest + text).replace(/^0+(?=\\d)/, '');
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static String longProduct(String first, String second) {
    int n = 1;
    while (n < Math.max(first.length(), second.length())) n *= 2;
    int[] p = digits(first, n), q = digits(second, n);   //@ begin
    return carry(multiply(p, q));                //@ end
  }

  static int[] multiply(int[] p, int[] q) {
    int n = p.length, half = n / 2;
    if (n == 1) return new int[] {p[0] * q[0]};  //@ one
    int[] a = front(p), b = back(p);             //@ split
    int[] c = front(q), d = back(q);             //@ split
    int[] ac = multiply(a, c), bd = multiply(b, d);   //@ outer
    int[] both = multiply(plus(a, b), plus(c, d));    //@ both
    int[] sums = new int[2 * n - 1];
    for (int i = 0; i < n - 1; i++) {
      sums[i] += ac[i];                          //@ add
      sums[i + half] += both[i] - ac[i] - bd[i]; //@ minus
      sums[i + n] += bd[i];                      //@ add
    }
    return sums;
  }

  static int[] plus(int[] a, int[] b) {
    int[] out = a.clone();
    for (int i = 0; i < b.length; i++) out[i] += b[i];
    return out;
  }

  static int[] front(int[] p) { return Arrays.copyOfRange(p, 0, p.length / 2); }

  static int[] back(int[] p) { return Arrays.copyOfRange(p, p.length / 2, p.length); }

  static int[] digits(String text, int n) {
    int[] out = new int[n];
    int empty = n - text.length();
    for (int i = empty; i < n; i++) out[i] = text.charAt(i - empty) - '0';
    return out;
  }

  static String carry(int[] sums) {
    StringBuilder digits = new StringBuilder();
    int rest = 0;
    for (int i = sums.length - 1; i >= 0; i--) {
      rest += sums[i];
      digits.append(rest % 10);                  //@ carry
      rest /= 10;                                //@ carry
    }
    String text = digits.reverse().insert(0, rest).toString();
    return text.replaceFirst("^0+(?=\\\\d)", "");
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

using List = vector<int>;

List front(const List& p) { return List(p.begin(), p.begin() + p.size() / 2); }
List back(const List& p) { return List(p.begin() + p.size() / 2, p.end()); }

List plusEach(List a, const List& b) {
  for (size_t i = 0; i < b.size(); i++) a[i] += b[i];
  return a;
}

List multiply(const List& p, const List& q) {
  int n = p.size(), half = n / 2;
  if (n == 1) return {p[0] * q[0]};              //@ one
  List a = front(p), b = back(p);                //@ split
  List c = front(q), d = back(q);                //@ split
  List ac = multiply(a, c), bd = multiply(b, d); //@ outer
  List both = multiply(plusEach(a, b), plusEach(c, d));   //@ both
  List sums(2 * n - 1);
  for (int i = 0; i < n - 1; i++) {
    sums[i] += ac[i];                            //@ add
    sums[i + half] += both[i] - ac[i] - bd[i];   //@ minus
    sums[i + n] += bd[i];                        //@ add
  }
  return sums;
}

List digits(const string& text, int n) {
  List out(n - text.size());
  for (char x : text) out.push_back(x - '0');
  return out;
}

string carry(const List& sums) {
  string text;
  int rest = 0;
  for (int i = (int)sums.size() - 1; i >= 0; i--) {
    rest += sums[i];
    text += char('0' + rest % 10);               //@ carry
    rest /= 10;                                  //@ carry
  }
  text += char('0' + rest);
  while (text.size() > 1 && text.back() == '0') text.pop_back();
  reverse(text.begin(), text.end());
  return text;
}

string longProduct(const string& first, const string& second) {
  int n = 1;
  while (n < (int)max(first.size(), second.size())) n *= 2;
  List p = digits(first, n), q = digits(second, n);   //@ begin
  return carry(multiply(p, q));                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the whole third product into the middle',
      js: `
function longProduct(first, second) {
  const go = (p, q) => {
    const n = p.length, half = n / 2;
    if (n === 1) return [p[0] * q[0]];
    const a = p.slice(0, half), b = p.slice(half), c = q.slice(0, half), d = q.slice(half);
    const ac = go(a, c), bd = go(b, d), both = go(a.map((x, i) => x + b[i]), c.map((x, i) => x + d[i])), sums = Array(2 * n - 1).fill(0);
    for (let i = 0; i < n - 1; i++) { sums[i] += ac[i]; sums[i + half] += both[i]; sums[i + n] += bd[i]; }
    return sums;
  };
  let n = 1, text = '', rest = 0;
  while (n < Math.max(first.length, second.length)) n *= 2;
  for (const x of go([...first.padStart(n, '0')].map(Number), [...second.padStart(n, '0')].map(Number)).reverse()) { rest += x; text = (rest % 10) + text; rest = Math.floor(rest / 10); }
  return (rest + text).replace(/^0+(?=\\d)/, '');
}
`,
    },
    {
      name: 'Halves odd lengths from the front',
      js: `
function longProduct(first, second) {
  const go = (p, q) => {
    if (p.length < 2 || q.length < 2) return BigInt(p) * BigInt(q);
    const half = Math.floor(Math.max(p.length, q.length) / 2), ten = 10n ** BigInt(half);
    const a = p.slice(0, half) || '0', b = p.slice(half) || '0', c = q.slice(0, half) || '0', d = q.slice(half) || '0';
    const ac = go(a, c), bd = go(b, d), both = go(String(BigInt(a) + BigInt(b)), String(BigInt(c) + BigInt(d)));
    return ac * ten * ten + (both - ac - bd) * ten + bd;
  };
  return String(go(first, second));
}
`,
    },
    {
      name: 'Writes the sums side by side without carrying',
      js: `
function longProduct(first, second) {
  const sums = Array(first.length + second.length - 1).fill(0);
  for (let i = 0; i < first.length; i++) for (let j = 0; j < second.length; j++) sums[i + j] += first[i] * second[j];
  return sums.join('').replace(/^0+(?=\\d)/, '');
}
`,
    },
    {
      name: 'Drops what is left over in front',
      js: `
function longProduct(first, second) {
  const sums = Array(first.length + second.length - 1).fill(0);
  for (let i = 0; i < first.length; i++) for (let j = 0; j < second.length; j++) sums[i + j] += first[i] * second[j];
  let text = '', rest = 0;
  for (const x of sums.reverse()) { rest += x; text = (rest % 10) + text; rest = Math.floor(rest / 10); }
  return text.replace(/^0+(?=\\d)/, '');
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting to take the outer fields away', text: '(a + b) · (c + d) is more than the middle. It holds a · c and b · d as well, and these are added at their own places already. Without the two subtractions they count twice.', wrong: 'Puts the whole third product into the middle', shows: { first: '12', second: '12' } },
    { title: 'Halving 123 into 1 and 23', text: 'The back halves must have the same number of digits in both numbers, as that number says how many zeros belong to the front halves. Fill up with zeros in front first, or count the digits from the back.', wrong: 'Halves odd lengths from the front', shows: { first: '123', second: '45' } },
    { title: 'Taking the sums for digits', text: '15 · 15 has the sums 1, 10 and 25. Written side by side that is 11025. Each sum may keep one digit, the rest goes to the next place.', wrong: 'Writes the sums side by side without carrying', shows: { first: '15', second: '15' } },
    { title: 'Losing the last carry', text: 'After the first place something may be left over, and it has no sum of its own. For 90 · 90 the front sum is 81. The 1 is written there, and the 8 needs a new place.', wrong: 'Drops what is left over in front', shows: { first: '90', second: '90' } },
    { title: 'Hoping that halving alone helps', text: 'Four products of half the length cost as much as one of the full length. The gain comes only from leaving out one of the four.' },
  ],
  questions: [
    { q: 'Who found this?', a: 'In 1960 the famous mathematician Kolmogorov said in Moscow that n · n steps are probably needed, as nobody had found anything better in thousands of years. A week later the student Anatoly Karatsuba, 23 years old, showed him this way.' },
    { q: 'Where does the 1.59 come from?', a: 'Doubling the digits triples the products. A power of n that triples when n doubles has the exponent log 3 / log 2, about 1.585. With four products it would be log 4 / log 2, and that is 2.' },
    { q: 'Is it really used?', a: 'Yes. Python multiplies its whole numbers in just this way once both have more than about 600 digits. Below that the plain table is faster, because it needs no calls and no lists in between.' },
    { q: 'Why is nothing carried before the end?', a: 'With carrying, a + b could get one digit more than a, and the halves would no longer match. The lists keep their length, and only the sums in them grow. With 1,000 digits they stay below 90 million, so 32 bits are enough.' },
    { q: 'Does it go on with more parts?', a: 'Yes. Cut into three parts, five products do the work of nine. For numbers with many thousand digits there is a way with waves, the Fourier transform, that is faster still.' },
  ],
  related: ['multiply-two-long-numbers', 'merge-sort', 'different-ways-to-place-brackets'],
}
