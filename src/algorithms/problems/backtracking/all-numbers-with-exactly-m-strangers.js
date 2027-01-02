const big = (n) => n.toLocaleString('en-US')
const isPrime = (p) => { for (let q = 2; q * q <= p; q++) if (p % q === 0) return false; return p > 1 }
const splitUp = (m) => { const divisors = []; for (let d = 1; d <= m; d++) if (m % d === 0) divisors.push(d); return { divisors, primes: divisors.map((d) => d + 1).filter(isPrime) } }
const strangersOf = (n) => { let left = n; for (let p = 2, rest = n; rest > 1; p++) if (rest % p === 0) { left -= left / p; while (rest % p === 0) rest /= p } return left }
const few = (xs, most = 3) => (xs.length <= most ? xs.join(', ') : `${xs.slice(0, most - 1).join(', ')} … ${xs.at(-1)}`)
const POWERS = ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹']
const SUMS = { type: 'map', label: 'how the strangers come about' }

// What the two quick ways share: all divisors of m, and the primes that are one above a divisor
const SPLIT = {
  python: `
from math import isqrt


def divisors_and_primes(m):
    root = isqrt(m + 1)
    sieve = bytearray([1]) * (root + 1)
    small = []                          # all primes up to the root
    for q in range(2, root + 1):
        if sieve[q]:
            small.append(q)
            sieve[q * q::q] = bytes(len(range(q * q, root + 1, q)))

    def is_prime(p):
        for q in small:
            if q * q > p:
                break
            if p % q == 0:
                return False
        return p > 1

    low = [d for d in range(1, isqrt(m) + 1) if m % d == 0]
    divisors = sorted(set(low + [m // d for d in low]))
    return divisors, [d + 1 for d in divisors if is_prime(d + 1)]
`,
  js: `
function divisorsAndPrimes(m) {
  const small = [];                     // all primes up to the root
  const crossed = new Uint8Array(Math.floor(Math.sqrt(m + 1)) + 1);
  for (let q = 2; q < crossed.length; q++) {
    if (crossed[q]) continue;
    small.push(q);
    for (let x = q * q; x < crossed.length; x += q) crossed[x] = 1;
  }

  function isPrime(p) {
    for (const q of small) {
      if (q * q > p) break;
      if (p % q === 0) return false;
    }
    return p > 1;
  }

  const divisors = [];
  for (let d = 1; d * d <= m; d++) {
    if (m % d !== 0) continue;
    divisors.push(d);
    if (d * d < m) divisors.push(m / d);
  }
  divisors.sort((a, b) => a - b);
  return [divisors, divisors.map((d) => d + 1).filter(isPrime)];
}
`,
  java: `
  static int[] small = new int[80000];   // all primes up to the root
  static int many;

  static boolean isPrime(long p) {
    for (int i = 0; i < many && (long) small[i] * small[i] <= p; i++) {
      if (p % small[i] == 0) return false;
    }
    return p > 1;
  }

  static long[] divisorsOf(long m) {
    List<Long> divisors = new ArrayList<>();
    for (long d = 1; d * d <= m; d++) {
      if (m % d != 0) continue;
      divisors.add(d);
      if (d * d < m) divisors.add(m / d);
    }
    Collections.sort(divisors);
    return divisors.stream().mapToLong(d -> d).toArray();
  }

  static long[] primesBeside(long m, long[] divisors) {
    boolean[] crossed = new boolean[(int) Math.sqrt(m + 1) + 1];
    many = 0;
    for (int q = 2; q < crossed.length; q++) {
      if (crossed[q]) continue;
      small[many++] = q;
      for (long x = (long) q * q; x < crossed.length; x += q) crossed[(int) x] = true;
    }
    return Arrays.stream(divisors).map(d -> d + 1).filter(p -> isPrime(p)).toArray();
  }
`,
  cpp: `
vector<long long> divisors, primes;

void findDivisorsAndPrimes(long long m) {
  vector<int> small;                    // all primes up to the root
  vector<char> crossed((int)sqrt((double)(m + 1)) + 1);
  for (long long q = 2; q < (long long)crossed.size(); q++) {
    if (crossed[q]) continue;
    small.push_back(q);
    for (long long x = q * q; x < (long long)crossed.size(); x += q) crossed[x] = 1;
  }
  divisors.clear();
  for (long long d = 1; d * d <= m; d++) {
    if (m % d != 0) continue;
    divisors.push_back(d);
    if (d * d < m) divisors.push_back(m / d);
  }
  sort(divisors.begin(), divisors.end());
  primes.clear();
  for (long long d : divisors) {
    bool prime = true;
    for (int q : small) {
      if ((long long)q * q > d + 1) break;
      if ((d + 1) % q == 0) { prime = false; break; }
    }
    if (prime) primes.push_back(d + 1);
  }
}
`,
}

