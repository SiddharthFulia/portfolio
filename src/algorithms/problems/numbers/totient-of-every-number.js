const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
const some = (list, most = 5) => (list.length > most ? `${list.slice(0, most - 1).join(', ')} and so on` : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const allCounts = (n) => { const list = range(0, n + 1); for (let d = 1; d <= n; d++) for (let m = 2 * d; m <= n; m += d) list[m] -= list[d]; return list }
const short = (top, bottom) => `${top / gcd(top, bottom)}/${bottom / gcd(top, bottom)}`

// All fractions with one bottom, five side by side. `write` says how each is written, `look` which tone it gets.
// Of more than 15 only the first ones are drawn
const DRAWN = 15
function fractions(bottom, write, look) {
  const some = Math.min(bottom, DRAWN), more = (top) => bottom > DRAWN && top === DRAWN
  const tone = {}, rows = range(0, Math.ceil(some / 5)).map((r) => range(5 * r + 1, Math.min(some, 5 * r + 5) + 1))
  rows.forEach((row, r) => row.forEach((top, c) => { const t = !more(top) && look(top); if (t) (tone[t] ??= []).push([r, c]) }))
  return { rows: rows.map((row) => row.map((top) => (more(top) ? '…' : write(top, bottom)))), tone }
}
// The count of each bottom, ten at most: the last ones of the list
function counts(list, n, tone = {}) {
  const show = range(Math.max(1, n - 9), n + 1)
  return { rows: [show.map((d) => list[d] ?? '')], top: show, tone: Object.fromEntries(Object.entries(tone).map(([t, all]) => [t, all.filter((d) => show.includes(d)).map((d) => [0, show.indexOf(d)])])) }
}

export default {
  rank: 655,
  title: 'Fractions that cannot be shortened',
  known: ["Euler's totient function"],
  also: ['totient of every number up to n', 'phi sieve', 'count reduced fractions', 'farey fractions'],
  level: 'medium',
  sections: ['number-theory'],
  tags: ['maths', 'counting', 'primes'],
  topics: ['sieve'],
  about: 'For each bottom number up to n, count the fractions that are already as short as possible, all in one go.',

  task: [
    'The fraction 4/10 can be shortened to 2/5, because 4 and 10 can both be divided by 2. The fraction 3/10 cannot be shortened, since no number above 1 divides both 3 and 10.',
    'Take all fractions with the bottom `d`: 1/d, 2/d, 3/d and so on up to d/d. How many of them cannot be shortened? Answer this for every bottom from 1 to `n`, and return the list of the `n` counts. The fraction 1/1 cannot be shortened, so the first count is 1.',
  ],
  call: {
    name: 'shortest',
    takes: { n: { type: 'int', label: 'Largest bottom', min: 1, max: 50000, most: 40 } },
    gives: 'int[]',
  },
  examples: [
    { in: { n: 10 }, out: [1, 1, 2, 2, 4, 2, 6, 4, 6, 4], why: 'With the bottom 10 there are 1/10, 3/10, 7/10 and 9/10, so the last count is 4. With the bottom 7 only 7/7 can be shortened.' },
    { in: { n: 6 }, out: [1, 1, 2, 2, 4, 2], why: 'For 6 only 1/6 and 5/6 stay: 2/6 is 1/3, 3/6 is 1/2, 4/6 is 2/3 and 6/6 is 1/1.' },
    { in: { n: 1 }, out: [1], why: 'There is only the fraction 1/1.' },
  ],
  limits: [
    { is: 'n from 1 to 50,000', so: 'There are 1,250,025,000 fractions with these bottoms. That is too many to test one by one.' },
  ],
  hints: [
    'Write down 1/10 up to 10/10 and shorten each one as far as it goes. Which bottoms do you see?',
    'What do these bottoms have to do with 10? And how many of the shortest fractions with the bottom 5 are among them?',
    'If you know the counts for 1, 2 and 5, how do you get the one for 10 without looking at a single fraction?',
  ],
  asks: {
    views: { tenths: { type: 'grid', label: 'all fractions with the bottom 10' }, counts: { type: 'grid', label: 'bottom, and how many cannot be shortened' } },
    *steps() {
      const own = (k) => gcd(k, 10) === 1, plain = (k, d) => `${k}/${d}`, list = [undefined, 1, 1, 2, 2, 4, 2, 6, 4, 6, 4]
      yield { say: 'These are the ten fractions with the bottom 10.', tenths: fractions(10, plain, () => null), counts: counts([], 10) }
      yield { say: '4/10 does not count: 4 and 10 can be divided by 2, so it is the same as 2/5.', tenths: fractions(10, plain, (k) => (k === 4 ? 'bad' : null)), counts: counts([], 10) }
      yield { say: '1, 3, 7 and 9 have nothing in common with 10. So the count for the bottom 10 is 4.', tenths: fractions(10, plain, (k) => (own(k) ? 'good' : 'gone')), counts: counts([...Array(10), 4], 10, { now: [10] }) }
      yield { say: 'The same is wanted for every bottom from 1 to 10. Return the ten counts as a list.', counts: counts(list, 10, { good: range(1, 11) }) }
    },
  },
  cases: [
    { name: 'Up to two', in: { n: 2 } },
    { name: 'Ends with a prime', in: { n: 13 } },
    { name: 'Ends with a power of two', in: { n: 16 } },
    { name: 'Ends with a prime squared', in: { n: 25 } },
    { name: 'Three different primes', in: { n: 30 } },
    { name: 'Up to one hundred', in: { n: 100 } },
  ],
  large: [2000, 50000],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.9), n) : r.int(1, 40) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'try-to-shorten-each',
      name: 'Try to shorten every fraction',
      time: 'O(n² log n)', space: 'O(1)',
      cost: 'About n · n / 2 fractions, and up to log n divisions for each to find the common divisor. The list of the results is not counted as memory.',
      idea: ['Go through all bottoms, and for each one through all tops. Find the largest number that divides both. If it is 1, the fraction cannot be shortened, so count it.'],
      right: 'A fraction can be shortened exactly when some number above 1 divides its top and its bottom. Then the largest common divisor is above 1 as well. Every fraction is looked at once, so the counts are right.',
      use: 'For small `n`, or to check a faster way.',
      views: { fractions: { type: 'grid', label: 'fractions with this bottom' }, counts: { type: 'grid', label: 'bottom, and how many cannot be shortened' } },
      *steps({ n }) {
        const list = [], full = allCounts(n)
        yield { at: 'begin', say: `The bottoms go from 1 to ${n}. For each of them look at every fraction.`, vars: { n }, fractions: fractions(1, (k) => `${k}/1`, () => null), counts: counts([], n) }
        const stops = n > 40 ? [...range(1, 11), n] : range(1, n + 1)
        for (const d of stops) {
          for (const x of range(list.length, d + 1)) list[x] = full[x]
          const own = range(1, d + 1).filter((k) => gcd(k, d) === 1)
          yield { at: ['try', 'write'], say: `${some(own.map((k) => `${k}/${d}`), 8)} cannot be shortened. So the count for the bottom ${d} is ${own.length}.`, vars: { n, bottom: d, count: own.length }, fractions: fractions(d, (k) => `${k}/${d}`, (k) => (gcd(k, d) === 1 ? 'good' : 'gone')), counts: counts(list, n, { now: [d] }) }
        }
        yield { at: 'end', say: `All bottoms up to ${n} are done. These are the counts.`, vars: { n }, counts: counts(list, n, { good: range(1, n + 1) }) }
        return full.slice(1)
      },
      code: {
        python: `
from math import gcd

def shortest(n):
    counts = []                              #@ begin
    for bottom in range(1, n + 1):
        count = 0
        for top in range(1, bottom + 1):
            if gcd(top, bottom) == 1:        #@ try
                count += 1                   #@ try
        counts.append(count)                 #@ write
    return counts                            #@ end
`,
        js: `
function gcd(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

function shortest(n) {
  const counts = [];                         //@ begin
  for (let bottom = 1; bottom <= n; bottom++) {
    let count = 0;
    for (let top = 1; top <= bottom; top++) {
      if (gcd(top, bottom) === 1) count++;   //@ try
    }
    counts.push(count);                      //@ write
  }
  return counts;                             //@ end
}
`,
        java: `
class Solution {
  static int gcd(int a, int b) {
    while (b > 0) {
      int rest = a % b;
      a = b;
      b = rest;
    }
    return a;
  }

  static int[] shortest(int n) {
    int[] counts = new int[n];               //@ begin
    for (int bottom = 1; bottom <= n; bottom++) {
      int count = 0;
      for (int top = 1; top <= bottom; top++) {
        if (gcd(top, bottom) == 1) count++;  //@ try
      }
      counts[bottom - 1] = count;            //@ write
    }
    return counts;                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int common(int a, int b) {
  while (b > 0) {
    int rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

vector<int> shortest(int n) {
  vector<int> counts;                        //@ begin
  for (int bottom = 1; bottom <= n; bottom++) {
    int count = 0;
    for (int top = 1; top <= bottom; top++) {
      if (common(top, bottom) == 1) count++; //@ try
    }
    counts.push_back(count);                 //@ write
  }
  return counts;                             //@ end
}
`,
      },
    },
    {
      id: 'sort-by-shortest-bottom',
      name: 'Subtract what belongs to a smaller bottom',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Bottom 1 visits n - 1 larger ones, bottom 2 half as many, bottom 3 a third. For 50,000 that is 498,725 subtractions together.',
      idea: [
        'Shorten the ten tenths as far as possible, and they sort themselves: 1/1 has the bottom 1, 1/2 has the bottom 2, four have the bottom 5, and four keep the 10. Only 1, 2 and 5 appear, the divisors of 10. And for each of them you see all its short fractions, none is missing.',
        'So 10 = 1 + 1 + 4 + 4. If the counts for 1, 2 and 5 are known, the one for 10 is what remains. Begin with `count[d] = d` and go up through the bottoms. The count of `d` is finished when its turn comes. Then subtract it from all larger multiples of `d`.',
      ],
      right: [
        'Each of the `m` fractions with the bottom `m` has one shortest form, and its bottom `d` divides `m`. The other way around, each short fraction with such a bottom `d` can be written with the bottom `m`: multiply top and bottom by `m / d`. So the number of fractions in the group of `d` is exactly the count of `d`.',
        'What is left after subtracting all groups with a smaller bottom are the fractions that stay with `m`. All divisors below `m` had their turn before `m`, so the count is finished in time.',
      ],
      use: 'When you want a short program without primes. The same way works whenever groups with the divisors of a number add up to something you know.',
      views: { fractions: { type: 'grid', label: 'fractions with the last bottom, shortened' }, counts: { type: 'grid', label: 'bottom, and what is left of its count' } },
      *steps({ n }) {
        const list = range(0, n + 1), draw = (d, tone) => (n <= DRAWN && { fractions: fractions(n, short, (k) => { const own = n / gcd(k, n); return own === d ? tone : own < d ? 'gone' : null }) })
        yield { at: 'begin', say: `Begin with all fractions: bottom ${n} has ${n} of them.${n <= DRAWN ? ' In the picture each one is already written as short as possible.' : ''}`, vars: { n }, ...draw(0), counts: counts(list, n) }
        const last = Math.floor(n / 2)
        for (const d of range(1, last + 1)) {
          const multiples = range(2, Math.floor(n / d) + 1).map((k) => k * d)
          for (const m of multiples) list[m] -= list[d]
          if (last > 40 && d > 12) continue
          yield { at: ['known', 'less'], say: `Bottom ${d} is finished, its count is ${list[d]}. ${list[d] === 1 ? 'This fraction hides' : `These ${list[d]} hide`} in ${some(multiples)} too: subtract ${list[d]} there.`, vars: { n, bottom: d, count: list[d] }, ...draw(d, 'bad'), counts: counts(list, n, { now: [d], pair: multiples }) }
        }
        yield { at: 'end', say: `${n > 1 ? `The bottoms above ${last} have no larger multiple up to ${n}. ` : ''}So all counts are finished.`, vars: { n }, ...draw(n, 'good'), counts: counts(list, n, { good: range(1, n + 1) }) }
        return list.slice(1)
      },
      code: {
        python: `
def shortest(n):
    count = list(range(n + 1))               #@ begin
    for d in range(1, n + 1):
        own = count[d]                       #@ known
        for multiple in range(2 * d, n + 1, d):
            count[multiple] -= own           #@ less
    return count[1:]                         #@ end
`,
        js: `
function shortest(n) {
  const count = Array.from({ length: n + 1 }, (_, d) => d);   //@ begin
  for (let d = 1; d <= n; d++) {
    const own = count[d];                    //@ known
    for (let multiple = 2 * d; multiple <= n; multiple += d) {
      count[multiple] -= own;                //@ less
    }
  }
  return count.slice(1);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortest(int n) {
    int[] count = new int[n + 1];
    for (int d = 1; d <= n; d++) count[d] = d;   //@ begin
    for (int d = 1; d <= n; d++) {
      int own = count[d];                    //@ known
      for (int multiple = 2 * d; multiple <= n; multiple += d) {
        count[multiple] -= own;              //@ less
      }
    }
    return Arrays.copyOfRange(count, 1, n + 1);   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> shortest(int n) {
  vector<int> count(n + 1);
  for (int d = 1; d <= n; d++) count[d] = d; //@ begin
  for (int d = 1; d <= n; d++) {
    int own = count[d];                      //@ known
    for (int multiple = 2 * d; multiple <= n; multiple += d) {
      count[multiple] -= own;                //@ less
    }
  }
  return vector<int>(count.begin() + 1, count.end());   //@ end
}
`,
      },
    },
    {
      id: 'every-prime-takes-its-share',
      name: 'Let every prime take its share',
      time: 'O(n log log n)', space: 'O(n)',
      cost: 'Only the primes go through their multiples, and there are few of them. For 50,000 that is 129,954 visits, a quarter of the work before.',
      idea: [
        'A fraction can be shortened when some prime divides top and bottom. Take the bottom 10. Its primes are 2 and 5. The 2 removes every second top: 5 of the 10 fractions go, and 1, 3, 5, 7 and 9 stay. The 5 removes every fifth of those that stay: only 5/10 is left to go. That leaves 4.',
        'So begin with `count[m] = m`. Each prime `p` goes to all its multiples `m` and takes the `p`-th part of what is there. Whether a number is prime shows on the way: when its turn comes and its count is still untouched, no smaller prime divides it.',
      ],
      right: 'Why does the 5 still take exactly a fifth, although the even tops are gone? Its multiples are 5 times 1, 5 times 2 and so on, up to the bottom. Of these every second one is even, just as with all other tops. So among the odd ones the multiples of 5 are still a fifth. With more primes it is the same, because no prime cares for the others.',
      use: 'This is the usual way for large `n`, and it fits well if you need the primes anyway.',
      views: { fractions: { type: 'grid', label: 'fractions with the last bottom' }, counts: { type: 'grid', label: 'bottom, and what is left of its count' } },
      *steps({ n }) {
        const list = range(0, n + 1), used = [], draw = (p) => (n <= DRAWN && { fractions: fractions(n, (k) => `${k}/${n}`, (k) => (p === 'end' ? (gcd(k, n) === 1 ? 'good' : 'gone') : used.some((q) => n % q === 0 && k % q === 0) ? 'gone' : p && n % p === 0 && k % p === 0 ? 'bad' : null)) })
        yield { at: 'begin', say: `Begin with all fractions: for the bottom ${n} the tops go from 1 to ${n}.`, vars: { n }, ...draw(), counts: counts(list, n) }
        for (const p of range(2, n + 1)) {
          if (list[p] !== p) continue
          const before = list[n], multiples = range(1, Math.floor(n / p) + 1).map((k) => k * p)
          for (const m of multiples) list[m] -= list[m] / p
          if (n > 100 && p > 30) continue
          const part = p === 2 ? 'half' : `1/${p}`
          yield { at: ['prime', 'share'], say: `${p} is untouched, so it is prime. It takes ${part} from ${some(multiples)}.${n % p === 0 ? ` For bottom ${n} that is ${before / p} of ${before}.` : ''}`, vars: { n, prime: p }, ...draw(p), counts: counts(list, n, { now: [p], pair: multiples.slice(1) }) }
          used.push(p)
        }
        yield { at: 'end', say: `All primes up to ${n} have taken their share. The counts are finished.`, vars: { n }, ...draw('end'), counts: counts(list, n, { good: range(1, n + 1) }) }
        return list.slice(1)
      },
      code: {
        python: `
def shortest(n):
    count = list(range(n + 1))               #@ begin
    for p in range(2, n + 1):
        if count[p] == p:                    #@ prime
            for m in range(p, n + 1, p):
                count[m] -= count[m] // p    #@ share
    return count[1:]                         #@ end
`,
        js: `
function shortest(n) {
  const count = Array.from({ length: n + 1 }, (_, d) => d);   //@ begin
  for (let p = 2; p <= n; p++) {
    if (count[p] !== p) continue;            //@ prime
    for (let m = p; m <= n; m += p) {
      count[m] -= count[m] / p;              //@ share
    }
  }
  return count.slice(1);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortest(int n) {
    int[] count = new int[n + 1];
    for (int d = 1; d <= n; d++) count[d] = d;   //@ begin
    for (int p = 2; p <= n; p++) {
      if (count[p] != p) continue;           //@ prime
      for (int m = p; m <= n; m += p) {
        count[m] -= count[m] / p;            //@ share
      }
    }
    return Arrays.copyOfRange(count, 1, n + 1);   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> shortest(int n) {
  vector<int> count(n + 1);
  for (int d = 1; d <= n; d++) count[d] = d; //@ begin
  for (int p = 2; p <= n; p++) {
    if (count[p] != p) continue;             //@ prime
    for (int m = p; m <= n; m += p) {
      count[m] -= count[m] / p;              //@ share
    }
  }
  return vector<int>(count.begin() + 1, count.end());   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tests only whether the top divides the bottom',
      js: `
function shortest(n) {
  const counts = [];
  for (let d = 1; d <= n; d++) {
    let count = 1;
    for (let top = 2; top <= d; top++) if (d % top !== 0) count++;
    counts.push(count);
  }
  return counts;
}
`,
    },
    {
      name: 'Subtracts only the fraction 1/1 and the halves',
      js: `
function shortest(n) {
  const counts = [];
  for (let d = 1; d <= n; d++) counts.push(d === 1 ? 1 : d % 2 ? d - 1 : d / 2);
  return counts;
}
`,
    },
    {
      name: 'Counts d/d as a short fraction',
      js: `
function shortest(n) {
  const count = Array.from({ length: n + 1 }, (_, d) => d);
  for (let p = 2; p <= n; p++) {
    if (count[p] !== p) continue;
    for (let m = p; m <= n; m += p) count[m] -= count[m] / p;
  }
  return count.slice(1).map((x, i) => (i ? x + 1 : x));
}
`,
    },
    {
      name: 'Lets a prime take its share once for each time it is in the number',
      js: `
function shortest(n) {
  const counts = [];
  for (let d = 1; d <= n; d++) {
    let count = d, rest = d;
    for (let p = 2; p <= rest; p++) while (rest % p === 0) { count -= Math.floor(count / p); rest /= p; }
    counts.push(count);
  }
  return counts;
}
`,
    },
  ],
  mistakes: [
    { title: 'Testing whether the top divides the bottom', text: '4 does not divide 6, and still 4/6 can be shortened to 2/3. What counts is a common divisor of both, and that can be smaller than the top.', wrong: 'Tests only whether the top divides the bottom', shows: { n: 6 } },
    { title: 'Taking a share twice', text: '4 is 2 · 2, but the prime 2 takes its half only once. All even tops are gone after that. Taking a half again would leave 1 for the bottom 4, although 1/4 and 3/4 both stay.', wrong: 'Lets a prime take its share once for each time it is in the number', shows: { n: 4 } },
    { title: 'Subtracting a count that is not finished', text: 'If you go through the bottoms from the largest down, `count[5]` is still 5 when it is taken from 10. The order has to be upwards, so that every count has lost its hidden fractions before it is used.' },
    { title: 'Forgetting that d/d belongs to the bottom 1', text: 'The fraction 7/7 is the same as 1/1, so a prime `d` has `d - 1` short fractions and not `d`. Only for the bottom 1 itself does the 1/1 count.', wrong: 'Counts d/d as a short fraction', shows: { n: 2 } },
  ],
  questions: [
    { q: 'How many different values do all these fractions have?', a: 'Add up the counts. Each value has exactly one shortest form, so it is counted once. Up to the bottom 10 there are 55 fractions, but only 32 different values.' },
    { q: 'How likely is it that a fraction cannot be shortened?', a: 'About 61 of 100. Up to the bottom 1,000 it is 304,192 of 500,500. The share comes closer and closer to 6 / π², and nobody expects a circle to turn up here.' },
    { q: 'Why are all counts from the bottom 3 on even?', a: 'The short fractions come in pairs. If 3/10 cannot be shortened, 7/10 cannot either, because both together make a whole. The partner would only be the same fraction for 1/2.' },
    { q: 'I need only one of the counts. Is there a shorter way?', a: 'Yes. Split this number into its primes and let each of them take its share once. That needs only about √n steps and no list.' },
  ],
  related: ['count-numbers-without-common-factor', 'how-many-divisors-has-every-number', 'all-primes-up-to-n', 'greatest-common-divisor'],
}
