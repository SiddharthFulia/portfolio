const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const zerosOf = (digits) => digits.length - digits.replace(/0+$/, '').length
const SHOWN = 9
const factorial = (n) => range(1, n + 1).reduce((a, k) => a * BigInt(k), 1n)
// The last digits of a long number, with dots in front when there are more
const tail = (digits) => (digits.length > SHOWN ? ['…', ...digits.slice(-SHOWN)] : [...digits])
const lastPlaces = (cells, n) => range(cells.length - n, cells.length)
const fivesIn = (k) => { let f = 0; while (k % 5 === 0) { k /= 5; f++ } return f }

export default {
  rank: 385,
  title: 'Zeros at the end of a factorial',
  known: ["Legendre's formula"],
  also: ['factorial trailing zeroes', 'trailing zeros of a factorial', 'how many zeros does 100 factorial end with'],
  level: 'easy',
  sections: ['number-theory'],
  tags: ['maths', 'counting', 'primes'],
  topics: ['sieve'],
  about: 'With how many zeros does the product 1 · 2 · 3 · … · n end? For large n without ever working it out.',

  task: [
    'A choir with `n` singers can line up in 1 · 2 · 3 · … · n different orders. This product is called the factorial of `n` and is written with an exclamation mark behind the number. It grows fast: for 10 singers it is 3,628,800.',
    'You get `n`. Return how many zeros stand at the very end of this product. For 10 these are two. Zeros in the middle do not count. For `n` = 0 the product is 1, which ends with no zero.',
  ],
  call: {
    name: 'zerosAtEnd',
    takes: { n: { type: 'int', label: 'Last factor n', min: 0, max: 1000000000, most: 60 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 27 }, out: 6, why: 'The factors 5, 10, 15 and 20 bring one zero each, and 25 = 5 · 5 brings two.' },
    { in: { n: 10 }, out: 2, why: '3,628,800 ends with two zeros. One comes from 2 · 5 and one from the 10.' },
    { in: { n: 7 }, out: 1, why: 'The product is 5,040. The zero in the middle does not count, only the one at the end.' },
    { in: { n: 4 }, out: 0, why: '1 · 2 · 3 · 4 is 24. There is no zero yet.' },
  ],
  limits: [
    { is: 'n from 0 to 1,000,000,000', so: 'The product itself would have more than 8 billion digits. It must not be worked out at all.' },
  ],
  hints: [
    'What do you have to multiply by to get one more zero at the end? And out of which primes is this number made?',
    'Twos are there in plenty, every other factor brings one. So which prime decides how many zeros there are?',
    'How many of the factors from 1 to n are multiples of 5? And which of them bring more than one five?',
  ],
  asks: {
    views: { product: { type: 'row', label: 'the product of 1 to n', index: false } },
    *steps() {
      const draw = (say, n, tone) => ({ say, vars: { n }, product: { cells: tail(String(factorial(n))), tone } })
      yield draw('Multiply 1 · 2 · 3 · 4 · 5 · 6 · 7. That is 5040.', 7, { now: range(0, 4) })
      yield draw('Only zeros at the very end count. The one between the 5 and the 4 does not.', 7, { good: [3], bad: [1] })
      yield draw('With all factors up to 10 it is 3628800, and that makes two zeros.', 10, { good: [5, 6] })
      yield draw('Up to 27 the product has 29 digits. These are the last nine of them, with 6 zeros at the end.', 27, { good: lastPlaces(tail(String(factorial(27))), 6) })
      yield draw('Asked for is only their number. For n = 27 return 6.', 27, { good: lastPlaces(tail(String(factorial(27))), 6) })
    },
  },
  cases: [
    { name: 'No factor at all', in: { n: 0 } },
    { name: 'The first zero', in: { n: 5 } },
    { name: 'Just before two fives at once', in: { n: 24 } },
    { name: 'Two fives at once', in: { n: 25 } },
    { name: 'Two fives a second time', in: { n: 50 } },
    { name: 'Three fives at once', in: { n: 125 } },
    { name: 'Just before four fives', in: { n: 624 } },
    { name: 'A round number', in: { n: 1000 } },
  ],
  large: [3000, 10000000, 1000000000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(0, 60) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'multiply-it-out',
      name: 'Multiply it out and look at the end',
      time: 'O(n² log n)', space: 'O(n log n)',
      cost: 'The product has about n log n digits at the end, and each of the n multiplications goes through all digits there are. For 3,000 that is 13 million steps, for 30,000 already over a billion.',
      idea: [
        'Work out the product and count the zeros at its end. From 21 on it does not fit into 64 bits any more, so keep its digits in a list, the last one first, and multiply as you do on paper: digit by digit, and what is above 9 is carried on.',
        'Python does this by itself with its long numbers.',
      ],
      right: 'It is the task word for word. The digits stay exact, because every step works with small numbers only. In the list the last digit comes first, so the zeros at the end are the ones at the beginning of the list.',
      use: 'For small `n`, and to check whether an idea is right. It also shows when a zero comes in.',
      views: { product: { type: 'row', label: 'the last digits of the product', index: false } },
      *steps({ n }) {
        let product = 1n
        const draw = (at, say, k, tone) => { const digits = String(product), cells = tail(digits), z = Math.min(zerosOf(digits), SHOWN); return { at, say, vars: { ...(k && { k }), digits: digits.length, zeros: zerosOf(digits) }, product: { cells, tone: { [tone]: lastPlaces(cells, z) } } } }
        yield draw('begin', 'Without any factor the product is 1.', 0, 'kept')
        for (let k = 1; k <= n; k++) {
          const before = zerosOf(String(product)), some = [k]
          product *= BigInt(k)
          // Factors that bring no zero are told together
          while (k % 5 && k < n && (k + 1) % 5) { some.push(++k); product *= BigInt(k) }
          const now = zerosOf(String(product)), more = now - before
          yield draw('times', `Multiply by ${some.length > 2 ? `${some[0]} to ${some.at(-1)}, one after the other` : listed(some)}. ${more ? `${more === 1 ? 'One zero' : 'Two zeros'} more at the end, because ${k} is ${more === 1 ? 'a multiple of 5' : k === 25 ? '5 · 5' : `5 · 5 · ${k / 25}`}. That makes ${now}.` : `No new zero comes in, ${before ? `there ${before === 1 ? 'is still 1' : `are still ${before}`}` : 'there is none yet'}.`}`, k, more ? 'now' : 'kept')
        }
        const zeros = zerosOf(String(product))
        yield draw('look', `All factors are in. Count the zeros from the end up to the first other digit: ${zeros}.`, 0, 'good')
        return zeros
      },
      code: {
        python: `
def zeros_at_end(n):
    product = 1                              #@ begin
    for k in range(2, n + 1):
        product *= k                         #@ times
    zeros = 0
    while product % 10 == 0:                 #@ look
        product //= 10
        zeros += 1                           #@ look
    return zeros
`,
        js: `
function zerosAtEnd(n) {
  const digits = [1];                        //@ begin
  for (let k = 2; k <= n; k++) {
    let carry = 0;
    for (let i = 0; i < digits.length || carry > 0; i++) {
      const value = (digits[i] ?? 0) * k + carry;   //@ times
      digits[i] = value % 10;                //@ times
      carry = Math.floor(value / 10);
    }
  }
  let zeros = 0;
  while (digits[zeros] === 0) zeros++;       //@ look
  return zeros;
}
`,
        java: `
import java.util.*;

class Solution {
  static int zerosAtEnd(int n) {
    List<Integer> digits = new ArrayList<>(List.of(1));   //@ begin
    for (int k = 2; k <= n; k++) {
      int carry = 0;
      for (int i = 0; i < digits.size() || carry > 0; i++) {
        if (i == digits.size()) digits.add(0);
        int value = digits.get(i) * k + carry;   //@ times
        digits.set(i, value % 10);           //@ times
        carry = value / 10;
      }
    }
    int zeros = 0;
    while (digits.get(zeros) == 0) zeros++;  //@ look
    return zeros;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int zerosAtEnd(int n) {
  vector<int> digits = {1};                  //@ begin
  for (int k = 2; k <= n; k++) {
    int carry = 0;
    for (size_t i = 0; i < digits.size() || carry > 0; i++) {
      if (i == digits.size()) digits.push_back(0);
      int value = digits[i] * k + carry;     //@ times
      digits[i] = value % 10;                //@ times
      carry = value / 10;
    }
  }
  int zeros = 0;
  while (digits[zeros] == 0) zeros++;        //@ look
  return zeros;
}
`,
      },
    },
    {
      id: 'fives-in-every-factor',
      name: 'Count the fives in every factor',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every fifth number up to n is visited, and most of them are divided by 5 only once or twice. For a billion that is 200 million visits.',
      idea: [
        'A zero at the end comes from a factor 10, and 10 is 2 · 5. So take all factors apart into primes and form pairs of a 2 and a 5. There are far more twos than fives, so every five finds a partner.',
        'That means: the number of zeros is the number of fives. Go through the multiples of 5 and count how often each one can be divided by 5. The 15 brings one, the 25 two and the 125 three.',
      ],
      right: 'Every other factor brings a 2, but only every fifth one a 5, and it is the same with the second and third copy: every fourth number against every twenty-fifth. So the fives run out first. Factors that are no multiples of 5 hold no five and can be left out.',
      use: 'When the factors are not all numbers from 1 to `n`, for example only the even ones. Then you count twos and fives and take the smaller number.',
      views: { fives: { type: 'grid', label: 'multiples of 5, and the fives in them' } },
      *steps({ n }) {
        const tens = range(1, Math.floor(n / 5) + 1).map((i) => 5 * i), counts = tens.map(() => '')
        let zeros = 0
        const draw = (at, say, i, tone) => ({ at, say, vars: { ...(i === null ? {} : { five: tens[i] }), zeros }, fives: { rows: tens.length ? [tens, counts] : [['none']], left: tens.length ? ['factor', 'fives'] : undefined, tone } })
        yield draw('begin', tens.length ? `Each zero needs a 2 and a 5. The fives are rare, so count only them. The factors up to ${n} that hold a five are ${tens.length > 1 ? `the multiples of 5 from 5 to ${tens.at(-1)}` : 'only the 5'}.` : `Each zero needs a 2 and a 5. Up to ${n} there is no factor with a five in it.`, null, tens.length ? { now: tens.map((_, i) => [0, i]) } : {})
        for (const [i, k] of tens.entries()) {
          counts[i] = fivesIn(k)
          zeros += counts[i]
          yield draw('divide', `${k} is ${counts[i] > 1 ? `5 · 5${k > 25 ? ` · ${k / 25}` : ''}` : k > 5 ? `5 · ${k / 5}` : 'a five itself'}. ${counts[i] > 1 ? `That is two fives in one factor, so two zeros more: ${zeros}.` : `One five, one zero more: ${zeros}.`}`, i, { kept: range(0, i).map((c) => [1, c]), now: [[0, i], [1, i]] })
        }
        yield draw('end', `All factors with a five are through. The product ends with ${zeros === 1 ? 'one zero' : `${zeros || 'no'} zeros`}.`, null, { good: tens.map((_, i) => [1, i]) })
        return zeros
      },
      code: {
        python: `
def zeros_at_end(n):
    zeros = 0                                #@ begin
    for five in range(5, n + 1, 5):
        rest = five
        while rest % 5 == 0:                 #@ divide
            rest //= 5
            zeros += 1                       #@ divide
    return zeros                             #@ end
`,
        js: `
function zerosAtEnd(n) {
  let zeros = 0;                             //@ begin
  for (let five = 5; five <= n; five += 5) {
    let rest = five;
    while (rest % 5 === 0) {                 //@ divide
      rest /= 5;
      zeros++;                               //@ divide
    }
  }
  return zeros;                              //@ end
}
`,
        java: `
class Solution {
  static int zerosAtEnd(int n) {
    int zeros = 0;                           //@ begin
    for (int five = 5; five <= n; five += 5) {
      int rest = five;
      while (rest % 5 == 0) {                //@ divide
        rest /= 5;
        zeros++;                             //@ divide
      }
    }
    return zeros;                            //@ end
  }
}
`,
        cpp: `
int zerosAtEnd(int n) {
  int zeros = 0;                             //@ begin
  for (int five = 5; five <= n; five += 5) {
    int rest = five;
    while (rest % 5 == 0) {                  //@ divide
      rest /= 5;
      zeros++;                               //@ divide
    }
  }
  return zeros;                              //@ end
}
`,
      },
    },
    {
      id: 'count-by-division',
      name: 'Count the multiples of 5, 25, 125',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One division for each power of 5 up to n. For a billion these are 12.',
      idea: [
        'How many multiples of 5 are there up to 27? No walk is needed, a division tells it: 27 / 5 is 5, with a rest. Each of them brings one five.',
        'The multiples of 25 bring a second one. That is 27 / 25 = 1. Then come the multiples of 125 with a third five, and so on until the power is larger than `n`. In the code `n` itself is divided by 5 again and again, which gives the same numbers.',
      ],
      right: [
        'A factor that holds five as a factor three times is a multiple of 5, of 25 and of 125. So it is counted in three of the divisions, once for each of its fives. Every five in the product is counted exactly once that way.',
        'Dividing `n` by 5, rounding down, and dividing by 5 again gives the same as dividing by 25 at once. Rounding down in between loses nothing, because only full groups of 25 count.',
      ],
      use: 'Always, when the factors are 1 to `n`. With another prime instead of 5 it tells how often that prime is in the product.',
      views: { fives: { type: 'grid', label: 'multiples of 5, of 25 and so on' } },
      *steps({ n }) {
        const tens = range(1, Math.floor(n / 5) + 1).map((i) => 5 * i), powers = []
        for (let q = 5; q <= n; q *= 5) powers.push(q)
        let zeros = 0, left = n
        const draw = (at, say, done, tone, vars = {}) => ({ at, say, vars: { ...vars, n: left, zeros }, fives: { rows: tens.length ? [tens, ...powers.map((q, r) => tens.map((k) => (r < done && k % q === 0 ? 1 : '')))] : [['none']], left: tens.length ? ['factor', ...powers.map((q) => `of ${q}`)] : undefined, tone } })
        yield draw('begin', `Each five among the factors 1 to ${n} makes one zero at the end. So count the fives, and begin with 0.`, 0, {})
        for (const [r, q] of powers.entries()) {
          const before = left
          left = Math.floor(left / 5)
          zeros += left
          yield draw('divide', `${before} / 5 is ${left}${before % 5 ? ' when rounded down' : ''}. ${r ? `So ${left === 1 ? 'one factor is a multiple' : `${left} factors are multiples`} of ${q} and bring${left === 1 ? 's' : ''} ${r === 1 ? 'a second' : 'another'} five.` : `So ${left === 1 ? 'one factor is a multiple' : `${left} factors are multiples`} of 5, each with at least one five.`} That makes ${zeros}.`, r + 1, { now: tens.flatMap((k, c) => (k % q === 0 ? [[r + 1, c]] : [])), kept: range(1, r + 1).flatMap((row) => tens.flatMap((k, c) => (k % powers[row - 1] === 0 ? [[row, c]] : []))) })
        }
        yield draw('end', `${left} is less than 5, so ${powers.length ? `no factor is a multiple of ${5 * powers.at(-1)}` : 'no factor holds a five'}. The product ends with ${zeros === 1 ? 'one zero' : `${zeros || 'no'} zeros`}.`, powers.length, { good: powers.flatMap((q, r) => tens.flatMap((k, c) => (k % q === 0 ? [[r + 1, c]] : []))) })
        return zeros
      },
      code: {
        python: `
def zeros_at_end(n):
    zeros = 0                                #@ begin
    while n >= 5:
        n //= 5                              #@ divide
        zeros += n                           #@ divide
    return zeros                             #@ end
`,
        js: `
function zerosAtEnd(n) {
  let zeros = 0;                             //@ begin
  while (n >= 5) {
    n = Math.floor(n / 5);                   //@ divide
    zeros += n;                              //@ divide
  }
  return zeros;                              //@ end
}
`,
        java: `
class Solution {
  static int zerosAtEnd(int n) {
    int zeros = 0;                           //@ begin
    while (n >= 5) {
      n /= 5;                                //@ divide
      zeros += n;                            //@ divide
    }
    return zeros;                            //@ end
  }
}
`,
        cpp: `
int zerosAtEnd(int n) {
  int zeros = 0;                             //@ begin
  while (n >= 5) {
    n /= 5;                                  //@ divide
    zeros += n;                              //@ divide
  }
  return zeros;                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts each multiple of 5 only once',
      js: `
function zerosAtEnd(n) {
  return Math.floor(n / 5);
}
`,
    },
    {
      name: 'Counts one zero for every ten factors',
      js: `
function zerosAtEnd(n) {
  let zeros = 0;
  while (n > 0) { n = Math.floor(n / 10); zeros += n; }
  return zeros;
}
`,
    },
    {
      name: 'Multiplies with ordinary numbers',
      js: `
function zerosAtEnd(n) {
  let product = 1;
  for (let k = 2; k <= Math.min(n, 170); k++) product *= k;
  let zeros = 0;
  while (product % 10 === 0) { product /= 10; zeros++; }
  return zeros;
}
`,
    },
    {
      name: 'Counts all zeros, also those in the middle',
      js: `
function zerosAtEnd(n) {
  let product = 1n;
  for (let k = 2; k <= Math.min(n, 1500); k++) product *= BigInt(k);
  return String(product).split('0').length - 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping after the multiples of 5', text: '`n / 5` alone is right up to 24. From 25 on some factors hold two fives, from 125 on some hold three, and each one of them makes a zero.', wrong: 'Counts each multiple of 5 only once', shows: { n: 27 } },
    { title: 'Counting only the tens', text: 'A zero does not need a 10 among the factors. 2 · 5 makes one, so does 4 · 15, and 8 · 25 even makes two. Up to 7 there is no 10, but the product 5,040 ends with a zero.', wrong: 'Counts one zero for every ten factors', shows: { n: 7 } },
    { title: 'Trusting the product of a double', text: 'JavaScript keeps about 16 digits of a number. From 23 on the product is only nearly right, and its last digits are rounded. In Java and C++ 64 bits run over from 21 on.', wrong: 'Multiplies with ordinary numbers', shows: { n: 27 } },
    { title: 'Counting zeros in the middle', text: 'Asked for are only the zeros after the last other digit. A count over all digits also finds the 0 in 5,040.', wrong: 'Counts all zeros, also those in the middle', shows: { n: 7 } },
    { title: 'Multiplying the power until it runs over', text: 'With `power *= 5` as a 32-bit number the step after 1,220,703,125 does not fit any more. Dividing `n` instead keeps all numbers small.' },
  ],
  questions: [
    { q: 'How many zeros has the factorial of 100?', a: '24. There are 20 multiples of 5 up to 100, and 4 of them, 25, 50, 75 and 100, bring a second five.' },
    { q: 'Why are there always enough twos?', a: 'Up to 27 there are 13 multiples of 2, 6 of 4, 3 of 8 and one of 16. That is 23 twos for 6 fives. For larger `n` it is about four twos to each five.' },
    { q: 'Can the number of zeros be anything?', a: 'No. It stays the same for five values of `n` and then grows, sometimes by more than one. From 24 to 25 it jumps from 4 to 6, so no factorial ends with exactly 5 zeros.' },
    { q: 'What about the zeros in base two?', a: 'Then a zero at the end stands for a factor 2, and you count the twos: `n / 2 + n / 4 + n / 8` and so on. For 10 that is 5 + 2 + 1 = 8.' },
  ],
  related: ['split-a-number-into-primes', 'power-by-halving'],
}