export default {
  rank: 18023,
  title: 'All numbers with exactly m strangers',
  known: ["Euler's totient function"],
  also: ['inverse totient', 'inverse of euler phi', 'phi(n) = m', 'coprime count', 'relatively prime'],
  level: 'very hard',
  sections: ['numbers', 'number-theory'],
  parts: { backtracking: 'combination-sum', numbers: 'divisors-and-gcd', 'number-theory': 'combinatorics' },
  tags: ['backtracking', 'primes', 'memoization', 'dynamic programming', 'maths'],
  topics: ['sieve'],
  about: 'Two numbers are strangers if only 1 divides both. Go back from the number of strangers to all numbers that have so many of them.',

  task: [
    'Two whole numbers are **strangers** if 1 is the only number that divides both. 4 and 9 are strangers, 4 and 6 are not, because 2 divides both of them.',
    'The strangers of `n` are looked for among the numbers from 1 to `n`. So 6 has two strangers, 1 and 5.',
    'For a given `m`, look at all `n` that have exactly `m` strangers. Return three numbers: how many such `n` there are, the smallest of them and the largest. If there is none, return `[0, 0, 0]`.',
  ],
  call: {
    name: 'withStrangers',
    takes: { m: { type: 'long', label: 'Number of strangers', min: 1, max: 1000000000000, most: 200 } },
    gives: 'long[]',
  },
  examples: [
    { in: { m: 20 }, out: [5, 25, 66], why: '25, 33, 44, 50 and 66 have exactly 20 strangers each. 21 is no prime, it has only 12, so it is not among them.' },
    { in: { m: 18 }, out: [4, 19, 54], why: 'The prime 19 has 18 strangers, all numbers below it. So do 27, 38 and 54.' },
    { in: { m: 15 }, out: [0, 0, 0], why: 'If x is a stranger of n, so is n - x. They come in pairs, so from n = 3 on their number is never odd.' },
  ],
  limits: [
    { is: 'm is at most 1,000,000,000,000', so: 'Numbers with m strangers can be more than six times as large as m. You can neither look at all of them nor keep a list with an entry for each.' },
    { is: 'The answer can count millions', so: 'For m = 996,323,328,000 there are 3,020,942 numbers. Whoever finds them one by one walks through 52 million branches.' },
  ],
  hints: [
    'A prime p has p - 1 strangers. What happens to the number of strangers when you multiply a number by a prime that was not in it yet? And when the prime was in it already?',
    'If the prime p is in n, then p - 1 divides m. So write down all divisors of m, add 1 to each, and keep the primes. Which of them can be in n together, and how often each?',
    'After some primes, only a part of m is left, and that part is a divisor of m again. Different choices often leave the same part. What would you have to note for each divisor, so that nothing is searched twice?',
  ],
  asks: {
    views: { numbers: { type: 'grid', label: 'the numbers from 1 to 25', look: 'table' } },
    *steps({ m }) {
      const rows = [0, 1, 2, 3, 4].map((i) => [1, 2, 3, 4, 5].map((j) => 5 * i + j)), fives = rows.map((_, i) => [i, 4])
      yield { say: `Wanted: every n with exactly ${m} strangers. Look at 25, and at the numbers from 1 to 25.`, numbers: { rows } }
      yield { say: '5 divides 10 and 25, so they are no strangers. The same is true for 5, 15, 20 and 25 itself.', numbers: { rows, tone: { bad: fives } } }
      yield { say: 'The other 20 numbers have nothing in common with 25 except 1. So 25 counts.', numbers: { rows, tone: { gone: fives, good: rows.flatMap((_, i) => [0, 1, 2, 3].map((j) => [i, j])) } } }
      yield { say: '33, 44, 50 and 66 have 20 strangers as well. That makes five numbers, from 25 to 66. Return 5, 25, 66.', numbers: { rows, tone: { good: [[4, 4]] } } }
    },
  },
  hidden: [
    { name: 'One stranger', in: { m: 1 }, breaks: 'Beginning with 2, or calling every odd m hopeless. 1 is a stranger of itself, so 1 and 2 have one stranger each.', catches: ['Says none for every odd number'] },
    { name: 'Even, and still none', in: { m: 14 }, breaks: 'Trusting that an even m always has an answer. 15 is no prime, and 7 is not one above any divisor.', catches: ['Takes every divisor plus one'] },
    { name: 'A power of a prime', in: { m: 42 }, breaks: 'Using each prime once. 49 is 7 times 7: the first 7 brings 6, the second one 7, and 6 times 7 is 42.', catches: ['Uses each prime only once', 'Counts a second 7 like the first'] },
    { name: 'Many small primes', in: { m: 48 }, breaks: 'Stopping too early. 210 is 2 · 3 · 5 · 7 and has only 48 strangers, so the largest n is more than four times as large as m.', catches: ['Stops at twice m'] },
    { name: 'The same number twice', in: { m: 24 }, breaks: 'Choosing the primes in any order. 2 · 3 · 13 comes along in six orders, but it is one number.', catches: ['Finds the same number in every order'] },
    { name: 'The square of a prime looks like one', in: { m: 24 * 7 }, breaks: 'Ending the test for primes just before the root. 169 is 13 times 13, and 168 is m.', catches: ['Ends the prime test too early'] },
    { name: 'Eight factorial', in: { m: 40320 }, breaks: 'Small slips in a large search. There are 359 numbers, between 40,723 and 210,210.', catches: ['Uses each prime only once', 'Takes every divisor plus one', 'Stops at twice m'] },
    { name: 'One below a large prime', make: () => ({ m: 999999999988 }), want: () => [2, 999999999989, 1999999999978], breaks: 'Going through all n. Only two numbers have so many strangers, the largest prime below the limit and its double.', catches: ['every-number'] },
    { name: 'One below a large square', make: () => ({ m: 999966000288 }), want: () => [103, 999972735413, 4374851251470], breaks: 'A test for primes that ends one too early. m + 1 is 999,983 times 999,983, so it is no prime.', catches: ['every-number', 'Ends the prime test too early'] },
    { name: 'The largest m', make: () => ({ m: 1000000000000 }), want: () => [464, 1000062516001, 4510352343750], breaks: 'Numbers of 32 bits. All 464 numbers are larger than 1,000,000,000,000.', catches: ['every-number'] },
    { name: 'The most divisors', make: () => ({ m: 963761198400 }), want: () => [177994, 963763166701, 4638102368130], breaks: 'Searching prime by prime. This m has 6,720 divisors, no other up to the limit has more, and 1,601 primes to choose from.', catches: ['every-number', 'prime-by-prime'] },
    { name: 'The most answers', make: () => ({ m: 996323328000 }), want: () => [3020942, 996323328001, 6383356289310], breaks: 'Finding the numbers one by one. There are 3 million of them, at the ends of 52 million branches, in whatever order you take the primes.', catches: ['every-number', 'prime-by-prime'] },
  ],
  random: (r) => ({ m: r.chance(0.15) ? r.int(1, 120) : 2 * r.int(1, 100) }),
  worst: (n) => ({ m: 2 * n }),

  approaches: [
    {
      id: 'every-number',
      name: 'Count the strangers of every number',
      time: 'O(m · √m)', space: 'O(1)',
      growth: false,
      cost: 'The numbers to look at go up to 6.5 · m, and splitting one into its primes takes up to √n steps. For m = 1,000,000 that is some billion steps, for the largest m it would take decades.',
      idea: [
        'The strangers of n can be counted without trying each number. If 2 divides n, half of the numbers up to n drop out. If 3 divides n, a third of the others drops out, and so on for each prime in n. So begin with n and take away these parts.',
        'It remains to know where to stop. n is as large as possible, compared with its strangers, if it is made of the smallest primes: 2, 3, 5, 7 and so on. Each prime p brings at least p - 1 strangers as a factor, so only the first few fit into m. Their parts tell how much larger than m the number can be.',
      ],
      right: 'Say n has k different primes. Then m is at least (2 - 1)(3 - 1)(5 - 1)… with k factors, which limits k. And n is m times p/(p - 1) for each of its primes. This is largest for the smallest primes, so no n behind the end can have only m strangers. Everything before it is looked at.',
      use: 'For small m, and to check the quicker ways.',
      views: { line: { type: 'line', label: 'numbers with the right count' }, sums: SUMS },
      *steps({ m }) {
        let end = m, product = 1
        const used = []
        for (let p = 2; product * (p - 1) <= m; p++) if (isPrime(p)) { product *= p - 1; end = Math.floor((end * p) / (p - 1)) + 1; used.push(p) }
        const line = (points, now = []) => ({ from: 0, to: end, points, tone: { good: points, now } })
        yield { at: 'end', say: `How far can n reach? ${used.join(' · ')} ${used.length > 1 ? 'have' : 'has'} at least ${product} ${product === 1 ? 'stranger' : 'strangers'}, a further prime does not fit. So n ends at ${end}.`, vars: { end }, line: line([]), sums: { pairs: [], tone: {} } }
        const found = []
        const explain = (n) => {
          const pairs = [[`from 1 to ${n}`, n]]
          let left = n
          for (let p = 2, rest = n; rest > 1; p++) if (rest % p === 0) { left -= left / p; pairs.push([`without the multiples of ${p}`, left]); while (rest % p === 0) rest /= p }
          return { left, sums: { pairs, tone: {} } }
        }
        const shown = new Set([Math.min(end, m + 1), Math.min(end, m + 2)])
        for (let n = 1; n <= end; n++) {
          const fits = strangersOf(n) === m, { left, sums } = explain(n)
          if (fits) found.push(n)
          if (fits ? found.length <= 8 : shown.has(n)) yield { at: fits ? ['count', 'found'] : ['count'], say: `${n} has ${left} ${left === 1 ? 'stranger' : 'strangers'}${fits ? ', so it goes onto the list' : `, not ${m}`}.`, vars: { n }, line: line([...found], fits ? [n] : []), sums }
        }
        const answer = found.length ? [found.length, found[0], found.at(-1)] : [0, 0, 0]
        yield { at: 'answer', say: `All numbers up to ${end} are looked at. Return ${answer.join(', ')}.`, vars: {}, line: line(found), sums: { pairs: [], tone: {} } }
        return answer
      },
      code: {
        python: `
def strangers_of(n):
    left, rest, p = n, n, 2
    while p * p <= rest:
        if rest % p == 0:
            left -= left // p
            while rest % p == 0:
                rest //= p
        p += 1
    return left - left // rest if rest > 1 else left


def with_strangers(m):
    # no number behind end can have only m strangers
    end, product, p = m, 1, 2
    while product * (p - 1) <= m:
        if all(p % q for q in range(2, p)):
            product *= p - 1
            end = end * p // (p - 1) + 1                  #@ end
        p += 1

    count, smallest, largest = 0, 0, 0
    for n in range(1, end + 1):
        if strangers_of(n) == m:                          #@ count
            count += 1                                    #@ found
            smallest = smallest or n                      #@ found
            largest = n                                   #@ found
    return [count, smallest, largest]                     #@ answer
`,
        js: `
function strangersOf(n) {
  let left = n, rest = n;
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p !== 0) continue;
    left -= left / p;
    while (rest % p === 0) rest /= p;
  }
  return rest > 1 ? left - left / rest : left;
}

function isPrime(p) {
  for (let q = 2; q * q <= p; q++) {
    if (p % q === 0) return false;
  }
  return true;
}

function withStrangers(m) {
  // no number behind end can have only m strangers
  let end = m, product = 1;
  for (let p = 2; product * (p - 1) <= m; p++) {
    if (!isPrime(p)) continue;
    product *= p - 1;
    end = Math.floor((end * p) / (p - 1)) + 1;            //@ end
  }

  let count = 0, smallest = 0, largest = 0;
  for (let n = 1; n <= end; n++) {
    if (strangersOf(n) !== m) continue;                   //@ count
    count++;                                              //@ found
    if (count === 1) smallest = n;                        //@ found
    largest = n;                                          //@ found
  }
  return [count, smallest, largest];                      //@ answer
}
`,
        java: `
class Solution {
  static long strangersOf(long n) {
    long left = n, rest = n;
    for (long p = 2; p * p <= rest; p++) {
      if (rest % p != 0) continue;
      left -= left / p;
      while (rest % p == 0) rest /= p;
    }
    return rest > 1 ? left - left / rest : left;
  }

  static boolean isPrime(long p) {
    for (long q = 2; q * q <= p; q++) {
      if (p % q == 0) return false;
    }
    return true;
  }

  static long[] withStrangers(long m) {
    // no number behind end can have only m strangers
    long end = m, product = 1;
    for (long p = 2; product * (p - 1) <= m; p++) {
      if (!isPrime(p)) continue;
      product *= p - 1;
      end = end * p / (p - 1) + 1;                        //@ end
    }

    long count = 0, smallest = 0, largest = 0;
    for (long n = 1; n <= end; n++) {
      if (strangersOf(n) != m) continue;                  //@ count
      count++;                                            //@ found
      if (count == 1) smallest = n;                       //@ found
      largest = n;                                        //@ found
    }
    return new long[]{count, smallest, largest};          //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long strangersOf(long long n) {
  long long left = n, rest = n;
  for (long long p = 2; p * p <= rest; p++) {
    if (rest % p != 0) continue;
    left -= left / p;
    while (rest % p == 0) rest /= p;
  }
  return rest > 1 ? left - left / rest : left;
}

bool isPrime(long long p) {
  for (long long q = 2; q * q <= p; q++) {
    if (p % q == 0) return false;
  }
  return true;
}

vector<long long> withStrangers(long long m) {
  // no number behind end can have only m strangers
  long long end = m, product = 1;
  for (long long p = 2; product * (p - 1) <= m; p++) {
    if (!isPrime(p)) continue;
    product *= p - 1;
    end = end * p / (p - 1) + 1;                          //@ end
  }

  long long count = 0, smallest = 0, largest = 0;
  for (long long n = 1; n <= end; n++) {
    if (strangersOf(n) != m) continue;                    //@ count
    count++;                                              //@ found
    if (count == 1) smallest = n;                         //@ found
    largest = n;                                          //@ found
  }
  return {count, smallest, largest};                      //@ answer
}
`,
      },
    },
    {
      id: 'prime-by-prime',
      name: 'Break m into pieces, prime by prime',
      time: 'O(b · p)', space: 'O(d)',
      growth: false,
      cost: 'For b branches and p primes that fit: for m = 996,323,328,000 there are 52 million branches, and each of them goes through the rest of a list of 793 primes.',
      idea: [
        'Build n out of primes and watch its strangers. A prime p that is new in n multiplies their number by p - 1: from the numbers up to p times n, every p-th drops out. A prime that is in n already multiplies it by p, because nothing new drops out.',
        'So m is a product of such pieces, and for each prime p in n, p - 1 divides m. Take the divisors of m, add 1 to each, and keep those that are primes. No other prime can be in n.',
        'Now break m into pieces. Take a prime p, divide by p - 1, and go on with what is left and with larger primes only. Or take the same p again, if what is left can be divided by p. When only 1 is left, n is finished. When nothing fits any more, it was a dead end.',
      ],
      right: 'Every n is a product of primes in rising order, each with its number of repeats. Exactly one branch takes these primes in this order, so each n is found once and none is missed. And when 1 is left, all pieces together make m.',
      use: 'When you need the numbers themselves and there are not millions of them.',
      views: { tree: { type: 'tree', label: 'what is left of m, below it the prime taken' }, done: { type: 'set', label: 'finished numbers' } },
      *steps({ m }) {
        const { primes } = splitUp(m), cells = [m], kids = [[]], notes = {}, taken = {}, dead = [], good = [], found = [], HEAD = 18
        let shown = 0
        yield { at: 'primes', say: `${primes.length === 1 ? 'Only the prime 2 is' : `The primes ${few(primes, 8)} are`} one above a divisor of ${m}. No other prime can be in n.`, vars: {}, tree: { cells: [m], kids: [[]], root: 0, notes: {}, tone: { now: [0] } }, done: { cells: [] } }
        const waiting = []
        const search = (rest, i, n, id) => {
          if (rest === 1) { found.push(n); good.push(id) }
          const options = primes.slice(i).filter((p) => rest % (p - 1) === 0)
          if (rest > 1 && !options.length) dead.push(id)
          waiting.push({ id, rest, n, dead: rest > 1 && !options.length, size: cells.length, kept: { good: [...good], dead: [...dead], found: [...found] } })
          for (const p of options) {
            let left = rest / (p - 1), number = n * p
            for (;;) {
              const kid = cells.length
              cells.push(left); kids.push([]); kids[id].push(kid); taken[kid] = [p, number / n > p]; notes[kid] = `${p}${POWERS[Math.round(Math.log(number / n) / Math.log(p))] ?? '…'}`
              search(left, primes.indexOf(p) + 1, number, kid)
              if (left % p) break
              left /= p; number *= p
            }
          }
        }
        search(m, 0, 1, 0)
        // A large search is drawn as far as its first branches
        const room = Math.min(cells.length, HEAD), inside = (xs) => xs.filter((x) => x < room)
        const all = { cells: cells.slice(0, room), kids: kids.slice(0, room).map(inside), notes: Object.fromEntries(Object.entries(notes).filter(([x]) => +x < room)) }
        for (const e of waiting) {
          if (e.id === 0 && m > 1) continue
          if (shown++ >= HEAD || e.id >= HEAD) continue
          const upTo = (xs) => xs.filter((x) => x < e.size)
          const part = { cells: all.cells.slice(0, e.size), kids: all.kids.slice(0, e.size).map(upTo), root: 0, notes: Object.fromEntries(Object.entries(all.notes).filter(([x]) => +x < e.size)), tone: { now: [e.id], good: e.kept.good.filter((x) => x !== e.id), gone: e.kept.dead.filter((x) => x !== e.id) } }
          const [p, again] = taken[e.id] ?? []
          yield { at: [...(e.id ? [again ? 'again' : 'take'] : []), ...(e.rest === 1 ? ['found'] : [])], say: `${!e.id ? '' : again ? `Take ${p} once more, which uses up ${p}. ` : `Take ${p}, which uses up ${p - 1}. `}${e.rest === 1 ? `Only 1 is left, so ${e.n} is finished.` : `${e.rest} is left${e.dead ? ', and no larger prime fits. Dead end.' : '.'}`}`, vars: {}, tree: part, done: { cells: e.kept.found.slice(0, 12) } }
        }
        found.sort((a, b) => a - b)
        const rests = waiting.filter((e) => e.id && e.rest > 1).map((e) => e.rest), often = rests.filter((x) => rests.filter((y) => y === x).length > 1), twice = often.length ? Math.max(...often) : 0
        const answer = found.length ? [found.length, found[0], found.at(-1)] : [0, 0, 0]
        yield { at: 'answer', say: `Return ${answer.join(', ')}.${twice ? ` Note the rest ${twice}: it came up ${rests.filter((x) => x === twice).length} times, and was searched anew each time.` : ''}`, vars: {}, tree: { ...all, root: 0, tone: { good: inside(good), gone: inside(dead).filter((x) => cells[x] !== twice), pair: twice ? all.cells.flatMap((x, i) => (x === twice ? [i] : [])) : [] } }, done: { cells: found.slice(0, 12) } }
        return answer
      },
      code: {
        python: `${SPLIT.python}

def with_strangers(m):
    primes = divisors_and_primes(m)[1]                    #@ primes
    count, smallest, largest = 0, 0, 0

    # n has used up m except for rest. Only primes from place i on may follow
    def search(rest, i, n):
        nonlocal count, smallest, largest
        if rest == 1:
            count += 1                                    #@ found
            smallest = n if count == 1 else min(smallest, n)
            largest = max(largest, n)
        for j in range(i, len(primes)):
            p = primes[j]
            if rest % (p - 1) != 0:
                continue
            left, number = rest // (p - 1), n * p
            search(left, j + 1, number)                   #@ take
            while left % p == 0:
                left, number = left // p, number * p
                search(left, j + 1, number)               #@ again

    search(m, 0, 1)
    return [count, smallest, largest]                     #@ answer
`,
        js: `${SPLIT.js}
function withStrangers(m) {
  const primes = divisorsAndPrimes(m)[1];                 //@ primes
  let count = 0, smallest = 0, largest = 0;

  // n has used up m except for rest. Only primes from place i on may follow
  function search(rest, i, n) {
    if (rest === 1) {
      count++;                                            //@ found
      if (count === 1 || n < smallest) smallest = n;
      if (n > largest) largest = n;
    }
    for (let j = i; j < primes.length; j++) {
      const p = primes[j];
      if (rest % (p - 1) !== 0) continue;
      let left = rest / (p - 1), number = n * p;
      search(left, j + 1, number);                        //@ take
      while (left % p === 0) {
        left /= p;
        number *= p;
        search(left, j + 1, number);                      //@ again
      }
    }
  }

  search(m, 0, 1);
  return [count, smallest, largest];                      //@ answer
}
`,
        java: `
import java.util.*;

class Solution {${SPLIT.java}
  static long[] primes;
  static long count, smallest, largest;

  // n has used up m except for rest. Only primes from place i on may follow
  static void search(long rest, int i, long n) {
    if (rest == 1) {
      count++;                                            //@ found
      if (count == 1 || n < smallest) smallest = n;
      if (n > largest) largest = n;
    }
    for (int j = i; j < primes.length; j++) {
      long p = primes[j];
      if (rest % (p - 1) != 0) continue;
      long left = rest / (p - 1), number = n * p;
      search(left, j + 1, number);                        //@ take
      while (left % p == 0) {
        left /= p;
        number *= p;
        search(left, j + 1, number);                      //@ again
      }
    }
  }

  static long[] withStrangers(long m) {
    primes = primesBeside(m, divisorsOf(m));              //@ primes
    count = smallest = largest = 0;
    search(m, 0, 1);
    return new long[]{count, smallest, largest};          //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;
${SPLIT.cpp}
long long found, smallest, largest;

// n has used up m except for rest. Only primes from place i on may follow
void search(long long rest, int i, long long n) {
  if (rest == 1) {
    found++;                                              //@ found
    if (found == 1 || n < smallest) smallest = n;
    if (n > largest) largest = n;
  }
  for (int j = i; j < (int)primes.size(); j++) {
    long long p = primes[j];
    if (rest % (p - 1) != 0) continue;
    long long left = rest / (p - 1), number = n * p;
    search(left, j + 1, number);                          //@ take
    while (left % p == 0) {
      left /= p;
      number *= p;
      search(left, j + 1, number);                        //@ again
    }
  }
}

vector<long long> withStrangers(long long m) {
  findDivisorsAndPrimes(m);                               //@ primes
  found = smallest = largest = 0;
  search(m, 0, 1);
  return {found, smallest, largest};                      //@ answer
}
`,
      },
    },
    {
      id: 'note-for-each-divisor',
      name: 'One note for each divisor of m',
      time: 'O(√m + p · d)', space: 'O(√m + d)',
      growth: false,
      cost: 'For d divisors and p primes that fit. The m with the most divisors has 6,720 of them and 1,601 primes. That makes 11 million pairs to look at, whether nine numbers come out or 3 million.',
      idea: [
        'The search asks the same question again and again: which numbers have exactly 10 strangers, if only these primes may be used? It does not matter how the 10 was left over. So ask it once for each divisor d of m and note the answer. Three figures are enough: how many numbers, the smallest and the largest.',
        'Begin with no primes at all. Then there is only the number 1, and it has one stranger. Now allow the primes one after the other. If p joins, a number with d strangers becomes one with d · (p - 1) strangers, and a further p multiplies that by p.',
        'So each note gets the numbers that contain p on top of those without it. Go through the divisors from large to small: then the smaller notes still tell about numbers without p, and no prime is used twice by mistake. At the end the note of m is the answer.',
      ],
      right: 'After a prime p, the note of d has to hold all numbers with d strangers that are made of the primes so far. Such a number either has no p, then it was counted before. Or it has p some k times. Take these away, and what is left has d / ((p - 1) · p · … · p) strangers and no p, so it stands in a smaller note that has not been changed yet. Each number is added for exactly one k. Smallest and largest keep their order when both are multiplied by the same number.',
      use: 'When you only need to know how many, the smallest, the largest or the sum. Different ways to the same rest are then one case.',
      views: { notes: { type: 'map', label: 'strangers, and the numbers with so many' } },
      *steps({ m }) {
        const { divisors, primes } = splitUp(m), lists = new Map(divisors.map((d) => [d, []])), many = divisors.length > 9
        lists.set(1, [1])
        const view = (now = [], tone = {}) => {
          const keys = divisors.filter((d) => !many || d === m || lists.get(d).length).filter((d, i) => i < 11 || d === m)
          return { notes: { pairs: keys.map((d) => [d, few([...lists.get(d)].sort((a, b) => a - b), 5) || 'none']), tone: Object.fromEntries(Object.entries({ now, ...tone }).map(([k, ids]) => [k, ids.filter((d) => keys.includes(d))])) } }
        }
        yield { at: 'begin', say: `${m} has ${divisors.length} ${divisors.length === 1 ? 'divisor' : 'divisors'}, and each gets a note. Without any prime there is only the number 1, with one stranger.`, vars: {}, ...view([1]) }
        let shown = 0
        for (const p of primes) {
          const most = m / (p - 1), changes = []
          for (const d of [...divisors].reverse()) {
            if (most % d) continue
            const goal = d * (p - 1), from = [], fresh = []
            let left = d, number = p
            for (;;) {
              if (lists.get(left).length) { from.push([left, number]); fresh.push(...lists.get(left).map((n) => n * number)) }
              if (left % p) break
              left /= p; number *= p
            }
            if (fresh.length) changes.push({ goal, from, fresh })
          }
          if (p === 2) {
            for (const { goal, fresh } of changes) lists.get(goal).push(...fresh)
            if (shown++ < 30) yield { at: ['prime', 'join'], say: `The prime 2 uses up 1, each further one 2. So ${few(changes.map((c) => c.goal).reverse(), 5)} ${changes.length === 1 ? 'gets' : 'get'} ${few(changes.flatMap((c) => c.fresh).reverse(), 6)}.`, vars: { p }, ...view(changes.map((c) => c.goal)) }
            continue
          }
          for (const [k, { goal, from, fresh }] of changes.entries()) {
            lists.get(goal).push(...fresh)
            const [left, number] = from[0]
            if (shown++ < 30) yield { at: k ? 'join' : ['prime', 'join'], say: `${k ? '' : `The prime ${p} uses up ${p - 1}. `}${from.length === 1 ? `${goal} is ${number === p ? p - 1 : goal / left} · ${left}, so multiply the numbers at ${left} by ${number}` : `For ${goal}, multiply the numbers at ${from.map((f) => `${f[0]} by ${f[1]}`).join(', those at ')}`}: ${few(fresh.sort((a, b) => a - b), 4)}.`, vars: { p }, ...view([goal], { pair: from.map((f) => f[0]).filter((x) => x !== goal) }) }
          }
          if (!changes.length && shown++ < 30) yield { at: 'prime', say: `The prime ${p} uses up ${p - 1}. Nothing is noted yet for what would be left.`, vars: { p }, ...view() }
        }
        const found = lists.get(m).sort((a, b) => a - b), answer = found.length ? [found.length, found[0], found.at(-1)] : [0, 0, 0]
        yield { at: 'answer', say: `All primes are used. The note of ${m} ${found.length ? `holds ${found.length} ${found.length === 1 ? 'number' : 'numbers'}` : 'is empty'}. Return ${answer.join(', ')}.`, vars: {}, ...view([], { good: [m] }) }
        return answer
      },
      code: {
        python: `${SPLIT.python}

def with_strangers(m):
    divisors, primes = divisors_and_primes(m)
    count = {d: 0 for d in divisors}
    smallest = {d: 0 for d in divisors}
    largest = {d: 0 for d in divisors}
    count[1] = smallest[1] = largest[1] = 1               #@ begin

    for p in primes:
        most = m // (p - 1)                               #@ prime
        for d in reversed(divisors):
            if most % d != 0:
                continue
            goal, left, number = d * (p - 1), d, p
            while True:
                if count[left]:
                    low, high = smallest[left] * number, largest[left] * number
                    if count[goal] == 0 or low < smallest[goal]:
                        smallest[goal] = low
                    largest[goal] = max(largest[goal], high)
                    count[goal] += count[left]            #@ join
                if left % p != 0:
                    break
                left, number = left // p, number * p
    return [count[m], smallest[m], largest[m]]            #@ answer
`,
        js: `${SPLIT.js}
function withStrangers(m) {
  const [divisors, primes] = divisorsAndPrimes(m);
  const place = new Map(divisors.map((d, i) => [d, i]));
  const count = new Array(divisors.length).fill(0);
  const smallest = new Array(divisors.length).fill(0);
  const largest = new Array(divisors.length).fill(0);
  count[0] = smallest[0] = largest[0] = 1;                //@ begin

  for (const p of primes) {
    const most = m / (p - 1);                             //@ prime
    for (let i = divisors.length - 1; i >= 0; i--) {
      if (most % divisors[i] !== 0) continue;
      const goal = place.get(divisors[i] * (p - 1));
      let left = divisors[i], number = p;
      while (true) {
        const from = place.get(left);
        if (count[from] > 0) {
          const low = smallest[from] * number;
          const high = largest[from] * number;
          if (count[goal] === 0 || low < smallest[goal]) smallest[goal] = low;
          if (high > largest[goal]) largest[goal] = high;
          count[goal] += count[from];                     //@ join
        }
        if (left % p !== 0) break;
        left /= p;
        number *= p;
      }
    }
  }
  const last = divisors.length - 1;
  return [count[last], smallest[last], largest[last]];    //@ answer
}
`,
        java: `
import java.util.*;

class Solution {${SPLIT.java}
  static long[] withStrangers(long m) {
    long[] divisors = divisorsOf(m), primes = primesBeside(m, divisors);
    int size = divisors.length;
    long[] count = new long[size], smallest = new long[size], largest = new long[size];
    count[0] = smallest[0] = largest[0] = 1;              //@ begin

    for (long p : primes) {
      long most = m / (p - 1);                            //@ prime
      for (int i = size - 1; i >= 0; i--) {
        if (most % divisors[i] != 0) continue;
        int goal = Arrays.binarySearch(divisors, divisors[i] * (p - 1));
        long left = divisors[i], number = p;
        while (true) {
          int from = Arrays.binarySearch(divisors, left);
          if (count[from] > 0) {
            long low = smallest[from] * number, high = largest[from] * number;
            if (count[goal] == 0 || low < smallest[goal]) smallest[goal] = low;
            if (high > largest[goal]) largest[goal] = high;
            count[goal] += count[from];                   //@ join
          }
          if (left % p != 0) break;
          left /= p;
          number *= p;
        }
      }
    }
    return new long[]{count[size - 1], smallest[size - 1], largest[size - 1]};   //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;
${SPLIT.cpp}
int placeOf(long long d) {
  return lower_bound(divisors.begin(), divisors.end(), d) - divisors.begin();
}

vector<long long> withStrangers(long long m) {
  findDivisorsAndPrimes(m);
  int size = divisors.size();
  vector<long long> found(size), smallest(size), largest(size);
  found[0] = smallest[0] = largest[0] = 1;                //@ begin

  for (long long p : primes) {
    long long most = m / (p - 1);                         //@ prime
    for (int i = size - 1; i >= 0; i--) {
      if (most % divisors[i] != 0) continue;
      int goal = placeOf(divisors[i] * (p - 1));
      long long left = divisors[i], number = p;
      while (true) {
        int at = placeOf(left);
        if (found[at] > 0) {
          long long low = smallest[at] * number, high = largest[at] * number;
          if (found[goal] == 0 || low < smallest[goal]) smallest[goal] = low;
          if (high > largest[goal]) largest[goal] = high;
          found[goal] += found[at];                       //@ join
        }
        if (left % p != 0) break;
        left /= p;
        number *= p;
      }
    }
  }
  return {found[size - 1], smallest[size - 1], largest[size - 1]};   //@ answer
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Uses each prime only once', { once: true }],
      ['Takes every divisor plus one', { prime: 'true' }],
      ['Counts a second 7 like the first', { again: 'p - 1' }],
      ['Finds the same number in every order', { order: true }],
      ['Ends the prime test too early', { root: '<' }],
      ['Says none for every odd number', { odd: true, why: 'Only 1 and 2 have an odd number of strangers, one each. So m = 1 is the one input that shows it.' }],
    ].map(([name, { once, prime, again = 'p', order, root = '<=', odd, why }]) => ({
      name,
      ...(why && { why }),
      js: `
function isPrime(p) {
  for (let q = 2; q * q ${root} p; q++) {
    if (p % q === 0) return false;
  }
  return true;
}

function withStrangers(m) {
${odd ? '  if (m % 2 === 1) return [0, 0, 0];\n' : ''}  const primes = [];
  for (let d = 1; d * d <= m; d++) {
    if (m % d !== 0) continue;
    for (const p of d * d < m ? [d + 1, m / d + 1] : [d + 1]) {
      if (${prime ?? 'isPrime(p)'}) primes.push(p);
    }
  }
  primes.sort((a, b) => b - a);
  let count = 0, smallest = 0, largest = 0;
${order ? '  const taken = [];\n' : ''}  function search(rest, i, n) {
    if (rest === 1) {
      count++;
      if (count === 1 || n < smallest) smallest = n;
      if (n > largest) largest = n;
    }
    for (let j = i; j < primes.length; j++) {
      const p = primes[j];
      if (${order ? 'taken.includes(p) || ' : ''}rest % (p - 1) !== 0) continue;
      let left = rest / (p - 1), number = n * p;
${order ? '      taken.push(p);\n' : ''}      search(left, ${order ? '0' : 'j + 1'}, number);
${once ? '' : `      while (p > 2 && left % (${again}) === 0 || p === 2 && left % 2 === 0) {
        left /= p > 2 ? ${again} : 2;
        number *= p;
        search(left, ${order ? '0' : 'j + 1'}, number);
      }
`}${order ? '      taken.pop();\n' : ''}    }
  }
  search(m, 0, 1);
  return [count, smallest, largest];
}
`,
    })),
    {
      name: 'Stops at twice m',
      js: `
function strangersOf(n) {
  let left = n, rest = n;
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p !== 0) continue;
    left -= left / p;
    while (rest % p === 0) rest /= p;
  }
  return rest > 1 ? left - left / rest : left;
}

function withStrangers(m) {
  let count = 0, smallest = 0, largest = 0;
  for (let n = 1; n <= 2 * m; n++) {
    if (strangersOf(n) !== m) continue;
    count++;
    if (count === 1) smallest = n;
    largest = n;
  }
  return [count, smallest, largest];
}
`,
    },
  ],
  mistakes: [
    { title: 'Using each prime only once', text: 'A prime may be in n several times. The first time it brings p - 1, every further time p. Leave that out and 9, 25 or 44 are never found.', wrong: 'Uses each prime only once', shows: { m: 6 } },
    { title: 'Forgetting to test for primes', text: 'One above a divisor is only a candidate. 21 is one above 20, but 21 is 3 times 7 and has 12 strangers.', wrong: 'Takes every divisor plus one', shows: { m: 8 } },
    { title: 'Stopping too early', text: 'The numbers with m strangers do not all lie close above m. With many small primes n gets far larger, and the factor grows slowly without any limit.', wrong: 'Stops at twice m', shows: { m: 4 } },
    { title: 'Finding one number several times', text: '3 · 11 and 11 · 3 are the same number. Go through the primes in one fixed order, and allow only later ones after each choice.', wrong: 'Finds the same number in every order', shows: { m: 12 } },
  ],
  questions: [
    { q: 'Why does a new prime multiply the number of strangers by p - 1?', a: 'Say n has s strangers, and p is not in n. Among the numbers up to p · n there are p · s without a common divisor with n, s in each stretch of length n. Every p-th of them is a multiple of p and drops out, which are s numbers. So (p - 1) · s are left. If p is in n already, nothing more drops out, and it stays p · s.' },
    { q: 'Would it help to begin with the largest prime?', a: 'The loops get much shorter, because after a large prime little of m is left, and hardly any other prime fits. In a fast language that may even be enough. But the number of branches stays the same: every n is the end of one of them, and there can be millions.' },
    { q: 'Why is the order of the divisors important in the last way?', a: 'When p joins, the note of d uses notes of smaller divisors. They must not contain p yet, or a prime would be added twice: once as the first one, and once more by a note that already has it. From large to small, every note is read before it is changed.' },
    { q: 'Is there an m with exactly one number?', a: 'Nobody has ever found one. It is an old guess that there is none, and it has been checked for enormous numbers, but it is not proven.' },
    { q: 'How can I get all the numbers instead of three figures?', a: 'Use the search, but ask the notes first. If the note says that a rest leads to nothing with the primes that are left, do not go there. Then every branch ends with a number, and the work is as long as the list.' },
  ],
  related: ['totient-of-every-number', 'fraction-as-a-sum-of-few-unit-fractions', 'numbers-that-add-up-to-a-target'],
}
