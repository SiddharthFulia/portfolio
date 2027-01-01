const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 92,
  title: 'A large power as a remainder',
  known: ['fast exponentiation', 'square and multiply'],
  also: ['modular exponentiation', 'modpow', 'binary exponentiation', 'power by halving', 'last digits of a power'],
  level: 'medium',
  sections: ['number-theory'],
  tags: ['divide and conquer', 'remainders', 'recursion', 'bit tricks', 'maths'],
  topics: ['divide-conquer'],
  about: 'Find the remainder of a power whose exponent has up to 16 digits, by squaring instead of multiplying.',

  task: [
    'Write down the number `a` as a factor `n` times and multiply: that is `a` to the power of `n`. For a large `n` the result has far more digits than any computer can store. But only the rest is wanted that it leaves when it is divided by `m`.',
    'Return this rest, a number from 0 to `m - 1`. With `m` = 100, for example, it is made of the last two digits. Any number to the power of 0 is 1, and that goes for 0 too.',
  ],
  call: {
    name: 'restOfPower',
    takes: {
      a: { type: 'int', label: 'Factor a', min: 0, max: 1000000000, most: 99 },
      n: { type: 'long', label: 'How many times, n', min: 0, max: 1000000000000000, most: 80 },
      m: { type: 'int', label: 'Divide by m', min: 1, max: 90000000, most: 999 },
    },
    gives: 'int',
  },
  examples: [
    { in: { a: 3, n: 13, m: 100 }, out: 23, why: '3 to the power of 13 is 1,594,323. Divided by 100 it leaves 23.' },
    { in: { a: 7, n: 25, m: 10 }, out: 7, why: 'The last digit goes round: 7, 9, 3, 1, and again from the start. After 24 factors it is 1, after 25 it is 7.' },
    { in: { a: 12, n: 4, m: 5 }, out: 1, why: '12 to the power of 4 is 20,736. The rest after dividing by 5 is 1.' },
    { in: { a: 5, n: 0, m: 1 }, out: 0, why: '5 to the power of 0 is 1, but every number divided by 1 leaves the rest 0.' },
  ],
  limits: [
    { is: 'n from 0 to 1,000,000,000,000,000', so: 'Multiplying n times would take weeks. When n is halved each time, it is 0 after 50 rounds.' },
    { is: 'm from 1 to 90,000,000', so: 'Two rests then multiply to at most 8.1 quadrillion. JavaScript is still exact there, Java and C++ need 64 bits for it.' },
    { is: 'a from 0 to 1,000,000,000', so: 'Take the rest of a before anything else. Two factors of a billion are too much for an exact number in JavaScript.' },
  ],
  hints: [
    'Only the rest counts. What happens to the rest of a product when each factor is replaced by its own rest?',
    'Say you know the rest for 6 factors. How do you get the one for 12 with a single multiplication, and the one for 13?',
    'Halve n again and again and note whether it was odd. How often does that work until 0 is reached?',
  ],
  asks: {
    views: { power: { type: 'grid', label: '3 to the power of n, and its rest' } },
    *steps() {
      const draw = (some, tone = {}) => ({ rows: some.map((n) => [n, 3 ** n, 3 ** n % 100]), top: ['n', 'power', 'rest'], tone })
      yield { say: '3 as a factor 4 times is 81. Divided by 100 the rest is 81 itself.', vars: { a: 3, m: 100 }, power: draw([4], { now: [[0, 2]] }) }
      yield { say: 'One factor more gives 243. 100 fits in twice, and the rest is 43.', vars: { a: 3, m: 100 }, power: draw([4, 5], { now: [[1, 2]] }) }
      yield { say: 'Wanted is the rest for 13 factors. The power itself, 1594323, does not count as an answer.', vars: { a: 3, m: 100 }, power: draw([4, 5, 13], { bad: [[2, 1]] }) }
      yield { say: 'Asked for is only what is left after dividing it by 100: 23.', vars: { a: 3, m: 100 }, power: draw([4, 5, 13], { good: [[2, 2]] }) }
    },
  },
  cases: [
    { name: 'No factor at all', in: { a: 8, n: 0, m: 7 } },
    { name: 'One factor, the largest', in: { a: 1000000000, n: 1, m: 9 } },
    { name: 'Zero to the power of zero', in: { a: 0, n: 0, m: 5 } },
    { name: 'Zero as a factor', in: { a: 0, n: 6, m: 5 } },
    { name: 'Every rest is 0', in: { a: 9, n: 20, m: 1 } },
    { name: 'm divides a', in: { a: 42, n: 3, m: 14 } },
    { name: 'Exponent 64, only one bit set', in: { a: 3, n: 64, m: 1000 } },
    { name: 'Exponent 63, all bits set', in: { a: 3, n: 63, m: 1000 } },
    { name: 'A square of 18 digits', in: { a: 999999999, n: 3, m: 90000000 } },
    { name: 'The largest product of two rests', in: { a: 89999999, n: 2, m: 90000000 } },
    { name: 'Nothing to multiply and m is 1', in: { a: 1000000000, n: 0, m: 1 } },
  ],
  large: [1000, 1000000000000, 1000000000000000],
  random: (r, n) => (n ? { a: r.int(1, 1000000000), n: r.int(Math.floor(n / 2), n), m: r.int(80000000, 90000000) } : { a: r.int(0, 20), n: r.int(0, 20), m: r.int(1, 40) }),
  worst: (n) => ({ a: 987654321, n, m: 89999999 }),

  approaches: [
    {
      id: 'multiply-n-times',
      name: 'Multiply n times',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication and one division for each of the n factors. For the largest n that would be a quadrillion rounds.',
      idea: ['Begin with 1 and multiply by `a`, `n` times. After each multiplication keep only the rest of the division by `m`. So the number never gets longer than `m`, however large the true power is. `a` itself is replaced by its rest before the first round.'],
      right: 'Write a product as a multiple of `m` plus its rest. The multiple of `m` stays one when it is multiplied further, and it leaves nothing when divided by `m`. Only the rest has an influence on what comes later, so throwing the multiple away changes nothing.',
      use: 'For exponents up to some millions, or when the rests of all smaller powers are needed too.',
      views: { rests: { type: 'grid', label: 'factors so far, and the rest' } },
      *steps({ a, n, m }) {
        const factor = a % m, list = [1 % m], draw = (tone) => { const some = range(Math.max(0, list.length - 6), list.length); return { rows: [some, some.map((i) => list[i])], left: ['factors', 'rest'], tone: { [tone]: [[1, some.length - 1]] } } }
        yield { at: 'begin', say: m === 1 ? 'Every number is divisible by 1. So the rest is 0 from the beginning.' : 'Without any factor the product is 1.', vars: { a, n, m }, rests: draw('now') }
        for (let i = 1; i <= n; i++) {
          const old = list.at(-1), product = old * factor
          list.push(product % m)
          yield { at: 'times', say: `${old} · ${factor} is ${product}. ${product < m ? `That is smaller than ${m}, so it is its own rest.` : `Without the full ${m}s ${product % m} is left.`}`, vars: { a, n, m, i }, rests: draw('now') }
        }
        yield { at: 'end', say: `All ${n} factors are in. The rest is ${list.at(-1)}.`, vars: { a, n, m }, rests: draw('good') }
        return list.at(-1)
      },
      code: {
        python: `
def rest_of_power(a, n, m):
    factor = a % m
    rest = 1 % m                  #@ begin
    for _ in range(n):            #@ times
        rest = rest * factor % m  #@ times
    return rest                   #@ end
`,
        js: `
function restOfPower(a, n, m) {
  const factor = a % m;
  let rest = 1 % m;               //@ begin
  for (let i = 0; i < n; i++) {   //@ times
    rest = rest * factor % m;     //@ times
  }
  return rest;                    //@ end
}
`,
        java: `
class Solution {
  static int restOfPower(int a, long n, int m) {
    long factor = a % m;
    long rest = 1 % m;            //@ begin
    for (long i = 0; i < n; i++) {   //@ times
      rest = rest * factor % m;   //@ times
    }
    return (int) rest;            //@ end
  }
}
`,
        cpp: `
int restOfPower(int a, long long n, int m) {
  long long factor = a % m;
  long long rest = 1 % m;         //@ begin
  for (long long i = 0; i < n; i++) {   //@ times
    rest = rest * factor % m;     //@ times
  }
  return (int)rest;               //@ end
}
`,
      },
    },
    {
      id: 'ask-for-the-half',
      name: 'Ask for half the exponent and square',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'Each call halves n and multiplies twice at most. For a quadrillion that is 50 calls, and all of them are open at the same time.',
      idea: [
        '12 factors are two groups of 6. Once the rest for 6 factors is known, a single multiplication with itself gives the one for 12. So half of the work never has to be done.',
        'With 13 factors there are two groups of 6 and one factor over, which is multiplied at the end. The rest for 6 is found in the same way from the one for 3, and so on down to 0 factors.',
      ],
      right: 'An even `n` splits into two equal halves, an odd one into two equal halves and one more factor. Both halves are the same product, so working it out once is enough. The exponent gets smaller with each call, and for 0 the answer is known without any work.',
      use: 'When you want to see at a glance why it is right. The same plan works for matrices and everything else that can be multiplied.',
      views: { calls: { type: 'grid', label: 'one column for each call' } },
      *steps({ a, n, m }) {
        const asked = [], rests = {}
        const draw = (tone = {}) => ({ rows: [asked, asked.map((_, i) => rests[i] ?? '')], left: ['factors', 'rest'], tone })
        for (let e = n; e > 0; e = Math.floor(e / 2)) {
          asked.push(e)
          const half = Math.floor(e / 2)
          yield { at: 'half', say: e === 1 ? '1 factor is two groups of 0 and one factor over. So ask for 0 factors.' : `${e} factors are two groups of ${half}${e % 2 ? ' and one factor over' : ''}. So first ask for the rest with ${half}.`, vars: { a, m, n: e }, calls: draw({ now: [[0, asked.length - 1]] }) }
        }
        asked.push(0)
        rests[asked.length - 1] = 1 % m
        yield { at: 'zero', say: m === 1 ? 'Without a factor the product is 1. Divided by 1 it leaves 0.' : 'Without any factor the product is 1. This is known, so from here on the answers come back.', vars: { a, m, n: 0 }, calls: draw({ good: [[1, asked.length - 1]] }) }
        for (let i = asked.length - 2; i >= 0; i--) {
          const e = asked[i], half = rests[i + 1], square = half * half % m, odd = e % 2 === 1
          rests[i] = odd ? square * (a % m) % m : square
          const squared = `${half} · ${half} is ${half * half}${half * half < m ? '' : `, rest ${square}`}`
          yield { at: odd ? 'odd' : 'square', say: `${squared}. ${odd ? `One factor is over: ${square} · ${a % m} is ${square * (a % m)}, so the rest for ${e} is ${rests[i]}.` : `That is the rest for ${e} factors.`}`, vars: { a, m, n: e, half }, calls: draw({ pair: [[1, i + 1]], [i ? 'now' : 'good']: [[1, i]] }) }
        }
        return rests[0]
      },
      code: {
        python: `
def rest_of_power(a, n, m):
    if n == 0:
        return 1 % m                        #@ zero
    half = rest_of_power(a, n // 2, m)      #@ half
    square = half * half % m                #@ square odd
    return square * (a % m) % m if n % 2 else square   #@ odd
`,
        js: `
function restOfPower(a, n, m) {
  if (n === 0) return 1 % m;                //@ zero
  const half = restOfPower(a, Math.floor(n / 2), m);   //@ half
  const square = half * half % m;           //@ square odd
  return n % 2 ? square * (a % m) % m : square;   //@ odd
}
`,
        java: `
class Solution {
  static int restOfPower(int a, long n, int m) {
    if (n == 0) return 1 % m;               //@ zero
    long half = restOfPower(a, n / 2, m);   //@ half
    long square = half * half % m;          //@ square odd
    return (int) (n % 2 == 1 ? square * (a % m) % m : square);   //@ odd
  }
}
`,
        cpp: `
int restOfPower(int a, long long n, int m) {
  if (n == 0) return 1 % m;                 //@ zero
  long long half = restOfPower(a, n / 2, m);   //@ half
  long long square = half * half % m;       //@ square odd
  return (int)(n % 2 ? square * (a % m) % m : square);   //@ odd
}
`,
      },
    },
    {
      id: 'bit-by-bit',
      name: 'Square on, and take the powers that are needed',
      time: 'O(log n)', space: 'O(1)',
      cost: 'One round for each binary digit of n, 50 for the largest. Nothing has to be stored, there are no open calls.',
      idea: [
        'Every number is a sum of different powers of two: 13 = 8 + 4 + 1. So 13 factors are 8 factors, 4 factors and 1 factor, multiplied together.',
        'The rests for 1, 2, 4, 8 factors come one after the other, each by squaring the last. Walk along this row, and multiply those into the result for which `n` has a 1 in base two. Whether `n` is odd tells the current digit, and halving `n` brings the next one.',
      ],
      right: 'After each round `result` holds all factors for the binary digits that were read, and `base` stands for as many factors as the next digit is worth. Together with what is left of `n` they always describe the full power. When `n` is 0, everything is in `result`.',
      use: 'The version to use. It is what the ready-made functions do, and it works the same way for matrices.',
      views: { bits: { type: 'grid', label: 'groups of 1, 2, 4, 8 … factors and their rests' } },
      *steps({ a, n, m }) {
        let result = 1 % m, base = a % m, left = n
        const all = n.toString(2).length, digits = [...n.toString(2)].reverse(), rests = [base]
        const draw = (tone = {}) => ({ rows: [range(0, all).map((i) => 2 ** i), range(0, all).map((i) => (i < rests.length ? digits[i] : '')), range(0, all).map((i) => rests[i] ?? '')], left: ['factors', 'digit', 'rest'], tone })
        const taken = [], used = () => taken.map((i) => [2, i])
        yield { at: 'begin', say: `${m === 1 ? 'A rest after dividing by 1 is always 0' : 'The result begins with 1'}. One factor alone has the rest ${base}${a === base ? '' : `, because ${a} is larger than ${m}`}.`, vars: { n: left, result }, bits: draw({ now: [[2, 0]] }) }
        for (let i = 0; left > 0; i++) {
          if (left % 2 === 1) {
            const old = result
            result = result * base % m
            taken.push(i)
            yield { at: 'take', say: `${left} is odd, the digit is 1. So ${2 ** i === 1 ? 'one factor is' : `the group of ${2 ** i} is`} needed: ${old} · ${base} is ${old * base}${old * base < m ? '' : `, rest ${result}`}.`, vars: { n: left, result }, bits: draw({ good: used(), now: [[1, i]] }) }
          } else yield { at: 'look', say: `${left} is even, the digit is 0. The group of ${2 ** i} is left out.`, vars: { n: left, result }, bits: draw({ good: used(), gone: [[1, i], [2, i]] }) }
          const old = base
          base = base * base % m
          left = Math.floor(left / 2)
          if (left) {
            rests.push(base)
            yield { at: 'square', say: `${old} · ${old} is ${old * old}${old * old < m ? '' : `, rest ${base}`}. That stands for ${2 ** (i + 1)} factors. Halve n to ${left}.`, vars: { n: left, result }, bits: draw({ good: used(), now: [[2, i + 1]] }) }
          }
        }
        yield { at: 'end', say: n ? `n is 0 now, all digits are read. The result is ${result}.` : `n is 0, so no factor is needed at all. The result is ${result}.`, vars: { n: left, result }, bits: draw({ good: used() }) }
        return result
      },
      code: {
        python: `
def rest_of_power(a, n, m):
    result, base = 1 % m, a % m       #@ begin
    while n > 0:
        if n % 2 == 1:                #@ take look
            result = result * base % m   #@ take
        base = base * base % m        #@ square
        n //= 2                       #@ square
    return result                     #@ end
`,
        js: `
function restOfPower(a, n, m) {
  let result = 1 % m, base = a % m;   //@ begin
  while (n > 0) {
    if (n % 2 === 1) {                //@ take look
      result = result * base % m;     //@ take
    }
    base = base * base % m;           //@ square
    n = Math.floor(n / 2);            //@ square
  }
  return result;                      //@ end
}
`,
        java: `
class Solution {
  static int restOfPower(int a, long n, int m) {
    long result = 1 % m, base = a % m;   //@ begin
    while (n > 0) {
      if (n % 2 == 1) {               //@ take look
        result = result * base % m;   //@ take
      }
      base = base * base % m;         //@ square
      n /= 2;                         //@ square
    }
    return (int) result;              //@ end
  }
}
`,
        cpp: `
int restOfPower(int a, long long n, int m) {
  long long result = 1 % m, base = a % m;   //@ begin
  while (n > 0) {
    if (n % 2 == 1) {                 //@ take look
      result = result * base % m;     //@ take
    }
    base = base * base % m;           //@ square
    n /= 2;                           //@ square
  }
  return (int)result;                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Works out the whole power first',
      js: `
function restOfPower(a, n, m) {
  return Math.pow(a, n) % m;
}
`,
    },
    {
      name: 'Forgets the single factor when n is odd',
      js: `
function restOfPower(a, n, m) {
  if (n === 0) return 1 % m;
  if (n === 1) return a % m;
  const half = restOfPower(a, Math.floor(n / 2), m);
  return half * half % m;
}
`,
    },
    {
      name: 'Halves n with a shift that keeps only 32 bits',
      js: `
function restOfPower(a, n, m) {
  let result = 1 % m, base = a % m;
  while (n > 0) {
    if (n & 1) result = result * base % m;
    base = base * base % m;
    n >>= 1;
  }
  return result;
}
`,
    },
    {
      name: 'Returns 1 for n = 0 without dividing',
      why: 'Only n = 0 together with m = 1 shows it, since 1 is its own rest for every other m.',
      js: `
function restOfPower(a, n, m) {
  let result = 1, base = a % m;
  while (n > 0) {
    if (n % 2 === 1) result = result * base % m;
    base = base * base % m;
    n = Math.floor(n / 2);
  }
  return result;
}
`,
    },
  ],
  mistakes: [
    { title: 'Working out the power first', text: '7 to the power of 25 has 22 digits. JavaScript and every `double` keep about 16 of them, so the last digit is a guess. Python keeps all digits, but with a large `n` they fill the memory. Take the rest after every multiplication.', wrong: 'Works out the whole power first', shows: { a: 7, n: 25, m: 10 } },
    { title: 'Losing a factor at odd exponents', text: 'Two groups of 6 are only 12 factors. For 13 one more has to be multiplied in, and it is missing at every odd step on the way.', wrong: 'Forgets the single factor when n is odd', shows: { a: 3, n: 13, m: 100 } },
    { title: 'Asking for the half twice', text: 'If the code calls itself twice, once for each half, both calls do the same work again. Then there are as many calls as factors, and nothing is won. Store the half in a variable.' },
    { title: 'Shifting n in JavaScript', text: '`n >> 1` and `n | 0` first cut `n` down to 32 bits. From 2,147,483,648 on the exponent is a different one after that. Divide and round down instead.' },
    { title: 'Products in 32 bits', text: 'In Java and C++ the product of two `int` numbers is an `int` again, even if it is stored in a larger type afterwards. Make one factor a 64-bit number before you multiply.' },
    { title: 'Forgetting that m can be 1', text: 'Dividing by 1 always leaves 0, also when there is no factor at all. Begin with `1 % m` instead of 1.', wrong: 'Returns 1 for n = 0 without dividing', shows: { a: 5, n: 0, m: 1 } },
  ],
  questions: [
    { q: 'Why may the rest be taken in between?', a: 'Because full multiples of `m` never come back into the rest. 43 · 3 and 243 · 3 differ by 200 · 3, which is a multiple of 100. So both end with the same two digits, 29.' },
    { q: 'What if m is larger, such as 1,000,000,007?', a: 'Python just goes on. In Java and C++ the product of two rests stays below 9.2 quintillion as long as `m` is up to about 3 billion, so 64 bits are enough. JavaScript needs `BigInt` as soon as `m` is above 94,906,266.' },
    { q: 'Do the languages have this ready-made?', a: 'Python has `pow(a, n, m)` with a third argument. Java has `modPow` for `BigInteger`. C++ and JavaScript have nothing for it, and there the few lines from above are the usual way.' },
    { q: 'What is it used for?', a: 'For encryption, where numbers with hundreds of digits are raised to such powers. For testing whether a large number is prime. And for dividing by a number when only rests are known.' },
    { q: 'Is halving always the way with the fewest multiplications?', a: 'No, but nearly. For 15 factors it takes 6 multiplications, and 5 are possible by going over 3, 6, 12 and 15. Finding the best way costs more than it saves.' },
  ],
  related: ['greatest-common-divisor'],
}
