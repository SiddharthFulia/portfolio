const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LIMIT = 10000000000000
const root = (x) => Math.floor(Math.sqrt(x))
const loose = (x) => range(2, root(x) + 1).every((k) => x % (k * k))
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const few = (xs) => (xs.length > 4 ? `${xs.slice(0, 3).join(', ')} and so on` : listed(xs))
const signOf = (k) => { if (!loose(k)) return 0; let s = 1; for (let p = 2; k > 1; p++) while (k % p === 0) { s = -s; k /= p } return s }
// All numbers up to n as a wall with ten in each line
const wall = (n, tones) => {
  const tone = {}
  for (const [name, test] of Object.entries(tones)) tone[name] = range(1, n + 1).filter(test).map((x) => [Math.floor((x - 1) / 10), (x - 1) % 10])
  return { rows: range(0, Math.ceil(n / 10)).map((r) => range(1, 11).map((c) => (10 * r + c > n ? '' : 10 * r + c))), tone }
}

// The signs as JavaScript, with the places open where people go wrong
const signs = ({ sign = 'parts.some((p, i) => p === parts[i - 1]) ? 0 : parts.length % 2 ? -1 : 1', go = 'k * k <= n', square = 'k * k' } = {}) => `
function looseOrders(n) {
  let root = Math.floor(Math.sqrt(n)), total = 0;
  const first = new Int32Array(root + 1);
  for (let p = 2; p <= root; p++) {
    if (!first[p]) for (let m = p; m <= root; m += p) if (!first[m]) first[m] = p;
  }
  for (let k = 1; ${go}; k++) {
    const parts = [];
    for (let rest = k; rest > 1; rest /= first[rest]) parts.push(first[rest]);
    const sign = ${sign};
    if (sign) total += sign * Math.floor(n / (${square}));
  }
  return total;
}
`

