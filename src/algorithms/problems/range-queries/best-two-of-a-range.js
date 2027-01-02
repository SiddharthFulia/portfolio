const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const balls = (a, b) => (a === b ? `ball ${a}` : `balls ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const MOST = 90000000
const ROW = { type: 'row', label: 'charge of each ball' }
// Two different places of the row, the smaller one first
const two = (r, n) => { const a = r.int(0, n - 2); return [a, r.int(a + 1, n - 1)] }
const calls = (r, n, stretch, ball) => r.list(Math.max(2, n >> 2), (i) => (i % 10 === 4 ? ['charge', ball(i), r.int(-MOST, MOST)] : ['strongest', ...stretch(i)]))
const product = (list) => { const s = [...list].sort((a, b) => a - b); return Math.max(s[0] * s[1], s.at(-1) * s.at(-2)) }

// Known answers when only ball 0 changes and everybody is asked: two numbers at each end of the others are enough.
function onlyFirst({ charges, calls: all }) {
  const rest = charges.slice(1).sort((a, b) => a - b), ends = rest.length > 4 ? [rest[0], rest[1], rest.at(-2), rest.at(-1)] : rest
  let first = charges[0]
  return all.map(([verb, , value]) => { if (verb === 'charge') { first = value; return null } return product([first, ...ends]) })
}

// Wrong answers that look at every ball of the stretch
const slow = (look) => `
class ChargedBalls {
  constructor(charges) { this.now = [...charges]; }
  charge(i, value) { this.now[i] = value; }
  strongest(first, last) {
    ${look}
  }
}
`

export default {
  rank: 28014,
  title: 'Best two of a range',
  known: ['segment tree with two largest and two smallest'],
  also: ['maximum product of two elements in a range', 'top two range query with updates', 'largest pair product'],
  level: 'medium',
  sections: ['design'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['segment tree', 'design', 'maths'],
  topics: ['segment-trees'],
  about: 'Charged balls hang in a row, and now and then one gets a new charge. Which two of a stretch push each other apart the most?',

  task: [
    'For an experiment, balls hang in a row on threads. `charges[i]` is the electric charge of ball `i`, counted from 0. It can be positive, negative or 0. Two balls push each other apart with the product of their charges. A negative product means that they pull each other together. How far apart they hang does not matter here.',
    'Write a class `ChargedBalls` that starts with the list `charges`. `charge(i, value)` gives ball `i` a new charge, which it keeps. `strongest(first, last)` returns the largest product of two different balls among the balls `first` to `last`, both included. `first` is always smaller than `last`.',
    'Two different balls may have the same charge. If all products in the stretch are negative, the answer is negative too.',
  ],
  call: {
    kind: 'class',
    name: 'ChargedBalls',
    takes: {
      charges: { type: 'int[]', label: 'Charge of each ball', min: -MOST, max: MOST, least: 2, upTo: 200000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -MOST, max: MOST, least: 1, upTo: 50000, most: 7 },
    },
    does: { charge: { takes: { i: 'int', value: 'int' } }, strongest: { takes: { first: 'int', last: 'int' }, gives: 'long' } },
    valid({ charges, calls: all }) {
      for (const [verb, a, b] of all) {
        if (a < 0 || a >= charges.length) return `Calls: the balls go from 0 to ${charges.length - 1}.`
        if (verb === 'strongest' && b >= charges.length) return `Calls: the last ball is ${charges.length - 1}.`
        if (verb === 'strongest' && a >= b) return 'Calls: strongest needs at least two balls, so the first number is smaller than the second.'
      }
      return undefined
    },
  },
  examples: [
    { in: { charges: [3, -6, 2, 5, -4, 1, -7, 4], calls: [['strongest', 0, 7], ['strongest', 5, 6], ['charge', 1, 9], ['strongest', 1, 4]] }, out: [42, -7, null, 45], why: 'The two most negative balls give -6 · -7 = 42, more than 5 · 4 = 20. Balls 5 and 6 have only the one product 1 · -7. At last ball 1 has 9, and 9 · 5 = 45.' },
    { in: { charges: [8, 8, -1], calls: [['strongest', 0, 2], ['charge', 0, 0], ['strongest', 0, 2], ['strongest', 1, 2]] }, out: [64, null, 0, -8], why: 'Two balls with 8 are two different balls. Without the first 8 the best is a product with 0, and balls 1 and 2 alone can only attract each other.' },
  ],
  limits: [
    { is: '2 to 200,000 balls and 1 to 50,000 calls', so: 'Looking at every ball for each question takes up to 10 billion steps.' },
    { is: 'Charges from -90,000,000 to 90,000,000', so: 'A product has up to 16 digits. In Java and C++ it needs 64 bits, in JavaScript it is still exact.' },
  ],
  hints: [
    'Which two balls can have the largest product? Think of a row with many negative charges, and of one with a single negative charge.',
    'Four balls of a stretch are enough: the two highest and the two lowest charges. If you know these four for two neighbouring stretches, can you name them for both together?',
    'So each part of a tree keeps four numbers. A change concerns only the parts above one ball, and a question joins the few parts that make up its stretch.',
  ],
  asks: {
    views: { row: ROW },
    *steps({ charges }) {
      const now = [...charges]
      const draw = (say, tone = {}, vars = {}, span) => ({ say, vars, row: { cells: [...now], tone, span: span ? { stretch: span } : {} } })
      yield draw('Eight balls with their charges.')
      yield draw('strongest 0 7: the two highest are 5 and 4, and their product is 20.', { pair: [3, 7] }, {}, [0, 7])
      yield draw('But -6 · -7 = 42. Two negative balls push each other apart as well.', { good: [1, 6] }, { answer: 42 }, [0, 7])
      yield draw('strongest 5 6: there is only one pair, 1 · -7. The answer is negative.', { good: [5, 6] }, { answer: -7 }, [5, 6])
      now[1] = 9
      yield draw('charge 1 9: ball 1 had -6 and has 9 from now on.', { now: [1] })
      yield draw('strongest 1 4: 9 · 5 = 45. There is only one negative ball in this stretch.', { good: [1, 3], bad: [4] }, { answer: 45 }, [1, 4])
    },
  },
  hidden: [
    { name: 'Two balls that attract', in: { charges: [5, -3], calls: [['strongest', 0, 1]] }, breaks: 'Starting with 0 as the best so far. The only product is -15.', catches: ['Starts with 0 as the best'] },
    { name: 'Two very negative balls', in: { charges: [-9, 2, 3, -8], calls: [['strongest', 0, 3], ['strongest', 0, 2]] }, breaks: 'Looking only at the two highest charges. They give 6, the two negative ones 72.', catches: ['Takes only the two highest'] },
    { name: 'One large negative charge', in: { charges: [-9, 5, 4, 1], calls: [['strongest', 0, 3]] }, breaks: 'Choosing the two largest charges without their signs. That is -9 and 5, which attract each other.', catches: ['Chooses without looking at the sign'] },
    { name: 'One ball far above the others', in: { charges: [1, 7, 2], calls: [['strongest', 0, 2]] }, breaks: 'Multiplying the 7 by itself. A ball does not push itself away.', catches: ['Uses one ball twice'] },
    { name: 'The same charge twice', in: { charges: [3, 6, 1, 6], calls: [['strongest', 0, 3], ['strongest', 1, 3]] }, breaks: 'Taking the next lower charge for the second highest. Balls 1 and 3 both have 6, so it is 36.', catches: ['Wants two different charges'] },
    { name: 'The best one is the last', in: { charges: [1, 2, 3, 9], calls: [['strongest', 0, 3], ['strongest', 1, 3]] }, breaks: 'Stopping before the last ball of the stretch. Without the 9 the best product is 6.', catches: ['Leaves out the last ball'] },
    { name: 'The strongest ball is charged anew', in: { charges: [4, 8, 6, 1], calls: [['strongest', 0, 3], ['charge', 1, 0], ['strongest', 0, 3], ['charge', 2, -6], ['charge', 3, -9], ['strongest', 0, 3]] }, breaks: 'Mending only a part of the tree. The old 8 would still stand at the root.', catches: ['Does not mend the tree up to the root'] },
    { name: 'A ball without charge', in: { charges: [0, -5, -4], calls: [['strongest', 0, 1], ['strongest', 0, 2], ['charge', 2, 3], ['strongest', 0, 2]] }, breaks: 'Taking 0 for no ball at all. With one negative and one positive ball, 0 is the best that can be had.' },
    { name: 'The largest charges', in: { charges: [90000000, -90000000, 90000000, -90000000], calls: [['strongest', 0, 1], ['strongest', 0, 2], ['charge', 2, -90000000], ['strongest', 1, 3], ['charge', 1, 90000000], ['strongest', 0, 1]] }, breaks: 'Keeping the product in 32 bits. It is 8,100,000,000,000,000.', catches: ['Keeps the product in 32 bits'] },
    { name: 'A product just above 32 bits', in: { charges: [50000, 2, 50000, -70000], calls: [['strongest', 0, 2], ['charge', 1, -40000], ['strongest', 1, 3]] }, breaks: 'Believing that small charges are safe. 50,000 · 50,000 = 2,500,000,000 is too large for an `int`.', catches: ['Keeps the product in 32 bits'] },
    { name: 'Three thousand balls, by chance', size: 3000, make: 'random', breaks: 'Any slip when two parts are joined. 750 calls over stretches of every length.', catches: ['Does not mend the tree up to the root', 'Takes only the two highest', 'Keeps the product in 32 bits'] },
    { name: 'Largest size, always the whole row', size: 200000, make: (r, n) => ({ charges: r.ints(n, -MOST, MOST), calls: calls(r, n, () => [0, n - 1], () => 0) }), want: onlyFirst, breaks: 'Looking at all 200,000 balls for each of the 45,000 questions.', catches: ['look-at-each-ball'] },
    { name: 'Largest size, nearly the whole row', size: 200000, make: (r, n) => ({ charges: r.ints(n, -MOST, MOST), calls: calls(r, n, () => [r.int(0, n >> 3), r.int(n - 1 - (n >> 3), n - 1)], () => r.int(0, n - 1)) }), breaks: 'Keeping old answers in a table. Hardly any stretch is asked for twice, and each one holds 150,000 balls or more.', catches: ['look-at-each-ball'] },
    { name: 'Largest size, all negative', size: 200000, make: (r, n) => ({ charges: range(0, n).map((i) => -MOST + i), calls: calls(r, n, (i) => [i % (n >> 3 || 1), n - 1], (i) => n - 1 - (i % (n >> 3 || 1))) }), breaks: 'A quick way that only keeps the highest charges. Here the two lowest are always the best pair.', catches: ['look-at-each-ball'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(2, 8), top = n ? MOST : 9
    return { charges: r.ints(size, -top, top), calls: n ? calls(r, n, () => two(r, n), () => r.int(0, n - 1)) : r.list(r.int(1, 6), () => (r.int(0, 2) ? ['strongest', ...two(r, size)] : ['charge', r.int(0, size - 1), r.int(-top, top)])) }
  },
  worst: (n) => ({ charges: range(0, n).map((i) => ((i * 7919) % 20011) - 10000), calls: range(0, Math.max(2, n >> 2)).map((i) => (i % 10 === 4 ? ['charge', (i * 31) % n, i % 1000] : ['strongest', 0, n - 1])) }),

  approaches: [
    {
      id: 'look-at-each-ball',
      name: 'Look at each ball of the stretch',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. A question walks along its stretch, and that can be all n balls. A new charge is one step.',
      idea: 'Walk along the stretch once and remember four charges: the highest, the second highest, the lowest and the second lowest. At the end compare the product of the two highest with the product of the two lowest.',
      right: 'If both balls of the best pair are 0 or more, no pair beats the two highest ones. If both are 0 or less, none beats the two lowest ones. And if the signs differ in the best pair, there is no pair with equal signs, so the stretch has two balls and both products are this one.',
      use: 'For a few questions. The four numbers it keeps are also the key to the quicker way.',
      views: { row: ROW },
      *steps({ charges, calls: all }) {
        const now = [...charges], out = []
        const draw = (at, say, tone = {}, vars = {}, span) => ({ at, say, vars, row: { cells: [...now], tone, span: span ? { stretch: span } : {} } })
        yield draw('start', `Keep the charges of the ${now.length} balls in a list.`)
        for (const [verb, a, b] of all) {
          if (verb === 'charge') {
            yield* (function* () { const old = now[a]; now[a] = b; yield draw('charge', `charge ${a} ${b}: ball ${a} had ${old} and has ${b} now.`, { now: [a] }) })()
            out.push(null)
            continue
          }
          const order = range(a, b + 1).sort((i, j) => now[i] - now[j]), low = order.slice(0, 2), high = order.slice(-2).reverse(), up = now[high[0]] * now[high[1]], down = now[low[0]] * now[low[1]]
          yield draw(['walk', 'keep'], `strongest ${a} ${b}: the two highest are ${now[high[0]]} and ${now[high[1]]}, the two lowest ${now[low[0]]} and ${now[low[1]]}.`, { now: high, pair: low.filter((i) => !high.includes(i)) }, {}, [a, b])
          out.push(Math.max(up, down) + 0)
          yield draw('best', `${now[high[0]]} · ${now[high[1]]} = ${up + 0} and ${now[low[0]]} · ${now[low[1]]} = ${down + 0}. The answer is ${out.at(-1)}.`, { good: up >= down ? high : low }, {}, [a, b])
        }
        return out
      },
      code: {
        python: `
class ChargedBalls:
    def __init__(self, charges):
        self.now = list(charges)                            #@ start

    def charge(self, i, value):
        self.now[i] = value                                 #@ charge

    def strongest(self, first, last):
        high = high2 = -10 ** 9
        low = low2 = 10 ** 9
        for i in range(first, last + 1):                    #@ walk
            x = self.now[i]                                 #@ walk
            high, high2 = max(high, x), max(high2, min(high, x))  #@ keep
            low, low2 = min(low, x), min(low2, max(low, x))  #@ keep
        return max(high * high2, low * low2)                #@ best
`,
        js: `
class ChargedBalls {
  constructor(charges) {
    this.now = [...charges];                                //@ start
  }
  charge(i, value) {
    this.now[i] = value;                                    //@ charge
  }
  strongest(first, last) {
    let high = -1e9, high2 = -1e9, low = 1e9, low2 = 1e9;
    for (let i = first; i <= last; i++) {                   //@ walk
      const x = this.now[i];                                //@ walk
      if (x > high) { high2 = high; high = x; }             //@ keep
      else if (x > high2) high2 = x;                        //@ keep
      if (x < low) { low2 = low; low = x; }                 //@ keep
      else if (x < low2) low2 = x;                          //@ keep
    }
    return Math.max(high * high2, low * low2);              //@ best
  }
}
`,
        java: `
class ChargedBalls {
  private final int[] now;

  ChargedBalls(int[] charges) {
    now = charges.clone();                                  //@ start
  }

  void charge(int i, int value) {
    now[i] = value;                                         //@ charge
  }

  long strongest(int first, int last) {
    long high = -1000000000, high2 = high, low = 1000000000, low2 = low;
    for (int i = first; i <= last; i++) {                   //@ walk
      long x = now[i];                                      //@ walk
      if (x > high) { high2 = high; high = x; }             //@ keep
      else if (x > high2) high2 = x;                        //@ keep
      if (x < low) { low2 = low; low = x; }                 //@ keep
      else if (x < low2) low2 = x;                          //@ keep
    }
    return Math.max(high * high2, low * low2);              //@ best
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class ChargedBalls {
  vector<int> now;

 public:
  ChargedBalls(const vector<int>& charges) : now(charges) {}  //@ start

  void charge(int i, int value) {
    now[i] = value;                                         //@ charge
  }

  long long strongest(int first, int last) {
    long long high = -1000000000, high2 = high, low = 1000000000, low2 = low;
    for (int i = first; i <= last; i++) {                   //@ walk
      long long x = now[i];                                 //@ walk
      if (x > high) { high2 = high; high = x; }             //@ keep
      else if (x > high2) high2 = x;                        //@ keep
      if (x < low) { low2 = low; low = x; }                 //@ keep
      else if (x < low2) low2 = x;                          //@ keep
    }
    return max(high * high2, low * low2);                   //@ best
  }
};
`,
      },
    },
    {
      id: 'four-numbers-per-part',
      name: 'A tree with four numbers in each part',
      time: 'O(n + q log n)', space: 'O(n)',
      growth: false,
      cost: 'For q calls, after building the tree in O(n). A new charge joins one part on each level again. A question takes at most two parts from each of the 18 levels.',
      idea: [
        'Each part of the tree keeps the two highest and the two lowest charges of its balls. A single ball is its own highest and lowest, and its second places are empty. An empty place has a value no ball can have.',
        'To join two parts, compare their highest charges. The higher one wins the first place. For the second place there are three candidates: the loser and the two old second places. The low end works the same way.',
        'A question collects the parts that make up its stretch, joins them into one, and compares the two products. A new charge changes one leaf and then every part above it.',
      ],
      right: 'The two highest of a joined part are among the two highest of each half, for a ball that two others of its own half beat cannot be in front of both in the whole. The same is true at the low end. The parts of a question do not overlap, so no ball comes in twice.',
      use: 'When an answer needs several facts of a range: list what one half has to know about itself, and check that two such lists can be joined.',
      views: { row: ROW, parts: { type: 'intervals', label: 'two highest / two lowest of each part' } },
      *steps({ charges, calls: all }) {
        const now = [...charges], n = now.length, out = [], E = 10 ** 9
        let size = 1
        while (size < n) size *= 2
        const wide = (i) => size >> (31 - Math.clz32(i)), from = (i) => i * wide(i) - size, to = (i) => Math.min(n, from(i) + wide(i)) - 1, there = range(1, 2 * size).filter((i) => from(i) < n)
        const four = (i) => { const s = now.slice(from(i), to(i) + 1).sort((a, b) => b - a); return s.length === 1 ? [s[0], -E, E, s[0]] : [s[0], s[1], s.at(-2), s.at(-1)] }
        const text = (i) => { const [h, h2, l2, l] = four(i), many = to(i) - from(i) + 1; return many === 1 ? `${h}` : many === 2 ? `${h} ${h2}` : `${h} ${h2} / ${l2} ${l}` }
        const shown = there.map(text)
        const draw = (at, say, tone = {}, cells = {}, span) => ({
          at, say, vars: {},
          row: { cells: [...now], tone: cells, span: span ? { stretch: span } : {} },
          parts: { bars: there.map((i, k) => [from(i), to(i) + 1, shown[k]]), row: there.map((i) => 31 - Math.clz32(i)), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => there.indexOf(i)).filter((i) => i >= 0)])) },
        })
        const [h, h2, l2, l] = four(1)
        yield draw('build', `Each part knows its two highest and its two lowest charges. The whole row: ${h} and ${h2}, ${l2} and ${l}.`, { now: [1] })
        for (const [verb, a, b] of all) {
          if (verb === 'charge') {
            now[a] = b
            const way = []
            for (let i = (size + a) >> 1; i > 0; i >>= 1) way.push(i)
            shown[there.indexOf(size + a)] = `${b}`
            yield draw('leaf', `charge ${a} ${b}: write it into the lowest row.`, { now: [size + a] }, { now: [a] })
            there.forEach((i, k) => { shown[k] = text(i) })
            yield draw('mend', `Join the ${way.length} parts above it again, from below. The whole row has ${four(1)[0]} and ${four(1)[1]}, ${four(1)[2]} and ${four(1)[3]} now.`, { now: way }, { now: [a] })
            out.push(null)
            continue
          }
          const left = [], right = []
          for (let i = size + a, j = size + b + 1; i < j; i >>= 1, j >>= 1) { if (i & 1) left.push(i++); if (j & 1) right.unshift(--j) }
          const taken = [...left, ...right]
          yield draw(['ends', ...(left.length ? ['left'] : []), ...(right.length ? ['right'] : [])], `strongest ${a} ${b}: ${taken.length === 1 ? 'one part is the whole stretch' : `${taken.length} parts make up the stretch: ${taken.map((i) => balls(from(i), to(i))).join(', ')}`}.`, { pair: taken }, {}, [a, b])
          const s = now.slice(a, b + 1).sort((x, y) => y - x), up = s[0] * s[1], down = s.at(-1) * s.at(-2)
          out.push(Math.max(up, down) + 0)
          yield draw('best', `${taken.length === 1 ? 'It says' : 'Joined they say'} ${s[0]} and ${s[1]}, ${s.at(-2)} and ${s.at(-1)}. ${s[0]} · ${s[1]} = ${up + 0}, ${s.at(-2)} · ${s.at(-1)} = ${down + 0}: the answer is ${out.at(-1)}.`, { good: taken }, { good: range(a, b + 1).filter((i) => (up >= down ? s.slice(0, 2) : s.slice(-2)).includes(now[i])) }, [a, b])
        }
        return out
      },
      code: {
        python: `
NONE = 10 ** 9                      # no ball has such a charge

def joined(a, b):
    high, high2, low2, low = a
    other, other2, under2, under = b
    if other > high:
        high, other = other, high   # other is the loser now
    if under < low:
        low, under = under, low
    return high, max(other, high2, other2), min(under, low2, under2), low

class ChargedBalls:
    def __init__(self, charges):
        self.size = 1
        while self.size < len(charges):
            self.size *= 2
        self.part = [(-NONE, -NONE, NONE, NONE)] * (2 * self.size)
        for i, x in enumerate(charges):                             #@ build
            self.part[self.size + i] = (x, -NONE, NONE, x)          #@ build
        for i in range(self.size - 1, 0, -1):                       #@ build
            self.part[i] = joined(self.part[2 * i], self.part[2 * i + 1])  #@ build

    def charge(self, i, value):
        i += self.size                                              #@ leaf
        self.part[i] = (value, -NONE, NONE, value)                  #@ leaf
        while i > 1:
            i //= 2                                                 #@ mend
            self.part[i] = joined(self.part[2 * i], self.part[2 * i + 1])  #@ mend

    def strongest(self, first, last):
        found = (-NONE, -NONE, NONE, NONE)                          #@ ends
        i, j = first + self.size, last + self.size + 1              #@ ends
        while i < j:
            if i % 2:
                found = joined(found, self.part[i])                 #@ left
                i += 1                                              #@ left
            if j % 2:
                j -= 1                                              #@ right
                found = joined(found, self.part[j])                 #@ right
            i //= 2
            j //= 2
        high, high2, low2, low = found                              #@ best
        return max(high * high2, low * low2)                        #@ best
`,
        js: `
const NONE = 1e9;                   // no ball has such a charge

const joined = ([a, a2, a3, a4], [b, b2, b3, b4]) => [
  Math.max(a, b), Math.max(Math.min(a, b), a2, b2),
  Math.min(Math.max(a4, b4), a3, b3), Math.min(a4, b4),
];

class ChargedBalls {
  constructor(charges) {
    this.size = 1;
    while (this.size < charges.length) this.size *= 2;
    this.part = new Array(2 * this.size).fill([-NONE, -NONE, NONE, NONE]);
    charges.forEach((x, i) => { this.part[this.size + i] = [x, -NONE, NONE, x]; });  //@ build
    for (let i = this.size - 1; i > 0; i--) this.join(i);           //@ build
  }
  join(i) {
    this.part[i] = joined(this.part[2 * i], this.part[2 * i + 1]);  //@ mend build
  }
  charge(i, value) {
    let place = i + this.size;                                      //@ leaf
    this.part[place] = [value, -NONE, NONE, value];                 //@ leaf
    while (place > 1) {
      place >>= 1;                                                  //@ mend
      this.join(place);                                             //@ mend
    }
  }
  strongest(first, last) {
    let found = [-NONE, -NONE, NONE, NONE];                         //@ ends
    let i = first + this.size, j = last + this.size + 1;            //@ ends
    for (; i < j; i >>= 1, j >>= 1) {
      if (i & 1) found = joined(found, this.part[i++]);             //@ left
      if (j & 1) found = joined(found, this.part[--j]);             //@ right
    }
    const [high, high2, low2, low] = found;                         //@ best
    return Math.max(high * high2, low * low2);                      //@ best
  }
}
`,
        java: `
import java.util.Arrays;

class ChargedBalls {
  private static final long NONE = 1000000000;   // no ball has such a charge
  private final long[][] part;
  private int size = 1;

  ChargedBalls(int[] charges) {
    while (size < charges.length) size *= 2;
    part = new long[2 * size][];
    Arrays.fill(part, new long[] {-NONE, -NONE, NONE, NONE});
    for (int i = 0; i < charges.length; i++) part[size + i] = ball(charges[i]);  //@ build
    for (int i = size - 1; i > 0; i--) part[i] = joined(part[2 * i], part[2 * i + 1]);  //@ build
  }

  private static long[] ball(long x) {
    return new long[] {x, -NONE, NONE, x};
  }

  private static long[] joined(long[] a, long[] b) {
    return new long[] {
      Math.max(a[0], b[0]), Math.max(Math.min(a[0], b[0]), Math.max(a[1], b[1])),
      Math.min(Math.max(a[3], b[3]), Math.min(a[2], b[2])), Math.min(a[3], b[3])
    };
  }

  void charge(int i, int value) {
    i += size;                                                      //@ leaf
    part[i] = ball(value);                                          //@ leaf
    while (i > 1) {
      i /= 2;                                                       //@ mend
      part[i] = joined(part[2 * i], part[2 * i + 1]);               //@ mend
    }
  }

  long strongest(int first, int last) {
    long[] found = {-NONE, -NONE, NONE, NONE};                      //@ ends
    int i = first + size, j = last + size + 1;                      //@ ends
    for (; i < j; i /= 2, j /= 2) {
      if (i % 2 == 1) found = joined(found, part[i++]);             //@ left
      if (j % 2 == 1) found = joined(found, part[--j]);             //@ right
    }
    return Math.max(found[0] * found[1], found[2] * found[3]);      //@ best
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class ChargedBalls {
  static const int NONE = 1000000000;   // no ball has such a charge
  struct Four { int high = -NONE, high2 = -NONE, low2 = NONE, low = NONE; };
  vector<Four> part;
  int size = 1;

  static Four joined(const Four& a, const Four& b) {
    return {max(a.high, b.high), max(min(a.high, b.high), max(a.high2, b.high2)),
            min(max(a.low, b.low), min(a.low2, b.low2)), min(a.low, b.low)};
  }

 public:
  ChargedBalls(const vector<int>& charges) {
    int n = charges.size();
    while (size < n) size *= 2;
    part.resize(2 * size);
    for (int i = 0; i < n; i++) part[size + i] = {charges[i], -NONE, NONE, charges[i]};  //@ build
    for (int i = size - 1; i > 0; i--) part[i] = joined(part[2 * i], part[2 * i + 1]);  //@ build
  }

  void charge(int i, int value) {
    i += size;                                                      //@ leaf
    part[i] = {value, -NONE, NONE, value};                          //@ leaf
    while (i > 1) {
      i /= 2;                                                       //@ mend
      part[i] = joined(part[2 * i], part[2 * i + 1]);               //@ mend
    }
  }

  long long strongest(int first, int last) {
    Four found;                                                     //@ ends
    int i = first + size, j = last + size + 1;                      //@ ends
    for (; i < j; i /= 2, j /= 2) {
      if (i % 2) found = joined(found, part[i++]);                  //@ left
      if (j % 2) found = joined(found, part[--j]);                  //@ right
    }
    return max((long long)found.high * found.high2, (long long)found.low * found.low2);  //@ best
  }
};
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes only the two highest', js: slow('const part = this.now.slice(first, last + 1).sort((a, b) => b - a);\n    return part[0] * part[1];') },
    { name: 'Chooses without looking at the sign', js: slow('const part = this.now.slice(first, last + 1).sort((a, b) => Math.abs(b) - Math.abs(a));\n    return part[0] * part[1];') },
    { name: 'Uses one ball twice', js: slow('const part = this.now.slice(first, last + 1).sort((a, b) => a - b), low = part[0], high = part[part.length - 1];\n    return part.length === 2 ? low * high : Math.max(low * low, high * high);') },
    { name: 'Wants two different charges', js: slow('const part = [...new Set(this.now.slice(first, last + 1))].sort((a, b) => a - b), n = part.length;\n    return n === 1 ? 0 : Math.max(part[0] * part[1], part[n - 1] * part[n - 2]);') },
    { name: 'Leaves out the last ball', js: slow('const part = this.now.slice(first, Math.max(last, first + 2)).sort((a, b) => a - b), n = part.length;\n    return Math.max(part[0] * part[1], part[n - 1] * part[n - 2]);') },
    { name: 'Starts with 0 as the best', js: slow('const part = this.now.slice(first, last + 1).sort((a, b) => a - b), n = part.length;\n    return Math.max(0, part[0] * part[1], part[n - 1] * part[n - 2]);') },
    { name: 'Keeps the product in 32 bits', js: slow('const part = this.now.slice(first, last + 1).sort((a, b) => a - b), n = part.length;\n    return Math.max(Math.imul(part[0], part[1]), Math.imul(part[n - 1], part[n - 2]));') },
    {
      name: 'Does not mend the tree up to the root',
      js: `
const NONE = 1e9;
const joined = ([a, a2, a3, a4], [b, b2, b3, b4]) => [Math.max(a, b), Math.max(Math.min(a, b), a2, b2), Math.min(Math.max(a4, b4), a3, b3), Math.min(a4, b4)];

class ChargedBalls {
  constructor(charges) {
    this.size = 1;
    while (this.size < charges.length) this.size *= 2;
    this.part = Array(2 * this.size).fill([-NONE, -NONE, NONE, NONE]);
    charges.forEach((x, i) => { this.part[this.size + i] = [x, -NONE, NONE, x]; });
    for (let i = this.size - 1; i > 0; i--) this.part[i] = joined(this.part[2 * i], this.part[2 * i + 1]);
  }
  charge(i, value) {
    const place = (i + this.size) >> 1;
    this.part[i + this.size] = [value, -NONE, NONE, value];
    this.part[place] = joined(this.part[2 * place], this.part[2 * place + 1]);
  }
  strongest(first, last) {
    let found = [-NONE, -NONE, NONE, NONE];
    for (let i = first + this.size, j = last + this.size + 1; i < j; i >>= 1, j >>= 1) {
      if (i & 1) found = joined(found, this.part[i++]);
      if (j & 1) found = joined(found, this.part[--j]);
    }
    return Math.max(found[0] * found[1], found[2] * found[3]);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the negative end', text: 'Minus times minus is plus. The two lowest charges can beat the two highest, so both ends have to be kept.', wrong: 'Takes only the two highest', shows: { charges: [-5, 1, -3, 4], calls: [['strongest', 0, 3]] } },
    { title: 'Choosing by size', text: 'The two charges furthest from 0 may have different signs, and then their product is the worst of all.', wrong: 'Chooses without looking at the sign', shows: { charges: [2, 3, -8], calls: [['strongest', 0, 2]] } },
    { title: 'A missing second place that counts as 0', text: 'A single ball has no second highest charge. With 0 in its place a stretch with two attracting balls would answer 0. Take a value below all charges at the high end and one above all at the low end.', wrong: 'Starts with 0 as the best', shows: { charges: [-4, 6, 2], calls: [['strongest', 0, 1]] } },
    { title: 'Dropping the loser', text: 'When two parts are joined, the smaller of the two highest charges is a candidate for the second place. Whoever compares only the old second places loses it.' },
    { title: 'A product that does not fit', text: 'In Java and C++ two `int` values multiply as `int`. One of them has to become a 64-bit number before the multiplication.' },
  ],
  questions: [
    { q: 'Would a tree that only knows the highest charge do?', a: 'Yes, if it also knows where it hangs. Ask for the highest, then again to the left and to the right of this place, and the better of both is the second. With the same at the low end that is six questions instead of one.' },
    { q: 'What changes for three balls?', a: 'Each part keeps the three highest and the two lowest charges. The best product of three is either the three highest or the highest with the two lowest.' },
    { q: 'If no charge ever changes, does a table of stretches that double work?', a: 'Two such stretches overlap, and a ball in the middle could take the first and the second place. Keep the places with the charges and throw doubles out when joining. Then each question takes one join.' },
    { q: 'Why may the parts be joined in any order here?', a: 'The four numbers do not say where a ball hangs, and the best pair does not depend on it. Where left and right matter, the parts have to be joined from left to right.' },
  ],
  related: ['smallest-value-and-how-often', 'largest-difference-from-left-to-right-in-a-range', 'smallest-value-in-a-range-with-changes', 'best-stretch-inside-a-range'],
}
