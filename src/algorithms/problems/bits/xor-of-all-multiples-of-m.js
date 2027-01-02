const range = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const xor = (a, b) => Number(BigInt(a) ^ BigInt(b))
const row = (x, width) => x.toString(2).padStart(width, '0')
const cells = (x, width) => [...row(x, width)].map(Number)
const list = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const comma = (n) => n.toLocaleString('en-US')
// Is the sum of all top · k / below, rounded down, for k from 0 to count − 1 odd? And did the two change places on the way?
function oddSum(count, below, top) {
  let rest = 0, odd = 0, turns = 0
  for (;;) {
    if (count % 4 > 1) odd += Math.floor(top / below) % 2
    odd += (count % 2) * (Math.floor(rest / below) % 2)
    top %= below; rest %= below
    const height = top * count + rest
    if (height < below) return { odd: odd % 2, turns }
    count = Math.floor(height / below); rest = height % below; [top, below] = [below, top]; turns++
  }
}

export default {
  rank: 27017,
  title: 'XOR of every m-th number up to n',
  known: ['Digit DP', 'Floor sum'],
  also: ['xor of all multiples of m', 'xor of an arithmetic progression', 'digit dp with remainder', 'xor of a range with a step'],
  level: 'very hard',
  sections: ['dp-advanced', 'numbers'],
  parts: { bits: 'counting-bits', 'dp-advanced': 'digit-dp', numbers: 'divisors-and-gcd' },
  tags: ['bit tricks', 'digit by digit', 'remainders', 'dynamic programming', 'maths'],
  topics: [],
  about: 'Every m-th bottle of a quadrillion goes to the laboratory. Find the XOR of all their numbers without going through them.',

  task: [
    'A machine fills bottles and gives them the numbers 1, 2, 3 and so on up to `n`. Every m-th bottle goes to the laboratory: the ones with the numbers m, 2m, 3m, as long as they are not larger than n.',
    'The laboratory keeps a single check number: the XOR of the numbers of all bottles that it got.',
    'You get `n` and `m`. Return the check number. If no bottle goes to the laboratory, it is 0.',
  ],
  call: {
    name: 'checkNumber',
    takes: {
      n: { type: 'long', label: 'Last bottle, n', min: 1, max: 1000000000000000, most: 60 },
      m: { type: 'int', label: 'Every m-th', min: 1, max: 1000, most: 9 },
    },
    gives: 'long',
  },
  examples: [
    { in: { n: 20, m: 3 }, out: 29, why: 'The laboratory gets 3, 6, 9, 12, 15 and 18. One after the other the XOR is 3, 5, 12, 0, 15 and 29. It is larger than n, which is no mistake.' },
    { in: { n: 10, m: 1 }, out: 11, why: 'All ten bottles are tested. The first seven give 0, and 8, 9 and 10 give 11.' },
    { in: { n: 7, m: 8 }, out: 0, why: 'The first bottle for the laboratory would be number 8, and it does not exist.' },
  ],
  limits: [
    { is: '1 to 1,000,000,000,000,000 bottles', so: 'Even if only every thousandth is tested, that is a trillion numbers. In base two n has up to 50 places.' },
    { is: 'm between 1 and 1,000', so: 'There are few remainders. A table with one entry for each remainder and each place of n has only 50,000 entries.' },
    { is: 'The result is below 1,125,899,906,842,624, which is 2⁵⁰', met: ({ n }) => n >= 562949953421312, so: 'Take 64 bits in Java and C++. In JavaScript `^` works with 32 bits, so use `BigInt` or build the result by adding places.' },
  ],
  hints: [
    'XOR looks at each place on its own. For one place you need only know whether an odd or an even number of the tested bottles has a one there.',
    'Write the numbers from the front, one digit in base two after the other. What do you have to remember about a beginning to know in the end whether the number is divisible by m?',
    'Beginnings with the same remainder behave alike from now on, so throw them together. For each remainder keep whether their number is odd, and their XOR. And treat the one beginning that is equal to that of n on its own.',
  ],
  asks: {
    views: { bottles: { type: 'grid', label: 'numbers of the tested bottles in base two' } },
    *steps({ n, m }) {
      const all = range(Math.floor(n / m)).map((k) => m * (k + 1)), width = 5
      const draw = (say, last, tone = {}) => ({ say, bottles: { rows: [...all.map((x) => cells(x, width)), last], top: range(width).map((c) => 2 ** (width - 1 - c)), left: [...all.map(String), 'XOR'], tone } })
      yield draw('20 bottles, and every third one is tested: 3, 6, 9, 12, 15 and 18. Here they are in base two.', range(width).map(() => ''))
      yield draw('In the column worth 2 there are four ones, an even number. So the XOR has a 0 there.', ['', '', '', 0, ''], { now: [[0, 3], [1, 3], [4, 3], [5, 3]], good: [[6, 3]] })
      yield draw('In the column worth 1 there are three ones. Three is odd, so the XOR has a 1.', ['', '', '', 0, 1], { now: [[0, 4], [2, 4], [4, 4]], good: [[6, 4]] })
      yield draw('20 itself is not tested, because 3 does not divide it. All columns together give 16 + 8 + 4 + 1 = 29.', cells(29, width), { good: range(width).map((c) => [6, c]) })
    },
  },
  hidden: [
    { name: 'One bottle', in: { n: 1, m: 1 }, breaks: 'Stopping before the last bottle. Here it is the only one, and it is tested.', catches: ['Leaves out the last bottle'] },
    { name: 'The last one is tested too', in: { n: 12, m: 4 }, breaks: 'Forgetting n itself. 12 is divisible by 4, and 4 XOR 8 without it gives 12 and not 0.', catches: ['Leaves out the last bottle'] },
    { name: 'Just before a power of two', in: { n: 16, m: 3 }, breaks: 'Counting all numbers that have as many digits as n. 18, 21, 24, 27 and 30 have five digits like 16, but there are no such bottles.', catches: ['Lets in all numbers of the same length'] },
    { name: 'Every fifth of thirty', in: { n: 30, m: 5 }, breaks: 'Taking the quick pattern for 1, 2, 3 and so on, and multiplying by m. XOR cannot be multiplied. Up to 20 both agree by chance, but with 25 they part.', catches: ['Multiplies the XOR of 1, 2, 3 by m'] },
    { name: 'An even number in a drawer', in: { n: 12, m: 2 }, breaks: 'Adding a one for each new digit without asking how many numbers get it. If it is an even number of them, the ones cancel out.', catches: ['Does not ask how many numbers get the one'] },
    { name: 'Only m itself', in: { n: 999, m: 500 }, breaks: 'A count of the multiples that is one too high. 500 fits once into 999, and the next multiple is 1,000.', catches: ['Lets in all numbers of the same length'] },
    { name: 'Beyond 32 bits', size: 4294970000, make: (r, n) => ({ n, m: 1000 }), breaks: 'Calculating with 32 bits. The last bottles have numbers above 4,294,967,296, and their highest place is lost.', catches: ['Works with 32 bits only'] },
    { name: 'Largest size, every bottle', size: 1000000000000000, make: (r, n) => ({ n, m: 1 }), want: ({ n }) => [n, 1, n + 1, 0][n % 4], breaks: 'Going through all bottles. For m = 1 there is a pattern of four, but it does not help for any other m.', catches: ['bottle-by-bottle', 'Works with 32 bits only'] },
    { name: 'Largest size, every thousandth', size: 1000000000000000, make: (r, n) => ({ n, m: 1000 }), breaks: 'Going through the multiples only. That is a trillion numbers still, and the last one of them is n.', catches: ['bottle-by-bottle', 'Leaves out the last bottle', 'Multiplies the XOR of 1, 2, 3 by m'] },
    { name: 'Largest size, every 997th', size: 1000000000000000, make: (r, n) => ({ n: n - r.int(0, Math.min(1000000, n - 1)), m: 997 }), breaks: 'Any short cut that waits for the pattern to come round again. With 997 that takes 997 times as long as without.', catches: ['bottle-by-bottle', 'Lets in all numbers of the same length', 'Does not ask how many numbers get the one'] },
    { name: 'Largest size, every 512th', size: 1000000000000000, make: (r, n) => ({ n: Math.max(1, n - 600), m: 512 }), breaks: 'Remainders that go wrong when m is a power of two. The last nine places of every tested number are zeros.', catches: ['bottle-by-bottle', 'Works with 32 bits only'] },
  ],
  random: (r, n) => ({ n: n || r.int(1, r.pick([12, 60, 60])), m: n ? r.int(1, 1000) : r.int(1, 9) }),
  worst: (n) => ({ n, m: 1 + (n % 7) }),

  approaches: [
    {
      id: 'bottle-by-bottle',
      name: 'Go through the tested bottles',
      time: 'O(n / m)', space: 'O(1)', growth: false,
      cost: 'One XOR for each tested bottle. With a quadrillion bottles and m = 1,000 that is a trillion steps, about ten minutes even for the fastest language.',
      idea: [
        'Begin at m and go on in steps of m, as long as the number is not larger than n. Take each number into the XOR.',
        'In JavaScript `^` cuts everything to 32 bits. So split each number into its lower 25 places and the rest, and keep an XOR for each of the two parts.',
      ],
      right: 'The steps of m meet exactly the multiples, each one once, and the loop ends behind the last one that exists. XOR does not care about the order. This is the task, word for word.',
      use: 'Up to some hundred million tested bottles, and to check the other ways.',
      views: { bottles: { type: 'grid', label: 'tested bottles in base two' } },
      *steps({ n, m }) {
        const width = n.toString(2).length, many = Math.floor(n / m), first = range(Math.min(many, 10)).map((k) => m * (k + 1)), top = range(width).map((c) => (width > 9 ? '' : 2 ** (width - 1 - c)))
        let check = 0
        const draw = (at, say, done, tone = {}) => ({ at, say, vars: { check }, bottles: { rows: [...first.map((x, k) => (k < done ? cells(x, width) : range(width).map(() => ''))), cells(check, width)], top, left: [...first.map(String), 'XOR'], tone } })
        yield draw('begin', `Nothing is tested yet, and the check number is 0. ${many ? `The first bottle for the laboratory is ${m}.` : `Number ${m} does not exist.`}`, 0)
        for (const [k, x] of first.entries()) {
          const old = check
          check = xor(check, x)
          yield draw('take', `${x} is ${row(x, width)}. ${old} XOR ${x} = ${check}.`, k + 1, { now: range(width).map((c) => [k, c]), good: range(width).filter((c) => cells(x, width)[c]).map((c) => [first.length, c]) })
        }
        for (let k = first.length + 1; k <= many; k++) check = xor(check, k * m)
        if (many > first.length) yield draw('take', `The other ${comma(many - first.length)} follow in the same way.`, first.length)
        yield draw('end', `${many ? `The next one would be ${comma(m * (many + 1))}, and that is more than ${comma(n)}. ` : ''}The check number is ${check}.`, first.length, { good: range(width).map((c) => [first.length, c]) })
        return check
      },
      code: {
        python: `
def check_number(n, m):
    check = 0                                    #@ begin
    for x in range(m, n + 1, m):
        check ^= x                               #@ take
    return check                                 #@ end
`,
        js: `
function checkNumber(n, m) {
  const half = 2 ** 25;
  let high = 0, low = 0;                         //@ begin
  for (let x = m; x <= n; x += m) {
    high ^= Math.floor(x / half);                //@ take
    low ^= x % half;                             //@ take
  }
  return high * half + low;                      //@ end
}
`,
        java: `
class Solution {
  static long checkNumber(long n, int m) {
    long check = 0;                              //@ begin
    for (long x = m; x <= n; x += m) {
      check ^= x;                                //@ take
    }
    return check;                                //@ end
  }
}
`,
        cpp: `
long long checkNumber(long long n, int m) {
  long long check = 0;                           //@ begin
  for (long long x = m; x <= n; x += m) {
    check ^= x;                                  //@ take
  }
  return check;                                  //@ end
}
`,
      },
    },
    {
      id: 'a-drawer-for-each-remainder',
      name: 'Place by place, a drawer for each remainder',
      time: 'O(m · log n)', space: 'O(m)', growth: false,
      cost: 'n has at most 50 places in base two, and at each of them every drawer hands its content on twice. For m = 1,000 that are 100,000 small steps, no matter how many bottles there are.',
      idea: [
        'Write all numbers up to n from the front, digit by digit. A beginning with remainder r becomes one with the remainder of 2r by adding a 0, and of 2r + 1 by adding a 1. So two beginnings with the same remainder have the same future, and they can lie in one drawer.',
        'Asked for is the XOR, not a count. So each drawer keeps the XOR of its beginnings. When all of them get a 1 at the next place, this place changes in the XOR only if their number is odd. Therefore each drawer also keeps whether this number is odd.',
        'One beginning is special: the one that is equal to the beginning of n. It must not take a 1 where n has a 0. Where n has a 1, it may take the 0, and from then on it is smaller than n and goes into a drawer like the others.',
      ],
      right: 'After each place, every number that is as long as what has been read and smaller than the beginning of n lies in exactly one drawer: either its front part was smaller already, or it was equal and a 0 stands where n has a 1. So at the end drawer 0 holds all numbers below n that m divides, with their XOR. Number 0 is among them and changes nothing. n itself was never put into a drawer and is added if its remainder is 0.',
      use: 'When a rule for the digits and a small divisor come together. In the same way you can count, add up or find the largest of such numbers.',
      views: { places: { type: 'row', label: 'n in base two', index: false }, drawers: { type: 'grid', look: 'table', label: 'each remainder: how many, and their XOR' } },
      *steps({ n, m }) {
        const width = n.toString(2).length, shown = Math.min(m, 9), digits = [...row(n, width)]
        let odd = Array(m).fill(0), sums = Array(m).fill(0), bound = 0, prefix = 0
        const grid = (tone = {}) => ({ rows: range(shown).map((r) => [odd[r] ? 'odd' : 'even', ...cells(sums[r], width)]), top: ['', ...range(width).map((c) => (width > 9 ? '' : 2 ** (width - 1 - c)))], left: range(shown).map(String), tone })
        yield { at: 'begin', say: `${m === 1 ? 'There is one drawer' : `There are ${m} drawers, one for each remainder by ${m}`}, and nothing in them. Only the beginning of ${comma(n)} itself is there.`, vars: { bound, prefix }, places: { cells: digits }, drawers: grid() }
        for (let k = 0; k < width; k++) {
          const worth = 2 ** (width - 1 - k), one = digits[k] === '1', nextOdd = Array(m).fill(0), nextSums = Array(m).fill(0)
          for (let rest = 0; rest < m; rest++) for (const digit of [0, 1]) {
            const to = (2 * rest + digit) % m
            nextOdd[to] ^= odd[rest]
            nextSums[to] = xor(nextSums[to], sums[rest] + (digit && odd[rest] ? worth : 0))
          }
          const leaves = (2 * bound) % m, name = prefix.toString(2) + '0'
          if (one) { nextOdd[leaves] ^= 1; nextSums[leaves] = xor(nextSums[leaves], prefix); prefix += worth }
          bound = (2 * bound + (one ? 1 : 0)) % m
          odd = nextOdd; sums = nextSums
          const before = k === 0 ? '0' : row(Math.floor((prefix - (one ? worth : 0)) / (2 * worth)), 1) + '0'
          yield {
            at: ['free', 'bound', ...(one ? ['leave'] : [])],
            say: one ? `n has a 1. ${k ? 'All beginnings take 0 and 1. ' : ''}${k ? 'The one equal to n' : 'The beginning'} may take a 0 and is smaller from now on: ${k ? before : name.slice(-1)} goes into drawer ${leaves}.` : 'n has a 0. All smaller beginnings take 0 and 1. The one that is equal to n may only take the 0.',
            vars: { worth, bound, prefix }, places: { cells: digits, tone: { now: [k], gone: range(k) } }, drawers: grid(one && leaves < shown ? { now: range(width + 1).map((c) => [leaves, c]) } : {}),
          }
        }
        const check = bound === 0 ? xor(sums[0], n) : sums[0]
        yield { at: 'end', say: `Drawer 0 holds the XOR of all smaller multiples, ${sums[0]}. ${bound === 0 ? `${comma(n)} is divisible too: ${sums[0]} XOR ${n} = ${check}` : `${comma(n)} has the remainder ${bound} and is not tested`}.`, vars: { bound, prefix }, places: { cells: digits }, drawers: grid({ good: range(width + 1).map((c) => [0, c]) }) }
        return check
      },
      code: {
        python: `
def check_number(n, m):
    odd, sums = [0] * m, [0] * m                 #@ begin
    bound, prefix = 0, 0                         #@ begin
    for place in range(n.bit_length() - 1, -1, -1):
        worth = 1 << place
        next_odd, next_sums = [0] * m, [0] * m
        for rest in range(m):
            zero, one = 2 * rest % m, (2 * rest + 1) % m  #@ free
            next_odd[zero] ^= odd[rest]          #@ free
            next_sums[zero] ^= sums[rest]        #@ free
            next_odd[one] ^= odd[rest]           #@ free
            next_sums[one] ^= sums[rest] ^ (worth * odd[rest])  #@ free
        if n & worth:
            next_odd[2 * bound % m] ^= 1         #@ leave
            next_sums[2 * bound % m] ^= prefix   #@ leave
            prefix += worth                      #@ leave
            bound = (2 * bound + 1) % m          #@ leave
        else:
            bound = 2 * bound % m
        odd, sums = next_odd, next_sums          #@ bound
    return sums[0] ^ n if bound == 0 else sums[0]  #@ end
`,
        js: `
function checkNumber(n, m) {
  const whole = BigInt(n), places = whole.toString(2);
  let odd = new Array(m).fill(0), sums = new Array(m).fill(0n);  //@ begin
  let bound = 0, prefix = 0n;                    //@ begin
  for (let i = 0; i < places.length; i++) {
    const worth = 1n << BigInt(places.length - 1 - i);
    const nextOdd = new Array(m).fill(0), nextSums = new Array(m).fill(0n);
    for (let rest = 0; rest < m; rest++) {
      const zero = (2 * rest) % m, one = (2 * rest + 1) % m;  //@ free
      nextOdd[zero] ^= odd[rest];                //@ free
      nextSums[zero] ^= sums[rest];              //@ free
      nextOdd[one] ^= odd[rest];                 //@ free
      nextSums[one] ^= odd[rest] ? sums[rest] ^ worth : sums[rest];  //@ free
    }
    if (places[i] === '1') {
      nextOdd[(2 * bound) % m] ^= 1;             //@ leave
      nextSums[(2 * bound) % m] ^= prefix;       //@ leave
      prefix += worth;                           //@ leave
    }
    bound = (2 * bound + Number(places[i])) % m;  //@ bound
    odd = nextOdd;
    sums = nextSums;
  }
  return Number(bound === 0 ? sums[0] ^ whole : sums[0]);  //@ end
}
`,
        java: `
class Solution {
  static long checkNumber(long n, int m) {
    int[] odd = new int[m];                      //@ begin
    long[] sums = new long[m];                   //@ begin
    int bound = 0;                               //@ begin
    long prefix = 0;                             //@ begin
    for (long worth = Long.highestOneBit(n); worth > 0; worth /= 2) {
      int[] nextOdd = new int[m];
      long[] nextSums = new long[m];
      for (int rest = 0; rest < m; rest++) {
        int zero = 2 * rest % m, one = (2 * rest + 1) % m;  //@ free
        nextOdd[zero] ^= odd[rest];              //@ free
        nextSums[zero] ^= sums[rest];            //@ free
        nextOdd[one] ^= odd[rest];               //@ free
        nextSums[one] ^= sums[rest] ^ (worth * odd[rest]);  //@ free
      }
      int digit = (n & worth) != 0 ? 1 : 0;
      if (digit == 1) {
        nextOdd[2 * bound % m] ^= 1;             //@ leave
        nextSums[2 * bound % m] ^= prefix;       //@ leave
        prefix += worth;                         //@ leave
      }
      bound = (2 * bound + digit) % m;           //@ bound
      odd = nextOdd;
      sums = nextSums;
    }
    return bound == 0 ? sums[0] ^ n : sums[0];   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long checkNumber(long long n, int m) {
  vector<int> odd(m, 0);                         //@ begin
  vector<long long> sums(m, 0);                  //@ begin
  int bound = 0;                                 //@ begin
  long long prefix = 0, worth = 1;               //@ begin
  while (2 * worth <= n) worth *= 2;
  for (; worth > 0; worth /= 2) {
    vector<int> nextOdd(m, 0);
    vector<long long> nextSums(m, 0);
    for (int rest = 0; rest < m; rest++) {
      int zero = 2 * rest % m, one = (2 * rest + 1) % m;  //@ free
      nextOdd[zero] ^= odd[rest];                //@ free
      nextSums[zero] ^= sums[rest];              //@ free
      nextOdd[one] ^= odd[rest];                 //@ free
      nextSums[one] ^= sums[rest] ^ (worth * odd[rest]);  //@ free
    }
    int digit = n & worth ? 1 : 0;
    if (digit) {
      nextOdd[2 * bound % m] ^= 1;               //@ leave
      nextSums[2 * bound % m] ^= prefix;         //@ leave
      prefix += worth;                           //@ leave
    }
    bound = (2 * bound + digit) % m;             //@ bound
    odd = nextOdd;
    sums = nextSums;
  }
  return bound == 0 ? sums[0] ^ n : sums[0];     //@ end
}
`,
      },
    },
    {
      id: 'squares-under-a-staircase',
      name: 'Count the squares under a staircase',
      time: 'O(log² n)', space: 'O(1)',
      cost: 'For each of the up to 50 places one sum is needed. Its two sides shrink like the numbers in the search for the greatest common divisor, so some dozen steps are enough. That are a few thousand in all, and m may be as large as n.',
      idea: [
        'Take one place, say the 4. A number x has a one there exactly when x / 4, rounded down, is odd. For the XOR it only matters whether the number of such x is odd. And the number of odd values in a list is odd exactly when their sum is odd. So add up x / 4, rounded down, for all tested bottles: an odd sum means a one.',
        'These values grow like a staircase: for m = 3 they are 3k / 4, rounded down. Their sum is the number of squares under the stairs.',
        'Whole blocks are counted at once. What remains is a flat staircase, and that one is counted by rows and not by columns. The rows form a staircase of the same kind, in which the two numbers have changed places, and it is much smaller. So go on until nothing is left.',
      ],
      right: 'The place p of x is x / 2ᵖ, rounded down, without twice something, so both are odd at the same time, and adding up even numbers does not change whether a sum is odd. Counting the squares by rows gives the same as by columns. When m is larger than the divisor, each column begins with a whole block of k times the same number, and the sum 0 + 1 + 2 and so on up to c − 1 is odd exactly when c leaves the remainder 2 or 3 by 4. After that the flat side is smaller than the divisor, and turning gives the remainders of Euclid, which soon reach 0.',
      use: 'When m is large too. The sum itself, without the question for odd or even, solves many tasks about points under a line.',
      views: { table: { type: 'grid', look: 'table', label: 'numbers divided and rounded down' }, stairs: { type: 'grid', look: 'map', label: 'one of the rows as a staircase' } },
      *steps({ n, m }) {
        const many = Math.floor(n / m), columns = range(Math.min(many + 1, 7)), sumColumn = columns.length, width = n.toString(2).length, rows = []
        const sumOf = (worth) => { let total = 0; for (let k = 0; k <= Math.min(many, 5000); k++) total += Math.floor((k * m) / worth); return total }
        // The first place with a flat staircase is the one that is drawn
        const flat = range(width).map((p) => 2 ** p).find((worth) => worth > m && worth <= many * m && oddSum(many + 1, worth, m).turns > 0) ?? 0
        const tall = flat ? Math.min(6, Math.floor((m * columns.at(-1)) / flat)) : 0, height = (k) => (flat ? Math.floor((k * m) / flat) : 0)
        const stairs = (tone) => ({ rows: tall ? range(tall).map((r) => columns.map((k) => (height(k) >= tall - r ? '■' : ''))) : [columns.map(() => '')], top: columns.map((k) => k * m), left: tall ? range(tall).map((r) => String(tall - r)) : [''], tone: tone ? { [tone]: range(tall).flatMap((r) => columns.filter((k) => height(k) >= tall - r).map((k) => [r, k])) } : {} })
        const table = (tone = {}) => ({ rows: rows.length ? rows.map((r) => r[1]) : [columns.map((k) => k * m).concat('')], top: [...columns.map(() => ''), 'sum'], left: rows.length ? rows.map((r) => r[0]) : ['x'], tone })
        let check = 0
        yield { at: 'begin', say: `${comma(many)} bottles are tested${many + 1 > columns.length ? ', and the first ones are drawn' : ''}. The 0 is taken along, it changes nothing.`, vars: { check }, table: table(), stairs: stairs() }
        for (let worth = 1; worth <= n; worth *= 2) {
          const { odd, turns } = oddSum(many + 1, worth, m), sum = sumOf(worth), known = many <= 5000
          rows.push([`÷${worth}`, [...columns.map((k) => Math.floor((k * m) / worth)), known ? sum : odd ? 'odd' : 'even']])
          if (rows.length > 5) rows.shift()
          const r = rows.length - 1, line = range(sumColumn).map((c) => [r, c])
          if (worth === flat && known) {
            yield { at: ['ask', 'whole'], say: `Divided by ${worth} the numbers make a flat staircase. Their sum is the number of squares in it.`, vars: { check, worth }, table: table({ now: line }), stairs: stairs('now') }
            yield { at: 'turn', say: `Count rows in place of columns: at most ${Math.floor((m * (many + 1)) / worth)} rows, not ${many + 1} columns. This is the same task again, with ${m} and ${worth} the other way round.`, vars: { check, worth }, table: table({ now: line }), stairs: stairs('pair') }
          }
          if (odd) check += worth
          yield { at: ['ask', 'whole', ...(turns ? ['turn'] : []), ...(odd ? ['set'] : [])], say: `Divided by ${comma(worth)}, rounded down, the sum is ${known ? `${comma(sum)}, which is ` : ''}${odd ? `odd. So the place worth ${comma(worth)} has a 1.` : `even. So the place worth ${comma(worth)} stays 0.`}`, vars: { check, worth }, table: table({ now: line, [odd ? 'good' : 'gone']: [[r, sumColumn]] }), stairs: stairs() }
        }
        const parts = [...row(check, width)].flatMap((c, k) => (c === '1' ? [2 ** (width - 1 - k)] : []))
        yield { at: 'end', say: parts.length > 1 && parts.length < 8 ? `The odd sums give ${parts.join(' + ')} = ${check}.` : `All places are decided. The check number is ${comma(check)}.`, vars: { check }, table: table(), stairs: stairs() }
        return check
      },
      code: {
        python: `
def odd_sum(count, below, top):
    rest, odd = 0, 0
    while True:
        if count % 4 > 1:                        #@ whole
            odd += top // below
        odd += count * (rest // below)           #@ whole
        top, rest = top % below, rest % below    #@ whole
        height = top * count + rest              #@ whole
        if height < below:
            return odd % 2 == 1
        count, rest = height // below, height % below  #@ turn
        top, below = below, top                  #@ turn


def check_number(n, m):
    check, worth = 0, 1                          #@ begin
    while worth <= n:
        if odd_sum(n // m + 1, worth, m):        #@ ask
            check += worth                       #@ set
        worth *= 2
    return check                                 #@ end
`,
        js: `
function oddSum(count, below, top) {
  let rest = 0, odd = 0;
  while (true) {
    if (count % 4 > 1) odd += Math.floor(top / below) % 2;  //@ whole
    odd += (count % 2) * (Math.floor(rest / below) % 2);  //@ whole
    top %= below;                                //@ whole
    rest %= below;                               //@ whole
    const height = top * count + rest;           //@ whole
    if (height < below) return odd % 2 === 1;
    count = Math.floor(height / below);          //@ turn
    rest = height % below;                       //@ turn
    [top, below] = [below, top];                 //@ turn
  }
}

function checkNumber(n, m) {
  let check = 0;                                 //@ begin
  for (let worth = 1; worth <= n; worth *= 2) {
    if (oddSum(Math.floor(n / m) + 1, worth, m)) {  //@ ask
      check += worth;                            //@ set
    }
  }
  return check;                                  //@ end
}
`,
        java: `
class Solution {
  static boolean oddSum(long count, long below, long top) {
    long rest = 0, odd = 0;
    while (true) {
      if (count % 4 > 1) odd += top / below % 2;  //@ whole
      odd += count % 2 * (rest / below % 2);     //@ whole
      top %= below;                              //@ whole
      rest %= below;                             //@ whole
      long height = top * count + rest;          //@ whole
      if (height < below) return odd % 2 == 1;
      count = height / below;                    //@ turn
      rest = height % below;                     //@ turn
      long old = top;                            //@ turn
      top = below;                               //@ turn
      below = old;                               //@ turn
    }
  }

  static long checkNumber(long n, int m) {
    long check = 0;                              //@ begin
    for (long worth = 1; worth <= n; worth *= 2) {
      if (oddSum(n / m + 1, worth, m)) {         //@ ask
        check += worth;                          //@ set
      }
    }
    return check;                                //@ end
  }
}
`,
        cpp: `
#include <utility>
using namespace std;

bool oddSum(long long count, long long below, long long top) {
  long long rest = 0, odd = 0;
  while (true) {
    if (count % 4 > 1) odd += top / below % 2;   //@ whole
    odd += count % 2 * (rest / below % 2);       //@ whole
    top %= below;                                //@ whole
    rest %= below;                               //@ whole
    long long height = top * count + rest;       //@ whole
    if (height < below) return odd % 2 == 1;
    count = height / below;                      //@ turn
    rest = height % below;                       //@ turn
    swap(top, below);                            //@ turn
  }
}

long long checkNumber(long long n, int m) {
  long long check = 0;                           //@ begin
  for (long long worth = 1; worth <= n; worth *= 2) {
    if (oddSum(n / m + 1, worth, m)) {           //@ ask
      check += worth;                            //@ set
    }
  }
  return check;                                  //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Multiplies the XOR of 1, 2, 3 by m',
      js: `
function checkNumber(n, m) {
  const many = Math.floor(n / m);
  return [many, 1, many + 1, 0][many % 4] * m;
}
`,
    },
    {
      name: 'Leaves out the last bottle',
      js: `
function checkNumber(n, m) {
  const last = n - 1;
  let check = 0;
  for (let worth = 1; worth <= last; worth *= 2) {
    let count = Math.floor(last / m) + 1, below = worth, top = m, rest = 0, odd = 0;
    while (true) {
      if (count % 4 > 1) odd += Math.floor(top / below) % 2;
      odd += (count % 2) * (Math.floor(rest / below) % 2);
      top %= below;
      rest %= below;
      const height = top * count + rest;
      if (height < below) break;
      count = Math.floor(height / below);
      rest = height % below;
      [top, below] = [below, top];
    }
    if (odd % 2) check += worth;
  }
  return check;
}
`,
    },
    {
      name: 'Lets in all numbers of the same length',
      js: `
function checkNumber(n, m) {
  let odd = new Array(m).fill(0), sums = new Array(m).fill(0n);
  odd[0] = 1;
  for (let place = BigInt(BigInt(n).toString(2).length) - 1n; place >= 0n; place--) {
    const nextOdd = new Array(m).fill(0), nextSums = new Array(m).fill(0n);
    for (let rest = 0; rest < m; rest++) {
      for (const digit of [0, 1]) {
        const to = (2 * rest + digit) % m;
        nextOdd[to] ^= odd[rest];
        nextSums[to] ^= digit && odd[rest] ? sums[rest] ^ (1n << place) : sums[rest];
      }
    }
    odd = nextOdd;
    sums = nextSums;
  }
  return Number(sums[0]);
}
`,
    },
    {
      name: 'Does not ask how many numbers get the one',
      js: `
function checkNumber(n, m) {
  const places = BigInt(n).toString(2);
  let used = new Array(m).fill(0), sums = new Array(m).fill(0n), bound = 0, prefix = 0n;
  for (let i = 0; i < places.length; i++) {
    const worth = 1n << BigInt(places.length - 1 - i), nextUsed = new Array(m).fill(0), nextSums = new Array(m).fill(0n);
    for (let rest = 0; rest < m; rest++) {
      for (const digit of [0, 1]) {
        const to = (2 * rest + digit) % m;
        nextUsed[to] |= used[rest];
        nextSums[to] ^= digit && used[rest] ? sums[rest] ^ worth : sums[rest];
      }
    }
    if (places[i] === '1') {
      nextUsed[(2 * bound) % m] = 1;
      nextSums[(2 * bound) % m] ^= prefix;
      prefix += worth;
    }
    bound = (2 * bound + Number(places[i])) % m;
    used = nextUsed;
    sums = nextSums;
  }
  return Number(bound === 0 ? sums[0] ^ BigInt(n) : sums[0]);
}
`,
    },
    {
      name: 'Works with 32 bits only',
      js: `
function checkNumber(n, m) {
  let check = 0;
  for (let place = 0; place < 31; place++) {
    let count = Math.floor(n / m) + 1, below = 2 ** place, top = m, rest = 0, odd = 0;
    while (true) {
      if (count % 4 > 1) odd += Math.floor(top / below) % 2;
      odd += (count % 2) * (Math.floor(rest / below) % 2);
      top %= below;
      rest %= below;
      const height = top * count + rest;
      if (height < below) break;
      count = Math.floor(height / below);
      rest = height % below;
      [top, below] = [below, top];
    }
    if (odd % 2) check |= 1 << place;
  }
  return check;
}
`,
    },
  ],
  mistakes: [
    { title: 'Pulling m out of the XOR', text: 'For a sum, 3 + 6 + 9 is three times 1 + 2 + 3. For XOR this is wrong, because multiplying makes carries: 3 XOR 6 XOR 9 is 12, and three times 1 XOR 2 XOR 3 is 0.', wrong: 'Multiplies the XOR of 1, 2, 3 by m', shows: { n: 9, m: 3 } },
    { title: 'Losing n itself', text: 'The drawers hold only numbers that have become smaller than n at some place. n never does. If its remainder is 0, it has to be added at the end.', wrong: 'Leaves out the last bottle', shows: { n: 15, m: 5 } },
    { title: 'Letting every beginning take a 1', text: 'The beginning that is equal to that of n may only take the digits that n has, or a smaller one. If it may take a 1 where n has a 0, bottles are counted that were never filled.', wrong: 'Lets in all numbers of the same length', shows: { n: 8, m: 3 } },
    { title: 'Keeping the XOR without the number', text: 'If two beginnings in a drawer get a 1, the two ones cancel out. From the XOR alone you cannot see how many beginnings it is made of, so a second entry has to say whether their number is odd.', wrong: 'Does not ask how many numbers get the one', shows: { n: 15, m: 3 } },
  ],
  questions: [
    { q: 'Why is there a pattern of four for m = 1 and none for others?', a: 'For m = 1 each pair of an even number and the next one differs only in the last place, so such a pair leaves a 1, and two pairs leave nothing. Multiples of 3 have no such pairs. Each place still repeats, but for the higher places it takes longer and longer.' },
    { q: 'What if m is a power of two?', a: 'Then m = 2ᵏ only puts k zeros behind every number. No carry happens, and here the XOR of 1, 2, 3 and so on up to n / m may really be multiplied by m.' },
    { q: 'How do I get the XOR of all multiples between two numbers?', a: 'Take the result for the upper end, and XOR it with the result for the number just below the lower end. Everything that is in both cancels out.' },
    { q: 'Can the products overflow in the last way?', a: 'No. At the start `top * count` is at most n + m, and after each turn the product of the new numbers is not larger than the one before. So it stays near a quadrillion, which also fits exactly into a number of JavaScript.' },
  ],
  related: ['xor-of-one-to-n', 'numbers-divisible-by-one-of-a-list', 'numbers-without-two-ones-side-by-side', 'ones-for-all-numbers-up-to-n'],
}
