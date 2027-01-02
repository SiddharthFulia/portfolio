const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { if (n < 2 || (n > 2 && n % 2 === 0)) return n === 2; for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false; return true }
const primeUpTo = (n) => { let p = Math.max(2, n); while (!isPrime(p)) p--; return p }
const power = (a, e, p) => { let out = 1n; const m = BigInt(p); let x = BigInt(a) % m; for (let k = BigInt(e); k > 0n; k >>= 1n) { if (k & 1n) out = (out * x) % m; x = (x * x) % m } return Number(out % m) }
const primesOf = (n) => { const out = []; for (let q = 2; q * q <= n; q++) { if (n % q) continue; out.push(q); while (n % q === 0) n /= q } return n > 1 ? [...out, n] : out }
const largest = (list, n) => list.filter((p) => p <= n).at(-1)
const often = (n) => (n === 1 ? 'one shuffle' : `${n} shuffles`)

// Where the cards go: the place x leads to the place a · x
const deck = (p, a, tone = {}, way = []) => ({
  nodes: range(1, p), edges: range(1, p).filter((x) => (a * x) % p !== x).map((x) => [x - 1, ((a * x) % p) - 1]),
  pos: range(0, p - 1).map((i) => [Math.sin((2 * Math.PI * i) / (p - 1)), -Math.cos((2 * Math.PI * i) / (p - 1))]), tone, paths: { now: way },
})
// The place of the first card after 1, 2, 3 … shuffles, six in a row: up to the shuffle `seen`, or only after those in the list `seen`
const WIDE = 6
const walk = (p, a, seen, tones = {}) => {
  const last = p - 1, known = (e) => (Array.isArray(seen) ? seen.includes(e) : e <= seen), at = (e) => [Math.floor((e - 1) / WIDE), (e - 1) % WIDE]
  return {
    rows: range(0, Math.ceil(last / WIDE)).map((r) => range(1, Math.min(WIDE, last) + 1).map((c) => (r * WIDE + c <= last && known(r * WIDE + c) ? power(a, r * WIDE + c, p) : ''))),
    left: range(0, Math.ceil(last / WIDE)).map((r) => (r * WIDE + 1 === Math.min(last, r * WIDE + WIDE) ? `${last}` : `${r * WIDE + 1} to ${Math.min(last, r * WIDE + WIDE)}`)),
    tone: Object.fromEntries(Object.entries(tones).map(([k, list]) => [k, list.map(at)])),
  }
}

