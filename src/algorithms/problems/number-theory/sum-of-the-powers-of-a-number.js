const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const big = (n) => n.toLocaleString('en-US')
const sizes = (n) => `${n} ${n === 1 ? 'size' : 'sizes'}`
// a to the power of n, as a number while it can be said, else in words
const power = (a, n) => (a ** n < 1e6 ? big(a ** n) : `${a} to the power of ${n}`)
// The rest of a to the power of n by m, exact also for a large m
function restOf(a, n, m) { let r = 1n % BigInt(m); for (let i = 0; i < n; i++) r = (r * BigInt(a)) % BigInt(m); return Number(r) }
// What to add to a result that is too large to be a rest
const by = (x, m) => (x < m ? '' : `, and by ${m} that leaves ${x % m}`)

// The whole nest as a tree: `deep` sizes with a boxes in each box. The first `top` sizes in one colour, the others in another.
const drawable = (a, deep) => deep < 5 && a ** (deep - 1) < 10
function nest(a, deep, top, look = ['pair', 'now']) {
  const kids = [], level = []
  const add = (d) => { const i = kids.push([]) - 1; level[i] = d; if (d < deep) for (let k = 0; k < a; k++) kids[i].push(add(d + 1)); return i }
  add(1)
  const of = (f) => kids.map((_, i) => i).filter((i) => f(level[i]))
  return { cells: kids.map(() => ''), kids, tone: { [look[0]]: of((d) => d <= top), [look[1]]: of((d) => d > top) } }
}
// One circle on top and `count` equal ones below it. Many of them are shortened.
function star(head, each, count, tone) {
  const below = count < 10 ? Array(count).fill(each) : [each, each, each, '…', each]
  return { cells: [head, ...below], kids: [range(1, below.length + 1), ...below.map(() => [])], tone: tone ? { [tone]: range(0, below.length + 1) } : { pair: [0], now: range(1, below.length + 1) } }
}

