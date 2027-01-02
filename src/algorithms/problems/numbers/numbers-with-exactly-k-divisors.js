const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43], LIMIT = 9000000000000000
const waysOf = (n) => { let c = 0; for (let d = 1; d * d <= n; d++) if (n % d === 0) c += d * d === n ? 1 : 2; return c }
const divisors = (n) => range(1, n + 1).filter((d) => n % d === 0)
const smallest = (k) => {
  let best = LIMIT + 1
  const go = (i, left, most, value) => {
    if (left === 1) { best = Math.min(best, value); return }
    for (let e = 1; e <= most && value <= Math.floor((best - 1) / PRIMES[i]); e++) { value *= PRIMES[i]; if (left % (e + 1) === 0) go(i + 1, left / (e + 1), e, value) }
  }
  go(0, k, k, 1)
  return best > LIMIT ? -1 : best
}
// Those k whose answer a walk from 1 upwards still reaches
const NEAR = [1, 2, 3, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30, 32, 35, 36, 40, 42, 45, 48, 50, 54, 60]
const short = (x) => (x > LIMIT ? '–' : x > 99999 ? 'large' : x)
const say = (x) => x.toLocaleString('en-US')
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const splits = (n, most) => n === 1 || range(2, Math.min(n, most) + 1).some((f) => n % f === 0 && splits(n / f, f))
const times = (e) => (e === 1 ? 'once' : e === 2 ? 'twice' : `${e} times`)

// Team sizes, eight in a row
const teams = (n, tone) => { const all = divisors(n); return { rows: range(0, Math.ceil(all.length / 8)).map((r) => all.slice(8 * r, 8 * r + 8)), tone: tone ? { [tone]: all.map((_, i) => [Math.floor(i / 8), i % 8]) } : {} } }

// The search as JavaScript, with the places open where people go wrong
const solution = ({ stop = 'value > Math.floor((best - 1) / PRIMES[i])', wide = '', done = 'left === 1', fits = 'left % (e + 1) === 0', next = 'left / (e + 1)', end = 'best > LIMIT ? -1 : best', begin = 'LIMIT + 1' } = {}) => `
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43], LIMIT = 9000000000000000;

function fewestChildren(k) {
  let best = ${begin};
  const choose = (i, left, most, value) => {
    if (${done}) {
      best = Math.min(best, value);
      return;
    }
    ${wide}
    for (let e = 1; e <= most; e++) {
      if (${stop}) break;
      value *= PRIMES[i];
      if (${fits}) choose(i + 1, ${next}, e, value);
    }
  };
  choose(0, k, k, 1);
  return ${end};
}
`