export default {
  rank: 26009,
  title: 'Exponent with the smallest round',
  known: ['multiplicative order', 'primitive root', "Fermat's little theorem"],
  also: ['order of an element modulo p', 'smallest primitive root', 'generator of the multiplicative group', 'carmichael order'],
  level: 'hard',
  parts: { 'number-theory': 'modular-arithmetic' },
  tags: ['remainders', 'primes', 'maths'],
  topics: [],
  about: 'After how many equal shuffles is a deck in order again, and which shuffle takes the longest? The deck has up to a trillion cards.',

  task: [
    'A machine shuffles a deck of `p - 1` cards, and `p` is a prime number. The places are numbered from 1 to `p - 1`. With the factor `a`, the card from place `x` goes to the place `a · x`, or rather to what this leaves when it is divided by `p`.',
    'The machine shuffles again and again with the same factor. At some point every card is back where it began. Never does that take more than `p - 1` shuffles.',
    'Return a list of two numbers: after how many shuffles with the factor `a` the deck is in order for the first time, and the smallest factor from 1 on that needs all `p - 1` of them. There always is one.',
  ],
  call: {
    name: 'shufflesNeeded',
    takes: {
      p: { type: 'long', label: 'Prime number p', min: 2, max: 999999999989, most: 43 },
      a: { type: 'long', label: 'Factor a', min: 1, max: 999999999988, most: 42 },
    },
    gives: 'long[]',
    valid: ({ p, a }) => (!isPrime(p) ? `${p} is not a prime number.` : a >= p ? 'The factor a has to be smaller than p.' : undefined),
  },
  examples: [
    { in: { p: 13, a: 3 }, out: [3, 2], why: 'With the factor 3 the first card goes from 1 to 3, to 9 and with 27 back to 1. The factor 2 needs all 12 shuffles.' },
    { in: { p: 41, a: 10 }, out: [5, 6], why: '10 multiplied five times by itself is 100,000, one more than a multiple of 41. The factors 1 to 5 all take fewer than 40 shuffles, the 6 takes 40.' },
    { in: { p: 23, a: 5 }, out: [22, 5], why: 'The 5 itself is the smallest factor that needs all 22 shuffles.' },
    { in: { p: 2, a: 1 }, out: [1, 1], why: 'The deck is a single card. It is back after one shuffle, and more cannot be needed.' },
  ],
  limits: [
    { is: 'p from 2 to 999,999,999,989, always a prime', so: 'Nobody can follow a card through a trillion shuffles. The root of p is a million, and that is fine.' },
    { is: 'a from 1 to p - 1', so: 'Products have up to 24 digits. C++ has `__int128` for that, Java `BigInteger`, JavaScript `BigInt`.', met: ({ p, a }) => p > 999999999988 && a > 999999999987 },
  ],
  hints: [
    'After how many shuffles is the card from place 1 back? Show that all others come back at the same moment. So which power of `a` do you have to look at?',
    'After `p - 1` shuffles the deck is in order with every factor. What does that say about the number of shuffles you look for, when it first is in order earlier?',
    'If a factor needs fewer than 12 shuffles, the number divides 12. Then it also divides 6 or 4. So which powers are enough to unmask it?',
  ],
  asks: {
    views: { deck: { type: 'graph', directed: true, label: 'the places, and where their cards go' } },
    *steps() {
      yield { say: 'With p = 13 there are 12 places. With the factor 3 the card from place 1 goes to 3, and the one from 3 to 9.', vars: { p: 13, a: 3 }, deck: deck(13, 3, { now: [0, 2, 8] }, [[0, 2], [2, 8]]) }
      yield { say: '3 · 9 is 27, and that leaves 1. So this card is back after 3 shuffles.', deck: deck(13, 3, { now: [0, 2, 8] }, [[0, 2], [2, 8], [8, 0]]) }
      yield { say: 'The other cards go round in threes as well. After 3 shuffles the whole deck is in order.', vars: { first: 3 }, deck: deck(13, 3, { good: range(0, 12) }) }
      yield { say: 'The factor 1 moves nothing. It is done after one shuffle, so it does not need the most.', deck: deck(13, 1, { bad: [0] }) }
      yield { say: 'With the factor 2 one single round leads through all places. That takes 12 shuffles, and more is not possible.', vars: { second: 2 }, deck: deck(13, 2, { good: range(0, 12) }) }
      yield { say: 'Return both numbers: 3 shuffles for the factor 3, and the factor 2.', vars: { answer: '3, 2' }, deck: deck(13, 3) }
    },
  },
  hidden: [
    { name: 'Two cards', in: { p: 3, a: 2 }, breaks: 'Mixing up the two numbers, or returning a remainder. The factor 2 needs 2 shuffles and is the smallest that needs them.' },
    { name: 'The machine that does nothing', in: { p: 31, a: 1 }, breaks: 'Returning 30, because after that many shuffles the deck surely is in order. With the factor 1 it is after one.', catches: ['Always says p - 1'] },
    { name: 'The same prime again and again', in: { p: 17, a: 4 }, breaks: 'Dividing p - 1 by each of its primes only once. 16 is 2 · 2 · 2 · 2, and the round of 4 is 4, not 8.', catches: ['Divides by each prime once'] },
    { name: 'Forward and back', in: { p: 19, a: 18 }, breaks: 'Taking a 3 away only once. 18 is 2 · 3 · 3, and both threes have to go: the factor 18 is back after 2 shuffles.', catches: ['Divides by each prime once', 'Always says p - 1'] },
    { name: 'A divisor and its partner', in: { p: 61, a: 47 }, breaks: 'Going through the divisors of 60 in pairs. After 2 comes its partner 30, and there the deck is in order. But it was after 3.', catches: ['Takes the partner of a divisor too early'] },
    { name: 'Not every non-square will do', in: { p: 43, a: 11 }, breaks: 'Testing only half of p - 1. The factor 2 passes that, but its round closes after 14 of the 42 shuffles.', catches: ['Tests only half of p - 1'] },
    { name: 'A factor that takes its time', in: { p: 109, a: 64 }, breaks: 'Testing only half of p - 1. It finds the 2, and the 2 needs 36 shuffles. The first one with all 108 is 6.', catches: ['Tests only half of p - 1', 'Divides by each prime once'] },
    { name: 'Thirty factors fail', in: { p: 5881, a: 7 }, breaks: 'Giving up the search after a few factors, or testing only the half. 11 passes that test, but 31 is the first right one.', catches: ['Tests only half of p - 1'] },
    { name: 'Many twos in p - 1', size: 206158430209, make: (r, n) => { const p = largest([5, 17, 257, 65537, 206158430209], n); return { p, a: 81 % p } }, want: () => [2147483648, 22], breaks: 'Dividing by each prime once. p - 1 is 3 times 36 twos, and five of these twos and the 3 have to go.', catches: ['card-by-card', 'Divides by each prime once', 'Multiplies in plain numbers'] },
    { name: 'A factor that hides well', size: 108709927561, make: (r, n) => ({ p: largest([5, 41, 5881, 110881, 108709927561], n), a: 2 }), want: () => [301972021, 229], breaks: 'Following a card for each factor. 228 factors fail here, and the first right one goes through almost 109 billion places.', catches: ['card-by-card', 'Tests only half of p - 1', 'Multiplies in plain numbers'] },
    { name: 'As many divisors as possible', size: 838053216001, make: (r, n) => ({ p: primeUpTo(n), a: 2 }), want: () => [69837768000, 31], breaks: 'Following the cards, and products that lose their last digits. p - 1 has 5,760 divisors, but only eight primes.', catches: ['card-by-card', 'Multiplies in plain numbers'] },
    { name: 'Hardly any divisors', size: 1000000000000, make: (r, n) => { let p = primeUpTo(n); while (!isPrime((p - 1) / 2)) p = primeUpTo(p - 1); return { p, a: 4 } }, want: () => [499999999979, 7], breaks: 'A loop that looks for the primes of p - 1 beyond the root. Here p - 1 is 2 times a prime with 12 digits.', catches: ['card-by-card', 'Always says p - 1'] },
    { name: 'The largest prime', size: 1000000000000, make: (r, n) => { const p = primeUpTo(n); return { p, a: p - 1 } }, want: () => [2, 2], breaks: 'Squares with 24 digits. They fit neither into 64 bits nor exactly into a number of JavaScript.', catches: ['card-by-card', 'Multiplies in plain numbers'] },
    { name: 'A large deck, by chance', size: 1000000000000, make: 'random', breaks: 'Following the cards. Hundreds of billions of shuffles take hours.', catches: ['card-by-card'] },
  ],
  random: (r, size) => { const p = size ? primeUpTo(r.int(Math.ceil(size / 2), size)) : r.pick([3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]); return { p, a: r.int(1, p - 1) } },
  worst: (n) => ({ p: primeUpTo(n), a: 2 }),

  approaches: [
    {
      id: 'card-by-card',
      name: 'Follow the first card',
      time: 'O(p · t)', space: 'O(1)',
      cost: 't is the number of factors that are tried until one needs p - 1 shuffles. The last one alone goes through the whole deck. For a trillion cards that takes hours.',
      growth: false,
      idea: [
        'Put a mark on the card at place 1 and shuffle with the factor `a` until it is back. Count the shuffles.',
        'For the second number do the same with the factors 1, 2, 3 and so on. The first one that takes `p - 1` shuffles is the answer.',
      ],
      right: 'After `e` shuffles the card from place 1 is at the place `a` to the power of `e`, always by `p`. The card from place `x` is at `x` times that. So when the first card is back at 1, each other is back at `x · 1`, and the whole deck is in order. Before that, the first card is not at its place, so the deck is not in order.',
      use: 'For small primes, and to check the quick way.',
      views: { walk: { type: 'grid', label: 'the first card after each shuffle' } },
      *steps({ p, a }) {
        const turns = (f) => { let e = 1; while (power(f, e, p) !== 1) e++; return e }
        const rounds = turns(a)
        yield { at: 'deal', say: `The first card leaves place 1. After one shuffle with the factor ${a} it is at place ${a}.`, vars: { p, a }, walk: walk(p, a, 1, { now: [1] }) }
        yield { at: [...(rounds > 1 ? ['move'] : []), 'round'], say: rounds > 1 ? `Each shuffle multiplies its place by ${a}. It comes back to 1 after ${often(rounds)}, and all others are back with it.` : 'That is place 1 again, so the deck was never out of order.', vars: { p, a, rounds }, walk: walk(p, a, rounds, { pair: range(1, rounds), good: [rounds] }) }
        let best = 1
        for (; ; best++) {
          const e = turns(best), full = e === p - 1
          yield { at: full ? 'search' : ['search', 'next'], say: full ? `The factor ${best}: back after ${often(e)}, and that is the whole deck. So ${best} is the second number.` : `The factor ${best}: back after ${often(e)} already, and ${p - 1} are possible. Try ${best + 1}.`, vars: { p, rounds, best: full ? best : best + 1 }, walk: walk(p, best, e, full ? { good: range(1, e + 1) } : { pair: range(1, e), bad: [e] }) }
          if (full) break
        }
        yield { at: 'end', say: `Return ${rounds} and ${best}.`, vars: { rounds, best }, walk: walk(p, best, p - 1) }
        return [rounds, best]
      },
      code: {
        python: `
def turns(p, factor):
    place, count = factor, 1                 #@ deal
    while place != 1:
        place = place * factor % p           #@ move
        count += 1                           #@ move
    return count

def shuffles_needed(p, a):
    rounds = turns(p, a)                     #@ round
    best = 1                                 #@ search
    while turns(p, best) < p - 1:            #@ search
        best += 1                            #@ next
    return [rounds, best]                    #@ end
`,
        js: `
function turns(p, factor) {
  let place = factor, count = 1;             //@ deal
  while (place !== 1n) {
    place = place * factor % p;              //@ move
    count++;                                 //@ move
  }
  return count;
}

function shufflesNeeded(p, a) {
  const rounds = turns(BigInt(p), BigInt(a));   //@ round
  let best = 1;                              //@ search
  while (turns(BigInt(p), BigInt(best)) < p - 1) {   //@ search
    best++;                                  //@ next
  }
  return [rounds, best];                     //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static long times(long x, long y, long p) {
    BigInteger product = BigInteger.valueOf(x).multiply(BigInteger.valueOf(y));
    return product.mod(BigInteger.valueOf(p)).longValue();
  }

  static long turns(long p, long factor) {
    long place = factor, count = 1;          //@ deal
    while (place != 1) {
      place = times(place, factor, p);       //@ move
      count++;                               //@ move
    }
    return count;
  }

  static long[] shufflesNeeded(long p, long a) {
    long rounds = turns(p, a);               //@ round
    long best = 1;                           //@ search
    while (turns(p, best) < p - 1) {         //@ search
      best++;                                //@ next
    }
    return new long[] {rounds, best};        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long turns(long long p, long long factor) {
  long long place = factor, count = 1;       //@ deal
  while (place != 1) {
    place = (__int128) place * factor % p;   //@ move
    count++;                                 //@ move
  }
  return count;
}

vector<long long> shufflesNeeded(long long p, long long a) {
  long long rounds = turns(p, a);            //@ round
  long long best = 1;                        //@ search
  while (turns(p, best) < p - 1) {           //@ search
    best++;                                  //@ next
  }
  return {rounds, best};                     //@ end
}
`,
      },
    },
    {
      id: 'only-the-primes',
      name: 'Test one power for each prime of p - 1',
      time: 'O(√p + t · log² p)', space: 'O(log p)',
      cost: 'Up to a million divisions find the primes of p - 1, at most 11 different ones. Each of the t factors that are tried needs a power for each of them, with about 80 multiplications.',
      growth: false,
      idea: [
        'After `p - 1` shuffles the deck is in order with every factor. If it first is in order after `e` shuffles, it is again after 2e, 3e and so on, and at no other time. So `p - 1` is a multiple of `e`.',
        'Begin with `p - 1` and make it smaller: as long as the deck is also in order after the number divided by one of its primes, take that. When no prime can be taken away any more, the number is the round.',
        'To see that a factor needs all `p - 1`, one look for each prime is enough. Any shorter round would also close after `(p - 1) / q` shuffles for some prime `q`. The place after `e` shuffles is a power, and halving the exponent finds it in a few steps.',
      ],
      right: [
        'Why is every deck in order after `p - 1` shuffles? Multiply all places from 1 to `p - 1` with each other, before and after one shuffle. They are the same numbers in another order, so the product is the same by `p`. But each place got the factor `a`, so `a` to the power of `p - 1` leaves 1.',
        'If the round `e` is shorter than `p - 1`, the quotient `(p - 1) / e` is larger than 1 and has a prime factor `q`. Then `(p - 1) / q` is still a multiple of `e`, and the deck is in order there. So a factor that shows no 1 at any of these places has no shorter round. The same argument holds while the number is made smaller.',
      ],
      use: 'Always. Secret keys are exchanged with such a factor and a prime of hundreds of digits, chosen so that the primes of p - 1 are known.',
      views: { walk: { type: 'grid', label: 'the first card after each shuffle' } },
      *steps({ p, a }) {
        const primes = primesOf(p - 1), all = p - 1
        let rounds = all
        const seen = [all]
        yield { at: 'primes', say: primes.length ? `After ${all} shuffles every deck is in order. So the round divides ${all}, and the primes of ${all} are ${primes.length > 1 ? `${primes.slice(0, -1).join(', ')} and ${primes.at(-1)}` : `only ${primes[0]}`}.` : 'After one shuffle the deck is in order. 1 has no primes, so there is nothing to test.', vars: { p, a, primes: primes.join(', ') || 'none' }, walk: walk(p, a, 0) }
        yield { at: 'begin', say: `First the factor ${a}. After ${often(all)} the first card is at 1, so its round has at most ${all}.`, vars: { p, a, rounds }, walk: walk(p, a, seen, { good: [all] }) }
        for (const q of primes) {
          while (rounds % q === 0) {
            const e = rounds / q, v = power(a, e, p)
            if (v === 1) rounds = e
            seen.push(e)
            yield { at: ['test', ...(v === 1 ? ['shorter'] : [])], say: `${e === 1 ? `Does ${q} / ${q} = 1 shuffle` : `Do ${e * q} / ${q} = ${e} shuffles`} do as well? ${a} to the power of ${e} leaves ${v}. ${v === 1 ? `Yes, so the round has at most ${e}.` : `No, so the prime ${q} has to stay in.`}`, vars: { q, rounds }, walk: walk(p, a, seen, { good: [rounds], ...(v === 1 ? {} : { bad: [e] }) }) }
            if (v !== 1) break
          }
        }
        yield { at: 'search', say: `No prime can be taken away any more. The factor ${a} needs ${often(rounds)}. Now search the smallest factor that needs ${all}.`, vars: { rounds, best: 1 }, walk: walk(p, a, seen, { good: [rounds] }) }
        let best = 1
        for (; ; best++) {
          const hit = primes.find((q) => power(best, all / q, p) === 1), spots = primes.map((q) => all / q)
          yield {
            at: hit ? ['ask', 'next'] : ['ask'],
            say: hit ? `The factor ${best} after ${all} / ${hit} = ${often(all / hit)}: 1. Its round closes too early. Try ${best + 1}.` : primes.length ? `The factor ${best}: after ${spots.length > 1 ? `${spots.slice(0, -1).join(', ')} and ${spots.at(-1)}` : spots[0]} shuffles the card is at ${spots.map((e) => power(best, e, p)).join(' and ')}, never at 1. So no shorter round exists.` : 'There is no prime to ask for, so the factor 1 already needs the most.',
            vars: { rounds, best: hit ? best + 1 : best }, walk: walk(p, best, hit ? [all / hit, all] : [...spots, all], hit ? { bad: [all / hit] } : { pair: spots, good: [all] }),
          }
          if (!hit) break
        }
        yield { at: 'end', say: `Return ${rounds} and ${best}. ${primes.length ? `${primes.length === 1 ? 'One look was' : `${primes.length} looks were`} enough to know that the whole way of the ${best} has no 1 before the end.` : ''}`.trim(), vars: { rounds, best }, walk: walk(p, best, all, { good: [all] }) }
        return [rounds, best]
      },
      code: {
        python: `
def shuffles_needed(p, a):
    primes, rest, q = [], p - 1, 2           #@ primes
    while q * q <= rest:
        if rest % q == 0:
            primes.append(q)                 #@ primes
            while rest % q == 0:
                rest //= q                   #@ primes
        q += 1
    if rest > 1:
        primes.append(rest)                  #@ primes

    rounds = p - 1                           #@ begin
    for q in primes:
        while rounds % q == 0 and pow(a, rounds // q, p) == 1:   #@ test
            rounds //= q                     #@ shorter
    best = 1                                 #@ search
    while any(pow(best, (p - 1) // q, p) == 1 for q in primes):  #@ ask
        best += 1                            #@ next
    return [rounds, best]                    #@ end
`,
        js: `
function isBack(factor, exponent, p) {
  let place = 1n, x = BigInt(factor);
  const m = BigInt(p);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) place = place * x % m;
    x = x * x % m;
  }
  return place === 1n;
}

function shufflesNeeded(p, a) {
  const primes = [];                         //@ primes
  let rest = p - 1;                          //@ primes
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    primes.push(q);                          //@ primes
    while (rest % q === 0) rest /= q;        //@ primes
  }
  if (rest > 1) primes.push(rest);           //@ primes

  let rounds = p - 1;                        //@ begin
  for (const q of primes) {
    while (rounds % q === 0 && isBack(a, rounds / q, p)) {   //@ test
      rounds /= q;                           //@ shorter
    }
  }
  let best = 1;                              //@ search
  while (primes.some((q) => isBack(best, (p - 1) / q, p))) {   //@ ask
    best++;                                  //@ next
  }
  return [rounds, best];                     //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.ArrayList;
import java.util.List;

class Solution {
  static boolean isBack(long factor, long exponent, long p) {
    BigInteger place = BigInteger.valueOf(factor)
        .modPow(BigInteger.valueOf(exponent), BigInteger.valueOf(p));
    return place.equals(BigInteger.ONE);
  }

  static long[] shufflesNeeded(long p, long a) {
    List<Long> primes = new ArrayList<>();   //@ primes
    long rest = p - 1;                       //@ primes
    for (long q = 2; q * q <= rest; q++) {
      if (rest % q != 0) continue;
      primes.add(q);                         //@ primes
      while (rest % q == 0) rest /= q;       //@ primes
    }
    if (rest > 1) primes.add(rest);          //@ primes

    long rounds = p - 1;                     //@ begin
    for (long q : primes) {
      while (rounds % q == 0 && isBack(a, rounds / q, p)) {   //@ test
        rounds /= q;                         //@ shorter
      }
    }
    long best = 1;                           //@ search
    while (tooShort(best, p, primes)) {      //@ ask
      best++;                                //@ next
    }
    return new long[] {rounds, best};        //@ end
  }

  static boolean tooShort(long factor, long p, List<Long> primes) {
    for (long q : primes) {
      if (isBack(factor, (p - 1) / q, p)) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool isBack(long long factor, long long exponent, long long p) {
  long long place = 1, x = factor;
  for (long long e = exponent; e > 0; e /= 2) {
    if (e % 2 == 1) place = (__int128) place * x % p;
    x = (__int128) x * x % p;
  }
  return place == 1;
}

bool tooShort(long long factor, long long p, const vector<long long>& primes) {
  for (long long q : primes) {
    if (isBack(factor, (p - 1) / q, p)) return true;
  }
  return false;
}

vector<long long> shufflesNeeded(long long p, long long a) {
  vector<long long> primes;                  //@ primes
  long long rest = p - 1;                    //@ primes
  for (long long q = 2; q * q <= rest; q++) {
    if (rest % q != 0) continue;
    primes.push_back(q);                     //@ primes
    while (rest % q == 0) rest /= q;         //@ primes
  }
  if (rest > 1) primes.push_back(rest);      //@ primes

  long long rounds = p - 1;                  //@ begin
  for (long long q : primes) {
    while (rounds % q == 0 && isBack(a, rounds / q, p)) {   //@ test
      rounds /= q;                           //@ shorter
    }
  }
  long long best = 1;                        //@ search
  while (tooShort(best, p, primes)) {        //@ ask
    best++;                                  //@ next
  }
  return {rounds, best};                     //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always says p - 1',
      js: `
function isBack(factor, exponent, p) {
  let place = 1n, x = BigInt(factor);
  const m = BigInt(p);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) place = place * x % m;
    x = x * x % m;
  }
  return place === 1n;
}

function shufflesNeeded(p, a) {
  const primes = [];
  let rest = p - 1;
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    primes.push(q);
    while (rest % q === 0) rest /= q;
  }
  if (rest > 1) primes.push(rest);
  let best = 1;
  while (primes.some((q) => isBack(best, (p - 1) / q, p))) best++;
  return [p - 1, best];
}
`,
    },
    {
      name: 'Divides by each prime once',
      js: `
function isBack(factor, exponent, p) {
  let place = 1n, x = BigInt(factor);
  const m = BigInt(p);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) place = place * x % m;
    x = x * x % m;
  }
  return place === 1n;
}