export default {
  rank: 25015,
  title: 'Count the numbers that are no multiple of a square',
  known: ['square-free numbers', 'Möbius function'],
  also: ['count squarefree numbers up to n', 'number of square-free integers', 'inclusion and exclusion with squares of primes', 'Mobius sieve'],
  level: 'very hard',
  sections: ['number-theory'],
  parts: { numbers: 'prime-factors', 'number-theory': 'inclusion-exclusion' },
  tags: ['primes', 'counting', 'maths'],
  topics: ['sieve'],
  about: 'A bakery has square boxes only. How many orders from 1 to ten trillion cakes cannot be packed into equal full boxes?',

  task: [
    'A bakery has square boxes for 2 · 2 cakes, for 3 · 3 cakes, for 4 · 4 and so on, in every size from 2 on. An order can be packed if there is **one** size of box so that all cakes go into boxes of this size and every box is full.',
    'So 12 cakes can be packed, into three boxes with 4 cakes. But 6 or 10 cakes cannot, and a single cake cannot either.',
    'You get a number `n`. Think of all orders from 1 cake to `n` cakes, and return how many of them cannot be packed.',
  ],
  call: {
    name: 'looseOrders',
    takes: { n: { type: 'long', label: 'Largest order', min: 1, max: LIMIT, most: 60 } },
    gives: 'long',
  },
  examples: [
    { in: { n: 40 }, out: 26, why: '4 · 4 cakes need no box of their own, as 16 is a multiple of 4. Ten orders are multiples of 4, four of 9, one of 25, and 36 is among the first two. So 10 + 4 + 1 - 1 = 14 can be packed.' },
    { in: { n: 9 }, out: 6, why: '4, 8 and 9 cakes can be packed. 1, 2, 3, 5, 6 and 7 cannot.' },
  ],
  limits: [
    { is: 'n goes from 1 to 10,000,000,000,000', so: 'Nobody can look at each order on its own, and a list of them fits into no memory. But a square up to n has a root of at most 3,162,277.' },
    { is: 'The answer can have 13 digits', so: 'That is too much for 32 bits. All numbers on the way stay below 2⁵³, so JavaScript is exact as well.', met: ({ n }) => n > 2000000000000 },
  ],
  hints: [
    'An order of 48 cakes fits into boxes of 4 and into boxes of 16. Which box sizes can you leave out, because a smaller one does the same work?',
    'Take away the multiples of 4, then those of 9, of 25 and so on. Which orders have been taken away twice, and how do you put that right? What happens at 900?',
    'So each box size `k · k` needs a sign: plus, minus or nothing. It depends only on the primes in `k`, and `k` goes only up to the root of `n`.',
  ],
  asks: {
    views: { wall: { type: 'grid', label: 'orders from 1 to n cakes' } },
    *steps({ n }) {
      yield { say: `Here are all orders from 1 to ${n} cakes. Which of them cannot be packed?`, vars: { n }, wall: wall(n, {}) }
      yield { say: '12 cakes fill three boxes of 2 · 2. So 12 can be packed, like every multiple of 4.', vars: { n }, wall: wall(n, { now: (x) => x === 12, bad: (x) => x % 4 === 0 && x !== 12 }) }
      yield { say: '18 cakes fill two boxes of 3 · 3. All multiples of 9 go the same way.', vars: { n }, wall: wall(n, { now: (x) => x === 18, bad: (x) => x % 9 === 0 && x !== 18, gone: (x) => x % 4 === 0 && x % 9 }) }
      yield { say: '13 cakes would fill a box of 4 and a box of 9, but all boxes have to be of one size. So 13 stays loose.', vars: { n }, wall: wall(n, { now: (x) => x === 13, gone: (x) => x % 4 === 0 || x % 9 === 0 }) }
      yield { say: 'After the boxes with 25 nothing else can be packed. 26 orders are left, and the answer is 26.', vars: { answer: 26 }, wall: wall(n, { good: loose, gone: (x) => !loose(x) }) }
    },
  },
  hidden: [
    { name: 'A single cake', in: { n: 1 }, breaks: 'Taking away the squares themselves. 1 is a square, but there is no box for a single cake, so the answer is 1.', catches: ['Counts what is no square'] },
    { name: 'The first full box', in: { n: 4 }, breaks: 'Ending just before the root of n. 2 · 2 is exactly 4, so 4 cakes can be packed.', catches: ['Stops before the root', 'Counts what is no square'] },
    { name: 'A box in a box', in: { n: 17 }, breaks: 'Treating 16 like a product of two different primes. Its multiples have already gone with the 4.', catches: ['Counts equal primes too'] },
    { name: 'The first double', in: { n: 36 }, breaks: 'Taking 36 away with the 4 and once more with the 9. It has to come back once.', catches: ['Takes common multiples away twice', 'Stops before the root'] },
    { name: 'The first triple', in: { n: 900 }, breaks: 'A plus for every box made of several primes. 900 has gone three times and come back three times, so it must go once more.', catches: ['Adds again for three primes', 'Takes common multiples away twice'] },
    { name: 'Some thousand orders', in: { n: 52901 }, breaks: 'Signs that are right for small boxes only. 210 · 210 is 44,100, and with its four primes it gets a plus.', catches: ['Adds again for three primes', 'Counts equal primes too'] },
    { name: 'Five billion orders', size: 5000000000, make: (r, n) => ({ n }), breaks: 'Squares in 32 bits. From 46,341 on the square of the box size does not fit any more.', catches: ['Squares in 32 bits', 'cross-out-every-multiple'] },
    { name: 'The largest n', size: LIMIT, make: 'worst', want: ({ n }) => (n === LIMIT ? 6079271018294 : undefined), breaks: 'Crossing out on a wall with ten trillion fields. It fits into no memory.', catches: ['cross-out-every-multiple', 'Squares in 32 bits'] },
    { name: 'The square of a large prime', size: 3162277 ** 2, make: (r, n) => ({ n }), breaks: 'Leaving out the last box size. Its square is n itself, and no other square divides n.', catches: ['cross-out-every-multiple', 'Stops before the root'] },
    { name: 'One less than this square', size: 3162277 ** 2 - 1, make: (r, n) => ({ n }), breaks: 'A root that was rounded up. Then the box size 3,162,277 takes part, though its square is too large by 1.', catches: ['cross-out-every-multiple'] },
    { name: 'A large n, by chance', size: LIMIT, make: 'random', breaks: 'Every way whose steps grow with n itself.', catches: ['cross-out-every-multiple', 'Squares in 32 bits', 'Adds again for three primes'] },
  ],
  random: (r, size) => ({ n: size ? r.int(Math.max(1, Math.floor(size / 2)), size) : r.int(1, 60) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'cross-out-every-multiple',
      name: 'Cross out every multiple on a list',
      time: 'O(n)', space: 'O(n)',
      cost: 'All boxes together cross out less than 0.65 · n times, because 1/4 + 1/9 + 1/16 and so on stays below 0.65. But the list needs a place for every order.',
      idea: [
        'Write down all orders from 1 to `n`. Take the box with 4 cakes and cross out 4, 8, 12 and so on. Then do the same with the boxes of 9, 16, 25, as long as one box is not larger than `n`.',
        'What is not crossed out at the end fits into no box. Count it.',
        'This is a sieve, as it is known from the prime numbers, only with squares in place of primes.',
      ],
      right: 'An order can be packed into boxes of `k · k` exactly if it is a multiple of `k · k`, and all these multiples are crossed out. A box with more than `n` cakes can never be full. So every order that can be packed is crossed out at least once, and no other one is touched.',
      use: 'For n up to some ten million, or when you need to know for every single order whether it can be packed.',
      views: { wall: { type: 'grid', label: 'orders from 1 to n cakes' } },
      *steps({ n }) {
        const gone = new Set()
        yield { at: 'begin', say: `Write down all orders from 1 to ${n}. Nothing is crossed out yet.`, vars: { n }, wall: wall(n, {}) }
        for (let k = 2; k * k <= n; k++) {
          const all = range(1, Math.floor(n / (k * k)) + 1).map((i) => i * k * k), fresh = all.filter((x) => !gone.has(x)), before = new Set(gone)
          all.forEach((x) => gone.add(x))
          yield { at: 'cross', say: `Boxes with ${k} · ${k} = ${k * k} cakes: cross out ${few(all)}.${fresh.length ? '' : ` ${all.length > 1 ? 'They were' : 'It was'} crossed out before.`}`, vars: { k }, wall: wall(n, { now: (x) => all.includes(x), gone: (x) => before.has(x) && !all.includes(x) }) }
        }
        yield { at: 'end', say: `The next box would be larger than ${n}. ${n - gone.size} orders are not crossed out.`, vars: { answer: n - gone.size }, wall: wall(n, { good: (x) => !gone.has(x), gone: (x) => gone.has(x) }) }
        return n - gone.size
      },
      code: {
        python: `
def loose_orders(n):
    loose = bytearray([1]) * (n + 1)     #@ begin
    loose[0] = 0
    k = 2
    while k * k <= n:
        loose[k * k::k * k] = bytes(n // (k * k))   #@ cross
        k += 1
    return sum(loose)                    #@ end
`,
        js: `
function looseOrders(n) {
  const loose = new Uint8Array(n + 1).fill(1);   //@ begin
  for (let k = 2; k * k <= n; k++) {
    for (let x = k * k; x <= n; x += k * k) loose[x] = 0;   //@ cross
  }
  let count = 0;
  for (let x = 1; x <= n; x++) count += loose[x];
  return count;                          //@ end
}
`,
        java: `
class Solution {
  static long looseOrders(long n) {
    // One array ends at 2,147,483,647 places, so the list is made of blocks
    boolean[][] crossed = new boolean[(int) (n >> 20) + 1][1 << 20];   //@ begin
    for (long k = 2; k * k <= n; k++) {
      for (long x = k * k; x <= n; x += k * k) {
        crossed[(int) (x >> 20)][(int) (x & 1048575)] = true;   //@ cross
      }
    }
    long count = 0;
    for (long x = 1; x <= n; x++) {
      if (!crossed[(int) (x >> 20)][(int) (x & 1048575)]) count++;
    }
    return count;                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long looseOrders(long long n) {
  vector<char> loose(n + 1, 1);          //@ begin
  for (long long k = 2; k * k <= n; k++) {
    for (long long x = k * k; x <= n; x += k * k) loose[x] = 0;   //@ cross
  }
  long long count = 0;
  for (long long x = 1; x <= n; x++) count += loose[x];
  return count;                          //@ end
}
`,
      },
    },
    {
      id: 'a-sign-for-each-box',
      name: 'Give each box a plus or a minus',
      time: 'O(√n)', space: 'O(√n)',
      cost: 'Only box sizes up to the root of n count. For ten trillion these are 3,162,277 signs out of a small sieve, and one division for each.',
      idea: [
        'You don\'t need the orders themselves, only how many there are. Up to `n` there are `n / (k · k)` multiples of `k · k`, rounded down, and that is one division.',
        'Take away the multiples for the primes 2, 3, 5 and so on. Now 36 is gone twice, because it is a multiple of 4 and of 9. So add the multiples of 36 once again. With three primes, as in 900, it has to be taken away again.',
        'So each `k` gets a sign. **Minus** for an odd number of different primes, **plus** for an even number, and **nothing** if a prime comes twice in `k`: whatever fits into boxes of 4 · 4 has already gone with the boxes of 2 · 2.',
        'The signs come from a sieve up to the root of `n`. Every prime turns the sign of its multiples around, and sets the multiples of its square to nothing.',
      ],
      right: [
        'Look at one order and at the primes whose square divides it. If there are none, it is counted once, for `k = 1`, and never touched again.',
        'If there are `t` of them, it is counted once for each selection of these primes, with plus for an even number of chosen ones and minus for an odd one. There are as many even selections as odd ones: take one fixed prime in or out, and each even selection gets an odd partner. So everything cancels, and the order counts 0.',
      ],
      use: 'The usual way for a question like this, and short to write. It also works when only boxes of certain sizes exist: then the signs come from these sizes.',
      views: { boxes: { type: 'grid', label: 'box size k, its sign, and its multiples' }, wall: { type: 'grid', label: 'how often each order has gone' } },
      *steps({ n }) {
        const r = root(n), times = Array(n + 1).fill(0), sets = Array(r + 1).fill('')
        const boxes = (now, tone = 'now') => ({ rows: [range(1, r + 1).map((k) => ['–', '0', '+'][signOf(k) + 1]), range(1, r + 1).map((k) => sets[k])], top: range(1, r + 1), left: ['sign', 'count'], tone: now ? { [tone]: [[0, now - 1], [1, now - 1]] } : {} })
        let total = 0
        yield { at: 'signs', say: `The root of ${n} is ${r}, rounded down. The primes up to there give each box size its sign.`, vars: { n, total }, boxes: boxes(), wall: wall(n, {}) }
        for (let k = 1; k <= r; k++) {
          const s = signOf(k), c = Math.floor(n / (k * k))
          sets[k] = c
          if (k > 1) for (let x = k * k; x <= n; x += k * k) times[x] -= s
          total += s * c
          const twice = range(1, n + 1).filter((x) => x % (k * k) === 0 && times[x] > 1)
          const said = k === 1 ? `Begin with a plus for all ${n} orders.` : s < 0 ? `${k} has one prime: take away the ${c === 1 ? 'multiple' : `${c} multiples`} of ${k * k}.${twice.length ? ` But now ${listed(twice)} ${twice.length > 1 ? 'have' : 'has'} gone twice.` : ''}` : s > 0 ? `${k} has two primes: the ${c === 1 ? 'multiple' : `${c} multiples`} of ${k * k} had gone twice, so add ${c === 1 ? 'it' : 'them'} once.` : `${k} has the same prime twice. The multiples of ${k * k} have gone before, so nothing changes.`
          yield { at: s > 0 ? 'plus' : s < 0 ? 'minus' : [], say: `${said} The total is ${total}.`, vars: { k, total }, boxes: boxes(k), wall: wall(n, { now: (x) => k > 1 && s && x % (k * k) === 0 && times[x] < 2, bad: (x) => times[x] > 1, gone: (x) => times[x] === 1 && (!s || x % (k * k) !== 0) }) }
        }
        yield { at: 'end', say: `All box sizes up to ${r} have been looked at. ${total} orders cannot be packed.`, vars: { total }, boxes: boxes(), wall: wall(n, { good: (x) => !times[x], gone: (x) => times[x] === 1 }) }
        return total
      },
      code: {
        python: `
from math import isqrt

TURN = bytes.maketrans(b"\\1\\2", b"\\2\\1")   # 1 is plus, 2 is minus, 0 is nothing

def loose_orders(n):
    root = isqrt(n)
    sign, prime = bytearray([1]) * (root + 1), bytearray([1]) * (root + 1)   #@ signs
    for p in range(2, root + 1):
        if prime[p]:
            prime[p::p] = bytes(root // p)
            sign[p::p] = sign[p::p].translate(TURN)   #@ signs
            sign[p * p::p * p] = bytes(root // (p * p))   #@ signs
    total = 0
    for k in range(1, root + 1):
        if sign[k] == 1:
            total += n // (k * k)        #@ plus
        elif sign[k] == 2:
            total -= n // (k * k)        #@ minus
    return total                         #@ end
`,
        js: `
function looseOrders(n) {
  const root = Math.floor(Math.sqrt(n));
  const sign = new Int8Array(root + 1).fill(1);   //@ signs
  const prime = new Uint8Array(root + 1).fill(1);
  for (let p = 2; p <= root; p++) {
    if (!prime[p]) continue;
    for (let m = p; m <= root; m += p) {
      prime[m] = 0;
      sign[m] = -sign[m];                //@ signs
    }
    for (let m = p * p; m <= root; m += p * p) sign[m] = 0;   //@ signs
  }
  let total = 0;
  for (let k = 1; k <= root; k++) {
    if (sign[k] > 0) {
      total += Math.floor(n / (k * k));  //@ plus
    } else if (sign[k] < 0) {
      total -= Math.floor(n / (k * k));  //@ minus
    }
  }
  return total;                          //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long looseOrders(long n) {
    int root = (int) Math.sqrt(n);
    byte[] sign = new byte[root + 1];    //@ signs
    Arrays.fill(sign, (byte) 1);         //@ signs
    boolean[] crossed = new boolean[root + 1];
    for (int p = 2; p <= root; p++) {
      if (crossed[p]) continue;
      for (int m = p; m <= root; m += p) {
        crossed[m] = true;
        sign[m] = (byte) -sign[m];       //@ signs
      }
      long square = (long) p * p;
      for (long m = square; m <= root; m += square) sign[(int) m] = 0;   //@ signs
    }
    long total = 0;
    for (long k = 1; k <= root; k++) {
      if (sign[(int) k] > 0) {
        total += n / (k * k);            //@ plus
      } else if (sign[(int) k] < 0) {
        total -= n / (k * k);            //@ minus
      }
    }
    return total;                        //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

long long looseOrders(long long n) {
  long long root = sqrt((double) n);
  vector<signed char> sign(root + 1, 1); //@ signs
  vector<char> prime(root + 1, 1);
  for (long long p = 2; p <= root; p++) {
    if (!prime[p]) continue;
    for (long long m = p; m <= root; m += p) {
      prime[m] = 0;
      sign[m] = -sign[m];                //@ signs
    }
    for (long long m = p * p; m <= root; m += p * p) sign[m] = 0;   //@ signs
  }
  long long total = 0;
  for (long long k = 1; k <= root; k++) {
    if (sign[k] > 0) {
      total += n / (k * k);              //@ plus
    } else if (sign[k] < 0) {
      total -= n / (k * k);              //@ minus
    }
  }
  return total;                          //@ end
}
`,
      },
    },
    {
      id: 'sort-by-the-largest-box',
      name: 'Sort the orders by their largest box',
      time: 'O(n^(3/7))', space: 'O(n^(3/7))',
      cost: 'For ten trillion a table with about 373,000 places, and some two million steps behind it. With signs there were more than three million, and a sieve of that size.',
      idea: [
        'Give each order its **largest** box. What is left is a number of boxes that is loose itself: 24 is 4 · 6 and 6 is loose, 32 is 16 · 2. So every order is a loose number times a square, and in only one way. The loose orders are those with the square 1.',
        'Put the others into a table, with the squares 4, 9, 16 … as lines and the loose numbers 1, 2, 3, 5 … as columns. All of them have to be taken away from `n`.',
        'How long is the line of a square? It holds as many loose numbers as there are up to `n` divided by the square: **the same question with a smaller number**.',
        'The lines far down are many and short. So from some line on go through the columns: in the column of `v` the squares go up to `n / v`, and a root tells how many.',
        'For small numbers keep the answers in a table. The large ones are all `n / (j · j)`, rounded down. Work them out from the smallest to the largest.',
      ],
      right: [
        'Each order has one largest square that divides it. The rest has no square inside, or the square could be made larger. So the order stands in the table exactly once, and `n` minus all entries leaves the loose ones.',
        'The lines up to `k - 1` and the columns from line `k` on cover the table without a gap and without an overlap. And `n` divided by `j · j` and then by `k · k`, rounded down each time, is the same as `n` divided once by the square of `j · k`. So each smaller question is one that has been answered already.',
      ],
      use: 'For still larger n, where a sieve up to the root no longer fits into the time. It shows a good habit too: if the long lines are few and the columns short, take from both.',
      views: { table: { type: 'grid', label: 'squares as lines, loose numbers as columns' }, known: { type: 'map', label: 'up to here, so many are loose' } },
      *steps({ n }) {
        const size = Math.floor(n ** (3 / 7)), far = root(Math.floor(n / (size + 1))), known = new Map(range(1, size + 1).map((v) => [v, range(1, v + 1).filter(loose).length]))
        const draw = (m, tone = {}) => {
          const q = Math.max(2, root(m)), vs = range(1, Math.max(1, Math.floor(m / 4)) + 1).filter(loose), find = (test) => range(2, q + 1).flatMap((k) => vs.flatMap((v, c) => (v * k * k <= m && test(k, v) ? [[k - 2, c]] : [])))
          return { rows: range(2, q + 1).map((k) => vs.map((v) => (v * k * k <= m ? v * k * k : ''))), top: vs, left: range(2, q + 1).map((k) => k * k), tone: Object.fromEntries(Object.entries(tone).map(([name, test]) => [name, find(test)])) }
        }
        const map = (at, name = 'now') => ({ pairs: new Map(known), tone: at ? { [name]: [at] } : {} })
        yield { at: 'small', say: `Count the loose numbers up to ${size} by crossing out. Larger counts are needed only up to ${n} / (j · j).`, vars: { size }, table: draw(n), known: map() }
        for (let j = far; j > 0; j--) {
          const m = Math.floor(n / (j * j))
          let count = m, k = 2
          yield { at: 'begin', say: `${j > 1 ? `Up to ${n} / ${j * j} = ${m}` : `Now up to ${n}`}: begin with all ${m} orders and take away the table.`, vars: { m, count }, table: draw(m), known: map() }
          while (k * k * k <= m) {
            const v = Math.floor(m / (k * k)), part = known.get(v)
            count -= part
            const line = k
            yield { at: 'row', say: `The line of ${k * k} has as many entries as there are loose numbers up to ${m} / ${k * k} = ${v}. That is ${part}, and ${count} are left.`, vars: { m, k, count }, table: draw(m, { now: (q) => q === line, gone: (q) => q < line }), known: map(v, 'pair') }
            k++
          }
          for (const v of range(1, Math.floor(m / (k * k)) + 1).filter(loose)) {
            const top = root(Math.floor(m / v)), part = top - (k - 1)
            count -= part
            yield { at: 'column', say: `Column ${v} below that: ${part === 1 ? `only the square ${k * k}` : `the squares ${k * k} to ${top * top}`}, because the root of ${m} / ${v} is ${top}. Take away ${part}, and ${count} are left.`, vars: { m, k, v, count }, table: draw(m, { now: (q, c) => q >= k && c === v, gone: (q, c) => q < k || c < v }), known: map() }
          }
          known.set(m, count)
          yield { at: 'note', say: `The table is empty. Up to ${m} there are ${count} loose numbers.`, vars: { m, count }, table: draw(m, { gone: () => true }), known: map(m, j > 1 ? 'now' : 'good') }
        }
        yield { at: 'end', say: `So ${known.get(n)} of the ${n} orders cannot be packed.`, vars: { answer: known.get(n) }, table: draw(n, { gone: () => true }), known: map(n, 'good') }
        return known.get(n)
      },
      code: {
        python: `
from itertools import accumulate, compress
from math import isqrt

def loose_orders(n):
    size = int(n ** (3 / 7))
    free = bytearray([0]) + bytearray([1]) * size
    for k in range(2, isqrt(size) + 1):
        free[k * k::k * k] = bytes(size // (k * k))
    small = list(accumulate(free))       #@ small
    loose = list(compress(range(size + 1), free))
    far = isqrt(n // (size + 1))
    large = [0] * (far + 1)
    for j in range(far, 0, -1):
        m = n // (j * j)
        count, k = m, 2                  #@ begin
        while k * k * k <= m:
            i = j * k
            count -= large[i] if i <= far else small[n // (i * i)]   #@ row
            k += 1
        for v in loose[:small[m // (k * k)]]:
            count -= isqrt(m // v) - (k - 1)   #@ column
        large[j] = count                 #@ note
    return large[1] if far else small[n] #@ end
`,
        js: `
function looseOrders(n) {
  const size = Math.floor(n ** (3 / 7)), small = new Float64Array(size + 1), loose = [];
  const crossed = new Uint8Array(size + 1);
  for (let k = 2; k * k <= size; k++) {
    for (let x = k * k; x <= size; x += k * k) crossed[x] = 1;
  }
  for (let v = 1; v <= size; v++) {
    if (!crossed[v]) loose.push(v);
    small[v] = loose.length;             //@ small
  }
  const far = Math.floor(Math.sqrt(Math.floor(n / (size + 1))));
  const large = new Float64Array(far + 1);
  for (let j = far; j > 0; j--) {
    const m = Math.floor(n / (j * j));
    let count = m, k = 2;                //@ begin
    for (; k * k * k <= m; k++) {
      const i = j * k;
      count -= i <= far ? large[i] : small[Math.floor(n / (i * i))];   //@ row
    }
    const columns = small[Math.floor(m / (k * k))];
    for (let c = 0; c < columns; c++) {
      const top = Math.floor(Math.sqrt(Math.floor(m / loose[c])));
      count -= top - (k - 1);            //@ column
    }
    large[j] = count;                    //@ note
  }
  return far ? large[1] : small[n];      //@ end
}
`,
        java: `
class Solution {
  static long looseOrders(long n) {
    int size = (int) Math.pow(n, 3.0 / 7), found = 0;
    int[] small = new int[size + 1], loose = new int[size + 1];
    boolean[] crossed = new boolean[size + 1];
    for (long k = 2; k * k <= size; k++) {
      for (long x = k * k; x <= size; x += k * k) crossed[(int) x] = true;
    }
    for (int v = 1; v <= size; v++) {
      if (!crossed[v]) loose[found++] = v;
      small[v] = found;                  //@ small
    }
    int far = (int) Math.sqrt(n / (size + 1));
    long[] large = new long[far + 1];
    for (long j = far; j > 0; j--) {
      long m = n / (j * j), count = m, k = 2;   //@ begin
      for (; k * k * k <= m; k++) {
        long i = j * k;
        count -= i <= far ? large[(int) i] : small[(int) (n / (i * i))];   //@ row
      }
      int columns = small[(int) (m / (k * k))];
      for (int c = 0; c < columns; c++) {
        long top = (long) Math.sqrt(m / loose[c]);
        count -= top - (k - 1);          //@ column
      }
      large[(int) j] = count;            //@ note
    }
    return far > 0 ? large[1] : small[(int) n];   //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <vector>
using namespace std;

long long looseOrders(long long n) {
  long long size = pow((double) n, 3.0 / 7);
  vector<char> crossed(size + 1, 0);
  vector<long long> small(size + 1, 0), loose;
  for (long long k = 2; k * k <= size; k++) {
    for (long long x = k * k; x <= size; x += k * k) crossed[x] = 1;
  }
  for (long long v = 1; v <= size; v++) {
    if (!crossed[v]) loose.push_back(v);
    small[v] = loose.size();             //@ small
  }
  long long far = sqrt((double) (n / (size + 1)));
  vector<long long> large(far + 1, 0);
  for (long long j = far; j > 0; j--) {
    long long m = n / (j * j), count = m, k = 2;   //@ begin
    for (; k * k * k <= m; k++) {
      long long i = j * k;
      count -= i <= far ? large[i] : small[n / (i * i)];   //@ row
    }
    long long columns = small[m / (k * k)];
    for (long long c = 0; c < columns; c++) {
      long long top = sqrt((double) (m / loose[c]));
      count -= top - (k - 1);            //@ column
    }
    large[j] = count;                    //@ note
  }
  return far ? large[1] : small[n];      //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes common multiples away twice', js: signs({ sign: 'k === 1 ? 1 : parts.length === 1 ? -1 : 0' }) },
    { name: 'Counts what is no square', js: `
function looseOrders(n) {
  return n - Math.floor(Math.sqrt(n));
}
` },
    { name: 'Counts equal primes too', js: signs({ sign: 'parts.length % 2 ? -1 : 1' }) },
    { name: 'Adds again for three primes', js: signs({ sign: 'k === 1 ? 1 : parts.some((p, i) => p === parts[i - 1]) ? 0 : parts.length > 1 ? 1 : -1' }) },
    { name: 'Stops before the root', js: signs({ go: 'k === 1 || k * k < n' }) },
    { name: 'Squares in 32 bits', js: signs({ square: 'Math.imul(k, k)' }) },
  ],
  mistakes: [
    { title: 'Taking 36 away twice', text: 'It is a multiple of 4 and a multiple of 9. Whoever only takes away loses it two times, and the count gets too small. So the multiples of 36 come back once, like those of 100 and of every square made of two primes.', wrong: 'Takes common multiples away twice', shows: { n: 37 } },
    { title: 'Looking for orders that are squares', text: 'Not only 4, 9 and 16 can be packed, but all their multiples too. 8 and 12 are no squares and still fill their boxes.', wrong: 'Counts what is no square', shows: { n: 12 } },
    { title: 'A sign for 4 · 4', text: 'The 4 is made of two primes, but of the same one twice. Its box holds four small boxes of 2 · 2, so its multiples have gone with those. Adding them again makes the count too large.', wrong: 'Counts equal primes too', shows: { n: 19 } },
    { title: 'Ending one box too early', text: 'If `n` itself is the square of a prime, this last box fits exactly once. The loop has to run while `k * k <= n`.', wrong: 'Stops before the root', shows: { n: 25 } },
    { title: 'The square in an int', text: 'The box size fits into 32 bits, its square does not. In Java and C++ `k` itself has to be a 64-bit number, or the product has overflowed before it is stored.' },
  ],
  questions: [
    { q: 'What share of all numbers is loose?', a: 'About 60.8 percent, exactly 6 / π². Of all numbers 3/4 are no multiple of 4, of those 8/9 are no multiple of 9, and so on over all primes. The endless product of these fractions has this value.' },
    { q: 'Why is the largest box needed in the last way?', a: 'With any box it would not be clear in which line an order stands: 48 is 4 · 12 and 16 · 3. Only 3 is loose, so with the largest box there is exactly one place for it.' },
    { q: 'Can the signs be made without a sieve?', a: 'For a single number yes: split it into primes. For all numbers up to the root a sieve is much faster, since each prime only visits its own multiples.' },
    { q: 'How would I list these numbers for a far away range?', a: 'Cross out in this range only. For each box size begin with the first multiple of its square that is not below the range. Box sizes up to the root of the upper end are enough.' },
  ],
  related: ['numbers-divisible-by-one-of-a-list', 'pairs-without-a-common-factor', 'smallest-prime-factor-of-every-number', 'sum-of-all-primes-up-to-ten-billion', 'how-many-divisors-has-every-number'],
}
