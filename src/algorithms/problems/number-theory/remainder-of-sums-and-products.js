const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const SIGN = { '+': '+', '-': '-', '*': '·' }
const restOf = (n, m) => ((n % m) + m) % m
const inBrackets = (n) => (n < 0 ? `(${n})` : `${n}`)
// The calculation as a row: the first number, then sign and number of each step
const strip = ({ start, signs, numbers }, tone = {}) => ({ cells: [start, ...numbers.map((x, i) => `${SIGN[signs[i]]} ${x}`)], tone })
// All rests there are, with one of them marked
const rests = (m, rest, look = 'now') => ({ cells: range(0, m), tone: rest === null ? {} : { [look]: [rest] } })

export default {
  rank: 394,
  title: 'Remainder of a long calculation',
  known: ['modular arithmetic', 'casting out nines'],
  also: ['remainder of sums and products', 'large number modulo m', 'mod of an expression'],
  level: 'easy',
  sections: ['numbers'],
  tags: ['remainders', 'maths', 'simulation'],
  topics: [],
  about: 'A long row of additions, subtractions and multiplications: find the remainder of its huge result by m.',

  task: [
    'A clerk works through a long calculation from left to right, as on a pocket calculator. It begins with the number `start`. Each step has a sign in `signs` and a number at the same place in `numbers`: `+` adds it, `-` takes it away, and `*` multiplies everything that was there before.',
    'The result can have thousands of digits. To check it, only the rest is wanted that it leaves when it is divided by `m`. Return this rest, a number from 0 to `m - 1`. It is never below 0: when -5 is divided by 7 the rest is 2, because -5 is 2 more than -7.',
  ],
  call: {
    name: 'restOfCalculation',
    takes: {
      start: { type: 'int', label: 'First number', min: 0, max: 1000000000, most: 99 },
      signs: { type: 'string', label: 'Signs of the steps', letters: '+*-', lettersSay: 'only the signs +, - and *', least: 0, upTo: 100000, most: 6 },
      numbers: { type: 'int[]', label: 'Numbers of the steps', min: 0, max: 1000000000, least: 0, upTo: 100000, most: 6 },
      m: { type: 'int', label: 'Divide by m', min: 1, max: 90000000, most: 10 },
    },
    gives: 'int',
    valid: ({ signs, numbers }) => (signs.length !== numbers.length ? `There are ${signs.length} signs and ${numbers.length} numbers. Each step needs one of both.` : undefined),
  },
  examples: [
    { in: { start: 4, signs: '-*+*', numbers: [6, 3, 2, 9], m: 7 }, out: 6, why: '4 - 6 is -2, times 3 is -6, plus 2 is -4, times 9 is -36. From -42, a multiple of 7, it is 6 up to -36.' },
    { in: { start: 2, signs: '+*', numbers: [5, 4], m: 9 }, out: 1, why: '2 + 5 is 7, and all of it is multiplied by 4. 28 is three times 9 and 1 more.' },
    { in: { start: 12, signs: '****', numbers: [9999, 9999, 9999, 9999], m: 10 }, out: 2, why: 'The result has 18 digits. The rest after dividing by 10 is its last digit, a 2.' },
    { in: { start: 8, signs: '', numbers: [], m: 5 }, out: 3, why: 'Without any step the result is 8 itself.' },
  ],
  limits: [
    { is: '0 to 100,000 steps', so: 'If every step multiplies, the result has up to 900,000 digits. Every further step would have to go through all of them.' },
    { is: 'm from 1 to 90,000,000', so: 'The product of two rests has up to 16 digits. That is too much for an `int`, and just within what JavaScript can do exactly.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'Take the rest of a number before you multiply by it. Otherwise the product gets too large for an exact number in JavaScript.' },
  ],
  hints: [
    'Say you know that a number leaves the rest 6 when divided by 7, but not the number itself. Can you tell the rest after adding 5? And after multiplying by 3?',
    'If two numbers differ by a multiple of `m`, what is the difference after both have been multiplied by the same number?',
    'What does your language give for `-5 % 7`? How do you get from there to a rest between 0 and 6?',
  ],
  asks: {
    views: { strip: { type: 'row', label: 'the calculation', index: false }, rests: { type: 'row', label: 'possible rests when dividing by 7', index: false } },
    *steps(input) {
      yield { say: 'Begin with 4, take away 6, times 3, plus 2, times 9. Which rest does the result leave when it is divided by 7?', vars: { m: 7 }, strip: strip(input, { now: [0] }), rests: rests(7, null) }
      yield { say: 'Each step works on everything before it. After three of them it is (4 - 6) · 3 + 2 = -4.', vars: { m: 7 }, strip: strip(input, { pair: [0, 1, 2, 3] }) }
      yield { say: 'The last step makes it -36. This number is not asked for, only its rest when it is divided by 7.', vars: { m: 7 }, strip: strip(input, { bad: [0, 1, 2, 3, 4] }) }
      yield { say: 'The next multiple of 7 below -36 is -42. From there it is 6 up to -36, so the answer is 6.', vars: { m: 7 }, strip: strip(input), rests: rests(7, 6, 'good') }
    },
  },
  cases: [
    { name: 'Every rest by 1 is 0', in: { start: 5, signs: '+*', numbers: [3, 7], m: 1 } },
    { name: 'Times 0 in the middle', in: { start: 9, signs: '+*+', numbers: [8, 0, 4], m: 6 } },
    { name: 'Below 0, and exactly a multiple', in: { start: 1, signs: '-', numbers: [13], m: 4 } },
    { name: 'Only taking away', in: { start: 0, signs: '---', numbers: [5, 8, 11], m: 9 } },
    { name: 'Below 0, then multiplied', in: { start: 2, signs: '-*', numbers: [7, 4], m: 6 } },
    { name: 'The largest numbers', in: { start: 1000000000, signs: '**-', numbers: [1000000000, 999999999, 1000000000], m: 90000000 } },
    { name: 'The largest product of two rests', in: { start: 89999999, signs: '*', numbers: [89999998], m: 90000000 } },
    { name: 'Take away a number far above m', in: { start: 3, signs: '-+*', numbers: [1000000000, 17, 999999937], m: 89999999 } },
  ],
  large: [1000, 100000],
  random(r, n) {
    const length = n || r.int(0, 6), numbers = n ? r.ints(length, 1, 1000000000) : r.ints(length, 0, 12)
    return { start: n ? r.int(0, 1000000000) : r.int(0, 20), signs: r.word(length, '+-*'), numbers, m: n ? r.int(80000000, 90000000) : r.int(2, 10) }
  },
  worst: (n) => ({ start: 1000000000, signs: '*-*+'.repeat(Math.ceil(n / 4)).slice(0, n), numbers: range(0, n).map((i) => 999999999 - (i % 1000)), m: 89999999 }),

  approaches: [
    {
      id: 'the-full-number',
      name: 'Work out the full number first',
      time: 'O(n · d)', space: 'O(d)',
      cost: 'd is the number of digits of the full result. It grows by up to 9 with every multiplication, and each step has to go through all digits there are.',
      growth: false,
      idea: [
        'Do every step exactly, with a number type that can have any number of digits. Python has it built in, JavaScript has `BigInt` and Java `BigInteger`. In C++ keep the number as a list of parts with nine digits each, and multiply part by part as on paper.',
        'Divide only once, at the very end. If the rest is below 0, add `m` to it.',
      ],
      right: 'It is the task word for word. No digit is lost on the way, so the result is exact and its rest is too. The only thing to look after is the sign: most languages give a rest below 0 for a number below 0, and one `m` more brings it into the range from 0 to `m - 1`.',
      use: 'For short calculations, or when the full result is needed anyway.',
      views: { table: { type: 'grid', label: 'the full number after each step' } },
      *steps(input) {
        const { start, signs, numbers, m } = input
        let full = BigInt(start)
        const { cells: left } = strip(input), rows = left.map(() => [''])
        const draw = (i, look = 'now') => { rows[i] = [String(full)]; return { vars: { full: String(full) }, table: { rows, left, tone: { [look]: [[i, 0]] } } } }
        yield { at: 'start', say: `Begin with ${start}.`, ...draw(0) }
        for (let i = 0; i < numbers.length; i++) {
          const old = full, x = BigInt(numbers[i]), sign = signs[i]
          full = sign === '+' ? old + x : sign === '-' ? old - x : old * x
          const size = String(full).replace('-', '').length
          yield { at: { '+': 'plus', '-': 'minus', '*': 'times' }[sign], say: `${inBrackets(old)} ${SIGN[sign]} ${x} = ${full}. ${size > 9 ? `That is ${size} digits already, and the next step has to look at all of them.` : full >= 0n ? 'Keep all of its digits.' : sign === '*' ? 'All that was there is multiplied, and the minus sign stays.' : sign === '-' ? 'The number may go below 0, so keep the minus sign.' : 'It is still below 0.'}`, ...draw(i + 1) }
        }
        const rest = Number(((full % BigInt(m)) + BigInt(m)) % BigInt(m))
        yield { at: 'rest', say: `Now divide once. ${full} is ${rest} more than ${full - BigInt(rest)}, a multiple of ${m}. The rest is ${rest}.`, ...draw(numbers.length, 'good') }
        return rest
      },
      code: {
        python: `
def rest_of_calculation(start, signs, numbers, m):
    full = start                       #@ start
    for sign, x in zip(signs, numbers):
        if sign == "+":
            full += x                  #@ plus
        elif sign == "-":
            full -= x                  #@ minus
        else:
            full *= x                  #@ times
    return full % m                    #@ rest
`,
        js: `
function restOfCalculation(start, signs, numbers, m) {
  let full = BigInt(start);            //@ start
  for (let i = 0; i < numbers.length; i++) {
    const x = BigInt(numbers[i]);
    if (signs[i] === '+') full += x;   //@ plus
    else if (signs[i] === '-') full -= x;   //@ minus
    else full *= x;                    //@ times
  }
  const rest = Number(full % BigInt(m));   //@ rest
  return rest < 0 ? rest + m : rest;   //@ rest
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static int restOfCalculation(int start, String signs, int[] numbers, int m) {
    BigInteger full = BigInteger.valueOf(start);   //@ start
    for (int i = 0; i < numbers.length; i++) {
      BigInteger x = BigInteger.valueOf(numbers[i]);
      if (signs.charAt(i) == '+') full = full.add(x);   //@ plus
      else if (signs.charAt(i) == '-') full = full.subtract(x);   //@ minus
      else full = full.multiply(x);    //@ times
    }
    return full.mod(BigInteger.valueOf(m)).intValue();   //@ rest
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const long long PART = 1000000000;

void add(vector<long long>& parts, long long x) {
  for (size_t i = 0; x > 0; i++) {
    if (i == parts.size()) parts.push_back(0);
    x += parts[i];
    parts[i] = x % PART;
    x /= PART;
  }
}

void takeAway(vector<long long>& parts, long long x) {
  for (size_t i = 0; x > 0; i++) {
    parts[i] -= x;
    x = parts[i] < 0 ? 1 : 0;
    if (x) parts[i] += PART;
  }
}

int restOfCalculation(int start, const string& signs, const vector<int>& numbers, int m) {
  vector<long long> parts = {0};
  bool below = false;
  add(parts, start);                   //@ start
  for (size_t i = 0; i < numbers.size(); i++) {
    long long x = numbers[i];
    while (parts.size() > 1 && parts.back() == 0) parts.pop_back();
    if (signs[i] == '*') {
      long long carry = 0;
      for (long long& part : parts) {
        carry += part * x;             //@ times
        part = carry % PART;
        carry /= PART;
      }
      if (carry) parts.push_back(carry);
    } else if ((signs[i] == '-') == below) {
      add(parts, x);                   //@ plus minus
    } else if (parts.size() == 1 && parts[0] < x) {
      x -= parts[0];
      parts = {0};
      add(parts, x);                   //@ plus minus
      below = !below;
    } else {
      takeAway(parts, x);              //@ plus minus
    }
  }
  long long rest = 0;
  for (size_t i = parts.size(); i-- > 0;) rest = (rest * PART + parts[i]) % m;   //@ rest
  return below && rest > 0 ? m - rest : rest;   //@ rest
}
`,
      },
    },
    {
      id: 'the-share-of-each-number',
      name: 'Add up the share of each number, from the back',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk from the last step to the first, with one or two small multiplications each.',
      idea: [
        'A number that is added early is still multiplied by everything that comes later. So its share in the result is the number times all later factors. In (4 - 6) · 3 the 6 has the share 6 · 3.',
        'Walk from the back and keep the product of all factors met so far, as a rest by `m`. A `*` changes this product. A `+` or `-` adds or takes away its number times the product. The first number comes last, with all factors.',
      ],
      right: 'Multiplying a sum multiplies each part of it. Done for every `*`, this leaves a plain sum in which each number stands with exactly the factors after it, and that is the same result. Rests may be used all the way, since leaving out a multiple of `m` changes a sum or a product only by a multiple of `m`.',
      use: 'When you want to know how much one single number changes the result, or when the first number changes often: the rest of the work stays the same then.',
      views: { table: { type: 'grid', label: 'from the back: factors after a step, and the sum' } },
      *steps(input) {
        const { start, signs, numbers, m } = input, n = numbers.length
        const rows = [[start, '', ''], ...numbers.map((x, i) => [`${SIGN[signs[i]]} ${x}`, '', ''])], draw = (tone) => ({ table: { rows, top: ['step', 'factor', 'sum'], tone } })
        let factor = 1 % m, sum = 0
        yield { at: 'begin', say: `Each number is multiplied by all factors that come after it. So go from the back and collect them. Behind the last step there is none yet: factor ${factor}, sum 0.`, vars: { factor, sum }, ...draw({}) }
        for (let i = n - 1; i >= 0; i--) {
          const x = numbers[i], sign = signs[i], old = factor, before = sum
          if (sign === '*') factor = old * (x % m) % m
          else sum = restOf(sign === '+' ? before + x % m * old : before - x % m * old, m)
          rows[i + 1][1] = factor
          rows[i + 1][2] = sum
          yield { at: { '+': 'plus', '-': 'minus', '*': 'times' }[sign], say: sign === '*' ? `Times ${x}: everything before it is multiplied by this too. The factor goes from ${old} to ${old} · ${x}, as a rest ${factor}.` : `The ${x} meets the factor ${old} later. So ${sign === '+' ? 'add' : 'take away'} ${x} · ${old}. The sum goes from ${before} to ${sum}, as a rest by ${m}.`, vars: { factor, sum }, ...draw({ now: [[i + 1, 0]], good: [[i + 1, sign === '*' ? 1 : 2]] }) }
        }
        const answer = (sum + start % m * factor) % m
        rows[0] = [start, factor, answer]
        yield { at: 'end', say: `The first number ${start} meets all factors: ${start} · ${factor}. With the sum of ${sum} the rest is ${answer}.`, vars: { factor, sum: answer }, ...draw({ now: [[0, 0]], good: [[0, 2]] }) }
        return answer
      },
      code: {
        python: `
def rest_of_calculation(start, signs, numbers, m):
    factor, total = 1 % m, 0           #@ begin
    for i in range(len(numbers) - 1, -1, -1):
        x = numbers[i]
        if signs[i] == "*":
            factor = factor * x % m    #@ times
        elif signs[i] == "+":
            total = (total + x * factor) % m   #@ plus
        else:
            total = (total - x * factor) % m   #@ minus
    return (total + start * factor) % m   #@ end
`,
        js: `
function restOfCalculation(start, signs, numbers, m) {
  let factor = 1 % m, sum = 0;         //@ begin
  for (let i = numbers.length - 1; i >= 0; i--) {
    const x = numbers[i] % m;
    if (signs[i] === '*') factor = factor * x % m;   //@ times
    else if (signs[i] === '+') sum = (sum + x * factor) % m;   //@ plus
    else sum = (sum - x * factor % m + m) % m;   //@ minus
  }
  return (sum + start % m * factor) % m;   //@ end
}
`,
        java: `
class Solution {
  static int restOfCalculation(int start, String signs, int[] numbers, int m) {
    long factor = 1 % m, sum = 0;      //@ begin
    for (int i = numbers.length - 1; i >= 0; i--) {
      long x = numbers[i] % m;
      if (signs.charAt(i) == '*') factor = factor * x % m;   //@ times
      else if (signs.charAt(i) == '+') sum = (sum + x * factor) % m;   //@ plus
      else sum = (sum - x * factor % m + m) % m;   //@ minus
    }
    return (int) ((sum + start % m * factor) % m);   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int restOfCalculation(int start, const string& signs, const vector<int>& numbers, int m) {
  long long factor = 1 % m, sum = 0;   //@ begin
  for (int i = (int) numbers.size() - 1; i >= 0; i--) {
    long long x = numbers[i] % m;
    if (signs[i] == '*') factor = factor * x % m;   //@ times
    else if (signs[i] == '+') sum = (sum + x * factor) % m;   //@ plus
    else sum = (sum - x * factor % m + m) % m;   //@ minus
  }
  return (sum + start % m * factor) % m;   //@ end
}
`,
      },
    },
    {
      id: 'the-rest-after-each-step',
      name: 'Keep only the rest after each step',
      time: 'O(n)', space: 'O(1)',
      cost: 'A few operations on small numbers for each step, no matter how large the full result would be.',
      idea: [
        'Do not carry the number along, only its rest by `m`. Begin with the rest of `start`. For each step do what the sign says with the rest, and take the rest of that again.',
        'Think of a round board with `m` places. Adding walks forwards, taking away walks backwards, and past the last place it goes on at the first one. When a language gives a rest below 0, one `m` more leads to the same place on the board.',
      ],
      right: 'The full number is some multiple of `m` plus its rest. Add 5, and the multiple is still one. Multiply by 3, and three times a multiple of `m` is a multiple as well. So the part that was thrown away never comes back into the rest. After every step the kept rest is that of the full number, and at the end too.',
      use: 'Always, as soon as only the rest is wanted. Every large count that has to be given “by its remainder” is worked out in this way.',
      views: { strip: { type: 'row', label: 'the calculation', index: false }, rests: { type: 'row', label: 'all possible rests', index: false } },
      *steps(input) {
        const { start, signs, numbers, m } = input
        let rest = start % m
        yield { at: 'start', say: start < m ? `Begin with ${start}. It is smaller than ${m}, so it is its own rest.` : `Begin with ${start}. Divided by ${m} it leaves ${rest}, and only that is kept.`, vars: { m, rest }, strip: strip(input, { now: [0] }), rests: rests(m, rest) }
        for (let i = 0; i < numbers.length; i++) {
          const old = rest, sign = signs[i], x = numbers[i], small = x % m
          const full = sign === '+' ? old + small : sign === '-' ? old - small : old * small
          rest = restOf(full, m)
          yield { at: { '+': 'plus', '-': 'minus', '*': 'times' }[sign], say: `${small === x ? '' : `${x} has the rest ${small}. `}${old} ${SIGN[sign]} ${small} = ${full}. ${full < 0 ? `That is below 0, so add ${m}: the rest is ${rest}.` : full >= m ? `Divided by ${m} it leaves ${rest}.` : 'That is already a rest, keep it.'}`, vars: { m, rest }, strip: strip(input, { gone: range(0, i + 1), now: [i + 1] }), rests: { cells: range(0, m), tone: { pair: [old], now: [rest] } } }
        }
        yield { at: 'end', say: `No step is left. The rest is ${rest}, and the full number was never needed.`, vars: { m, rest }, strip: strip(input, { gone: range(0, numbers.length + 1) }), rests: rests(m, rest, 'good') }
        return rest
      },
      code: {
        python: `
def rest_of_calculation(start, signs, numbers, m):
    rest = start % m                   #@ start
    for sign, x in zip(signs, numbers):
        if sign == "+":
            rest = (rest + x) % m      #@ plus
        elif sign == "-":
            rest = (rest - x) % m      #@ minus
        else:
            rest = rest * x % m        #@ times
    return rest                        #@ end
`,
        js: `
function restOfCalculation(start, signs, numbers, m) {
  let rest = start % m;                //@ start
  for (let i = 0; i < numbers.length; i++) {
    const x = numbers[i] % m;
    if (signs[i] === '+') rest = (rest + x) % m;   //@ plus
    else if (signs[i] === '-') rest = (rest - x + m) % m;   //@ minus
    else rest = rest * x % m;          //@ times
  }
  return rest;                         //@ end
}
`,
        java: `
class Solution {
  static int restOfCalculation(int start, String signs, int[] numbers, int m) {
    long rest = start % m;             //@ start
    for (int i = 0; i < numbers.length; i++) {
      long x = numbers[i] % m;
      if (signs.charAt(i) == '+') rest = (rest + x) % m;   //@ plus
      else if (signs.charAt(i) == '-') rest = (rest - x + m) % m;   //@ minus
      else rest = rest * x % m;        //@ times
    }
    return (int) rest;                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int restOfCalculation(int start, const string& signs, const vector<int>& numbers, int m) {
  long long rest = start % m;          //@ start
  for (size_t i = 0; i < numbers.size(); i++) {
    long long x = numbers[i] % m;
    if (signs[i] == '+') rest = (rest + x) % m;   //@ plus
    else if (signs[i] == '-') rest = (rest - x + m) % m;   //@ minus
    else rest = rest * x % m;          //@ times
  }
  return rest;                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns a rest below 0',
      js: `
function restOfCalculation(start, signs, numbers, m) {
  let rest = start % m;
  numbers.forEach((n, i) => {
    const x = n % m;
    rest = (signs[i] === '+' ? rest + x : signs[i] === '-' ? rest - x : rest * x) % m;
  });
  return rest || 0;
}
`,
    },
    {
      name: 'Works out the full number with ordinary numbers',
      js: `
function restOfCalculation(start, signs, numbers, m) {
  let full = start;
  numbers.forEach((x, i) => { full = signs[i] === '+' ? full + x : signs[i] === '-' ? full - x : full * x; });
  return ((full % m) + m) % m;
}
`,
    },
    {
      name: 'Multiplies before it adds, as learned at school',
      js: `
function restOfCalculation(start, signs, numbers, m) {
  let sum = 0, part = start % m, sign = 1;
  numbers.forEach((x, i) => {
    if (signs[i] === '*') { part = part * (x % m) % m; return; }
    sum += sign * part;
    sign = signs[i] === '+' ? 1 : -1;
    part = x % m;
  });
  return (((sum + sign * part) % m) + m) % m;
}
`,
    },
    {
      name: 'Only strikes out the minus sign of a rest below 0',
      js: `
function restOfCalculation(start, signs, numbers, m) {
  let rest = start % m;
  numbers.forEach((n, i) => {
    const x = n % m;
    rest = Math.abs((signs[i] === '+' ? rest + x : signs[i] === '-' ? rest - x : rest * x) % m);
  });
  return rest;
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving a rest below 0', text: 'In JavaScript, Java and C++ `-5 % 7` is -5. As a rest from 0 to 6 it has to be 2. Add `m` before the last `%`, or once whenever the rest is below 0. Python gives 2 by itself.', wrong: 'Returns a rest below 0', shows: { start: 1, signs: '-', numbers: [3], m: 5 } },
    { title: 'Taking the rest only at the end', text: 'An ordinary number in JavaScript is exact for about 16 digits, a 64-bit one in Java and C++ for 18. The product of five numbers with four digits can already go beyond both. The rest of a rounded number is worth nothing.', wrong: 'Works out the full number with ordinary numbers', shows: { start: 7, signs: '*****', numbers: [9973, 9973, 9973, 9973, 9973], m: 10 } },
    { title: 'Following the school rule', text: 'At school a product comes before a sum. Here the calculation is a row of steps, and `*` works on everything before it: 2 + 5, then times 4 is 28 and not 22.', wrong: 'Multiplies before it adds, as learned at school', shows: { start: 2, signs: '+*', numbers: [5, 4], m: 9 } },
    { title: 'Striking out the minus sign', text: '-5 and 5 are different places on the board. When divided by 7 one has the rest 2, the other the rest 5. Walk on by `m`, do not mirror the number.', wrong: 'Only strikes out the minus sign of a rest below 0', shows: { start: 1, signs: '-', numbers: [6], m: 7 } },
    { title: 'Multiplying in 32 bits', text: 'Two rests below 90 million multiply to 16 digits. An `int` in Java and C++ is full after ten. Keep the rest in a 64-bit number, then the product is one too.' },
  ],
  questions: [
    { q: 'May I divide in between as well?', a: 'Not like this. 12 / 4 is 3, but the rests by 8 are 4 and 4, and their quotient is 1. Dividing needs another number, the inverse, and it exists only when the divisor shares no factor with `m`.' },
    { q: 'What if there is a power in the calculation?', a: 'The base may be replaced by its rest, the exponent may not. 2 to the power of 5 is 32 and leaves 2 when divided by 3. With the exponent 5 - 3 = 2 it would be 4, and that leaves 1.' },
    { q: 'How did people use this before there were computers?', a: 'They checked long multiplications by the rest after dividing by 9, which is quickly found by adding the digits. If the rests do not fit together, there is a mistake. If they do, it is right in most cases, but not for sure.' },
    { q: 'What if m is about a billion?', a: 'Two rests then multiply to about 19 digits. That fits into 64 bits in Java and C++, and Python does not mind. In JavaScript use `BigInt` for the product, or split one factor into its last five digits and those in front: multiply by the front part, take the rest, times 100,000, add the product with the last five, and take the rest.' },
    { q: 'Is it slow to divide after every step?', a: 'A division takes a little longer than an addition, but 100,000 of them are done in about a millisecond. If both numbers of an addition are rests, you can compare instead: if their sum has reached `m`, take away `m` once.' },
  ],
  related: ['power-by-halving', 'greatest-common-divisor'],
}