function shufflesNeeded(p, a) {
  const primes = [];
  let rest = p - 1;
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    primes.push(q);
    while (rest % q === 0) rest /= q;
  }
  if (rest > 1) primes.push(rest);
  let rounds = p - 1;
  for (const q of primes) {
    if (isBack(a, rounds / q, p)) rounds /= q;
  }
  let best = 1;
  while (primes.some((q) => isBack(best, (p - 1) / q, p))) best++;
  return [rounds, best];
}
`,
    },
    {
      name: 'Tests only half of p - 1',
      js: `
function isBack(factor, exponent, p) {
  let place = 1n, x = BigInt(factor);
  const m = BigInt(p);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) place = place * x % m;
    x = x * x % m;
  }
  return place === 1n;
}

function shufflesNeeded(p, a) {
  let rounds = p - 1, rest = p - 1;
  for (let q = 2; rest > 1; q++) {
    if (q * q > rest) q = rest;
    while (rest % q === 0) {
      rest /= q;
      if (isBack(a, rounds / q, p)) rounds /= q;
    }
  }
  let best = 1;
  while (p > 2 && isBack(best, (p - 1) / 2, p)) best++;
  return [rounds, best];
}
`,
    },
    {
      name: 'Takes the partner of a divisor too early',
      js: `
