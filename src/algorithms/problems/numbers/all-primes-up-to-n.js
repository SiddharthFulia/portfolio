const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spot = (x) => [Math.floor((x - 1) / 10), (x - 1) % 10]
const some = (list) => (list.length > 7 ? `${list.slice(0, 6).join(', ')} and ${list.length - 6} more` : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)

// The numbers from 1 to n in rows of ten, with a tone for some of them
const board = (n, tone = {}) => ({ rows: range(0, Math.ceil(Math.max(1, n) / 10)).map((r) => range(r * 10 + 1, Math.min(Math.max(1, n), r * 10 + 10) + 1)), tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.map(spot)])) })

export default {
  rank: 46,
  title: 'All primes up to n',
  known: ['sieve of Eratosthenes'],
  also: ['list of prime numbers', 'count primes', 'prime sieve'],
  level: 'easy',
  sections: ['number-theory'],
  tags: ['primes', 'maths'],
  topics: ['sieve'],
  about: 'List all prime numbers up to a limit, first number by number, then all at once with a sieve.',

  task: [
    'You get a whole number `n`. Return a list of all prime numbers from 2 to `n`, in rising order. If `n` itself is prime, it belongs into the list.',
    'A prime number is larger than 1 and can be divided without a rest only by 1 and by itself. For `n` below 2 the list is empty.',
  ],
  call: {
    name: 'primesUpTo',
    takes: { n: { type: 'int', label: 'Last number', min: 0, max: 1000000, most: 60 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 49 }, out: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47], why: '15 of the numbers up to 49 are prime. 49 is not one of them: it is 7 · 7.' },
    { in: { n: 13 }, out: [2, 3, 5, 7, 11, 13], why: '13 is prime, so the last number is part of the answer.' },
    { in: { n: 1 }, out: [], why: '1 is not a prime number, and nothing smaller is one either.' },
  ],
  limits: [
    { is: 'n from 0 to 1,000,000', so: 'Up to a million there are 78,498 primes. Trying divisors up to the root takes 68 million divisions, the sieve crosses out 2 million times.' },
  ],
  hints: [
    'Testing a single number means searching for a divisor. How many of the divisors you try are themselves divisible by something smaller?',
    'Turn it round. When you have found the prime 7, which numbers up to n can you strike off at once, without dividing?',
    'The multiples 2 · 7, 3 · 7 and so on up to 6 · 7 also belong to smaller numbers. With which multiple of 7 do you have to begin?',
  ],
  asks: {
    views: { numbers: { type: 'grid', label: 'all numbers from 1 to n' } },
    *steps({ n }) {
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]
      yield { say: 'These are the numbers from 1 to 49. Wanted are all primes among them.', vars: { n }, numbers: board(n) }
      yield { say: '1 is not a prime number, because a prime has to be larger than 1.', vars: { n }, numbers: board(n, { bad: [1] }) }
      yield { say: '21 does not count, it is 3 · 7. A prime has no such factors.', vars: { n }, numbers: board(n, { bad: [21], pair: [3, 7] }) }
      yield { say: 'None of 2, 3 and 5 divides 49, but 7 does. So 49 does not count.', vars: { n }, numbers: board(n, { bad: [49], pair: [7] }) }
      yield { say: 'These 15 numbers are prime. The answer is a list of them, from 2 up to 47.', vars: { n }, numbers: board(n, { good: primes }) }
    },
  },
  cases: [
    { name: 'Zero', in: { n: 0 } },
    { name: 'The first prime itself', in: { n: 2 } },
    { name: 'Two primes side by side', in: { n: 3 } },
    { name: 'The first square', in: { n: 4 } },
    { name: 'Square of 5', in: { n: 25 } },
    { name: 'One more than a square', in: { n: 26 } },
    { name: 'The last number is prime', in: { n: 97 } },
    { name: 'Square of 31', in: { n: 961 } },
  ],
  large: [1000, 1000000],
  random: (r, n) => ({ n: n ? r.int(n >> 1, n) : r.int(0, 60) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Test each number for itself',
      time: 'O(n√n)', space: 'O(1)',
      cost: 'Each of the n numbers is divided by up to √n others. Besides the answer nothing is stored.',
      idea: ['Go through the numbers from 2 to `n`. Try to divide each number `x` by `d` = 2, 3, 4 and so on, up to its square root. That is as long as `d * d` is not past `x`. If no division comes out even, the number is prime and goes into the list.'],
      right: 'Divisors come in pairs, and the smaller one of a pair is never above the root. So a number that survives all divisions up to its root has no divisor except 1 and itself. As the numbers come in rising order, so do the primes.',
      use: 'For a small `n`, or when the numbers to test do not begin at 2.',
      views: { numbers: { type: 'grid', label: 'numbers from 1 to n' } },
      *steps({ n }) {
        const primes = [], out = [1]
        let tries = 0, idle = 0
        const test = (x) => {
          let d = 2
          while (d * d <= x) { tries++; if (d > 2 && !primes.includes(d)) idle++; if (x % d === 0) break; d++ }
          return d
        }
        for (let x = 2; x <= Math.min(n, 10); x++) {
          const d = test(x), prime = d * d > x
          if (prime) primes.push(x)
          yield { at: prime ? 'prime' : 'look', say: prime ? `${x < 4 ? `${x} has no divisor to try, 2 · 2 is already past it` : `${d === 3 ? '2 does not divide' : d === 4 ? 'Neither 2 nor 3 divides' : `No number from 2 to ${d - 1} divides`} ${x}, and ${d} · ${d} is past it`}. ${x} is prime.` : `${x} is divisible by ${d}. It is out${d > 2 ? `, after ${d - 1} divisions` : ''}.`, vars: { x, d, found: primes.length }, numbers: board(n, { gone: out, good: primes, [prime ? 'now' : 'bad']: [x] }) }
          if (!prime) out.push(x)
        }
        // From 11 on a whole row at a time, the test is the same for each number
        for (let from = 11; from <= n; from += 10) {
          const to = Math.min(n, from + 9), row = range(from, to + 1), before = tries, fresh = row.filter((x) => { const d = test(x); return d * d > x }), last = fresh.at(-1)
          primes.push(...fresh)
          const top = last ? Math.floor(Math.sqrt(last)) : 0
          yield { at: ['look', 'prime'], say: `${from === to ? from : `${from} to ${to}`}, tested in the same way: ${fresh.length ? `${some(fresh)} ${fresh.length === 1 ? 'is' : 'are'} prime` : 'no prime'}, after ${tries - before} ${tries - before === 1 ? 'division' : 'divisions'}.${last && top > 3 ? ` For the ${last} alone all from 2 to ${top} were tried.` : ''}`, vars: { x: to, found: primes.length }, numbers: board(n, { gone: out, bad: row.filter((x) => !fresh.includes(x)), good: primes.filter((x) => x < from), now: fresh }) }
          out.push(...row.filter((x) => !fresh.includes(x)))
        }
        yield { at: 'end', say: primes.length ? `All numbers are tested. ${primes.length} of them ${primes.length === 1 ? 'is' : 'are'} prime.${tries > 9 ? ` That took ${tries} divisions${idle > 1 ? `, ${idle} of them by numbers like 4 and 6. But where 4 fits, 2 has fitted before` : ''}.` : ''}` : 'There is no number from 2 on, so the list stays empty.', vars: { found: primes.length }, numbers: board(n, { gone: out.filter((x) => x <= Math.max(1, n)), good: primes }) }
        return primes
      },
      code: {
        python: `
def primes_up_to(n):
    primes = []
    for x in range(2, n + 1):
        d = 2
        while d * d <= x and x % d != 0:   #@ look
            d += 1                         #@ look
        if d * d > x:                      #@ prime
            primes.append(x)               #@ prime
    return primes                          #@ end
`,
        js: `
function primesUpTo(n) {
  const primes = [];
  for (let x = 2; x <= n; x++) {
    let d = 2;
    while (d * d <= x && x % d !== 0) d++;   //@ look
    if (d * d > x) primes.push(x);         //@ prime
  }
  return primes;                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] primesUpTo(int n) {
    List<Integer> primes = new ArrayList<>();
    for (int x = 2; x <= n; x++) {
      int d = 2;
      while (d * d <= x && x % d != 0) d++;   //@ look
      if (d * d > x) primes.add(x);        //@ prime
    }
    return primes.stream().mapToInt(p -> p).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> primesUpTo(int n) {
  vector<int> primes;
  for (int x = 2; x <= n; x++) {
    int d = 2;
    while (d * d <= x && x % d != 0) d++;  //@ look
    if (d * d > x) primes.push_back(x);    //@ prime
  }
  return primes;                           //@ end
}
`,
      },
    },
    {
      id: 'only-primes-as-divisors',
      name: 'Divide only by the primes found so far',
      time: 'O(n · k)', space: 'O(c)',
      cost: 'k is the number of primes up to the root, 168 of them for a million. That makes 14 million divisions and not 68 million. The list holds all c primes that are found.',
      growth: false,
      idea: [
        'If 2 does not divide a number, then 4, 6 and 8 cannot do it either. A divisor that is not prime itself is never the first one to fit.',
        'The primes that could fit are at hand: they are the beginning of the answer. So walk through this list, and stop as soon as the prime times itself is past the number.',
      ],
      right: 'Take a number that is not prime, and its smallest divisor above 1. This divisor is a prime, or it would have an even smaller one. It is not above the root, and it was put into the list long before. So the loop meets it.',
      use: 'When the primes are wanted one after another and the end is not known, for example the first thousand of them.',
      views: { numbers: { type: 'grid', label: 'numbers from 1 to n' }, divisors: { type: 'set', label: 'primes used as divisors' } },
      *steps({ n }) {
        const primes = [], out = [1]
        let tries = 0
        const test = (x) => {
          const tried = []
          let by = 0
          for (const p of primes) { if (p * p > x) break; tried.push(p); tries++; if (x % p === 0) { by = p; break } }
          if (!by) primes.push(x)
          return { tried, by }
        }
        for (let x = 2; x <= Math.min(n, 10); x++) {
          const { tried, by } = test(x), next = primes.find((p) => p * p > x)
          yield {
            at: by ? 'look' : [primes.length > 1 ? 'past' : 'none', 'prime'],
            say: by ? `${by} divides ${x}, so ${x} is out${tried.length > 1 ? `, after ${tried.length} divisions` : ''}.` : tried.length ? `${some(tried)} ${tried.length === 1 ? 'does' : 'do'} not divide ${x}. The next prime, ${next}, has its square ${next * next} past ${x}. ${x} is prime.` : `No prime has a square up to ${x}. There is nothing to try, so ${x} is prime.`,
            vars: { x, found: primes.length },
            numbers: board(n, { gone: out, good: primes, [by ? 'bad' : 'now']: [x] }), divisors: { cells: tried, tone: by ? { bad: [by] } : {} },
          }
          if (by) out.push(x)
        }
        // From 11 on a whole row at a time. New in a row is only the prime whose square is reached there
        for (let from = 11; from <= n; from += 10) {
          const to = Math.min(n, from + 9), row = range(from, to + 1), had = primes.length, before = tries
          row.forEach(test)
          const fresh = primes.slice(had), used = primes.filter((p) => p * p <= to), late = used.filter((p) => p * p >= from)
          yield {
            at: ['look', 'past', 'prime'],
            say: `${from === to ? from : `${from} to ${to}`}: ${late.length ? `from ${late[0] * late[0]} on, that is ${late[0]} · ${late[0]}, the ${late[0]} is needed as well` : `${some(used)} are still enough`}. ${tries - before} ${tries - before === 1 ? 'division' : 'divisions'}, and ${fresh.length ? `${some(fresh)} ${fresh.length === 1 ? 'is' : 'are'} prime` : 'no new prime'}.`,
            vars: { x: to, found: primes.length },
            numbers: board(n, { gone: out, bad: row.filter((x) => !fresh.includes(x)), good: primes.slice(0, had), now: fresh }), divisors: { cells: used, tone: { now: late } },
          }
          out.push(...row.filter((x) => !fresh.includes(x)))
        }
        yield { at: 'end', say: primes.length ? `Every number is tested. The list has ${primes.length} ${primes.length === 1 ? 'prime' : 'primes'}.${tries > 9 ? ` That took ${tries} divisions.` : ''}` : 'The first prime would be 2, and that is past n. The list is empty.', vars: { found: primes.length }, numbers: board(n, { gone: out.filter((x) => x <= Math.max(1, n)), good: primes }), divisors: { cells: [] } }
        return primes
      },
      code: {
        python: `
def primes_up_to(n):
    primes = []

    def is_prime(x):
        for p in primes:
            if p * p > x:         #@ past
                return True       #@ past
            if x % p == 0:        #@ look
                return False      #@ look
        return True               #@ none

    for x in range(2, n + 1):
        if is_prime(x):
            primes.append(x)      #@ prime
    return primes                 #@ end
`,
        js: `
function primesUpTo(n) {
  const primes = [];
  const isPrime = (x) => {
    for (const p of primes) {
      if (p * p > x) return true;      //@ past
      if (x % p === 0) return false;   //@ look
    }
    return true;                       //@ none
  };
  for (let x = 2; x <= n; x++) {
    if (isPrime(x)) primes.push(x);    //@ prime
  }
  return primes;                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] primesUpTo(int n) {
    List<Integer> primes = new ArrayList<>();
    for (int x = 2; x <= n; x++) {
      if (isPrime(x, primes)) primes.add(x);   //@ prime
    }
    return primes.stream().mapToInt(p -> p).toArray();   //@ end
  }

  static boolean isPrime(int x, List<Integer> primes) {
    for (int p : primes) {
      if (p * p > x) return true;      //@ past
      if (x % p == 0) return false;    //@ look
    }
    return true;                       //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isPrime(int x, const vector<int>& primes) {
  for (int p : primes) {
    if (p * p > x) return true;        //@ past
    if (x % p == 0) return false;      //@ look
  }
  return true;                         //@ none
}

vector<int> primesUpTo(int n) {
  vector<int> primes;
  for (int x = 2; x <= n; x++) {
    if (isPrime(x, primes)) primes.push_back(x);   //@ prime
  }
  return primes;                       //@ end
}
`,
      },
    },
    {
      id: 'cross-out-multiples',
      name: 'Cross out the multiples of each prime',
      time: 'O(n log log n)', space: 'O(n)',
      cost: 'The prime p crosses out about n / p numbers. Added up over all primes that is only about twice n: 2.1 million for a million numbers. The factor grows very slowly with n, and that is what log log n stands for.',
      idea: [
        'Do not ask each number for its divisors. Let the primes do the work: write down all numbers from 2 to `n`, and whenever one is still standing, it is prime. Call this prime `p` and cross out all its multiples `m`, because they have it as a factor.',
        'Begin crossing out at `p * p`. Smaller multiples have a smaller factor and are gone already: when 7 has its turn, 3 · 7 went with the 3. That is also why the whole walk may stop when `p * p` is past `n`.',
      ],
      right: 'A number that is crossed out has a factor, so it is not prime. And a number up to `n` that is not prime has a prime factor p with p · p not above it. When the walk came to p, it was still standing, and the number was crossed out as one of its multiples. So exactly the primes are left.',
      use: 'Whenever all primes up to a limit are needed, or many numbers below a limit have to be tested.',
      views: { numbers: { type: 'grid', label: 'numbers from 1 to n' } },
      *steps({ n }) {
        const standing = range(0, n + 1).map((x) => x >= 2), out = () => range(1, Math.max(1, n) + 1).filter((x) => !standing[x])
        yield { at: 'begin', say: n < 2 ? 'There is no number from 2 on, so there is nothing to cross out.' : `At first all numbers from 2 to ${n} are standing. 1 does not count, the answer begins at 2.`, vars: { n }, numbers: board(n, { gone: [1] }) }
        let p = 2
        const done = []
        let marks = 0, again = 0
        for (; p * p <= n; p++) {
          if (!standing[p]) { yield { at: 'walk', say: `${p} is crossed out already, and all its multiples with it. Go on.`, vars: { n, p }, numbers: board(n, { gone: out(), kept: done, now: [p] }) }; continue }
          const hit = []
          for (let m = p * p; m <= n; m += p) { if (standing[m]) hit.push(m); else again++; standing[m] = false; marks++ }
          const gone = range(2, p).map((x) => x * p)
          yield { at: 'cross', say: `${p} is still standing, so it is prime. ${gone.length ? `${some(gone)} ${gone.length > 1 ? 'are' : 'is'} gone already, so begin` : 'Begin'} at ${p} · ${p}. Newly crossed out: ${some(hit)}.`, vars: { n, p }, numbers: board(n, { gone: out(), kept: done, bad: hit, now: [p] }) }
          done.push(p)
        }
        const primes = range(2, n + 1).filter((x) => standing[x])
        yield { at: 'end', say: primes.length ? `${p} · ${p} is ${p * p}, past ${n}. What is still standing is prime: ${primes.length} ${primes.length === 1 ? 'number' : 'numbers'}.${marks > 9 ? ` Nothing was divided. ${marks} times a number was crossed out${again > 1 ? `, ${again} times one that was gone already` : ''}.` : ''}` : 'Nothing is standing. The list is empty.', vars: { n, p }, numbers: board(n, { gone: out(), good: primes }) }
        return primes
      },
      code: {
        python: `
def primes_up_to(n):
    standing = [x >= 2 for x in range(n + 1)]   #@ begin
    p = 2
    while p * p <= n:                      #@ walk
        if standing[p]:                    #@ walk
            for m in range(p * p, n + 1, p):   #@ cross
                standing[m] = False        #@ cross
        p += 1
    return [x for x in range(n + 1) if standing[x]]   #@ end
`,
        js: `
function primesUpTo(n) {
  const crossed = new Uint8Array(n + 1);   //@ begin
  for (let p = 2; p * p <= n; p++) {       //@ walk
    if (crossed[p]) continue;              //@ walk
    for (let m = p * p; m <= n; m += p) {  //@ cross
      crossed[m] = 1;                      //@ cross
    }
  }
  const primes = [];
  for (let x = 2; x <= n; x++) {
    if (!crossed[x]) primes.push(x);       //@ end
  }
  return primes;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] primesUpTo(int n) {
    boolean[] crossed = new boolean[n + 1];   //@ begin
    for (int p = 2; p * p <= n; p++) {     //@ walk
      if (crossed[p]) continue;            //@ walk
      for (int m = p * p; m <= n; m += p) {   //@ cross
        crossed[m] = true;                 //@ cross
      }
    }
    List<Integer> primes = new ArrayList<>();
    for (int x = 2; x <= n; x++) {
      if (!crossed[x]) primes.add(x);      //@ end
    }
    return primes.stream().mapToInt(p -> p).toArray();
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> primesUpTo(int n) {
  vector<bool> crossed(n + 1, false);      //@ begin
  for (int p = 2; p * p <= n; p++) {       //@ walk
    if (crossed[p]) continue;              //@ walk
    for (int m = p * p; m <= n; m += p) {  //@ cross
      crossed[m] = true;                   //@ cross
    }
  }
  vector<int> primes;
  for (int x = 2; x <= n; x++) {
    if (!crossed[x]) primes.push_back(x);  //@ end
  }
  return primes;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Leaves out n itself',
      js: `
function primesUpTo(n) {
  const crossed = new Uint8Array(n + 1), primes = [];
  for (let p = 2; p < n; p++) {
    if (crossed[p]) continue;
    primes.push(p);
    for (let m = p * p; m < n; m += p) crossed[m] = 1;
  }
  return primes;
}
`,
    },
    {
      name: 'Ends the walk before the root',
      js: `
function primesUpTo(n) {
  const crossed = new Uint8Array(n + 1), primes = [];
  for (let p = 2; p * p < n; p++) {
    if (crossed[p]) continue;
    for (let m = p * p; m <= n; m += p) crossed[m] = 1;
  }
  for (let x = 2; x <= n; x++) if (!crossed[x]) primes.push(x);
  return primes;
}
`,
    },
    {
      name: 'Counts 1 as a prime number',
      js: `
function primesUpTo(n) {
  const crossed = new Uint8Array(n + 1), primes = [];
  for (let p = 2; p * p <= n; p++) {
    if (crossed[p]) continue;
    for (let m = p * p; m <= n; m += p) crossed[m] = 1;
  }
  for (let x = 1; x <= n; x++) if (!crossed[x]) primes.push(x);
  return primes;
}
`,
    },
    {
      name: 'Crosses out each prime together with its multiples',
      js: `
function primesUpTo(n) {
  const crossed = new Uint8Array(n + 1), primes = [];
  for (let p = 2; p * p <= n; p++) {
    if (crossed[p]) continue;
    for (let m = p; m <= n; m += p) crossed[m] = 1;
  }
  for (let x = 2; x <= n; x++) if (!crossed[x]) primes.push(x);
  return primes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Losing the last number', text: 'The task says up to `n`, and `n` may be prime. A list with `n` places ends at `n - 1`, so make it one longer and let the loops run with `<=`.', wrong: 'Leaves out n itself', shows: { n: 13 } },
    { title: 'Ending the walk before the root', text: 'If `n` is the square of a prime, such as 25, then only that prime can cross it out. With `p * p < n` it never gets its turn, and 25 ends up in the list.', wrong: 'Ends the walk before the root', shows: { n: 25 } },
    { title: 'Crossing out the prime itself', text: 'Beginning at `p` strikes off the prime too, and 2, 3 and 5 are missing at the end. Even `2 * p` would be right, `p * p` saves the work that smaller primes have done.', wrong: 'Crosses out each prime together with its multiples', shows: { n: 30 } },
    { title: 'Leaving 1 on the board', text: 'No prime crosses out the 1, because it is no multiple of any. It has to be left out on purpose, and 0 as well.', wrong: 'Counts 1 as a prime number', shows: { n: 10 } },
    { title: 'Letting p · p overflow', text: 'If the outer loop runs over all numbers up to `n`, then `p * p` gets too large for 32 bits from 46,341 on. In Java and C++ it turns negative, and the inner loop reads outside the list. Stopping at the root avoids that.' },
  ],
  questions: [
    { q: 'Why is the sieve so fast, although it has two loops?', a: 'The prime 2 crosses out half of the numbers, 3 a third, 5 a fifth. These parts shrink, and only primes take part. For a million numbers the inner loop runs 2.1 million times in all, for a billion numbers it would be about 2.5 times as many as there are numbers.' },
    { q: 'Why can crossing out begin at p · p?', a: 'Look at 7: the multiples 14, 21, 28, 35 and 42 are also multiples of 2, 3 or 5. Those primes had their turn before, so these numbers are gone. The first one that only 7 can catch is 49.' },
    { q: 'How much memory does a sieve need?', a: 'One mark for each number. With a byte per mark a million numbers take 1 MB, with single bits an eighth of that. Leaving out the even numbers halves it again.' },
    { q: 'What if the primes in a far away range are wanted?', a: 'If they lie between a trillion and a trillion plus a million, a list from the start would be too long. Find the primes up to the root first, a million here, and let them cross out only inside the range.' },
    { q: 'How many primes are there up to n?', a: 'About n divided by its natural logarithm. For a million that gives 72,382, the true number is 78,498. The estimate gets better the larger n is.' },
  ],
  related: ['is-it-a-prime-number'],
}
