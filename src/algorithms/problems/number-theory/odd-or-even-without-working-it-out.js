const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The formula cut into numbers and signs, and into the parts between plus and minus
const words = (formula) => formula.match(/\d+|[+*-]/g)
const partsOf = (formula) => {
  const parts = [[]]
  for (const [i, w] of words(formula).entries()) (w === '+' || w === '-' ? parts.push([]) : parts.at(-1).push(i))
  return parts
}
const odd = (word) => '13579'.includes(word.at(-1))
const name = (is) => (is ? 'odd' : 'even')
// A formula with `size` characters. `number` gets the digits it may have, `sign` the place
const long = (size, number, sign) => {
  const room = (left) => (left > 18 && left - 18 === 1 ? 17 : Math.min(18, left)), out = [number(room(size))]
  for (let left = size - out[0].length, i = 1; left >= 2; i++) { const next = sign(i) + number(room(left - 1)); out.push(next); left -= next.length }
  return out.join('')
}
// The true result, for tests that need one of the two answers
const isOdd = (formula) => { const cells = words(formula); return partsOf(formula).filter((part) => part.every((i) => cells[i] === '*' || odd(cells[i]))).length % 2 === 1 }
const sign = (r) => () => r.pick(['+', '-', '*'])
// By chance, and a last 0 or 1 makes the result odd or even as wanted
const madeTo = (want, formula) => `${formula}+${isOdd(formula) === want ? 0 : 1}`
const digits = (r, n, last = '0123456789') => (n > 1 ? String(r.int(1, 9)) + range(2, n).map(() => r.int(0, 9)).join('') : '') + r.pick([...last])

