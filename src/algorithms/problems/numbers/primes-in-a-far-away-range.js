const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const smallest = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return d; return n }
const primesUpTo = (n) => range(2, n + 1).filter(isPrime)
const WIDE = 5
// The batch in rows of five, and where the number at place i stands in it
const inRows = (list) => range(0, Math.ceil(list.length / WIDE)).map((r) => list.slice(WIDE * r, WIDE * r + WIDE))
const at = (i) => [Math.floor(i / WIDE), i % WIDE]

export default {
  rank: 383,
  title: 'Primes in a far away range',
  known: ['segmented sieve', 'sieve of Eratosthenes'],
  also: ['primes between two large numbers', 'primes in an interval', 'prime generator for a range'],
  level: 'hard',
  sections: ['number-theory'],
  tags: ['primes', 'maths', 'remainders'],
  topics: ['sieve'],
  about: 'Find the primes among some thousand neighbouring numbers that lie as far out as a trillion.',

  task: [
    'A factory stamps serial numbers on its padlocks, one after the other. For a special edition it wants only locks whose number is prime. The numbers have reached the billions by now, but one batch holds just a few thousand of them.',
    'You get the number `first` of the first lock in the batch and the size `many` of the batch. The locks have the numbers `first`, `first + 1` and so on, `many` in all. Return the prime numbers among them in rising order. A prime number is above 1 and can be divided only by 1 and itself.',
  ],
  call: {
    name: 'primeSerials',
    takes: {
      first: { type: 'long', label: 'First number', min: 1, max: 1000000000000, most: 900 },
      many: { type: 'int', label: 'Size of the batch', min: 1, max: 10000, most: 30 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { first: 190, many: 20 }, out: [191, 193, 197, 199], why: 'The batch goes from 190 to 209. 203 is 7 · 29 and 209 is 11 · 19, so these two only look like primes.' },
    { in: { first: 1, many: 12 }, out: [2, 3, 5, 7, 11], why: '1 is not a prime number. The small primes 2 and 3 are in the batch themselves and have to stay.' },
    { in: { first: 114, many: 13 }, out: [], why: 'From 114 to 126 every number can be divided. A batch may well have no prime at all.' },
  ],
  limits: [
    { is: 'first from 1 to 1,000,000,000,000', so: 'A sieve over all numbers up to there would need a trillion places. No ordinary computer has the memory for that.' },
    { is: 'many from 1 to 10,000', so: 'The batch itself is small. And a number near a trillion needs only the primes below about a million.' },
  ],
  hints: [
    'If a number of the batch is not prime, how large can its smallest prime factor be at most?',
    'Those few small primes you can find with a normal sieve. What can each of them do in a batch that begins far away from 0?',
    'Crossing out does not have to begin at 0. Which is the first multiple of 7 that is not below 190? One division tells you, and from there on you move in steps of 7.',
  ],
  asks: {
    views: { batch: { type: 'grid', label: 'serial numbers of the batch' } },
    *steps({ first, many }) {
      const all = range(first, first + many), primes = all.filter(isPrime), rows = inRows(all), spots = (list) => list.map((x) => at(x - first))
      const draw = (say, tone) => ({ say, vars: { first, many }, batch: { rows, tone } })
      yield draw('The batch begins with 190 and holds 20 numbers. So the last one is 209, not 210.', { now: spots([190, 209]) })
      yield draw('191 can be divided only by 1 and by itself. It is prime and wanted.', { good: spots([191]) })
      yield draw('All even numbers are out, since 2 divides them. So are those that end with 5, and 201 and 207, which 3 divides.', { gone: spots(all.filter((x) => x % 2 === 0 || x % 3 === 0 || x % 5 === 0)) })
      yield draw('203 and 209 look like primes, but 203 is 7 · 29 and 209 is 11 · 19. They do not count.', { bad: spots([203, 209]) })
      yield draw('Four primes are left. Return them in rising order: 191, 193, 197, 199.', { good: spots(primes) })
    },
  },
  cases: [
    { name: 'Only the number 1', in: { first: 1, many: 1 } },
    { name: 'Only the number 2', in: { first: 2, many: 1 } },
    { name: 'Ends with the square of a prime', in: { first: 160, many: 10 } },
    { name: 'Begins with the square of a prime', in: { first: 121, many: 8 } },
    { name: 'Small primes in the batch', in: { first: 3, many: 25 } },
    { name: 'Just above a million', in: { first: 1000000, many: 60 } },
    { name: 'Product of two large neighbours', in: { first: 999962000350, many: 12 } },
    { name: 'The square of 999,983', in: { first: 999966000280, many: 15 } },
    { name: 'The largest first number', in: { first: 1000000000000, many: 70 } },
  ],
  large: [1000, 10000],
  random: (r, n) => (n ? { first: r.int(900000000, 1000000000) * 1000 - n, many: n } : { first: r.int(1, r.pick([12, 60, 400, 900])), many: r.int(1, 30) }),
  worst: (n) => ({ first: 1000000000000 - n, many: n }),

  approaches: [
    {
      id: 'each-up-to-its-root',
      name: 'Test each number up to its root',
      time: 'O(n√b)', space: 'O(1)',
      growth: false,
      cost: 'n is the size of the batch and b its last number. Near a trillion each prime costs a million divisions, and in a batch of 10,000 about 360 numbers are prime.',
      idea: [
        'Take each number of the batch on its own and try to divide it by 2, 3, 4 and so on. As soon as one of them fits, the number is out.',
        'If none fits up to the root, the number is prime. Of two factors one is always at most the root, so there is no need to go further.',
      ],
      right: 'A number that is not prime is a product of two factors above 1. If both were larger than the root, the product would be larger than the number. So one of them is found on the way, and what passes the test has no factor at all.',
      use: 'For a batch of a few numbers, or when the numbers are not neighbours.',
      views: { batch: { type: 'grid', label: 'the batch, number by number' } },
      *steps({ first, many }) {
        const all = range(first, first + many), rows = inRows(all), primes = [], out = []
        const spots = (list) => list.map((x) => at(x - first))
        const draw = (name, say, bad, vars) => ({ at: name, say, vars, batch: { rows, tone: { good: spots(primes), gone: spots(out.filter((x) => !bad.includes(x))), bad: spots(bad) } } })
        let even = 0
        for (const [i, x] of all.entries()) {
          // An even number falls at the first division, so it is told together with the number after it
          if (x > 2 && x % 2 === 0 && i + 1 < many) { even = x; out.push(x); continue }
          const d = smallest(x), root = Math.floor(Math.sqrt(x)), fell = even ? [even] : [], lead = even ? `${even} is even and out at once. ` : ''
          if (x < 2) {
            out.push(x)
            yield draw('one', 'Wanted are numbers that nothing divides but 1 and themselves. The 1 is not prime by definition, so it is left out.', [x], { x })
          } else if (d < x) {
            out.push(x)
            yield draw('factor', `${lead}${x}: ${d === 2 ? '2 divides it at once' : `nothing below ${d} fits, but ${d} does`}. ${d} · ${x / d} is ${x}, so it is out.`, [...fell, x], { x, d })
          } else {
            primes.push(x)
            yield draw(even ? ['factor', 'prime'] : 'prime', root < 2 ? `${x}: there is nothing to try, since 2 · 2 is above ${x} already. It is prime.` : `${lead}${x}: none of the numbers from 2 to ${root} fits, and ${root + 1} · ${root + 1} is above ${x}. It is prime.`, fell, { x, d: root + 1 })
          }
          even = 0
        }
        yield draw('end', primes.length ? `The batch is through. ${primes.length === 1 ? 'One number is' : `${primes.length} numbers are`} prime.` : 'The batch is through, and no number passed. The list stays empty.', [], {})
        return primes
      },
      code: {
        python: `
def is_prime(x):
    if x < 2:
        return False                         #@ one
    d = 2
    while d * d <= x:
        if x % d == 0:
            return False                     #@ factor
        d += 1
    return True                              #@ prime

def prime_serials(first, many):
    primes = []
    for x in range(first, first + many):
        if is_prime(x):
            primes.append(x)
    return primes                            #@ end
`,
        js: `
function isPrime(x) {
  if (x < 2) return false;                   //@ one
  for (let d = 2; d * d <= x; d++) {
    if (x % d === 0) return false;           //@ factor
  }
  return true;                               //@ prime
}

function primeSerials(first, many) {
  const primes = [];
  for (let x = first; x < first + many; x++) {
    if (isPrime(x)) primes.push(x);
  }
  return primes;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean isPrime(long x) {
    if (x < 2) return false;                 //@ one
    for (long d = 2; d * d <= x; d++) {
      if (x % d == 0) return false;          //@ factor
    }
    return true;                             //@ prime
  }

  static long[] primeSerials(long first, int many) {
    List<Long> primes = new ArrayList<>();
    for (long x = first; x < first + many; x++) {
      if (isPrime(x)) primes.add(x);
    }
    return primes.stream().mapToLong(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isPrime(long long x) {
  if (x < 2) return false;                   //@ one
  for (long long d = 2; d * d <= x; d++) {
    if (x % d == 0) return false;            //@ factor
  }
  return true;                               //@ prime
}

vector<long long> primeSerials(long long first, int many) {
  vector<long long> primes;
  for (long long x = first; x < first + many; x++) {
    if (isPrime(x)) primes.push_back(x);
  }
  return primes;                             //@ end
}
`,
      },
    },
    {
      id: 'divide-by-primes-only',
      name: 'Divide only by the small primes',
      time: 'O(√b log log b + n√b / log b)', space: 'O(√b)',
      growth: false,
      cost: 'The sieve up to the root is quick. Then a prime near a trillion costs 78,498 divisions, one for each prime below a million, and no longer a million.',
      idea: [
        'If 2 does not divide a number, 4 and 6 cannot do it either. Only primes are worth a try. So find all primes up to the root of the last number first, with a sieve.',
        'This list is made once and then serves the whole batch. Each number is divided by one small prime after the other until one fits or the root is passed.',
      ],
      right: 'The smallest factor above 1 of any number is prime, because a factor of it would be a smaller factor of the number. If the number is not prime, this factor is at most the root. So it stands in the list, and trying the list is enough.',
      use: 'When you have many separate numbers to test, all below the same bound.',
      views: { small: { type: 'set', label: 'small primes to try' }, batch: { type: 'grid', label: 'the batch, number by number' } },
      *steps({ first, many }) {
        const last = first + many - 1, root = Math.floor(Math.sqrt(last)), upTo = Math.floor(Math.sqrt(last + 1)) + 1, small = root > 1 ? primesUpTo(upTo) : [], all = range(first, first + many), rows = inRows(all), primes = [], out = []
        const spots = (list) => list.map((x) => at(x - first))
        const draw = (name, say, tone, tried = {}, vars = {}) => ({ at: name, say, vars, small: { cells: small, tone: tried }, batch: { rows, tone: { good: spots(primes), gone: spots(out), ...tone } } })
        yield draw('small', small.length ? `The last number is ${last}, and its root is ${root * root === last ? 'exactly' : 'a little above'} ${root}. A sieve up to ${upTo}, a little more to be safe, gives these primes: ${listed(small)}.` : `The last number is ${last}. No prime is small enough to divide it and leave another factor.`, {}, { now: small }, { root: upTo })
        let even = 0
        for (const x of all) {
          if (x > 2 && x % 2 === 0 && x < last) { even = x; out.push(x); continue }
          const p = small.find((q) => q * q <= x && x % q === 0), tried = small.filter((q) => q * q <= x && (!p || q < p))
          const fell = even ? spots([even]) : [], lead = even ? `2 divides ${even}. ` : ''
          even = 0
          if (x < 2) {
            yield draw('one', '1 is not a prime number by definition. It is left out.', { bad: spots([x]) }, {}, { x })
            out.push(x)
          } else if (p) {
            yield draw('factor', `${lead}${x}: ${tried.length ? `${listed(tried)} ${tried.length > 1 ? 'do' : 'does'} not fit, but ${p} does` : `${p} divides it at once`}. It is out.`, { bad: [...fell, ...spots([x])], gone: spots(out.filter((y) => y !== x - 1 || !lead)) }, { gone: tried, now: [p] }, { x, p })
            out.push(x)
          } else {
            primes.push(x)
            yield draw(lead ? ['factor', 'prime'] : 'prime', tried.length ? `${lead}${x}: ${listed(tried)} ${tried.length > 1 ? 'all leave a rest' : 'leaves a rest'}, and no other prime is small enough. It is prime.` : `${x}: not even 2 · 2 is small enough, so there is nothing to try. It is prime.`, { good: spots(primes), bad: fell, gone: spots(out.filter((y) => y !== x - 1 || !lead)) }, { gone: tried }, { x })
          }
        }
        yield draw('end', primes.length ? `The batch is through. ${primes.length === 1 ? 'One number has' : `${primes.length} numbers have`} no small prime factor.` : 'The batch is through. Every number has fallen to one of the small primes.', {})
        return primes
      },
      code: {
        python: `
def primes_up_to(root):
    prime = [True] * (root + 1)
    found = []
    for p in range(2, root + 1):
        if prime[p]:
            found.append(p)                  #@ small
            for k in range(p * p, root + 1, p):
                prime[k] = False
    return found

def is_prime(x, small):
    if x < 2:
        return False                         #@ one
    for p in small:
        if p * p > x:
            break
        if x % p == 0:
            return False                     #@ factor
    return True                              #@ prime

def prime_serials(first, many):
    small = primes_up_to(int((first + many) ** 0.5) + 1)
    return [x for x in range(first, first + many) if is_prime(x, small)]   #@ end
`,
        js: `
function primesUpTo(root) {
  const out = new Uint8Array(root + 1), found = [];
  for (let p = 2; p <= root; p++) {
    if (out[p]) continue;
    found.push(p);                           //@ small
    for (let k = p * p; k <= root; k += p) out[k] = 1;
  }
  return found;
}

function isPrime(x, small) {
  if (x < 2) return false;                   //@ one
  for (const p of small) {
    if (p * p > x) break;
    if (x % p === 0) return false;           //@ factor
  }
  return true;                               //@ prime
}

function primeSerials(first, many) {
  const small = primesUpTo(Math.floor(Math.sqrt(first + many)) + 1), primes = [];
  for (let x = first; x < first + many; x++) {
    if (isPrime(x, small)) primes.push(x);
  }
  return primes;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> primesUpTo(int root) {
    boolean[] out = new boolean[root + 1];
    List<Integer> found = new ArrayList<>();
    for (int p = 2; p <= root; p++) {
      if (out[p]) continue;
      found.add(p);                          //@ small
      for (long k = (long) p * p; k <= root; k += p) out[(int) k] = true;
    }
    return found;
  }

  static boolean isPrime(long x, List<Integer> small) {
    if (x < 2) return false;                 //@ one
    for (int p : small) {
      if ((long) p * p > x) break;
      if (x % p == 0) return false;          //@ factor
    }
    return true;                             //@ prime
  }

  static long[] primeSerials(long first, int many) {
    List<Integer> small = primesUpTo((int) Math.sqrt(first + many) + 1);
    List<Long> primes = new ArrayList<>();
    for (long x = first; x < first + many; x++) {
      if (isPrime(x, small)) primes.add(x);
    }
    return primes.stream().mapToLong(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

vector<long long> primesUpTo(int root) {
  vector<bool> out(root + 1, false);
  vector<long long> found;
  for (long long p = 2; p <= root; p++) {
    if (out[p]) continue;
    found.push_back(p);                      //@ small
    for (long long k = p * p; k <= root; k += p) out[k] = true;
  }
  return found;
}

bool isPrime(long long x, const vector<long long>& small) {
  if (x < 2) return false;                   //@ one
  for (long long p : small) {
    if (p * p > x) break;
    if (x % p == 0) return false;            //@ factor
  }
  return true;                               //@ prime
}

vector<long long> primeSerials(long long first, int many) {
  vector<long long> small = primesUpTo((int)sqrt((double)(first + many)) + 1), primes;
  for (long long x = first; x < first + many; x++) {
    if (isPrime(x, small)) primes.push_back(x);
  }
  return primes;                             //@ end
}
`,
      },
    },
    {
      id: 'cross-out-in-the-batch',
      name: 'Cross out inside the batch',
      time: 'O((n + √b) log log b)', space: 'O(n + √b)',
      growth: false,
      cost: 'Each small prime jumps to its first multiple in the batch and moves on in steps of its own size. Most of the 78,498 primes hit the batch once or not at all, so one division each is all they cost.',
      idea: [
        'So far every number asked all primes whether they fit. Turn it around: let every small prime cross out its multiples, as in the sieve of Eratosthenes. The list only covers the batch: place 0 stands for `first`, place 1 for `first + 1`.',
        'The one new thing is the start. Divide `first` by the prime, round up and multiply again. That is the first multiple in the batch. If it is smaller than the square of the prime, begin at the square, so that the prime does not cross out itself.',
      ],
      right: [
        'A number of the batch that is not prime has a prime factor `p` that is at most its root. So the number is a multiple of `p` and not below `p · p`, and the tour of `p` comes by. It is crossed out.',
        'A prime number is never crossed out: it is a multiple only of itself, and each tour begins no earlier than at the square. What is left are exactly the primes, only the 1 has to be taken out by hand.',
      ],
      use: 'For any range of neighbouring numbers. Batch after batch it also finds all primes up to a large bound with little memory.',
      views: { small: { type: 'set', label: 'primes up to the root of the last number' }, batch: { type: 'grid', label: 'the batch, crossed out in steps' } },
      *steps({ first, many }) {
        const last = first + many - 1, root = Math.floor(Math.sqrt(last)), small = primesUpTo(root), all = range(first, first + many), rows = inRows(all), out = new Set(), done = []
        const spots = (list) => list.map((x) => at(x - first))
        const draw = (name, say, tone, tried, vars = {}) => ({ at: name, say, vars, small: { cells: small, tone: { gone: done, ...tried } }, batch: { rows, tone: { gone: spots([...out]), ...tone } } })
        yield draw('small', small.length ? `The last number is ${last}. Whatever is not prime up to there has a prime factor of at most ${root}. A sieve gives these primes: ${listed(small)}.` : `The last number is ${last}. There is no prime p with p · p up to there, so nothing has to be crossed out.`, {}, { now: small }, { last })
        for (const p of small) {
          const begin = Math.max(p * p, Math.ceil(first / p) * p), tour = range(0, many).map((i) => begin + i * p).filter((x) => x <= last), fresh = tour.filter((x) => !out.has(x))
          const why = p * p > first ? `${p} · ${p} is ${p * p}, begin there` : first % p === 0 ? `${first} is a multiple of ${p}, begin there` : `${first} / ${p} rounded up is ${Math.ceil(first / p)}, and ${Math.ceil(first / p)} · ${p} is ${begin}`
          yield draw('start', `${p}: ${why}.${tour.length ? '' : ' That is behind the batch, so nothing is crossed out.'}`, tour.length ? { now: spots([begin]) } : {}, { now: [p] }, { p, k: begin })
          if (tour.length) {
            for (const x of tour) out.add(x)
            yield draw('cross', `In steps of ${p} cross out ${tour.length > 7 ? `${tour.length} numbers, from ${tour[0]} to ${tour.at(-1)}` : listed(tour)}.${fresh.length === tour.length ? '' : fresh.length ? ` Only ${fresh.length} of them ${fresh.length > 1 ? 'are' : 'is'} new.` : ' They were crossed out before.'}`, { bad: spots(tour) }, { now: [p] }, { p })
          }
          done.push(p)
        }
        const primes = all.filter((x) => x > 1 && !out.has(x))
        yield draw('end', `${primes.length ? `What is left is prime: ${primes.length > 8 ? `${primes.length} numbers` : listed(primes)}.` : 'Nothing is left, so this batch has no prime.'}${first === 1 ? ' The 1 is taken out by hand.' : ''}`, { good: spots(primes) }, {})
        return primes
      },
      code: {
        python: `
def primes_up_to(root):
    prime = bytearray([1]) * (root + 1)
    found = []
    for p in range(2, root + 1):
        if prime[p]:
            found.append(p)                  #@ small
            prime[p * p::p] = bytes(len(range(p * p, root + 1, p)))
    return found

def prime_serials(first, many):
    last = first + many - 1
    out = bytearray(many)
    for p in primes_up_to(int(last ** 0.5) + 1):
        start = max(p * p, (first + p - 1) // p * p)   #@ start
        for k in range(start, last + 1, p):
            out[k - first] = 1               #@ cross
    return [first + i for i in range(many) if not out[i] and first + i > 1]   #@ end
`,
        js: `
function primesUpTo(root) {
  const out = new Uint8Array(root + 1), found = [];
  for (let p = 2; p <= root; p++) {
    if (out[p]) continue;
    found.push(p);                           //@ small
    for (let k = p * p; k <= root; k += p) out[k] = 1;
  }
  return found;
}

function primeSerials(first, many) {
  const last = first + many - 1, out = new Uint8Array(many);
  for (const p of primesUpTo(Math.floor(Math.sqrt(last)) + 1)) {
    const start = Math.max(p * p, Math.ceil(first / p) * p);   //@ start
    for (let k = start; k <= last; k += p) {
      out[k - first] = 1;                    //@ cross
    }
  }
  const primes = [];
  for (let i = 0; i < many; i++) {
    if (!out[i] && first + i > 1) primes.push(first + i);   //@ end
  }
  return primes;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> primesUpTo(int root) {
    boolean[] out = new boolean[root + 1];
    List<Integer> found = new ArrayList<>();
    for (int p = 2; p <= root; p++) {
      if (out[p]) continue;
      found.add(p);                          //@ small
      for (long k = (long) p * p; k <= root; k += p) out[(int) k] = true;
    }
    return found;
  }

  static long[] primeSerials(long first, int many) {
    long last = first + many - 1;
    boolean[] out = new boolean[many];
    for (long p : primesUpTo((int) Math.sqrt(last) + 1)) {
      long start = Math.max(p * p, (first + p - 1) / p * p);   //@ start
      for (long k = start; k <= last; k += p) {
        out[(int) (k - first)] = true;       //@ cross
      }
    }
    List<Long> primes = new ArrayList<>();
    for (int i = 0; i < many; i++) {
      if (!out[i] && first + i > 1) primes.add(first + i);   //@ end
    }
    return primes.stream().mapToLong(x -> x).toArray();
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<long long> primesUpTo(int root) {
  vector<bool> out(root + 1, false);
  vector<long long> found;
  for (long long p = 2; p <= root; p++) {
    if (out[p]) continue;
    found.push_back(p);                      //@ small
    for (long long k = p * p; k <= root; k += p) out[k] = true;
  }
  return found;
}

vector<long long> primeSerials(long long first, int many) {
  long long last = first + many - 1;
  vector<bool> out(many, false);
  for (long long p : primesUpTo((int)sqrt((double)last) + 1)) {
    long long start = max(p * p, (first + p - 1) / p * p);   //@ start
    for (long long k = start; k <= last; k += p) {
      out[k - first] = true;                 //@ cross
    }
  }
  vector<long long> primes;
  for (int i = 0; i < many; i++) {
    if (!out[i] && first + i > 1) primes.push_back(first + i);   //@ end
  }
  return primes;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tests only with 2, 3, 5 and 7',
      js: `
function primeSerials(first, many) {
  const primes = [];
  for (let x = first; x < first + many; x++) {
    if (x > 1 && [2, 3, 5, 7].every((p) => x === p || x % p !== 0)) primes.push(x);
  }
  return primes;
}
`,
    },
    {
      name: 'Lets a small prime cross out itself',
      js: `
function primeSerials(first, many) {
  const last = first + many - 1, out = Array(many).fill(false);
  for (let p = 2; p * p <= last; p++) {
    for (let k = Math.ceil(first / p) * p; k <= last; k += p) out[k - first] = true;
  }
  return out.flatMap((gone, i) => (gone || first + i < 2 ? [] : [first + i]));
}
`,
    },
    {
      name: 'Counts the 1 as a prime',
      js: `
function primeSerials(first, many) {
  const primes = [];
  for (let x = first; x < first + many; x++) {
    let prime = true;
    for (let d = 2; d * d <= x && prime; d++) prime = x % d !== 0;
    if (prime) primes.push(x);
  }
  return primes;
}
`,
    },
    {
      name: 'Stops before the root, so squares of primes get through',
      js: `
function primeSerials(first, many) {
  const primes = [];
  for (let x = Math.max(2, first); x < first + many; x++) {
    let prime = true;
    for (let d = 2; d * d < x && prime; d++) prime = x % d !== 0;
    if (prime) primes.push(x);
  }
  return primes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting a few small primes', text: 'A number that 2, 3, 5 and 7 do not divide looks prime. But 209 is 11 · 19. All primes up to the root are needed, and near a trillion these are 78,498.', wrong: 'Tests only with 2, 3, 5 and 7', shows: { first: 190, many: 20 } },
    { title: 'Crossing out the small primes themselves', text: 'If the batch begins low, the first multiple of 3 in it can be the 3. Begin each tour at the square of the prime at the earliest.', wrong: 'Lets a small prime cross out itself', shows: { first: 1, many: 12 } },
    { title: 'Leaving the 1 in', text: 'No prime crosses out the 1, so it stays in the list. It is not a prime number and has to be taken out separately.', wrong: 'Counts the 1 as a prime', shows: { first: 1, many: 12 } },
    { title: 'Forgetting the root itself', text: '169 is 13 · 13, and the only small factor is the root. With `p * p < x` it is never tried, and 169 passes as a prime.', wrong: 'Stops before the root, so squares of primes get through', shows: { first: 160, many: 10 } },
    { title: 'Using the large number as a place', text: 'The list for the batch has only `many` places. The number `k` stands at place `k - first`. If you forget to subtract, you write far outside of the list.' },
    { title: 'Squares in 32 bits', text: 'In Java and C++ `p * p` for a prime near a million is about a trillion and does not fit into an `int`. The start of the tour is then wrong. Make `p` a 64-bit number.' },
  ],
  questions: [
    { q: 'How many primes are there in such a batch?', a: 'Near a number b about one in ln b is prime, the natural logarithm. For a trillion that is one in 28, so a batch of 10,000 holds about 360. Near a hundred it is still about one in five.' },
    { q: 'How does this find all primes up to a large bound?', a: 'Take batch after batch and keep only the small primes in memory. A batch that fits into the fast memory of the processor is even quicker than one huge sieve.' },
    { q: 'What if a single number has 100 digits?', a: 'Then even the primes up to its root are far too many. For that there are tests with powers and remainders, such as the one by Miller and Rabin. They say whether a number is prime, but not what its factors are.' },
    { q: 'Why is it safe to take the root plus one?', a: 'The root is worked out with a point, and the code should not have to rely on how it is rounded. One prime too many does no harm, since it only crosses out real multiples. One too few would let a square through.' },
  ],
  related: ['all-primes-up-to-n', 'is-it-a-prime-number', 'how-many-primes-in-each-range'],
}
