const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { while (!isPrime(n)) n--; return n }
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const comma = (x) => String(Math.round(x * 10) / 10)

export default {
  rank: 45,
  title: 'Is it a prime number',
  known: ['trial division', 'primality test'],
  also: ['check whether a number is prime', 'prime or composite'],
  level: 'easy',
  sections: ['number-theory'],
  tags: ['primes', 'remainders', 'maths'],
  topics: ['sieve'],
  about: 'Decide whether a number is prime, and see why trying divisors up to its square root is enough.',

  task: [
    'A marching band has `n` people. They want to line up as a full rectangle, with at least two rows and at least two people in each row. For most sizes that works. The sizes for which it does not are the prime numbers.',
    'Return true if `n` is a prime number, otherwise false. A prime number is larger than 1, and only 1 and the number itself divide it without a rest. So 0 and 1 are not prime.',
  ],
  call: {
    name: 'isPrime',
    takes: { n: { type: 'long', label: 'Number of people', min: 0, max: 1000000000000, most: 150 } },
    gives: 'bool',
  },
  examples: [
    { in: { n: 37 }, out: true, why: 'Whatever length the rows get, somebody is left over. Only one single row of 37 works.' },
    { in: { n: 91 }, out: false, why: '7 rows of 13 are a full rectangle, although neither 2, 3 nor 5 divides 91.' },
    { in: { n: 49 }, out: false, why: '7 rows of 7. It is the only rectangle for 49, and it is a square.' },
    { in: { n: 1 }, out: false, why: 'A prime number has to be larger than 1.' },
  ],
  limits: [
    { is: 'n from 0 to 1,000,000,000,000', so: 'Trying every smaller number could take a trillion steps. Up to the root there are only a million.' },
    { is: 'n does not always fit into 32 bits', so: 'In Java and C++ use a 64-bit type for n and for the divisor. JavaScript counts exactly up to 9 quadrillion.', met: ({ n }) => n > 2147483647 },
  ],
  hints: [
    'When does a full rectangle with rows of d people exist? Which numbers d would you have to try?',
    'If there are 7 rows of 13, there are also 13 rows of 7. Do you have to find both?',
    'In each pair of divisors one is not larger than the other. How large can the smaller one be at most, compared with n?',
  ],
  asks: {
    views: { band: { type: 'grid', look: 'map', label: 'the band, row by row' } },
    *steps({ n }) {
      const rows = (wide) => range(0, Math.ceil(n / wide)).map((r) => range(r * wide, Math.min(n, (r + 1) * wide)).map((i) => i + 1))
      yield { say: 'A band of 37 people wants to line up as a full rectangle.', vars: { n }, band: { rows: rows(8), tone: {} } }
      yield { say: 'Rows of 8 do not work: the last row has only 5 people.', vars: { n }, band: { rows: rows(8), tone: { bad: range(0, 5).map((c) => [4, c]) } } }
      yield { say: 'With rows of 6 there is one person left over. That does not count as a full rectangle either.', vars: { n }, band: { rows: rows(6), tone: { bad: [[6, 0]] } } }
      yield { say: 'With rows of 5 two are left over. One row of 37, or 37 rows of one, always works, so these two do not count.', vars: { n }, band: { rows: rows(5), tone: { bad: [[7, 0], [7, 1]] } } }
      yield { say: 'No other length works for 37 people. So 37 is a prime number, and the answer is true.', vars: { n }, band: { rows: rows(5), tone: { good: rows(5).flatMap((row, r) => row.map((_, c) => [r, c])) } } }
    },
  },
  cases: [
    { name: 'Nobody', in: { n: 0 } },
    { name: 'The smallest prime, the only even one', in: { n: 2 } },
    { name: 'Three', in: { n: 3 } },
    { name: 'The smallest square', in: { n: 4 } },
    { name: 'Nothing but threes', in: { n: 27 } },
    { name: 'Square of 11', in: { n: 121 } },
    { name: 'No divisor below 11', in: { n: 143 } },
    { name: 'The largest prime below a million', in: { n: 999983 } },
    { name: 'Square of a prime, above 32 bits', in: { n: 2148229801 } },
    { name: 'The largest n', in: { n: 1000000000000 } },
  ],
  large: [1000000, 1000000000000],
  random(r, n) {
    if (!n) return { n: r.chance(0.3) ? r.pick([0, 1, 4, 9, 25, 49, 77, 121, 143]) : r.int(0, 99) }
    const root = Math.floor(Math.sqrt(n))
    return { n: primeUpTo(r.int(Math.ceil(root / 2) + 1, root)) * primeUpTo(root) }
  },
  worst: (n) => ({ n: primeUpTo(n) }),

  approaches: [
    {
      id: 'every-smaller-number',
      name: 'Try every smaller number',
      time: 'O(n)', space: 'O(1)',
      cost: 'For a prime all numbers from 2 to n - 1 are tried. For other numbers it ends at the smallest divisor.',
      idea: ['Take the definition at its word. Divide `n` by 2, by 3, by 4 and so on, up to `n - 1`. If a division has no rest, there is a full rectangle and `n` is not prime. If every one of them leaves a rest, it is.'],
      right: 'A divisor other than 1 and `n` lies between 2 and `n - 1`, and each of these numbers is tried. So none can be missed. A yes is given only at the end, when all have failed.',
      use: 'For a few small numbers, and to check the faster ways against.',
      views: { tried: { type: 'grid', label: 'the divisors tried last, and what is left over' } },
      *steps({ n }) {
        const draw = (d, tone) => { const some = range(Math.max(2, d - 7), d + 1); return { rows: [some, some.map((x) => n % x)], left: ['d', 'rest'], tone: { [tone]: [[0, some.length - 1], [1, some.length - 1]] } } }
        if (n < 2) { yield { at: 'small', say: `${n} is smaller than 2, so it is not prime by definition.`, vars: { n }, tried: { rows: [[n]], tone: { bad: [[0, 0]] } } }; return false }
        for (let d = 2; d < n; d++) {
          const rest = n % d, times = Math.floor(n / d)
          if (!rest) { yield { at: 'found', say: `${times} rows of ${d} are exactly ${n}, with nobody left over. So ${n} is not prime.`, vars: { n, d }, tried: draw(d, 'bad') }; return false }
          yield { at: 'look', say: `${times} ${times === 1 ? 'row' : 'rows'} of ${d} ${times === 1 ? 'is' : 'are'} ${times * d} people, ${rest} ${rest === 1 ? 'is' : 'are'} left over. ${d} does not divide ${n}.`, vars: { n, d }, tried: draw(d, 'now') }
        }
        yield { at: 'end', say: n === 2 ? 'Between 1 and 2 there is no number to try. 2 is prime.' : `All numbers from 2 to ${n - 1} leave a rest. ${n} is prime.`, vars: { n }, tried: n === 2 ? { rows: [[2]], tone: { good: [[0, 0]] } } : draw(n - 1, 'good') }
        return true
      },
      code: {
        python: `
def is_prime(n):
    if n < 2:
        return False              #@ small
    for d in range(2, n):         #@ look
        if n % d == 0: #@ look
            return False          #@ found
    return True                   #@ end
`,
        js: `
function isPrime(n) {
  if (n < 2) return false;        //@ small
  for (let d = 2; d < n; d++) {   //@ look
    if (n % d === 0) return false; //@ look found
  }
  return true;                    //@ end
}
`,
        java: `
class Solution {
  static boolean isPrime(long n) {
    if (n < 2) return false;      //@ small
    for (long d = 2; d < n; d++) {   //@ look
      if (n % d == 0) return false; //@ look found
    }
    return true;                  //@ end
  }
}
`,
        cpp: `
bool isPrime(long long n) {
  if (n < 2) return false;        //@ small
  for (long long d = 2; d < n; d++) {   //@ look
    if (n % d == 0) return false; //@ look found
  }
  return true;                    //@ end
}
`,
      },
    },
    {
      id: 'up-to-the-root',
      name: 'Stop at the root',
      time: 'O(√n)', space: 'O(1)',
      cost: 'At most √n divisions. For a number near a trillion that is a million instead of a trillion.',
      idea: [
        'Divisors come in pairs: if 7 divides 91, so does 91 / 7 = 13. Finding one of the two is enough, and the smaller one comes first.',
        'So go on only while `d` can still be the smaller one of a pair, that is while `d * d` is not larger than `n`. After that every pair would have been noticed.',
      ],
      right: 'Say `n` = a · b with a not larger than b. Then a · a is at most a · b, which is `n`, so the loop reaches a. If it ends without finding anything, there is no such pair at all, and `n` is prime. The case a = b shows why `d * d` equal to `n` still has to be tried.',
      use: 'The usual test for one number up to about a trillion.',
      views: { pairs: { type: 'grid', label: 'divisors tried, and the partner of each' } },
      *steps({ n }) {
        const draw = (d, tone) => { const some = range(Math.max(2, d - 5), d + 1); return { rows: [some, some.map((x) => comma(n / x))], left: ['d', 'n / d'], tone: { [tone]: [[0, some.length - 1], [1, some.length - 1]] } } }
        if (n < 2) { yield { at: 'small', say: `${n} is below 2, and a prime number is larger than 1. The answer is false.`, vars: { n }, pairs: { rows: [[n]], tone: { bad: [[0, 0]] } } }; return false }
        let d = 2
        for (; d * d <= n; d++) {
          if (n % d === 0) { yield { at: 'found', say: `${d} · ${n / d} is ${n}. There is a pair, so ${n} is not prime.`, vars: { n, d }, pairs: draw(d, 'bad') }; return false }
          yield { at: 'look', say: `${d} · ${d} is ${d * d}, not past ${n}, so ${d} is tried. Its partner would be ${comma(n / d)}, which is no whole number.`, vars: { n, d }, pairs: draw(d, 'now') }
        }
        yield { at: 'end', say: `${d} · ${d} is ${d * d}, past ${n}. ${d === 2 ? 'There is nothing to try' : `From ${d} on a partner would be smaller than ${d}, and all of those are tried`}. ${n} is prime.`, vars: { n, d }, pairs: draw(d, 'good') }
        return true
      },
      code: {
        python: `
def is_prime(n):
    if n < 2:
        return False              #@ small
    d = 2
    while d * d <= n:             #@ look
        if n % d == 0:            #@ look
            return False          #@ found
        d += 1                    #@ look
    return True                   #@ end
`,
        js: `
function isPrime(n) {
  if (n < 2) return false;        //@ small
  for (let d = 2; d * d <= n; d++) {   //@ look
    if (n % d === 0)              //@ look
      return false;               //@ found
  }
  return true;                    //@ end
}
`,
        java: `
class Solution {
  static boolean isPrime(long n) {
    if (n < 2) return false;      //@ small
    for (long d = 2; d * d <= n; d++) {   //@ look
      if (n % d == 0)             //@ look
        return false;             //@ found
    }
    return true;                  //@ end
  }
}
`,
        cpp: `
bool isPrime(long long n) {
  if (n < 2) return false;        //@ small
  for (long long d = 2; d * d <= n; d++) {   //@ look
    if (n % d == 0)               //@ look
      return false;               //@ found
  }
  return true;                    //@ end
}
`,
      },
    },
    {
      id: 'beside-the-sixes',
      name: 'Leave out the multiples of 2 and 3',
      time: 'O(√n)', space: 'O(1)',
      cost: 'Two divisions for every six numbers up to the root. That is a third of the work, but it still grows with √n.',
      idea: [
        'If 2 does not divide `n`, no even number can. The same is true for 3 and its multiples. So test 2 and 3 once, and never look at their multiples again.',
        'Write the numbers in rows of six. Everything that is left then stands right before or right after a multiple of 6: 5 and 7, 11 and 13, 17 and 19. Take one such couple per round and jump on by 6.',
      ],
      right: 'If a multiple of 2 or 3 divided `n`, then 2 or 3 itself would divide it, and that was tested at the beginning. Of six numbers in a row, four are multiples of 2 or 3. The other two are the ones the loop looks at, so no divisor is skipped that could be the first one.',
      use: 'When many numbers are tested, or one large one, and three times faster is worth two more lines.',
      views: { numbers: { type: 'grid', label: 'possible divisors, in rows of six' } },
      *steps({ n }) {
        const last = 6 * Math.max(2, Math.ceil((Math.sqrt(n) + 2) / 6)), all = range(1, last + 1), at = (x) => [Math.floor((x - 1) / 6), (x - 1) % 6]
        const out = all.filter((x) => x % 2 === 0 || x % 3 === 0 || x === 1).map(at)
        const draw = (tone = {}) => ({ rows: range(0, last / 6).map((r) => all.slice(r * 6, r * 6 + 6)), tone })
        if (n < 4) {
          yield { at: ['small', 'known'], say: n < 2 ? `${n} is too small to be prime.` : `${n} is one of the two primes that the rest of the test takes for granted.`, vars: { n }, numbers: draw(n > 1 ? { good: [at(n)] } : {}) }
          return n > 1
        }
        yield { at: 'small', say: `${n} is larger than 3, so it needs a real test.`, vars: { n }, numbers: draw() }
        const first = [2, 3].find((d) => n % d === 0)
        if (first) { yield { at: ['three', 'divided'], say: `${first} divides ${n}, so ${n} is not prime.`, vars: { n }, numbers: draw({ bad: [at(first)] }) }; return false }
        yield { at: 'three', say: `Neither 2 nor 3 divides ${n}. So no multiple of them can do it either, and four of six columns are out.`, vars: { n }, numbers: draw({ gone: out }) }
        let d = 5
        const tried = []
        for (; d * d <= n; d += 6) {
          for (const x of [d, d + 2]) {
            const no = n % x
            yield { at: no ? 'look' : 'found', say: no ? `${x} stands ${x === d ? 'right before' : 'right after'} ${d + 1}. ${n} divided by ${x} leaves a rest of ${no}.` : `${x} stands ${x === d ? 'right before' : 'right after'} ${d + 1}, and ${x} · ${n / x} is ${n}. So ${n} is not prime.`, vars: { n, d }, numbers: draw({ gone: [...out, ...tried.map(at)], [no ? 'now' : 'bad']: [at(x)] }) }
            if (!no) return false
            tried.push(x)
          }
        }
        yield { at: 'end', say: `The next couple begins with ${d}, and ${d} · ${d} is ${d * d}, past ${n}. Nothing divides ${n}, so it is prime.`, vars: { n, d }, numbers: draw({ gone: [...out, ...tried.map(at)] }) }
        return true
      },
      code: {
        python: `
def is_prime(n):
    if n < 4:                              #@ small
        return n > 1                       #@ known
    if n % 2 == 0 or n % 3 == 0:           #@ three
        return False                       #@ divided
    d = 5
    while d * d <= n:                      #@ look
        if n % d == 0 or n % (d + 2) == 0:   #@ look
            return False                   #@ found
        d += 6                             #@ look
    return True                            #@ end
`,
        js: `
function isPrime(n) {
  if (n < 4) return n > 1;                 //@ small known
  if (n % 2 === 0 || n % 3 === 0) return false;   //@ three divided
  for (let d = 5; d * d <= n; d += 6) {    //@ look
    if (n % d === 0 || n % (d + 2) === 0)  //@ look
      return false;                        //@ found
  }
  return true;                             //@ end
}
`,
        java: `
class Solution {
  static boolean isPrime(long n) {
    if (n < 4) return n > 1;               //@ small known
    if (n % 2 == 0 || n % 3 == 0) return false;   //@ three divided
    for (long d = 5; d * d <= n; d += 6) { //@ look
      if (n % d == 0 || n % (d + 2) == 0)  //@ look
        return false;                      //@ found
    }
    return true;                           //@ end
  }
}
`,
        cpp: `
bool isPrime(long long n) {
  if (n < 4) return n > 1;                 //@ small known
  if (n % 2 == 0 || n % 3 == 0) return false;   //@ three divided
  for (long long d = 5; d * d <= n; d += 6) {   //@ look
    if (n % d == 0 || n % (d + 2) == 0)    //@ look
      return false;                        //@ found
  }
  return true;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Says yes as soon as one number does not divide it',
      js: `
function isPrime(n) {
  if (n < 2) return false;
  for (let d = 2; d < n; d++) {
    if (n % d === 0) return false;
    else return true;
  }
  return true;
}
`,
    },
    {
      name: 'Stops right before the root',
      js: `
function isPrime(n) {
  if (n < 2) return false;
  for (let d = 2; d * d < n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Tries only 2, 3, 5 and 7',
      js: `
function isPrime(n) {
  if (n < 2) return false;
  for (const d of [2, 3, 5, 7]) {
    if (n !== d && n % d === 0) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Takes 1 for a prime number',
      js: `
function isPrime(n) {
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Answering yes inside the loop', text: 'That 2 does not divide 9 proves nothing, 3 may still do it. A no is certain at the first divisor. A yes is certain only when the loop is through, so `return true` belongs behind it.', wrong: 'Says yes as soon as one number does not divide it', shows: { n: 9 } },
    { title: 'Leaving the root itself out', text: 'With `d * d < n` the loop never tries the root. For 25 that would be the 5, the only divisor there is. The comparison has to be `<=`.', wrong: 'Stops right before the root', shows: { n: 25 } },
    { title: 'Trying only a few small primes', text: 'Up to 120 it is enough to try 2, 3, 5 and 7, so small tests all pass. The first number that slips through is 121, which is 11 · 11.', wrong: 'Tries only 2, 3, 5 and 7', shows: { n: 121 } },
    { title: 'Forgetting 0 and 1', text: 'For these two the loop never runs, and without a check of their own they come out as prime.', wrong: 'Takes 1 for a prime number', shows: { n: 1 } },
    { title: 'A product that does not fit', text: 'In Java and C++ an `int` ends at 2,147,483,647. If `d` is an `int`, then `d * d` turns negative from 46,341 on, and the loop no longer stops where it should. Make `d` a 64-bit number.' },
  ],
  questions: [
    { q: 'Why is trying up to the square root enough?', a: 'Take 91 with its root of about 9.5. If both numbers of a pair were larger than 9.5, their product would be larger than 91. So in each pair one number is below the root or equal to it, and that one is found.' },
    { q: 'Why is 1 not a prime number?', a: 'It is a rule that keeps things simple for everybody else. Each number above 1 can be split into primes in exactly one way, for example 6 = 2 · 3. If 1 were prime, 1 · 2 · 3 and 1 · 1 · 2 · 3 would count as well.' },
    { q: 'Would it be enough to try only prime numbers as divisors?', a: 'Yes. If 15 divides a number, then 3 does too. But you need a list of the primes first. That pays when many numbers are tested. For a single one, leaving out the multiples of 2 and 3 is most of the gain.' },
    { q: 'How are numbers with hundreds of digits tested?', a: 'Not with divisors, even the root would be far too large. The Miller-Rabin test works with powers and remainders instead. It never calls a prime composite, and after 40 rounds a mistake in the other direction is less likely than one in a trillion trillion.' },
    { q: 'What if I need all primes up to some limit?', a: 'Then do not test each number for itself. Write all of them down and cross out the multiples of each prime, which is known as the sieve of Eratosthenes.' },
  ],
}
