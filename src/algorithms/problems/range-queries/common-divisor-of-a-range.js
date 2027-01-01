const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gcd = (a, b) => (b ? gcd(b, a % b) : a)
// How the common divisor is found, in words: 18 ÷ 12 leaves 6, 12 ÷ 6 leaves 0
const chain = (a, b) => { const out = []; if (a < b) [a, b] = [b, a]; while (b) { out.push(`${a} ÷ ${b} leaves ${a % b}`); [a, b] = [b, a % b] } return out.length > 3 ? `${out[0]}, and so on, until ${out.at(-1)}` : out.join(', ') }
const ropesIn = (a, b) => (a === b ? `rope ${a}` : b === a + 1 ? `ropes ${a} and ${b}` : `ropes ${a} to ${b}`)
// Ropes on a scale, cut into pieces of one length. What is left over is a piece of its own.
const cutUp = (lengths, piece) => {
  const bars = [], row = [], rest = []
  lengths.forEach((x, r) => { for (let at = 0; at < x; at += piece) { if (at + piece > x) rest.push(bars.length); bars.push([at, Math.min(x, at + piece), '']); row.push(r) } })
  return [{ bars, row }, rest]
}
// Euclid as a drawing: one line for each division, what is left over in red, the piece that is found in green
const divisions = (a, b) => {
  const bars = [], row = [], tone = { pair: [], good: [], bad: [] }
  if (a < b) [a, b] = [b, a]
  for (let line = 0; b && line < 4; line++) {
    const whole = Math.floor(a / b), rest = a % b, look = rest ? 'pair' : 'good', put = (from, to, t) => { tone[t].push(bars.length); bars.push([from, to, '']); row.push(line) }
    if (whole > 60) put(0, a - rest, look)
    else for (const i of range(0, whole)) put(i * b, (i + 1) * b, look)
    if (rest) put(a - rest, a, 'bad')
    ;[a, b] = [b, rest]
  }
  return { bars, row, tone }
}
const NOTHING = { bars: [], row: [], tone: {} }

