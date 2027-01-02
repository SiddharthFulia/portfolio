const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true }
const power = (a, e, p) => { let out = 1; for (a %= p; e > 0; e = Math.floor(e / 2)) { if (e % 2) out = (out * a) % p; a = (a * a) % p } return out }
const few = (n, one, more = `${one}s`) => (n === 1 ? `one ${one}` : `${n} ${more}`)
const factorials = (p) => { const out = [1]; for (let i = 1; i < p; i++) out.push((out[i - 1] * i) % p); return out }
// A k whose digits in base p are never larger than those of n, so that the answer is not 0
const under = (r, n, p) => { let k = 0, worth = 1; for (let m = n; m > 0; m = Math.floor(m / p)) { k += worth * r.int(0, m % p); worth *= p } return k }

// Numbers in base 13 with as many digits as fit. Only in the middle the digit of k is larger than that of n.
const oneTooLarge = (r, size) => {
  const p = 13, count = Math.max(1, Math.floor(Math.log(size) / Math.log(p))), middle = count >> 1
  let n = 0, k = 0
  for (let i = 0; i < count; i++) { n = n * p + (i === middle ? 3 : 12); k = k * p + (i === middle ? 4 : r.int(1, 11)) }
  return { n, k, p }
}

// Things in rows of p, each full row a ring. With many rows the middle is left out.
const rings = (m, p, tones = {}) => {
  const all = range(0, Math.max(1, Math.ceil(m / p))), shown = all.length > 5 ? [0, 1, null, all.at(-2), all.at(-1)] : all
  const tone = Object.fromEntries(Object.entries(tones).map(([k, list]) => [k, list.map((i) => [shown.indexOf(Math.floor(i / p)), i % p]).filter(([row]) => row >= 0)]))
  return { rows: shown.map((row) => range(0, Math.min(p, Math.max(m, 1))).map((c) => (row === null ? '…' : row * p + c < m ? row * p + c + 1 : ''))), tone }
}
// What is known of the digits, the last one on the right
const digits = (list, p, tone) => ({
  rows: [0, 1, 2].map((row) => (list.length ? list.map((d) => d[row]).reverse() : [''])), left: ['there', 'to take', 'ways'],
  top: list.length ? list.map((_, i) => `${p ** i}`).reverse() : ['?'], tone: !tone || !list.length ? {} : tone === 'good' ? { good: list.map((_, i) => [2, i]) } : { [tone]: [0, 1, 2].map((row) => [row, 0]) },
})
// The factors above and below the line, and what they leave by p. Only the last eight are drawn.
const fraction = (pairs, tone) => {
  const last = pairs.slice(-8), at = last.length - 1
  return { rows: last.length ? [last.map((x) => x[0]), last.map((x) => x[1]), last.map((x) => x[2]), last.map((x) => x[3])] : [[''], [''], [''], ['']], left: ['above', 'rest', 'below', 'rest'], tone: tone && last.length ? { [tone]: range(0, 4).map((row) => [row, at]) } : {} }
}

