const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { while (n > 2 && !isPrime(n)) n--; return Math.max(n, 1) }

export default {
  rank: 381,
  title: 'All divisors of a number',
  also: ['find all factors of a number', 'factors of n', 'print all divisors'],
  level: 'easy',
  sections: ['number-theory'],
  tags: ['maths', 'remainders', 'primes'],
  topics: ['sieve'],
  about: 'List all numbers that divide n without a rest, in rising order, also when n has 13 digits.',

  task: [
    'For a concert `n` chairs are set up in rows of the same length. All chairs have to be used, and no row may be shorter than the others. With 6 chairs a row can have 1, 2, 3 or 6 of them. With 4 in a row two chairs would be left over.',
    'You get the number `n`. Return all possible lengths of a row, from the smallest to the largest. These are the divisors of `n`: the numbers that divide it without a rest.',
  ],
  call: {
    name: 'allDivisors',
    takes: { n: { type: 'long', label: 'Number of chairs', min: 1, max: 1000000000000, most: 400 } },
    gives: 'long[]',
  },
  examples: [
    { in: { n: 100 }, out: [1, 2, 4, 5, 10, 20, 25, 50, 100], why: '9 lengths work. The 10 stands in the list once, although ten rows of ten use it twice.' },
    { in: { n: 28 }, out: [1, 2, 4, 7, 14, 28], why: 'One long row, 28 rows with one chair, and everything in between that comes out even.' },
    { in: { n: 13 }, out: [1, 13], why: '13 is prime, so there is only one long row or 13 single chairs.' },
    { in: { n: 1 }, out: [1], why: 'One chair, one row. Here 1 and n are the same number.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000', so: 'Trying every length would be a trillion divisions. The root is only a million.' },
    { is: 'n can be larger than 32 bits allow', so: 'In Java and C++ the divisors and the product `d * d` need 64 bits.', met: ({ n }) => n > 4294967295 },
  ],
  hints: [
    'If 4 divides 100, which other divisor do you know at the same moment, without trying anything?',
    'Every divisor has such a partner. How large can the smaller one of the two be at most?',
    'Collect the small ones and the large ones in two lists. In which order do the large ones turn up, and what about a number that is its own partner?',
  ],
  asks: {
    views: { rows: { type: 'grid', label: 'ways to set up 100 chairs' } },
    *steps() {
      const all = [[1, 100], [4, 25], [20, 5], [10, 10], [7, 14]]
      const draw = (say, n, tone) => ({ say, vars: { n: 100 }, rows: { rows: all.slice(0, n), top: ['length', 'rows'], tone } })
      yield draw('There are 100 chairs. All of them in one column: rows with a length of 1, and 100 rows.', 1, { now: [[0, 0]] })
      yield draw('Rows of 4 work out as well. That makes 25 rows, and no chair is left over.', 2, { now: [[1, 0]] })
      yield draw('Rows of 20 are something else than 20 rows. Only the length counts, so 20 is a new entry.', 3, { now: [[2, 0]] })
      yield draw('Rows of 10 give 10 rows. The length 10 is still named only once.', 4, { now: [[3, 0]] })
      yield draw('Rows of 7 do not work: after 14 rows 2 chairs are left over. So 7 is not in the list.', 5, { bad: [[4, 0], [4, 1]] })
      yield draw('Return all lengths that work, in rising order: 1, 2, 4, 5, 10, 20, 25, 50, 100.', 4, { good: range(0, 4).map((r) => [r, 0]) })
    },
  },
  cases: [
    { name: 'The smallest prime', in: { n: 2 } },
    { name: 'A small square', in: { n: 9 } },
    { name: 'Two neighbours multiplied', in: { n: 342 } },
    { name: 'Square of a prime', in: { n: 10201 } },
    { name: 'A power of two', in: { n: 65536 } },
    { name: 'Very many divisors', in: { n: 720720 } },
    { name: 'A prime near a million', in: { n: 999983 } },
  ],
  large: [1000000, 963761198400, 1000000000000],
  random: (r, n) => ({ n: n ?? (r.chance(0.3) ? r.int(1, 20) ** 2 : r.int(1, 400)) }),
  worst: (n) => ({ n: primeUpTo(n) }),

  approaches: [
    {
      id: 'every-length',
      name: 'Try every number up to n',
      time: 'O(n)', space: 'O(1)',
      cost: 'One division for each number from 1 to n. For a trillion that takes half an hour or more.',
      idea: ['Take each number from 1 to `n` and divide. If nothing remains, write it down. The numbers come in rising order, so the list is sorted by itself.'],
      right: 'A divisor of `n` cannot be larger than `n`, and it cannot be smaller than 1. Every number in between is tried, so none can be missing, and none is tried twice.',
      use: 'For numbers up to some millions, when two lines of code are enough.',
      views: { found: { type: 'set', label: 'divisors so far' } },
      *steps({ n }) {
        const found = []
        const draw = (at, say, d, rest, tone) => ({ at, say, vars: { n, ...(d && { d }), ...(rest !== null && { rest }) }, found: { cells: found, tone } })
        for (let d = 1; d <= n; d++) {
          if (n % d === 0) {
            found.push(d)
            yield draw(['try', 'add'], `${n} / ${d} is ${n / d} without a rest. Write down ${d}.`, d, 0, { now: [d] })
            continue
          }
          const first = d
          while (n % (d + 1)) d++
          yield draw('try', first === d ? `${n} / ${d} leaves a rest of ${n % d}, so ${d} is no divisor.` : `None of the numbers from ${first} to ${d} fits. Each of them costs a division all the same.`, d, n % d, {})
        }
        yield draw('end', `${n} itself was the last one. ${found.length === 1 ? 'There is 1 divisor' : `There are ${found.length} divisors`}.`, 0, null, { good: found })
        return found
      },
      code: {
        python: `
def all_divisors(n):
    found = []
    for d in range(1, n + 1):
        if n % d == 0:                   #@ try
            found.append(d)              #@ add
    return found                         #@ end
`,
        js: `
function allDivisors(n) {
  const found = [];
  for (let d = 1; d <= n; d++) {
    if (n % d === 0) {                   //@ try
      found.push(d);                     //@ add
    }
  }
  return found;                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] allDivisors(long n) {
    List<Long> found = new ArrayList<>();
    for (long d = 1; d <= n; d++) {
      if (n % d == 0) {                  //@ try
        found.add(d);                    //@ add
      }
    }
    return found.stream().mapToLong(d -> d).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> allDivisors(long long n) {
  vector<long long> found;
  for (long long d = 1; d <= n; d++) {
    if (n % d == 0) {                    //@ try
      found.push_back(d);                //@ add
    }
  }
  return found;                          //@ end
}
`,
      },
    },
    {
      id: 'pairs-up-to-the-root',
      name: 'Find them in pairs, up to the root',
      time: 'O(√n)', space: 'O(1)',
      cost: 'One division for each number up to the root of n. For a trillion that is a million, done in well under a second.',
      idea: [
        'Divisors come in pairs: if rows of 4 work, there are 25 of them, and rows of 25 work as well. So each number that fits gives you a second one, `n / d`, for nothing.',
        'The smaller one of a pair is never above the root of `n`. So stop when `d * d` is larger than `n`. The small ones turn up in rising order, their partners in falling order. Keep two lists and turn the second one around at the end.',
      ],
      right: 'If both numbers of a pair were larger than the root, their product would be larger than `n`. So every pair has one that is at most the root, and this one is tried. The partner is found with it. Only for a square number the root is its own partner, and then it is written down once.',
      use: 'The usual way. It is short, needs no primes and is fast enough up to about a quadrillion.',
      views: { pairs: { type: 'grid', label: 'each divisor above its partner' } },
      *steps({ n }) {
        const small = [], large = []
        let d = 1
        const draw = (at, say, tone, vars = { n, d }) => ({ at, say, vars, pairs: { rows: [small, small.map((x) => (x * x === n ? '' : n / x))], left: ['d', 'n / d'], tone } })
        for (; d * d <= n; d++) {
          if (n % d) { yield draw(['try', 'rest'], `${d} · ${d} is ${d * d}, not above ${n}, so ${d} has to be tried. It leaves a rest of ${n % d}.`, {}); continue }
          small.push(d)
          if (d * d === n) { yield draw(['try', 'small'], `${d} · ${d} is exactly ${n}. ${d} is its own partner, so write it down only once.`, { now: [[0, small.length - 1]] }); continue }
          large.push(n / d)
          yield draw(['small', 'large'], `${d} divides ${n}. That gives two divisors at once: ${d} and ${n / d}.`, { now: [[0, small.length - 1]], pair: [[1, small.length - 1]] })
        }
        const out = [...small, ...large.toReversed()]
        yield draw('end', `${d} · ${d} is ${d * d}, above ${n}. Every larger divisor has a partner below ${d}, so none is missing. Upper row forwards, lower one backwards: ${out.length} divisor${out.length === 1 ? '' : 's'}.`, { good: [...small.map((_, i) => [0, i]), ...large.map((_, i) => [1, i])] })
        return out
      },
      code: {
        python: `
def all_divisors(n):
    small, large = [], []
    d = 1
    while d * d <= n:                    #@ try
        if n % d == 0: #@ rest
            small.append(d)              #@ small
            if d * d != n:
                large.append(n // d)     #@ large
        d += 1
    return small + large[::-1]           #@ end
`,
        js: `
function allDivisors(n) {
  const small = [], large = [];
  for (let d = 1; d * d <= n; d++) {     //@ try
    if (n % d === 0) { //@ rest
      small.push(d);                     //@ small
      if (d * d !== n) large.push(n / d);   //@ large
    }
  }
  return [...small, ...large.reverse()];   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] allDivisors(long n) {
    List<Long> small = new ArrayList<>(), large = new ArrayList<>();
    for (long d = 1; d * d <= n; d++) {  //@ try
      if (n % d == 0) { //@ rest
        small.add(d);                    //@ small
        if (d * d != n) large.add(n / d);   //@ large
      }
    }
    Collections.reverse(large);          //@ end
    small.addAll(large);                 //@ end
    return small.stream().mapToLong(d -> d).toArray();
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<long long> allDivisors(long long n) {
  vector<long long> small, large;
  for (long long d = 1; d * d <= n; d++) {   //@ try
    if (n % d == 0) { //@ rest
      small.push_back(d);                //@ small
      if (d * d != n) large.push_back(n / d);   //@ large
    }
  }
  small.insert(small.end(), large.rbegin(), large.rend());   //@ end
  return small;
}
`,
      },
    },
    {
      id: 'build-from-primes',
      name: 'Build them from the primes',
      time: 'O(√n)', space: 'O(1)',
      cost: 'At worst √n divisions, when n is prime. Every prime that is found makes the rest smaller, and with it the root. For a trillion only the numbers 2 to 5 are tried.',
      idea: [
        '100 is 2 · 2 · 5 · 5. A divisor of 100 takes some of these primes: none, one or two of the twos, and none, one or two of the fives.',
        'So begin with the list `[1]`. When you find a prime, take all divisors you had before and multiply them by it. If the prime comes again, multiply the old ones by its square, and so on.',
        'To find the primes, divide by 2, 3, 4 and so on, until the square of the next number is above what is left of `n`. If more than 1 is left then, that is the last prime, so use it too. At the end sort the list.',
      ],
      right: 'A number can be split into primes in only one way. So a divisor of `n` can hold no other primes than `n` itself, and none more often. The list takes every possible choice exactly once: first without the new prime, then with one of it, then with two. Nothing is missing, and nothing is there twice.',
      use: 'When the primes of `n` are needed anyway, or when `n` has many small ones. It also tells you the number of divisors without listing them.',
      views: { found: { type: 'grid', label: 'divisors so far, each times the new prime' } },
      *steps({ n }) {
        const found = [1], first = n
        let rest = n, d = 2
        // Down stand the divisors that were there before the prime, to the right each one times its powers
        let old = [1], powers = [1]
        const column = (c, tone) => ({ [tone]: old.map((_, r) => [r, c]) })
        const table = (tone) => ({ rows: old.map((x) => powers.map((q) => x * q)), top: powers.map((q) => (q === 1 ? '' : `·${q}`)), tone })
        const draw = (at, say, tone, power) => ({ at, say, vars: { n: rest, d, ...(power && { power }) }, found: table(tone) })
        yield draw('begin', 'Each divisor is a product of some of the primes in the number. Without any prime it is the 1, so begin with that.', column(0, 'now'))
        for (; d * d <= rest; d++) {
          if (rest % d) { yield draw(['try', 'divides'], `${d} does not divide ${rest}. Nothing new comes in.`, {}); continue }
          old = [...found]; powers = [1]
          let power = 1
          while (rest % d === 0) {
            rest /= d
            power *= d
            const fresh = old.map((x) => x * power)
            found.push(...fresh); powers.push(power)
            yield draw('grow', `${d} divides ${rest * d}${power > d ? ' once more' : ''}, ${rest} is left. Multiply ${old.length === 1 ? 'the 1' : `the ${old.length} old ones on the left`} by ${power}: ${fresh.length === 1 ? '1 new divisor' : `${fresh.length} new divisors`}.`, { ...column(0, 'pair'), ...column(powers.length - 1, 'now') }, power)
          }
        }
        if (rest > 1) {
          old = [...found]; powers = [1, rest]
          found.push(...old.map((x) => x * rest))
          yield draw('last', `${d} · ${d} is above ${rest}, so ${rest} is the last prime. Multiply ${old.length === 1 ? 'the 1' : `the ${old.length} old ones on the left`} by it.`, { ...column(0, 'pair'), ...column(1, 'now') })
        }
        found.sort((a, b) => a - b)
        yield { at: 'end', say: `All primes of ${first} are used, in every mix. Sort the ${found.length === 1 ? 'list' : `${found.length} divisors`}, and the answer is ready.`, vars: {}, found: table({ good: old.flatMap((_, r) => powers.map((_, c) => [r, c])) }) }
        return found
      },
      code: {
        python: `
def all_divisors(n):
    found = [1]                          #@ begin
    d = 2
    while d * d <= n:                    #@ try
        old, power = list(found), 1
        while n % d == 0: #@ divides
            n //= d                      #@ grow
            power *= d                   #@ grow
            found += [x * power for x in old]   #@ grow
        d += 1
    if n > 1:
        found += [x * n for x in found]  #@ last
    return sorted(found)                 #@ end
`,
        js: `
function allDivisors(n) {
  const found = [1];                     //@ begin
  for (let d = 2; d * d <= n; d++) {     //@ try
    const old = found.length;
    for (let power = d; n % d === 0; power *= d) { //@ divides
      n /= d;                            //@ grow
      for (let i = 0; i < old; i++) found.push(found[i] * power);   //@ grow
    }
  }
  if (n > 1) found.push(...found.map((x) => x * n));   //@ last
  return found.sort((a, b) => a - b);    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] allDivisors(long n) {
    List<Long> found = new ArrayList<>(List.of(1L));   //@ begin
    for (long d = 2; d * d <= n; d++) {  //@ try
      int old = found.size();
      for (long power = d; n % d == 0; power *= d) { //@ divides
        n /= d;                          //@ grow
        for (int i = 0; i < old; i++) found.add(found.get(i) * power);   //@ grow
      }
    }
    int old = found.size();
    for (int i = 0; n > 1 && i < old; i++) found.add(found.get(i) * n);   //@ last
    return found.stream().mapToLong(x -> x).sorted().toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> allDivisors(long long n) {
  vector<long long> found = {1};         //@ begin
  for (long long d = 2; d * d <= n; d++) {   //@ try
    int old = found.size();
    for (long long power = d; n % d == 0; power *= d) { //@ divides
      n /= d;                            //@ grow
      for (int i = 0; i < old; i++) found.push_back(found[i] * power);   //@ grow
    }
  }
  int old = found.size();
  for (int i = 0; n > 1 && i < old; i++) found.push_back(found[i] * n);   //@ last
  sort(found.begin(), found.end());      //@ end
  return found;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Writes the root of a square number down twice',
      js: `
function allDivisors(n) {
  const small = [], large = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) { small.push(d); large.push(n / d); }
  }
  return [...small, ...large.reverse()];
}
`,
    },
    {
      name: 'Stops before the root',
      js: `
function allDivisors(n) {
  const small = [], large = [];
  for (let d = 1; d * d < n; d++) {
    if (n % d === 0) { small.push(d); large.push(n / d); }
  }
  return [...small, ...large.reverse()];
}
`,
    },
    {
      name: 'Leaves the pairs in the order they were found',
      js: `
function allDivisors(n) {
  const found = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) {
      found.push(d);
      if (d * d !== n) found.push(n / d);
    }
  }
  return found;
}
`,
    },
    {
      name: 'Sorts the numbers as if they were words',
      js: `