export default {
  rank: 757,
  title: 'Sum of the powers of a number',
  known: ['geometric series', 'geometric sum'],
  also: ['geometric series modulo m', 'sum of a geometric progression mod m', 'repunit modulo m', '1 + a + a^2 + ... + a^n'],
  level: 'medium',
  tags: ['divide and conquer', 'remainders', 'recursion', 'maths'],
  topics: ['divide-conquer'],
  about: 'Add up 1 + a + a² and so on, n numbers in all, as a remainder by any m, prime or not.',

  task: [
    'For a joke somebody wraps a present in a nest of boxes. There are `n` sizes. The largest box holds `a` boxes of the second size, each of these holds `a` boxes of the third size, and so on, down to the smallest ones. So there is 1 box of the first size, there are `a` of the second and `a · a` of the third.',
    'Every box gets a bow. The bows come in packs of `m`, and a new pack is opened only when the one before is empty. In the end one pack may be used in part. How many bows were taken out of it? Return 0 if there is no such pack. In numbers: add 1 + a + a² and so on, `n` numbers in all, and return the rest that is left when the sum is divided by `m`.',
  ],
  call: {
    name: 'bowsFromLastPack',
    takes: {
      a: { type: 'int', label: 'Boxes in a box, a', min: 1, max: 1000000000, most: 9 },
      n: { type: 'long', label: 'Sizes, n', min: 1, max: 1000000000000000, most: 60 },
      m: { type: 'int', label: 'Bows in a pack, m', min: 1, max: 90000000, most: 999 },
    },
    gives: 'int',
  },
  examples: [
    { in: { a: 3, n: 5, m: 16 }, out: 9, why: '1 + 3 + 9 + 27 + 81 is 121. Seven packs of 16 are 112 bows, and 9 come out of the eighth.' },
    { in: { a: 2, n: 3, m: 10 }, out: 7, why: '1 + 2 + 4 = 7. The first pack is enough.' },
    { in: { a: 4, n: 4, m: 5 }, out: 0, why: '1 + 4 + 16 + 64 is 85, exactly 17 packs of 5. Nothing is left in an open pack.' },
    { in: { a: 1, n: 8, m: 5 }, out: 3, why: 'In each box lies only one other. That makes 8 boxes, one pack and 3 bows more.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'Going through the sizes one by one would take weeks. Halved again and again, n is down to 1 after 49 times.' },
    { is: 'a from 1 to 1,000,000,000', so: 'With a = 1 the formula from school divides by 0. For a large a take its rest by m first.' },
    { is: 'm from 1 to 90,000,000', so: 'It need not be prime, so a multiplication cannot always replace the division. Two rests multiply to 8.1 quadrillion at most, still exact in JavaScript.' },
  ],
  hints: [
    'With `a` = 3 the sums are 1, 4, 13, 40 and 121. How do you get from each of them to the next without knowing what it is made of?',
    'Take a nest with 4 sizes and open one of the boxes of the third size. What do you see in it, and where have you seen the same thing before?',
    'Say you know how many boxes a nest with 8 sizes has, and how many boxes a ninth size would have. How many boxes do 16 sizes have?',
  ],
  asks: {
    views: { nest: { type: 'tree', label: 'the first sizes of the nest' }, count: { type: 'grid', label: 'boxes of each size' } },
    *steps({ a, n, m }) {
      const top = ['1st', '2nd', '3rd', '4th', '5th'], row = (k, tone) => ({ rows: [range(0, n).map((i) => (i < k ? a ** i : ''))], top, tone })
      yield { say: 'The largest box holds 3 boxes of the second size.', vars: { a, m }, nest: nest(a, 2, 1), count: row(2, { now: [[0, 1]] }) }
      yield { say: 'Each of them holds 3 smaller ones again, so there are 9 of the third size.', vars: { a, m }, nest: nest(a, 3, 2), count: row(3, { now: [[0, 2]] }) }
      yield { say: 'It goes on like that for 5 sizes, always three times as many. All together that makes 1 + 3 + 9 + 27 + 81 = 121 boxes and as many bows.', vars: { a, m, bows: 121 }, count: row(5, { now: range(0, 5).map((i) => [0, i]) }) }
      yield { say: 'A pack holds 16 bows. Seven packs get empty, that is 112 bows. Neither the 121 nor the 7 is asked for.', vars: { a, m, bows: 121, packs: 7 }, count: row(5, {}) }
      yield { say: 'The last 9 bows come out of the eighth pack. This is what the function returns: 121 divided by 16 leaves 9.', vars: { a, m, bows: 121, packs: 7, left: 9 } }
    },
  },
  cases: [
    { name: 'A single box', in: { a: 7, n: 1, m: 5 } },
    { name: 'One box, and packs with one bow', in: { a: 5, n: 1, m: 1 } },
    { name: 'One box in each, very deep', in: { a: 1, n: 1000, m: 7 } },
    { name: 'a - 1 and m share a factor', in: { a: 7, n: 6, m: 9 } },
    { name: 'The next size would fill all packs', in: { a: 2, n: 8, m: 16 } },
    { name: 'a is a multiple of m', in: { a: 12, n: 5, m: 4 } },
    { name: 'A number made of nineteen ones', in: { a: 10, n: 19, m: 1000003 } },
    { name: 'Odd at each halving', in: { a: 987654321, n: 63, m: 89999999 } },
    { name: 'The largest a', in: { a: 1000000000, n: 2, m: 90000000 } },
    { name: 'The largest product of two rests', in: { a: 89999999, n: 7, m: 90000000 } },
  ],
  large: [1000, 1000000, 1000000000000000],
  random: (r, n) => (n ? { a: r.int(2, 1000000000), n: r.int(Math.floor(n / 2), n), m: r.int(80000000, 90000000) } : { a: r.int(1, 9), n: r.int(1, 12), m: r.int(1, 60) }),
  worst: (n) => ({ a: 987654321, n, m: 89999999 }),

  approaches: [
    {
      id: 'size-after-size',
      name: 'Count one size after the other',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition and one multiplication for each size. For a quadrillion sizes that takes weeks, even at a few billionths of a second each.',
      idea: [
        'Go from size to size and keep two numbers: how many boxes this size has, and how many there are in all so far. Add the first to the second, then multiply the first by `a`.',
        'Both numbers would soon have millions of digits. But full packs do not matter, so after each step keep only the rest by `m`.',
      ],
      right: 'Bows from full packs never have a say in what is left at the end. If you leave them out before you add or multiply, the result changes by full packs only. So the rests lead to the same answer as the true numbers.',
      use: 'For up to some hundred million sizes, or when the sum is wanted after every size.',
      views: { table: { type: 'grid', label: 'size by size, both numbers as rests' } },
      *steps({ a, n, m }) {
        const rows = [], draw = (look) => { const last = rows.slice(-6); return { rows: last, top: ['size', 'boxes', 'sum'], tone: { [look]: [[last.length - 1, look === 'good' ? 2 : 1]], ...(look === 'now' && { pair: [[last.length - 1, 2]] }) } } }
        let some = 1 % m, sum = 0
        for (let i = 1; i <= n; i++) {
          const before = some
          if (i > 1) some = (some * a) % m
          const total = sum + some, old = sum
          sum = total % m
          rows.push([i, some, sum])
          yield { at: i > 1 ? ['times', 'add'] : ['start', 'add'], say: i === 1 ? (m === 1 ? 'With packs of a single bow every pack gets empty, so all rests are 0.' : 'There is one box of the first size.') : `Size ${i}: ${before} · ${a} = ${big(before * a)}${by(before * a, m)}. With the ${old} from before it is ${total}${by(total, m)}.`, vars: { boxes: some, sum }, table: draw('now') }
        }
        yield { at: 'end', say: `All ${sizes(n)} are counted, and the rest of the sum is ${sum}.`.replace('All 1 size are', 'The one size is'), vars: { boxes: some, sum }, table: draw('good') }
        return sum
      },
      code: {
        python: `
def bows_from_last_pack(a, n, m):
    boxes, total = 1 % m, 1 % m        #@ start add
    for _ in range(n - 1):
        boxes = boxes * a % m          #@ times
        total = (total + boxes) % m    #@ add
    return total                       #@ end
`,
        js: `
function bowsFromLastPack(a, n, m) {
  const inEach = a % m;
  let boxes = 1 % m, sum = 1 % m;      //@ start add
  for (let i = 1; i < n; i++) {
    boxes = boxes * inEach % m;        //@ times
    sum = (sum + boxes) % m;           //@ add
  }
  return sum;                          //@ end
}
`,
        java: `
class Solution {
  static int bowsFromLastPack(int a, long n, int m) {
    long boxes = 1 % m, sum = 1 % m;   //@ start add
    for (long i = 1; i < n; i++) {
      boxes = boxes * a % m;           //@ times
      sum = (sum + boxes) % m;         //@ add
    }
    return (int) sum;                  //@ end
  }
}
`,
        cpp: `
int bowsFromLastPack(int a, long long n, int m) {
  long long boxes = 1 % m, sum = 1 % m;   //@ start add
  for (long long i = 1; i < n; i++) {
    boxes = boxes * a % m;             //@ times
    sum = (sum + boxes) % m;           //@ add
  }
  return (int) sum;                    //@ end
}
`,
      },
    },
    {
      id: 'school-formula-with-larger-packs',
      name: 'Save the school formula with larger packs',
      time: 'O(log n)', space: 'O(1)',
      cost: 'The power takes about 50 rounds of squaring. But it is a rest by m · (a - 1), so two of them multiply to a number of up to 34 digits.',
      idea: [
        'Write the row down, and below it the same row times `a`. Each number moves one place on, so nearly everything stands in both rows. The lower row is `a` times the sum. Take the sum away once, and `a - 1` times the sum is left. In numbers it is `a` to the power of `n`, minus 1, for all others fall out. So divide that by `a - 1`, and you have the formula from school.',
        'The true power is far too long, only its rest can be had. And rests cannot be divided: 3 and 19 leave the same rest by 16. Take 1 away and halve them, and you get 1 and 9.',
        'There is a way out. Before you divide by `a - 1`, use packs that are `a - 1` times as large. The division then makes ordinary packs of them, and full packs stay full packs. If the power leaves 0, as 8 does by 4, one less is 3 and not -1. The last line of the code takes care of that.',
      ],
      right: 'Write the power minus 1 as `q` large packs and a rest `r`, so as `q · m · (a - 1) + r`. The number itself can be divided by `a - 1`, and so can the large packs, so `r` can too. After dividing it is `q · m + r / (a - 1)`. The first part are full packs, and the second is below `m`, because `r` was below `m · (a - 1)`. So it is the rest.',
      use: 'In Python, where whole numbers may be as long as they like. There it is five short lines. It needs a case of its own for a = 1.',
      views: { rows: { type: 'grid', label: 'the row, and below it the row times a' }, rests: { type: 'grid', label: 'dividing, with small and with large packs' } },
      *steps({ a, n, m }) {
        if (a === 1) {
          yield { at: 'one', say: `With one box in each there is one box of every size, so ${n} in all. That leaves ${n % m} by ${m}.`, vars: { a, n, m }, rows: { rows: [[1, 1, n > 2 ? '…' : '', n % m]].map((r) => r.slice(0, 3)), tone: { now: [[0, 0]] } } }
          return n % m
        }
        const all = n < 7 && a ** n < 10000, part = a - 1, large = m * part, end = power(a, n)
        const upper = all ? range(0, n).map((i) => a ** i) : ['1', 'a', 'a²', '…', 'aⁿ⁻¹'], lower = all ? range(1, n + 1).map((i) => a ** i) : ['a', 'a²', '…', 'aⁿ⁻¹', 'aⁿ']
        const wide = upper.length
        const both = (tone) => ({ rows: [[...upper, ''], ['', ...lower]], left: ['once', `${a} times`], tone })
        const small = restOf(a, n, m), rest = restOf(a, n, large), less = (rest + large - 1) % large, sum = less / part
        const wrong = (small + m - 1) % m, half = wrong / part, exact = Number.isInteger(half)
        const cut = (k, tone) => ({ rows: [k ? [small, wrong, exact ? half : 'no'] : ['', '', ''], k > 1 ? [rest, k > 2 ? less : '', k > 2 ? sum : ''] : ['', '', '']], left: [`by ${m}`, `by ${large}`], top: ['power', '- 1', `/ ${part}`], tone })
        const vars = { a, n, m }
        yield { at: [], say: `The upper row is the one to be added up. The lower one is the same row times ${a}, so each number stands one place further on.`, vars, rows: both({ pair: range(0, wide).map((c) => [0, c]), now: range(1, wide + 1).map((c) => [1, c]) }), ...(part > 1 && { rests: cut(0) }) }
        yield { at: [], say: `Take the upper row away from the lower one. All equal numbers fall out, and ${a ** n < 1e6 ? `${end} - 1` : `${end}, less 1,`} is left. ${a} times the sum less the sum itself is ${part === 1 ? 'the sum once' : `${part} times the sum`}.`, vars, rows: both({ gone: [...range(1, wide).map((c) => [0, c]), ...range(1, wide).map((c) => [1, c])], good: [[1, wide]], bad: [[0, 0]] }) }
        if (part > 1) {
          const start = `Now with rests by ${m}: the power leaves ${small}, ${small ? 'less 1 is' : 'and one less, the last of the pack before, is'} ${wrong}`
          const full = Math.floor((a ** n - 1) / m), lost = a ** n < 1e6 && full % part > 0
          yield { at: [], say: m === 1 ? 'With packs of 1 every rest is 0, so here dividing can do no harm. With larger packs it can.' : exact ? `${start}, divided by ${part} is ${half}.${half === sum ? ' That happens to be right here.' : ` But the right answer is ${sum}.`}` : `${start}. That cannot even be divided by ${part}.`, vars, rests: cut(1, { bad: [[0, 2]], now: [[0, 0], [0, 1]] }) }
          const packs = Math.floor(full / part), over = full % part, bows = (over * m) / part
          const bit = part === 2 ? (packs ? 'a half one' : 'half a pack') : `${over}/${part} of ${packs ? 'one' : 'a pack'}`
          yield { at: 'large', say: `${lost && exact ? `${big(a ** n - 1)} has ${big(full)} full ${full === 1 ? 'pack' : 'packs'} of ${m}. ${big(full)} / ${part} is ${packs ? `${big(packs)} ${packs === 1 ? 'pack' : 'packs'} and ` : ''}${bit}. That bit is ${bows} ${bows === 1 ? 'bow' : 'bows'}, just what is missing from ${half} to ${sum}.` : lost ? `${big(a ** n - 1)} has ${big(full)} full ${full === 1 ? 'pack' : 'packs'} of ${m}, and dividing ${big(full)} by ${part} does not come out even. Throwing ${full === 1 ? 'it' : 'them'} away lost a part of a pack.` : `Full packs of ${m} were thrown away before dividing. That is right only if their number can be divided by ${part}.`} So take packs of ${part} · ${m} = ${large}.`, vars: { ...vars, large }, rests: cut(1, { bad: [[0, 2]] }) }
          yield { at: 'power', say: `By ${large} the power leaves ${rest}. When full packs of ${large} are divided by ${part}, they are full packs of ${m} and nothing is lost.`, vars: { ...vars, large, power: rest }, rests: cut(2, { gone: range(0, 3).map((c) => [0, c]), now: [[1, 0]] }) }
          yield { at: 'end', say: `${rest || large} - 1 = ${less}, and ${less} divided by ${part} is ${sum}. This is the rest of the sum by ${m}.`, vars: { ...vars, large, power: rest }, rests: cut(3, { gone: range(0, 3).map((c) => [0, c]), good: [[1, 2]] }) }
        } else yield { at: ['large', 'power', 'end'], say: `Dividing by 1 changes nothing, so here the rest by ${m} will do. The power leaves ${small}, and one less${small || m === 1 ? '' : ', the last of the pack before,'} is ${sum}.`, vars: { ...vars, large, power: rest }, rows: both({ good: [[1, wide]] }) }
        return sum
      },
      code: {
        python: `
def bows_from_last_pack(a, n, m):
    if a == 1:
        return n % m                   #@ one
    large = m * (a - 1)                #@ large
    power = pow(a, n, large)           #@ power
    return (power - 1) % large // (a - 1)   #@ end
`,
        js: `
function bowsFromLastPack(a, n, m) {
  if (a === 1) return n % m;           //@ one
  const large = BigInt(m) * BigInt(a - 1);   //@ large
  let power = 1n % large, square = BigInt(a) % large;
  for (let e = n; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) power = power * square % large;   //@ power
    square = square * square % large;                  //@ power
  }
  return Number((power + large - 1n) % large / BigInt(a - 1));   //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static int bowsFromLastPack(int a, long n, int m) {
    if (a == 1) return (int) (n % m);  //@ one
    BigInteger part = BigInteger.valueOf(a - 1);
    BigInteger large = part.multiply(BigInteger.valueOf(m));   //@ large
    BigInteger power = BigInteger.valueOf(a).modPow(BigInteger.valueOf(n), large);   //@ power
    return power.subtract(BigInteger.ONE).mod(large).divide(part).intValue();        //@ end
  }
}
`,
        cpp: `
int bowsFromLastPack(int a, long long n, int m) {
  if (a == 1) return (int) (n % m);    //@ one
  __int128 large = (__int128) m * (a - 1);   //@ large
  __int128 power = 1 % large, square = a % large;
  for (long long e = n; e > 0; e /= 2) {
    if (e % 2 == 1) power = power * square % large;    //@ power
    square = square * square % large;                  //@ power
  }
  return (int) ((power + large - 1) % large / (a - 1));   //@ end
}
`,
      },
    },
    {
      id: 'cut-the-nest-in-half',
      name: 'Cut the nest at half its depth',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'n is halved in each call. A quadrillion sizes make 50 calls with at most four multiplications each, and all of them fit into 64 bits.',
      idea: [
        'Take a nest with 4 sizes and 3 boxes in each. The upper half is 1 box with 3 in it. Now open one of the 9 boxes of the third size: again 1 box with 3 in it. So the lower half is nothing new, it is the upper half 9 more times.',
        'So count only the upper half. If it has `half` boxes, and the size after it would have `step` boxes, then twice the depth has `half + step · half` boxes. That is `half · (1 + step)`. And the size after that would have `step · step`.',
        'The upper half is counted in the same way, by its own upper half, down to a single box. If the depth is odd, one size is still missing after the doubling. Then put `a` such nests into one new large box. That makes `a` times as many boxes and 1 more. The size after it then has `a` times as many, too.',
        'All of this is adding and multiplying. No division is needed, so `m` may be any number.',
      ],
      right: 'What is in a box depends only on how many sizes are still below it. So each box of the size after the upper half is the top of the same nest as the upper half itself, and there are `step` of them. Together with the upper half that is every box exactly once. With an odd depth the new box is the only one that was missing. Leaving out full packs after each step does no harm, as before.',
      use: 'The usual way, in every language. It has no special cases and needs no long numbers.',
      views: { nest: { type: 'tree', label: 'the nest, equal parts drawn as one circle' } },
      *steps({ a, n, m }) {
        const depths = []
        for (let x = n; x >= 1; x = Math.floor(x / 2)) depths.unshift(x)
        let deep = 1, sum = 1 % m, next = a % m
        yield { at: ['half', 'one'], say: n > 1 ? `${n} sizes are made from half as many, rounded down${depths.length > 2 ? ', and so on' : ''}: ${depths.slice().reverse().join(', ')}. So begin with 1 size, a single box.` : 'With one size there is a single box, and nothing to halve.', vars: { 'sizes so far': 1, sum, power: next }, nest: { cells: [n > 1 ? '' : sum], kids: [[]], tone: { now: [0] } } }
        for (const goal of depths.slice(1)) {
          const count = power(a, deep), many = a ** deep, before = a ** Math.floor(deep / 2), half = sum, step = next, product = half * (1 + step)
          if (deep > 1) yield { at: 'half', say: `The nest with ${sizes(deep)} is known. Its number of boxes ${half === range(0, deep).reduce((s, i) => s + a ** i, 0) ? 'is' : 'leaves'} ${half}. One size more would add ${many === 1 ? 'one box' : `${many < 1e6 ? `${big(before)} · ${big(before)}${deep % 2 ? ` · ${a}` : ''} = ` : ''}${count} boxes`} at the bottom${many === step ? '' : `, and that leaves ${step}`}.`, vars: { 'sizes so far': deep, sum, power: next }, nest: drawable(a, deep + 1) ? nest(a, deep + 1, deep) : star(half, 1, many) }
          deep *= 2
          sum = product % m
          next = (step * step) % m
          const each = many === 1 ? 'This box is' : many < 1e6 ? `Each of these ${count} boxes is` : 'Each box at the bottom is'
          yield { at: 'double', say: `${deep > 2 ? `With ${deep} sizes ${each.toLowerCase()} the top of the same nest once more` : `The upper half is 1 box, and ${a === 1 ? 'the same comes once more' : `${a} times the same comes`} below`}: ${half} + ${step} · ${half} = ${big(product)}${by(product, m)}.`, vars: { 'sizes so far': deep, sum, power: next }, nest: deep === 2 ? nest(a, 2, 1) : star(half, half, many) }
          if (goal > deep) {
            const old = sum, total = 1 + a * old
            deep++
            sum = total % m
            next = (next * (a % m)) % m
            yield { at: 'more', say: `${goal} is odd, so one size is missing. Put ${a === 1 ? 'the nest' : `${a} of these nests`} into one new box: 1 + ${a} · ${old} = ${big(total)}${by(total, m)}.`, vars: { 'sizes so far': deep, sum, power: next }, nest: star(1, old, a) }
          }
        }
        if (n > 1) yield { at: 'end', say: `All ${n} sizes are counted. ${sum ? `The number of bows leaves ${sum}, and so many come out of the last pack.` : 'The number of bows leaves 0, so no pack is left open.'}`, vars: { 'sizes so far': deep, sum, power: next }, nest: { cells: [sum], kids: [[]], tone: { good: [0] } } }
        return sum
      },
      code: {
        python: `
def bows_from_last_pack(a, n, m):
    def count(sizes):
        if sizes == 1:
            return 1 % m, a % m        #@ one
        half, step = count(sizes // 2)     #@ half
        total = half * (1 + step) % m      #@ double
        power = step * step % m            #@ double
        if sizes % 2 == 1:
            total = (1 + a * total) % m    #@ more
            power = power * a % m          #@ more
        return total, power
    return count(n)[0]                 #@ end
`,
        js: `
function bowsFromLastPack(a, n, m) {
  const inEach = a % m;
  function count(sizes) {
    if (sizes === 1) return [1 % m, inEach];             //@ one
    const [half, step] = count(Math.floor(sizes / 2));   //@ half
    let sum = half * (1 + step) % m;   //@ double
    let power = step * step % m;       //@ double
    if (sizes % 2 === 1) {
      sum = (1 + inEach * sum) % m;    //@ more
      power = power * inEach % m;      //@ more
    }
    return [sum, power];
  }
  return count(n)[0];                  //@ end
}
`,
        java: `
class Solution {
  static long[] count(long a, long sizes, long m) {
    if (sizes == 1) return new long[] {1 % m, a % m};   //@ one
    long[] half = count(a, sizes / 2, m);               //@ half
    long sum = half[0] * (1 + half[1]) % m;             //@ double
    long power = half[1] * half[1] % m;                 //@ double
    if (sizes % 2 == 1) {
      sum = (1 + a * sum) % m;         //@ more
      power = power * a % m;           //@ more
    }
    return new long[] {sum, power};
  }

  static int bowsFromLastPack(int a, long n, int m) {
    return (int) count(a, n, m)[0];    //@ end
  }
}
`,
        cpp: `
#include <utility>
using namespace std;

pair<long long, long long> nestOf(long long a, long long sizes, long long m) {
  if (sizes == 1) return {1 % m, a % m};       //@ one
  auto [half, step] = nestOf(a, sizes / 2, m); //@ half
  long long sum = half * (1 + step) % m;       //@ double
  long long power = step * step % m;           //@ double
  if (sizes % 2 == 1) {
    sum = (1 + a * sum) % m;           //@ more
    power = power * a % m;             //@ more
  }
  return {sum, power};
}

int bowsFromLastPack(int a, long long n, int m) {
  return (int) nestOf(a, n, m).first;  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides the rest of the power by a - 1',
      js: `
function bowsFromLastPack(a, n, m) {
  if (a === 1) return n % m;
  let power = 1n, square = BigInt(a), big = BigInt(m);
  for (let e = n; e > 0; e = Math.floor(e / 2)) {
    if (e % 2 === 1) power = power * square % big;
    square = square * square % big;
  }
  return Math.floor((Number(power) - 1) / (a - 1));
}
`,
    },
    {
      name: 'Counts one size too many',
      js: `
function bowsFromLastPack(a, n, m) {
  const inEach = a % m;
  let boxes = 1 % m, sum = 0;
  for (let i = 0; i <= Math.min(n, 1e6); i++) {
    sum = (sum + boxes) % m;
    boxes = boxes * inEach % m;
  }
  return sum;
}
`,
    },
    {
      name: 'Forgets the missing size when the depth is odd',
      js: `
function bowsFromLastPack(a, n, m) {
  function count(sizes) {
    if (sizes === 1) return [1 % m, a % m];
    const [half, step] = count(Math.floor(sizes / 2));
    return [half * (1 + step) % m, step * step % m];
  }
  return count(n)[0];
}
`,
    },
    {
      name: 'Divides with an inverse as if m were prime',
      js: `
function bowsFromLastPack(a, n, m) {
  if (a === 1) return n % m;
  const big = BigInt(m);
  const power = (x, e) => {
    let result = 1n % big, square = BigInt(x) % big;
    for (let k = e; k > 0; k = Math.floor(k / 2)) {
      if (k % 2 === 1) result = result * square % big;
      square = square * square % big;
    }
    return result;
  };
  return Number((power(a, n) + big - 1n) * power(a - 1, Math.max(0, m - 2)) % big);
}
`,
    },
  ],
  mistakes: [
    { title: 'Dividing a rest', text: '3 to the power of 5 is 243 and leaves 3 by 16. Less 1 and halved, that is 1, but the right answer is 9. The 15 full packs that were left out cannot be halved into full packs. Either use larger packs before dividing, or do not divide at all.', wrong: 'Divides the rest of the power by a - 1', shows: { a: 3, n: 5, m: 16 } },
    { title: 'Trusting an inverse for every m', text: 'By a prime `m` you can multiply by an inverse instead of dividing. With `a` = 7 you divide by 6, so the inverse is a number that leaves 1 by `m` when you take it 6 times. By 9 there is none: 6 and 9 can both be divided by 3, so 6 times a number leaves 0, 3 or 6. Even with a prime it fails when `a - 1` is a multiple of `m`.', wrong: 'Divides with an inverse as if m were prime', shows: { a: 7, n: 6, m: 9 } },
    { title: 'Losing a size on the way', text: 'Half of 5 is 2, and twice 2 is only 4. Without the step for odd depths the fifth size is never counted. Depths such as 4 or 8 come out right all the same, so test an odd one.', wrong: 'Forgets the missing size when the depth is odd', shows: { a: 3, n: 5, m: 16 } },
    { title: 'Going up to the power of n', text: 'There are `n` numbers, and the first one is 1. So the last one is `a` to the power of `n - 1`. In many books the sum goes up to the power of `n`, and that is one number more.', wrong: 'Counts one size too many', shows: { a: 2, n: 3, m: 10 } },
    { title: 'Forgetting a = 1', text: 'The formula from school then divides 0 by 0. All numbers in the row are 1, so the sum is `n`. The way with the halved nest does this by itself.' },
    { title: 'Multiplying in 32 bits', text: 'Two rests below 90,000,000 multiply to a number of up to 16 digits. In Java and C++ both have to be 64-bit numbers before they are multiplied, not only the result.' },
  ],
  questions: [
    { q: 'What is such a sum called?', a: 'A geometric series. Each number is the one before it times the same factor. Without rests the formula from school is enough: `a` to the power of `n`, minus 1, divided by `a - 1`.' },
    { q: 'Why can rests be multiplied but not divided?', a: 'A rest does not say how many full packs there were. When you multiply, full packs stay full packs. When you divide, half a pack can come out, and it belongs to the rest. So the rest alone does not know the answer.' },
    { q: 'What does it have to do with numbers like 11111?', a: 'With `a` = 10 the sum is 1 + 10 + 100 and so on, a number that is written with `n` ones. So this also tells you what a number of a quadrillion ones leaves when it is divided by 7.' },
    { q: 'Can it be done without calls that call themselves?', a: 'Yes. Write `n` in base two and read it from the left. Begin with one box. For each further digit double the depth, and if the digit is 1, put a new box around it. The steps are the same.' },
    { q: 'Where does this come up in programs?', a: 'When many equal steps are done at once: a savings plan with interest, a random generator that jumps far ahead, or the hash of a text that is one letter repeated. Each step there is times `a` and plus a fixed number.' },
  ],
  related: ['power-by-halving', 'inverse-for-dividing-with-remainders'],
}
