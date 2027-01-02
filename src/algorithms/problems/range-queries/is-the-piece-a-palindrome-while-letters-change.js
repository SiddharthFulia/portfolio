const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const planksIn = (a, b) => (a === b ? `plank ${a}` : `planks ${a} to ${b}`)
const code = (letter) => String(letter.charCodeAt(0) - 96).padStart(2, '0')
const turned = (text) => [...text].reverse().join('')
const PLANKS = { type: 'row', label: 'planks, seen from the first garden' }

// Cells 1 to n of a Fenwick tree. Cell i covers as many planks as its lowest 1, and plank k is the one at place k + 1.
const low = (i) => i & -i
const cellsFor = (count) => { const out = []; for (let i = count; i > 0; i -= low(i)) out.push(i); return out }
const cellsOver = (plank, n) => { const out = []; for (let i = plank + 1; i <= n; i += low(i)) out.push(i); return out }

export default {
  rank: 28016,
  title: 'Is the piece a palindrome while letters change',
  known: ['rolling hash in a Fenwick tree'],
  also: ['palindrome queries with updates', 'dynamic palindrome substring check', 'hashing with point updates'],
  level: 'hard',
  sections: ['advanced-strings', 'strings'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['fenwick tree', 'rolling hash', 'remainders', 'design'],
  topics: ['fenwick-trees', 'hash-tables'],
  about: 'Say whether a piece of a fence looks the same from both sides, while single planks get a new colour.',

  task: [
    'A fence stands between two gardens. From the first garden its planks have the colours `planks`, one small letter for each plank, and they count from 0. A plank has the same colour on its back. So from the second garden the same colours appear, but in the opposite order.',
    'Write a class `Fence` that starts with the text `planks`. `paint(i, colour)` gives plank `i` a new colour. `alike(first, last)` looks at the piece from plank `first` to plank `last`, both included, and says whether it looks the same from both gardens.',
  ],
  call: {
    kind: 'class',
    name: 'Fence',
    takes: {
      planks: { type: 'string', label: 'Colours of the planks', least: 1, upTo: 200000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 199999, least: 1, upTo: 100000, most: 7 },
    },
    does: { paint: { takes: { i: 'int', colour: 'char' } }, alike: { takes: { first: 'int', last: 'int' }, gives: 'bool' } },
    valid({ planks, calls }) {
      for (const [verb, a, b] of calls) {
        if (a < 0 || a >= planks.length || (verb === 'alike' && b >= planks.length)) return `Calls: the planks go from 0 to ${planks.length - 1}.`
        if (verb === 'alike' && a > b) return `Calls: alike ${a} ${b} ends before it begins.`
        if (verb === 'paint' && !/^[a-z]$/.test(b)) return 'Calls: a colour is one small letter.'
      }
      return undefined
    },
  },
  examples: [
    { in: { planks: 'rgbbgr', calls: [['alike', 0, 5], ['paint', 1, 'b'], ['alike', 0, 5], ['alike', 1, 3], ['paint', 4, 'b'], ['alike', 0, 5]] }, out: [true, null, false, true, null, true], why: 'After the first brush the fence is rbbbgr, and from the other side rgbbbr. The piece of planks 1 to 3 is bbb. When plank 4 is blue as well, the whole fence is alike again.' },
    { in: { planks: 'abab', calls: [['alike', 0, 3], ['alike', 0, 2], ['alike', 2, 3], ['alike', 2, 2]] }, out: [false, true, false, true], why: 'aba is the same from both sides, ab is not. A single plank always is.' },
  ],
  limits: [
    { is: '1 to 200,000 planks and 1 to 100,000 calls', so: 'Comparing plank by plank takes up to 100,000 pairs for one question, and 10 billion for all.' },
    { is: 'Colours from a to z', so: 'As numbers they are 1 to 26. None of them may become 0, or planks would vanish in a sum.' },
  ],
  hints: [
    'Without painting, you could turn each beginning of the text into one number, a fingerprint. What has to be stored so that a piece can also be compared with its own mirror image?',
    'Give each plank a weight that grows from left to right, and a second one that grows from right to left. A piece is alike from both sides if both weighted sums agree, once they start at the same weight.',
    'A new colour changes one summand in each of the two sums. Sums over ranges, with single values that change: which tree does that in a few steps?',
  ],
  asks: {
    views: { planks: PLANKS, other: { type: 'row', label: 'the same piece, seen from the second garden' } },
    *steps({ planks }) {
      const painted = `${planks[0]}b${planks.slice(2)}`, draw = (say, text, a, b, tone = {}, mirror = {}) => ({ say, planks: { cells: [...text], tone, span: a === undefined ? {} : { piece: [a, b] } }, other: { cells: a === undefined ? [] : [...turned(text.slice(a, b + 1))], tone: mirror } })
      yield draw('Six planks: red, green, blue, blue, green, red. Each has one letter.', planks)
      yield draw('Somebody in the second garden sees them in the opposite order. Here that makes no difference, so the answer is true.', planks, 0, 5, { good: range(0, 6) }, { good: range(0, 6) })
      yield draw('paint 1 b: plank 1 becomes blue. This call gives nothing back.', painted, undefined, undefined, { now: [1] })
      yield draw('Now the two views differ at two planks. alike 0 5 gives false.', painted, 0, 5, { bad: [1, 4] }, { bad: [1, 4] })
      yield draw('But planks 1 to 3 are all blue. alike 1 3 gives true.', painted, 1, 3, { good: [1, 2, 3] }, { good: [0, 1, 2] })
    },
  },
  hidden: [
    { name: 'A single plank', in: { planks: 'q', calls: [['alike', 0, 0]] }, breaks: 'Code that needs a pair to compare. One plank is the same from both sides, whatever its colour is.' },
    { name: 'Two planks', in: { planks: 'ab', calls: [['alike', 0, 1], ['paint', 1, 'a'], ['alike', 0, 1]] }, breaks: 'A loop that ends when the two ends are neighbours. They still have to be compared.', catches: ['Leaves out the two planks in the middle', 'Forgets the new colours'] },
    { name: 'Equal ends, different inside', in: { planks: 'abca', calls: [['alike', 0, 3], ['alike', 1, 2]] }, breaks: 'Being content when the first and the last plank agree.', catches: ['Looks only at the two ends'] },
    { name: 'An even number of each colour', in: { planks: 'abcabc', calls: [['alike', 0, 5], ['alike', 0, 4], ['alike', 1, 4]] }, breaks: 'Counting colours. Each of them could be arranged in pairs here, but the planks stand where they stand.', catches: ['Only counts the colours'] },
    { name: 'A piece at the edge of the fence', in: { planks: 'deedxyz', calls: [['alike', 0, 3], ['alike', 1, 2], ['alike', 4, 6]] }, breaks: 'Mirroring around the middle of the whole fence. The piece has a middle of its own.', catches: ['Mirrors around the middle of the whole fence'] },
    { name: 'Painted there and back', in: { planks: 'abcba', calls: [['paint', 0, 'c'], ['paint', 4, 'c'], ['alike', 0, 4], ['paint', 0, 'a'], ['alike', 0, 4], ['paint', 0, 'c'], ['alike', 0, 4]] }, breaks: 'Adding a new colour without taking the old one out. After a few rounds the sums no longer belong to the planks.' },
    { name: 'Painted in the colour it had', in: { planks: 'aza', calls: [['paint', 1, 'z'], ['alike', 0, 2], ['paint', 0, 'z'], ['alike', 0, 2], ['alike', 0, 1]] }, breaks: 'Sums that change although nothing did. Also the first and the last letter of the alphabet are in here.', catches: ['Forgets the new colours'] },
    { name: 'Five hundred planks, painted in pairs', size: 500, make: 'random', breaks: 'Any slip with the weights, at any place of the fence.', catches: ['Forgets the new colours', 'Looks only at the two ends'] },
    { name: 'A fence made to fool 64 bits', size: 2048, make: (r, n) => { const k = 2 ** (2 * Math.floor((Math.log2(n) - 1) / 2) + 1); return { planks: range(0, k).map((i) => 'ab'[(i.toString(2).split('1').length - 1) % 2]).join(''), calls: [['alike', 0, k - 1], ['alike', 0, k / 2 - 1], ['alike', 0, Math.max(0, k / 4 - 1)]] } }, want: () => [false, true, false], breaks: 'Leaving out the prime because the numbers run over by themselves. For this row of a and b the sums agree then, with every odd base.', catches: ['Lets the numbers run over'] },
    { name: 'Largest size, all planks equal', size: 200000, make: (r, n) => ({ planks: 'a'.repeat(n), calls: range(0, Math.min(n, 100000)).map((i) => ['alike', i % Math.min(50, n >> 1), n - 1 - (i % Math.min(50, n >> 1))]) }), want: ({ calls }) => calls.map(() => true), breaks: 'Comparing from both ends. Nothing ever differs, so each question takes all 100,000 pairs.', catches: ['from-both-ends'] },
    { name: 'Largest size, one odd plank inside', size: 200000, make: (r, n) => ({ planks: 'z'.repeat(n), calls: range(0, Math.min(n, 100000)).map((i) => (i % 2 ? ['alike', 0, n - 1] : ['paint', (n >> 1) + 1, i % 4 ? 'z' : 'a'])) }), want: ({ calls }) => calls.map((c, i) => (i % 2 ? i % 4 === 3 : null)), breaks: 'Comparing from both ends, where the difference comes last. And working out new fingerprints after each brush.', catches: ['from-both-ends: js, python, java'], near: ['from-both-ends: cpp'] },
    { name: 'Largest size, painted in pairs', size: 200000, make: 'random', breaks: 'Sums that grow beyond 64 bits, or beyond the 53 bits of JavaScript, after many calls.', near: ['from-both-ends'] },
  ],
  random: (r, n = 0) => {
    if (!n) {
      const planks = r.word(r.int(1, 8), r.pick(['ab', 'abc'])), last = planks.length - 1
      return { planks, calls: r.list(r.int(1, 7), () => (r.chance(0.35) ? ['paint', r.int(0, last), r.pick(['a', 'b'])] : ['alike', ...[r.int(0, last), r.int(0, last)].sort((a, b) => a - b)])) }
    }
    const half = r.word(n >> 1, 'ab')
    let open = null
    const calls = r.list(Math.min(n, 100000), () => {
      if (open && r.chance(0.5)) { const again = open; open = null; return again }
      if (!open && r.chance(0.4)) { const i = r.int(0, n - 1), colour = r.pick(['a', 'b', 'z']); open = ['paint', n - 1 - i, colour]; return ['paint', i, colour] }
      const d = r.int(0, (n >> 1) - 1)
      return ['alike', d, n - 1 - d]
    })
    return { planks: half + (n % 2 ? 'm' : '') + turned(half), calls }
  },
  worst: (n) => ({ planks: 'a'.repeat(n), calls: range(0, Math.min(n, 100000)).map(() => ['alike', 0, n - 1]) }),

  approaches: [
    {
      id: 'from-both-ends',
      name: 'Compare from both ends',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. A new colour is one step. A question compares up to n / 2 pairs, and it takes all of them whenever the answer is true.',
      idea: 'Keep the colours in a list. For a question, put one finger on the first plank of the piece and one on the last. Compare, move both fingers inwards, and stop at the first pair that differs.',
      right: 'From the second garden the plank at `first + k` appears where `last − k` stands. So both views are equal exactly if each of these pairs has one colour. In the middle a single plank is its own partner.',
      use: 'For short pieces, or when most answers are false after a few pairs.',
      views: { planks: PLANKS },
      *steps({ planks: given, calls }) {
        const planks = [...given], out = []
        yield { at: 'list', say: `Keep the ${planks.length === 1 ? 'one colour' : `${planks.length} colours`} in a list that can be changed.`, vars: {}, planks: { cells: [...planks] } }
        for (const [verb, a, b] of calls) {
          if (verb === 'paint') {
            const old = planks[a]
            planks[a] = b
            out.push(null)
            yield { at: 'paint', say: `paint ${a} ${b}: plank ${a} was ${old} and is ${b} now.`, vars: {}, planks: { cells: [...planks], tone: { now: [a] } } }
            continue
          }
          let i = a, j = b, ok = true
          const done = []
          while (i < j && ok) {
            ok = planks[i] === planks[j]
            yield { at: ok ? 'pair' : 'no', say: `alike ${a} ${b}: planks ${i} and ${j} are ${planks[i]} and ${planks[j]}. ${ok ? 'They agree, so both fingers move inwards.' : 'They differ, so the answer is false.'}`, vars: { i, j }, planks: { cells: [...planks], span: { piece: [a, b] }, at: { i, j }, tone: { [ok ? 'now' : 'bad']: [i, j], good: [...done] } } }
            done.push(i, j)
            if (ok) { i++; j-- }
          }
          out.push(ok)
          if (ok) yield { at: 'yes', say: a === b ? `alike ${a} ${b}: a single plank has no partner that could differ. The answer is true.` : `alike ${a} ${b}: the fingers have met, and every pair agreed. The answer is true.`, vars: {}, planks: { cells: [...planks], span: { piece: [a, b] }, tone: { good: range(a, b + 1) } } }
        }
        return out
      },
      code: {
        python: `
class Fence:
    def __init__(self, planks):
        self.planks = list(planks)              #@ list

    def paint(self, i, colour):
        self.planks[i] = colour                 #@ paint

    def alike(self, first, last):
        planks = self.planks
        while first < last:
            if planks[first] != planks[last]:   #@ pair
                return False                    #@ no
            first += 1                          #@ pair
            last -= 1                           #@ pair
        return True                             #@ yes
`,
        js: `
class Fence {
  constructor(planks) {
    this.planks = [...planks];                            //@ list
  }
  paint(i, colour) {
    this.planks[i] = colour;                              //@ paint
  }
  alike(first, last) {
    for (; first < last; first++, last--) {               //@ pair
      if (this.planks[first] !== this.planks[last]) {     //@ pair
        return false;                                     //@ no
      }
    }
    return true;                                          //@ yes
  }
}
`,
        java: `
class Fence {
  private final char[] planks;

  Fence(String planks) {
    this.planks = planks.toCharArray();                   //@ list
  }

  void paint(int i, char colour) {
    planks[i] = colour;                                   //@ paint
  }

  boolean alike(int first, int last) {
    for (; first < last; first++, last--) {               //@ pair
      if (planks[first] != planks[last]) return false;    //@ pair no
    }
    return true;                                          //@ yes
  }
}
`,
        cpp: `
#include <string>
using namespace std;

class Fence {
  string planks;

 public:
  Fence(const string& planks) : planks(planks) {}         //@ list

  void paint(int i, char colour) {
    planks[i] = colour;                                   //@ paint
  }

  bool alike(int first, int last) {
    for (; first < last; first++, last--) {               //@ pair
      if (planks[first] != planks[last]) return false;    //@ pair no
    }
    return true;                                          //@ yes
  }
};
`,
      },
    },
    {
      id: 'two-weighted-sums',
      name: 'Two weighted sums in each cell',
      time: 'O(n + q log n)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. With 200,000 planks each of them visits at most 18 cells of the tree, or twice that for the two borders of a piece. Preparing the weights and the cells takes O(n) once.',
      idea: [
        'Read the colours as digits of a large number, a = 1 to z = 26. Plank i gets the weight base^i. Then the sum over a piece is a number that depends on the colours and on their order. Summing with the weights base^(n − 1 − i) reads the same planks from the other side.',
        'A piece that begins at `first` has the factor base^first in its first sum, and the factor base^(n − 1 − last) in the second. Multiply each sum with the factor of the other one. Now both start at the same weight, and they agree if the piece is the same from both sides.',
        'These numbers would have 200,000 digits, so only their remainders by a large prime are kept. And because planks get new colours, the sums live in a Fenwick tree: each cell holds both sums for the planks it covers. A new colour adds the difference, times the weight, to at most 18 cells.',
      ],
      right: 'If the piece is a mirror image of itself, both numbers are equal, and so are their remainders. If not, the numbers differ, and the remainders could agree only by bad luck. With two primes near a billion, or one near 2^61, that hardly ever happens: for numbers that look as if drawn by chance, once in 10^18 questions.',
      use: 'For comparing pieces of any text that changes: a piece with its mirror image, or two pieces with each other.',
      views: { planks: PLANKS, cells: { type: 'intervals', label: 'cells of the tree, each with two sums' }, prints: { type: 'grid', label: 'the digits of both sums (base 100 here)' } },
      *steps({ planks: given, calls }) {
        const planks = [...given], n = planks.length, out = [], all = range(1, n + 1), levels = Math.max(...all.map((i) => Math.log2(low(i))))
        const draw = (at, say, vars, { a, b, tone = {}, cells = {}, same } = {}) => {
          const piece = a === undefined ? [] : planks.slice(a, b + 1), paint = same === undefined ? {} : { [same ? 'good' : 'bad']: [0, 1].flatMap((row) => range(0, piece.length).filter((k) => same || piece[k] !== piece[piece.length - 1 - k]).map((k) => [row, k])) }
          return {
            at, say, vars,
            planks: { cells: [...planks], tone, span: a === undefined ? {} : { piece: [a, b] } },
            cells: { bars: all.map((i) => [i - low(i), i, `${i}`]), row: all.map((i) => levels - Math.log2(low(i))), tone: Object.fromEntries(Object.entries(cells).map(([t, list]) => [t, list.map((i) => i - 1)])) },
            prints: { rows: [piece.map(code), [...piece].reverse().map(code)], left: ['left', 'right'], tone: paint },
          }
        }
        yield draw(['weigh', 'build'], 'Each cell holds two sums for the planks it covers: one reads them from the left, one from the right. a counts 01, b 02, and z 26.', {})
        for (const [verb, a, b] of calls) {
          if (verb === 'paint') {
            const old = planks[a], over = cellsOver(a, n), more = b.charCodeAt(0) - old.charCodeAt(0)
            planks[a] = b
            out.push(null)
            yield draw(['differ', 'pass'], `paint ${a} ${b}: ${code(old)} becomes ${code(b)}, a difference of ${`${more}`.replace('-', '−')}. Times the weight of plank ${a}, it goes into both sums of ${over.length === 1 ? `cell ${over[0]}` : `cells ${over.join(', ')}`}.`, {}, { tone: { now: [a] }, cells: { now: over } })
            continue
          }
          const plus = cellsFor(b + 1), minus = cellsFor(a), both = plus.filter((i) => minus.includes(i)), add = plus.filter((i) => !both.includes(i)), take = minus.filter((i) => !both.includes(i))
          yield draw('sum', `alike ${a} ${b}: add cell${plus.length > 1 ? 's' : ''} ${plus.join(', ')} for the first ${b + 1 === 1 ? 'plank' : `${b + 1} planks`}${minus.length ? ` and take away cell${minus.length > 1 ? 's' : ''} ${minus.join(', ')} for the first ${a === 1 ? 'one' : a}` : ''}. Do that for both sums.`, { first: a, last: b }, { a, b, tone: { pair: range(a, b + 1) }, cells: { pair: add, bad: take, gone: both } })
          const piece = planks.slice(a, b + 1).map(code), back = [...piece].reverse(), same = piece.join() === back.join()
          out.push(same)
          yield draw('match', `From the left ${piece.join(' ')}, from the right ${back.join(' ')}. ${same ? 'Both numbers are equal, so the answer is true.' : 'The numbers differ, so the answer is false.'}`, { first: a, last: b }, { a, b, same, tone: { [same ? 'good' : 'bad']: range(a, b + 1).filter((i) => same || planks[i] !== planks[a + b - i]) } })
        }
        return out
      },
      code: {
        python: `
class Fence:
    PRIME, BASE = 2**61 - 1, 739201846315

    def __init__(self, planks):
        n = len(planks)
        self.digits = [ord(letter) - 96 for letter in planks]
        self.power = [1] * n
        for i in range(1, n):                                      #@ weigh
            self.power[i] = self.power[i - 1] * self.BASE % self.PRIME   #@ weigh
        self.left = [0] + [d * p for d, p in zip(self.digits, self.power)]   #@ build
        self.right = [0] + [d * p for d, p in zip(self.digits, reversed(self.power))]   #@ build
        for i in range(1, n + 1):                                  #@ build
            up = i + (i & -i)                                      #@ build
            if up <= n:                                            #@ build
                self.left[up] += self.left[i]                      #@ build
                self.right[up] += self.right[i]                    #@ build

    def paint(self, i, colour):
        n, digit = len(self.digits), ord(colour) - 96
        more = digit - self.digits[i]                              #@ differ
        self.digits[i] = digit                                     #@ differ
        ahead, back = more * self.power[i], more * self.power[n - 1 - i]   #@ differ
        cell = i + 1                                               #@ pass
        while cell <= n:                                           #@ pass
            self.left[cell] += ahead                               #@ pass
            self.right[cell] += back                               #@ pass
            cell += cell & -cell                                   #@ pass

    def alike(self, first, last):
        ahead = back = 0
        for cell, way in ((last + 1, 1), (first, -1)):             #@ sum
            while cell > 0:                                        #@ sum
                ahead += way * self.left[cell]                     #@ sum
                back += way * self.right[cell]                     #@ sum
                cell -= cell & -cell                               #@ sum
        ahead *= self.power[len(self.digits) - 1 - last]           #@ match
        back *= self.power[first]                                  #@ match
        return (ahead - back) % self.PRIME == 0                    #@ match
`,
        js: `
// a and b are smaller than 2^30, and a * b would be too long for a number
const times = (a, b, p) => (((a * (b >> 15)) % p) * 32768 + a * (b & 32767)) % p;

class Print {
  constructor(digits, base, prime) {
    const n = digits.length;
    this.prime = prime;
    this.power = [1];
    for (let i = 1; i < n; i++) this.power.push(times(this.power[i - 1], base, prime));  //@ weigh
    this.left = [0, ...digits.map((d, i) => d * this.power[i])];           //@ build
    this.right = [0, ...digits.map((d, i) => d * this.power[n - 1 - i])];  //@ build
    for (let i = 1; i <= n; i++) {                                         //@ build
      const up = i + (i & -i);                                             //@ build
      if (up > n) continue;                                                //@ build
      this.left[up] += this.left[i];                                       //@ build
      this.right[up] += this.right[i];                                     //@ build
    }
  }
  add(i, more) {
    const n = this.power.length;
    const ahead = more * this.power[i], back = more * this.power[n - 1 - i];  //@ differ
    for (let cell = i + 1; cell <= n; cell += cell & -cell) {              //@ pass
      this.left[cell] += ahead;                                            //@ pass
      this.right[cell] += back;                                            //@ pass
    }
  }
  alike(first, last) {
    const { left, right, power, prime } = this;
    let ahead = 0, back = 0;
    for (let cell = last + 1; cell > 0; cell -= cell & -cell) {            //@ sum
      ahead += left[cell];                                                 //@ sum
      back += right[cell];                                                 //@ sum
    }
    for (let cell = first; cell > 0; cell -= cell & -cell) {               //@ sum
      ahead -= left[cell];                                                 //@ sum
      back -= right[cell];                                                 //@ sum
    }
    ahead = times(((ahead % prime) + prime) % prime, power[power.length - 1 - last], prime);  //@ match
    back = times(((back % prime) + prime) % prime, power[first], prime);   //@ match
    return ahead === back;                                                 //@ match
  }
}

class Fence {
  constructor(planks) {
    this.digits = Array.from(planks, (letter) => letter.charCodeAt(0) - 96);
    this.prints = [[739201846, 998244353], [315740923, 1000000007]].map(
      ([base, prime]) => new Print(this.digits, base, prime),
    );
  }
  paint(i, colour) {
    const digit = colour.charCodeAt(0) - 96;
    for (const print of this.prints) print.add(i, digit - this.digits[i]);  //@ differ
    this.digits[i] = digit;                                                //@ differ
  }
  alike(first, last) {
    return this.prints.every((print) => print.alike(first, last));         //@ match
  }
}
`,
        java: `
class Fence {
  private static class Print {
    final long prime;
    final long[] power, left, right;

    Print(int[] digits, long base, long prime) {
      int n = digits.length;
      this.prime = prime;
      power = new long[n];
      left = new long[n + 1];
      right = new long[n + 1];
      power[0] = 1;
      for (int i = 1; i < n; i++) power[i] = power[i - 1] * base % prime;  //@ weigh
      for (int i = 1; i <= n; i++) {                                     //@ build
        left[i] += digits[i - 1] * power[i - 1];                         //@ build
        right[i] += digits[i - 1] * power[n - i];                        //@ build
        int up = i + (i & -i);                                           //@ build
        if (up > n) continue;                                            //@ build
        left[up] += left[i];                                             //@ build
        right[up] += right[i];                                           //@ build
      }
    }

    void add(int i, int more) {
      int n = power.length;
      for (int cell = i + 1; cell <= n; cell += cell & -cell) {          //@ pass
        left[cell] += more * power[i];                                   //@ pass
        right[cell] += more * power[n - 1 - i];                          //@ pass
      }
    }

    boolean alike(int first, int last) {
      long ahead = 0, back = 0;
      for (int cell = last + 1; cell > 0; cell -= cell & -cell) {        //@ sum
        ahead += left[cell];                                             //@ sum
        back += right[cell];                                             //@ sum
      }
      for (int cell = first; cell > 0; cell -= cell & -cell) {           //@ sum
        ahead -= left[cell];                                             //@ sum
        back -= right[cell];                                             //@ sum
      }
      ahead = ahead % prime * power[power.length - 1 - last];            //@ match
      back = back % prime * power[first];                                //@ match
      return (ahead - back) % prime == 0;                                //@ match
    }
  }

  private final int[] digits;
  private final Print one, two;

  Fence(String planks) {
    digits = planks.chars().map(letter -> letter - 96).toArray();
    one = new Print(digits, 739201846, 998244353);
    two = new Print(digits, 315740923, 1000000007);
  }

  void paint(int i, char colour) {
    int more = colour - 96 - digits[i];                                  //@ differ
    digits[i] += more;                                                   //@ differ
    one.add(i, more);                                                    //@ differ
    two.add(i, more);                                                    //@ differ
  }

  boolean alike(int first, int last) {
    return one.alike(first, last) && two.alike(first, last);             //@ match
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Print {
  long long prime;
  vector<long long> power, left, right;

  Print(const vector<int>& digits, long long base, long long prime) : prime(prime) {
    int n = digits.size();
    power.assign(n, 1);
    left.assign(n + 1, 0);
    right.assign(n + 1, 0);
    for (int i = 1; i < n; i++) power[i] = power[i - 1] * base % prime;  //@ weigh
    for (int i = 1; i <= n; i++) {                                       //@ build
      left[i] += digits[i - 1] * power[i - 1];                           //@ build
      right[i] += digits[i - 1] * power[n - i];                          //@ build
      int up = i + (i & -i);                                             //@ build
      if (up > n) continue;                                              //@ build
      left[up] += left[i];                                               //@ build
      right[up] += right[i];                                             //@ build
    }
  }
  void add(int i, int more) {
    int n = power.size();
    for (int cell = i + 1; cell <= n; cell += cell & -cell) {            //@ pass
      left[cell] += more * power[i];                                     //@ pass
      right[cell] += more * power[n - 1 - i];                            //@ pass
    }
  }
  bool alike(int first, int last) const {
    long long ahead = 0, back = 0;
    for (int cell = last + 1; cell > 0; cell -= cell & -cell) {          //@ sum
      ahead += left[cell];                                               //@ sum
      back += right[cell];                                               //@ sum
    }
    for (int cell = first; cell > 0; cell -= cell & -cell) {             //@ sum
      ahead -= left[cell];                                               //@ sum
      back -= right[cell];                                               //@ sum
    }
    ahead = ahead % prime * power[power.size() - 1 - last];              //@ match
    back = back % prime * power[first];                                  //@ match
    return (ahead - back) % prime == 0;                                  //@ match
  }
};

class Fence {
  vector<int> digits;
  vector<Print> prints;

 public:
  Fence(const string& planks) {
    for (char letter : planks) digits.push_back(letter - 96);
    prints.emplace_back(digits, 739201846, 998244353);
    prints.emplace_back(digits, 315740923, 1000000007);
  }

  void paint(int i, char colour) {
    int more = colour - 96 - digits[i];                                  //@ differ
    digits[i] += more;                                                   //@ differ
    for (Print& print : prints) print.add(i, more);                      //@ differ
  }

  bool alike(int first, int last) {
    return prints[0].alike(first, last) && prints[1].alike(first, last);  //@ match
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Looks only at the two ends',
      js: `
class Fence {
  constructor(planks) { this.planks = [...planks]; }
  paint(i, colour) { this.planks[i] = colour; }
  alike(first, last) { return this.planks[first] === this.planks[last]; }
}
`,
    },
    {
      name: 'Leaves out the two planks in the middle',
      js: `
class Fence {
  constructor(planks) { this.planks = [...planks]; }
  paint(i, colour) { this.planks[i] = colour; }
  alike(first, last) {
    while (first + 1 < last) {
      if (this.planks[first++] !== this.planks[last--]) return false;
    }
    return true;
  }
}
`,
    },
    {
      name: 'Only counts the colours',
      js: `
class Fence {
  constructor(planks) { this.planks = [...planks]; }
  paint(i, colour) { this.planks[i] = colour; }
  alike(first, last) {
    const odd = new Set();
    for (const c of this.planks.slice(first, last + 1)) if (!odd.delete(c)) odd.add(c);
    return odd.size < 2;
  }
}
`,
    },
    {
      name: 'Forgets the new colours',
      js: `
class Fence {
  constructor(planks) { this.planks = planks; }
  paint() {}
  alike(first, last) {
    const piece = this.planks.slice(first, last + 1);
    return piece === [...piece].reverse().join('');
  }
}
`,
    },
    {
      name: 'Mirrors around the middle of the whole fence',
      js: `
class Fence {
  constructor(planks) { this.planks = [...planks]; }
  paint(i, colour) { this.planks[i] = colour; }
  alike(first, last) {
    for (let i = first; i <= last; i++) {
      if (this.planks[i] !== this.planks[this.planks.length - 1 - i]) return false;
    }
    return true;
  }
}
`,
    },
    {
      name: 'Lets the numbers run over',
      why: 'For ordinary fences 32 bits are enough by luck. Only a row built like this one brings it to light.',
      js: `
class Fence {
  constructor(planks) {
    const n = planks.length;
    this.digits = new Int32Array(n);
    this.power = new Int32Array(n).fill(1);
    for (let i = 1; i < n; i++) this.power[i] = Math.imul(this.power[i - 1], 31);
    this.left = new Int32Array(n + 1);
    this.right = new Int32Array(n + 1);
    for (let i = 0; i < n; i++) this.paint(i, planks[i]);
  }
  paint(i, colour) {
    const n = this.power.length, digit = colour.charCodeAt(0) - 96, more = digit - this.digits[i];
    this.digits[i] = digit;
    for (let cell = i + 1; cell <= n; cell += cell & -cell) {
      this.left[cell] += Math.imul(more, this.power[i]);
      this.right[cell] += Math.imul(more, this.power[n - 1 - i]);
    }
  }
  alike(first, last) {
    const sum = (tree, k) => {
      let total = 0;
      for (; k > 0; k -= k & -k) total = (total + tree[k]) | 0;
      return total;
    };
    const ahead = (sum(this.left, last + 1) - sum(this.left, first)) | 0;
    const back = (sum(this.right, last + 1) - sum(this.right, first)) | 0;
    return Math.imul(ahead, this.power[this.power.length - 1 - last]) === Math.imul(back, this.power[first]);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing sums that start at different weights', text: 'The sum over planks 3 to 5 contains the factor base^3, the one from the other side a different power. They only agree after each has been multiplied with the factor of the other. Dividing would work too, but it needs an inverse.' },
    { title: 'Counting the letter a as 0', text: 'Then “ab” and “b” read from the right give the same number, because leading zeros say nothing. Begin with 1.' },
    { title: 'Mirroring around the wrong middle', text: 'The partner of plank i is `first + last − i`. With `n − 1 − i` only pieces in the middle of the fence are judged correctly.', wrong: 'Mirrors around the middle of the whole fence', shows: { planks: 'aab', calls: [['alike', 0, 1]] } },
    { title: 'Stopping when the fingers are neighbours', text: 'In a piece with an even number of planks the last pair are two neighbours. Move on while `first < last`.', wrong: 'Leaves out the two planks in the middle', shows: { planks: 'cabc', calls: [['alike', 0, 3]] } },
    { title: 'Adding the new colour on top', text: 'The cells still contain the old colour. What goes in is the difference between new and old, times the weight of the plank.' },
    { title: 'Letting the numbers run over', text: 'In Java and C++ 64 bits run over by themselves, and that is a remainder by 2^64 for free. But 2^64 is no prime. There is a row of 2,048 planks in two colours for which it fails with every odd base, and with an even base the weights soon become 0.' },
  ],
  questions: [
    { q: 'Can the answer be wrong?', a: 'A false is always right. A true could be wrong if two different numbers leave the same remainder. For a fence nobody has built on purpose, two primes near a billion make that about one chance in 10^18 per question.' },
    { q: 'What if somebody knows the code and wants to break it?', a: 'With a fixed base that is possible. Draw the base by chance when the program starts, then no fence can be prepared for it. What can be proven then, even for the worst fence of 200,000 planks and two primes, is a chance of at most 4 in 100 million per question.' },
    { q: 'Why two primes in one language and a single one in another?', a: 'The product of two remainders has to fit into a number. With primes near a billion it has 60 bits, which 64 bit numbers hold. Python has numbers of any length, so one prime near 2^61 does the same job with half the sums.' },
    { q: 'Would a segment tree do as well?', a: 'Yes. Each part keeps its print from the left and from the right, and two parts are joined with one multiplication for each. That is needed when whole ranges are painted at once. For single planks the Fenwick tree is shorter.' },
  ],
  related: ['do-two-beginnings-hold-the-same-values', 'are-two-pieces-of-a-text-equal', 'range-sums-while-values-change', 'can-a-piece-become-a-palindrome-with-k-changes'],
}