function allDivisors(n) {
  const found = new Set();
  for (let d = 1; d * d <= n; d++) {
    if (n % d === 0) found.add(d).add(n / d);
  }
  return [...found].sort();
}
`,
    },
  ],
  mistakes: [
    { title: 'Writing down the root twice', text: 'In a square number the root is its own partner: 10 · 10 is 100. Without a check for `d * d == n` the 10 comes into both lists.', wrong: 'Writes the root of a square number down twice', shows: { n: 100 } },
    { title: 'Stopping one step too early', text: 'With `d * d < n` the root itself is never tried. For 13 or 28 nobody notices, but in 9 the 3 is missing.', wrong: 'Stops before the root', shows: { n: 9 } },
    { title: 'Forgetting that the order counts', text: 'The pairs come as 1, 28, 2, 14, 4, 7. Asked for is a rising list. Two lists, or sorting at the end, bring it into order.', wrong: 'Leaves the pairs in the order they were found', shows: { n: 28 } },
    { title: 'Sorting without a comparison in JavaScript', text: '`sort()` alone compares numbers as words, and then 14 stands before 2. Give it `(a, b) => a - b`.', wrong: 'Sorts the numbers as if they were words', shows: { n: 28 } },
    { title: 'A loop variable with 32 bits', text: 'In Java and C++ `d * d` with an `int` runs over at 46,341. The product turns negative, stays below `n`, and the loop does not end where it should. Use `long` or `long long` for `d`.' },
  ],
  questions: [
    { q: 'How many divisors can a number have?', a: 'Few, compared with its size. Up to a trillion the record is 6,720, held by 963,761,198,400. On average a number in this range has about 28.' },
    { q: 'Can I get only the number of divisors?', a: 'Yes, from the primes. 100 is 2² · 5², so there are 3 choices for the twos (none, one, two) and 3 for the fives. That makes 3 · 3 = 9 divisors.' },
    { q: 'Which numbers have an odd number of divisors?', a: 'Exactly the square numbers. All divisors come in pairs, except for a root that is its own partner.' },
    { q: 'What if I need the divisors of many numbers?', a: 'If they all lie below some million, turn the question around: let every number write itself into the lists of its multiples. That costs far less than searching for each number on its own.' },
  ],
  related: ['split-a-number-into-primes', 'is-it-a-prime-number'],
}
