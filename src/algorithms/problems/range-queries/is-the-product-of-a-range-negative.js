const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const neg = (v) => `${v}`.replace('-', '−')
const mark = (s) => (s > 0 ? '+' : s < 0 ? '−' : '0')
const boxes = (a, b) => (a === b ? `box ${a}` : `boxes ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const wave = (s) => (s > 0 ? 'upright' : s < 0 ? 'upside down' : 'silent')
const FACTORS = { type: 'row', label: 'factors' }

export default {
  rank: 611,
  title: 'Is the product of a range negative',
  known: ['segment tree', 'parity'],
  also: ['sign of a product', 'interval product', 'product sign queries with updates'],
  level: 'easy',
  tags: ['segment tree', 'maths', 'prefix sums', 'design'],
  topics: ['segment-trees'],
  about: 'Say whether the numbers between two places multiply to something negative, zero or positive, while single numbers change.',

  task: [
    'A sound wave runs through a row of boxes. Box `i` multiplies it by `factors[i]`. A negative factor turns the wave upside down, and a factor of 0 silences it.',
    'Write a class `SignalChain` that starts with the list `factors`. `set(i, factor)` puts another box at place `i`. `sign(first, last)` says how a wave comes out that runs through the boxes `first` to `last`, both included: 1 if it stands upright as before, -1 if it is upside down, 0 if it is silent. In other words, it is the sign of the product. The first box is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'SignalChain',
    takes: {
      factors: { type: 'int[]', label: 'Factor of each box', min: -1000, max: 1000, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -1000, max: 49999, least: 1, upTo: 50000, most: 8 },
    },
    does: { set: { takes: { i: 'int', factor: 'int' } }, sign: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ factors, calls }) {
      for (const [verb, a, b] of calls) {
        if (a < 0 || a >= factors.length || (verb === 'sign' && (b < 0 || b >= factors.length))) return `Calls: the boxes go from 0 to ${factors.length - 1}.`
        if (verb === 'set' && b > 1000) return 'Calls: a factor goes from -1000 to 1000.'
        if (verb === 'sign' && a > b) return `Calls: sign ${a} ${b} ends before it begins.`
      }
      return undefined
    },
  },
  examples: [
    { in: { factors: [4, -3, 2, -5, 6, 0, -2, 7], calls: [['sign', 0, 4], ['set', 1, -9], ['sign', 3, 6], ['set', 4, -6], ['set', 5, 1], ['sign', 3, 6]] }, out: [1, null, 0, null, null, -1], why: 'Two minus signs in boxes 0 to 4 cancel each other. The 0 silences boxes 3 to 6. Once it is gone, −5, −6 and −2 are left there: three minus signs.' },
    { in: { factors: [300, 200, 500, 100], calls: [['sign', 0, 3], ['set', 2, -1], ['sign', 1, 3]] }, out: [1, null, -1], why: 'All four are positive, so the answer is 1. Their product is 3,000,000,000 and does not fit into 32 bits, but nobody asked for it.' },
    { in: { factors: [0, -7, -1], calls: [['sign', 1, 2], ['sign', 0, 2], ['sign', 2, 2]] }, out: [1, 0, -1], why: 'The 0 stands in front of the first range and does not matter there.' },
  ],
  limits: [
    { is: '1 to 50,000 boxes' },
    { is: '1 to 50,000 calls', so: 'If every question goes through all its boxes, that can be 2.5 billion boxes.' },
    { is: 'Each factor between -1,000 and 1,000', so: 'Four factors of 1,000 are too much for 32 bits, and with 103 of them even a `double` overflows.' },
  ],
  hints: [
    'Exchange a box with factor 5 for one with factor 900. Which answers change?',
    'How many minus signs may a range have so that its product is positive? What does a single 0 do?',
    'Each box is only one of three kinds: plus, minus or zero. If you know the kind of two neighbouring pieces, what kind is the piece made of both?',
  ],
  asks: {
    views: { factors: FACTORS },
    *steps({ factors }) {
      const later = factors.map((x, i) => ({ 1: -9, 4: -6, 5: 1 }[i] ?? x))
      const draw = (say, cells, tone = {}, span, vars = {}) => ({ say, vars, factors: { cells, tone, span: span ? { range: span } : {} } })
      yield draw('Eight boxes in a row. Each one multiplies the wave by its factor.', factors)
      yield draw('sign 0 4 asks for boxes 0 to 4. The −3 turns the wave upside down, the −5 turns it back. It comes out upright: 1.', factors, { now: [1, 3], pair: [0, 2, 4] }, [0, 4], { answer: 1 })
      yield draw('How loud it gets is not asked. The product is 720, but the answer is 1.', factors, { pair: range(0, 5) }, [0, 4], { answer: 1 })
      yield draw('sign 3 6 has a 0 in its range. The wave is silent, whatever the other boxes do: 0.', factors, { bad: [5], pair: [3, 4, 6] }, [3, 6], { answer: 0 })
      yield draw('Three calls of set later there is no 0 any more. Now −5, −6 and −2 turn the wave three times: −1.', later, { now: [3, 4, 6], pair: [5] }, [3, 6], { answer: -1 })
    },
  },
  cases: [
    { name: 'One box', in: { factors: [-9], calls: [['sign', 0, 0], ['set', 0, 0], ['sign', 0, 0], ['set', 0, 9], ['sign', 0, 0]] } },
    { name: 'Two zeros, one of them goes', in: { factors: [2, 0, 3, 0, -4], calls: [['set', 1, 5], ['sign', 0, 4], ['sign', 0, 2], ['set', 3, 5], ['sign', 0, 4]] } },
    { name: 'A new number of the same kind', in: { factors: [3, -3, 3, -3], calls: [['set', 1, -900], ['set', 2, 1], ['sign', 0, 3], ['sign', 1, 2]] } },
    { name: 'A minus next to a zero', in: { factors: [1, 1, 0, 1], calls: [['set', 3, -1], ['sign', 0, 3], ['sign', 3, 3], ['set', 2, 1], ['sign', 0, 3]] } },
    { name: 'Zeros on both sides of the range', in: { factors: [0, -2, 5, 0], calls: [['sign', 1, 2], ['sign', 0, 2], ['sign', 1, 3]] } },
    { name: 'Only minus signs, all ranges', in: { factors: [-1, -1, -1, -1, -1], calls: range(0, 5).flatMap((a) => range(a, 5).map((b) => ['sign', a, b])) } },
    { name: 'A product no number can hold', in: { factors: range(0, 120).map((i) => (i % 40 ? 1000 : -1000)), calls: [['sign', 0, 119], ['sign', 1, 119], ['set', 60, 0], ['sign', 0, 119]] } },
    { name: 'A single 0', in: { factors: [0], calls: [['sign', 0, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const large = n > 8, top = large ? 1000 : 9, zero = large ? 2 / n : 0.12, factor = () => (r.chance(zero) ? 0 : r.int(1, top) * (r.chance(0.5) ? 1 : -1))
    return {
      factors: r.list(n, factor),
      calls: r.list(large ? n : r.int(1, 7), () => { if (r.chance(0.4)) return ['set', r.int(0, n - 1), factor()]; const a = r.int(0, n - 1); return ['sign', a, r.int(a, n - 1)] }),
    }
  },
  worst: (n) => ({ factors: range(0, n).map((i) => (i % 3 ? 7 : -7)), calls: range(0, n).map((i) => (i % 2 ? ['set', 0, i % 4 === 1 ? 5 : -5] : ['sign', 0, n - 1])) }),

  approaches: [
    {
      id: 'follow-the-wave',
      name: 'Follow the wave through the range',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: a new box is written down in one step, but a question may lead through all n boxes.',
      idea: [
        'Do not multiply. Begin with an upright wave, written as +. At a negative factor turn it round, at a positive one leave it as it is.',
        'At a 0 stop at once. The wave is silent and stays so.',
      ],
      right: 'The sign of a product depends on the signs of its factors and not on their size. A negative factor changes it to the opposite, a positive one never does, and one factor of 0 makes the whole product 0. So the sign carried along is that of the product up to the current box.',
      use: 'For few questions or short ranges. It needs no preparation and no number ever gets large.',
      views: { factors: FACTORS },
      *steps({ factors: given, calls }) {
        const factors = [...given], out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, factors: { cells: factors, tone, span: span ? { range: span } : {}, at: i === undefined ? {} : { i } } })
        yield draw('begin', 'Keep the factors. Only their signs will matter.', { sign: 'none' })
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = factors[a]
            factors[a] = b
            out.push(null)
            yield draw('set', `set ${a} ${neg(b)}: box ${a} had the factor ${neg(old)}, now it has ${neg(b)}.`, { sign: 'none' }, { now: [a] })
            continue
          }
          let sign = 1, i = a
          for (; i <= b; i++) {
            const x = factors[i], start = i === a ? `sign ${a} ${b}: begin with an upright wave. ` : '', done = { good: range(a, i) }
            if (x === 0) { sign = 0; yield draw('zero', `${start}Box ${i} has the factor 0. The wave is silent, no later box can bring it back. The answer is 0.`, { sign: '0' }, { ...done, bad: [i] }, [a, b], i); break }
            if (x < 0) sign = -sign
            yield draw(x < 0 ? 'turn' : 'look', `${start}${x < 0 ? `${neg(x)} is negative and turns the wave: it is ${wave(sign)} now.` : x === 1 ? '1 is positive and changes nothing.' : `${x} is positive. The wave gets louder, but it is not turned.`}`, { sign: mark(sign) }, { ...done, now: [i] }, [a, b], i)
          }
          out.push(sign)
          if (sign) yield draw('answer', `Out of box ${b} it comes ${wave(sign)}. The answer is ${neg(sign)}.`, { sign: mark(sign) }, { good: range(a, b + 1) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class SignalChain:
    def __init__(self, factors):
        self.factors = list(factors)          #@ begin

    def set(self, i, factor):
        self.factors[i] = factor              #@ set

    def sign(self, first, last):
        sign = 1
        for i in range(first, last + 1):      #@ look
            if self.factors[i] == 0:
                return 0                      #@ zero
            if self.factors[i] < 0:
                sign = -sign                  #@ turn
        return sign                           #@ answer
`,
        js: `
class SignalChain {
  constructor(factors) {
    this.factors = [...factors];              //@ begin
  }
  set(i, factor) {
    this.factors[i] = factor;                 //@ set
  }
  sign(first, last) {
    let sign = 1;
    for (let i = first; i <= last; i++) {     //@ look
      if (this.factors[i] === 0) return 0;    //@ zero
      if (this.factors[i] < 0) sign = -sign;  //@ turn
    }
    return sign;                              //@ answer
  }
}
`,
        java: `
class SignalChain {
  private final int[] factors;

  SignalChain(int[] factors) {
    this.factors = factors.clone();           //@ begin
  }

  void set(int i, int factor) {
    factors[i] = factor;                      //@ set
  }

  int sign(int first, int last) {
    int sign = 1;
    for (int i = first; i <= last; i++) {     //@ look
      if (factors[i] == 0) return 0;          //@ zero
      if (factors[i] < 0) sign = -sign;       //@ turn
    }
    return sign;                              //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SignalChain {
  vector<int> factors;

 public:
  SignalChain(const vector<int>& factors) : factors(factors) {}   //@ begin

  void set(int i, int factor) {
    factors[i] = factor;                      //@ set
  }

  int sign(int first, int last) {
    int sign = 1;
    for (int i = first; i <= last; i++) {     //@ look
      if (factors[i] == 0) return 0;          //@ zero
      if (factors[i] < 0) sign = -sign;       //@ turn
    }
    return sign;                              //@ answer
  }
};
`,
      },
    },
    {
      id: 'count-minus-signs-and-zeros',
      name: 'Count minus signs and zeros from the left',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'A question now takes four numbers out of two lists. But a new box can change all counts behind it, so q changes at the front still cost n steps each.',
      idea: [
        'Two facts are enough: is there a 0 in the range, and is the number of its minus signs even or odd?',
        'Both are counts, and counts can be subtracted. For every place write down how many minus signs and how many zeros stand before it. Then what lies in the range is the count at its end minus the count at its beginning.',
        'After a change count again from the changed box on.',
      ],
      right: 'Everything before `last + 1` is everything before `first` and the range itself. So the difference counts exactly the range. Two turns bring the wave back, which leaves only the question whether one turn remains. With products of all numbers from the left the same trick fails: after a 0 you would have to divide by 0.',
      use: 'When the boxes never change, or hardly ever. Then each question is answered at once.',
      views: { factors: FACTORS, minus: { type: 'row', label: 'minus signs before each place' }, zeros: { type: 'row', label: 'zeros before each place' } },
      *steps({ factors: given, calls }) {
        const factors = [...given], n = factors.length, out = [], minus = Array(n + 1).fill(0), zeros = Array(n + 1).fill(0)
        const count = (i) => { for (; i < n; i++) { minus[i + 1] = minus[i] + (factors[i] < 0 ? 1 : 0); zeros[i + 1] = zeros[i] + (factors[i] === 0 ? 1 : 0) } }
        const draw = (at, say, vars, f = {}, m = {}, z = {}, span) => ({ at, say, vars, factors: { cells: factors, tone: f, span: span ? { range: span } : {} }, minus: { cells: minus, tone: m }, zeros: { cells: zeros, tone: z } })
        count(0)
        yield draw('count', `Go through once and count. Before place ${n}, which is behind the last box, stand ${minus[n]} minus sign${minus[n] === 1 ? '' : 's'} and ${zeros[n]} zero${zeros[n] === 1 ? '' : 's'}.`, {}, {}, { now: [n] }, { now: [n] })
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const m = [...minus], z = [...zeros], old = factors[a]
            factors[a] = b
            out.push(null)
            count(a)
            const changed = (now, was) => range(0, n + 1).filter((i) => now[i] !== was[i]), cm = changed(minus, m), cz = changed(zeros, z)
            yield draw(['set', 'count'], `set ${a} ${neg(b)}: ${neg(old)} becomes ${neg(b)}. Count again from here on. ${cm.length || cz.length ? `The orange counts behind it have changed.` : 'All counts stay, for the sign is the same.'}`, {}, { now: [a] }, { now: cm }, { now: cz })
            continue
          }
          const none = zeros[b + 1] - zeros[a], turns = minus[b + 1] - minus[a], ends = { pair: [a, b + 1] }
          if (none) {
            out.push(0)
            yield draw('zero', `sign ${a} ${b}: ${zeros[b + 1]} zeros before place ${b + 1}, ${zeros[a]} before place ${a}. So there is a 0 in the range, and the answer is 0.`.replace(/\b1 zeros/, '1 zero'), { zeros: none }, { bad: range(a, b + 1).filter((i) => factors[i] === 0) }, {}, ends, [a, b])
            continue
          }
          yield draw('turns', `sign ${a} ${b}: no 0 in the range. Minus signs before place ${b + 1}: ${minus[b + 1]}, before place ${a}: ${minus[a]}. So ${turns} of them ${turns === 1 ? 'is' : 'are'} in the range.`, { turns }, { now: range(a, b + 1).filter((i) => factors[i] < 0) }, ends, ends, [a, b])
          const sign = turns % 2 ? -1 : 1
          out.push(sign)
          yield draw('answer', `${turns} is ${turns % 2 ? 'odd: one turn is left over' : turns ? 'even: every turn is taken back by another one' : 'even: nothing turns the wave'}. It comes out ${wave(sign)}, the answer is ${neg(sign)}.`, { turns }, { good: range(a, b + 1) }, ends, {}, [a, b])
        }
        return out
      },
      code: {
        python: `
class SignalChain:
    def __init__(self, factors):
        self.factors = list(factors)
        self.minus = [0] * (len(factors) + 1)
        self.zeros = [0] * (len(factors) + 1)
        self.count(0)

    def count(self, start):
        for i in range(start, len(self.factors)):
            self.minus[i + 1] = self.minus[i] + (self.factors[i] < 0)    #@ count
            self.zeros[i + 1] = self.zeros[i] + (self.factors[i] == 0)   #@ count

    def set(self, i, factor):
        self.factors[i] = factor              #@ set
        self.count(i)

    def sign(self, first, last):
        if self.zeros[last + 1] > self.zeros[first]:
            return 0                          #@ zero
        turns = self.minus[last + 1] - self.minus[first]   #@ turns
        return 1 if turns % 2 == 0 else -1    #@ answer
`,
        js: `
class SignalChain {
  constructor(factors) {
    this.factors = [...factors];
    this.minus = Array(factors.length + 1).fill(0);
    this.zeros = Array(factors.length + 1).fill(0);
    this.count(0);
  }
  count(start) {
    const { factors, minus, zeros } = this;
    for (let i = start; i < factors.length; i++) {
      minus[i + 1] = minus[i] + (factors[i] < 0 ? 1 : 0);     //@ count
      zeros[i + 1] = zeros[i] + (factors[i] === 0 ? 1 : 0);   //@ count
    }
  }
  set(i, factor) {
    this.factors[i] = factor;                 //@ set
    this.count(i);
  }
  sign(first, last) {
    if (this.zeros[last + 1] > this.zeros[first]) return 0;   //@ zero
    const turns = this.minus[last + 1] - this.minus[first];   //@ turns
    return turns % 2 === 0 ? 1 : -1;          //@ answer
  }
}
`,
        java: `
class SignalChain {
  private final int[] factors, minus, zeros;

  SignalChain(int[] factors) {
    this.factors = factors.clone();
    minus = new int[factors.length + 1];
    zeros = new int[factors.length + 1];
    count(0);
  }

  private void count(int start) {
    for (int i = start; i < factors.length; i++) {
      minus[i + 1] = minus[i] + (factors[i] < 0 ? 1 : 0);    //@ count
      zeros[i + 1] = zeros[i] + (factors[i] == 0 ? 1 : 0);   //@ count
    }
  }

  void set(int i, int factor) {
    factors[i] = factor;                      //@ set
    count(i);
  }

  int sign(int first, int last) {
    if (zeros[last + 1] > zeros[first]) return 0;   //@ zero
    int turns = minus[last + 1] - minus[first];     //@ turns
    return turns % 2 == 0 ? 1 : -1;           //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SignalChain {
  vector<int> factors, minus, zeros;

  void count(int start) {
    for (int i = start; i < (int)factors.size(); i++) {
      minus[i + 1] = minus[i] + (factors[i] < 0 ? 1 : 0);    //@ count
      zeros[i + 1] = zeros[i] + (factors[i] == 0 ? 1 : 0);   //@ count
    }
  }

 public:
  SignalChain(const vector<int>& factors)
      : factors(factors), minus(factors.size() + 1), zeros(factors.size() + 1) {
    count(0);
  }

  void set(int i, int factor) {
    factors[i] = factor;                      //@ set
    count(i);
  }

  int sign(int first, int last) {
    if (zeros[last + 1] > zeros[first]) return 0;   //@ zero
    int turns = minus[last + 1] - minus[first];     //@ turns
    return turns % 2 == 0 ? 1 : -1;           //@ answer
  }
};
`,
      },
    },
    {
      id: 'signs-of-parts',
      name: 'Keep the sign of each part in a tree',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'A question takes at most two parts per level, and 50,000 boxes make 17 levels. A change climbs one level per step and often stops early.',
      idea: [
        'Join two neighbouring boxes to a part, two such parts to a larger one, and so on. Each part keeps one of three signs: +, − or 0. It is the product of the two signs below it.',
        'For a question begin with single boxes at both ends of the range and climb. A box or part is taken on its own if the part above it would stick out of the range. In between the larger parts do the work.',
        'A new box gives its place a new sign, and the parts above follow. As soon as one of them keeps its sign, stop: from there on up nothing can be different.',
      ],
      right: 'The sign of a product is the product of the signs, in whatever groups you multiply. So each part is right if its two halves are right. A part only looks at these two signs. If a change leaves its sign as it was, the parts above get the same input as before and give the same result.',
      use: 'When questions and new boxes come in turns. The same tree does it for every rule by which two pieces can be joined to one. If their order counts, collect the parts from the left and from the right end separately and join the two at the end.',
      views: { factors: FACTORS, parts: { type: 'intervals', label: 'sign of each part' } },
      *steps({ factors: given, calls }) {
        const factors = [...given], n = factors.length, out = []
        let size = 1
        while (size < n) size *= 2
        const cells = Array(2 * size).fill(1), levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i)
        const name = (i) => boxes(start(i), start(i) + wide(i) - 1), all = range(1, 2 * size), spare = all.filter((i) => start(i) >= n)
        factors.forEach((x, i) => { cells[size + i] = Math.sign(x) })
        for (let i = size - 1; i > 0; i--) cells[i] = cells[2 * i] * cells[2 * i + 1]
        const draw = (at, say, vars, tone = {}, span, f = {}) => {
          const taken = new Set(Object.values(tone).flat())
          return { at, say, vars, factors: { cells: factors, tone: f, span: span ? { range: span } : {} }, parts: { bars: all.map((i) => [start(i), start(i) + wide(i), start(i) < n ? mark(cells[i]) : '']), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ gone: spare.filter((i) => !taken.has(i)), ...tone }).map(([t, list]) => [t, list.map((i) => i - 1)])), at: span ? { begins: span[0], ends: span[1] + 1 } : {} } }
        }
        yield draw('build', `Below stands the sign of each box. Every part above multiplies the two signs under it${size > n ? ', and empty places count as +' : ''}.`, { sign: 'none' }, { good: range(1, size) })
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = size + a, sign = Math.sign(b), head = `set ${a} ${neg(b)}: `
            const old = factors[a]
            factors[a] = b
            out.push(null)
            if (cells[i] === sign) { yield draw('same', `${head}box ${a} goes from ${neg(old)} to ${neg(b)}, the sign is still ${mark(sign)}. So no part above can change. Done.`, { sign: mark(sign) }, { kept: [i] }, undefined, { now: [a] }); continue }
            while (i > 0 && cells[i] !== sign) {
              const was = cells[i]
              cells[i] = sign
              yield draw('turn', i >= size ? `${head}the sign of box ${a} changes from ${mark(was)} to ${mark(sign)}. Look at the parts above it.` : `${big(name(i))}: ${mark(cells[2 * i])} times ${mark(cells[2 * i + 1])} is ${mark(sign)}, no longer ${mark(was)}. ${i === 1 ? 'That was the top.' : 'Go on upwards.'}`, { sign: mark(sign) }, { now: [i], ...(i < size && { pair: [2 * i, 2 * i + 1] }) }, undefined, { now: [a] })
              i >>= 1
              sign = cells[2 * i] * cells[2 * i + 1]
            }
            if (i > 0) yield draw('same', `${big(name(i))}: ${mark(cells[2 * i])} times ${mark(cells[2 * i + 1])} is ${mark(sign)}, as before. The parts above notice nothing, so stop here.`, { sign: mark(sign) }, { kept: [i], pair: [2 * i, 2 * i + 1] }, undefined, { now: [a] })
            continue
          }
          let sign = 1, lo = a + size, hi = b + size + 1, head = `sign ${a} ${b}: `
          const used = []
          while (lo < hi) {
            const steps = []
            if (lo % 2) { steps.push(['left', lo]); lo++ }
            if (hi % 2) { hi--; steps.push(['right', hi]) }
            for (const [side, i] of steps) {
              const before = sign
              sign *= cells[i]
              const alone = i === 1 ? 'is all there is' : `${wide(i) > 1 ? 'fit' : 'fits'}, but the part above would ${side === 'left' ? 'begin too early' : 'reach too far'}`
              yield draw(side, `${head}${head ? name(i) : big(name(i))} ${alone}. Take ${wide(i) > 1 ? 'their' : 'its'} ${mark(cells[i])}${used.length ? `: ${mark(before)} times ${mark(cells[i])} is ${mark(sign)}` : ''}.`, { sign: mark(sign) }, { good: [...used], now: [i] }, [a, b])
              used.push(i)
              head = ''
            }
            lo /= 2
            hi /= 2
          }
          sign = sign || 0
          out.push(sign)
          yield draw('answer', `${used.length === 1 ? 'This one part covers' : `These ${used.length} parts cover`} the range. The wave comes out ${wave(sign)}, the answer is ${neg(sign)}.`, { sign: mark(sign) }, { good: used }, [a, b])
        }
        return out
      },
      code: {
        python: `
def sign_of(x):
    return (x > 0) - (x < 0)


class SignalChain:
    def __init__(self, factors):
        self.size = 1
        while self.size < len(factors):
            self.size *= 2
        self.cells = [1] * (2 * self.size)
        for i, x in enumerate(factors):
            self.cells[self.size + i] = sign_of(x)
        for i in range(self.size - 1, 0, -1):
            self.cells[i] = self.cells[2 * i] * self.cells[2 * i + 1]   #@ build

    def set(self, i, factor):
        i, sign = i + self.size, sign_of(factor)
        while i > 0 and self.cells[i] != sign:      #@ same
            self.cells[i] = sign                    #@ turn
            i //= 2
            sign = self.cells[2 * i] * self.cells[2 * i + 1]

    def sign(self, first, last):
        sign, lo, hi = 1, first + self.size, last + self.size + 1
        while lo < hi:
            if lo % 2 == 1:
                sign *= self.cells[lo]              #@ left
                lo += 1
            if hi % 2 == 1:
                hi -= 1
                sign *= self.cells[hi]              #@ right
            lo, hi = lo // 2, hi // 2
        return sign                                 #@ answer
`,
        js: `
class SignalChain {
  constructor(factors) {
    this.size = 1;
    while (this.size < factors.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(1);
    factors.forEach((x, i) => { this.cells[this.size + i] = Math.sign(x); });
    for (let i = this.size - 1; i > 0; i--) {
      this.cells[i] = this.cells[2 * i] * this.cells[2 * i + 1];   //@ build
    }
  }
  set(i, factor) {
    let sign = Math.sign(factor);
    i += this.size;
    while (i > 0 && this.cells[i] !== sign) {       //@ same
      this.cells[i] = sign;                         //@ turn
      i >>= 1;
      sign = this.cells[2 * i] * this.cells[2 * i + 1];
    }
  }
  sign(first, last) {
    let sign = 1, lo = first + this.size, hi = last + this.size + 1;
    while (lo < hi) {
      if (lo % 2 === 1) sign *= this.cells[lo++];   //@ left
      if (hi % 2 === 1) sign *= this.cells[--hi];   //@ right
      lo >>= 1;
      hi >>= 1;
    }
    return sign || 0;                               //@ answer
  }
}
`,
        java: `
class SignalChain {
  private final int size;
  private final int[] cells;

  SignalChain(int[] factors) {
    int width = 1;
    while (width < factors.length) width *= 2;
    size = width;
    cells = new int[2 * size];
    for (int i = 0; i < size; i++) {
      cells[size + i] = i < factors.length ? Integer.signum(factors[i]) : 1;
    }
    for (int i = size - 1; i > 0; i--) cells[i] = cells[2 * i] * cells[2 * i + 1];   //@ build
  }

  void set(int i, int factor) {
    int sign = Integer.signum(factor);
    i += size;
    while (i > 0 && cells[i] != sign) {             //@ same
      cells[i] = sign;                              //@ turn
      i /= 2;
      sign = cells[2 * i] * cells[2 * i + 1];
    }
  }

  int sign(int first, int last) {
    int sign = 1, lo = first + size, hi = last + size + 1;
    while (lo < hi) {
      if (lo % 2 == 1) sign *= cells[lo++];         //@ left
      if (hi % 2 == 1) sign *= cells[--hi];         //@ right
      lo /= 2;
      hi /= 2;
    }
    return sign;                                    //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class SignalChain {
  int size = 1;
  vector<int> cells;

  static int signOf(int x) { return (x > 0) - (x < 0); }

 public:
  SignalChain(const vector<int>& factors) {
    while (size < (int)factors.size()) size *= 2;
    cells.assign(2 * size, 1);
    for (int i = 0; i < (int)factors.size(); i++) cells[size + i] = signOf(factors[i]);
    for (int i = size - 1; i > 0; i--) cells[i] = cells[2 * i] * cells[2 * i + 1];   //@ build
  }

  void set(int i, int factor) {
    int sign = signOf(factor);
    i += size;
    while (i > 0 && cells[i] != sign) {             //@ same
      cells[i] = sign;                              //@ turn
      i /= 2;
      sign = cells[2 * i] * cells[2 * i + 1];
    }
  }

  int sign(int first, int last) {
    int sign = 1, lo = first + size, hi = last + size + 1;
    while (lo < hi) {
      if (lo % 2 == 1) sign *= cells[lo++];         //@ left
      if (hi % 2 == 1) sign *= cells[--hi];         //@ right
      lo /= 2;
      hi /= 2;
    }
    return sign;                                    //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Multiplies the factors with 32 bits',
      js: `
class SignalChain {
  constructor(factors) { this.factors = [...factors]; }
  set(i, factor) { this.factors[i] = factor; }
  sign(first, last) {
    let product = 1;
    for (let i = first; i <= last; i++) product = Math.imul(product, this.factors[i]);
    return Math.sign(product);
  }
}
`,
    },
    {
      name: 'Takes one minus sign as enough',
      js: `
class SignalChain {
  constructor(factors) { this.factors = [...factors]; }
  set(i, factor) { this.factors[i] = factor; }
  sign(first, last) {
    const part = this.factors.slice(first, last + 1);
    return part.includes(0) ? 0 : part.some((x) => x < 0) ? -1 : 1;
  }
}
`,
    },
    {
      name: 'Forgets what a zero does',
      js: `
class SignalChain {
  constructor(factors) { this.factors = [...factors]; }
  set(i, factor) { this.factors[i] = factor; }
  sign(first, last) {
    return this.factors.slice(first, last + 1).filter((x) => x < 0).length % 2 ? -1 : 1;
  }
}
`,
    },
    {
      name: 'Divides two products that begin at the left',
      js: `
class SignalChain {
  constructor(factors) { this.factors = [...factors]; }
  set(i, factor) { this.factors[i] = factor; }
  sign(first, last) {
    const upTo = (end) => this.factors.slice(0, end).reduce((sign, x) => sign * Math.sign(x), 1);
    return upTo(last + 1) / upTo(first) || 0;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Multiplying after all', text: 'The product of four factors can already be too large for 32 bits. Then it wraps around, and its sign is a matter of luck. Carry only the sign.', wrong: 'Multiplies the factors with 32 bits', shows: { factors: [500, 100, 300, 200], calls: [['sign', 0, 3]] } },
    { title: 'Looking for one minus sign', text: 'One negative factor is not the same as a negative product. A second one turns the wave back. Only an odd number of them leaves it upside down.', wrong: 'Takes one minus sign as enough', shows: { factors: [-2, -3], calls: [['sign', 0, 1]] } },
    { title: 'Forgetting the zero', text: 'Zero has no sign. If you only count minus signs, a range with a 0 gets 1 or -1, although nothing comes out of it.', wrong: 'Forgets what a zero does', shows: { factors: [3, 0], calls: [['sign', 0, 1]] } },
    { title: 'Dividing by what lies before the range', text: 'With sums you may subtract the beginning. With products you would have to divide by it, and a 0 in front of the range makes that impossible. The counts of minus signs and zeros can be subtracted.', wrong: 'Divides two products that begin at the left', shows: { factors: [0, 5], calls: [['sign', 1, 1]] } },
    { title: 'Stopping too early after a change', text: 'You may stop climbing when a part keeps its sign, not when it has become 0. A new 0 goes all the way up to the top unless there was a 0 already.' },
  ],
  questions: [
    { q: 'Does a Fenwick tree work here too?', a: 'Yes, two of them: one counts the minus signs, the other the zeros. A change of a box adds or takes away 1 in one or both, and a question subtracts two beginnings in each. That is the second approach with quick changes.' },
    { q: 'What if the product itself is wanted?', a: 'Then you usually get it as a remainder, for example modulo 1,000,000,007. The tree stays the same, each part keeps the remainder of its product. The sign can no longer be seen in it, so keep both if you need both.' },
    { q: 'Why does the tree take single parts at the ends first?', a: 'A part with an odd number is the right half of the one above it. If the range begins there, the larger part would bring in a box too many. At the other end it is the left half that must be taken alone.' },
    { q: 'Why are minus one, zero and one enough?', a: 'Multiplying any two of these three gives one of them again. So a part never needs a larger number, however many boxes it stands for.' },
    { q: 'How can I tell where the first zero is?', a: 'Go down in the tree: if the left half has the sign 0, the first zero is in there, otherwise in the right half. The page about the first place with a large enough value shows such a way down.' },
  ],
  related: ['winner-after-one-change', 'range-sums-while-values-change', 'common-divisor-of-a-range', 'parts-of-a-segment-tree-for-a-range'],
}
