const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { while (!isPrime(n)) n--; return n }

// The splits made so far as a tree: each number has the prime on its left and what is left on its right.
function splitTree(n, factors, rest, tone) {
  const cells = [n], kids = [[]]
  let at = 0, left = n
  for (const p of factors) {
    left /= p
    kids[at] = [cells.length, cells.length + 1]
    cells.push(p, left)
    kids.push([], [])
    at = cells.length - 1
  }
  const primes = cells.map((_, i) => i).filter((i) => i % 2 === 1)
  return { cells, kids, root: 0, tone: { good: tone === 'good' ? [...primes, at] : primes, ...(tone === 'good' ? {} : { [tone]: [at] }) } }
}
const product = (list) => list.join(' · ')

export default {
  rank: 154,
  title: 'Split a number into primes',
  known: ['prime factorization', 'trial division'],
  also: ['prime factors of a number', 'integer factorization', 'factorise a number'],
  level: 'easy',
  tags: ['primes', 'remainders', 'maths'],
  topics: ['sieve'],
  about: 'Write a number as a product of primes, and see why the search may stop long before the number itself.',

  task: [
    'Every whole number above 1 is a product of prime numbers, and there is only one way to do it: 348 = 2 · 2 · 3 · 29. You get a number `n`. Return its primes as a list in rising order.',
    'A prime that is needed several times stands in the list just as often. If `n` is prime itself, the list holds only `n`. For `n` = 1 the list is empty, because there is nothing to split.',
  ],
  call: {
    name: 'primeFactors',
    takes: { n: { type: 'long', label: 'Number to split', min: 1, max: 1000000000000, most: 400 } },
    gives: 'long[]',
  },
  examples: [
    { in: { n: 348 }, out: [2, 2, 3, 29], why: '2 · 2 · 3 · 29 is 348. The 2 is needed twice, and 29 cannot be split any further.' },
    { in: { n: 64 }, out: [2, 2, 2, 2, 2, 2], why: '64 is 2 as a factor six times, and nothing else.' },
    { in: { n: 53 }, out: [53], why: '53 is prime, so it is its own only factor.' },
    { in: { n: 1 }, out: [], why: 'No prime divides 1, so there is nothing to name.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000', so: 'If n is a large prime, trying every divisor takes a trillion steps. Up to the root there are a million.' },
    { is: 'A factor can be larger than 32 bits allow', so: 'That happens when n is a large prime. This is why the list holds 64-bit numbers in Java and C++.', met: ({ n }) => n > 2147483647 && isPrime(n) },
  ],
  hints: [
    'What is the smallest divisor of a number above 1? Can it be anything else than a prime?',
    'After you have found a prime, divide by it and go on with the smaller number. Does the search for the next one have to begin at 2 again?',
    'Say no number up to its root divides what is left. What do you know about it then?',
  ],
  asks: {
    views: { split: { type: 'tree', label: 'n, taken apart piece by piece' } },
    *steps({ n }) {
      const tree = (cells, kids, tone = {}) => ({ cells, kids, root: 0, tone })
      yield { say: 'The number 348 is to be written as a product.', vars: { n }, split: tree([348], [[]]) }
      yield { say: '12 · 29 is 348. But 12 is not a prime number, so this does not count yet.', vars: { n }, split: tree([348, 12, 29], [[1, 2], [], []], { bad: [1] }) }
      yield { say: '12 can be split into 4 and 3, and 4 into 2 and 2. Now all numbers at the ends are prime.', vars: { n }, split: tree([348, 12, 29, 4, 3, 2, 2], [[1, 2], [3, 4], [], [5, 6], [], [], []], { good: [2, 4, 5, 6] }) }
      yield { say: 'However you begin, the ends are always the same primes. The answer names them in rising order: 2, 2, 3, 29.', vars: { n }, split: tree([348, 4, 87, 2, 2, 3, 29], [[1, 2], [3, 4], [5, 6], [], [], [], []], { good: [3, 4, 5, 6] }) }
    },
  },
  cases: [
    { name: 'The smallest prime', in: { n: 2 } },
    { name: 'Square of a prime', in: { n: 49 } },
    { name: 'Two neighbouring primes', in: { n: 323 } },
    { name: 'Twice a prime', in: { n: 334 } },
    { name: 'Many small primes', in: { n: 360 } },
    { name: 'Different primes, each once', in: { n: 30030 } },
    { name: 'Above 32 bits', in: { n: 4294967296 } },
    { name: 'The largest n', in: { n: 1000000000000 } },
  ],
  large: [1000000, 1000000000000],
  random(r, n) {
    if (!n) return { n: r.chance(0.5) ? r.list(r.int(1, 4), () => r.pick([2, 2, 3, 3, 5, 7])).reduce((a, b) => (a * b > 400 ? a : a * b), 1) : r.int(1, 400) }
    const root = Math.floor(Math.sqrt(n))
    return { n: primeUpTo(r.int(Math.ceil(root / 2) + 1, root)) * primeUpTo(root) }
  },
  worst: (n) => ({ n: primeUpTo(n) }),

  approaches: [
    {
      id: 'every-divisor',
      name: 'Try every divisor until 1 is left',
      time: 'O(n)', space: 'O(1)',
      cost: 'If n is prime, all numbers up to n are tried. In general it goes up to the largest prime in the number.',
      idea: [
        'Begin with the divisor 2. As long as it divides what is left, write it down and divide by it. If it does not, go on to the next divisor.',
        'Nothing has to be tested for being prime. By the time 4 is tried, all twos are out, so 4 cannot divide any more. The same is true for 6, 8, 9 and so on.',
      ],
      right: 'When a divisor d fits, no smaller number does, because all smaller ones have been divided out. A number whose smallest divisor above 1 is d itself has to be prime. And what is written down, multiplied by what is left, is always `n`. So at 1 the product is complete.',
      use: 'When the number is known to have only small primes, or for numbers up to some millions.',
      views: { split: { type: 'tree', label: 'primes on the left, what is left on the right' } },
      *steps({ n }) {
        const out = []
        let rest = n, d = 2, misses = 0
        const draw = (at, say, tone) => ({ at, say, vars: { d, rest }, split: splitTree(n, out, rest, tone) })
        while (rest > 1) {
          let fits = d
          while (rest % fits) fits++
          if (fits === d) {
            rest /= d
            misses = 0
            out.push(d)
            yield draw('split', `${d} divides ${rest * d}. Write down ${d} and go on with ${rest}.`, rest === 1 ? 'kept' : 'now')
          } else if (++misses < 3 || fits - d < 3) {
            d++
            yield draw('next', `${d - 1} does not divide ${rest}. Try ${d}.`, 'now')
          } else {
            const first = d
            d = fits
            yield draw('next', `${first} to ${d - 1} do not divide ${rest} either, and each of them takes one try. The next one is ${d}.`, 'now')
          }
        }
        yield { at: 'end', say: out.length ? `Only 1 is left, so ${n} is split completely: ${product(out)}.` : 'The number is 1, there is nothing to split. The list is empty.', vars: { rest }, split: splitTree(n, out, rest, 'kept') }
        return out
      },
      code: {
        python: `
def prime_factors(n):
    primes = []
    d = 2
    while n > 1:
        if n % d == 0:
            primes.append(d)     #@ split
            n //= d              #@ split
        else:
            d += 1               #@ next
    return primes                #@ end
`,
        js: `
function primeFactors(n) {
  const primes = [];
  let d = 2;
  while (n > 1) {
    if (n % d === 0) {
      primes.push(d);            //@ split
      n /= d;                    //@ split
    } else {
      d++;                       //@ next
    }
  }
  return primes;                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] primeFactors(long n) {
    List<Long> primes = new ArrayList<>();
    long d = 2;
    while (n > 1) {
      if (n % d == 0) {
        primes.add(d);           //@ split
        n /= d;                  //@ split
      } else {
        d++;                     //@ next
      }
    }
    return primes.stream().mapToLong(p -> p).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> primeFactors(long long n) {
  vector<long long> primes;
  long long d = 2;
  while (n > 1) {
    if (n % d == 0) {
      primes.push_back(d);       //@ split
      n /= d;                    //@ split
    } else {
      d++;                       //@ next
    }
  }
  return primes;                 //@ end
}
`,
      },
    },
    {
      id: 'root-of-what-is-left',
      name: 'Stop at the root of what is left',
      time: 'O(√n)', space: 'O(1)',
      cost: 'At most √n divisors, and fewer with every prime that is found, because the root shrinks along with the number.',
      idea: [
        'Most of the time goes into walking up to the last prime, although it is standing there all along. In 348 the 29 is left as soon as 2, 2 and 3 are out.',
        'So stop when `d * d` is larger than what is left. If more than 1 is left then, it is the last prime and goes to the end of the list.',
      ],
      right: 'All numbers below `d` have been tried on what is left, so any divisors of it are at least `d`. If it were a product of two of them, it would be at least `d * d`. When it is smaller than that, it cannot be a product, so it is a prime or 1.',
      use: 'The usual way for one number up to about a trillion.',
      views: { split: { type: 'tree', label: 'primes on the left, what is left on the right' } },
      *steps({ n }) {
        const out = []
        let rest = n, d = 2
        const draw = (at, say, tone = 'now') => ({ at, say, vars: { d, rest }, split: splitTree(n, out, rest, tone) })
        for (; d * d <= rest; d++) {
          if (rest % d) { yield draw('next', `${d} · ${d} is ${d * d}, not past ${rest}, so ${d} has to be tried. It does not divide ${rest}.`); continue }
          while (rest % d === 0) {
            rest /= d
            out.push(d)
            yield draw('split', `${d} divides ${rest * d}. Write down ${d}, and ${rest} is left.`, rest === 1 ? 'kept' : 'now')
          }
        }
        if (rest > 1) {
          yield draw('last', `${d} · ${d} is ${d * d}, past ${rest}. Two factors from ${d} on would give more than ${rest}, so ${rest} is prime. Write it down too.`, 'good')
          out.push(rest)
        }
        yield { at: 'end', say: out.length > 1 ? `Nothing is left to split. ${n} is ${product(out)}.` : out.length ? `${n} could not be split. The list holds only ${n} itself.` : 'There is nothing to split in 1. The list is empty.', vars: { d }, split: splitTree(n, rest > 1 ? out.slice(0, -1) : out, rest, rest > 1 ? 'good' : 'kept') }
        return out
      },
      code: {
        python: `
def prime_factors(n):
    primes = []
    d = 2
    while d * d <= n:            #@ next
        while n % d == 0:
            primes.append(d)     #@ split
            n //= d              #@ split
        d += 1                   #@ next
    if n > 1:
        primes.append(n)         #@ last
    return primes                #@ end
`,
        js: `
function primeFactors(n) {
  const primes = [];
  for (let d = 2; d * d <= n; d++) {   //@ next
    while (n % d === 0) {
      primes.push(d);            //@ split
      n /= d;                    //@ split
    }
  }
  if (n > 1) primes.push(n);     //@ last
  return primes;                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] primeFactors(long n) {
    List<Long> primes = new ArrayList<>();
    for (long d = 2; d * d <= n; d++) {   //@ next
      while (n % d == 0) {
        primes.add(d);           //@ split
        n /= d;                  //@ split
      }
    }
    if (n > 1) primes.add(n);    //@ last
    return primes.stream().mapToLong(p -> p).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> primeFactors(long long n) {
  vector<long long> primes;
  for (long long d = 2; d * d <= n; d++) {   //@ next
    while (n % d == 0) {
      primes.push_back(d);       //@ split
      n /= d;                    //@ split
    }
  }
  if (n > 1) primes.push_back(n);   //@ last
  return primes;                 //@ end
}
`,
      },
    },
    {
      id: 'twos-then-odd',
      name: 'Take out the twos, then try only odd divisors',
      time: 'O(√n)', space: 'O(1)',
      cost: 'Half as many divisors as before. The growth stays the same, but for a number near a trillion half a million steps are saved.',
      idea: [
        'After 2 the version before still tries 4, 6, 8 and all other even numbers, which can never fit any more.',
        'So treat the 2 on its own: divide by it until the number is odd. Then begin at 3 and move on in steps of two. Everything else stays as it was.',
      ],
      right: 'An odd number has only odd divisors, and dividing an odd number by one of them leaves an odd number again. So once the twos are out, no even divisor can ever fit, and leaving them out loses nothing.',
      use: 'When many numbers are split or `n` is large. It costs one extra loop.',
      views: { split: { type: 'tree', label: 'primes on the left, what is left on the right' } },
      *steps({ n }) {
        const out = []
        let rest = n
        const draw = (at, say, d, tone = 'now') => ({ at, say, vars: { ...(d && { d }), rest }, split: splitTree(n, out, rest, tone) })
        while (rest % 2 === 0) {
          rest /= 2
          out.push(2)
          yield draw('twos', `${rest * 2} is even. Write down a 2, and ${rest} is left.`, 0, rest === 1 ? 'kept' : 'now')
        }
        yield draw('first', rest === 1 ? 'All that is left is 1.' : `${rest} is odd, so from now on only odd divisors can fit. Begin with 3.`, 3, rest === 1 ? 'kept' : 'now')
        let d = 3
        for (; d * d <= rest; d += 2) {
          if (rest % d) { yield draw('odd', `${d} does not divide ${rest}. The next odd number is ${d + 2}.`, d); continue }
          while (rest % d === 0) {
            rest /= d
            out.push(d)
            yield draw('split', `${d} divides ${rest * d}. Write down ${d}, and ${rest} is left.`, d, rest === 1 ? 'kept' : 'now')
          }
        }
        if (rest > 1) {
          yield draw('last', `${d} · ${d} is ${d * d}, past ${rest}. So ${rest} has no divisor any more and is the last prime.`, d, 'good')
          out.push(rest)
        }
        yield { at: 'end', say: out.length > 1 ? `All primes are found: ${n} is ${product(out)}.` : out.length ? `${n} is a prime number, so it is the only one in the list.` : 'The list stays empty.', vars: { n }, split: splitTree(n, rest > 1 ? out.slice(0, -1) : out, rest, rest > 1 ? 'good' : 'kept') }
        return out
      },
      code: {
        python: `
def prime_factors(n):
    primes = []
    while n % 2 == 0: #@ first
        primes.append(2)         #@ twos
        n //= 2                  #@ twos
    d = 3 #@ first
    while d * d <= n:            #@ odd
        while n % d == 0:
            primes.append(d)     #@ split
            n //= d              #@ split
        d += 2                   #@ odd
    if n > 1:
        primes.append(n)         #@ last
    return primes                #@ end
`,
        js: `
function primeFactors(n) {
  const primes = [];
  while (n % 2 === 0) { //@ first
    primes.push(2);              //@ twos
    n /= 2;                      //@ twos
  }
  for (let d = 3; d * d <= n; d += 2) { //@ first odd
    while (n % d === 0) {
      primes.push(d);            //@ split
      n /= d;                    //@ split
    }
  }
  if (n > 1) primes.push(n);     //@ last
  return primes;                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] primeFactors(long n) {
    List<Long> primes = new ArrayList<>();
    while (n % 2 == 0) { //@ first
      primes.add(2L);            //@ twos
      n /= 2;                    //@ twos
    }
    for (long d = 3; d * d <= n; d += 2) { //@ first odd
      while (n % d == 0) {
        primes.add(d);           //@ split
        n /= d;                  //@ split
      }
    }
    if (n > 1) primes.add(n);    //@ last
    return primes.stream().mapToLong(p -> p).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> primeFactors(long long n) {
  vector<long long> primes;
  while (n % 2 == 0) { //@ first
    primes.push_back(2);         //@ twos
    n /= 2;                      //@ twos
  }
  for (long long d = 3; d * d <= n; d += 2) { //@ first odd
    while (n % d == 0) {
      primes.push_back(d);       //@ split
      n /= d;                    //@ split
    }
  }
  if (n > 1) primes.push_back(n);   //@ last
  return primes;                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the prime that is left at the end',
      js: `
function primeFactors(n) {
  const primes = [];
  for (let d = 2; d * d <= n; d++) {
    while (n % d === 0) { primes.push(d); n /= d; }
  }
  return primes;
}
`,
    },
    {
      name: 'Tries each divisor only once',
      js: `
function primeFactors(n) {
  const primes = [];
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) { primes.push(d); n /= d; }
  }
  if (n > 1) primes.push(n);
  return primes;
}
`,
    },
    {
      name: 'Writes down a 1 when nothing is left',
      js: `
function primeFactors(n) {
  const primes = [];
  for (let d = 2; d * d <= n; d++) {
    while (n % d === 0) { primes.push(d); n /= d; }
  }
  primes.push(n);
  return primes;
}
`,
    },
    {
      name: 'Collects divisors that are not prime',
      js: `
function primeFactors(n) {
  const out = [];
  for (let d = 2; d * d <= n; d++) {
    if (n % d === 0) { out.push(d); if (d * d !== n) out.push(n / d); }
  }
  return out.length || n === 1 ? out.sort((a, b) => a - b) : [n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the last prime', text: 'The loop ends at the root of what is left, and there a prime may still be standing. For 348 it is the 29. Without the line behind the loop it is missing.', wrong: 'Forgets the prime that is left at the end', shows: { n: 348 } },
    { title: 'Using if where while belongs', text: 'A prime can be in the number several times. After one division by 2 the number may still be even, so the same divisor has to be tried again until it no longer fits.', wrong: 'Tries each divisor only once', shows: { n: 64 } },
    { title: 'Writing down a 1', text: 'If the last division leaves exactly 1, there is no prime left over. So the line behind the loop needs the condition `n > 1`.', wrong: 'Writes down a 1 when nothing is left', shows: { n: 16 } },
    { title: 'Mixing up divisors and primes', text: 'Besides 1 and 12 itself, the divisors of 12 are 2, 3, 4 and 6, but 4 and 6 are no primes. Dividing by each prime as soon as it is found keeps such numbers out.', wrong: 'Collects divisors that are not prime', shows: { n: 12 } },
    { title: 'A product in 32 bits', text: 'Near a trillion the divisor goes up to a million, and its square needs 64 bits. In Java and C++ `d` has to be a 64-bit number, otherwise `d * d` overflows from 46,341 on.' },
  ],
  questions: [
    { q: 'Why do I not have to check whether a divisor is prime?', a: 'Because of the order. If 15 divided what is left, 3 would divide it as well. But 3 had its turn long before and was divided out until it no longer fitted. So the first divisor that fits is always a prime.' },
    { q: 'What if many numbers have to be split?', a: 'Then prepare a table that holds the smallest prime factor of every number up to the largest one. With it each number falls apart in a handful of steps, without any search.' },
    { q: 'How do I get the number of divisors from the primes?', a: 'Count how often each prime occurs, add 1 to each count and multiply. 348 has 2 twice, 3 once and 29 once, so it has 3 · 2 · 2 = 12 divisors.' },
    { q: 'How large can a number be for this method?', a: 'A trillion takes a million steps, and every two digits more take ten times as long. With 18 digits it is seconds to minutes. 20 digits no longer fit into the 64-bit numbers of Java and C++, and in JavaScript a number is exact only up to about 16 digits. For larger numbers there are cleverer methods, such as the one by Pollard, and for hundreds of digits nobody knows a fast one. Encryption relies on that.' },
    { q: 'Is there really only one way to split a number?', a: 'Yes, apart from the order. This is the reason why 1 is not called a prime: otherwise you could add as many ones as you like.' },
  ],
  related: ['is-it-a-prime-number', 'greatest-common-divisor'],
}