export default {
  rank: 26007,
  title: 'Choose k of n when the prime is small',
  known: ["Lucas's theorem", "Fermat's little theorem"],
  also: ['lucas theorem', 'nCr mod small prime', 'binomial coefficient modulo p for huge n', 'n choose k mod p with n larger than p'],
  level: 'hard',
  sections: ['numbers'],
  parts: { 'number-theory': 'combinatorics', numbers: 'digits' },
  tags: ['combinations', 'remainders', 'digit by digit', 'primes'],
  topics: [],
  about: 'In how many ways can k of a quadrillion parcels be picked? Say what this number leaves when a small prime divides it.',

  task: [
    'In a depot lie `n` parcels, all different, and the night train takes exactly `k` of them. In how many ways can these `k` be picked? Their order does not matter.',
    'The number is far too long to be written down. So the depot only keeps what it leaves when it is divided by the prime number `p`. Return this remainder. Here `p` can be much smaller than `n` and `k`.',
    'To pick nothing at all is one way. If `k` is larger than `n`, there is none: 0.',
  ],
  call: {
    name: 'waysToPick',
    takes: {
      n: { type: 'long', label: 'Parcels in the depot', min: 0, max: 1000000000000000, most: 60 },
      k: { type: 'long', label: 'Parcels on the train', min: 0, max: 1000000000000000, most: 60 },
      p: { type: 'int', label: 'Prime number p', min: 2, max: 999983, most: 11 },
    },
    gives: 'int',
    valid: ({ p }) => (isPrime(p) ? undefined : `${p} is not a prime number.`),
  },
  examples: [
    { in: { n: 13, k: 7, p: 5 }, out: 1, why: 'There are 1,716 ways to pick 7 of 13 parcels, and 1,716 is 343 times 5 and 1 more.' },
    { in: { n: 11, k: 4, p: 5 }, out: 0, why: 'There are 330 ways. That is a multiple of 5, so nothing is left.' },
    { in: { n: 60, k: 10, p: 7 }, out: 4, why: 'There are 75,394,027,566 ways, and this number leaves 4 when it is divided by 7.' },
    { in: { n: 6, k: 9, p: 3 }, out: 0, why: 'Nine parcels cannot be picked where only six lie.' },
  ],
  limits: [
    { is: 'n and k from 0 to 1,000,000,000,000,000', so: 'No loop may run through the parcels, and no table may have a place for each of them.' },
    { is: 'p from 2 to 999,983, always a prime', so: 'A table with p places is fine. Two remainders multiply to 12 digits, which is too much for 32 bits.' },
  ],
  hints: [
    'The usual way is `n! / (k! · (n - k)!)`. What does `n!` leave when it is divided by p, once n is at least p? And can you divide by that?',
    'Lay the parcels out in rings of p, and some stay loose. Take a choice that has only a part of one ring in it, and turn this ring place by place. How many choices do you get, and what do they leave together?',
    'Only choices that take every ring whole or not at all are left. So the loose ones and the rings can be counted apart. And how does one pick some of the rings, when there are many of them?',
  ],
  asks: {
    views: { depot: { type: 'grid', label: 'the parcels in the depot' } },
    *steps() {
      const draw = (tone) => ({ rows: [range(1, 8), [...range(8, 14), '']], tone }), cells = (list) => list.map((i) => [Math.floor((i - 1) / 7), (i - 1) % 7])
      yield { say: 'Thirteen parcels lie in the depot, and each is a different one. The train takes 7 of them.', vars: { n: 13, k: 7, p: 5 }, depot: draw({}) }
      yield { say: 'This is one way to pick 7.', depot: draw({ now: cells([1, 2, 5, 6, 9, 10, 13]) }) }
      yield { say: 'The same seven in another order are not a new way. With a single other parcel it is one.', depot: draw({ now: cells([1, 2, 5, 6, 9, 10]), pair: cells([12]) }) }
      yield { say: 'There are 1,716 ways in all. Divided by 5 this leaves 1, so return 1.', vars: { ways: '1,716', p: 5 }, depot: draw({}) }
    },
  },
  hidden: [
    { name: 'An empty depot', in: { n: 0, k: 0, p: 2 }, breaks: 'Returning 0 because there are no parcels. To pick nothing is one way, also here.' },
    { name: 'One parcel too many', in: { n: 6, k: 7, p: 7 }, breaks: 'Leaving out a digit of k that is larger than the one of n. In base 7 the two are 06 and 10, and 1 of 0 cannot be picked.', catches: ['Skips a digit that is too large'] },
    { name: 'All of them', in: { n: 17, k: 17, p: 3 }, breaks: 'Dividing by 17!, which leaves 0 by 3. There is one way, and the formula with factorials says 0.', catches: ['Divides by factorials that are 0', 'Splits off one digit only'] },
    { name: 'As many parcels as the prime', in: { n: 7, k: 3, p: 7 }, breaks: 'Forgetting that a factor 7 is left over above the line. 35 ways leave 0.', catches: ['Cancels the prime and forgets the rest', 'Skips a digit that is too large'] },
    { name: 'Two full rings', in: { n: 14, k: 7, p: 7 }, breaks: 'Taking 0 as soon as n is not smaller than p. The 3,432 ways leave 2.', catches: ['Divides by factorials that are 0'] },
    { name: 'Three digits', in: { n: 59, k: 31, p: 5 }, breaks: 'Splitting into rings once and using factorials for the rings. There are 11 of them, and 11! leaves 0 by 5 again.', catches: ['Splits off one digit only', 'Divides by factorials that are 0'] },
    { name: 'Seventeen digits of ways', in: { n: 58, k: 29, p: 13 }, breaks: 'Working out the number itself with decimals. It has 17 digits, and a double keeps only 15 or 16 of them.', catches: ['Works out the number with decimals'] },
    { name: 'The only even prime', in: { n: 21, k: 5, p: 2 }, breaks: 'An inverse that goes wrong for p = 2, where the power is p - 2 = 0. The 20,349 ways are odd.', catches: ['Divides by factorials that are 0', 'Splits off one digit only'] },
    { name: 'Everything goes on the train', in: { n: 1000000000000000, k: 1000000000000000, p: 3 }, breaks: 'A loop over all parcels that are taken, without seeing that nothing stays behind.', catches: ['Divides by factorials that are 0'] },
    { name: 'A million out of a quadrillion', size: 1000000000000000, make: (r, n) => ({ n, k: Math.min(1000000, Math.floor(n / 2)), p: 999983 }), breaks: 'Factorials of a number beyond the prime. Here also the decimals overflow long before the end.', catches: ['Divides by factorials that are 0', 'Works out the number with decimals'] },
    { name: 'A large prime, and many parcels', size: 1000000000000000, make: (r, n) => ({ n, k: under(r, n, 999983), p: 999983 }), breaks: 'Multiplying out the fraction, factor by factor. These are more than a hundred trillion factors.', catches: ['cancel-the-prime', 'Divides by factorials that are 0'] },
    { name: 'Fifty digits in base 2', size: 1000000000000000, make: (r, n) => ({ n, k: under(r, n, 2), p: 2 }), want: () => 1, breaks: 'The fraction again, now with the smallest prime. Every second factor has to be cleared of its twos first.', catches: ['cancel-the-prime', 'Divides by factorials that are 0', 'Splits off one digit only'] },
    { name: 'One digit in the middle', size: 1000000000000000, make: oneTooLarge, want: () => 0, breaks: 'Leaving a digit out because it does not fit. Of the thirteen digits of k only the one in the middle is too large, and the answer is 0.', catches: ['cancel-the-prime', 'Skips a digit that is too large'] },
    { name: 'Largest numbers, by chance', size: 1000000000000000, make: 'random', breaks: 'A loop over the parcels, and every shortcut that is only right for numbers below the square of the prime.', catches: ['cancel-the-prime', 'Divides by factorials that are 0', 'Splits off one digit only'] },
  ],
  random: (r, size) => {
    const p = r.pick(size ? [7, 11, 101, 997] : [2, 3, 5, 7, 11]), n = size ? r.int(Math.ceil(size / 2), size) : r.int(0, 60)
    return { n, k: size || r.chance(0.7) ? under(r, n, p) : r.int(0, n + 2), p }
  },
  worst: (n) => ({ n, k: Math.floor(n / 2), p: 7 }),

  approaches: [
    {
      id: 'cancel-the-prime',
      name: 'Multiply out the fraction and count the primes',
      time: 'O(k)', space: 'O(1)',
      cost: 'Two factors for each of the k parcels, or for each that stays behind if these are fewer. At a hundred million a second, half a quadrillion take about two months.',
      idea: [
        'For 6 of 13 parcels the ways are 8 · 9 · 10 · 11 · 12 · 13 divided by 1 · 2 · 3 · 4 · 5 · 6. To keep the numbers small, replace every factor by its remainder. But a factor like 10 would become 0, and nobody can divide by 0.',
        'So take the prime out of each factor first and count it: one more when it stood above the line, one less when it stood below. The rest of each factor has an inverse.',
        'If a prime is left over above the line at the end, the number is a multiple of `p`, and the answer is 0.',
      ],
      right: 'Each factor is a power of `p` times a rest without `p`. The powers go into one counter, so they are compared exactly and nothing is lost. The rests are never 0 by `p`, and a product of them is not either, because `p` is a prime. So dividing by the lower product is allowed: it is multiplying by its inverse, the power `p - 2`.',
      use: 'When k or n - k is at most some millions. It works for every prime, and it also tells how often p divides the number.',
      views: { factors: { type: 'grid', label: 'the factors, and the rest without p' } },
      *steps({ n, k: wanted, p }) {
        const pairs = []
        if (wanted > n) { yield { at: 'none', say: `${wanted} parcels cannot be picked where ${n} lie. The answer is 0.`, vars: { n, k: wanted }, factors: fraction([]) }; return 0 }
        const k = Math.min(wanted, n - wanted)
        let above = 1, below = 1, spare = 0
        yield { at: 'begin', say: k < wanted ? `To pick ${wanted} of ${n} is the same as to choose the ${k} that stay behind. That saves factors.` : `${k ? `Picking ${k} of ${n} takes ${few(k, 'factor')} above and below the line.` : 'There is nothing to pick, so no factor is needed.'}`, vars: { k, above, below, spare }, factors: fraction([]) }
        for (let i = 1; i <= k; i++) {
          let a = n - k + i, b = i, up = 0, down = 0
          while (a % p === 0) { a /= p; up++ }
          while (b % p === 0) { b /= p; down++ }
          spare += up - down
          above = (above * (a % p)) % p
          below = (below * (b % p)) % p
          pairs.push([n - k + i, a % p, i, b % p])
          const said = up && down ? `${n - k + i} and ${i} both hold a ${p}. They cancel ${up === down ? 'each other' : 'in part'}.` : up ? `${n - k + i} holds ${up > 1 ? `the ${p} ${up} times` : `a ${p}`}. It is taken out and counted above the line.` : down ? `${i} holds ${down > 1 ? `the ${p} ${down} times` : `a ${p}`}, below the line, so the count goes down to ${spare}.` : `${n - k + i} leaves ${a % p} and ${i} leaves ${b % p}.`
          yield { at: ['pair', ...(up || down ? ['strip'] : []), 'times'], say: `${said} The products are ${above} above and ${below} below.`, vars: { k, above, below, spare }, factors: fraction(pairs, up || down ? 'pair' : 'now') }
        }
        if (spare > 0) { yield { at: 'zero', say: `The ${p} is left over ${spare === 1 ? 'once' : `${spare} times`} above the line. So the number of ways is a multiple of ${p}: 0.`, vars: { spare }, factors: fraction(pairs) }; return 0 }
        const out = (above * power(below, p - 2, p)) % p
        yield { at: 'end', say: `No ${p} is left over. What times ${below} leaves ${above}? It is ${out}, and that is the answer.`, vars: { above, below, spare }, factors: fraction(pairs) }
        return out
      },
      code: {
        python: `
def ways_to_pick(n, k, p):
    if k > n:
        return 0                                   #@ none
    k = min(k, n - k)                              #@ begin
    above = below = 1                              #@ begin
    spare = 0                                      #@ begin
    for i in range(1, k + 1):
        a, b = n - k + i, i                        #@ pair
        while a % p == 0:
            a //= p                                #@ strip
            spare += 1                             #@ strip
        while b % p == 0:
            b //= p                                #@ strip
            spare -= 1                             #@ strip
        above = above * (a % p) % p                #@ times
        below = below * (b % p) % p                #@ times
    if spare > 0:
        return 0                                   #@ zero
    return above * pow(below, p - 2, p) % p        #@ end
`,
        js: `
function power(base, exponent, p) {
  let result = 1;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * base % p;
    base = base * base % p;
  }
  return result;
}

function waysToPick(n, k, p) {
  if (k > n) return 0;                             //@ none
  k = Math.min(k, n - k);                          //@ begin
  let above = 1, below = 1;                        //@ begin
  let spare = 0;                                   //@ begin
  for (let i = 1; i <= k; i++) {
    let a = n - k + i, b = i;                      //@ pair
    while (a % p === 0) {
      a /= p;                                      //@ strip
      spare++;                                     //@ strip
    }
    while (b % p === 0) {
      b /= p;                                      //@ strip
      spare--;                                     //@ strip
    }
    above = above * (a % p) % p;                   //@ times
    below = below * (b % p) % p;                   //@ times
  }
  if (spare > 0) return 0;                         //@ zero
  return above * power(below, p - 2, p) % p;       //@ end
}
`,
        java: `
class Solution {
  static long power(long base, int exponent, int p) {
    long result = 1;
    for (int e = exponent; e > 0; e /= 2) {
      if (e % 2 == 1) result = result * base % p;
      base = base * base % p;
    }
    return result;
  }

  static int waysToPick(long n, long k, int p) {
    if (k > n) return 0;                           //@ none
    k = Math.min(k, n - k);                        //@ begin
    long above = 1, below = 1;                     //@ begin
    int spare = 0;                                 //@ begin
    for (long i = 1; i <= k; i++) {
      long a = n - k + i, b = i;                   //@ pair
      while (a % p == 0) {
        a /= p;                                    //@ strip
        spare++;                                   //@ strip
      }
      while (b % p == 0) {
        b /= p;                                    //@ strip
        spare--;                                   //@ strip
      }
      above = above * (a % p) % p;                 //@ times
      below = below * (b % p) % p;                 //@ times
    }
    if (spare > 0) return 0;                       //@ zero
    return (int) (above * power(below, p - 2, p) % p);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long power(long long base, int exponent, int p) {
  long long result = 1;
  for (int e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * base % p;
    base = base * base % p;
  }
  return result;
}

int waysToPick(long long n, long long k, int p) {
  if (k > n) return 0;                             //@ none
  k = min(k, n - k);                               //@ begin
  long long above = 1, below = 1;                  //@ begin
  int spare = 0;                                   //@ begin
  for (long long i = 1; i <= k; i++) {
    long long a = n - k + i, b = i;                //@ pair
    while (a % p == 0) {
      a /= p;                                      //@ strip
      spare++;                                     //@ strip
    }
    while (b % p == 0) {
      b /= p;                                      //@ strip
      spare--;                                     //@ strip
    }
    above = above * (a % p) % p;                   //@ times
    below = below * (b % p) % p;                   //@ times
  }
  if (spare > 0) return 0;                         //@ zero
  return above * power(below, p - 2, p) % p;       //@ end
}
`,
      },
    },
    {
      id: 'rings-of-p',
      name: 'Lay the parcels out in rings of p',
      time: 'O(p + log n)', space: 'O(p)',
      cost: 'The table of factorials takes p steps. Then there is one round for each digit of k in base p: 3 for the largest prime, 50 for p = 2, each with about 40 multiplications at most.',
      growth: false,
      idea: [
        'Lay the parcels out in rings of `p`. What does not fill a ring stays loose. Now take a choice that holds only a part of some ring, and turn the first such ring by one place, again and again. That gives `p` different choices, then the first one comes back. So all these choices come in groups of `p` and leave 0.',
        'Only choices that take each ring whole or not at all are left. They need `k % p` loose parcels, and the rest in whole rings. The two are picked apart from each other, so their ways are multiplied.',
        'The loose ones are fewer than `p`, and there factorials work. To pick some of the rings is the same question again, with a ring as one thing and with numbers that are `p` times smaller.',
      ],
      right: [
        'Why are the `p` turned choices all different? If a pattern on a ring came back earlier, after t turns, the pattern would repeat every t places all around. With a prime number of places that only happens when all places are alike, and then the ring is whole or empty.',
        'There are fewer than `p` loose parcels. So what whole rings cannot give is exactly `k % p`, and `k / p` rounded down is the number of rings. If more than all loose ones are needed, no choice is left, and the answer is 0. These pairs of numbers are the digits of `n` and `k` in base `p`, from the right.',
      ],
      use: 'Whenever n can reach the prime. Below the prime it is the usual formula, because then nobody has a full ring.',
      views: { things: { type: 'grid', label: 'one row is a ring: parcels first, then rings' }, digits: { type: 'grid', label: 'each digit in base p, from the right' } },
      *steps({ n, k, p }) {
        const products = factorials(p), list = []
        let ways = 1
        const draw = (tone, lit) => ({ things: rings(n, p, tone), digits: digits(list, p, lit) })
        yield { at: 'table', say: `First the factorials of 0 to ${p - 1}, as remainders by ${p}: ${products.join(', ')}. None of them is 0, so one can divide by each.`, vars: { n, k }, ...draw() }
        const full = Math.floor(n / p), loose0 = range(full * p, n)
        yield { at: 'begin', say: `Lay the ${few(n, 'parcel')} out in rings of ${p}. ${full ? `${full === 1 ? 'One ring is' : `${full} rings are`} full, and ${loose0.length ? `${few(loose0.length, 'parcel')} ${loose0.length === 1 ? 'stays' : 'stay'} loose` : 'nothing stays loose'}.` : 'They do not fill a single one, so all of them are loose.'}`, vars: { n, k, ways }, ...draw({ pair: loose0 }) }
        if (full && k > 0 && k < n) {
          const part = Math.max(1, k - (n - p), Math.min(2, k, p - 1)), others = range(p, p + k - part), turn = (by) => [...range(0, part).map((i) => (i + by) % p), ...others]
          yield { at: [], say: `One way to pick ${k}: ${few(part, 'parcel')} of the first ring${others.length ? ` and ${others.length} ${others.length === 1 ? 'other' : 'others'}` : ''}. The ring is taken only in part.`, vars: { n, k, ways }, ...draw({ now: turn(0) }) }
          yield { at: [], say: `Turn the first ring by one place, and it is another way. After ${p} turns it is back. So such ways come in groups of ${p}.`, vars: { n, k, ways }, ...draw({ now: turn(1) }) }
          yield { at: [], say: `Groups of ${p} leave 0 when divided by ${p}. Forget every way that breaks a ring. Only those with whole rings count.`, vars: { n, k, ways }, ...draw({ gone: range(0, p) }) }
        }
        for (let level = 0; k > 0; level++) {
          const loose = n % p, take = k % p, from = n - loose, thing = level ? 'ring' : 'parcel'
          const split = `${k} is ${Math.floor(k / p)} · ${p} + ${take}`
          if (take > loose) {
            list.push([loose, take, 0])
            yield { at: ['digit', 'zero'], say: `${split}, so ${take} loose ${take === 1 ? 'one is' : 'ones are'} needed, but ${loose ? `only ${loose} ${loose === 1 ? 'is' : 'are'}` : 'none is'} there. No way is left that keeps the rings whole: 0.`, vars: { n, k, loose, take }, ...draw({ bad: range(from, n) }, 'bad') }
            return 0
          }
          const own = (products[loose] * power((products[take] * products[loose - take]) % p, p - 2, p)) % p, old = ways
          ways = (ways * own) % p
          list.push([loose, take, own])
          yield { at: ['digit', 'times'], say: `${split}. So ${take} of the ${loose} loose ${thing}s ${take === 1 ? 'goes' : 'go'} along. ${level ? `That gives ${own}, and ${old} · ${own} leaves ${ways}.` : `The factorials give ${own} for that.`}`, vars: { n, k, loose, take, ways }, ...draw({ now: range(from, n) }, 'now') }
          n = Math.floor(n / p)
          k = Math.floor(k / p)
          yield { at: 'rings', say: k ? `Now each ring is one thing. To pick ${k} of ${n} rings is the same question with smaller numbers.` : `No whole ring is needed any more, so there is nothing else to choose.`, vars: { n, k, ways }, ...draw({ pair: k ? range(0, n) : [] }) }
        }
        yield { at: 'end', say: `All digits are done. Their ways multiplied leave ${ways}, and that is the answer.`, vars: { n, k, ways }, ...draw({}, list.length ? 'good' : undefined) }
        return ways
      },
      code: {
        python: `
def ways_to_pick(n, k, p):
    products = [1] * p                             #@ table
    for i in range(1, p):
        products[i] = products[i - 1] * i % p      #@ table
    ways = 1                                       #@ begin
    while k > 0:
        loose, take = n % p, k % p                 #@ digit
        if take > loose:
            return 0                               #@ zero
        below = products[take] * products[loose - take] % p        #@ times
        ways = ways * products[loose] % p * pow(below, p - 2, p) % p   #@ times
        n //= p                                    #@ rings
        k //= p                                    #@ rings
    return ways                                    #@ end
`,
        js: `
function power(base, exponent, p) {
  let result = 1;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) result = result * base % p;
    base = base * base % p;
  }
  return result;
}

function waysToPick(n, k, p) {
  const products = new Array(p).fill(1);           //@ table
  for (let i = 1; i < p; i++) {
    products[i] = products[i - 1] * i % p;         //@ table
  }
  let ways = 1;                                    //@ begin
  while (k > 0) {
    const loose = n % p, take = k % p;             //@ digit
    if (take > loose) return 0;                    //@ zero
    const below = products[take] * products[loose - take] % p;       //@ times
    ways = ways * products[loose] % p * power(below, p - 2, p) % p;  //@ times
    n = Math.floor(n / p);                         //@ rings
    k = Math.floor(k / p);                         //@ rings
  }
  return ways;                                     //@ end
}
`,
        java: `
class Solution {
  static long power(long base, int exponent, int p) {
    long result = 1;
    for (int e = exponent; e > 0; e /= 2) {
      if (e % 2 == 1) result = result * base % p;
      base = base * base % p;
    }
    return result;
  }

  static int waysToPick(long n, long k, int p) {
    long[] products = new long[p];                 //@ table
    products[0] = 1;                               //@ table
    for (int i = 1; i < p; i++) {
      products[i] = products[i - 1] * i % p;       //@ table
    }
    long ways = 1;                                 //@ begin
    while (k > 0) {
      int loose = (int) (n % p), take = (int) (k % p);   //@ digit
      if (take > loose) return 0;                  //@ zero
      long below = products[take] * products[loose - take] % p;        //@ times
      ways = ways * products[loose] % p * power(below, p - 2, p) % p;  //@ times
      n /= p;                                      //@ rings
      k /= p;                                      //@ rings
    }
    return (int) ways;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long power(long long base, int exponent, int p) {
  long long result = 1;
  for (int e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) result = result * base % p;
    base = base * base % p;
  }
  return result;
}

int waysToPick(long long n, long long k, int p) {
  vector<long long> products(p, 1);                //@ table
  for (int i = 1; i < p; i++) {
    products[i] = products[i - 1] * i % p;         //@ table
  }
  long long ways = 1;                              //@ begin
  while (k > 0) {
    int loose = n % p, take = k % p;               //@ digit
    if (take > loose) return 0;                    //@ zero
    long long below = products[take] * products[loose - take] % p;   //@ times
    ways = ways * products[loose] % p * power(below, p - 2, p) % p;  //@ times
    n /= p;                                        //@ rings
    k /= p;                                        //@ rings
  }
  return ways;                                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Divides by factorials that are 0',
      js: `
function waysToPick(n, k, p) {
  if (k > n) return 0;
  const factorial = (m) => {
    let out = 1;
    for (let i = 2; i <= m && out > 0; i++) out = out * i % p;
    return out;
  };
  let base = factorial(k) * factorial(n - k) % p, inverse = 1;
  for (let e = p - 2; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) inverse = inverse * base % p;
    base = base * base % p;
  }
  return factorial(n) * inverse % p;
}
`,
    },
    {
      name: 'Skips a digit that is too large',
      js: `
function waysToPick(n, k, p) {
  const choose = (a, b) => {
    let out = 1;
    for (let i = 1; i <= b; i++) {
      let inverse = 1, base = i;
      for (let e = p - 2; e > 0; e = Math.floor(e / 2)) {
        if (e % 2 === 1) inverse = inverse * base % p;
        base = base * base % p;
      }
      out = out * (a - b + i) % p * inverse % p;
    }
    return out;
  };
  let ways = 1;
  for (; k > 0; n = Math.floor(n / p), k = Math.floor(k / p)) {
    if (k % p <= n % p) ways = ways * choose(n % p, k % p) % p;
  }
  return ways;
}
`,
    },
    {
      name: 'Splits off one digit only',
      js: `
function waysToPick(n, k, p) {
  const factorial = (m) => {
    let out = 1;
    for (let i = 2; i <= m && out > 0; i++) out = out * i % p;
    return out;
  };
  const choose = (a, b) => {
    if (b > a) return 0;
    let base = factorial(b) * factorial(a - b) % p, inverse = 1;
    for (let e = p - 2; e > 0; e = Math.floor(e / 2)) {
      if (e % 2 === 1) inverse = inverse * base % p;
      base = base * base % p;
    }
    return factorial(a) * inverse % p;
  };
  return choose(Math.floor(n / p), Math.floor(k / p)) * choose(n % p, k % p) % p;
}
`,
    },
    {
      name: 'Cancels the prime and forgets the rest',
      js: `
function waysToPick(n, k, p) {
  if (k > n) return 0;
  // m! without all its factors p, as a remainder
  const without = (m) => {
    let out = 1;
    for (; m > 0; m = Math.floor(m / p)) {
      if (Math.floor(m / p) % 2 === 1) out = (p - out) % p;
      for (let i = 2; i <= m % p; i++) out = out * i % p;
    }
    return out;
  };
  let base = without(k) * without(n - k) % p, inverse = 1;
  for (let e = p - 2; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) inverse = inverse * base % p;
    base = base * base % p;
  }
  return without(n) * inverse % p;
}
`,
    },
    {
      name: 'Works out the number with decimals',
      js: `
function waysToPick(n, k, p) {
  if (k > n) return 0;
  let ways = 1;
  for (let i = 1; i <= Math.min(k, n - k) && ways < Infinity; i++) {
    ways = ways * (n - i + 1) / i;
  }
  return ways < Infinity ? Math.round(ways) % p : 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Using the formula with factorials', text: 'From `p!` on every factorial is a multiple of `p`, so its remainder is 0. An inverse of 0 does not exist, but the power with `p - 2` gives a 0 without a word. The formula only holds while `n` is smaller than `p`.', wrong: 'Divides by factorials that are 0', shows: { n: 8, k: 7, p: 3 } },
    { title: 'Passing over a digit that does not fit', text: 'If a digit of `k` is larger than the digit of `n` below it, that is no reason to skip it. Its number of ways is 0, and one 0 makes the whole product 0.', wrong: 'Skips a digit that is too large', shows: { n: 10, k: 3, p: 5 } },
    { title: 'Building rings only once', text: 'After the first step there can still be more rings than `p`. Then their factorials are 0 as well. Build rings of rings, until nothing is left to choose.', wrong: 'Splits off one digit only', shows: { n: 28, k: 27, p: 3 } },
    { title: 'Cancelling without counting', text: 'If the primes are only struck out above and below, nobody sees that one more stood above. The 15 ways to pick 2 of 6 would leave something other than 0 by 5.', wrong: 'Cancels the prime and forgets the rest', shows: { n: 6, k: 2, p: 5 } },
  ],
  questions: [
    { q: 'What does Lucas’s theorem say?', a: 'Write n and k in base p, with p a prime. Then the remainder of “n choose k” is the product of “digit of n choose digit of k” over all places. The rings in the picture are the reason: one place of the numbers after the other is split off.' },
    { q: 'Does it matter whether I begin with the first or the last digit?', a: 'No. Each digit gives its own number, and a product does not depend on the order. The last digit is only easier to get, by a remainder and a division.' },
    { q: 'What if the divisor is not a prime?', a: 'Then a pattern on a ring can come back early, such as every second place of four, and the groups have different sizes. One splits the divisor into powers of primes, handles each with a longer version of this idea, and puts the remainders together again.' },
    { q: 'When is “n choose k” odd?', a: 'Take p = 2. The digits are bits, and only 1 of 0 is impossible. So the number is odd exactly if every bit of k is also set in n, in code `(n & k) === k`. In the triangle of these numbers the odd ones draw a pattern of triangles inside triangles.' },
  ],
  related: ['choose-k-of-n-with-a-remainder', 'row-of-the-number-triangle', 'inverse-for-dividing-with-remainders', 'number-from-its-remainders'],
}