function isBack(factor, exponent, p) {
  let place = 1n, x = BigInt(factor);
  const m = BigInt(p);
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) place = place * x % m;
    x = x * x % m;
  }
  return place === 1n;
}

function shufflesNeeded(p, a) {
  const primes = [];
  let rest = p - 1;
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    primes.push(q);
    while (rest % q === 0) rest /= q;
  }
  if (rest > 1) primes.push(rest);
  let rounds = p - 1;
  for (let d = 1; d * d <= p - 1; d++) {
    if ((p - 1) % d !== 0) continue;
    if (isBack(a, d, p)) { rounds = d; break; }
    if (d > 1 && isBack(a, (p - 1) / d, p)) { rounds = (p - 1) / d; break; }
  }
  let best = 1;
  while (primes.some((q) => isBack(best, (p - 1) / q, p))) best++;
  return [rounds, best];
}
`,
    },
    {
      name: 'Multiplies in plain numbers',
      js: `
function isBack(factor, exponent, p) {
  let place = 1, x = factor;
  for (let e = exponent; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) place = place * x % p;
    x = x * x % p;
  }
  return place === 1;
}

function shufflesNeeded(p, a) {
  const primes = [];
  let rest = p - 1;
  for (let q = 2; q * q <= rest; q++) {
    if (rest % q !== 0) continue;
    primes.push(q);
    while (rest % q === 0) rest /= q;
  }
  if (rest > 1) primes.push(rest);
  let rounds = p - 1;
  for (const q of primes) {
    while (rounds % q === 0 && isBack(a, rounds / q, p)) rounds /= q;
  }
  let best = 1;
  while (primes.some((q) => isBack(best, (p - 1) / q, p))) best++;
  return [rounds, best];
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at p - 1', text: 'That after `p - 1` shuffles everything is in order does not say that it is in order for the first time. The factor 3 with 13 needs 3 shuffles, and after 12 they have only been done four times.', wrong: 'Always says p - 1', shows: { p: 11, a: 4 } },
    { title: 'Taking each prime away only once', text: 'If 12 becomes 6, the 2 may come out once more. Ask again with the same prime until the answer is no or the prime is used up.', wrong: 'Divides by each prime once', shows: { p: 37, a: 6 } },
    { title: 'Being content with the half', text: 'A factor whose power with `(p - 1) / 2` is not 1 is no square, but it can still close after a third or a fifth. Every prime of `p - 1` needs its own look.', wrong: 'Tests only half of p - 1', shows: { p: 43, a: 7 } },
    { title: 'Going through divisors in pairs', text: 'A loop to the root gives small and large divisors in turns. The first hit is then not the smallest one. Collect them, sort them, and test afterwards, or make the number smaller by primes.', wrong: 'Takes the partner of a divisor too early', shows: { p: 37, a: 26 } },
    { title: 'Products that lose digits', text: 'For a prime near a trillion a product has 24 digits. A double rounds it, and 64 bits cut it off. Both give a wrong power without any error message.' },
  ],
  questions: [
    { q: 'Does every prime have a factor that needs all p - 1 shuffles?', a: 'Yes. The reason is that an equation of degree d has at most d solutions by a prime. So at most d places can come back after d shuffles, and when one counts over all divisors of p - 1, exactly enough remain for the full round.' },
    { q: 'Why is the search for the smallest one so short?', a: 'Such factors are common. Among 1 to p - 1 there are as many as there are numbers without a common factor with p - 1, mostly between a fifth and a half of all. Below a trillion the smallest is seldom larger than 100, although nobody has a proof of a good bound.' },
    { q: 'What if p is not a prime?', a: 'Then only factors without a common divisor with p shuffle at all, as others put two cards on one place. The round of each divides the number of such factors. And for most p that are not prime no factor reaches all of them.' },
    { q: 'What has this to do with decimals such as 1/7?', a: 'The digits of 1/p repeat with the round of 10. 10 closes with 41 after 5 steps, and 1/41 is 0.02439 02439 and so on. With 7 it takes all 6, so 1/7 has a period of six digits.' },
  ],
  related: ['find-the-exponent', 'last-digit-of-a-power', 'split-a-number-into-primes', 'inverse-for-dividing-with-remainders'],
}
