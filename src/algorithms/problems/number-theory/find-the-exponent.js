const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const isPrime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1 }
const primeUpTo = (n) => { while (!isPrime(n)) n--; return n }
// a to the power of e, less m as often as needed. The products are too long for ordinary numbers.
function power(a, e, m) {
  let r = 1n, x = BigInt(a)
  for (let k = BigInt(e), M = BigInt(m); k > 0n; k >>= 1n) { if (k & 1n) r = (r * x) % M; x = (x * x) % M }
  return Number(r)
}
// The smallest a that comes past all slabs
function root(m) {
  const parts = []
  let rest = m - 1
  for (let d = 2; d * d <= rest; d++) if (rest % d === 0) { parts.push(d); while (rest % d === 0) rest /= d }
  if (rest > 1) parts.push(rest)
  let a = m > 3 ? 2 : m - 1
  while (parts.some((q) => power(a, (m - 1) / q, m) === 1)) a++
  return a
}
const hopsOf = (n) => `${n} ${n === 1 ? 'hop' : 'hops'}`
const less = (x, m) => (x < m ? `${x}` : `${x}, less ${x - (x % m)} is ${x % m}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
// The way in lines of k hops. `known` says which slab belongs to a number of hops.
const way = (rows, k, known, tone = {}) => ({
  rows: range(0, rows).map((r) => range(0, k).map((c) => known.get(r * k + c) ?? '')), left: range(0, rows).map((r) => r * k),
  tone: Object.fromEntries(Object.entries(tone).map(([look, hops]) => [look, hops.filter((h) => h < rows * k).map((h) => [Math.floor(h / k), h % k])])),
})
// What k hops do at once: "7 times a multiplication by 2, so one by 128. Less 111, that is one by 17."
const atOnce = (a, k, m) => `${k} hops at once are ${k} times a multiplication by ${a}, so one by ${a ** k}.${a ** k < m ? '' : ` Less ${a ** k < 10000 && a ** k >= 2 * m ? `${Math.floor(a ** k / m)} · ${m} = ` : ''}${a ** k - power(a, k, m)}, that is one by ${power(a, k, m)}.`}`
const slabsFrom = (a, b, m, n) => { const out = [b]; while (out.length < n) out.push((out.at(-1) * a) % m); return out }

export default {
  rank: 760,
  title: 'Find the exponent',
  known: ['discrete logarithm', 'baby-step giant-step'],
  also: ['discrete log modulo a prime', 'solve a^x = b mod p', 'shanks algorithm'],
  level: 'hard',
  sections: ['numbers'],
  tags: ['square root blocks', 'hash map', 'meet in the middle', 'remainders', 'maths'],
  topics: ['hash-tables'],
  about: 'How often do you have to multiply by a until the remainder by a prime m is b? Find the smallest number.',

  task: [
    'The slabs of a path carry the numbers from 1 to `m - 1`, and fresh snow lies on them. The number `m` is a prime. A crow sits on slab 1. It hops by a fixed rule: from slab `s` it goes to slab `a · s`. If that number is `m` or more, it takes `m` away until it is below.',
    'After how many hops does the crow sit on slab `b` for the first time? Return 0 if `b` is 1, for it sits there from the beginning. Return -1 if it never gets to slab `b`. In numbers: find the smallest x for which `a` to the power of x leaves the rest `b` when it is divided by `m`.',
  ],
  call: {
    name: 'hopsToSlab',
    takes: {
      a: { type: 'long', label: 'Times this at each hop, a', min: 1, max: 2999999998 },
      b: { type: 'long', label: 'Wanted slab, b', min: 1, max: 2999999998 },
      m: { type: 'long', label: 'Prime number m', min: 2, max: 3000000000, most: 37 },
    },
    gives: 'long',
    valid({ a, b, m }) {
      if (!isPrime(m)) return 'm has to be a prime, such as 7, 13, 19, 23, 29, 31 or 37.'
      if (a >= m || b >= m) return `a and b have to be below m, so at most ${m - 1}.`
    },
  },
  examples: [
    { in: { a: 2, b: 20, m: 37 }, out: 25, why: 'The way begins 1, 2, 4, 8, 16, 32, and then comes 64, less 37, so 27. After 24 hops the crow is on slab 10, and one more hop leads to 20.' },
    { in: { a: 2, b: 15, m: 29 }, out: 27, why: 'The crow comes past all 28 slabs, and 15 is the last of them. The hop after that leads from 15 to 30, less 29, so back to slab 1.' },
    { in: { a: 4, b: 3, m: 7 }, out: -1, why: 'The crow goes 1, 4, 2 and then 1 again. It never gets to the slabs 3, 5 and 6.' },
    { in: { a: 5, b: 1, m: 11 }, out: 0, why: 'It sits on slab 1 without a single hop.' },
  ],
  limits: [
    { is: 'm is a prime up to 3,000,000,000', so: 'Hop by hop it can take 3 billion multiplications. With 55,000 footprints and as many strides it is less than 200,000.', met: ({ m }) => m === 2999999929 },
    { is: 'a and b from 1 to m - 1', so: 'A product stays below 9 quintillion, so it just fits into 64 bits with a sign. In JavaScript it needs `BigInt`.', met: ({ a, b, m }) => a === m - 1 || b === m - 1 },
  ],
  hints: [
    'You can find out quickly where the crow is after 1,000 hops, without doing them one by one. How? And why does that alone not lead to slab `b`?',
    'Let the crow hop on from slab `b`, only a few times, and write down where it lands. What do you know if one of these slabs is where it sits after 1,000 hops?',
    'Think of the whole way as lines of 7 hops each. Seven footprints in a row lie somewhere in it. Can they avoid the first place of every line?',
  ],
  asks: {
    views: { way: { type: 'grid', label: 'the slab after each hop, seven in a line' } },
    *steps({ a, b, m }) {
      const all = new Map(slabsFrom(a, 1, m, 30).map((s, i) => [i, s])), upTo = (n) => new Map([...all].filter(([i]) => i < n))
      yield { say: 'The crow sits on slab 1. Each hop leads to the slab with twice the number: 2, 4, 8, 16 and 32.', vars: { a, b, m }, way: way(4, 7, upTo(6), { now: range(0, 6) }) }
      yield { say: '32 · 2 is 64, and there are only 36 slabs. So 37 goes off, and the sixth hop leads to slab 27.', vars: { a, b, m }, way: way(4, 7, upTo(7), { pair: [5], now: [6] }) }
      yield { say: 'It goes on like that, back and forth over the path. The numbers look like thrown dice, so 20 does not tell you how far it is.', vars: { a, b, m }, way: way(4, 7, upTo(25), { kept: range(0, 25) }) }
      yield { say: 'The last line begins after 21 hops, and slab 20 is the fourth one behind that. So the crow gets there after 25 hops.', vars: { a, b, m }, way: way(4, 7, upTo(26), { good: [25] }) }
    },
  },
  cases: [
    { name: 'The smallest prime', in: { a: 1, b: 1, m: 2 } },
    { name: 'The crow never leaves slab 1', in: { a: 1, b: 4, m: 5 } },
    { name: 'Only back and forth', in: { a: 12, b: 12, m: 13 } },
    { name: 'A round shorter than a line', in: { a: 7, b: 11, m: 19 } },
    { name: 'A short round without the slab', in: { a: 2, b: 3, m: 31 } },
    { name: 'One hop', in: { a: 10, b: 10, m: 17 } },
    { name: 'The last slab of a long round', in: { a: 2, b: 500002, m: 1000003 } },
    { name: 'A short round among many slabs', in: { a: 1000002, b: 1000002, m: 1000003 } },
    { name: 'Large numbers, short way', in: { a: 2999999900, b: 2068405702, m: 2999999929 } },
    { name: 'A slab before the first milestone', in: { a: 5, b: 625, m: 999983 } },
  ],
  large: [1000, 1000000, 3000000000],
  random(r, n) {
    const m = n ? primeUpTo(r.int(Math.ceil(n / 2), n)) : r.pick([5, 7, 11, 13, 17, 19, 23, 29, 31, 37]), a = r.int(n ? 2 : 1, m - 1)
    return { a, b: r.int(0, 3) ? power(a, r.int(0, m - 2), m) : r.int(1, m - 1), m }
  },
  // The farthest slab: one hop before the crow is back on slab 1
  worst(n) {
    const m = primeUpTo(n), a = root(m)
    return { a, b: power(a, m - 2, m), m }
  },

  approaches: [
    {
      id: 'hop-by-hop',
      name: 'Hop and count',
      time: 'O(m)', space: 'O(1)',
      cost: 'Up to m - 1 hops. For m near 3 billion that is well over 10 seconds in C++ and several minutes in JavaScript.',
      idea: 'Do what the crow does. Start on slab 1, multiply by `a`, take the rest by `m`, and count until you are on slab `b`. If the crow gets back to slab 1 before that, stop.',
      right: 'Where the next hop leads depends only on the slab. So from slab 1 on everything comes again, and a slab that was not in the first round will never be. The crow does come back to slab 1, because `m` is a prime and every hop can be undone by exactly one hop back.',
      use: 'For `m` up to some million, and to check the faster ways.',
      views: { way: { type: 'grid', label: 'the slab after each hop, in lines' } },
      *steps({ a, b, m }) {
        const k = Math.ceil(Math.sqrt(m)), seen = new Map([[0, 1]])
        let end = 0, slab = 1
        while (slab !== b && (end === 0 || slab !== 1)) { slab = (slab * a) % m; end++ }
        const rows = Math.floor(end / k) + 1, found = slab === b
        yield { at: ['start', 'look'], say: b === 1 ? 'The crow sits on slab 1 from the beginning. That is the wanted one, so 0 hops are enough.' : `The crow sits on slab 1. Each hop is times ${a}, and ${m} goes off as often as needed. Slab ${b} is wanted.`, vars: { slab: 1, hops: 0 }, way: way(rows, k, seen, { [b === 1 ? 'good' : 'now']: [0] }) }
        if (b === 1) return 0
        slab = 1
        let from = 1
        for (let hops = 1; hops <= end; hops++) {
          const old = slab
          slab = (slab * a) % m
          seen.set(hops, slab)
          if (hops === end) {
            if (hops > from) yield { at: ['hop', 'look'], say: hops - from > 1 ? `Hops ${from} to ${hops - 1} lead to ${list(range(from, hops).map((h) => seen.get(h)))}. Slab ${b} is not among them.` : `Hop ${from} leads to ${old}, not to slab ${b}.`, vars: { slab: old, hops: hops - 1 }, way: way(rows, k, new Map([...seen].filter(([h]) => h < hops)), { now: range(from, hops) }) }
            yield found
              ? { at: ['hop', 'look'], say: `Hop ${hops}: ${old} · ${a} = ${less(old * a, m)}. That is the wanted slab, so the answer is ${hops}.`, vars: { slab, hops }, way: way(rows, k, seen, { good: [hops] }) }
              : { at: ['hop', 'back'], say: `Hop ${hops}: ${old} · ${a} = ${less(old * a, m)}. The crow is back on slab 1, and from here on everything comes again. Slab ${b} was not among them, so it never gets there.`, vars: { slab, hops }, way: way(rows, k, seen, { bad: [0, hops] }) }
            return found ? hops : -1
          }
          if (hops >= k && (hops + 1) % k) continue
          yield { at: ['hop', 'look'], say: hops === from ? `Hop ${hops}: ${old} · ${a} = ${less(old * a, m)}. Not slab ${b}${hops === 1 ? ', so on it goes' : ''}.` : `Hops ${from} to ${hops} lead to ${list(range(from, hops + 1).map((h) => seen.get(h)))}. Slab ${b} is not among them.`, vars: { slab, hops }, way: way(rows, k, new Map(seen), { now: range(from, hops + 1) }) }
          from = hops + 1
        }
      },
      code: {
        python: `
def hops_to_slab(a, b, m):
    slab, hops = 1, 0                  #@ start
    while slab != b:                   #@ look
        slab = slab * a % m            #@ hop
        hops += 1                      #@ hop
        if slab == 1:
            return -1                  #@ back
    return hops
`,
        js: `
function hopsToSlab(a, b, m) {
  const times = BigInt(a), size = BigInt(m), wanted = BigInt(b);
  let slab = 1n, hops = 0;             //@ start
  while (slab !== wanted) {            //@ look
    slab = slab * times % size;        //@ hop
    hops++;                            //@ hop
    if (slab === 1n) return -1;        //@ back
  }
  return hops;
}
`,
        java: `
class Solution {
  static long hopsToSlab(long a, long b, long m) {
    long slab = 1, hops = 0;           //@ start
    while (slab != b) {                //@ look
      slab = slab * a % m;             //@ hop
      hops++;                          //@ hop
      if (slab == 1) return -1;        //@ back
    }
    return hops;
  }
}
`,
        cpp: `
long long hopsToSlab(long long a, long long b, long long m) {
  long long slab = 1, hops = 0;        //@ start
  while (slab != b) {                  //@ look
    slab = slab * a % m;               //@ hop
    hops++;                            //@ hop
    if (slab == 1) return -1;          //@ back
  }
  return hops;
}
`,
      },
    },
    {
      id: 'milestones-along-the-way',
      name: 'Set up milestones, then walk to one',
      time: 'O(√m)', space: 'O(√m)',
      cost: 'About √m milestones and √m hops from slab b. For m near 3 billion that is 55,000 each, instead of 3 billion hops.',
      idea: [
        'Large strides are cheap: `k` hops are `k` times a multiplication by `a`, and that is one multiplication by `a` to the power of `k`. So note where the crow is after `k`, `2 · k`, `3 · k` hops and so on. These are the milestones, with the number of hops on each.',
        'Now go to slab `b` and hop on from there. Nobody knows where on the way it is, but the next milestone is less than `k` hops away. If the crow is at milestone 28 after 3 hops, slab `b` was at 28 - 3 = 25.',
        'Many milestones make a long list, few make a long walk from slab `b`. With `k` near the root of `m` both are short.',
        'The first hit need not be the smallest. With `a` = 7 and `m` = 19 the crow goes 1, 7, 11, 1, 7, 11, so slab 11 is hop 2 and hop 5. There the first hit gives 5 and a later one 2. So look at all `k` slabs and take the smallest result.',
      ],
      right: 'Let `x` be the answer, and not 0. Between `x` and `x + k - 1` there is a multiple of `k`, so one of the `k` slabs is a milestone, and it leads to `x`. Every other hit is a number of hops to slab `b`, too, so it cannot be smaller. If there is no hit at all, there is no `x`.',
      use: 'When many slabs are asked for with the same `a` and `m`. The milestones stay as they are, and only the walk is new.',
      views: { way: { type: 'grid', label: 'the way in lines, as far as it is known' }, walk: { type: 'row', label: 'hops from slab b on, and where they lead' } },
      *steps({ a, b, m }) {
        const k = Math.ceil(Math.sqrt(m)), stride = power(a, k, m)
        if (b === 1) {
          yield { at: 'zero', say: 'The crow sits on slab 1 from the beginning, so 0 hops are enough.', vars: { k }, way: way(1, k, new Map([[0, 1]]), { good: [0] }) }
          return 0
        }
        const ends = range(1, k + 2).map((i) => i * k).filter((h) => h < m + k), rows = ends.at(-1) / k + 1
        const known = new Map([[0, 1]]), stones = new Map(), walk = slabsFrom(a, b, m, k), blank = (n) => walk.map((s, i) => (i < n ? s : ''))
        const draw = (tone = {}, extra = []) => way(rows, k, new Map([...known, ...extra]), tone), first = () => [...known.keys()]
        yield { at: ['zero', 'width'], say: `Write the way in lines of k = ${k} hops, the root of ${m} rounded up. Only the first place of each line gets a milestone, and that is quick.`, vars: { k }, way: draw({ now: [0] }), walk: { cells: blank(0) } }
        let here = 1, round = 1
        for (let s = a; s !== 1; s = (s * a) % m) round++
        for (const [i, hops] of ends.entries()) {
          const old = here, last = i === ends.length - 1, past = last && round > hops - k
          here = (here * stride) % m
          known.set(hops, here)
          const twice = stones.has(here)
          if (!twice) stones.set(here, hops)
          const product = less(old * stride, m), stands = twice ? `Slab ${here} has a milestone already, and the smaller number stays.` : `Milestone ${hops} stands on slab ${here}.`
          const how = past ? `${i > 2 ? 'So it goes on. ' : ''}After ${hops - k} hops the crow is on slab ${old}. The next stride goes past the end of the round, so slab ${here} comes a second time. It was hop ${hops - round}, too.` : i === 1 ? `From slab ${old}, times ${stride} for the next stride: ${product}. ${stands}` : `${i > 2 ? `So it goes on, up to ${hops} hops:` : `After ${hops} hops:`} ${old} · ${stride} = ${product}. ${stands}`
          if (i < 2 || last) yield { at: i ? 'stone' : ['width', 'stone'], say: i === 0 ? `${atOnce(a, k, m)} So milestone ${hops} stands on slab ${here}.` : how, vars: { k, stride, here }, way: draw({ now: i > 2 ? ends.slice(2) : [hops], kept: first().filter((h) => h && h < hops && (i < 3 || h < 3 * k)) }), walk: { cells: blank(0) } }
        }
        let best = -1, hits = 0
        for (const [j, slab] of walk.entries()) {
          const stone = stones.get(slab), start = j ? `${hopsOf(j)} from slab ${b} on: ${walk[j - 1]} · ${a} = ${less(walk[j - 1] * a, m)}.` : `Now go to slab ${b}, wherever it lies.`
          if (stone === undefined) {
            yield { at: j ? ['walk', 'look'] : 'look', say: `${start} ${j ? 'No milestone there.' : `There is no milestone on it, but the next one is less than ${k} hops away.`}`, vars: { k, j, best }, way: draw({ kept: first() }), walk: { cells: blank(j + 1), tone: { now: [j] } } }
            continue
          }
          const x = stone - j, better = best < 0 || x < best
          if (better) best = x
          hits++
          yield { at: j ? ['walk', 'look'] : 'look', say: `${start} Milestone ${stone} stands there. So slab ${b} is ${j ? `${hopsOf(j)} before it, at ${stone} - ${j} = ${x}` : `at ${x}`}.${better ? (hits === 1 && j < k - 1 ? ' Go on, a later hit could give less.' : '') : ` That is not less than ${best}.`}`, vars: { k, j, best }, way: draw({ kept: first(), pair: range(x + 1, x + k), now: [stone], good: [x] }, walk.map((s, i) => [x + i, s])), walk: { cells: blank(j + 1), tone: { pair: range(1, j), good: [0], now: [j] } } }
        }
        yield { at: 'end', say: best < 0 ? `None of the ${k} slabs has a milestone. If slab ${b} were on the way, one of them would have to. So the crow never gets there.` : `All ${k} slabs are looked at. ${hits === 1 ? 'No other milestone was met, so the answer' : 'The smallest number'} is ${best}.`, vars: { k, best }, way: best < 0 ? draw({ kept: first() }) : draw({ kept: first(), pair: range(best + 1, best + k), good: [best] }, walk.map((s, i) => [best + i, s])), walk: { cells: walk, tone: best < 0 ? { bad: range(0, k) } : { good: [0] } } }
        return best
      },
      code: {
        python: `
from math import isqrt

def hops_to_slab(a, b, m):
    if b == 1:                         #@ zero
        return 0
    k = isqrt(m) + 1                   #@ width
    stride = pow(a, k, m)              #@ width
    stones, here = {}, 1
    for hops in range(k, m + k, k):
        here = here * stride % m       #@ stone
        stones.setdefault(here, hops)  #@ stone
    slab, best = b, -1
    for j in range(k):
        if slab in stones:             #@ look
            x = stones[slab] - j
            if best < 0 or x < best:
                best = x
        slab = slab * a % m            #@ walk
    return best                        #@ end
`,
        js: `
function hopsToSlab(a, b, m) {
  if (b === 1) return 0;               //@ zero
  const times = BigInt(a), size = BigInt(m);
  const k = Math.ceil(Math.sqrt(m));   //@ width
  let stride = 1n;
  for (let j = 0; j < k; j++) stride = stride * times % size;   //@ width
  const stones = new Map();
  let here = 1n;
  for (let hops = k; hops < m + k; hops += k) {
    here = here * stride % size;                         //@ stone
    if (!stones.has(here)) stones.set(here, hops);       //@ stone
  }
  let slab = BigInt(b), best = -1;
  for (let j = 0; j < k; j++) {
    const stone = stones.get(slab);    //@ look
    if (stone !== undefined && (best < 0 || stone - j < best)) best = stone - j;
    slab = slab * times % size;        //@ walk
  }
  return best;                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long hopsToSlab(long a, long b, long m) {
    if (b == 1) return 0;              //@ zero
    int k = (int) Math.ceil(Math.sqrt(m));   //@ width
    long stride = 1;
    for (int j = 0; j < k; j++) stride = stride * a % m;   //@ width
    Map<Long, Long> stones = new HashMap<>();
    long here = 1;
    for (long hops = k; hops < m + k; hops += k) {
      here = here * stride % m;        //@ stone
      stones.putIfAbsent(here, hops);  //@ stone
    }
    long slab = b, best = -1;
    for (int j = 0; j < k; j++) {
      Long stone = stones.get(slab);   //@ look
      if (stone != null && (best < 0 || stone - j < best)) best = stone - j;
      slab = slab * a % m;             //@ walk
    }
    return best;                       //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <unordered_map>
using namespace std;

long long hopsToSlab(long long a, long long b, long long m) {
  if (b == 1) return 0;                //@ zero
  int k = (int) ceil(sqrt((double) m));      //@ width
  long long stride = 1;
  for (int j = 0; j < k; j++) stride = stride * a % m;   //@ width
  unordered_map<long long, long long> stones;
  long long here = 1;
  for (long long hops = k; hops < m + k; hops += k) {
    here = here * stride % m;          //@ stone
    stones.emplace(here, hops);        //@ stone
  }
  long long slab = b, best = -1;
  for (int j = 0; j < k; j++) {
    auto stone = stones.find(slab);    //@ look
    if (stone != stones.end() && (best < 0 || stone->second - j < best)) {
      best = stone->second - j;
    }
    slab = slab * a % m;               //@ walk
  }
  return best;                         //@ end
}
`,
      },
    },
    {
      id: 'footprints-then-strides',
      name: 'Leave footprints first, then take strides',
      time: 'O(√m)', space: 'O(√m)',
      cost: 'About √m footprints and at most about √m strides, and it is over at the first hit. For m near 3 billion that is 55,000 of each.',
      idea: [
        'Turn it round. First let the crow hop `k - 1` times from slab `b` and note every footprint. The slabs lie wildly over the path, but the crow visits them one after the other: at hops `x`, `x + 1`, `x + 2` and so on. Only `x` is not known.',
        'Then start on slab 1 and take strides of `k` hops at once. One multiplication by `a` to the power of `k` does that. A stride can jump over a single slab, but never over `k` footprints in a row. So sooner or later you step into one of them.',
        'If that is after `hops` hops, and the footprint was number `j`, then slab `b` lies `j` hops before it. The answer is `hops - j`.',
        'With `k` near the root of `m` there are about as many strides as footprints, and that makes the sum smallest.',
      ],
      right: [
        'Let `x` be the answer, and not 0. Exactly one multiple of `k` lies from `x` to `x + k - 1`. The stride that gets there steps into the footprint of slab `b`, or into one of those behind it.',
        'An earlier hit is impossible: it would give a smaller number of hops that also leads to slab `b`. If the round is short and a slab gets two footprints, the later one counts, for it gives the smaller number. That is why a new number replaces the old one.',
      ],
      use: 'The usual way for a single question. It stops early if slab `b` is near the beginning.',
      views: { way: { type: 'grid', label: 'the way in lines, as far as it is known' }, prints: { type: 'row', label: 'footprints from slab b on' } },
      *steps({ a, b, m }) {
        const k = Math.ceil(Math.sqrt(m)), stride = power(a, k, m)
        if (b === 1) {
          yield { at: 'zero', say: 'The crow sits on slab 1 from the beginning, so 0 hops are enough.', vars: { k }, way: way(1, k, new Map([[0, 1]]), { good: [0] }) }
          return 0
        }
        const prints = slabsFrom(a, b, m, k), last = new Map(prints.map((s, j) => [s, j]))
        const ends = [], known = new Map([[0, 1]])
        for (let hops = k, here = stride; hops < m + k; hops += k, here = (here * stride) % m) { ends.push([hops, here]); if (last.has(here)) break }
        const rows = ends.at(-1)[0] / k + 1, draw = (tone = {}, extra = []) => way(rows, k, new Map([...known, ...extra]), tone), first = () => [...known.keys()]
        const row = (n, tone = {}) => ({ cells: prints.map((s, i) => (i < n ? s : '')), tone })
        yield { at: ['zero', 'width'], say: `Think of the way as lines of k = ${k} hops, the root of ${m} rounded up. Only its beginning is known, slab 1. Slab ${b} lies somewhere on it.`, vars: { k }, way: draw({ now: [0] }), prints: row(0) }
        for (const [j, slab] of prints.entries()) {
          const before = prints.indexOf(slab)
          if (j > 2 && j < k - 1 && before === j) continue
          const from = j === k - 1 && j > 3 ? 3 : j
          yield { at: 'print', say: j === 0 ? `Let the crow hop on from slab ${b} and note its footprints. Number 0 is slab ${b} itself.` : before < j ? `Footprint ${j} is on slab ${slab} once more. Keep the later number, ${j} instead of ${before}.` : from < j ? `The next ones are on ${list(prints.slice(from))}. That makes ${k} footprints.` : `Footprint ${j}: ${prints[j - 1]} · ${a} = ${less(prints[j - 1] * a, m)}.`, vars: { k, j }, way: draw({ kept: [0] }), prints: row(j + 1, { now: range(from, j + 1) }) }
        }
        yield { at: [], say: `These ${k} slabs follow each other on the way, wherever they lie. A line has only ${k} places, so one of them must be the first of a line. Look only there.`, vars: { k }, way: draw({ now: range(0, rows).map((r) => r * k) }), prints: row(k, { pair: range(0, k) }) }
        for (const [i, [hops, here]] of ends.entries()) {
          const old = i ? ends[i - 1][1] : 1, j = last.get(here)
          known.set(hops, here)
          const start = i === 1 ? `From slab ${old}, times ${stride} for the next stride: ${less(old * stride, m)}. After ${hops} hops the crow is on slab ${here}.` : i ? `After ${hops} hops: ${old} · ${stride} = ${less(old * stride, m)}.` : `${atOnce(a, k, m)} So the first stride leads to slab ${here}.`
          if (j === undefined) {
            yield { at: ['stride', 'meet'], say: `${start} No footprint there.`, vars: { k, stride, hops, here }, way: draw({ now: [hops], kept: first().slice(0, -1) }), prints: row(k, { pair: range(0, k) }) }
            continue
          }
          const x = hops - j
          yield { at: ['stride', 'meet'], say: `${start} Footprint ${j} is there.`, vars: { k, stride, hops, here }, way: draw({ now: [hops], kept: first().slice(0, -1) }), prints: row(k, { pair: range(0, k).filter((n) => n !== j), now: [j] }) }
          yield { at: 'meet', say: `So the footprints have found their place. Number ${j} is at ${hops} hops, and slab ${b} is ${j ? `${hopsOf(j)} before it: ${hops} - ${j} = ${x}` : 'right there'}.`, vars: { k, stride, hops, here, x }, way: draw({ kept: first(), pair: range(x + 1, x + k), good: [x] }, prints.map((s, n) => [x + n, s])), prints: row(k, { pair: range(1, k), good: [0] }) }
          return x
        }
        yield { at: 'never', say: `The strides have passed ${ends.at(-1)[0]} hops, more than there are slabs, and stepped into no footprint. So slab ${b} is not on the way.`, vars: { k, stride }, way: draw({ kept: first() }), prints: row(k, { bad: range(0, k) }) }
        return -1
      },
      code: {
        python: `
from math import isqrt

def hops_to_slab(a, b, m):
    if b == 1:                         #@ zero
        return 0
    k = isqrt(m) + 1                   #@ width
    prints, slab = {}, b
    for j in range(k):
        prints[slab] = j               #@ print
        slab = slab * a % m            #@ print
    stride, here = pow(a, k, m), 1
    for hops in range(k, m + k, k):
        here = here * stride % m       #@ stride
        if here in prints:             #@ meet
            return hops - prints[here] #@ meet
    return -1                          #@ never
`,
        js: `
function hopsToSlab(a, b, m) {
  if (b === 1) return 0;               //@ zero
  const times = BigInt(a), size = BigInt(m);
  const k = Math.ceil(Math.sqrt(m));   //@ width
  const prints = new Map();
  let slab = BigInt(b), stride = 1n;
  for (let j = 0; j < k; j++) {
    prints.set(slab, j);               //@ print
    slab = slab * times % size;        //@ print
    stride = stride * times % size;
  }
  let here = 1n;
  for (let hops = k; hops < m + k; hops += k) {
    here = here * stride % size;       //@ stride
    const j = prints.get(here);
    if (j !== undefined) return hops - j;   //@ meet
  }
  return -1;                           //@ never
}
`,
        java: `
import java.util.*;

class Solution {
  static long hopsToSlab(long a, long b, long m) {
    if (b == 1) return 0;              //@ zero
    int k = (int) Math.ceil(Math.sqrt(m));   //@ width
    Map<Long, Integer> prints = new HashMap<>();
    long slab = b, stride = 1;
    for (int j = 0; j < k; j++) {
      prints.put(slab, j);             //@ print
      slab = slab * a % m;             //@ print
      stride = stride * a % m;
    }
    long here = 1;
    for (long hops = k; hops < m + k; hops += k) {
      here = here * stride % m;        //@ stride
      Integer j = prints.get(here);
      if (j != null) return hops - j;  //@ meet
    }
    return -1;                         //@ never
  }
}
`,
        cpp: `
#include <cmath>
#include <unordered_map>
using namespace std;

long long hopsToSlab(long long a, long long b, long long m) {
  if (b == 1) return 0;                //@ zero
  int k = (int) ceil(sqrt((double) m));      //@ width
  unordered_map<long long, int> prints;
  long long slab = b, stride = 1;
  for (int j = 0; j < k; j++) {
    prints[slab] = j;                  //@ print
    slab = slab * a % m;               //@ print
    stride = stride * a % m;
  }
  long long here = 1;
  for (long long hops = k; hops < m + k; hops += k) {
    here = here * stride % m;          //@ stride
    auto found = prints.find(here);
    if (found != prints.end()) return hops - found->second;   //@ meet
  }
  return -1;                           //@ never
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Rounds the root down and takes k strides',
      js: `
function hopsToSlab(a, b, m) {
  if (b === 1) return 0;
  const times = BigInt(a), size = BigInt(m), k = Math.floor(Math.sqrt(m));
  const prints = new Map();
  let slab = BigInt(b), stride = 1n;
  for (let j = 0; j < k; j++) {
    prints.set(slab, j);
    slab = slab * times % size;
    stride = stride * times % size;
  }
  let here = 1n;
  for (let i = 1; i <= k; i++) {
    here = here * stride % size;
    const j = prints.get(here);
    if (j !== undefined) return i * k - j;
  }
  return -1;
}
`,
    },
    {
      name: 'Keeps the first footprint on a slab',
      js: `
function hopsToSlab(a, b, m) {
  if (b === 1) return 0;
  const times = BigInt(a), size = BigInt(m), k = Math.ceil(Math.sqrt(m));
  const prints = new Map();
  let slab = BigInt(b), stride = 1n;
  for (let j = 0; j < k; j++) {
    if (!prints.has(slab)) prints.set(slab, j);
    slab = slab * times % size;
    stride = stride * times % size;
  }
  let here = 1n;
  for (let hops = k; hops < m + k; hops += k) {
    here = here * stride % size;
    const j = prints.get(here);
    if (j !== undefined) return hops - j;
  }
  return -1;
}
`,
    },
    {
      name: 'Forgets that no hop at all may be enough',
      js: `
function hopsToSlab(a, b, m) {
  const times = BigInt(a), size = BigInt(m), k = Math.ceil(Math.sqrt(m));
  const prints = new Map();
  let slab = BigInt(b), stride = 1n;
  for (let j = 0; j < k; j++) {
    prints.set(slab, j);
    slab = slab * times % size;
    stride = stride * times % size;
  }
  let here = 1n;
  for (let hops = k; hops < m + k; hops += k) {
    here = here * stride % size;
    const j = prints.get(here);
    if (j !== undefined) return hops - j;
  }
  return -1;
}
`,
    },
    {
      name: 'Goes to the first milestone and no further',
      js: `
function hopsToSlab(a, b, m) {
  if (b === 1) return 0;
  const times = BigInt(a), size = BigInt(m), k = Math.ceil(Math.sqrt(m));
  let stride = 1n;
  for (let j = 0; j < k; j++) stride = stride * times % size;
  const stones = new Map();
  let here = 1n;
  for (let hops = k; hops < m + k; hops += k) {
    here = here * stride % size;
    if (!stones.has(here)) stones.set(here, hops);
  }
  let slab = BigInt(b);
  for (let j = 0; j < k; j++) {
    if (stones.has(slab)) return stones.get(slab) - j;
    slab = slab * times % size;
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Rounding the root down', text: 'The root of 29 is 5.4. With `k` = 5 and five strides you only get to 25 hops, and slab 15 lies at 27. Round up, or go on until the strides have passed `m` hops.', wrong: 'Rounds the root down and takes k strides', shows: { a: 2, b: 15, m: 29 } },
    { title: 'Keeping the first of two footprints', text: 'With `m` = 19 and `a` = 7 the crow goes 1, 7, 11 and then 1 again. The five footprints are on two slabs twice. For the smallest answer the later number counts, because it is taken away.', wrong: 'Keeps the first footprint on a slab', shows: { a: 7, b: 11, m: 19 } },
    { title: 'Forgetting 0 hops', text: 'The strides begin with `k` hops, so they never look at slab 1 at the start. If `b` is 1, they find the end of the first round, and that is a right way but not the shortest.', wrong: 'Forgets that no hop at all may be enough', shows: { a: 5, b: 1, m: 11 } },
    { title: 'Trusting the first milestone', text: 'In a short round the same slab has many numbers. The first milestone you come to may belong to a later round. Go all `k` hops and take the smallest result.', wrong: 'Goes to the first milestone and no further', shows: { a: 7, b: 11, m: 19 } },
    { title: 'Products that are too long', text: 'Two numbers below 3 billion multiply to 19 digits. That fits into 64 bits with a sign, but not into 32 bits, and JavaScript is only exact up to 16 digits. There you need `BigInt` for the product.' },
  ],
  questions: [
    { q: 'What is the searched number called?', a: 'The discrete logarithm of `b` to the base `a`. An ordinary logarithm asks the same thing without remainders. There you can come closer step by step, because larger powers are larger. With remainders the numbers jump, so a near miss tells you nothing.' },
    { q: 'What has it to do with secrets?', a: 'Two people can agree on a secret key while everybody listens. Each one thinks of a number of hops and only tells the slab. Then each starts on slab 1 again and takes the slab of the other as the new `a`, for as many hops as he thought of. Both end on the same slab. With 600 digits that takes a few thousand multiplications. To find the hops from the slab, the strides of this page would need more steps than there are atoms on earth.' },
    { q: 'Why is k near the root of m the best choice?', a: 'You need `k` footprints and up to `m / k` strides. With `k` = 1,000 and `m` = 3 billion that is 1,000 and 3 million. With `k` = 54,773 it is 54,773 for both. Whenever one of them gets shorter, the other gets longer, and the sum is smallest when both are equal.' },
    { q: 'Does m have to be a prime?', a: 'The rounds only have to be closed, so that every hop can be undone. For this it is enough that `a` and `m` have no common factor. If they have one, the first few hops may lead into the round from outside, and they need a look of their own.' },
    { q: 'Is there a way without the long list?', a: 'Yes, one that wanders about by a fixed rule until it meets its own track. It takes about as long and keeps only a few numbers, but it relies on chance. And if `m - 1` has only small factors, the question can be split into small ones and is quick even for huge numbers.' },
  ],
  related: ['last-digit-of-a-power', 'power-by-halving', 'number-from-its-remainders', 'reach-a-sum-with-forty-numbers'],
}