export default {
  rank: 26001,
  title: 'Odd or even without working it out',
  known: ['parity', 'remainder by two'],
  also: ['parity of an expression', 'is the result odd or even', 'evaluate an expression modulo 2'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'number-theory': 'modular-arithmetic' },
  tags: ['remainders', 'maths'],
  topics: [],
  about: 'A calculation fills the whole board, and its result would have thousands of digits. Say only whether it is odd or even.',

  task: [
    'A calculation is written on a long board. The text `formula` has whole numbers, and between each two of them one sign: `+`, `-` or `*`. There are no spaces and no brackets. As usual, times goes before plus and minus.',
    'Two friends bet whether the result is odd or even. Return `true` if it is odd and `false` if it is even. The result may be below 0, and -5 is odd just like 5.',
  ],
  call: {
    name: 'isOdd',
    takes: { formula: { type: 'string', label: 'Calculation', letters: '0-9+*-', lettersSay: 'only digits and the signs + - *', least: 1, upTo: 200000, most: 14 } },
    gives: 'bool',
    valid: ({ formula }) => (/^(0|[1-9]\d{0,17})([+*-](0|[1-9]\d{0,17}))*$/.test(formula) ? undefined : 'Write numbers of up to 18 digits without a 0 in front, and one sign between each two.'),
  },
  examples: [
    { in: { formula: '5+3*4-8*7' }, out: true, why: 'Times goes first: 5 + 12 - 56 is -39, and that is odd.' },
    { in: { formula: '9*3+7-6' }, out: false, why: 'With the product first this is 27 + 7 - 6. That makes 28, an even number.' },
    { in: { formula: '11*5*13' }, out: true, why: 'The result is 715. All three numbers are odd.' },
  ],
  limits: [
    { is: '1 to 200,000 characters', so: 'One walk through the text is enough.' },
    { is: 'Numbers from 0 with up to 18 digits', so: 'Many products are too long for every built-in number. Their last digit is all that matters.', met: ({ formula }) => /(^|\D)\d{18}(\D|$)/.test(formula) || /(^|\D)0(\D|$)/.test(formula) },
  ],
  hints: [
    'Which digit of a number tells you whether it is odd?',
    'When is a product odd? Try 3 · 5, 3 · 4 and 2 · 6. And does it matter for a sum of two numbers whether the second one is added or taken away?',
  ],
  asks: {
    views: { board: { type: 'row', index: false, label: 'the calculation' } },
    *steps() {
      const cells = words('5+3*4-8*7')
      yield { say: 'This is on the board. Is the result odd or even?', vars: { formula: '5+3*4-8*7' }, board: { cells } }
      yield { say: 'Times goes first. 3 · 4 is 12, and 8 · 7 is 56.', board: { cells, tone: { now: [2, 3, 4], pair: [6, 7, 8] } } }
      yield { say: 'Simply going from left to right is wrong. 5 + 3 is 8, but that is not a part of this calculation.', board: { cells, tone: { bad: [0, 1, 2] } } }
      yield { say: '5 + 12 − 56 is −39. That is odd, also below 0. Return true.', vars: { answer: true }, board: { cells, tone: { good: range(0, 9) } } }
    },
  },
  hidden: [
    { name: 'A single odd number', in: { formula: '7' }, breaks: 'Waiting for a sign before the number is counted. There is none here.' },
    { name: 'Nothing', in: { formula: '0' }, breaks: 'Taking 0 for odd, or for a missing number. It is even.' },
    { name: 'Odd and below 0', in: { formula: '4-3*3' }, breaks: 'Asking whether the rest by 2 is 1. For -5 it is -1 in most languages.', catches: ['Asks for a rest of 1'] },
    { name: 'Another one below 0', in: { formula: '2-20-1*3' }, breaks: 'The same trap: -21 is odd, but its rest by 2 is not 1.', catches: ['Asks for a rest of 1'] },
    { name: 'Times after plus', in: { formula: '1+1*2' }, breaks: 'Going from left to right. That gives 4, but the result is 3.', catches: ['Goes from left to right', 'Looks at the last number only'] },
    { name: 'A sum in front of a long product', in: { formula: '3+6*5*2-1' }, breaks: 'Multiplying the sum 3 + 6 by 5 and by 2. Only the 6 belongs to the product.', catches: ['Goes from left to right'] },
    { name: 'One even number in a product', in: { formula: '7*9*10*3' }, breaks: 'Counting the odd numbers. There are three, but the 10 makes the whole product even.', catches: ['Counts the odd numbers', 'One odd factor is enough'] },
    { name: 'Large odd numbers only', size: 200000, make: (r, n) => ({ formula: long(n, (d) => digits(r, d, '13579'), () => '*') }), want: () => true, breaks: 'Working it out in plain numbers. The product has more than 180,000 digits.', catches: ['Works in plain numbers'] },
    { name: 'One 0 at the end', size: 200000, make: (r, n) => ({ formula: `${long(n - 2, (d) => digits(r, d, '13579'), () => '*')}*0` }), want: () => false, breaks: 'Stopping before the last number. It makes everything even.', catches: ['One odd factor is enough'] },
    { name: 'A hundred thousand ones', size: 200000, make: (r, n) => ({ formula: long(n, () => '1', (i) => (i % 2 ? '-' : '+')) }), want: ({ formula }) => Math.ceil(formula.length / 2) % 2 === 1, breaks: 'A new text or list for each sign, copied again and again.' },
    { name: 'Long even numbers and a 1', size: 200000, make: (r, n) => ({ formula: `1+${long(n - 2, (d) => digits(r, d, '2468'), () => r.pick(['+', '-']))}` }), want: () => true, breaks: 'Adding in plain numbers. The sum has more than 16 digits, and the small 1 is lost.', catches: ['Works in plain numbers'] },
    { name: 'All signs, and the result is odd', size: 200000, make: (r, n) => ({ formula: madeTo(true, long(n - 2, (d) => digits(r, d, '1357902'), sign(r))) }), want: () => true, breaks: 'Results that are too large. After rounding nearly everything looks even.', catches: ['Works in plain numbers'] },
    { name: 'All signs, and the result is even', size: 200000, make: (r, n) => ({ formula: madeTo(false, long(n - 2, (d) => digits(r, d, '1357902'), sign(r))) }), want: () => false, breaks: 'Any mistake with the order of the signs, in thousands of products of different length.' },
    { name: 'Single digits by chance', size: 200000, make: (r, n) => ({ formula: long(n, () => `${r.int(0, 9)}`, sign(r)) }), breaks: 'The same with a hundred thousand numbers, many of them 0.' },
    { name: 'Everything by chance', size: 200000, make: 'random', breaks: 'Any mistake with the order of the signs, once more with other numbers.' },
  ],
  random: (r, size) => {
    if (size) return { formula: long(size, (d) => digits(r, d, '1357902'), sign(r)) }
    return { formula: range(0, r.int(1, 5)).map((i) => (i ? sign(r)() : '') + r.int(0, 12)).join('') }
  },
  worst: (n) => ({ formula: '1+'.repeat(Math.ceil(n / 2)).slice(0, -1) }),

  approaches: [
    {
      id: 'part-by-part',
      name: 'Cut at plus and minus, look at each part',
      time: 'O(n)', space: 'O(n)',
      cost: 'The text is cut into pieces once, and the last digit of each number is looked at. The pieces need about as much memory as the text.',
      idea: [
        'Plus and minus separate the parts that are worked out first. Each part is a single number or a product.',
        'A product is odd only if all its numbers are odd, and for that the last digits are enough. Count the odd parts. If their number is odd, the result is odd.',
      ],
      right: 'An even factor brings a 2 into the product, and nothing takes it out again. Without one the product has no 2 in it. In the sum an even part changes nothing, and each odd part turns odd into even and even into odd, no matter whether it is added or taken away. We begin with 0, which is even, so an odd number of turns ends at odd.',
      use: 'When the text is not too long and you want code that reads like the rule itself.',
      views: { board: { type: 'row', index: false, label: 'the calculation' }, parts: { type: 'grid', label: 'the parts between plus and minus' } },
      *steps({ formula }) {
        const cells = words(formula), parts = partsOf(formula), found = []
        yield { at: 'begin', say: `The parts between plus and minus are worked out first. There ${parts.length === 1 ? 'is 1' : `are ${parts.length}`}.`, vars: { odd_parts: 0 }, board: { cells, tone: { pair: cells.flatMap((c, i) => (c === '+' || c === '-' ? [i] : [])) } }, parts: { rows: [parts.map(() => '')] } }
        let count = 0
        for (const [p, places] of parts.entries()) {
          const numbers = places.filter((i) => cells[i] !== '*'), even = numbers.filter((i) => !odd(cells[i])), is = !even.length
          if (is) count++
          found.push(name(is))
          yield { at: ['part', 'test', ...(is ? ['count'] : [])], say: numbers.length === 1 ? `${cells[numbers[0]]} stands alone and is ${name(is)}.${is ? ` That makes ${count} odd ${count === 1 ? 'part' : 'parts'}.` : ''}` : is ? `In ${places.map((i) => cells[i]).join(' ').replaceAll('*', '·')} all numbers are odd, so the product is odd. That makes ${count} odd ${count === 1 ? 'part' : 'parts'}.` : `In ${places.map((i) => cells[i]).join(' ').replaceAll('*', '·')} the ${cells[even[0]]} is even. That is enough to make the product even.`, vars: { odd_parts: count }, board: { cells, tone: { now: places.filter((i) => !even.includes(i)), bad: even } }, parts: { rows: [parts.map((_, i) => found[i] ?? '')], tone: { now: [[0, p]] } } }
        }
        yield { at: 'end', say: `${count} odd ${count === 1 ? 'part' : 'parts'}: that is an ${name(count % 2)} number of them, so the result is ${name(count % 2)}. Return ${count % 2 === 1}.`, vars: { odd_parts: count }, board: { cells }, parts: { rows: [found], tone: { good: found.flatMap((f, i) => (f === 'odd' ? [[0, i]] : [])) } } }
        return count % 2 === 1
      },
      code: {
        python: `
def is_odd(formula):
    odd_parts = 0                            #@ begin
    for part in formula.replace("-", "+").split("+"):   #@ part
        if all(number[-1] in "13579" for number in part.split("*")):   #@ test
            odd_parts += 1                   #@ count
    return odd_parts % 2 == 1                #@ end
`,
        js: `
function isOdd(formula) {
  let oddParts = 0;                          //@ begin
  for (const part of formula.split(/[+-]/)) {   //@ part
    if (part.split("*").every((number) => /[13579]$/.test(number))) {   //@ test
      oddParts++;                            //@ count
    }
  }
  return oddParts % 2 === 1;                 //@ end
}
`,
        java: `
class Solution {
  static boolean allOdd(String part) {
    for (String number : part.split("\\\\*")) {
      if ((number.charAt(number.length() - 1) - '0') % 2 == 0) return false;
    }
    return true;
  }

  static boolean isOdd(String formula) {
    int oddParts = 0;                        //@ begin
    for (String part : formula.split("[+-]")) {   //@ part
      if (allOdd(part)) {                    //@ test
        oddParts++;                          //@ count
      }
    }
    return oddParts % 2 == 1;                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <sstream>
#include <string>
using namespace std;

bool allOdd(const string& part) {
  stringstream numbers(part);
  string number;
  while (getline(numbers, number, '*')) {
    if ((number.back() - '0') % 2 == 0) return false;
  }
  return true;
}

bool isOdd(const string& formula) {
  int oddParts = 0;                          //@ begin
  string text = formula, part;
  replace(text.begin(), text.end(), '-', '+');
  stringstream parts(text);
  while (getline(parts, part, '+')) {        //@ part
    if (allOdd(part)) {                      //@ test
      oddParts++;                            //@ count
    }
  }
  return oddParts % 2 == 1;                  //@ end
}
`,
      },
    },
    {
      id: 'two-answers-on-the-way',
      name: 'Walk through once with two yes-or-no values',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each character is read once, and nothing is stored but two values.',
      idea: [
        'Keep two things: whether the sum of all finished parts is odd, and whether the product that is being read is odd so far.',
        'Only the digit right in front of a sign matters. If it is even, the product is even. At a plus or a minus the product is finished: if it is odd, the sum changes between odd and even. Then a new product begins, and an empty one counts as odd, like the number 1.',
      ],
      right: 'After each plus or minus the first value is right for everything to the left of the sign, because a finished product changes it exactly when it is odd. The second value is right inside a product, as one even number makes it even for good. A plus that is thought at the end closes the last product too.',
      use: 'Always. It also works when the text comes in piece by piece and is never there as a whole.',
      views: { board: { type: 'row', index: false, label: 'the calculation, and a plus at the end' } },
      *steps({ formula }) {
        const cells = [...words(formula), '+']
        let result = false, product = true
        yield { at: 'begin', say: 'Nothing is added up yet, so the sum is even. The product is empty and counts as odd.', vars: { result, product }, board: { cells } }
        for (let i = 1; i < cells.length; i += 2) {
          const number = cells[i - 1], even = !odd(number), closes = cells[i] !== '*', was = result
          if (even) product = false
          const full = product
          if (closes) { result = result !== product; product = true }
          yield { at: [...(even ? ['number'] : []), ...(closes ? ['add'] : [])], say: `${number} is ${name(!even)}${closes ? '' : even ? ', so this product is even for good' : `, and the product stays ${name(product)}`}. ${closes ? `The part ends here and is ${name(full)}, so the sum ${full ? `turns from ${name(was)} to ${name(result)}` : `stays ${name(result)}`}.` : ''}`.trim(), vars: { result, product }, board: { cells, tone: { kept: range(0, i - 1), [even ? 'bad' : 'now']: [i - 1], pair: [i] } } }
        }
        yield { at: 'end', say: `The sum is ${name(result)}. Return ${result}.`, vars: { result }, board: { cells, tone: { good: range(0, cells.length - 1) } } }
        return result
      },
      code: {
        python: `
def is_odd(formula):
    result, product = False, True            #@ begin
    last = ""
    for sign in formula + "+":
        if not sign.isdigit():
            if last in "02468":
                product = False              #@ number
            if sign != "*":
                result = result != product   #@ add
                product = True               #@ add
        last = sign
    return result                            #@ end
`,
        js: `
function isOdd(formula) {
  let result = false, product = true;        //@ begin
  for (let i = 1; i <= formula.length; i++) {
    const sign = i < formula.length ? formula[i] : "+";
    if (sign >= "0" && sign <= "9") continue;
    if (Number(formula[i - 1]) % 2 === 0) product = false;   //@ number
    if (sign !== "*") {
      result = result !== product;           //@ add
      product = true;                        //@ add
    }
  }
  return result;                             //@ end
}
`,
        java: `
class Solution {
  static boolean isOdd(String formula) {
    boolean result = false, product = true;  //@ begin
    for (int i = 1; i <= formula.length(); i++) {
      char sign = i < formula.length() ? formula.charAt(i) : '+';
      if (Character.isDigit(sign)) continue;
      if ((formula.charAt(i - 1) - '0') % 2 == 0) product = false;   //@ number
      if (sign != '*') {
        result = result != product;          //@ add
        product = true;                      //@ add
      }
    }
    return result;                           //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isOdd(const string& formula) {
  bool result = false, product = true;       //@ begin
  for (size_t i = 1; i <= formula.size(); i++) {
    char sign = i < formula.size() ? formula[i] : '+';
    if (sign >= '0' && sign <= '9') continue;
    if ((formula[i - 1] - '0') % 2 == 0) product = false;   //@ number
    if (sign != '*') {
      result = result != product;            //@ add
      product = true;                        //@ add
    }
  }
  return result;                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Goes from left to right',
      js: `
function isOdd(formula) {
  const numbers = formula.split(/[+*-]/), signs = formula.replace(/[0-9]/g, "");
  let odd = Number(numbers[0].slice(-1)) % 2;
  for (let i = 0; i < signs.length; i++) {
    const next = Number(numbers[i + 1].slice(-1)) % 2;
    odd = signs[i] === "*" ? odd * next : (odd + next) % 2;
  }
  return odd === 1;
}
`,
    },
    {
      name: 'Works in plain numbers',
      js: `
function isOdd(formula) {
  let result = 0;
  for (const part of formula.match(/[+-]?[0-9*]+/g)) {
    const product = part.replace(/^[+-]/, "").split("*").reduce((a, b) => a * Number(b), 1);
    result += part[0] === "-" ? -product : product;
  }
  return Math.abs(result) % 2 === 1;
}
`,
    },
    {
      name: 'Counts the odd numbers',
      js: `
function isOdd(formula) {
  return formula.split(/[+*-]/).filter((number) => /[13579]$/.test(number)).length % 2 === 1;
}
`,
    },
    {
      name: 'One odd factor is enough',
      js: `
function isOdd(formula) {
  const parts = formula.split(/[+-]/);
  return parts.filter((part) => part.split("*").some((number) => /[13579]$/.test(number))).length % 2 === 1;
}
`,
    },
    {
      name: 'Looks at the last number only',
      js: `
function isOdd(formula) {
  return Number(formula.slice(-1)) % 2 === 1;
}
`,
    },
    {
      name: 'Asks for a rest of 1',
      js: `
function isOdd(formula) {
  let result = 0n;
  for (const part of formula.match(/[+-]?[0-9*]+/g)) {
    const product = part.replace(/^[+-]/, "").split("*").reduce((a, b) => a * (BigInt(b) % 1000000n), 1n) % 1000000n;
    result += part[0] === "-" ? -product : product;
  }
  return result % 2n === 1n;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that times goes first', text: 'Who goes from sign to sign multiplies a whole sum by the next number. In 1 + 3 · 2 only the 3 is doubled, and the 1 stays odd.', wrong: 'Goes from left to right', shows: { formula: '1+3*2' } },
    { title: 'Counting odd numbers inside products', text: 'In a sum each odd number turns the result. In a product it does nothing: 3 · 5 is odd, although two odd numbers are in it.', wrong: 'Counts the odd numbers', shows: { formula: '3*5' } },
    { title: 'The rest of a negative number', text: 'In Java, C++ and JavaScript -3 leaves -1 by 2. So the question is whether the rest is not 0, never whether it is 1.', wrong: 'Asks for a rest of 1', shows: { formula: '2-5' } },
    { title: 'Working it out', text: 'A double keeps about 16 digits. After that the last ones are rounded, and those decide here. Whole numbers of 64 bits run over, but their last bit stays right all the same.' },
  ],
  questions: [
    { q: 'Why are plus and minus the same here?', a: 'A number and its negative differ by twice the number, and that is even. So taking 7 away changes odd and even in the same way as adding 7.' },
    { q: 'Does this work for other questions than odd or even?', a: 'Yes. Whether the result ends in 0 or 5, or what it leaves by 7, follows in the same way from the rests of the numbers. Only then each number needs its full rest, not just one digit.' },
    { q: 'And with division?', a: 'Then no. 6 / 2 is odd and 4 / 2 is even, though all numbers in them are even. What a quotient leaves by 2 depends on more than the last digit.' },
  ],
  related: ['remainder-of-sums-and-products', 'last-digit-of-a-power'],
}
