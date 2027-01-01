const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sectionsIn = (a, b) => (a === b ? `section ${a}` : `sections ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const num = (x) => `${x}`.replace('-', '−')
const plus = (a, b) => `${num(a)} ${b < 0 ? '−' : '+'} ${Math.abs(b)}`
const CHARGES = { type: 'row', label: 'charge won or lost in each section' }

export default {
  rank: 616,
  title: 'Best stretch inside a range',
  known: ['maximum subarray sum queries', 'segment tree'],
  also: ['maximum sum segment in a range', 'dynamic maximum subarray', 'max sum subsegment query'],
  level: 'hard',
  sections: ['design'],
  tags: ['segment tree', 'divide and conquer', 'design'],
  topics: ['segment-trees', 'divide-conquer'],
  about: 'Find the run of neighbours with the largest sum between two places of a list, while single numbers change.',

  task: [
    'An electric bus drives over a pass. `charges[i]` says how much its battery wins in section `i` of the line. Downhill the number is positive, uphill it is negative. Wind and load change these numbers from day to day.',
    'Write a class `BusLine` that starts with the list `charges`. `set(i, charge)` gives section `i` a new number. `gain(first, last)` looks at the sections `first` to `last`, both included. It chooses one or more of them that follow each other without a gap, and returns the largest sum such a stretch can have. The first section is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'BusLine',
    takes: {
      charges: { type: 'int[]', label: 'Charge of each section', min: -1000, max: 1000, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -1000, max: 49999, least: 1, upTo: 20000, most: 8 },
    },
    does: { set: { takes: { i: 'int', charge: 'int' } }, gain: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ charges, calls }) {
      for (const [verb, a, b] of calls) {
        if (a < 0 || a >= charges.length || (verb === 'gain' && b >= charges.length)) return `Calls: the sections go from 0 to ${charges.length - 1}.`
        if (verb === 'gain' && a > b) return `Calls: gain ${a} ${b} ends before it begins.`
        if (verb === 'set' && b > 1000) return 'Calls: a charge goes from -1000 to 1000.'
      }
      return undefined
    },
  },
  examples: [
    { in: { charges: [2, -4, 3, -1, 5, -6, 4, 2], calls: [['gain', 0, 7], ['gain', 3, 7], ['set', 5, -1], ['gain', 1, 6], ['gain', 5, 5]] }, out: [7, 6, null, 10, -1], why: 'First 3 − 1 + 5 = 7. From section 3 on the 4 + 2 = 6 is better than the 5 alone. With only 1 lost in section 5 it pays to go on: 3 − 1 + 5 − 1 + 4 = 10. A single section has no choice.' },
    { in: { charges: [-5, -2, -9], calls: [['gain', 0, 2], ['gain', 2, 2], ['set', 0, 0], ['gain', 0, 1]] }, out: [-2, -9, null, 0], why: 'One section has to be chosen, also when all of them cost charge.' },
    { in: { charges: [6, -1, 6], calls: [['gain', 0, 2], ['set', 1, -7], ['gain', 0, 2]] }, out: [11, null, 6], why: 'A loss of 1 between two wins is worth it, a loss of 7 is not.' },
  ],
  limits: [
    { is: '1 to 50,000 sections' },
    { is: '1 to 20,000 calls', so: 'Going through the range for each question can take a billion steps.' },
    { is: 'Each charge between -1,000 and 1,000', so: 'No sum goes beyond 50 million, so 32 bits are enough.' },
  ],
  hints: [
    'Cut the range in two halves. The best stretch lies in the left one, or in the right one, or it crosses the border. What do you have to know about each half for the third case?',
    'So each half stores three numbers: its best stretch, the best one that begins at its left border, and the best one that ends at its right border. Put two halves together and work out all three again. For which one is something missing?',
    'The best stretch from the left border may take the whole left half and go on into the right one. What does the whole left half bring? That is the fourth number.',
  ],
  asks: {
    views: { charges: CHARGES },
    *steps({ charges }) {
      const later = charges.map((x, i) => (i === 5 ? -1 : x))
      const draw = (say, cells, tone = {}, span, vars = {}) => ({ say, vars, charges: { cells, tone, span: span ? { asked: span } : {} } })
      yield draw('Eight sections of the line. Some win charge, some cost charge.', charges)
      yield draw('gain 0 7: 3 − 1 + 5 = 7. The small loss in the middle is worth it, because it connects two wins.', charges, { good: [2, 3, 4] }, [0, 7], { answer: 7 })
      yield draw('gain 3 7: now the 3 lies outside. Of the sections 3 to 7 the last two are best: 4 + 2 = 6.', charges, { good: [6, 7], bad: [2] }, [3, 7], { answer: 6 })
      yield draw('set 5 −1: section 5 costs only 1 now. The two wins beside it can be connected.', later, { now: [5] })
      yield draw('gain 1 6: 3 − 1 + 5 − 1 + 4 = 10. The best stretch may fill nearly the whole range.', later, { good: range(2, 7) }, [1, 6], { answer: 10 })
      yield draw('gain 5 5: only one section is allowed, and one has to be chosen. The answer is −1.', later, { good: [5] }, [5, 5], { answer: -1 })
    },
  },
  cases: [
    { name: 'One section', in: { charges: [4], calls: [['gain', 0, 0], ['set', 0, -3], ['gain', 0, 0]] } },
    { name: 'Uphill everywhere', in: { charges: [-3, -1, -4, -1, -5], calls: [['gain', 0, 4], ['gain', 2, 4], ['gain', 4, 4], ['set', 2, -1], ['gain', 1, 3]] } },
    { name: 'Everything is won', in: { charges: [1, 2, 3, 4, 5, 6, 7], calls: [['gain', 0, 6], ['gain', 1, 5], ['gain', 2, 2]] } },
    { name: 'Through a whole part', in: { charges: [-9, 4, 1, 1, 1, 1, 4, -9], calls: [['gain', 0, 7], ['set', 3, -2], ['gain', 0, 7], ['set', 4, -8], ['gain', 0, 7]] } },
    { name: 'The order of the parts matters', in: { charges: [5, -9, 1, 1, -9, 6, -20, 7], calls: [['gain', 1, 5], ['gain', 0, 6], ['gain', 2, 7], ['gain', 1, 4]] } },
    { name: 'All ranges of five sections', in: { charges: [3, -2, 4, -7, 5], calls: range(0, 5).flatMap((a) => range(a, 5).map((b) => ['gain', a, b])) } },
    { name: 'A part that costs too much to cross', in: { charges: [0, 0, 0, 5, 3, -9, -9, 3, 4], calls: [['gain', 0, 8], ['gain', 4, 8], ['set', 5, 1], ['set', 6, 1], ['gain', 0, 8]] } },
    { name: 'Zeros between losses', in: { charges: [-2, 0, -2, 0, 0, -2], calls: [['gain', 0, 5], ['gain', 0, 0], ['gain', 2, 5]] } },
    { name: 'Largest numbers', in: { charges: [1000, 1000, -1000, 1000, 1000], calls: [['gain', 0, 4], ['set', 2, 1000], ['gain', 0, 4], ['set', 2, -1000], ['gain', 1, 3]] } },
    { name: 'A single section that costs', in: { charges: [-5], calls: [['gain', 0, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const large = n > 8, top = large ? 1000 : 9
    return {
      charges: r.ints(n, -top, top),
      calls: r.list(large ? Math.min(n, 20000) : r.int(1, 7), () => { const a = r.int(0, n - 1); return r.chance(0.35) ? ['set', a, r.int(-top, top)] : ['gain', a, r.int(a, n - 1)] }),
    }
  },
  worst: (n) => ({ charges: range(0, n).map((i) => (i % 3 === 1 ? -900 : 800)), calls: range(0, Math.min(n, 20000)).map((i) => (i % 2 ? ['set', (i * 7) % n, i % 900] : ['gain', Math.min(1, n - 1), Math.max(Math.min(1, n - 1), n - 2)])) }),

  approaches: [
    {
      id: 'one-walk-for-each-question',
      name: 'One walk for each question',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: a change is one step, but a question goes through its whole range, and that can be all n sections.',
      idea: [
        'Walk through the range and carry one number: the best sum of a stretch that ends right here. It is either the new section alone, or the new section added to the best one that ended just before.',
        'The largest value this number ever has is the answer.',
      ],
      right: 'Every stretch ends somewhere. For each place the walk knows the best stretch that ends there, because a stretch with more than one section consists of the last section and a stretch that ends one place earlier. So the best of all these is the best of all stretches.',
      use: 'For one question, or for short ranges. It gets by with two numbers, but nothing is kept for the next question.',
      views: { charges: CHARGES },
      *steps({ charges: given, calls }) {
        const charges = [...given], out = []
        const draw = (at, say, vars, tone = {}, span, i) => ({ at, say, vars, charges: { cells: charges, tone, span: span ? { asked: span } : {}, at: i === undefined ? {} : { i } } })
        yield draw('begin', 'Keep the charge of each section.', {})
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = charges[a]
            charges[a] = b
            out.push(null)
            yield draw('set', `set ${a} ${num(b)}: section ${a} goes from ${num(old)} to ${num(b)}.`, {}, { now: [a] })
            continue
          }
          let here = charges[a], best = here, start = a, where = [a, a]
          yield draw('first', `gain ${a} ${b}: begin with section ${a} alone, ${num(here)}. It is also the best so far.`, { here, best }, { now: [a] }, [a, b], a)
          for (let i = a + 1; i <= b; i++) {
            const x = charges[i], alone = here < 0, before = here
            here = alone ? x : here + x
            if (alone) start = i
            const more = here > best
            if (more) { best = here; where = [start, i] }
            yield draw(alone ? 'alone' : 'along', `${alone ? `What came before makes ${num(before)}, that only pulls down. Begin again with ${num(x)}.` : `Go on: ${plus(before, x)} = ${num(here)}.`} ${more ? 'That is the best so far.' : `The best stays ${num(best)}.`}`, { here, best }, { pair: range(start, i), now: [i], gone: range(a, start) }, [a, b], i)
          }
          out.push(best)
          yield draw('answer', `The range ends here. The best stretch has ${num(best)}.`, { best }, { good: range(where[0], where[1] + 1) }, [a, b])
        }
        return out
      },
      code: {
        python: `
class BusLine:
    def __init__(self, charges):
        self.charges = list(charges)          #@ begin

    def set(self, i, charge):
        self.charges[i] = charge              #@ set

    def gain(self, first, last):
        here = best = self.charges[first]     #@ first
        for x in self.charges[first + 1:last + 1]:
            if here < 0:
                here = x                      #@ alone
            else:
                here += x                     #@ along
            if here > best:
                best = here
        return best                           #@ answer
`,
        js: `
class BusLine {
  constructor(charges) {
    this.charges = [...charges];              //@ begin
  }
  set(i, charge) {
    this.charges[i] = charge;                 //@ set
  }
  gain(first, last) {
    let here = this.charges[first], best = here;   //@ first
    for (let i = first + 1; i <= last; i++) {
      const x = this.charges[i];
      if (here < 0) here = x;                 //@ alone
      else here += x;                         //@ along
      if (here > best) best = here;
    }
    return best;                              //@ answer
  }
}
`,
        java: `
class BusLine {
  private final int[] charges;

  BusLine(int[] charges) {
    this.charges = charges.clone();           //@ begin
  }

  void set(int i, int charge) {
    charges[i] = charge;                      //@ set
  }

  int gain(int first, int last) {
    int here = charges[first], best = here;   //@ first
    for (int i = first + 1; i <= last; i++) {
      int x = charges[i];
      if (here < 0) here = x;                 //@ alone
      else here += x;                         //@ along
      if (here > best) best = here;
    }
    return best;                              //@ answer
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class BusLine {
  vector<int> charges;

 public:
  BusLine(const vector<int>& charges) : charges(charges) {}   //@ begin

  void set(int i, int charge) {
    charges[i] = charge;                      //@ set
  }

  int gain(int first, int last) {
    int here = charges[first], best = here;   //@ first
    for (int i = first + 1; i <= last; i++) {
      int x = charges[i];
      if (here < 0) here = x;                 //@ alone
      else here += x;                         //@ along
      if (here > best) best = here;
    }
    return best;                              //@ answer
  }
};
`,
      },
    },
    {
      id: 'four-numbers-for-each-part',
      name: 'Four numbers for each part',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'Putting two parts together takes a few additions and comparisons. A change does it 16 times for 50,000 sections, a question at most about twice as often.',
      idea: [
        'Can the best stretch of two neighbours be told from what each of them knows about itself? It lies in the left part, in the right part, or it crosses the border. A crossing one consists of the best **back** of the left part and the best **front** of the right part.',
        'So each part needs its best stretch, its best front (it begins at the left border) and its best back (it ends at the right border). But a front can also run through the whole left part and on into the right one. For that the part must know its **sum** as well.',
        'With these four numbers the circle closes: from the four of the left and the four of the right part come the four of both together. A tree keeps them for halves, quarters and so on, and a question puts the parts of its range together from left to right.',
      ],
      right: 'Each of the four numbers of a joined part is the best of all its possibilities. The sum is clear. A front ends in the left part, or it takes the left part as a whole and a front of the right one. For a back it is the other way round. And a stretch lies on one side or crosses the border exactly once. All of that uses only the four numbers of the two halves.',
      use: 'When ranges and numbers change all the time. The way to find it works for other questions too: ask what is missing for the join, and store that as well.',
      views: { parts: { type: 'intervals', label: 'best stretch in each part' }, join: { type: 'grid', label: 'the four numbers of the parts in this step' } },
      *steps({ charges: given, calls }) {
        const n = given.length, out = []
        let size = 1
        while (size < n) size *= 2
        const levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i), end = (i) => Math.min(n, start(i) + wide(i)) - 1
        const name = (i) => sectionsIn(start(i), end(i)), cells = Array(2 * size).fill(null), spare = range(1, 2 * size).filter((i) => start(i) >= n)
        const alone = (x) => ({ sum: x, front: x, back: x, best: x })
        const both = (a, b) => (a && b ? { sum: a.sum + b.sum, front: Math.max(a.front, a.sum + b.front), back: Math.max(b.back, b.sum + a.back), best: Math.max(a.best, b.best, a.back + b.front) } : a ?? b)
        given.forEach((x, i) => { cells[size + i] = alone(x) })
        for (let i = size - 1; i > 0; i--) cells[i] = both(cells[2 * i], cells[2 * i + 1])
        let bottom = levelOf(size), open = 0
        const line = (p) => (p ? [p.sum, p.front, p.back, p.best].map(num) : ['', '', '', ''])
        // `rows` are pairs of a name and four numbers, `open` is a part that is not finished yet
        const draw = (at, say, vars, tone, rows, marked = {}, span) => {
          const taken = new Set(Object.values(tone).flat()), shown = range(1, 2 * size).filter((i) => levelOf(i) >= bottom), place = new Map(shown.map((i, k) => [i, k]))
          return {
            at, say, vars,
            parts: { bars: shown.map((i) => [start(i), start(i) + wide(i), i === open ? '?' : cells[i] ? num(cells[i].best) : '']), row: shown.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: [...spare.filter((i) => !taken.has(i)), ...(tone.gone ?? [])] }).map(([t, l]) => [t, l.filter((i) => place.has(i)).map((i) => place.get(i))])), at: span ? { begins: span[0], ends: span[1] + 1 } : {} },
            join: { rows: rows.map((r) => r[1]), left: rows.map((r) => r[0]), top: ['sum', 'front', 'back', 'best'], tone: marked },
          }
        }
        const joined = (a, b, c) => {
          const over = a.back + b.front, first = `best on the left ${num(a.best)}, on the right ${num(b.best)}, across the border ${plus(a.back, b.front)} = ${num(over)}.`
          return `${first} So the best is ${num(c.best)}.`
        }
        const table = (a, b, c, names = ['left', 'right']) => [[names[0], line(a)], [names[1], line(b)], ['both', line(c)]]
        const lit = { pair: [[0, 3], [1, 3], [0, 2], [1, 1]], now: [[2, 3]] }
        yield draw('leaf', 'A single section is a part too. Sum, front, back and best are all the same number, here for section 0.', {}, { now: [size] }, [['section 0', line(cells[size])]])
        for (let level = levelOf(size) - 1; level >= 0; level--) {
          bottom = level
          const here = range(2 ** level, 2 ** (level + 1)).filter((i) => start(i) < n), full = here.filter((i) => cells[2 * i + 1])
          const i = full.find((j) => { const a = cells[2 * j], b = cells[2 * j + 1]; return a.back + b.front > Math.max(a.best, b.best) }) ?? full[0]
          const a = cells[2 * i], b = cells[2 * i + 1], c = cells[i], tone = { now: [i], pair: [2 * i, 2 * i + 1] }
          if (level > 0) {
            yield draw('best', `Join two at a time. ${big(name(i))}: ${joined(a, b, c)}`, {}, tone, table(a, b, c), lit)
            continue
          }
          const four = (keys) => [['left', line(a)], ['right', line(b)], ['both', ['sum', 'front', 'back', 'best'].map((k) => (keys.includes(k) ? num(c[k]) : ''))]]
          open = i
          yield draw('sum', `Now the two halves of the line. The sum of both: ${plus(a.sum, b.sum)} = ${num(c.sum)}.`, {}, tone, four(['sum']), { pair: [[0, 0], [1, 0]], now: [[2, 0]] })
          yield draw('front', `Front: stay in the left half with ${num(a.front)}, or take all of it and go on, ${plus(a.sum, b.front)} = ${num(a.sum + b.front)}. The larger one is ${num(c.front)}.`, {}, tone, four(['sum', 'front']), { pair: [[0, 1], [0, 0], [1, 1]], now: [[2, 1]] })
          yield draw('back', `Back: stay in the right half with ${num(b.back)}, or take all of it and reach further left, ${plus(b.sum, a.back)} = ${num(b.sum + a.back)}. The larger one is ${num(c.back)}.`, {}, tone, four(['sum', 'front', 'back']), { pair: [[1, 2], [1, 0], [0, 2]], now: [[2, 2]] })
          open = 0
          yield draw('best', big(joined(a, b, c)), {}, tone, table(a, b, c), lit)
        }
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = size + a
            cells[i] = alone(b)
            out.push(null)
            yield draw('set', `set ${a} ${num(b)}: all four numbers of section ${a} are ${num(b)} now.${size > 1 ? ' The parts above it have to be joined again.' : ''}`, {}, { now: [i] }, [[`section ${a}`, line(cells[i])]])
            while (i > 1) {
              i >>= 1
              const l = cells[2 * i], r = cells[2 * i + 1]
              cells[i] = both(l, r)
              yield draw(r ? 'best' : 'up', r ? `${big(name(i))}: ${joined(l, r, cells[i])}` : `${big(name(i))}: there is nothing on the right, so the left part stays as it is.`, {}, { now: [i], pair: [2 * i, ...(r ? [2 * i + 1] : [])] }, table(l, r, cells[i]), r ? lit : {})
            }
            continue
          }
          const cover = []
          for (let x = a + size, y = b + size + 1; x < y; x >>= 1, y >>= 1) { if (x % 2) cover.push(x++); if (y % 2) cover.push(--y) }
          cover.sort((x, y) => start(x) - start(y))
          let far = cells[cover[0]], to = end(cover[0])
          yield draw('part', `gain ${a} ${b}: ${cover.length === 1 ? 'one part is the whole range. Its four numbers are known already.' : `these ${cover.length} parts make up the range. Join them from left to right, beginning with ${name(cover[0])}. The code may group them in another way, with the same result.`}`, {}, { now: [cover[0]], pair: cover.slice(1) }, [['so far', line(far)]], {}, [a, b])
          for (const [k, i] of cover.entries()) {
            if (k === 0) continue
            const next = cells[i], c = both(far, next)
            yield draw('best', `Add ${name(i)}: ${joined(far, next, c)}`, {}, { good: cover.slice(0, k), now: [i], pair: cover.slice(k + 1) }, table(far, next, c, ['so far', 'next']), lit, [a, b])
            far = c
            to = end(i)
          }
          out.push(far.best)
          yield draw('answer', `${big(sectionsIn(a, to))}: the best stretch has ${num(far.best)}. That is the answer.`, { answer: far.best }, { good: cover }, [['range', line(far)]], { good: [[0, 3]] }, [a, b])
        }
        return out
      },
      code: {
        python: `
class BusLine:
    def __init__(self, charges):
        self.size = 1
        while self.size < len(charges):
            self.size *= 2
        self.parts = [None] * (2 * self.size)
        for i, x in enumerate(charges):
            self.parts[self.size + i] = (x, x, x, x)   #@ leaf
        for i in range(self.size - 1, 0, -1):
            self.parts[i] = self.join(self.parts[2 * i], self.parts[2 * i + 1])

    def join(self, a, b):
        if a is None or b is None:
            return a or b                     #@ up
        a_sum, a_front, a_back, a_best = a
        b_sum, b_front, b_back, b_best = b
        return (
            a_sum + b_sum,                    #@ sum
            max(a_front, a_sum + b_front),    #@ front
            max(b_back, b_sum + a_back),      #@ back
            max(a_best, b_best, a_back + b_front),   #@ best
        )

    def set(self, i, charge):
        i += self.size
        self.parts[i] = (charge, charge, charge, charge)   #@ set
        while i > 1:
            i //= 2
            self.parts[i] = self.join(self.parts[2 * i], self.parts[2 * i + 1])

    def gain(self, first, last):
        def ask(i, lo, hi):
            if last < lo or hi < first:
                return None
            if first <= lo and hi <= last:
                return self.parts[i]          #@ part
            middle = (lo + hi) // 2
            return self.join(ask(2 * i, lo, middle), ask(2 * i + 1, middle + 1, hi))

        return ask(1, 0, self.size - 1)[3]    #@ answer
`,
        js: `
class BusLine {
  constructor(charges) {
    this.size = 1;
    while (this.size < charges.length) this.size *= 2;
    this.parts = Array(2 * this.size).fill(null);
    charges.forEach((x, i) => { this.parts[this.size + i] = this.alone(x); });   //@ leaf
    for (let i = this.size - 1; i > 0; i--) this.refresh(i);
  }
  alone(x) {
    return { sum: x, front: x, back: x, best: x };
  }
  join(a, b) {
    if (!a || !b) return a || b;              //@ up
    return {
      sum: a.sum + b.sum,                                //@ sum
      front: Math.max(a.front, a.sum + b.front),         //@ front
      back: Math.max(b.back, b.sum + a.back),            //@ back
      best: Math.max(a.best, b.best, a.back + b.front),  //@ best
    };
  }
  refresh(i) {
    this.parts[i] = this.join(this.parts[2 * i], this.parts[2 * i + 1]);
  }
  set(i, charge) {
    i += this.size;
    this.parts[i] = this.alone(charge);       //@ set
    while (i > 1) {
      i >>= 1;
      this.refresh(i);
    }
  }
  gain(first, last) {
    const ask = (i, lo, hi) => {
      if (last < lo || hi < first) return null;
      if (first <= lo && hi <= last) return this.parts[i];   //@ part
      const middle = (lo + hi) >> 1;
      return this.join(ask(2 * i, lo, middle), ask(2 * i + 1, middle + 1, hi));
    };
    return ask(1, 0, this.size - 1).best;     //@ answer
  }
}
`,
        java: `
class BusLine {
  private static class Part {
    final int sum, front, back, best;

    Part(int sum, int front, int back, int best) {
      this.sum = sum;
      this.front = front;
      this.back = back;
      this.best = best;
    }
  }

  private final int size;
  private final Part[] parts;

  BusLine(int[] charges) {
    int width = 1;
    while (width < charges.length) width *= 2;
    size = width;
    parts = new Part[2 * size];
    for (int i = 0; i < charges.length; i++) parts[size + i] = alone(charges[i]);   //@ leaf
    for (int i = size - 1; i > 0; i--) parts[i] = join(parts[2 * i], parts[2 * i + 1]);
  }

  private Part alone(int x) {
    return new Part(x, x, x, x);
  }

  private Part join(Part a, Part b) {
    if (a == null || b == null) return a == null ? b : a;   //@ up
    return new Part(
        a.sum + b.sum,                                 //@ sum
        Math.max(a.front, a.sum + b.front),            //@ front
        Math.max(b.back, b.sum + a.back),              //@ back
        Math.max(Math.max(a.best, b.best), a.back + b.front));   //@ best
  }

  void set(int i, int charge) {
    i += size;
    parts[i] = alone(charge);                 //@ set
    while (i > 1) {
      i /= 2;
      parts[i] = join(parts[2 * i], parts[2 * i + 1]);
    }
  }

  int gain(int first, int last) {
    return ask(1, 0, size - 1, first, last).best;   //@ answer
  }

  private Part ask(int i, int lo, int hi, int first, int last) {
    if (last < lo || hi < first) return null;
    if (first <= lo && hi <= last) return parts[i];   //@ part
    int middle = (lo + hi) / 2;
    Part a = ask(2 * i, lo, middle, first, last);
    return join(a, ask(2 * i + 1, middle + 1, hi, first, last));
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class BusLine {
  struct Part {
    int sum = 0, front = 0, back = 0, best = 0;
    bool empty = true;
  };
  int size = 1;
  vector<Part> parts;

  Part alone(int x) { return {x, x, x, x, false}; }

  Part join(const Part& a, const Part& b) {
    if (a.empty || b.empty) return a.empty ? b : a;   //@ up
    return {
      a.sum + b.sum,                          //@ sum
      max(a.front, a.sum + b.front),          //@ front
      max(b.back, b.sum + a.back),            //@ back
      max({a.best, b.best, a.back + b.front}),   //@ best
      false
    };
  }

  Part ask(int i, int lo, int hi, int first, int last) {
    if (last < lo || hi < first) return {};
    if (first <= lo && hi <= last) return parts[i];   //@ part
    int middle = (lo + hi) / 2;
    Part a = ask(2 * i, lo, middle, first, last);
    return join(a, ask(2 * i + 1, middle + 1, hi, first, last));
  }

 public:
  BusLine(const vector<int>& charges) {
    while (size < (int)charges.size()) size *= 2;
    parts.resize(2 * size);
    for (int i = 0; i < (int)charges.size(); i++) parts[size + i] = alone(charges[i]);   //@ leaf
    for (int i = size - 1; i > 0; i--) parts[i] = join(parts[2 * i], parts[2 * i + 1]);
  }

  void set(int i, int charge) {
    i += size;
    parts[i] = alone(charge);                 //@ set
    while (i > 1) {
      i /= 2;
      parts[i] = join(parts[2 * i], parts[2 * i + 1]);
    }
  }

  int gain(int first, int last) {
    return ask(1, 0, size - 1, first, last).best;   //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the stretch across the border',
      js: `
class BusLine {
  constructor(charges) { this.charges = [...charges]; }
  set(i, charge) { this.charges[i] = charge; }
  gain(first, last) {
    if (first === last) return this.charges[first];
    const middle = (first + last) >> 1;
    return Math.max(this.gain(first, middle), this.gain(middle + 1, last));
  }
}
`,
    },
    {
      name: 'Lets a front end inside the left part only',
      js: `
class BusLine {
  constructor(charges) { this.charges = [...charges]; }
  set(i, charge) { this.charges[i] = charge; }
  gain(first, last) {
    const ask = (lo, hi) => {
      if (lo === hi) { const x = this.charges[lo]; return { front: x, back: x, best: x }; }
      const middle = (lo + hi) >> 1, a = ask(lo, middle), b = ask(middle + 1, hi);
      return { front: a.front, back: b.back, best: Math.max(a.best, b.best, a.back + b.front) };
    };
    return ask(first, last).best;
  }
}
`,
    },
    {
      name: 'Allows an empty stretch',
      js: `
class BusLine {
  constructor(charges) { this.charges = [...charges]; }
  set(i, charge) { this.charges[i] = charge; }
  gain(first, last) {
    let here = 0, best = 0;
    for (let i = first; i <= last; i++) { here = Math.max(0, here + this.charges[i]); best = Math.max(best, here); }
    return best;
  }
}
`,
    },
    {
      name: 'Joins the parts from outside to inside',
      js: `
class BusLine {
  constructor(charges) {
    this.size = 1;
    while (this.size < charges.length) this.size *= 2;
    this.parts = Array(2 * this.size).fill(null);
    charges.forEach((x, i) => { this.parts[this.size + i] = [x, x, x, x]; });
    for (let i = this.size - 1; i > 0; i--) this.parts[i] = this.join(this.parts[2 * i], this.parts[2 * i + 1]);
  }
  join(a, b) {
    if (!a || !b) return a || b;
    return [a[0] + b[0], Math.max(a[1], a[0] + b[1]), Math.max(b[2], b[0] + a[2]), Math.max(a[3], b[3], a[2] + b[1])];
  }
  set(i, charge) {
    i += this.size;
    this.parts[i] = [charge, charge, charge, charge];
    while (i > 1) { i >>= 1; this.parts[i] = this.join(this.parts[2 * i], this.parts[2 * i + 1]); }
  }
  gain(first, last) {
    let a = first + this.size, b = last + this.size + 1, all = null;
    while (a < b) {
      if (a % 2 === 1) all = this.join(all, this.parts[a++]);
      if (b % 2 === 1) all = this.join(all, this.parts[--b]);
      a >>= 1;
      b >>= 1;
    }
    return all[3];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Only comparing the two halves', text: 'The larger one of the two best stretches is not enough. A stretch that begins in the left half and ends in the right one belongs to neither of them.', wrong: 'Forgets the stretch across the border', shows: { charges: [3, 4], calls: [['gain', 0, 1]] } },
    { title: 'Leaving out the sum', text: 'With front, back and best alone a front never gets beyond the left part. The mistake shows only one level higher, when this front should have crossed another border.', wrong: 'Lets a front end inside the left part only', shows: { charges: [1, 1, 1, 1], calls: [['gain', 0, 3]] } },
    { title: 'Beginning with 0', text: 'If a stretch may be empty, 0 is a possible answer. Here one section has to be chosen, so a range with losses only has a negative answer. A part outside of the range must therefore count as missing, not as four zeros.', wrong: 'Allows an empty stretch', shows: { charges: [-4], calls: [['gain', 0, 0]] } },
    { title: 'Mixing up left and right', text: 'For a sum the order of the parts does not matter, here it does: a back is joined to the front of its right neighbour. If the parts are collected from both ends, keep a left and a right result and join these two last.', wrong: 'Joins the parts from outside to inside', shows: { charges: [1, -5, 1], calls: [['gain', 0, 2]] } },
  ],
  questions: [
    { q: 'How do I find out which numbers a part has to store?', a: 'Begin with the one that is asked for and try to join two neighbours. Whatever you miss, store it too, and check whether that one can be joined. When nothing is missing any more, you are done. Here it takes four numbers.' },
    { q: 'How do I get the place of the stretch as well?', a: 'Store with front where it ends, with back where it begins, and with best both ends. Each comparison then takes over the places of the winner.' },
    { q: 'What if a whole range of sections gets the same new charge?', a: 'That works. For k sections with charge x the sum is k · x, and the other three are k · x if x is positive, else x. So a part can take such an order and hand it on later.' },
    { q: 'And if a number is added to a whole range?', a: 'Then the four numbers are not enough. A long stretch gains more than a short one, so another stretch may become the best, and the part cannot tell which.' },
    { q: 'What if nothing ever changes?', a: 'The tree is still good. For a fixed list you can also store the joined numbers from the middle of each half to all its places. Then two of them answer any question in O(1).' },
  ],
  related: ['largest-sum-of-a-stretch', 'parts-of-a-segment-tree-for-a-range', 'smallest-value-in-a-range-with-changes', 'largest-sum-in-a-ring'],
}