export default {
  rank: 25005,
  title: 'Numbers with exactly k divisors',
  known: ['highly composite numbers'],
  also: ['smallest number with exactly k divisors', 'number with the given amount of divisors', 'minimal number with k factors', 'inverse of the divisor function'],
  level: 'hard',
  sections: ['number-theory', 'backtracking'],
  parts: { numbers: 'divisors-and-gcd' },
  tags: ['primes', 'maths', 'backtracking', 'dynamic programming'],
  topics: [],
  about: 'How many children must come to the camp so that they can be divided into equal teams in exactly k ways?',

  task: [
    'At a summer camp all children are divided into teams of the same size, and nobody may be left over. With 10 children there are 4 ways: teams of 1, 2, 5 or 10. A single large team counts, and so do teams of one child each.',
    'This year the number of ways has to be exactly `k`. Return the smallest number of children for which that is so. In other words: the smallest whole number with exactly `k` divisors.',
    'If it is larger than 9,000,000,000,000,000, return -1. That happens with `k` = 59, where 2 would have to be multiplied by itself 58 times.',
  ],
  call: {
    name: 'fewestChildren',
    takes: { k: { type: 'int', label: 'Ways to form teams', min: 1, max: 50000, most: 60 } },
    gives: 'long',
  },
  examples: [
    { in: { k: 24 }, out: 360, why: '360 = 2 · 2 · 2 · 3 · 3 · 5 has 24 divisors, from 1, 2, 3, 4, 5 and 6 up to 120, 180 and 360. 420 = 2 · 2 · 3 · 5 · 7 has 24 as well, but it is larger.' },
    { in: { k: 7 }, out: 64, why: '64 has the divisors 1, 2, 4, 8, 16, 32 and 64. 24 is much smaller, but it has 8 of them, and that is one too many.' },
    { in: { k: 1 }, out: 1, why: 'One child alone can only form one team.' },
    { in: { k: 15 }, out: 144, why: '144 is 2 · 2 · 2 · 2 · 3 · 3. With 2 · 2 · 3 · 3 · 3 · 3 = 324 there are 15 ways too.' },
  ],
  limits: [
    { is: 'k from 1 to 50,000', so: 'Most of these k have no answer below the limit. The largest one that has is 41,472.' },
    { is: 'The answer is at most 9,000,000,000,000,000', so: 'Nobody can count up to there. It fits into 64 bits in Java and C++ and is exact in JavaScript, but the product of two such numbers is not.', met: ({ k }) => k === 41472 },
  ],
  hints: [
    'Write 50 as 2 · 5 · 5. How do you build a divisor of it: how many twos can you take, and how many fives? What does that say about how many divisors 50 has?',
    'So each prime that occurs `e` times multiplies the count by `e + 1`, and `k` has to be a product of such factors. To which prime do you give the largest one, if the number shall be small?',
    'What is open is only how `k` is written as a product. Try all ways with factors that never grow, the first for the 2, the next for the 3 and so on. When can you stop a way before it is complete?',
  ],
  asks: {
    views: { sizes: { type: 'grid', label: 'possible team sizes' } },
    *steps() {
      yield { say: 'With 10 children, teams of 1, 2, 5 and 10 work. These are 4 ways.', vars: { k: 24, children: 10, ways: 4 }, sizes: teams(10) }
      yield { say: 'The camp needs exactly 24 ways. 240 children give only 20.', vars: { k: 24, children: 240, ways: 20 }, sizes: teams(240, 'bad') }
      yield { say: '720 children give 30 ways. That is too many, and so it does not count.', vars: { k: 24, children: 720, ways: 30 }, sizes: teams(720, 'bad') }
      yield { say: '420 children give 24 ways. Is there a smaller number?', vars: { k: 24, children: 420, ways: 24 }, sizes: teams(420, 'pair') }
      yield { say: 'Yes: 360 children give 24 ways too, and no number below does. Return 360.', vars: { k: 24, children: 360, ways: 24 }, sizes: teams(360, 'good') }
    },
  },
  hidden: [
    { name: 'Two ways', in: { k: 2 }, breaks: 'Beginning with something other than the 2. The smallest number with two divisors is the smallest prime.' },
    { name: 'Eight ways', in: { k: 8 }, breaks: 'Splitting 8 into 2 · 2 · 2, which gives 2 · 3 · 5 = 30. With 4 · 2 it is 8 · 3 = 24.', catches: ['Splits k into primes'] },
    { name: 'Eleven ways', in: { k: 11 }, breaks: 'Taking a number with at least 11 divisors. 60 has 12 of them, and the first one with exactly 11 is 1,024.', catches: ['Is content with more than k'] },
    { name: 'Ten ways', in: { k: 10 }, breaks: 'Giving the larger exponent to the larger prime. 2 · 3 · 3 · 3 · 3 is 162, and 2 · 2 · 2 · 2 · 3 is 48.', catches: ['Gives the small factors to the small primes'] },
    { name: 'Three primes are better than two', in: { k: 12 }, breaks: 'Stopping after the 2 and the 3. 72 has 12 divisors, and with a 5 it goes down to 60.', catches: ['Stops after two primes'] },
    { name: 'Twenty-seven ways', in: { k: 27 }, breaks: 'Joining factors as soon as they are equal. Here the split into primes is right: 4 · 9 · 25 = 900.', catches: ['Stops after two primes', 'Is content with more than k'] },
    { name: 'Thirty-two ways', in: { k: 32 }, breaks: 'Five primes, 2 · 3 · 5 · 7 · 11 = 2,310. To take the 2 three times and leave out the 11 gives 840.', catches: ['Splits k into primes', 'Stops after two primes'] },
    { name: 'Sixty ways', in: { k: 60 }, breaks: 'Taking the first way to write 60 that comes along. There are 11, and only 5 · 3 · 2 · 2 leads to 5,040.', catches: ['Stops after two primes', 'Gives the small factors to the small primes'] },
    { name: 'The last prime that works', size: 53, make: (r, n) => ({ k: n }), breaks: 'Counting up from 1. For a prime k only a power of 2 will do, and here it has 16 digits.', catches: ['number-by-number', 'Is content with more than k'] },
    { name: 'One prime further', size: 59, make: (r, n) => ({ k: n }), breaks: 'Returning a number above the limit. 2 to the power of 58 has 18 digits, so the answer is -1.', catches: ['number-by-number', 'Forgets the limit'] },
    { name: 'The most ways below the limit', size: 41472, make: (r, n) => ({ k: n }), breaks: 'Too few primes, or a product that is checked after it ran over. The answer needs all primes up to 31, and it is close to the limit.', catches: ['number-by-number', 'Splits k into primes', 'Stops after two primes'] },
    { name: 'A k with very many products', size: 40320, make: (r, n) => ({ k: n }), breaks: 'Looking for a single best rule. There are 2,116 ways to write 40,320 as a product, and the best one is hidden among them.', catches: ['number-by-number', 'Stops after two primes'] },
    { name: 'Many ways, and still too large', size: 46080, make: (r, n) => ({ k: n }), breaks: 'Returning the smallest number without a look at the limit. Here it would have 17 digits.', catches: ['number-by-number', 'Forgets the limit'] },
    { name: 'The largest k', size: 50000, make: (r, n) => ({ k: n }), breaks: 'Multiplying first and comparing then. The prime factor 5 of k occurs five times and makes every product huge.', catches: ['number-by-number', 'Forgets the limit'] },
    { name: 'A large k, by chance', size: 30000, make: 'random', breaks: 'Every rule of thumb for the exponents, and every search that looks at the numbers one by one.', catches: ['number-by-number', 'Splits k into primes'] },
  ],
  random: (r, size) => {
    if (!size) return { k: r.pick(NEAR) }
    // A product of small factors, as long as its number stays below the limit
    let k = 1
    for (let tries = 0; tries < 60; tries++) { const next = k * r.pick([2, 2, 2, 3, 3, 4, 5, 7]); if (next <= size && smallest(next) > 0) k = next }
    return { k }
  },
  worst: (n) => ({ k: n }),

  approaches: [
    {
      id: 'number-by-number',
      name: 'Count the divisors of each number',
      time: 'O(a · √a)', space: 'O(1)', growth: false,
      cost: 'With a for the answer: that many numbers are looked at, and each needs up to √a divisions. Up to a million that takes a moment, up to a quadrillion thousands of years.',
      idea: [
        'Begin with one child, then two, then three. For each number count in how many ways it can be divided into teams, and stop at the first one with exactly `k`.',
        'Divisors come in pairs: if teams of `d` work, there are `n / d` of them, and that is a divisor too. So it is enough to try `d` up to the root of `n` and count two each time. Only when `d · d` is `n` itself it is a single one.',
      ],
      right: 'The numbers come in rising order, and none is left out. So the first one that fits is the smallest. In each pair `d` and `n / d` the smaller one is not above the root, so the count finds both, and it counts a root that is a whole number once.',
      use: 'For small k, or to check a quicker way.',
      views: { block: { type: 'grid', label: 'ways for each number of children' } },
      *steps({ k }) {
        const answer = smallest(k), last = Math.floor(((answer > 0 ? answer : 90) - 1) / 10), blocks = last < 13 ? range(0, last + 1) : answer > 0 ? [0, 1, 2, last] : range(0, 6)
        const draw = (b, upTo) => { const all = range(10 * b + 1, 10 * b + 11); return { rows: [all.map((n) => (n <= upTo ? waysOf(n) : ''))], top: all, tone: { good: all.flatMap((n, i) => (n <= upTo && waysOf(n) === k ? [[0, i]] : [])), kept: all.flatMap((n, i) => (n <= upTo && waysOf(n) > k ? [[0, i]] : [])) } } }
        yield { at: 'begin', say: `Look for the first number with exactly ${k} ${k === 1 ? 'divisor' : 'divisors'}. Begin with one child.`, vars: { k, n: 1 }, block: draw(0, 0) }
        for (const [i, b] of blocks.entries()) {
          const all = range(10 * b + 1, 10 * b + 11), hit = answer > 0 && b === last, counts = all.map(waysOf), most = Math.max(...counts), more = all.filter((n) => waysOf(n) > k)
          if (hit) { yield { at: ['count', 'found'], say: `${i && blocks[i - 1] < b - 1 ? `And so on, up to ${say(answer)}. ` : ''}${say(answer)} has ${k} ${k === 1 ? 'divisor' : 'divisors'}, and no smaller number has exactly that many.`, vars: { k, n: answer }, block: draw(b, answer) }; return answer }
          yield { at: 'count', say: `${all[0]} to ${all[9]}: ${more.length && more[0] !== all[0] ? `${more[0]} has ${waysOf(more[0])} divisors, which is more than ${k}. Exactly ${k} has none of them.` : `the most are ${most} divisors, for ${all[counts.indexOf(most)]}. None of them has ${k}.`}`, vars: { k, n: all[9] }, block: draw(b, all[9]) }
        }
        yield { at: [], say: `And so on. Below 9 quadrillion no number has exactly ${k} divisors, so the answer is -1. To get there by counting takes far too long.`, vars: { k, answer: -1 }, block: draw(blocks.at(-1), 10 * blocks.at(-1) + 10) }
        return -1
      },
      code: {
        python: `
def fewest_children(k):
    for n in range(1, 9 * 10 ** 15 + 1):   #@ begin
        ways, d = 0, 1
        while d * d <= n:                #@ count
            if n % d == 0:               #@ count
                ways += 1 if d * d == n else 2   #@ count
            d += 1
        if ways == k:
            return n                     #@ found
    return -1
`,
        js: `
function fewestChildren(k) {
  for (let n = 1; n <= 9e15; n++) {      //@ begin
    let ways = 0;
    for (let d = 1; d * d <= n; d++) {   //@ count
      if (n % d === 0) {                 //@ count
        ways += d * d === n ? 1 : 2;     //@ count
      }
    }
    if (ways === k) {
      return n;                          //@ found
    }
  }
  return -1;
}
`,
        java: `
class Solution {
  static long fewestChildren(int k) {
    for (long n = 1; n <= 9000000000000000L; n++) {   //@ begin
      int ways = 0;
      for (long d = 1; d * d <= n; d++) {   //@ count
        if (n % d == 0) {                //@ count
          ways += d * d == n ? 1 : 2;    //@ count
        }
      }
      if (ways == k) {
        return n;                        //@ found
      }
    }
    return -1;
  }
}
`,
        cpp: `
long long fewestChildren(int k) {
  for (long long n = 1; n <= 9000000000000000LL; n++) {   //@ begin
    int ways = 0;
    for (long long d = 1; d * d <= n; d++) {   //@ count
      if (n % d == 0) {                  //@ count
        ways += d * d == n ? 1 : 2;      //@ count
      }
    }
    if (ways == k) {
      return n;                          //@ found
    }
  }
  return -1;
}
`,
      },
    },
    {
      id: 'one-prime-at-a-time',
      name: 'A table that takes in one prime after the other',
      time: 'O(k)', space: 'O(k)', growth: false,
      cost: 'Finding the divisors of k takes k steps. After that there are 14 primes with at most 52 powers each, and up to 100 divisors: about 24,000 small steps.',
      idea: [
        'To build a divisor of 2 · 2 · 2 · 3 · 3 · 5 you decide how many twos to take, from none to three, then how many threes, then whether to take the 5. That gives 4 · 3 · 2 = 24 divisors. A prime that occurs `e` times multiplies the count by `e + 1`.',
        'So let a table say for each divisor `d` of `k`: which is the smallest number with exactly `d` divisors, made of the primes used so far? With no prime there is only the 1, which has one divisor.',
        'Take in the next prime `p`. If it occurs `f - 1` times, it brings the factor `f`, and the rest of the number has to have `d / f` divisors. The best one of these stands in the table already.',
      ],
      right: 'Every number with `d` divisors made of the first primes has the last of them some number of times, maybe never, and without it stands a number with `d / f` divisors. If that were not the smallest of its kind, a smaller one in its place would make the whole smaller. So the smallest entries are enough. More than 13 different primes never fit: the product of the first 14 is above the limit.',
      use: 'When you want the smallest number for every divisor of k at once, or do not trust the order of the exponents.',
      views: { table: { type: 'grid', label: 'smallest number with so many divisors' } },
      *steps({ k }) {
        const ds = divisors(k), rows = [ds.map((d) => (d === 1 ? 1 : LIMIT + 1))], names = ['–']
        const draw = (tone = {}, arrows) => ({ table: { rows: rows.map((r) => r.map((x) => (x > (ds.length < 8 ? 9999 : 999) && x <= LIMIT ? 'big' : short(x)))), top: ds, ...(ds.length < 8 && { left: names }), tone, ...(arrows && { arrows }) } })
        yield { at: 'begin', say: 'Without any prime there is only the number 1. It has one divisor.', vars: { k }, ...draw({ now: [[0, 0]] }) }
        let quiet = 0
        for (const [i, p] of PRIMES.entries()) {
          const old = rows.at(-1), next = [...old], from = ds.map(() => 0)
          for (let power = p, f = 2; power <= LIMIT; power *= p, f++) ds.forEach((d, c) => { if (d % f) return; const b = ds.indexOf(d / f); if (old[b] <= Math.floor(LIMIT / power) && old[b] * power < next[c]) { next[c] = old[b] * power; from[c] = f } })
          const better = range(0, ds.length).filter((c) => from[c])
          if (!better.length) { quiet = p; break }
          rows.push(next); names.push(p)
          const c = better.at(-1), f = from[c], b = ds.indexOf(ds[c] / f), r = rows.length - 1
          yield { at: ['prime', 'better'], say: `The ${p} joins in. Best for ${ds[c]} divisors: ${f === 2 ? 'one' : f - 1} of ${f === 2 ? 'it' : 'them'}, for the factor ${f}. The rest needs ${ds[b]}, and ${say(old[b])} has ${ds[b] === 1 ? 'it' : 'them'}: ${old[b] === 1 ? say(next[c]) : `${say(old[b])} · ${say(next[c] / old[b])} = ${say(next[c])}`}.`, vars: { k, p, f }, ...draw({ now: [[r, c]], pair: [[r - 1, b]], kept: better.slice(0, -1).map((x) => [r, x]) }, [[[r - 1, b], [r, c]]]) }
          if (i === PRIMES.length - 1) break
        }
        const out = rows.at(-1).at(-1), r = rows.length - 1
        if (quiet) yield { at: 'prime', say: `The ${quiet} makes no entry smaller, and no larger prime will. The table is done.`, vars: { k, p: quiet }, ...draw() }
        yield { at: 'end', say: out > LIMIT ? `For ${k} divisors there is no number below the limit, so return -1.` : `The smallest number with exactly ${k} ${k === 1 ? 'divisor' : 'divisors'} is ${say(out)}.`, vars: { k, answer: out > LIMIT ? -1 : out }, ...draw({ [out > LIMIT ? 'bad' : 'good']: [[r, ds.length - 1]] }) }
        return out > LIMIT ? -1 : out
      },
      code: {
        python: `
PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]
LIMIT = 9 * 10 ** 15

def fewest_children(k):
    divisors = [d for d in range(1, k + 1) if k % d == 0]   #@ begin
    best = [LIMIT + 1] * (k + 1)         #@ begin
    best[1] = 1                          #@ begin
    for p in PRIMES:
        following = best[:]              #@ prime
        power, f = p, 2                  #@ prime
        while power <= LIMIT:
            for d in divisors:
                if d % f == 0 and best[d // f] <= LIMIT // power:
                    following[d] = min(following[d], best[d // f] * power)   #@ better
            power *= p
            f += 1
        best = following
    return best[k] if best[k] <= LIMIT else -1   #@ end
`,
        js: `
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
const LIMIT = 9000000000000000;

function fewestChildren(k) {
  const divisors = [];                   //@ begin
  for (let d = 1; d <= k; d++) if (k % d === 0) divisors.push(d);   //@ begin
  let best = new Array(k + 1).fill(LIMIT + 1);   //@ begin
  best[1] = 1;                           //@ begin
  for (const p of PRIMES) {
    const next = best.slice();           //@ prime
    let power = p, f = 2;                //@ prime
    while (power <= LIMIT) {
      for (const d of divisors) {
        if (d % f === 0 && best[d / f] <= Math.floor(LIMIT / power)) {
          next[d] = Math.min(next[d], best[d / f] * power);   //@ better
        }
      }
      power *= p;
      f++;
    }
    best = next;
  }
  return best[k] <= LIMIT ? best[k] : -1;   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static final int[] PRIMES = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43};
  static final long LIMIT = 9000000000000000L;

  static long fewestChildren(int k) {
    List<Integer> divisors = new ArrayList<>();   //@ begin
    for (int d = 1; d <= k; d++) if (k % d == 0) divisors.add(d);   //@ begin
    long[] best = new long[k + 1];       //@ begin
    Arrays.fill(best, LIMIT + 1);        //@ begin
    best[1] = 1;                         //@ begin
    for (int p : PRIMES) {
      long[] next = best.clone();        //@ prime
      long power = p;                    //@ prime
      int f = 2;                         //@ prime
      while (power <= LIMIT) {
        for (int d : divisors) {
          if (d % f == 0 && best[d / f] <= LIMIT / power) {
            next[d] = Math.min(next[d], best[d / f] * power);   //@ better
          }
        }
        power *= p;
        f++;
      }
      best = next;
    }
    return best[k] <= LIMIT ? best[k] : -1;   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

const int PRIMES[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43};
const long long LIMIT = 9000000000000000LL;

long long fewestChildren(int k) {
  vector<int> divisors;                  //@ begin
  for (int d = 1; d <= k; d++) if (k % d == 0) divisors.push_back(d);   //@ begin
  vector<long long> best(k + 1, LIMIT + 1);   //@ begin
  best[1] = 1;                           //@ begin
  for (int p : PRIMES) {
    vector<long long> following = best;  //@ prime
    long long power = p;                 //@ prime
    int f = 2;                           //@ prime
    while (power <= LIMIT) {
      for (int d : divisors) {
        if (d % f == 0 && best[d / f] <= LIMIT / power) {
          following[d] = min(following[d], best[d / f] * power);   //@ better
        }
      }
      power *= p;
      f++;
    }
    best = following;
  }
  return best[k] <= LIMIT ? best[k] : -1;   //@ end
}
`,
      },
    },
    {
      id: 'falling-factors',
      name: 'Write k as a product with falling factors',
      time: 'O(w)', space: 'O(log k)', growth: false,
      cost: 'With w for the ways to write k as a product: at most 2,116 for the k up to 50,000 that have an answer. Ways that grow too large are cut off early, so most of them are never finished.',
      idea: [
        'Each prime that occurs `e` times brings the factor `e + 1`, and all factors together have to make `k`. So every way to write `k` as a product gives a number: 24 = 4 · 3 · 2 stands for three twos, two threes and one 5.',
        'Only one order is worth a look: the largest factor for the 2, the next one for the 3, and so on downwards. That leaves few ways, and they can all be tried one after the other.',
        'Carry the number along while a way is built. As soon as it is not smaller than the best one so far, leave this way. Taking the prime once more would only make it larger.',
      ],
      right: [
        'Suppose a larger prime `q` occurs more often than a smaller one `p`. Let the two swap their exponents: the count of divisors stays the same, and some factors `q` become `p`. The number gets smaller, so it was not the best. That also goes for a prime that is left out while a larger one is used.',
        'So the best number has falling exponents on the first primes, and it belongs to exactly one way with falling factors. The search leaves a way only when its number has reached the best one, and more factors never make a number smaller.',
      ],
      use: 'For this question, and whenever a count of divisors is given and the smallest number is wanted.',
      views: { found: { type: 'grid', label: 'factors for each prime, and the number' } },
      *steps({ k }) {
        let wide = 1
        const probe = (left, most, depth) => { if (left === 1) { wide = Math.max(wide, depth); return } for (let f = 2; f <= Math.min(left, most); f++) if (left % f === 0) probe(left / f, f, depth + 1) }
        probe(k, k, 0)
        const lines = []
        let best = LIMIT + 1
        const draw = (path, value, tone) => {
          const row = (factors, n) => [...range(0, wide).map((i) => factors[i] ?? ''), short(n)], all = [...lines, ...(path ? [{ path, value, tone }] : [])], low = Math.min(...lines.filter((l) => l.tone === 'kept').map((l) => l.value))
          return { rows: all.length ? all.map((l) => row(l.path, l.value)) : [row([], 1)], top: [...PRIMES.slice(0, wide), 'n'], tone: all.reduce((t, l, r) => { const name = l.tone === 'kept' ? (l.value === low && !path ? 'good' : 'kept') : l.tone; (t[name] ??= []).push(...(name === 'now' ? [[r, l.path.length - 1], [r, wide]] : name === 'bad' ? [[r, wide]] : range(0, wide + 1).map((c) => [r, c]))); return t }, {}) }
        }
        function* go(i, left, most, value, path) {
          if (left === 1) {
            const better = value < best
            if (better) best = value
            lines.push({ path, value, tone: 'kept' })
            yield { at: 'done', say: `${path.length ? `${path.join(' · ')} = ${k} is complete` : 'The product of no factors is 1'}: ${value === 1 ? 'the number is 1' : `the number is ${path.map((f, j) => (f > 2 ? `${PRIMES[j]}^${f - 1}` : PRIMES[j])).join(' · ')}${path.length > 1 || path[0] > 2 ? ` = ${say(value)}` : ''}`}.${lines.filter((l) => l.tone === 'kept').length > 1 ? ' That is better than before.' : ''}`, vars: { left, value, best }, found: draw() }
            return
          }
          const p = PRIMES[i], at = value
          for (let e = 1; e <= most; e++) {
            if (value > Math.floor((best - 1) / p)) {
              const open = range(e + 1, Math.min(most + 1, left) + 1).filter((f) => left % f === 0)
              if (open.length) {
                lines.push({ path: [...path, open[0]], value: value * p, tone: 'bad' })
                yield { at: 'stop', say: best > LIMIT ? `${times(e)[0].toUpperCase()}${times(e).slice(1)} the ${p}: that is above the limit already. Leave it.` : `Factor ${open[0]} for the ${p}: with ${e === 1 ? `one ${p}` : `${e} of them`} it is ${say(value * p)}, not below ${say(best)}. ${e < open[0] - 1 ? 'And more are needed. ' : ''}Leave it.`, vars: { left, value, best: short(best) }, found: draw() }
              }
              break
            }
            value *= p
            if (left % (e + 1) === 0) {
              const rest = left / (e + 1), here = [...path, e + 1]
              yield { at: 'take', say: `Factor ${e + 1} for the ${p}: take it ${times(e)}. ${at === 1 ? '' : `${say(at)} becomes ${say(value)}. `}${rest === 1 ? 'Nothing is left of ' + k + '.' : splits(rest, e + 1) ? `${left} / ${e + 1} = ${rest} is left for the next primes, no factor above ${e + 1}.` : `${left} / ${e + 1} = ${rest} is left, but factors up to ${e + 1} cannot make it. This way ends here.`}`, vars: { left: rest, value, best: short(best) }, found: draw(here, value, 'now') }
              yield* go(i + 1, rest, e, value, here)
            }
          }
        }
        yield { at: 'begin', say: `${k} has to be written as a product. The first factor belongs to the 2, the next to the 3, and none is larger than the one before.`, vars: { left: k, value: 1, best: '–' }, found: draw() }
        yield* go(0, k, k, 1, [])
        yield { at: 'end', say: best > LIMIT ? `Every way leads above the limit. Return -1.` : `All other ways would be larger. The smallest number with ${k} ${k === 1 ? 'divisor' : 'divisors'} is ${say(best)}.`, vars: { best: best > LIMIT ? -1 : best }, found: draw() }
        return best > LIMIT ? -1 : best
      },
      code: {
        python: `
PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]
LIMIT = 9 * 10 ** 15

def fewest_children(k):
    best = LIMIT + 1                     #@ begin

    def choose(i, left, most, value):
        nonlocal best
        if left == 1:
            best = min(best, value)      #@ done
            return
        for e in range(1, most + 1):
            if value > (best - 1) // PRIMES[i]:   #@ stop
                break                    #@ stop
            value *= PRIMES[i]
            if left % (e + 1) == 0:
                choose(i + 1, left // (e + 1), e, value)   #@ take

    choose(0, k, k, 1)
    return best if best <= LIMIT else -1   #@ end
`,
        js: `
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
const LIMIT = 9000000000000000;

function fewestChildren(k) {
  let best = LIMIT + 1;                  //@ begin

  function choose(i, left, most, value) {
    if (left === 1) {
      best = Math.min(best, value);      //@ done
      return;
    }
    for (let e = 1; e <= most; e++) {
      if (value > Math.floor((best - 1) / PRIMES[i])) {   //@ stop
        break;                           //@ stop
      }
      value *= PRIMES[i];
      if (left % (e + 1) === 0) {
        choose(i + 1, left / (e + 1), e, value);   //@ take
      }
    }
  }

  choose(0, k, k, 1);
  return best <= LIMIT ? best : -1;      //@ end
}
`,
        java: `
class Solution {
  static final int[] PRIMES = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43};
  static final long LIMIT = 9000000000000000L;
  static long best;

  static void choose(int i, int left, int most, long value) {
    if (left == 1) {
      best = Math.min(best, value);      //@ done
      return;
    }
    for (int e = 1; e <= most; e++) {
      if (value > (best - 1) / PRIMES[i]) {   //@ stop
        break;                           //@ stop
      }
      value *= PRIMES[i];
      if (left % (e + 1) == 0) {
        choose(i + 1, left / (e + 1), e, value);   //@ take
      }
    }
  }

  static long fewestChildren(int k) {
    best = LIMIT + 1;                    //@ begin
    choose(0, k, k, 1);
    return best <= LIMIT ? best : -1;    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

const int PRIMES[] = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43};
const long long LIMIT = 9000000000000000LL;

void choose(int i, int left, int most, long long value, long long& best) {
  if (left == 1) {
    best = min(best, value);             //@ done
    return;
  }
  for (int e = 1; e <= most; e++) {
    if (value > (best - 1) / PRIMES[i]) {   //@ stop
      break;                             //@ stop
    }
    value *= PRIMES[i];
    if (left % (e + 1) == 0) {
      choose(i + 1, left / (e + 1), e, value, best);   //@ take
    }
  }
}

long long fewestChildren(int k) {
  long long best = LIMIT + 1;            //@ begin
  choose(0, k, k, 1, best);
  return best <= LIMIT ? best : -1;      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Splits k into primes', js: `
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];

function fewestChildren(k) {
  const factors = [];
  for (let p = 2; p * p <= k; p++) while (k % p === 0) { factors.push(p); k /= p; }
  if (k > 1) factors.push(k);
  factors.reverse();
  let value = 1;
  for (const [i, f] of factors.entries()) for (let e = 1; e < f && value < 9e15; e++) value *= PRIMES[i];
  return value <= 9e15 ? value : -1;
}
` },
    { name: 'Stops after two primes', js: solution({ wide: 'if (i === 2) return;' }) },
    { name: 'Is content with more than k', js: solution({ done: 'left <= 1', fits: 'true' }) },
    { name: 'Gives the small factors to the small primes', js: `
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];

function fewestChildren(k) {
  let best = Infinity;
  const choose = (i, left, least, value) => {
    if (left === 1) best = Math.min(best, value);
    for (let f = least; f <= left && f < 60; f++) {
      if (left % f === 0) choose(i + 1, left / f, f, value * PRIMES[i] ** (f - 1));
    }
  };
  choose(0, k, 2, 1);
  return best <= 9e15 ? best : -1;
}
` },
    { name: 'Forgets the limit', js: solution({ begin: 'Infinity', stop: 'value > best / PRIMES[i]', end: 'best' }) },
  ],
  mistakes: [
    { title: 'Believing that many small factors are best', text: '8 = 2 · 2 · 2 gives 2 · 3 · 5 = 30. But two more twos cost only a factor of 4, which is less than the 5. So 4 · 2 wins with 24, and how far to join factors cannot be read from k alone.', wrong: 'Splits k into primes', shows: { k: 8 } },
    { title: 'Taking a number with more divisors', text: 'The smallest number with at least 7 divisors is 24. It has 8, and for exactly 7 you have to go up to 64. Above all with a prime k, only a power of 2 is left.', wrong: 'Is content with more than k', shows: { k: 5 } },
    { title: 'Putting the exponents the wrong way round', text: 'A high exponent belongs to the 2, not to the last prime. 2 · 3 · 3 · 3 · 3 and 2 · 2 · 2 · 2 · 3 have the same number of divisors, and the first one is more than three times as large.', wrong: 'Gives the small factors to the small primes', shows: { k: 14 } },
    { title: 'Stopping too early with new primes', text: 'The 5 costs a factor of 5, but it doubles the number of divisors. For 12 divisors 4 · 3 · 5 = 60 beats 8 · 9 = 72. For 41,472 divisors eleven different primes are needed.', wrong: 'Stops after two primes', shows: { k: 40 } },
    { title: 'Multiplying before comparing', text: 'With a k of 50,000 the 2 alone would be multiplied thousands of times. In Java and C++ the number runs over and can come out small again, even as 0. So ask first: is the value larger than the limit divided by the prime?' },
  ],
  questions: [
    { q: 'How many divisors does a number have?', a: 'Write it as a product of primes, add 1 to each exponent, and multiply. 600 = 2³ · 3 · 5² has (3 + 1) · (1 + 1) · (2 + 1) = 24. For each prime you choose how often the divisor contains it, and the choices do not depend on each other.' },
    { q: 'Why is there no simple formula for the exponents?', a: 'Because it is a trade between primes. To join two factors into one saves the last prime, but costs high powers of a small one. Which is cheaper depends on how large the last prime is, and that depends on all other factors.' },
    { q: 'When does a small answer exist?', a: 'When k itself has many small factors. For k = 720 the answer has 8 digits. For k = 719, a prime, it would be 2 to the power of 718, a number with 217 digits.' },
    { q: 'What are highly composite numbers?', a: 'Numbers with more divisors than any smaller one: 1, 2, 4, 6, 12, 24, 36, 48, 60, 120 and so on. For the counts that belong to them this question and the one with “at least k” have the same answer. That is why old measures and our clock use 12, 24, 60 and 360.' },
  ],
  related: ['how-many-divisors-has-every-number', 'all-divisors-of-a-number', 'split-a-number-into-primes', 'largest-number-below-a-limit-made-of-given-factors'],
}