export default {
  rank: 410,
  title: 'Common divisor of a range',
  known: ['segment tree', "Euclid's algorithm"],
  also: ['range gcd query', 'gcd of subarray with updates'],
  level: 'medium',
  tags: ['segment tree', 'maths', 'design'],
  topics: ['segment-trees'],
  about: 'Find the largest number that divides everything between two places of a list, while single numbers change.',

  task: [
    'Ropes of different lengths hang side by side in a sail loft. `ropes[i]` is the length of rope `i`. Now and then a rope is exchanged for another one. In between, somebody wants to cut a few neighbouring ropes into pieces that all have the same length, with nothing left over and as long as possible.',
    'Write a class `RangeDivisor` that starts with the list `ropes`. `set(i, length)` puts a new rope at place `i`. `divisor(first, last)` returns the longest possible piece for the ropes `first` to `last`, both included. This is the greatest common divisor of their lengths. Places are counted from 0.',
  ],
  call: {
    kind: 'class',
    name: 'RangeDivisor',
    takes: {
      ropes: { type: 'int[]', label: 'Length of each rope', min: 1, max: 100000, least: 1, upTo: 20000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 100000, least: 1, upTo: 20000, most: 6 },
    },
    does: { set: { takes: { i: 'int', length: 'int' } }, divisor: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ ropes, calls }) {
      for (const [verb, a, b] of calls) {
        if (a >= ropes.length || (verb === 'divisor' && b >= ropes.length)) return `Calls: the places go from 0 to ${ropes.length - 1}.`
        if (verb === 'set' && b < 1) return 'Calls: a rope is at least 1 long.'
        if (verb === 'divisor' && a > b) return `Calls: divisor ${a} ${b} ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { ropes: [35, 18, 12, 30, 42, 24, 54, 20], calls: [['divisor', 1, 6], ['set', 3, 27], ['divisor', 1, 6], ['set', 3, 48], ['divisor', 2, 5]] }, out: [6, null, 3, null, 6], why: 'Pieces of 6 fit into 18, 12, 30, 42, 24 and 54. A rope of 27 only allows pieces of 3. With 48 in its place, the ropes 12, 48, 42 and 24 can be cut into sixes again.' },
    { in: { ropes: [6, 10, 15], calls: [['divisor', 0, 1], ['divisor', 1, 2], ['divisor', 0, 2], ['divisor', 2, 2]] }, out: [2, 5, 1, 15], why: '6 and 10 share 2, 10 and 15 share 5. But no number except 1 divides all three. A single rope can stay whole.' },
    { in: { ropes: [8, 8], calls: [['set', 0, 100], ['divisor', 0, 1]] }, out: [null, 4], why: '100 is 25 · 4 and 8 is 2 · 4. Pieces of 8 would leave 4 over on the long rope.' },
  ],
  limits: [
    { is: '1 to 20,000 ropes' },
    { is: '1 to 20,000 calls', so: 'Going through all ropes of the range at each question can mean 400 million divisors to find.' },
    { is: 'Each rope is 1 to 100,000 long', so: "Euclid's algorithm needs at most 23 divisions for two such numbers, and mostly far fewer." },
  ],
  hints: [
    'How do you find the common divisor of three numbers if you can do it for two?',
    'Suppose you know the common divisor of ropes 0 to 3 and that of ropes 4 to 7. Do you still have to look at the ropes to know it for all eight?',
    'Keep the common divisors of pairs, fours, eights and so on. Which of them does a new rope change, and in what order should they be worked out again?',
  ],
  asks: {
    views: { ropes: { type: 'row', label: 'length of each rope' }, cut: { type: 'intervals', label: 'the ropes of the question, cut up' } },
    *steps({ ropes }) {
      const one = ropes.map((x, i) => (i === 3 ? 27 : x)), two = ropes.map((x, i) => (i === 3 ? 48 : x))
      const draw = (say, list, a, b, piece, tone = {}, look = 'good') => {
        const [cut, rest] = cutUp(list.slice(a, b + 1), piece)
        return { say, vars: piece < 99 ? { piece } : {}, ropes: { cells: list, tone, span: piece < 99 ? { cut: [a, b] } : {} }, cut: { ...cut, tone: piece < 99 ? { [look]: cut.bars.map((_, i) => i).filter((i) => !rest.includes(i)), bad: rest } : {} } }
      }
      yield draw('Eight ropes hang side by side. Ropes 1 to 6 are drawn to scale below.', ropes, 1, 6, 99)
      yield draw('divisor 1 6 asks for one piece length for ropes 1 to 6. With pieces of 12 four of the ropes leave a rest of 6. That is not allowed.', ropes, 1, 6, 12, {}, 'pair')
      yield draw('Pieces of 3 leave no rest anywhere. But longer ones are possible, so 3 is not the answer.', ropes, 1, 6, 3, {}, 'pair')
      yield draw('Pieces of 6 leave no rest, and nothing longer does. The answer is 6.', ropes, 1, 6, 6)
      yield draw('set 3 27 exchanges the rope of 30 for one of 27. With pieces of 6 it leaves a rest now.', one, 1, 6, 6, { now: [3] }, 'pair')
      yield draw('So the same question has the answer 3 this time.', one, 1, 6, 3)
      yield draw('set 3 48 brings a longer rope. divisor 2 5 looks at 12, 48, 42 and 24 only: 6. A new rope can make the answer larger, too.', two, 2, 5, 6, { now: [3] })
    },
  },
  cases: [
    { name: 'One rope', in: { ropes: [40], calls: [['divisor', 0, 0], ['set', 0, 7], ['divisor', 0, 0]] } },
    { name: 'Neighbours share, all three do not', in: { ropes: [30, 42, 70, 105], calls: [['divisor', 0, 1], ['divisor', 1, 2], ['divisor', 0, 3], ['divisor', 1, 3]] } },
    { name: 'The divisor rises after a change', in: { ropes: [12, 7, 24, 36], calls: [['divisor', 0, 3], ['set', 1, 60], ['divisor', 0, 3], ['divisor', 0, 1]] } },
    { name: 'All ranges of five ropes', in: { ropes: [8, 12, 18, 27, 9], calls: range(0, 5).flatMap((a) => range(a, 5).map((b) => ['divisor', a, b])) } },
    { name: 'The odd one stands at the end', in: { ropes: [20, 40, 60, 80, 90], calls: [['divisor', 0, 3], ['divisor', 0, 4], ['divisor', 3, 4]] } },
    { name: 'All equally long', in: { ropes: [14, 14, 14], calls: [['divisor', 0, 2], ['set', 2, 21], ['divisor', 0, 2], ['set', 2, 14], ['divisor', 0, 2]] } },
    { name: 'Longest and shortest ropes', in: { ropes: [100000, 99999, 1, 100000], calls: [['divisor', 0, 1], ['divisor', 3, 3], ['divisor', 2, 3], ['set', 2, 50000], ['divisor', 2, 3]] } },
    { name: 'A single rope', in: { ropes: [12], calls: [['divisor', 0, 0]] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const many = n ?? r.int(1, 8), base = r.pick([1, 2, 3, 6, 10]), some = () => (n ? r.int(1, 2000) * r.pick([6, 12, 30, 50]) : base * r.int(1, 12))
    return {
      ropes: r.list(many, some),
      calls: r.list(n ?? r.int(1, 6), () => { if (r.chance(0.4)) return ['set', r.int(0, many - 1), some()]; const a = r.int(0, many - 1); return ['divisor', a, r.int(a, many - 1)] }),
    }
  },
  worst: (n) => ({ ropes: range(0, n).map((i) => 840 * (1 + (i % 100))), calls: range(0, n).map((i) => (i % 2 ? ['set', (i * 7) % n, 840 * (1 + (i % 90))] : ['divisor', 0, n - 1])) }),

  approaches: [
    {
      id: 'one-rope-after-the-other',
      name: 'Take in one rope after the other',
      time: 'O(n · q · log V)', space: 'O(n)',
      cost: 'With q calls and lengths up to V: a question can go through all n ropes, and for each of them Euclid needs up to about log V divisions. An exchange is one step.',
      idea: [
        'For two lengths there is an old method by Euclid. Lay the shorter rope along the longer one as often as it fits and keep the rest. Then do the same with the shorter rope and the rest, until nothing is left over. The last length used is the longest common piece.',
        'For more ropes begin with the first one as the piece. Then take in one rope after the other: the new piece is the longest common one of the old piece and this rope.',
      ],
      right: 'A length that cuts both ropes without a rest also cuts the rest of the longer one, so the common pieces of a pair stay the same in each step of Euclid. And a piece fits all ropes up to now and the next one exactly if it fits the next one and is itself a part of the piece found so far. So nothing is lost by keeping only one number.',
      use: 'For few questions or short ranges. It is also the building block for the quicker way.',
      views: { ropes: { type: 'row', label: 'length of each rope' }, euclid: { type: 'intervals', label: 'longer rope cut by the shorter, rest in red' } },
      *steps({ ropes: given, calls }) {
        const ropes = [...given], out = []
        yield { at: 'begin', say: `Keep the lengths as they are. Nothing is prepared for the questions.`, vars: {}, ropes: { cells: ropes }, euclid: NOTHING }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = ropes[a]
            ropes[a] = b
            out.push(null)
            yield { at: 'set', say: `set ${a} ${b}: rope ${a} had ${old}, now it has ${b}.`, vars: {}, ropes: { cells: ropes, tone: { now: [a] }, span: {}, at: {} }, euclid: NOTHING }
            continue
          }
          let piece = ropes[a]
          yield { at: 'first', say: `divisor ${a} ${b}: a single rope can stay whole. So begin with the ${piece} of rope ${a} as the piece.`, vars: { piece }, ropes: { cells: ropes, span: { range: [a, b] }, at: { i: a }, tone: { good: [a] } }, euclid: divisions(piece, piece) }
          for (let i = a + 1; i <= b; i++) {
            const old = piece
            piece = gcd(old, ropes[i])
            yield { at: ['next', 'euclid'], say: `Rope ${i} has ${ropes[i]}, the piece so far ${old}. ${chain(old, ropes[i])}. ${piece === old ? `So pieces of ${old} fit here too.` : `So the piece shrinks to ${piece}.`}`, vars: { piece }, ropes: { cells: ropes, span: { range: [a, b] }, at: { i }, tone: { kept: range(a, i), now: [i] } }, euclid: divisions(old, ropes[i]) }
          }
          out.push(piece)
          yield { at: 'answer', say: `All ropes of the range are taken in. Pieces of ${piece} fit into every one of them.`, vars: { piece }, ropes: { cells: ropes, span: { range: [a, b] }, at: {}, tone: { good: range(a, b + 1) } } }
        }
        return out
      },
      code: {
        python: `
def common(a, b):
    while b:                                            #@ euclid
        a, b = b, a % b                                 #@ euclid
    return a


class RangeDivisor:
    def __init__(self, ropes):
        self.ropes = list(ropes)                        #@ begin

    def set(self, i, length):
        self.ropes[i] = length                          #@ set

    def divisor(self, first, last):
        piece = self.ropes[first]                       #@ first
        for i in range(first + 1, last + 1):
            piece = common(piece, self.ropes[i])        #@ next
        return piece                                    #@ answer
`,
        js: `
function common(a, b) {
  while (b > 0) [a, b] = [b, a % b];                    //@ euclid
  return a;
}

class RangeDivisor {
  constructor(ropes) {
    this.ropes = [...ropes];                            //@ begin
  }
  set(i, length) {
    this.ropes[i] = length;                             //@ set
  }
  divisor(first, last) {
    let piece = this.ropes[first];                      //@ first
    for (let i = first + 1; i <= last; i++) {
      piece = common(piece, this.ropes[i]);             //@ next
    }
    return piece;                                       //@ answer
  }
}
`,
        java: `
class RangeDivisor {
  private final int[] ropes;

  RangeDivisor(int[] ropes) {
    this.ropes = ropes.clone();                             //@ begin
  }

  private static int common(int a, int b) {
    while (b > 0) {                                         //@ euclid
      int rest = a % b;                                     //@ euclid
      a = b;
      b = rest;
    }
    return a;
  }

  void set(int i, int length) {
    ropes[i] = length;                                      //@ set
  }

  int divisor(int first, int last) {
    int piece = ropes[first];                               //@ first
    for (int i = first + 1; i <= last; i++) {
      piece = common(piece, ropes[i]);                      //@ next
    }
    return piece;                                           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RangeDivisor {
  vector<int> ropes;

  static int common(int a, int b) {
    while (b > 0) {                                         //@ euclid
      int rest = a % b;                                     //@ euclid
      a = b;
      b = rest;
    }
    return a;
  }

 public:
  RangeDivisor(const vector<int>& ropes) : ropes(ropes) {}  //@ begin

  void set(int i, int length) {
    ropes[i] = length;                                      //@ set
  }

  int divisor(int first, int last) {
    int piece = ropes[first];                               //@ first
    for (int i = first + 1; i <= last; i++) {
      piece = common(piece, ropes[i]);                      //@ next
    }
    return piece;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'tree-of-common-pieces',
      name: 'Keep the common pieces of pairs, fours, eights',
      time: 'O((n + q log n) · log V)', space: 'O(n)',
      cost: 'For 20,000 ropes the tree has 15 levels above the ropes. An exchange works out one part on each of them, a question takes at most two parts per level.',
      idea: [
        'Put the ropes side by side as the lowest level. Above each two neighbours stands a part that keeps their longest common piece, above two such parts the one for four ropes, and so on up to the top. This is a segment tree.',
        'After an exchange only the parts above this rope can be wrong. Work them out again from the bottom to the top, each from its two children.',
        'A question collects a few large parts that together make up the range. Begin with the two ropes at its ends. If the parent of a part would stick out of the range, take this part by itself and step inwards. Otherwise go up to the parent, which covers twice as much.',
      ],
      right: 'A length divides all ropes of a group exactly if it divides the common piece of its left half and that of its right half. So a parent never has to look at the ropes. The parts taken lie side by side and cover the range, no more and no less, so the common piece of these few numbers is the answer.',
      use: 'When numbers change between the questions. Totals from the beginning do not help here: a common divisor cannot be taken away again the way a sum can.',
      views: { parts: { type: 'intervals', label: 'ropes below, common pieces above them' } },
      *steps({ ropes, calls }) {
        let size = 1
        while (size < ropes.length) size *= 2
        const cells = Array(2 * size).fill(0), out = [], levelOf = (i) => 31 - Math.clz32(i), all = range(1, 2 * size)
        const wide = (i) => size / 2 ** levelOf(i), from = (i) => (i - 2 ** levelOf(i)) * wide(i), until = (i) => from(i) + wide(i) - 1
        const spare = all.filter((i) => from(i) >= ropes.length)
        const name = (i) => ropesIn(from(i), Math.min(until(i), ropes.length - 1))
        let known = size // parts from this number on are worked out
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, parts: { bars: all.map((i) => [from(i), until(i) + 1, i >= known && !spare.includes(i) ? `${cells[i]}` : '']), row: all.map(levelOf), at: marks, tone: Object.fromEntries(Object.entries({ gone: spare, ...tone }).map(([t, list]) => [t, list.map((i) => i - 1)])) } })
        ropes.forEach((x, i) => { cells[size + i] = x })
        yield draw('leaves', `The ropes form the lowest level. Each part above will hold one number: the longest piece that all ropes below it share.${spare.length ? ' Empty places hold 0, that changes nothing.' : ''}`, {}, { now: range(size, size + ropes.length) })
        for (let i = size - 1; i > 0; i--) {
          cells[i] = gcd(cells[2 * i], cells[2 * i + 1])
          if (i !== 2 ** levelOf(i)) continue
          known = i
          const l = cells[2 * i], x = cells[2 * i + 1]
          yield draw('build', `${i === 1 ? 'The top covers all ropes' : `One level up, for ${wide(i)} ropes each`}. Only the two parts below are needed, ${i === 1 ? '' : 'on the left '}${l} and ${x}: ${x ? `${cells[i]} divides both` : `a 0 changes nothing, it stays ${l}`}.`, {}, { pair: [2 * i, 2 * i + 1], good: range(i, 2 * i).filter((j) => !spare.includes(j)) })
        }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = a + size
            const old = cells[i], seen = [i]
            cells[i] = b
            out.push(null)
            const above = []
            for (let j = i >> 1; j; j >>= 1) above.push(j)
            yield draw('set', `set ${a} ${b}: rope ${a} had ${old}, now ${b}. ${above.length ? `Only the ${above.length === 1 ? 'part' : `${above.length} parts`} above it can be wrong now.` : 'There is no part above it.'}`, {}, { now: [i], bad: above })
            while (i > 1) {
              i >>= 1
              const before = cells[i], l = cells[2 * i], x = cells[2 * i + 1]
              cells[i] = gcd(l, x)
              yield draw('up', `The part for ${name(i)}: ${x ? `${l} and ${x} share ${cells[i]}` : `${l} alone, the other half is empty`}. ${before === cells[i] ? 'It stays as it was.' : `It ${cells[i] > before ? 'rises' : 'falls'} from ${before} to ${cells[i]}.`}`, { i }, { kept: seen, pair: [2 * i, 2 * i + 1], now: [i], bad: above.filter((j) => j < i) })
              seen.push(i)
            }
            continue
          }
          const used = [], marks = { begins: a, ends: b + 1 }
          let lo = a + size, hi = b + size, piece = 0
          const take = (i) => { const old = piece; piece = gcd(piece, cells[i]); used.push(i); return old ? `${old} and ${cells[i]} share ${piece}` : `The piece so far is ${piece}` }
          yield draw('ends', `divisor ${a} ${b}: ${a === b ? `both ends stand at rope ${a}` : `begin with the parts at both ends, ${ropesIn(a, a)} and ${ropesIn(b, b)}`}. Look for large parts that lie in the range as a whole.`, { piece }, { now: [...new Set([lo, hi])] }, marks)
          while (lo <= hi) {
            const wasLo = lo
            if (lo % 2) {
              const text = take(lo)
              yield draw('left', `Left end, ${name(lo)}: ${lo === 1 ? 'the top, it covers everything' : `its parent covers places ${from(lo >> 1)} to ${until(lo >> 1)} and sticks out of the range`}. So take its ${cells[lo]}. ${text}.`, { piece }, { good: used.slice(0, -1), now: [lo] }, marks)
              lo++
            }
            if (hi % 2 === 0) {
              const text = take(hi)
              yield draw('right', `Right end, ${name(hi)}: its parent covers places ${from(hi >> 1)} to ${until(hi >> 1)} and sticks out of the range. So take its ${cells[hi]}. ${text}.`, { piece }, { good: used.slice(0, -1), now: [hi] }, marks)
              hi--
            }
            const nothing = wasLo === lo && lo <= hi && !used.includes(hi + 1)
            lo >>= 1
            hi >>= 1
            if (lo <= hi) yield draw('level', `${nothing ? 'Both parents stay inside of the range' : 'What is missing lies between'}. Go up to ${lo === hi ? `the part for ${name(lo)}` : `the parts for ${name(lo)} and ${name(hi)}`}.`, { piece }, { good: used, now: [...new Set([lo, hi])] }, marks)
          }
          out.push(piece)
          yield draw('answer', `The ends have met, so nothing is missing. ${used.length === 1 ? 'One part covers' : `${used.length} parts cover`} ${ropesIn(a, b)}. The answer is ${piece}.`, { piece }, { good: used }, marks)
        }
        return out
      },
      code: {
        python: `
from math import gcd


class RangeDivisor:
    def __init__(self, ropes):
        self.size = 1
        while self.size < len(ropes):
            self.size *= 2
        self.parts = [0] * (2 * self.size)
        for i, length in enumerate(ropes):
            self.parts[self.size + i] = length          #@ leaves
        for i in range(self.size - 1, 0, -1):
            self.parts[i] = gcd(self.parts[2 * i], self.parts[2 * i + 1])   #@ build

    def set(self, i, length):
        i += self.size
        self.parts[i] = length                          #@ set
        while i > 1:
            i //= 2                                     #@ up
            self.parts[i] = gcd(self.parts[2 * i], self.parts[2 * i + 1])   #@ up

    def divisor(self, first, last):
        lo, hi = first + self.size, last + self.size    #@ ends
        piece = 0
        while lo <= hi:
            if lo % 2 == 1:
                piece = gcd(piece, self.parts[lo])      #@ left
                lo += 1                                 #@ left
            if hi % 2 == 0:
                piece = gcd(piece, self.parts[hi])      #@ right
                hi -= 1                                 #@ right
            lo //= 2                                    #@ level
            hi //= 2                                    #@ level
        return piece                                    #@ answer
`,
        js: `
function common(a, b) {
  while (b > 0) [a, b] = [b, a % b];
  return a;
}

class RangeDivisor {
  constructor(ropes) {
    this.size = 1;
    while (this.size < ropes.length) this.size *= 2;
    this.parts = Array(2 * this.size).fill(0);
    ropes.forEach((length, i) => { this.parts[this.size + i] = length; });   //@ leaves
    for (let i = this.size - 1; i > 0; i--) this.join(i);   //@ build
  }
  join(i) {
    this.parts[i] = common(this.parts[2 * i], this.parts[2 * i + 1]);   //@ build up
  }
  set(i, length) {
    i += this.size;
    this.parts[i] = length;                             //@ set
    while (i > 1) {
      i >>= 1;                                          //@ up
      this.join(i);                                     //@ up
    }
  }
  divisor(first, last) {
    let lo = first + this.size, hi = last + this.size;  //@ ends
    let piece = 0;
    while (lo <= hi) {
      if (lo % 2 === 1) piece = common(piece, this.parts[lo++]);   //@ left
      if (hi % 2 === 0) piece = common(piece, this.parts[hi--]);   //@ right
      lo >>= 1;                                         //@ level
      hi >>= 1;                                         //@ level
    }
    return piece;                                       //@ answer
  }
}
`,
        java: `
class RangeDivisor {
  private int size = 1;
  private final int[] parts;

  RangeDivisor(int[] ropes) {
    while (size < ropes.length) size *= 2;
    parts = new int[2 * size];
    System.arraycopy(ropes, 0, parts, size, ropes.length);  //@ leaves
    for (int i = size - 1; i > 0; i--) join(i);             //@ build
  }

  private static int common(int a, int b) {
    return b == 0 ? a : common(b, a % b);
  }

  private void join(int i) {
    parts[i] = common(parts[2 * i], parts[2 * i + 1]);      //@ build up
  }

  void set(int i, int length) {
    i += size;
    parts[i] = length;                                      //@ set
    while (i > 1) {
      i /= 2;                                               //@ up
      join(i);                                              //@ up
    }
  }

  int divisor(int first, int last) {
    int lo = first + size, hi = last + size;                //@ ends
    int piece = 0;
    while (lo <= hi) {
      if (lo % 2 == 1) piece = common(piece, parts[lo++]);  //@ left
      if (hi % 2 == 0) piece = common(piece, parts[hi--]);  //@ right
      lo /= 2;                                              //@ level
      hi /= 2;                                              //@ level
    }
    return piece;                                           //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

class RangeDivisor {
  int size = 1;
  vector<int> parts;

  void join(int i) {
    parts[i] = gcd(parts[2 * i], parts[2 * i + 1]);         //@ build up
  }

 public:
  RangeDivisor(const vector<int>& ropes) {
    while (size < (int)ropes.size()) size *= 2;
    parts.assign(2 * size, 0);
    copy(ropes.begin(), ropes.end(), parts.begin() + size); //@ leaves
    for (int i = size - 1; i > 0; i--) join(i);             //@ build
  }

  void set(int i, int length) {
    i += size;
    parts[i] = length;                                      //@ set
    while (i > 1) {
      i /= 2;                                               //@ up
      join(i);                                              //@ up
    }
  }

  int divisor(int first, int last) {
    int lo = first + size, hi = last + size;                //@ ends
    int piece = 0;
    while (lo <= hi) {
      if (lo % 2 == 1) piece = gcd(piece, parts[lo++]);     //@ left
      if (hi % 2 == 0) piece = gcd(piece, parts[hi--]);     //@ right
      lo /= 2;                                              //@ level
      hi /= 2;                                              //@ level
    }
    return piece;                                           //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the shortest rope as the piece',
      js: `
class RangeDivisor {
  constructor(ropes) { this.ropes = [...ropes]; }
  set(i, length) { this.ropes[i] = length; }
  divisor(first, last) { return Math.min(...this.ropes.slice(first, last + 1)); }
}
`,
    },
    {
      name: 'Joins a new rope with the old common pieces above it',
      js: `
class RangeDivisor {
  constructor(ropes) {
    this.size = 1;
    while (this.size < ropes.length) this.size *= 2;
    this.parts = Array(2 * this.size).fill(0);
    ropes.forEach((x, i) => { this.parts[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) this.parts[i] = this.common(this.parts[2 * i], this.parts[2 * i + 1]);
  }
  common(a, b) { return b ? this.common(b, a % b) : a; }
  set(i, length) {
    i += this.size;
    this.parts[i] = length;
    while (i > 1) { i >>= 1; this.parts[i] = this.common(this.parts[i], length); }
  }
  divisor(first, last) {
    let lo = first + this.size, hi = last + this.size, piece = 0;
    while (lo <= hi) {
      if (lo % 2) piece = this.common(piece, this.parts[lo++]);
      if (hi % 2 === 0) piece = this.common(piece, this.parts[hi--]);
      lo >>= 1; hi >>= 1;
    }
    return piece;
  }
}
`,
    },
    {
      name: 'Takes the smallest common piece of two neighbours',
      js: `
class RangeDivisor {
  constructor(ropes) { this.ropes = [...ropes]; }
  common(a, b) { return b ? this.common(b, a % b) : a; }
  set(i, length) { this.ropes[i] = length; }
  divisor(first, last) {
    let piece = this.ropes[first];
    for (let i = first + 1; i <= last; i++) piece = Math.min(piece, this.common(this.ropes[i - 1], this.ropes[i]));
    return piece;
  }
}
`,
    },
    {
      name: 'Leaves out the last rope of the range',
      js: `
class RangeDivisor {
  constructor(ropes) { this.ropes = [...ropes]; }
  common(a, b) { return b ? this.common(b, a % b) : a; }
  set(i, length) { this.ropes[i] = length; }
  divisor(first, last) {
    let piece = this.ropes[first];
    for (let i = first + 1; i < last; i++) piece = this.common(piece, this.ropes[i]);
    return piece;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the shortest rope', text: 'No piece can be longer than the shortest rope, but it still has to fit into the others. 4 and 6 allow pieces of 2, not of 4.', wrong: 'Takes the shortest rope as the piece', shows: { ropes: [4, 6], calls: [['divisor', 0, 1]] } },
    { title: 'Joining the new rope with the old result', text: 'The old common piece still contains the rope that is gone, so it can never rise again. Work every part out anew from its two children.', wrong: 'Joins a new rope with the old common pieces above it', shows: { ropes: [9, 4], calls: [['set', 0, 12], ['divisor', 0, 1]] } },
    { title: 'Comparing only neighbours', text: '6 and 10 share 2, 10 and 15 share 5, but all three share only 1. The piece found so far has to be joined with the next rope, not the rope before it.', wrong: 'Takes the smallest common piece of two neighbours', shows: { ropes: [6, 10, 15], calls: [['divisor', 0, 2]] } },
    { title: 'Stopping one rope too early', text: 'Both ends belong to the range. One rope that does not fit is enough to change the answer, also when it is the last one.', wrong: 'Leaves out the last rope of the range', shows: { ropes: [8, 6], calls: [['divisor', 0, 1]] } },
    { title: 'Filling empty places with 1', text: 'The answers stay right, because no question takes a part with an empty place in it. But every part above such a place then shows 1 instead of the common divisor of its ropes. A 0 does no harm: every length divides 0, so the common divisor of 0 and 18 is 18.' },
  ],
  questions: [
    { q: 'Why do running divisors from the beginning not help?', a: 'With sums you take the total up to the end and subtract what comes before. A common divisor forgets too much for that: if the first ropes only share 1, all later entries are 1 as well and say nothing about your range.' },
    { q: 'Why may the parts be joined in any order?', a: 'A length divides all ropes of the range exactly if it divides each part, and that does not depend on the order. So it makes no difference that the parts at the right end come from the outside to the inside.' },
    { q: 'What if no rope ever changes?', a: 'Then a table with the common divisors of 1, 2, 4, 8 ropes from each place on is enough. Two pieces from both ends of the range answer each question, and it does no harm that they overlap.' },
    { q: 'Can the search stop early?', a: 'Yes. As soon as the piece is 1 it cannot get any smaller. For random lengths this happens after a few ropes, but if all are multiples of the same number it never does.' },
    { q: 'Does it work for the smallest common multiple?', a: 'The same tree would do it, but such multiples grow very fast. Already 40 different ropes can give a number with more than 15 digits, so it is mostly asked for as a remainder only.' },
  ],
  related: ['greatest-common-divisor', 'smallest-value-in-a-range-with-changes', 'parts-of-a-segment-tree-for-a-range'],
}
